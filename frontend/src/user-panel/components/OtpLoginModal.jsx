import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, Phone, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import './OtpLoginModal.css';

export default function OtpLoginModal() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    isLoginModalOpen,
    setIsLoginModalOpen,
    loginPromptMessage,
    setLoginPromptMessage,
    loginRedirectTo,
    setLoginRedirectTo,
    sendOtp,
    verifyOtp,
  } = useAuth();
  const [step, setStep] = useState('phone');
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [otp, setOtp] = useState(['', '', '', '']);
  const [demoOtpHint, setDemoOtpHint] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isLoginModalOpen) return null;

  const handleSendOtp = async (e) => {
    e.preventDefault();
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length !== 10) {
      setError('Please enter a valid 10-digit mobile number');
      return;
    }
    try {
      setLoading(true);
      setError('');
      const res = await sendOtp(cleaned);
      setDemoOtpHint(res?.demoOtp || '');
      setStep('otp');
    } catch (err) {
      setError(err.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (idx, value) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const next = [...otp];
    next[idx] = digit;
    setOtp(next);
    if (digit && idx < 3) {
      const nextEl = document.getElementById(`otp-box-${idx + 1}`);
      if (nextEl) nextEl.focus();
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const code = otp.join('');
    if (code.length !== 4) {
      setError('Enter the 4-digit OTP sent to your mobile');
      return;
    }
    try {
      setLoading(true);
      setError('');
      await verifyOtp(phone.replace(/\D/g, ''), code, name.trim());
      const redirectTarget =
        loginRedirectTo || new URLSearchParams(location.search).get('redirect') || '';
      setStep('phone');
      setOtp(['', '', '', '']);
      setDemoOtpHint('');
      setLoginPromptMessage('');
      setLoginRedirectTo('');
      if (redirectTarget) {
        navigate(redirectTarget);
      }
    } catch (err) {
      setError(err.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  const resetAndClose = () => {
    setStep('phone');
    setError('');
    setDemoOtpHint('');
    setLoginPromptMessage('');
    setLoginRedirectTo('');
    setIsLoginModalOpen(false);
  };

  return (
    <div className="otp-modal-overlay p-3">
      <div className="otp-modal-backdrop" onClick={resetAndClose} />

      <div className="otp-modal-card bg-white rounded-4 shadow-lg overflow-hidden">
        <div className="bg-maroon p-4 d-flex align-items-start justify-content-between">
          <div>
            <span className="badge bg-gold text-uppercase mb-2">Mullai &amp; Co Account</span>
            <h2 className="h5 fw-bold mb-1 text-white">
              {step === 'phone' ? 'Login or Register' : 'Verify Mobile OTP'}
            </h2>
            <p className="mb-0 otp-modal-sub">
              Quick 10-digit mobile OTP for orders &amp; grocery list tracking
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="btn btn-link text-white p-1"
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-4">
          {loginPromptMessage && (
            <div className="alert alert-warning py-2 px-3 small fw-semibold mb-3">
              {loginPromptMessage}
            </div>
          )}
          {step === 'phone' ? (
            <form onSubmit={handleSendOtp} className="d-flex flex-column gap-3">
              <div>
                <label className="form-label small fw-bold mb-1">Your Name (Optional)</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Karthik Sundaram"
                  className="form-control rounded-3"
                />
              </div>

              <div>
                <label className="form-label small fw-bold mb-1">10-Digit Mobile Number *</label>
                <div className="input-group">
                  <span className="input-group-text bg-light fw-bold d-inline-flex align-items-center gap-1">
                    <Phone size={15} className="text-maroon" />
                    +91
                  </span>
                  <input
                    type="tel"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter your 10-digit mobile number"
                    className="form-control fw-semibold"
                    required
                  />
                </div>
              </div>

              {error && <p className="text-danger small fw-semibold mb-0">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="btn btn-maroon w-100 rounded-3 py-2"
              >
                {loading ? 'Sending OTP...' : 'Send 4-Digit OTP'}
              </button>

              <p className="text-muted text-center small mb-0 d-flex align-items-center justify-content-center gap-1">
                <ShieldCheck size={15} className="text-leaf-green" />
                No password needed • Instant verification
              </p>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="d-flex flex-column gap-3">
              <div className="p-3 rounded-3 bg-gold-light border small text-maroon d-flex align-items-center justify-content-between">
                <span>
                  OTP sent to <strong>+91 {phone}</strong>
                  {demoOtpHint ? ` (OTP: ${demoOtpHint})` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => setStep('phone')}
                  className="btn btn-link btn-sm p-0 fw-bold text-maroon"
                >
                  Change
                </button>
              </div>

              <div>
                <label className="form-label small fw-bold d-block text-center mb-2">
                  Enter 4-Digit OTP
                </label>
                <div className="d-flex justify-content-center gap-2">
                  {otp.map((digit, idx) => (
                    <input
                      key={idx}
                      id={`otp-box-${idx}`}
                      type="tel"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      className="form-control text-center fw-bold fs-5 otp-digit-box"
                    />
                  ))}
                </div>
              </div>

              {error && <p className="text-danger small fw-semibold text-center mb-0">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="btn btn-leaf-green w-100 rounded-3 py-2 d-flex align-items-center justify-content-center gap-2"
              >
                <CheckCircle2 size={17} />
                {loading ? 'Verifying...' : 'Verify & Continue'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
