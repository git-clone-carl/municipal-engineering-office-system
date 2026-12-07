const express = require('express');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const { DatabaseSync } = require('node:sqlite');
const QRCode = require('qrcode');
const db = require('../database/db');
const { EXPECTED_TABLES, ensureDatabase, seedRolePermissions } = require('../database/schema');
const { authenticate } = require('../middleware/auth');
const { checkPermission, logAudit, getClientIp } = require('../middleware/rbac');
const { emitRealtimeEvent } = require('../utils/events');

const router = express.Router();
const dbPath = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.join(__dirname, '..', 'database', 'municipal.db');
const backupsDir = process.env.BACKUPS_DIR
  ? path.resolve(process.env.BACKUPS_DIR)
  : path.join(__dirname, '..', 'backups');
const MAX_BACKUP_BYTES = Number(process.env.MAX_BACKUP_SIZE || 100 * 1024 * 1024); // 100 MB
const REQUIRED_CORE_TABLES = ['users', 'clients', 'permits', 'payments'];

const backupUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      fs.mkdirSync(backupsDir, { recursive: true });
      cb(null, backupsDir);
    },
    filename: (_req, _file, cb) => {
      cb(null, `upload-tmp-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.db`);
    },
  }),
  limits: { fileSize: MAX_BACKUP_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!['.db', '.sqlite', '.sqlite3'].includes(ext)) {
      return cb(new Error('Only SQLite backup files (.db, .sqlite, .sqlite3) are allowed'));
    }
    cb(null, true);
  },
});

function uploadBackupFile(req, res, next) {
  backupUpload.single('file')(req, res, (err) => {
    if (err) {
      const message = err.code === 'LIMIT_FILE_SIZE'
        ? `Backup file is too large. Maximum size is ${Math.round(MAX_BACKUP_BYTES / (1024 * 1024))} MB.`
        : err.message || 'Backup upload failed';
      return res.status(400).json({ error: message });
    }
    next();
  });
}

function resolveBackupFile(filename) {
  const safe = path.basename(String(filename || '').trim());
  if (!safe || safe !== filename || !safe.toLowerCase().endsWith('.db')) {
    return null;
  }
  const full = path.resolve(backupsDir, safe);
  if (!full.startsWith(path.resolve(backupsDir) + path.sep)) return null;
  return { safe, full };
}

function createConsistentBackupFile(destPath) {
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  if (fs.existsSync(destPath)) fs.unlinkSync(destPath);
  try {
    db.prepare('VACUUM INTO ?').run(destPath);
  } catch {
    try { db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); } catch { /* ignore */ }
    fs.copyFileSync(dbPath, destPath);
  }
}

function isSqliteFile(filePath) {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(16);
    const bytes = fs.readSync(fd, buf, 0, 16, 0);
    fs.closeSync(fd);
    return bytes === 16 && buf.toString('utf8') === 'SQLite format 3\0';
  } catch {
    return false;
  }
}

