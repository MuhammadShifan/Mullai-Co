import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Image as ImageIcon, QrCode, ShieldCheck, Trash2 } from 'lucide-react';
import { compressImageFile } from '../../utils/imageCompression';

const STORE_UPI_ID = import.meta.env.VITE_STORE_UPI_ID || 'mullaiandco@upi';

export default function UpiQrPaymentBox({
  payableAmount = 0,
  utrNumber = '',
  onUtrChange,
  screenshotFile = null,
  onScreenshotChange,
  compact = false,
}) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const numericAmount = Math.max(0, Number(payableAmount) || 0);
  const upiUri = `upi://pay?pa=${encodeURIComponent(STORE_UPI_ID)}&pn=${encodeURIComponent(
    'Mullai & Co'
  )}&am=${numericAmount.toFixed(2)}&cu=INR`;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(upiUri, {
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
  }, [upiUri]);

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(STORE_UPI_ID);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleScreenshotPick = async (e) => {
    const raw = e.target.files?.[0];
    if (!raw || !onScreenshotChange) return;
    const compressed = await compressImageFile(raw);
    onScreenshotChange(compressed);
  };

  const cleanUtr = String(utrNumber || '').replace(/\D/g, '').slice(0, 12);
  const isUtrValid = /^\d{12}$/.test(cleanUtr);

  return (
    <div
      className="rounded-4 border p-3 p-md-4 d-flex flex-column gap-3"
      style={{
        background: 'linear-gradient(135deg, #fffdf7 0%, #fdf2f2 100%)',
        borderColor: 'rgba(122, 28, 28, 0.22)',
      }}
    >
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div className="d-flex align-items-center gap-2">
          <QrCode size={18} className="text-maroon" />
          <span className="small fw-bold text-maroon">
            Scan &amp; Pay via Any UPI App (GPay / PhonePe / Paytm)
          </span>
        </div>
        <span className="badge rounded-pill bg-gold text-maroon fw-bold px-3 py-1">
          Amount: ₹{numericAmount.toLocaleString('en-IN')}
        </span>
      </div>

      <div className="row g-3 align-items-center">
        <div className={compact ? 'col-12 col-sm-5 text-center' : 'col-12 col-md-4 text-center'}>
          <div className="d-inline-block bg-white p-2 rounded-4 border border-warning shadow-sm">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`Mullai & Co UPI QR for ₹${numericAmount}`}
                style={{ width: compact ? 150 : 172, height: compact ? 150 : 172 }}
              />
            ) : (
              <div
                className="d-flex align-items-center justify-content-center text-muted small"
                style={{ width: 160, height: 160 }}
              >
                Generating QR...
              </div>
            )}
          </div>
          <div className="mt-2 d-flex align-items-center justify-content-center gap-2 flex-wrap">
            <span className="badge bg-white text-dark border px-2 py-1 fw-semibold">
              {STORE_UPI_ID}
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

        <div className={compact ? 'col-12 col-sm-7 d-flex flex-column gap-3' : 'col-12 col-md-8 d-flex flex-column gap-3'}>
          <div>
            <div className="d-flex align-items-center justify-content-between mb-1">
              <label className="form-label small fw-bold text-dark mb-0">
                12-Digit UPI UTR / Transaction Reference Number *
              </label>
              <span
                className={`badge rounded-pill ${
                  isUtrValid ? 'bg-leaf-green-light text-leaf-green' : 'bg-light text-muted border'
                }`}
                style={{ fontSize: '0.68rem' }}
              >
                {cleanUtr.length}/12 digits
              </span>
            </div>
            <input
              type="text"
              inputMode="numeric"
              maxLength={12}
              required
              value={cleanUtr}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '').slice(0, 12);
                onUtrChange?.(digits);
              }}
              placeholder="Enter exact 12-digit UTR (e.g. 412345678901)"
              className="form-control fw-bold rounded-3"
              style={{ letterSpacing: '0.08em' }}
            />
            <div className="text-muted mt-1" style={{ fontSize: '0.73rem' }}>
              Find the 12-digit UTR / Ref No. in your GPay, PhonePe, or Paytm payment receipt.
              Each UTR can only be used once.
            </div>
          </div>

          <div>
            <label className="form-label small fw-semibold text-dark mb-1">
              Payment Screenshot (Optional — speeds up verification)
            </label>
            {screenshotFile ? (
              <div className="d-flex align-items-center justify-content-between gap-2 p-2 rounded-3 bg-white border small">
                <span className="text-truncate fw-semibold text-dark d-inline-flex align-items-center gap-1">
                  <ImageIcon size={14} className="text-maroon flex-shrink-0" />
                  {screenshotFile.name}
                </span>
                <button
                  type="button"
                  onClick={() => onScreenshotChange?.(null)}
                  className="btn btn-link btn-sm text-danger p-0 d-inline-flex align-items-center gap-1 text-decoration-none"
                >
                  <Trash2 size={13} /> Remove
                </button>
              </div>
            ) : (
              <input
                type="file"
                accept="image/*"
                onChange={handleScreenshotPick}
                className="form-control form-control-sm rounded-3"
              />
            )}
          </div>

          <div className="d-flex align-items-center gap-2 text-maroon fw-semibold" style={{ fontSize: '0.75rem' }}>
            <ShieldCheck size={15} className="flex-shrink-0" />
            <span>
              Your 4-digit Handover Security OTP is sent to WhatsApp right after our billing team
              verifies your UTR.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

