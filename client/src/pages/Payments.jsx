import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import {
  Icon, Modal, Pagination, PERMIT_TYPES, formatCurrency, formatDateTime,
} from '../components/UI';
import Receipt from '../components/Receipt';
import PermitAssessmentSheet from '../components/PermitAssessmentSheet';

export default function Payments() {
  const { user } = useAuth();
  const canManagePayments = ['admin', 'engineering_staff', 'municipal_engineer'].includes(user?.role);

  const [payments, setPayments] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [receiptData, setReceiptData] = useState(null);
  const [previewData, setPreviewData] = useState(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const d = await api.getPayments({ search, page, limit: 10 });
      setPayments(d.payments || []);
      setTotal(d.total || 0);
    } catch (err) {
      if (!silent) setError(err.message);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const timer = setInterval(() => { load(true); }, 10000);
    return () => clearInterval(timer);
  }, [load]);

  const handleMarkPaid = async (payment) => {
    if (!confirm(`Confirm that client returned with Treasurer's Office receipt and mark ${payment.or_number} (${payment.application_no}) as PAID?`)) {
      return;
    }
    setError('');
    setSuccess('');
    setBusyId(`paid-${payment.id}`);
    try {
      await api.markPaymentPaid(payment.id);
      setPayments((prev) => prev.map((row) => (
        row.id === payment.id
          ? {
            ...row,
            status: 'paid',
            permit_status: row.permit_status === 'released' ? 'released' : 'paid',
          }
          : row
      )));
      setSuccess(`${payment.application_no} (${payment.or_number}) has been marked as PAID and is now ready for release.`);
      await load(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleReleasePermit = async (payment) => {
    if (!confirm(`Mark ${payment.application_no} (${payment.client_name}) as RELEASED?`)) {
      return;
    }
    setError('');
    setSuccess('');
    setBusyId(`release-${payment.permit_id}`);
    try {
      await api.releasePermit(payment.permit_id);
      setPayments((prev) => prev.map((row) => (
        row.permit_id === payment.permit_id
          ? { ...row, permit_status: 'released' }
          : row
      )));
      setSuccess(`${payment.application_no} (${payment.client_name}) has been marked as RELEASED.`);
      await load(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const openOrderModal = async (payment) => {
    setError('');
    try {
      const data = await api.getReceipt(payment.id);
      setReceiptData(data);
      setModal('receipt');
    } catch (err) {
      setError(err.message);
    }
  };

  const openPermitPaper = async (payment) => {
    setError('');
    try {
      const data = await api.getPermitPreview(payment.permit_id);
      setPreviewData(data);
      setModal('preview');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <h1 className="page-title">Order of Payment &amp; Payments</h1>
      <p className="page-subtitle">
        View issued Orders of Payment for approved permits, mark as paid once the client returns from the Treasurer&apos;s Office, and mark paid permits as released.
      </p>

      {error && !modal && <div className="login-error">{error}</div>}
      {success && <div className="alert-success">{success}</div>}

      <div className="toolbar">
        <div className="toolbar-left">
          <input
            className="form-control"
            style={{ width: 280 }}
            placeholder="Search Order No., client, application..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          {loading ? <div className="loading">Loading payment records...</div> : (
            <table>
              <thead>
                <tr>
                  <th>Order No.</th>
                  <th>Date</th>
                  <th>Client</th>
                  <th>Application</th>
                  <th>Permit Type</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Issued By</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {payments.length === 0 ? (
                  <tr><td colSpan={9} className="empty-state">No Order of Payment records found.</td></tr>
                ) : payments.map((p) => {
                  const isPending = p.status === 'pending';
                  const isReleased = p.permit_status === 'released';
                  const isPaidReadyForRelease = !isPending && p.permit_status === 'paid';
                  return (
                    <tr key={p.id}>
                      <td><strong>{p.or_number}</strong></td>
                      <td>{formatDateTime(p.payment_date)}</td>
                      <td>{p.client_name}</td>
                      <td>{p.application_no}</td>
                      <td>{PERMIT_TYPES[p.permit_type] || p.permit_type}</td>
                      <td>{formatCurrency(p.amount)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                          <span className={`badge badge-${isPending ? 'for_payment' : 'paid'}`}>
                            {isPending ? 'Unpaid (Order Issued)' : 'Paid'}
                          </span>
                          {isReleased && (
                            <span className="badge badge-released">Released</span>
                          )}
                        </div>
                      </td>
                      <td>{p.cashier_name || '-'}</td>
                      <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openOrderModal(p)}
                        >
                          <Icon name="print" size={14} /> Order of Payment
                        </button>
                        {isPending && canManagePayments && (
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            disabled={busyId === `paid-${p.id}`}
                            onClick={() => handleMarkPaid(p)}
                          >
                            <Icon name="payments" size={14} />
                            {busyId === `paid-${p.id}` ? 'Saving...' : 'Mark as Paid'}
                          </button>
                        )}
                        {isPaidReadyForRelease && canManagePayments && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={busyId === `release-${p.permit_id}`}
                            onClick={() => handleReleasePermit(p)}
                          >
                            <Icon name="check" size={14} />
                            {busyId === `release-${p.permit_id}` ? 'Releasing...' : 'Mark as Released'}
                          </button>
                        )}
                        {isReleased && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => openPermitPaper(p)}
                          >
                            <Icon name="file" size={14} /> Release Paper
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        <div style={{ padding: '0 16px' }}>
          <Pagination page={page} limit={10} total={total} onPageChange={setPage} />
        </div>
      </div>

      <Modal
        open={modal === 'receipt'}
        onClose={() => { setModal(null); setReceiptData(null); }}
        title="Order of Payment"
        large
      >
        {receiptData && <Receipt data={receiptData} />}
      </Modal>

      <Modal
        open={modal === 'preview'}
        onClose={() => { setModal(null); setPreviewData(null); }}
        title="Release Paper / Permit Preview"
        large
      >
        {previewData && <PermitAssessmentSheet data={previewData} />}
      </Modal>
    </div>
  );
}
