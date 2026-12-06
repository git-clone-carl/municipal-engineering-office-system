const db = require('../database/db');

function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function generateOP() {
  const year = new Date().getFullYear();
  const prefix = `OP-${year}-`;
  const row = db.prepare(`
    SELECT MAX(CAST(substr(or_number, ?) AS INTEGER)) AS max_seq
    FROM payments WHERE or_number LIKE ?
  `).get(prefix.length + 1, `${prefix}%`);
  let sequence = Number(row?.max_seq || 0) + 1;
  let opNumber = `${prefix}${String(sequence).padStart(5, '0')}`;
  while (db.prepare('SELECT id FROM payments WHERE or_number = ?').get(opNumber)) {
    sequence += 1;
    opNumber = `${prefix}${String(sequence).padStart(5, '0')}`;
  }
  return opNumber;
}

/**
 * Ensure an approved (or for_payment) permit has an Order of Payment record in
 * `payments`. If one already exists, returns it without duplicating.
 */
function ensureOrderOfPaymentForPermit(permit, actorUserId = null) {
  if (!permit || !['approved', 'for_payment'].includes(permit.status)) return null;
  const existing = db.prepare(
    'SELECT * FROM payments WHERE permit_id = ? ORDER BY id DESC LIMIT 1'
  ).get(permit.id);
  if (existing) return existing;

  const amountDue = round2(Math.max(0, Number(permit.total_fee || 0) - Number(permit.amount_paid || 0)));
  const opNumber = generateOP();
  const issuerId = actorUserId || permit.approved_by || permit.assigned_staff_id || null;
  const result = db.prepare(`
    INSERT INTO payments (or_number, permit_id, client_id, amount, payment_method, cashier_id, notes, status)
    VALUES (?, ?, ?, ?, 'cash', ?, 'Order of Payment issued for Municipal Treasurer''s Office', 'pending')
  `).run(opNumber, permit.id, permit.client_id, amountDue, issuerId);

  return db.prepare('SELECT * FROM payments WHERE id = ?').get(Number(result.lastInsertRowid));
}

/**
 * Backfill pending Orders of Payment for any non-archived approved permits that
 * do not yet have a payment record (e.g., permits approved before this update).
 */
function backfillApprovedOrdersOfPayment(actorUserId = null) {
  const missing = db.prepare(`
    SELECT p.*
    FROM permits p
    WHERE p.status IN ('approved', 'for_payment')
      AND COALESCE(p.is_archived, 0) = 0
      AND NOT EXISTS (SELECT 1 FROM payments pay WHERE pay.permit_id = p.id)
    ORDER BY p.approved_at ASC, p.id ASC
  `).all();

  if (missing.length === 0) return 0;

  let created = 0;
  db.exec('BEGIN IMMEDIATE');
  try {
    for (const permit of missing) {
      if (ensureOrderOfPaymentForPermit(permit, actorUserId)) created += 1;
    }
    db.exec('COMMIT');
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch { /* ignore */ }
    throw err;
  }
  return created;
}

module.exports = {
  round2,
  generateOP,
  ensureOrderOfPaymentForPermit,
  backfillApprovedOrdersOfPayment,
};
