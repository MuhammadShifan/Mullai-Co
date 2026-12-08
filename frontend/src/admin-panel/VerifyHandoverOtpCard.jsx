import React, { useState } from 'react';
import { CheckCircle2, KeyRound, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../utils/api';
import { useStore } from '../context/StoreContext';

export default function VerifyHandoverOtpCard() {
  const { refreshUploadedLists } = useStore();
  const [customerName, setCustomerName] = useState('');
  const [otp, setOtp] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [verifiedList, setVerifiedList] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanName = customerName.trim();
    const cleanOtp = otp.replace(/\D/g, '').slice(0, 4);
    if (!cleanName || cleanOtp.length !== 4) {
      setErrorMsg('Please enter both the Customer Name and 4-digit Security OTP.');
      return;
    }

    try {
      setVerifying(true);
      setErrorMsg('');
      setVerifiedList(null);

      const res = await apiRequest('/uploaded-lists/verify-otp', {
        method: 'POST',
        body: { customerName: cleanName, otp: cleanOtp },
        tokenType: 'admin',
      });

      setVerifiedList(res?.list || { customerName: cleanName });
      setCustomerName('');
      setOtp('');
      await refreshUploadedLists();
    } catch (err) {
      setErrorMsg(
        err.message || 'Invalid Customer Name or Security OTP. Please check and try again.'
      );
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div
      className="mullai-card p-4"
      style={{
        borderTop: '4px solid #7A1C1C',
        background: 'linear-gradient(180deg, #fffdf8 0%, #ffffff 100%)',
      }}
    >
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div className="d-flex align-items-center gap-2">
          <div className="rounded-circle bg-maroon text-gold p-2 d-inline-flex align-items-center justify-content-center">
            <ShieldCheck size={18} />
          </div>
          <div>
            <h3 className="h6 fw-bold text-maroon mb-0">Verify Customer Grocery List OTP</h3>
            <p className="small text-muted mb-0">
              Confirm the customer&apos;s Name &amp; 4-digit WhatsApp Security OTP before handover
            </p>
          </div>
        </div>
        <span className="badge rounded-pill bg-gold text-maroon small fw-bold">
          Secure List Handover
        </span>
      </div>

      {errorMsg && (
        <div className="alert alert-danger py-2 small fw-semibold mb-3">{errorMsg}</div>
      )}

      {verifiedList && (
        <div className="alert alert-success py-2 px-3 small fw-semibold mb-3 d-flex align-items-center gap-2">
          <CheckCircle2 size={17} className="flex-shrink-0" />
          <span>
            <strong>Verification Success!</strong> Grocery List{' '}
            {verifiedList._id && (
              <strong>#{String(verifiedList._id).slice(-6).toUpperCase()}</strong>
            )}{' '}
            for <strong>{verifiedList.customerName || 'Customer'}</strong> (
            {verifiedList.deliveryMode || 'Home Delivery'}) marked as{' '}
            <strong>Delivered • OTP Verified ✓</strong>.
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="row g-2 align-items-end">
        <div className="col-12 col-md-5">
          <label className="form-label small fw-bold mb-1">Customer Name *</label>
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Enter customer name"
            className="form-control form-control-sm rounded-3"
          />
        </div>
        <div className="col-12 col-sm-6 col-md-3">
          <label className="form-label small fw-bold mb-1">4-Digit Security OTP *</label>
          <div className="input-group input-group-sm">
            <span className="input-group-text bg-light">
              <KeyRound size={14} className="text-maroon" />
            </span>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={4}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="e.g. 4829"
              className="form-control fw-bold"
              style={{ letterSpacing: '0.18em' }}
            />
          </div>
        </div>
        <div className="col-12 col-sm-6 col-md-4">
          <button
            type="submit"
            disabled={verifying}
            className="btn btn-maroon btn-sm w-100 rounded-3 py-2 fw-bold"
          >
            {verifying ? 'Verifying...' : 'Verify & Complete Handover'}
          </button>
        </div>
      </form>
    </div>
  );
}
