import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound, Lock, Mail } from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';
import './AdminSecurityPage.css';

export default function AdminSecurityPage() {
  const { admin, changeAdminPassword } = useAdminAuth();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: '', type: 'success' }), 3800);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      showToast('New password must be at least 8 characters long.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('New password and confirm password do not match.', 'error');
      return;
    }

    try {
      setSubmitting(true);
      await changeAdminPassword(currentPassword, newPassword, confirmPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Admin password updated successfully.');
    } catch (err) {
      showToast(err.message || 'Failed to update password.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-security-container d-flex flex-column gap-4">
      {toast.message && (
        <div
          className={`admin-security-toast shadow-lg d-flex align-items-center gap-2 px-4 py-2 rounded-3 ${toast.type === 'error' ? 'is-error' : ''
            }`}
        >
          {toast.type === 'error' ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}
          <span className="small fw-bold">{toast.message}</span>
        </div>
      )}

      <div>
        <h2 className="h4 fw-bold text-maroon mb-1">Admin Security &amp; Password</h2>
        <p className="small text-muted mb-0">
          Update your Mullai &amp; Co Admin Portal password. Your admin email is locked for security.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mullai-card p-4 p-md-5 d-flex flex-column gap-3">
        <div>
          <label className="form-label small fw-bold text-dark mb-1">
            Admin Email (Read-Only)
          </label>
          <div className="input-group">
            <span className="input-group-text bg-light">
              <Mail size={16} className="text-maroon" />
            </span>
            <input
              type="email"
              value={admin?.email || ''}
              disabled
              readOnly
              className="form-control bg-light text-muted fw-semibold"
            />
          </div>
        </div>

        <div>
          <label className="form-label small fw-bold text-dark mb-1">Current Password *</label>
          <div className="input-group">
            <span className="input-group-text bg-light">
              <Lock size={16} className="text-maroon" />
            </span>
            <input
              type={showCurrent ? 'text' : 'password'}
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              className="form-control"
            />
            <button
              type="button"
              onClick={() => setShowCurrent((v) => !v)}
              className="btn btn-light border"
              aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
            >
              {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div>
          <label className="form-label small fw-bold text-dark mb-1">
            New Password * (min. 8 characters)
          </label>
          <div className="input-group">
            <span className="input-group-text bg-light">
              <KeyRound size={16} className="text-maroon" />
            </span>
            <input
              type={showNew ? 'text' : 'password'}
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password"
              className="form-control"
            />
            <button
              type="button"
              onClick={() => setShowNew((v) => !v)}
              className="btn btn-light border"
              aria-label={showNew ? 'Hide new password' : 'Show new password'}
            >
              {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div>
          <label className="form-label small fw-bold text-dark mb-1">
            Confirm New Password *
          </label>
          <div className="input-group">
            <span className="input-group-text bg-light">
              <KeyRound size={16} className="text-maroon" />
            </span>
            <input
              type={showConfirm ? 'text' : 'password'}
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="form-control"
            />
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              className="btn btn-light border"
              aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
            >
              {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="btn btn-maroon rounded-3 px-4 py-2"
          >
            {submitting ? 'Updating Password...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
}

