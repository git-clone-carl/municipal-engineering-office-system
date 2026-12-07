import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Icon, formatCurrency, formatDateTime, timeAgo, PERMIT_TYPES, STATUS_LABELS, DOCUMENT_STATUS_LABELS } from '../components/UI';

const PIE_COLORS = ['#0f172a', '#732020', '#15803d', '#d97706', '#2563eb', '#64748b'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatMonthLabel(ym) {
  if (!ym) return '';
  const parts = String(ym).split('-');
  if (parts.length === 2) {
    const idx = Number(parts[1]) - 1;
    if (idx >= 0 && idx < 12) return `${MONTH_NAMES[idx]} ${parts[0]}`;
  }
  return ym;
}

export default function Dashboard() {
  const { user, hasAccess } = useAuth();
  const navigate = useNavigate();
  const isClient = user?.role === 'viewer';
  const [stats, setStats] = useState(null);
  const [monthly, setMonthly] = useState([]);
  const [distribution, setDistribution] = useState([]);
  const [activities, setActivities] = useState([]);
  const [engineerRemarks, setEngineerRemarks] = useState([]);
  const [recentNotifs, setRecentNotifs] = useState([]);
  const [feedTab, setFeedTab] = useState('notifications');
  const [liveToast, setLiveToast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [, setNowTick] = useState(0);
  const toastTimerRef = useRef(null);

  const loadDashboard = useCallback(() => {
    Promise.all([
      api.getDashboardStats(),
      api.getMonthlyPermits(),
      api.getStatusDistribution(),
      api.getRecentActivities(),
      api.getEngineerRemarks(),
      api.getNotifications().catch(() => ({ notifications: [] })),
    ]).then(([s, m, d, a, r, n]) => {
      setStats(s);
      setMonthly(m.map((x) => ({ ...x, label: formatMonthLabel(x.month) })));
      setDistribution(d.map((x) => ({ name: STATUS_LABELS[x.status] || x.status, value: x.count, status: x.status })));
      setActivities((a || []).slice(0, 6));
      setEngineerRemarks((r || []).slice(0, 5));
      setRecentNotifs((n?.notifications || []).slice(0, 5));
    }).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadDashboard();

    let es;
    try {
      es = new EventSource(api.getNotificationStreamUrl());
      es.addEventListener('update', (evt) => {
        loadDashboard();
        try {
          const parsed = JSON.parse(evt.data);
          if (parsed?.payload?.title) {
            setLiveToast({
              title: parsed.payload.title,
              message: parsed.payload.message,
              permitId: parsed.payload.permitId,
            });
            clearTimeout(toastTimerRef.current);
            toastTimerRef.current = setTimeout(() => setLiveToast(null), 8000);
          }
        } catch {
          /* ignore */
        }
      });
    } catch {
      /* fallback to polling */
    }

    const timer = setInterval(loadDashboard, 5000);
    const clockTimer = setInterval(() => setNowTick((t) => t + 1), 15000);
    return () => {
      clearInterval(timer);
      clearInterval(clockTimer);
      clearTimeout(toastTimerRef.current);
      if (es) es.close();
    };
  }, [loadDashboard]);

  if (loading || !stats) return <div className="loading">Loading dashboard...</div>;

  const statCards = [
    { label: isClient ? 'My Applications' : 'Total Clients', value: isClient ? stats.pendingRequests + stats.approvedPermits : stats.totalClients, icon: 'clients' },
    { label: 'Pending Requests', value: stats.pendingRequests, icon: 'permits' },
    { label: 'Approved Permits', value: stats.approvedPermits, icon: 'shield' },
    { label: 'Released Documents', value: stats.releasedDocs, icon: 'reports' },
  ];

  const canAddPermit = hasAccess('permits');

  return (
    <div>
      <div className="page-header-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Summary of municipal engineering permits, payments, and recent activity</p>
        </div>
        {canAddPermit && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate('/permits?action=new')}
          >
            <Icon name="plus" size={16} /> New Permit Application
          </button>
        )}
      </div>

      {liveToast && (
        <div
          className="dashboard-queue-banner"
          style={{ justifyContent: 'space-between', cursor: liveToast.permitId ? 'pointer' : 'default' }}
          onClick={() => {
            if (liveToast.permitId) navigate(`/permits?open=${liveToast.permitId}`);
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Icon name="bell" size={16} />
            <span><strong>{liveToast.title}:</strong> {liveToast.message}</span>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={(e) => { e.stopPropagation(); setLiveToast(null); }}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Primary KPI Summary */}
      <div className="stat-grid">
        {statCards.map((s) => (
          <div key={s.label} className="stat-card">
            <div className="icon">
              <Icon name={s.icon} size={20} />
            </div>
            <div className="label">{s.label}</div>
            <div className="value">{s.value}</div>
          </div>
        ))}
      </div>

      {/* Compact Financial & Queue Strip */}
      {!isClient && (
        <div className="summary-strip">
          <div className="summary-strip-item">
            <span className="summary-strip-label">For Approval</span>
            <strong className="summary-strip-value">{stats.forApproval}</strong>
          </div>
          <div className="summary-strip-item">
            <span className="summary-strip-label">Awaiting Payment</span>
            <strong className="summary-strip-value">{stats.awaitingPayment}</strong>
          </div>
          <div className="summary-strip-item">
            <span className="summary-strip-label">Today&apos;s Transactions</span>
            <strong className="summary-strip-value">{stats.todayTransactions}</strong>
          </div>
          <div className="summary-strip-item">
            <span className="summary-strip-label">Monthly Revenue</span>
            <strong className="summary-strip-value" style={{ color: 'var(--gumaca-maroon)' }}>{formatCurrency(stats.monthlyRevenue)}</strong>
          </div>
        </div>
      )}

      {/* Compact 2-Column Charts */}
      <div className="chart-grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Monthly Applications</h3>
            </div>
            <span className="chart-meta-pill">
              {monthly.reduce((sum, item) => sum + Number(item.count || 0), 0)} total
            </span>
          </div>
          <div className="card-body" style={{ height: 240 }}>
            {monthly.length > 0 ? (
              <ResponsiveContainer>
                <BarChart data={monthly} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="label" fontSize={12} stroke="#71717a" axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} fontSize={12} stroke="#71717a" axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: '#f4f4f5' }}
                    contentStyle={{ borderRadius: 12, border: '1px solid #e4e4e7', boxShadow: 'none', fontSize: 12.5 }}
                  />
                  <Bar dataKey="count" name="Applications" fill="#732020" maxBarSize={44} radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <div className="empty-state">No permit data yet</div>}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Status Breakdown</h3>
            <span className="chart-meta-pill">
              {distribution.reduce((sum, item) => sum + Number(item.value || 0), 0)} applications
            </span>
          </div>
          <div className="card-body" style={{ minHeight: 240, display: 'flex', alignItems: 'center' }}>
            {distribution.length > 0 ? (() => {
              const totalCount = distribution.reduce((sum, item) => sum + Number(item.value || 0), 0);
              return (
                <div className="donut-breakdown-layout">
                  <div className="donut-chart-wrap">
                    <ResponsiveContainer width="100%" height={190}>
                      <PieChart>
                        <Pie
                          data={distribution}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={56}
                          outerRadius={82}
                          paddingAngle={3}
                          cornerRadius={6}
                          stroke="none"
                        >
                          {distribution.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                        </Pie>
                        <Tooltip
                          contentStyle={{ borderRadius: 12, border: '1px solid #e4e4e7', boxShadow: 'none', fontSize: 12.5 }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="donut-center-label">
                      <strong>{totalCount}</strong>
                      <span>Total</span>
                    </div>
                  </div>
                  <div className="donut-legend">
                    {distribution.map((item, i) => {
                      const pct = totalCount > 0 ? Math.round((item.value / totalCount) * 100) : 0;
                      return (
                        <div key={item.name} className="donut-legend-row">
                          <div className="donut-legend-left">
                            <span className="donut-legend-dot" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                            <span className="donut-legend-name">{item.name}</span>
                          </div>
                          <div className="donut-legend-right">
                            <strong>{item.value}</strong>
                            <span>{pct}%</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })() : <div className="empty-state" style={{ width: '100%' }}>No permit data yet</div>}
          </div>
        </div>
      </div>

      {/* Compact 2-Column Activity & Updates Summary */}
      <div className="chart-grid-2">
        <div className="card">
          <div className="card-header">
            <h3>Recent Applications</h3>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate('/permits')}>
              View All
            </button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {activities.length === 0 ? (
                  <tr><td colSpan={4} className="empty-state">No recent applications</td></tr>
                ) : activities.map((a, i) => (
                  <tr key={i}>
                    <td><strong>{a.client_name}</strong></td>
                    <td>{PERMIT_TYPES[a.permit_type] || a.permit_type}</td>
                    <td><span className={`badge badge-${a.status}`}>{STATUS_LABELS[a.status] || a.status}</span></td>
                    <td style={{ color: 'var(--text-light)', fontSize: 12 }}>{timeAgo(a.date_time)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header" style={{ flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h3>Latest Updates</h3>
              <span className="live-pill"><span className="live-dot" /> Live</span>
            </div>
            <div className="tabs" style={{ marginBottom: 0 }}>
              <button
                type="button"
                className={`tab ${feedTab === 'notifications' ? 'active' : ''}`}
                onClick={() => setFeedTab('notifications')}
              >
                Notifications ({recentNotifs.length})
              </button>
              <button
                type="button"
                className={`tab ${feedTab === 'remarks' ? 'active' : ''}`}
                onClick={() => setFeedTab('remarks')}
              >
                Remarks ({engineerRemarks.length})
              </button>
            </div>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {feedTab === 'notifications' ? (
              recentNotifs.length === 0 ? (
                <div className="empty-state" style={{ padding: 20 }}>No notifications yet.</div>
              ) : (
                <div className="remarks-feed">
                  {recentNotifs.map((n) => (
                    <div
                      key={n.id}
                      className="remarks-feed-item"
                      onClick={() => n.permit_id && navigate(`/permits?open=${n.permit_id}`)}
                      style={{ cursor: n.permit_id ? 'pointer' : 'default' }}
                    >
                      <div className="remarks-feed-top">
                        <strong>{n.title}</strong>
                        <span className="doc-meta" title={formatDateTime(n.created_at)}>{timeAgo(n.created_at)}</span>
                      </div>
                      <div className="remarks-feed-body">{n.message}</div>
                    </div>
                  ))}
                </div>
              )
            ) : (
              engineerRemarks.length === 0 ? (
                <div className="empty-state" style={{ padding: 20 }}>No engineer remarks yet.</div>
              ) : (
                <div className="remarks-feed">
                  {engineerRemarks.map((item) => (
                    <div
                      key={`${item.source}-${item.id}`}
                      className="remarks-feed-item"
                      onClick={() => navigate(`/permits?open=${item.permit_id}`)}
                      style={{ cursor: 'pointer' }}
                    >
                      <div className="remarks-feed-top">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <strong>{item.application_no}</strong>
                          <span className={`badge badge-${item.status}`}>
                            {DOCUMENT_STATUS_LABELS[item.status] || STATUS_LABELS[item.status] || item.status}
                          </span>
                        </div>
                        <span className="doc-meta">{timeAgo(item.created_at)}</span>
                      </div>
                      <div className="remarks-feed-body">
                        {item.remarks ? `"${item.remarks}"` : 'No remarks text'}
                        {item.engineer_name && <span className="doc-meta" style={{ marginLeft: 6 }}>&mdash; {item.engineer_name}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
