import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Lock, LogOut, MapPin, Package, Save, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import SubPageTopBar from '../components/SubPageTopBar';

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, isAuthenticated, setIsLoginModalOpen, updateUserProfile, logout } = useAuth();

  const [fullName, setFullName] = useState('');
  const [doorStreet, setDoorStreet] = useState('');
  const [area, setArea] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [landmark, setLandmark] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  useEffect(() => {
    if (!user) return;
    const saved = user.savedDeliveryDetails || {};
    const displayName =
      saved.fullName ||
      (user.name && !user.name.startsWith('Customer (') ? user.name : '');
    setFullName(displayName);
    setDoorStreet(saved.doorStreet || '');
    setArea(saved.area || '');
    setCity(saved.city || '');
    setPincode(saved.pincode || '');
    setLandmark(saved.landmark || '');
  }, [user]);

  if (!isAuthenticated) {
    return (
      <>
        <SubPageTopBar title="My Profile" />
        <div className="container py-5" style={{ maxWidth: 520 }}>
        <div className="mullai-card p-4 p-md-5 text-center d-flex flex-column align-items-center gap-3">
          <div className="rounded-circle bg-maroon-light text-maroon p-3">
            <Lock size={28} />
          </div>
          <h1 className="h4 fw-bold text-maroon mb-0">My Profile</h1>
          <p className="small text-muted mb-1">
            Login with your mobile number to save your delivery details for 1-tap checkout.
          </p>
          <button
            type="button"
            onClick={() => setIsLoginModalOpen(true)}
            className="btn btn-maroon rounded-3 px-4 py-2 fw-bold"
          >
            Login with OTP
          </button>
        </div>
        </div>
      </>
    );
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setSaveMsg('');
      setErrorMsg('');
      await updateUserProfile({
        name: fullName.trim(),
        savedDeliveryDetails: {
          fullName: fullName.trim(),
          doorStreet: doorStreet.trim(),
          area: area.trim(),
          city: city.trim(),
          pincode: pincode.trim(),
          landmark: landmark.trim(),
        },
      });
      setSaveMsg('Delivery details saved! Checkout will auto-fill automatically.');
      window.setTimeout(() => setSaveMsg(''), 3500);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save profile details');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <SubPageTopBar title="My Profile" />
      <div className="container-xl py-4 d-flex flex-column gap-4" style={{ maxWidth: 820 }}>
      {/* Profile Header */}
      <div
        className="mullai-card p-4 d-flex flex-wrap align-items-center justify-content-between gap-3"
        style={{ borderTop: '4px solid #7A1C1C' }}
      >
        <div className="d-flex align-items-center gap-3">
          <div
            className="rounded-circle bg-maroon text-gold d-flex align-items-center justify-content-center flex-shrink-0"
            style={{ width: 52, height: 52 }}
          >
            <User size={24} />
          </div>
          <div>
            <div className="small text-muted fw-semibold">Registered Mobile Number</div>
            <h1 className="h4 fw-bold text-maroon mb-0">+91 {user?.phone}</h1>
            {fullName && <div className="small text-dark fw-semibold">{fullName}</div>}
          </div>
        </div>

        <div className="d-flex align-items-center gap-2">
          <Link
            to="/my-orders"
            className="btn btn-outline-maroon btn-sm rounded-3 px-3 py-2 fw-bold d-inline-flex align-items-center gap-1"
          >
            <Package size={15} />
            My Orders
          </Link>
          <button
            type="button"
            onClick={() => setShowLogoutConfirm(true)}
            className="btn btn-light border btn-sm rounded-3 px-3 py-2 fw-bold text-maroon d-inline-flex align-items-center gap-1"
          >
            <LogOut size={15} />
            Logout
          </button>
        </div>
      </div>

      {/* Saved Delivery Details Form */}
      <form onSubmit={handleSaveProfile} className="mullai-card p-4 p-md-5 d-flex flex-column gap-3">
        <div className="d-flex align-items-center gap-2 border-bottom pb-3">
          <MapPin size={19} className="text-maroon" />
          <div>
            <h2 className="h5 fw-bold text-maroon mb-0">Saved Delivery Details</h2>
            <p className="small text-muted mb-0">
              Used to auto-fill your Checkout address for faster ordering
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="alert alert-danger py-2 small fw-semibold mb-0">{errorMsg}</div>
        )}
        {saveMsg && (
          <div className="alert alert-success py-2 small fw-semibold mb-0 d-flex align-items-center gap-2">
            <CheckCircle2 size={16} />
            {saveMsg}
          </div>
        )}

        <div className="row g-3">
          <div className="col-12 col-md-6">
            <label className="form-label small fw-bold text-dark mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
              className="form-control rounded-3"
            />
          </div>

          <div className="col-12 col-md-6">
            <label className="form-label small fw-bold text-dark mb-1">
              Door No. / Street Address *
            </label>
            <input
              type="text"
              required
              value={doorStreet}
              onChange={(e) => setDoorStreet(e.target.value)}
              placeholder="Enter door number & street address"
              className="form-control rounded-3"
            />
          </div>

          <div className="col-12 col-md-6">
            <label className="form-label small fw-bold text-dark mb-1">Area / Locality *</label>
            <input
              type="text"
              required
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="Enter area or locality"
              className="form-control rounded-3"
            />
          </div>

          <div className="col-12 col-md-3">
            <label className="form-label small fw-bold text-dark mb-1">City</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Enter city (e.g. Thanjavur)"
              className="form-control rounded-3"
            />
          </div>

          <div className="col-12 col-md-3">
            <label className="form-label small fw-bold text-dark mb-1">Pincode *</label>
            <input
              type="text"
              required
              maxLength={6}
              value={pincode}
              onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="Enter 6-digit pincode"
              className="form-control rounded-3"
            />
          </div>

          <div className="col-12">
            <label className="form-label small fw-bold text-dark mb-1">Landmark</label>
            <input
              type="text"
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              placeholder="Enter nearby landmark (optional)"
              className="form-control rounded-3"
            />
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="btn btn-maroon rounded-3 px-4 py-2 fw-bold d-inline-flex align-items-center gap-2"
          >
            <Save size={16} className="text-gold" />
            {saving ? 'Saving...' : 'Save Delivery Details'}
          </button>
        </div>
      </form>

      {/* Logout Confirmation Dialog */}
      {showLogoutConfirm && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.55)', zIndex: 1090 }}
          role="dialog"
          aria-modal="true"
          onClick={() => setShowLogoutConfirm(false)}
        >
          <div
            className="bg-white rounded-4 shadow-lg p-4 w-100"
            style={{ maxWidth: 380, borderTop: '4px solid #7A1C1C' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="d-flex align-items-center gap-2 text-maroon fw-bold mb-2">
              <LogOut size={19} />
              <span>Confirm Logout</span>
            </div>
            <p className="small text-dark mb-4">Are you sure you want to logout?</p>
            <div className="d-flex justify-content-end gap-2">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="btn btn-light border btn-sm rounded-3 px-3 py-2 fw-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLogoutConfirm(false);
                  logout();
                  navigate('/');
                }}
                className="btn btn-maroon btn-sm rounded-3 px-3 py-2 fw-bold text-gold"
              >
                Yes, Logout
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </>
  );
}

