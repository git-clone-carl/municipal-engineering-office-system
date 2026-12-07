import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { Icon, Pagination, parseServerDate } from '../components/UI';

function formatAuditDate(log) {
  const dt = parseServerDate(log.created_at);
  if (!dt || Number.isNaN(dt.getTime())) return log.date || '-';
  return dt.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatAuditTime(log) {
  const dt = parseServerDate(log.created_at);
  if (!dt || Number.isNaN(dt.getTime())) return log.time || '-';
  return dt.toLocaleTimeString('en-PH', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadLogs = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const d = await api.getAuditLogs({ search, page, limit: 20 });
      setLogs(d.logs || []);
      setTotal(d.total || 0);
    } catch {
      /* ignore transient poll error */
    } finally {
      if (!silent) setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  // Real-time SSE + polling so logins and actions show up immediately.
  useEffect(() => {
    let es;
    try {
      es = new EventSource(api.getNotificationStreamUrl());
      es.addEventListener('update', (evt) => {
        try {
          const parsed = JSON.parse(evt.data);
          if (parsed?.event === 'audit') {
            loadLogs(true);
          }
        } catch {
          loadLogs(true);
        }
      });
    } catch {
      /* fallback to polling */
    }

    const timer = setInterval(() => loadLogs(true), 3000);
    return () => {
      clearInterval(timer);
      if (es) es.close();
    };
  }, [loadLogs]);

  return (
    <div>
      <div className="page-header-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h1 className="page-title" style={{ marginBottom: 0 }}>Audit Logs</h1>
            <span className="live-pill">
              <span className="live-dot" /> Live
            </span>
          </div>
          <p className="page-subtitle">Track system activity and security events in real time</p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => loadLogs(false)}>
          <Icon name="refresh" size={14} /> Refresh
        </button>
      </div>

      <div className="toolbar">
        <div className="toolbar-left">
          <input
            className="form-control"
            style={{ width: 280 }}
            placeholder="Search user, role, or action..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          {loading ? <div className="loading">Loading logs...</div> : (
            <table>
              <thead>
                <tr><th>Log ID</th><th>User</th><th>Role</th><th>Action</th><th>Date</th><th>Time</th><th>IP Address</th></tr>
              </thead>
              <tbody>
                {logs.length === 0 ? (
                  <tr><td colSpan={7} className="empty-state">No audit logs found.</td></tr>
                ) : logs.map((log) => (
                  <tr key={log.id}>
                    <td>LOG-{String(log.id).padStart(5, '0')}</td>
                    <td>{log.username || '-'}</td>
                    <td>{log.role || '-'}</td>
                    <td>{log.action}</td>
                    <td>{formatAuditDate(log)}</td>
                    <td>{formatAuditTime(log)}</td>
                    <td>{log.ip_address || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div style={{ padding: '0 16px' }}>
          <Pagination page={page} limit={20} total={total} onPageChange={setPage} />
        </div>
      </div>
    </div>
  );
}
