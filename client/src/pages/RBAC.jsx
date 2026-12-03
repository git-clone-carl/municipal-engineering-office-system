import { useEffect, useState, useCallback } from 'react';
import { api } from '../api/client';
import { ROLE_LABELS } from '../components/UI';

// Admin is not editable here; its full access is enforced on the backend.
const roles = ['engineering_staff', 'municipal_engineer'];

const MODULE_LABELS = {
  audit_logs: 'Audit Logs',
  dashboard: 'Dashboard',
  payments: 'Payments',
  permits: 'Permits',
  rbac: 'RBAC',
  reports: 'Reports',
  settings: 'Settings',
  users: 'Users',
};

export default function RBAC() {
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadPermissions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getRbac();
      const rows = Array.isArray(data) ? data.filter((row) => row.module !== 'clients') : [];
      setPermissions(rows);
    } catch (err) {
      setError(err.message || 'Failed to load RBAC permissions.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPermissions();
  }, [loadPermissions]);

  const toggle = (rowIndex, role) => {
    setSuccess('');
    setPermissions((prev) => prev.map((row, index) => (
      index === rowIndex ? { ...row, [role]: row[role] ? 0 : 1 } : row
    )));
  };

  const save = async () => {
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await api.updateRbac(permissions);
      setSuccess('RBAC permissions updated successfully.');
    } catch (err) {
      setError(err.message || 'Failed to update RBAC permissions.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <h1 className="page-title">Role-Based Access Control</h1>
      <p className="page-subtitle">Control module access for each role</p>

      {error && (
        <div className="login-error" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <span>{error}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadPermissions}>
            Retry
          </button>
        </div>
      )}
      {success && <div className="badge badge-active" style={{ display: 'inline-block', marginBottom: 12 }}>{success}</div>}

      <div className="card">
        <div className="card-header">
          <h3>Role Permissions Matrix</h3>
          <button className="btn btn-primary" onClick={save} disabled={saving || loading || permissions.length === 0}>
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
        <div className="table-wrap">
          {loading ? <div className="loading">Loading RBAC...</div> : (
            <table>
              <thead>
                <tr>
                  <th>Module / Permission</th>
                  {roles.map((role) => <th key={role}>{ROLE_LABELS[role]}</th>)}
                </tr>
              </thead>
              <tbody>
                {permissions.length === 0 ? (
                  <tr>
                    <td colSpan={roles.length + 1} className="empty-state">
                      No role permissions found. Click Retry to reload.
                    </td>
                  </tr>
                ) : permissions.map((row, index) => (
                  <tr key={row.module}>
                    <td>{MODULE_LABELS[row.module] || row.module.replace(/_/g, ' ')}</td>
                    {roles.map((role) => (
                      <td key={role}>
                        <input
                          type="checkbox"
                          className="ui-checkbox"
                          checked={!!row[role]}
                          onChange={() => toggle(index, role)}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
