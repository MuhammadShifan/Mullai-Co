import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, ShoppingCart, User } from 'lucide-react';
import { STORE_INFO } from '../../data/storeConfig';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { getUserInitials } from '../../utils/text';
import './SubPageTopBar.css';

export default function SubPageTopBar({ title }) {
  const location = useLocation();
  const { user, isAuthenticated, setIsLoginModalOpen } = useAuth();
  const { itemCount, subtotal, setIsCartOpen } = useCart();

  const initials = getUserInitials(
    user?.savedDeliveryDetails?.fullName || user?.name
  );

  const isRouteActive = (path) => location.pathname === path;

  return (
    <header className="sticky-top bg-maroon shadow-sm subpage-topbar">
      {/* Mobile App-Style Header (< md) */}
      <div className="container-xl d-flex d-md-none align-items-center justify-content-between gap-2 subpage-mobile-bar">
        <div className="d-flex align-items-center gap-2 min-w-0">
          <Link
            to="/products"
            className="subpage-mobile-back-btn text-decoration-none flex-shrink-0"
            aria-label="Back to Shop"
          >
            <ArrowLeft size={18} />
          </Link>
          <span className="fw-bold text-white text-truncate subpage-mobile-title">
            {title}
          </span>
        </div>

        <Link
          to="/"
          className="d-inline-flex align-items-center gap-2 text-decoration-none flex-shrink-0"
          title="Mullai & Co Home"
        >
          <img
            src="/logo.png"
            alt="Mullai & Co Logo"
            className="subpage-mobile-logo"
          />
        </Link>
      </div>

      {/* Cohesive Desktop Header (>= md) */}
      <div className="container-xl d-none d-md-flex align-items-center justify-content-between gap-3 subpage-desktop-bar">
        <div className="d-flex align-items-center gap-3 min-w-0">
          <Link
            to="/"
            className="d-flex align-items-center gap-2 text-decoration-none flex-shrink-0"
          >
            <img
              src="/logo.png"
              alt="Mullai & Co Logo"
              className="subpage-desktop-logo flex-shrink-0"
            />
            <div className="lh-sm">
              <div className="d-flex align-items-baseline gap-2">
                <span className="fs-5 fw-bold text-white text-nowrap">{STORE_INFO.nameEn}</span>
                <span className="small font-tamil fw-semibold text-gold text-nowrap">
                  {STORE_INFO.nameTa}
                </span>
              </div>
              <div className="text-white-50" style={{ fontSize: '11px' }}>
                Keelavasal, Thanjavur • {title}
              </div>
            </div>
          </Link>
        </div>

        <div className="d-flex align-items-center gap-2 flex-shrink-0">
          <nav className="d-flex align-items-center gap-2" aria-label="Subpage navigation">
            <Link
              to="/"
              className={`subpage-nav-btn text-decoration-none ${
                isRouteActive('/') ? 'is-active' : ''
              }`}
            >
              Home
            </Link>
            <Link
              to="/products"
              className={`subpage-nav-btn text-decoration-none ${
                isRouteActive('/products') ? 'is-active' : ''
              }`}
            >
              <ArrowLeft size={13} className="me-1" />
              Back to Shop
            </Link>
            <Link
              to="/monthly-combos"
              className={`subpage-nav-btn text-decoration-none ${
                isRouteActive('/monthly-combos') || isRouteActive('/combos') ? 'is-active' : ''
              }`}
            >
              Monthly Combos
            </Link>
            <Link
              to="/my-orders"
              className={`subpage-nav-btn text-decoration-none ${
                isRouteActive('/my-orders') ? 'is-active' : ''
              }`}
            >
              My Orders
            </Link>
          </nav>

          {isAuthenticated ? (
            <Link
              to="/profile"
              title="My Profile"
              aria-label="My Profile"
              className={`subpage-profile-avatar text-decoration-none flex-shrink-0 ${
                isRouteActive('/profile') ? 'is-active' : ''
              }`}
            >
              {initials ? (
                <span className="fw-bold">{initials}</span>
              ) : (
                <User size={18} />
              )}
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setIsLoginModalOpen(true)}
              className="btn subpage-login-btn d-inline-flex align-items-center gap-1"
            >
              <User size={15} className="text-gold" />
              <span>Login</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="btn btn-gold d-inline-flex align-items-center gap-2 fw-bold rounded-3 px-3"
            style={{ height: 38 }}
            aria-label="Open shopping cart"
          >
            <ShoppingCart size={16} />
            <span>₹{subtotal}</span>
            {itemCount > 0 && (
              <span className="badge rounded-pill bg-maroon text-white">{itemCount}</span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