function restoreFromBackupFile(srcPath) {
  if (!isSqliteFile(srcPath)) {
    throw Object.assign(new Error('The selected file is not a valid SQLite database backup.'), { statusCode: 400 });
  }

  let srcDb;
  try {
    srcDb = new DatabaseSync(srcPath, { readOnly: true });
    const srcTables = new Set(
      srcDb.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
        .all()
        .map((r) => r.name),
    );
    const missingCore = REQUIRED_CORE_TABLES.filter((t) => !srcTables.has(t));
    if (missingCore.length > 0) {
      throw Object.assign(
        new Error(`Backup file is missing required tables: ${missingCore.join(', ')}`),
        { statusCode: 400 },
      );
    }

    // Create an automatic safety snapshot before modifying the live database.
    fs.mkdirSync(backupsDir, { recursive: true });
    const safetyTimestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const safetyFilename = `auto-before-restore-${safetyTimestamp}.db`;
    createConsistentBackupFile(path.join(backupsDir, safetyFilename));

    ensureDatabase(db);

    const restoredCounts = {};
    db.exec('PRAGMA foreign_keys = OFF');
    db.exec('BEGIN IMMEDIATE');
    try {
      for (const table of EXPECTED_TABLES) {
        const targetCols = db.prepare(`PRAGMA table_info("${table}")`).all().map((c) => c.name);
        if (targetCols.length === 0) continue;

        db.exec(`DELETE FROM "${table}"`);
        if (!srcTables.has(table)) {
          restoredCounts[table] = 0;
          continue;
        }

        const srcCols = new Set(srcDb.prepare(`PRAGMA table_info("${table}")`).all().map((c) => c.name));
        const commonCols = targetCols.filter((c) => srcCols.has(c));
        if (commonCols.length === 0) {
          restoredCounts[table] = 0;
          continue;
        }

        const colList = commonCols.map((c) => `"${c}"`).join(', ');
        const placeholders = commonCols.map(() => '?').join(', ');
        const rows = srcDb.prepare(`SELECT ${colList} FROM "${table}"`).all();
        const insertStmt = db.prepare(`INSERT INTO "${table}" (${colList}) VALUES (${placeholders})`);
        for (const row of rows) {
          insertStmt.run(...commonCols.map((c) => row[c]));
        }
        restoredCounts[table] = rows.length;
      }

      // Sync sqlite_sequence autoincrement counters if present in both databases.
      const hasTargetSeq = !!db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'sqlite_sequence'").get();
      const hasSrcSeq = !!srcDb.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'sqlite_sequence'").get();
      if (hasTargetSeq) {
        db.exec('DELETE FROM sqlite_sequence');
        if (hasSrcSeq) {
          const seqRows = srcDb.prepare('SELECT name, seq FROM sqlite_sequence').all();
          const insertSeq = db.prepare('INSERT INTO sqlite_sequence (name, seq) VALUES (?, ?)');
          for (const row of seqRows) {
            if (EXPECTED_TABLES.includes(row.name)) {
              insertSeq.run(row.name, row.seq);
            }
          }
        }
      }

      db.exec('COMMIT');
    } catch (err) {
      try { db.exec('ROLLBACK'); } catch { /* ignore */ }
      throw err;
    } finally {
      db.exec('PRAGMA foreign_keys = ON');
    }

    ensureDatabase(db);
    return { safetyFilename, restoredCounts };
  } finally {
    if (srcDb) {
      try { srcDb.close(); } catch { /* ignore */ }
    }
  }
}

router.get('/office', authenticate, (req, res) => {
  const office = db.prepare('SELECT * FROM office_info WHERE id = 1').get();
  res.json(office);
});

router.put('/office', authenticate, checkPermission('settings'), (req, res) => {
  const { office_name, municipality, address, contact_number, email, municipal_engineer } = req.body;
  db.prepare(`
    UPDATE office_info SET office_name=?, municipality=?, address=?, contact_number=?, email=?, municipal_engineer=?
    WHERE id=1
  `).run(office_name, municipality, address, contact_number, email, municipal_engineer);
  logAudit(req.user.id, req.user.username, req.user.role, 'Updated office information', getClientIp(req));
  res.json({ success: true });
});

router.get('/system', authenticate, checkPermission('settings'), (req, res) => {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const data = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  res.json(data);
});

router.put('/system', authenticate, checkPermission('settings'), (req, res) => {
  const upsert = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
  for (const [key, value] of Object.entries(req.body)) {
    upsert.run(key, String(value));
  }
  logAudit(req.user.id, req.user.username, req.user.role, 'Updated system settings', getClientIp(req));
  res.json({ success: true });
});

router.get('/rbac', authenticate, checkPermission('rbac'), (req, res) => {
  // Ensure default RBAC rows always exist (including fresh/offline/migrated databases).
  seedRolePermissions(db);
  const matrix = db
    .prepare('SELECT * FROM role_permissions ORDER BY id ASC')
    .all();
  res.json(matrix);
});

router.put('/rbac', authenticate, checkPermission('rbac'), (req, res) => {
  const { permissions } = req.body;
  if (!Array.isArray(permissions)) {
    return res.status(400).json({ error: 'Invalid permissions payload' });
  }
  seedRolePermissions(db);
  const update = db.prepare(`
    UPDATE role_permissions
    SET admin = 1,
        engineering_staff = ?,
        municipal_engineer = ?,
        viewer = COALESCE(?, viewer)
    WHERE module = ?
  `);
  for (const p of permissions) {
    if (!p?.module) continue;
    update.run(
      p.engineering_staff ? 1 : 0,
      p.municipal_engineer ? 1 : 0,
      p.viewer === undefined ? null : (p.viewer ? 1 : 0),
      p.module,
    );
  }
  logAudit(req.user.id, req.user.username, req.user.role, 'Updated RBAC permissions', getClientIp(req));
  emitRealtimeEvent('rbac', { updated: true });
  res.json({ success: true });
});

