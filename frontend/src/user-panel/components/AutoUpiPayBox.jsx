import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Loader2,
  QrCode,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { apiRequest } from '../../utils/api';

const SESSION_DURATION_SECONDS = 10 * 60;
const POLL_INTERVAL_MS = 2500;

const UPI_APPS = [
  {
    id: 'GPay',
    label: 'Google Pay (GPay)',
    sub: 'Instant UPI • ₹0 Fee',
    badgeText: 'GPay',
    badgeBg: '#E8F0FE',
    badgeColor: '#1A73E8',
  },
  {
    id: 'PhonePe',
    label: 'PhonePe',
    sub: 'Direct App Launch',
    badgeText: 'Pe',
    badgeBg: '#F3E8FF',
    badgeColor: '#5F259F',
  },
  {
    id: 'Paytm',
    label: 'Paytm',
    sub: 'UPI & Wallet',
    badgeText: 'Paytm',
    badgeBg: '#E0F2FE',
    badgeColor: '#00BAF2',
  },
];

export default function AutoUpiPayBox({
  paymentRefCode,
  amount = 0,
  customerName = '',
  referenceDisplayId = '',
  summaryNode = null,
  onPaid,
}) {
  const [upiSettings, setUpiSettings] = useState({
    upiId: import.meta.env.VITE_STORE_UPI_ID || 'your-test-upi@okaxis',
    merchantName: 'Mullai & Co',
  });
  const [selectedApp, setSelectedApp] = useState('GPay');
  const [waitingApp, setWaitingApp] = useState('');
  const [showQr, setShowQr] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(SESSION_DURATION_SECONDS);
  const [paidResult, setPaidResult] = useState(null);

  const numericAmount = Math.max(0, Number(amount) || 0);
  const upiParams = `pa=${encodeURIComponent(upiSettings.upiId)}&pn=${encodeURIComponent(
    upiSettings.merchantName
  )}&am=${numericAmount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(paymentRefCode || '')}`;
  const genericUpiUri = `upi://pay?${upiParams}`;

  // Fetch active UPI settings from StoreSettings
  useEffect(() => {
    let active = true;
    apiRequest('/settings/upi')
      .then((data) => {
        if (active && data?.upiId) {
          setUpiSettings({
            upiId: data.upiId,
            merchantName: data.merchantName || 'Mullai & Co',
          });
        }
      })
      .catch(() => {
        // fallback to default state
      });
    return () => {
      active = false;
    };
  }, []);

  // Generate QR code data URL when collapsible QR toggle is opened
  useEffect(() => {
    if (!showQr || !paymentRefCode || !upiSettings.upiId) return undefined;
    let active = true;
    QRCode.toDataURL(genericUpiUri, {
      width: 210,
      margin: 2,
      color: { dark: '#7A1C1C', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [showQr, genericUpiUri, paymentRefCode, upiSettings.upiId]);

  // 10-minute countdown timer
  useEffect(() => {
    if (paidResult || !paymentRefCode) return undefined;
    setSecondsLeft(SESSION_DURATION_SECONDS);
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [paymentRefCode, paidResult]);

  // Auto-poll GET /api/payments/status/:paymentRefCode every 2.5 seconds
  useEffect(() => {
    if (!paymentRefCode || paidResult) return undefined;

    let active = true;
    const checkStatus = async () => {
      try {
        const data = await apiRequest(`/payments/status/${paymentRefCode}`);
        if (!active) return;
        if (data?.status === 'Paid') {
          setPaidResult(data);
          onPaid?.(data);
        }
      } catch {
        // ignore transient polling errors
      }
    };

    checkStatus();
    const interval = window.setInterval(checkStatus, POLL_INTERVAL_MS);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [paymentRefCode, paidResult, onPaid]);

  const persistSelectedApp = (appName) => {
    if (!paymentRefCode) return;
    apiRequest(`/payments/${paymentRefCode}/app`, {
      method: 'PATCH',
      body: { selectedApp: appName },
    }).catch(() => {
      // non-blocking
    });
  };

  const handleMakePayment = () => {
    persistSelectedApp(selectedApp);
    setWaitingApp(selectedApp);

    if (selectedApp === 'GPay') {
      window.location.href = `tez://upi/pay?${upiParams}`;
      window.setTimeout(() => {
        if (document.visibilityState === 'visible') {
          window.location.href = genericUpiUri;
        }
      }, 900);
    } else if (selectedApp === 'PhonePe') {
      window.location.href = `phonepe://pay?${upiParams}`;
    } else if (selectedApp === 'Paytm') {
      window.location.href = `paytmmp://pay?${upiParams}`;
    } else {
      window.location.href = genericUpiUri;
    }
  };

  const handleToggleQr = () => {
    const next = !showQr;
    setShowQr(next);
    if (next && !waitingApp) {
      persistSelectedApp('QR');
    }
  };

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(upiSettings.upiId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const formatTimer = (secs) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  if (paidResult) {
    return (
      <div
        className="mullai-card p-4 p-md-5 text-center d-flex flex-column align-items-center gap-3"
        style={{
          border: '2px solid #16a34a',
          background: 'linear-gradient(135deg, #f0fdf4 0%, #fef9e7 100%)',
        }}
      >
        <div
          className="rounded-circle bg-success text-white d-flex align-items-center justify-content-center shadow-sm"
          style={{ width: 64, height: 64 }}
        >
          <CheckCircle2 size={34} />
        </div>

        <div>
          <span className="badge rounded-pill bg-success text-white px-3 py-1 mb-2 fw-bold">
            Payment Received ✓ • Order Confirmed
          </span>
          <h2 className="h4 fw-bold text-maroon mb-1">
            Nandri{customerName ? `, ${customerName}` : ''}! ₹{numericAmount.toLocaleString('en-IN')}{' '}
            Received
          </h2>
          <p className="small text-muted mb-0">
            Ref: <strong className="text-dark">{paymentRefCode}</strong>
            {referenceDisplayId ? ` • ID: ${referenceDisplayId}` : ''}
          </p>
        </div>

        {paidResult.handoverOtp && (
          <div
            className="w-100 rounded-4 p-3 p-md-4 d-flex flex-column align-items-center gap-1"
            style={{
              maxWidth: 420,
              backgroundColor: '#7A1C1C',
              color: '#FACC15',
              border: '2px solid #FACC15',
            }}
          >
            <div className="small fw-bold text-uppercase d-flex align-items-center gap-1">
              <ShieldCheck size={16} />
              Your 4-Digit Handover Security OTP
            </div>
            <div className="display-5 fw-bold mb-0" style={{ letterSpacing: '0.22em' }}>
              {paidResult.handoverOtp}
            </div>
            <div className="small text-white-50">
              Share your Name and this OTP at the Kollupettai Counter or with our Delivery Partner.
            </div>
          </div>
        )}

        {summaryNode && <div className="w-100 text-start">{summaryNode}</div>}
      </div>
    );
  }

  return (
    <div
      className="mullai-card p-4 d-flex flex-column gap-3"
      style={{
        border: '1.5px solid rgba(122, 28, 28, 0.25)',
        borderTop: '4px solid #7A1C1C',
        background: 'linear-gradient(135deg, #fffdf7 0%, #fdf2f2 100%)',
      }}
    >
      {/* Header */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 border-bottom pb-3">
        <div className="d-flex align-items-center gap-2">
          <Smartphone size={20} className="text-maroon" />
          <div>
            <div className="fw-bold text-maroon">Choose Your UPI App</div>
            <div className="small text-muted">
              Ref: <strong className="text-dark">{paymentRefCode}</strong>
              {referenceDisplayId ? ` • ${referenceDisplayId}` : ''} • ₹0 Fee
            </div>
          </div>
        </div>
        <span className="badge rounded-pill bg-gold text-maroon fw-bold px-3 py-2 fs-6">
          ₹{numericAmount.toLocaleString('en-IN')}
        </span>
      </div>

      {/* 3-App Selector Cards */}
      <div className="row g-2 g-sm-3">
        {UPI_APPS.map((app) => {
          const isSelected = selectedApp === app.id;
          return (
            <div key={app.id} className="col-12 col-sm-4">
              <button
                type="button"
                onClick={() => setSelectedApp(app.id)}
                className="w-100 p-3 rounded-4 text-start d-flex flex-row flex-sm-column align-items-center align-items-sm-start justify-content-between gap-2 bg-white"
                style={{
                  border: isSelected ? '2px solid #7A1C1C' : '1.5px solid #e5e7eb',
                  backgroundColor: isSelected ? '#fdf2f2' : '#ffffff',
                  boxShadow: isSelected ? '0 6px 16px rgba(122, 28, 28, 0.12)' : 'none',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <div className="d-flex align-items-center gap-2 w-100 justify-content-between">
                  <span
                    className="rounded-3 px-2 py-1 fw-bold"
                    style={{
                      backgroundColor: app.badgeBg,
                      color: app.badgeColor,
                      fontSize: '0.78rem',
                    }}
                  >
                    {app.badgeText}
                  </span>
                  {isSelected && (
                    <span
                      className="rounded-circle bg-maroon text-gold d-inline-flex align-items-center justify-content-center"
                      style={{ width: 20, height: 20 }}
                    >
                      <Check size={12} />
                    </span>
                  )}
                </div>
                <div>
                  <div className="small fw-bold text-dark">{app.label}</div>
                  <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                    {app.sub}
                  </div>
                </div>
              </button>
            </div>
          );
        })}
      </div>

      {/* Prominent Maroon & Gold Primary Button */}
      <button
        type="button"
        onClick={handleMakePayment}
        className="btn btn-lg w-100 rounded-3 py-3 fw-bold d-flex align-items-center justify-content-center gap-2 shadow-sm"
        style={{
          background: 'linear-gradient(135deg, #7A1C1C 0%, #5e1414 100%)',
          color: '#FACC15',
          border: '2px solid #FACC15',
        }}
      >
        <Smartphone size={19} />
        Make Payment • ₹{numericAmount.toLocaleString('en-IN')}
      </button>

      {/* Live Waiting Status Banner */}
      <div className="p-3 rounded-4 bg-white border border-warning d-flex align-items-center justify-content-between gap-3">
        <div className="d-flex align-items-center gap-2 min-w-0">
          <Loader2
            size={18}
            className="text-maroon flex-shrink-0"
            style={{ animation: 'spin 1s linear infinite' }}
          />
          <span className="small fw-semibold text-dark">
            {waitingApp
              ? `Waiting for confirmation from ${waitingApp}...`
              : `Select your UPI app and tap Make Payment. Automatic confirmation active...`}
          </span>
        </div>
        <span className="badge rounded-pill bg-gold text-maroon fw-bold d-inline-flex align-items-center gap-1 flex-shrink-0">
          <Clock size={12} />
          {formatTimer(secondsLeft)}
        </span>
      </div>

      {/* Subtle Collapsible QR Code Toggle for Desktop / Other-Phone Users */}
      <div className="border-top pt-2 text-center">
        <button
          type="button"
          onClick={handleToggleQr}
          className="btn btn-link btn-sm text-maroon fw-bold text-decoration-none d-inline-flex align-items-center gap-1"
        >
          <QrCode size={15} />
          <span>Paying from another phone or PC? Show QR Code</span>
          {showQr ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </button>

        {showQr && (
          <div className="mt-3 p-3 rounded-4 bg-white border d-flex flex-column align-items-center gap-3">
            <div
              className="w-100 rounded-3 p-3 text-start d-flex align-items-start gap-2"
              style={{
                backgroundColor: '#fef9e7',
                border: '1.5px solid #facc15',
              }}
            >
              <QrCode size={18} className="text-maroon flex-shrink-0 mt-1" />
              <div className="small">
                <div className="fw-bold text-maroon">
                  Scan this QR code using GPay, PhonePe, Paytm, or any UPI app to pay ₹
                  {numericAmount.toLocaleString('en-IN')}
                </div>
                <div className="text-dark mt-1" style={{ fontSize: '0.78rem' }}>
                  Amount auto-fills automatically. Once you enter your UPI PIN, this page will
                  confirm your order automatically.
                </div>
                <div className="font-tamil text-muted mt-1" style={{ fontSize: '0.74rem' }}>
                  எந்த UPI ஆப் மூலமாகவும் இந்த QR குறியீட்டை ஸ்கேன் செய்து ₹
                  {numericAmount.toLocaleString('en-IN')} செலுத்தவும்.
                </div>
              </div>
            </div>

            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`Scan to pay ₹${numericAmount} to ${upiSettings.merchantName}`}
                style={{ width: 184, height: 184 }}
              />
            ) : (
              <div
                className="d-flex align-items-center justify-content-center text-muted small"
                style={{ width: 184, height: 184 }}
              >
                Generating QR...
              </div>
            )}
            <div className="d-flex align-items-center justify-content-center gap-2 flex-wrap">
              <span className="badge bg-light text-dark border px-2 py-1 fw-semibold">
                {upiSettings.upiId}
              </span>
              <button
                type="button"
                onClick={handleCopyUpi}
                className="btn btn-maroon btn-sm rounded-pill px-2 py-1 d-inline-flex align-items-center gap-1"
                style={{ fontSize: '0.72rem' }}
              >
                {copied ? <Check size={12} className="text-gold" /> : <Copy size={12} />}
                {copied ? 'Copied' : 'Copy UPI ID'}
              </button>
            </div>
          </div>
        )}
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
