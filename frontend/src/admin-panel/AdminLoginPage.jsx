import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';
import './AdminLoginPage.css';

export default function AdminLoginPage() {
  const { isAdminAuthenticated, adminLoading, adminLogin } = useAdminAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!adminLoading && isAdminAuthenticated) {
      navigate('/admin', { replace: true });
    }
  }, [adminLoading, isAdminAuthenticated, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMsg('Please enter both email and password.');
      return;
    }

    try {
      setSubmitting(true);
      setErrorMsg('');
      await adminLogin(email.trim(), password);
      navigate('/admin', { replace: true });
    } catch (err) {
      setErrorMsg(err.message || 'Invalid credentials');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-login-page min-vh-100 d-flex align-items-center justify-content-center p-3">
      <div className="admin-login-card mullai-card overflow-hidden shadow-lg w-100">
        {/* Top Maroon Header */}
        <div className="bg-maroon p-4 text-center">
          <img
            src="/logo.png"
            alt="Mullai & Co Logo"
            className="admin-login-logo mx-auto mb-3"
          />
          <span className="badge rounded-pill bg-gold text-uppercase mb-2">
            Authorized Personnel Only
          </span>
          <h1 className="h5 fw-bold text-white mb-0">Mullai &amp; Co — Admin Portal</h1>
          <p className="small font-tamil text-gold mb-0 mt-1">முல்லை &amp; கோ நிர்வாகப் பிரிவு</p>
        </div>

        {/* Form Body */}
        <div className="p-4 p-sm-5 bg-white">
          <form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
            {errorMsg && (
              <div className="alert alert-danger py-2 small fw-semibold mb-0">{errorMsg}</div>
            )}

            <div>
              <label className="form-label small fw-bold text-dark mb-1">Admin Email *</label>
              <div className="input-group">
                <span className="input-group-text bg-light">
                  <Mail size={16} className="text-maroon" />
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter admin email"
                  className="form-control"
                  autoComplete="email"
                />
              </div>
            </div>

            <div>
              <label className="form-label small fw-bold text-dark mb-1">Password *</label>
              <div className="input-group">
                <span className="input-group-text bg-light">
                  <Lock size={16} className="text-maroon" />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="form-control"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="btn btn-light border"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn btn-maroon w-100 rounded-3 py-2 mt-2 d-flex align-items-center justify-content-center gap-2"
            >
              {submitting ? (
                <>
                  <span className="spinner-border spinner-border-sm" role="status" />
                  Signing In...
                </>
              ) : (
                <>
                  <ShieldCheck size={17} className="text-gold" />
                  Sign In to Admin Panel
                </>
              )}
            </button>
          </form>

          <div className="text-center mt-4 pt-3 border-top">
            <Link
              to="/"
              className="small fw-semibold text-muted text-decoration-none d-inline-flex align-items-center gap-1 admin-back-store-link"
            >
              <ArrowLeft size={14} />
              Back to Storefront
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