router.get('/backup/info', authenticate, checkPermission('settings'), (req, res) => {
  const files = fs.existsSync(backupsDir)
    ? fs.readdirSync(backupsDir)
      .filter((f) => f.endsWith('.db') && !f.startsWith('upload-tmp-'))
      .map((f) => {
        const stat = fs.statSync(path.join(backupsDir, f));
        return { filename: f, size: stat.size, date: stat.mtime };
      })
      .sort((a, b) => b.date - a.date)
    : [];
  res.json({ lastBackup: files[0] || null, backups: files });
});

router.post('/backup', authenticate, checkPermission('settings'), (req, res, next) => {
  try {
    fs.mkdirSync(backupsDir, { recursive: true });
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `backup-${timestamp}.db`;
    const dest = path.join(backupsDir, filename);
    createConsistentBackupFile(dest);
    logAudit(req.user.id, req.user.username, req.user.role, `Database backup created: ${filename}`, getClientIp(req));
    const stat = fs.statSync(dest);
    res.json({ success: true, filename, size: stat.size, date: stat.mtime });
  } catch (err) {
    next(err);
  }
});

/** Export a fresh, consistent snapshot of the live database as a downloadable .db file. */
router.get('/backup/export', authenticate, checkPermission('settings'), (req, res, next) => {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const downloadName = `meo-backup-${timestamp}.db`;
  const tempFile = path.join(os.tmpdir(), `meo-export-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.db`);
  try {
    createConsistentBackupFile(tempFile);
    logAudit(req.user.id, req.user.username, req.user.role, `Exported database backup: ${downloadName}`, getClientIp(req));
    res.setHeader('Content-Type', 'application/x-sqlite3');
    res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
    res.setHeader('Cache-Control', 'private, no-store, max-age=0');
    res.sendFile(tempFile, (err) => {
      try { if (fs.existsSync(tempFile)) fs.unlinkSync(tempFile); } catch { /* ignore */ }
      if (err && !res.headersSent) next(err);
    });
  } catch (err) {
    try { if (fs.existsSync(tempFile)) fs.unlinkSync(tempFile); } catch { /* ignore */ }
    next(err);
  }
});

/** Export / download an existing saved backup file from server/backups. */
router.get('/backup/download/:filename', authenticate, checkPermission('settings'), (req, res) => {
  const resolved = resolveBackupFile(req.params.filename);
  if (!resolved || !fs.existsSync(resolved.full)) {
    return res.status(404).json({ error: 'Backup file not found' });
  }
  logAudit(req.user.id, req.user.username, req.user.role, `Downloaded database backup: ${resolved.safe}`, getClientIp(req));
  res.setHeader('Content-Type', 'application/x-sqlite3');
  res.setHeader('Content-Disposition', `attachment; filename="${resolved.safe}"`);
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.sendFile(resolved.full);
});

/** Import an uploaded .db backup file, validate it, save a copy, and restore it live. */
router.post('/backup/import', authenticate, checkPermission('settings'), uploadBackupFile, (req, res, next) => {
  const uploaded = req.file;
  if (!uploaded) {
    return res.status(400).json({ error: 'Please choose a SQLite backup file (.db) to import' });
  }
  const cleanupTemp = () => {
    try { if (fs.existsSync(uploaded.path)) fs.unlinkSync(uploaded.path); } catch { /* ignore */ }
  };

  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const savedFilename = `imported-${timestamp}.db`;
    const savedPath = path.join(backupsDir, savedFilename);

    const { safetyFilename, restoredCounts } = restoreFromBackupFile(uploaded.path);
    fs.renameSync(uploaded.path, savedPath);

    logAudit(
      req.user.id,
      req.user.username,
      req.user.role,
      `Imported and restored database backup: ${uploaded.originalname} (saved as ${savedFilename})`,
      getClientIp(req),
    );

    res.json({
      success: true,
      filename: savedFilename,
      safetyBackup: safetyFilename,
      restoredCounts,
      message: `Backup "${uploaded.originalname}" imported and restored successfully. A safety backup (${safetyFilename}) of your previous data was saved automatically.`,
    });
  } catch (err) {
    cleanupTemp();
    if (err.statusCode) return res.status(err.statusCode).json({ error: err.message });
    next(err);
  }
});

