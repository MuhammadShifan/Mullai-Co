import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  CreditCard,
  MessageCircle,
  QrCode,
  RefreshCw,
  Save,
} from 'lucide-react';
import { apiRequest } from '../utils/api';

const formatExactDateTime = (isoDate) => {
  if (!isoDate) return '—';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '—';
  const datePart = d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timePart = d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
  return `${datePart}, ${timePart}`;
};

export default function AdminPayments() {
  const [upiId, setUpiId] = useState('');
  const [merchantName, setMerchantName] = useState('Mullai & Co');
  const [savingConfig, setSavingConfig] = useState(false);
  const [configMsg, setConfigMsg] = useState('');

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [confirmingRef, setConfirmingRef] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadConfig = useCallback(async () => {
    try {
      const data = await apiRequest('/settings/upi');
      if (data?.upiId) setUpiId(data.upiId);
      if (data?.merchantName) setMerchantName(data.merchantName);
    } catch {
      // ignore
    }
  }, []);

  const loadPayments = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const data = await apiRequest('/admin/payments', { tokenType: 'admin' });
      setLogs(Array.isArray(data) ? data : []);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load online payments');
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConfig();
    loadPayments();
    const interval = window.setInterval(loadPayments, 10000);
    return () => window.clearInterval(interval);
  }, [loadConfig, loadPayments]);

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    try {
      setSavingConfig(true);
      setConfigMsg('');
      setErrorMsg('');
      const res = await apiRequest('/admin/settings/upi', {
        method: 'PUT',
        body: { upiId: upiId.trim(), merchantName: merchantName.trim() },
        tokenType: 'admin',
      });
      setUpiId(res.upiId);
      setMerchantName(res.merchantName);
      setConfigMsg('UPI settings saved! All new customer QR codes will use this UPI ID.');
      window.setTimeout(() => setConfigMsg(''), 3500);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save UPI settings');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleConfirmReceived = async (paymentRefCode) => {
    try {
      setConfirmingRef(paymentRefCode);
      setErrorMsg('');
      await apiRequest(`/admin/payments/${paymentRefCode}/confirm`, {
        method: 'POST',
        tokenType: 'admin',
      });
      await loadPayments();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to confirm payment');
    } finally {
      setConfirmingRef('');
    }
  };

  const buildWhatsAppOtpLink = (log) => {
    const digits = String(log.customerPhone || '').replace(/\D/g, '');
    const cleanPhone = digits.length === 10 ? `91${digits}` : digits;
    const text = `Vanakkam ${log.customerName || 'Customer'}!
Your UPI Payment of ₹${Number(log.amount || 0).toLocaleString('en-IN')} (Ref: ${
      log.paymentRefCode
    }) for Mullai & Co ${log.referenceType} ${
      log.referenceDisplayId || ''
    } is *PAID & CONFIRMED*.

Your 4-Digit Handover Security OTP: *${log.handoverOtp}*
Please share your Name and this OTP at handover.`;
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div>
          <h2 className="h4 fw-bold text-maroon mb-1 d-flex align-items-center gap-2">
            <CreditCard size={22} />
            Online Payments &amp; Shop UPI Config
          </h2>
          <p className="small text-muted mb-0">
            Zero-fee direct UPI QR payments • Auto-webhook &amp; 1-click admin confirmation
          </p>
        </div>
        <button
          type="button"
          onClick={loadPayments}
          disabled={loading}
          className="btn btn-outline-maroon btn-sm rounded-3 px-3 py-2 d-inline-flex align-items-center gap-1 fw-bold"
        >
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      {/* Top Config Bar: Active Shop UPI ID & Merchant Display Name */}
      <form
        onSubmit={handleSaveConfig}
        className="mullai-card p-3 p-md-4 d-flex flex-column gap-3"
        style={{ borderTop: '4px solid #7A1C1C' }}
      >
        <div className="d-flex align-items-center gap-2">
          <QrCode size={18} className="text-maroon" />
          <span className="fw-bold text-dark">Active Shop UPI Switcher</span>
          <span className="badge rounded-pill bg-gold text-maroon fw-bold">Instant Live Update</span>
        </div>

        <div className="row g-3 align-items-end">
          <div className="col-12 col-md-5">
            <label className="form-label small fw-bold mb-1">Active Shop UPI ID *</label>
            <input
              type="text"
              required
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="e.g. your-test-upi@okaxis"
              className="form-control fw-semibold rounded-3"
            />
          </div>
          <div className="col-12 col-md-4">
            <label className="form-label small fw-bold mb-1">Merchant Display Name *</label>
            <input
              type="text"
              required
              value={merchantName}
              onChange={(e) => setMerchantName(e.target.value)}
              placeholder="Mullai & Co"
              className="form-control fw-semibold rounded-3"
            />
          </div>
          <div className="col-12 col-md-3">
            <button
              type="submit"
              disabled={savingConfig}
              className="btn btn-maroon w-100 rounded-3 py-2 fw-bold d-inline-flex align-items-center justify-content-center gap-2"
            >
              <Save size={15} className="text-gold" />
              {savingConfig ? 'Saving...' : 'Save UPI Config'}
            </button>
          </div>
        </div>

        {configMsg && (
          <div className="alert alert-success py-2 small fw-semibold mb-0">{configMsg}</div>
        )}
      </form>

      {errorMsg && (
        <div className="alert alert-danger py-2 small fw-semibold mb-0">{errorMsg}</div>
      )}

      {/* Live Online Payments Table */}
      <div className="mullai-card overflow-hidden">
        <div className="p-3 border-bottom bg-light d-flex align-items-center justify-content-between">
          <span className="fw-bold text-maroon small text-uppercase">
            Live Online Payments Log ({logs.length})
          </span>
        </div>

        {loading && logs.length === 0 ? (
          <div className="p-5 text-center small text-muted">Loading payment logs...</div>
        ) : logs.length === 0 ? (
          <div className="p-5 text-center small text-muted">No online payment attempts yet.</div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Date &amp; Exact Time</th>
                  <th>Customer Name &amp; Phone</th>
                  <th>Order / List ID &amp; Ref Code</th>
                  <th>Paid Amount</th>
                  <th>App</th>
                  <th>Status &amp; Source</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => {
                  const isPaid = log.status === 'Paid';
                  const displayTime = formatExactDateTime(log.paidAt || log.createdAt);

                  return (
                    <tr key={log._id || log.paymentRefCode}>
                      <td className="small text-dark text-nowrap">{displayTime}</td>
                      <td>
                        <div className="small fw-bold text-dark">
                          {log.customerName || 'Customer'}
                        </div>
                        <div className="small text-muted">+91 {log.customerPhone || '—'}</div>
                      </td>
                      <td>
                        <div className="d-flex flex-wrap align-items-center gap-1">
                          <span className="badge bg-gold text-maroon fw-bold">
                            {log.paymentRefCode}
                          </span>
                          <span className="small fw-semibold text-dark">
                            {log.referenceType} {log.referenceDisplayId || ''}
                          </span>
                        </div>
                      </td>
                      <td className="fw-bold text-maroon text-nowrap">
                        ₹{Number(log.amount || 0).toLocaleString('en-IN')}
                      </td>
                      <td>
                        {log.selectedApp ? (
                          <span className="badge rounded-pill bg-light text-dark border fw-bold">
                            {log.selectedApp}
                          </span>
                        ) : (
                          <span className="small text-muted">—</span>
                        )}
                      </td>
                      <td>
                        {isPaid ? (
                          <span className="badge rounded-pill bg-leaf-green-light text-leaf-green fw-bold px-3 py-2">
                            Paid ✓ (
                            {log.verificationSource === 'Auto-Webhook'
                              ? 'Auto-Webhook'
                              : 'Admin Confirmed'}
                            )
                          </span>
                        ) : (
                          <span className="badge rounded-pill bg-warning-subtle text-warning-emphasis border border-warning fw-bold px-3 py-2">
                            Awaiting Payment
                          </span>
                        )}
                      </td>
                      <td>
                        {isPaid ? (
                          log.handoverOtp && log.customerPhone ? (
                            <a
                              href={buildWhatsAppOtpLink(log)}
                              target="_blank"
                              rel="noreferrer"
                              className="btn btn-outline-success btn-sm rounded-3 fw-bold d-inline-flex align-items-center gap-1 text-nowrap"
                            >
                              <MessageCircle size={14} />
                              Send OTP on WhatsApp
                            </a>
                          ) : (
                            <span className="small text-muted">OTP: {log.handoverOtp || '—'}</span>
                          )
                        ) : (
                          <button
                            type="button"
                            disabled={confirmingRef === log.paymentRefCode}
                            onClick={() => handleConfirmReceived(log.paymentRefCode)}
                            className="btn btn-leaf-green btn-sm rounded-3 fw-bold d-inline-flex align-items-center gap-1 text-nowrap"
                          >
                            <Check size={14} />
                            {confirmingRef === log.paymentRefCode
                              ? 'Confirming...'
                              : 'Confirm Received ✓'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

