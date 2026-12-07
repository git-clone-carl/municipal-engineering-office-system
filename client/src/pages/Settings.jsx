import { useEffect, useRef, useState } from 'react';
import { api } from '../api/client';
import { Icon, formatDateTime, formatFileSize } from '../components/UI';

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Settings() {
  const [tab, setTab] = useState('office');
  const [office, setOffice] = useState(null);
  const [system, setSystem] = useState({});
  const [backupInfo, setBackupInfo] = useState({ backups: [], lastBackup: null });
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const importInputRef = useRef(null);

  const load = async () => {
    setLoading(true);
    try {
      const [officeData, systemData, backupData] = await Promise.all([
        api.getOfficeInfo(),
        api.getSystemSettings(),
        api.getBackupInfo(),
      ]);
      setOffice(officeData);
      setSystem(systemData);
      setBackupInfo(backupData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const clearMessages = () => {
    setError('');
    setSuccess('');
  };

  const saveOffice = async () => {
    clearMessages();
    try {
      await api.updateOfficeInfo(office);
      setSuccess('Office information updated.');
    } catch (err) {
      setError(err.message);
    }
  };

  const saveSystem = async () => {
    clearMessages();
    try {
      await api.updateSystemSettings(system);
      setSuccess('System settings updated.');
    } catch (err) {
      setError(err.message);
    }
  };

  const backupNow = async () => {
    clearMessages();
    setBusyAction('backup');
    try {
      const res = await api.createBackup();
      await load();
      setSuccess(`Backup created successfully (${res.filename}).`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyAction('');
    }
  };

  const exportCurrentBackup = async () => {
    clearMessages();
    setBusyAction('export');
    try {
      const blob = await api.exportBackup();
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      triggerBlobDownload(blob, `meo-backup-${stamp}.db`);
      setSuccess('Database backup exported and downloaded.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyAction('');
    }
  };

  const downloadSavedBackup = async (filename) => {
    clearMessages();
    setBusyAction(`download-${filename}`);
    try {
      const blob = await api.downloadBackup(filename);
      triggerBlobDownload(blob, filename);
      setSuccess(`Exported backup "${filename}".`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyAction('');
    }
  };

  const handleImportFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!/\.(db|sqlite|sqlite3)$/i.test(file.name)) {
      setError('Please select a valid SQLite backup file (.db, .sqlite, or .sqlite3).');
      return;
    }

    if (!confirm(`Import and restore "${file.name}"?\n\nThis will replace the current database with the imported backup. A safety backup of your current data will be created automatically first.`)) {
      return;
    }

    clearMessages();
    setBusyAction('import');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const result = await api.importBackup(formData);
      await load();
      setSuccess(result.message || `Backup "${file.name}" imported and restored successfully.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyAction('');
    }
  };

  const restore = async (filename) => {
    if (!confirm(`Restore backup "${filename}"?\n\nA safety backup of your current data will be created automatically before restoring.`)) return;
    clearMessages();
    setBusyAction(`restore-${filename}`);
    try {
      const result = await api.restoreBackup(filename);
      await load();
      setSuccess(result.message || `Database restored from ${filename}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyAction('');
    }
  };

  const deleteSavedBackup = async (filename) => {
    if (!confirm(`Permanently delete backup "${filename}"?`)) return;
    clearMessages();
    setBusyAction(`delete-${filename}`);
    try {
      await api.deleteBackup(filename);
      await load();
      setSuccess(`Deleted backup "${filename}".`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyAction('');
    }
  };

  if (loading) return <div className="loading">Loading settings...</div>;

  return (
    <div>
      <h1 className="page-title">Settings</h1>
      <p className="page-subtitle">Manage office, LAN, security, and backup settings</p>

      {error && <div className="login-error">{error}</div>}
      {success && <div className="alert-success">{success}</div>}

      <div className="tabs">
        <button className={`tab ${tab === 'office' ? 'active' : ''}`} onClick={() => { clearMessages(); setTab('office'); }}>Office Info</button>
        <button className={`tab ${tab === 'system' ? 'active' : ''}`} onClick={() => { clearMessages(); setTab('system'); }}>LAN &amp; Fees</button>
        <button className={`tab ${tab === 'backup' ? 'active' : ''}`} onClick={() => { clearMessages(); setTab('backup'); }}>Backup / Restore</button>
      </div>

      {tab === 'office' && office && (
        <div className="card">
          <div className="card-header">
            <h3>Office Information</h3>
            <button className="btn btn-primary" onClick={saveOffice}>Save Changes</button>
          </div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group">
                <label>Office Name</label>
                <input className="form-control" value={office.office_name || ''} onChange={(e) => setOffice({ ...office, office_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Municipality</label>
                <input className="form-control" value={office.municipality || ''} onChange={(e) => setOffice({ ...office, municipality: e.target.value })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Contact Number</label>
                <input className="form-control" value={office.contact_number || ''} onChange={(e) => setOffice({ ...office, contact_number: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input className="form-control" value={office.email || ''} onChange={(e) => setOffice({ ...office, email: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label>Address</label>
              <input className="form-control" value={office.address || ''} onChange={(e) => setOffice({ ...office, address: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Municipal Engineer</label>
              <input className="form-control" value={office.municipal_engineer || ''} onChange={(e) => setOffice({ ...office, municipal_engineer: e.target.value })} />
            </div>
          </div>
        </div>
      )}

      {tab === 'system' && (
        <div className="card">
          <div className="card-header">
            <h3>LAN Configuration</h3>
            <button className="btn btn-primary" onClick={saveSystem}>Save Changes</button>
          </div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group">
                <label>Server Name</label>
                <input className="form-control" value={system.server_name || ''} onChange={(e) => setSystem({ ...system, server_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Local IP Address</label>
                <input className="form-control" value={system.local_ip || ''} onChange={(e) => setSystem({ ...system, local_ip: e.target.value })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Subnet Mask</label>
                <input className="form-control" value={system.subnet_mask || ''} onChange={(e) => setSystem({ ...system, subnet_mask: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Gateway</label>
                <input className="form-control" value={system.gateway || ''} onChange={(e) => setSystem({ ...system, gateway: e.target.value })} />
              </div>
            </div>
            <div className="form-row-3">
              <div className="form-group">
                <label>Building Permit Fee</label>
                <input className="form-control" value={system.permit_fee_building || ''} onChange={(e) => setSystem({ ...system, permit_fee_building: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Electrical Permit Fee</label>
                <input className="form-control" value={system.permit_fee_electrical || ''} onChange={(e) => setSystem({ ...system, permit_fee_electrical: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Occupancy Permit Fee</label>
                <input className="form-control" value={system.permit_fee_occupancy || ''} onChange={(e) => setSystem({ ...system, permit_fee_occupancy: e.target.value })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Certificate of Annual Inspection Fee</label>
                <input className="form-control" value={system.permit_fee_annual_inspection || ''} onChange={(e) => setSystem({ ...system, permit_fee_annual_inspection: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Certificate Fee</label>
                <input className="form-control" value={system.permit_fee_certificate || ''} onChange={(e) => setSystem({ ...system, permit_fee_certificate: e.target.value })} />
              </div>
            </div>
            <hr style={{ margin: '18px 0', border: 'none', borderTop: '1px solid var(--border-color)' }} />
            <h4 style={{ margin: '0 0 12px' }}>Printed Permit Signatories</h4>
            <div className="form-row">
              <div className="form-group">
                <label>Assessed By (Name)</label>
                <input className="form-control" value={system.assessed_by_name || 'Engr. Jer Anthony F. Palo'} onChange={(e) => setSystem({ ...system, assessed_by_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Assessed By (Title)</label>
                <input className="form-control" value={system.assessed_by_title || 'Engineer III'} onChange={(e) => setSystem({ ...system, assessed_by_title: e.target.value })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Approved By (Name)</label>
                <input className="form-control" value={system.approved_by_name || 'Engr. Aireen Mañago-Ubas'} onChange={(e) => setSystem({ ...system, approved_by_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Approved By (Title)</label>
                <input className="form-control" value={system.approved_by_title || 'Building Official'} onChange={(e) => setSystem({ ...system, approved_by_title: e.target.value })} />
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'backup' && (
        <div className="card">
          <div className="card-header" style={{ flexWrap: 'wrap', gap: 10 }}>
            <h3>Database Backup &amp; Restore</h3>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!!busyAction}
                onClick={backupNow}
              >
                {busyAction === 'backup' ? 'Creating...' : 'Backup Now'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={!!busyAction}
                onClick={exportCurrentBackup}
              >
                <Icon name="download" size={16} />
                {busyAction === 'export' ? 'Exporting...' : 'Export Backup (.db)'}
              </button>
              <button
                type="button"
                className="btn btn-success"
                disabled={!!busyAction}
                onClick={() => importInputRef.current?.click()}
              >
                <Icon name="upload" size={16} />
                {busyAction === 'import' ? 'Importing...' : 'Import Backup (.db)'}
              </button>
              <input
                ref={importInputRef}
                type="file"
                accept=".db,.sqlite,.sqlite3"
                style={{ display: 'none' }}
                onChange={handleImportFileChange}
              />
            </div>
          </div>
          <div className="card-body">
            <p className="page-subtitle" style={{ marginBottom: 14 }}>
              Export a full SQLite backup file (<code>.db</code>) to save on your computer or external drive, or import a previously exported backup to restore your data. A safety backup is created automatically before every restore.
            </p>
            <div className="form-group">
              <label>Last Backup</label>
              <p>{backupInfo.lastBackup ? `${backupInfo.lastBackup.filename} - ${formatDateTime(backupInfo.lastBackup.date)}` : 'No backup created yet.'}</p>
            </div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Filename</th><th>Size</th><th>Date</th><th>Actions</th></tr></thead>
                <tbody>
                  {backupInfo.backups.length === 0 ? (
                    <tr><td colSpan={4} className="empty-state">No saved backups yet. Click &ldquo;Backup Now&rdquo; or &ldquo;Export Backup (.db)&rdquo; to create one.</td></tr>
                  ) : backupInfo.backups.map((backup) => (
                    <tr key={backup.filename}>
                      <td><strong>{backup.filename}</strong></td>
                      <td>{formatFileSize(backup.size)}</td>
                      <td>{formatDateTime(backup.date)}</td>
                      <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={!!busyAction}
                          onClick={() => downloadSavedBackup(backup.filename)}
                        >
                          {busyAction === `download-${backup.filename}` ? 'Exporting...' : 'Export'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={!!busyAction}
                          onClick={() => restore(backup.filename)}
                        >
                          {busyAction === `restore-${backup.filename}` ? 'Restoring...' : 'Restore'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={!!busyAction}
                          onClick={() => deleteSavedBackup(backup.filename)}
                        >
                          {busyAction === `delete-${backup.filename}` ? 'Deleting...' : 'Delete'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