router.post('/restore', authenticate, checkPermission('settings'), (req, res, next) => {
  const resolved = resolveBackupFile(req.body?.filename);
  if (!resolved) return res.status(400).json({ error: 'Valid backup filename required' });
  if (!fs.existsSync(resolved.full)) return res.status(404).json({ error: 'Backup file not found' });
  try {
    const { safetyFilename, restoredCounts } = restoreFromBackupFile(resolved.full);
    logAudit(req.user.id, req.user.username, req.user.role, `Database restored from: ${resolved.safe}`, getClientIp(req));
    res.json({
      success: true,
      safetyBackup: safetyFilename,
      restoredCounts,
      message: `Database restored from ${resolved.safe}. A safety backup (${safetyFilename}) of your previous data was saved automatically.`,
    });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ error: err.message });
    next(err);
  }
});

router.delete('/backup/:filename', authenticate, checkPermission('settings'), (req, res) => {
  const resolved = resolveBackupFile(req.params.filename);
  if (!resolved || !fs.existsSync(resolved.full)) {
    return res.status(404).json({ error: 'Backup file not found' });
  }
  fs.unlinkSync(resolved.full);
  logAudit(req.user.id, req.user.username, req.user.role, `Deleted database backup: ${resolved.safe}`, getClientIp(req));
  res.json({ success: true });
});

router.get('/permit/:id/preview', authenticate, checkPermission('permits'), async (req, res) => {
  const permit = db.prepare(`
    SELECT p.*, c.full_name as client_name, c.address as client_address, c.email as client_email,
           e.full_name as approved_by_name,
           s.full_name as assigned_staff_name,
           s.role as assigned_staff_role
    FROM permits p
    JOIN clients c ON p.client_id = c.id
    LEFT JOIN users e ON p.approved_by = e.id
    LEFT JOIN users s ON p.assigned_staff_id = s.id
    WHERE p.id = ?
  `).get(req.params.id);
  if (!permit) return res.status(404).json({ error: 'Permit not found' });
  const office = db.prepare('SELECT * FROM office_info WHERE id = 1').get();
  const activeEngineer = db.prepare(
    "SELECT full_name FROM users WHERE role = 'municipal_engineer' AND status = 'active' ORDER BY id ASC LIMIT 1"
  ).get();
  const signatoryRows = db.prepare(
    "SELECT key, value FROM settings WHERE key IN ('assessed_by_name', 'assessed_by_title', 'approved_by_name', 'approved_by_title')"
  ).all();
  const storedSignatories = Object.fromEntries(signatoryRows.map((r) => [r.key, r.value]));
  const dynamicEngineerName = permit.approved_by_name
    || (permit.assigned_staff_role === 'municipal_engineer' ? permit.assigned_staff_name : null)
    || activeEngineer?.full_name
    || storedSignatories.approved_by_name
    || 'Municipal Engineer';
  const dynamicAssessedByName = (permit.assigned_staff_role !== 'municipal_engineer' && permit.assigned_staff_name)
    ? permit.assigned_staff_name
    : (storedSignatories.assessed_by_name || 'Engr. Jer Anthony F. Palo');
  const signatories = {
    assessed_by_name: dynamicAssessedByName,
    assessed_by_title: storedSignatories.assessed_by_title || 'Engineer II',
    approved_by_name: dynamicEngineerName,
    approved_by_title: storedSignatories.approved_by_title || 'Municipal Engineer / Building Official',
  };
  const verifyUrl = `PERMIT:${permit.application_no}:${permit.id}`;
  const qrCode = await QRCode.toDataURL(verifyUrl);
  res.json({ permit, office, signatories, qrCode });
});

module.exports = router;
