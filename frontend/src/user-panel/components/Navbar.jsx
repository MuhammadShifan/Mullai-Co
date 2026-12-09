import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Clock,
  FileText,
  Home,
  LogOut,
  MapPin,
  Menu,
  MessageCircle,
  Package,
  Search,
  ShoppingBag,
  ShoppingBasket,
  ShoppingCart,
  Truck,
  User,
  X,
} from 'lucide-react';
import { STORE_INFO } from '../../data/storeConfig';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useDelivery } from '../../context/DeliveryContext';
import { useStore } from '../../context/StoreContext';
import { apiRequest } from '../../utils/api';
import './Navbar.css';

const FALLBACK_TICKER_ITEMS = [
  'Fresh Thanjavur Wholesale Groceries',
  'Free Delivery above ₹500 across Thanjavur',
  'Kollupettai Street, Keelavasal • Open 9:00 AM – 9:30 PM',
  'Wholesale Price in Retail Products',
];

export default function Navbar() {
  const { products } = useStore();
  const { itemCount, subtotal, setIsCartOpen } = useCart();
  const { user, isAuthenticated, setIsLoginModalOpen, logout } = useAuth();
  const { pincode, currentPincodeInfo } = useDelivery();
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [tickerOrders, setTickerOrders] = useState([]);
  const [marqueeDuration, setMarqueeDuration] = useState(20);
  const trackRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const isHomePage = location.pathname === '/';

  useEffect(() => {
    let active = true;
    const loadTicker = async () => {
      try {
        const data = await apiRequest('/orders/recent-ticker');
        if (active && Array.isArray(data)) {
          setTickerOrders(data);
        }
      } catch {
        if (active) setTickerOrders([]);
      }
    };
    loadTicker();
    window.addEventListener('mullai-activity-updated', loadTicker);
    return () => {
      active = false;
      window.removeEventListener('mullai-activity-updated', loadTicker);
    };
  }, [location.pathname]);

  const tickerMessages = useMemo(() => {
    const orderOnly = tickerOrders.filter((item) => item.type !== 'list');
    if (orderOnly.length > 0) {
      return orderOnly.map((item) => `${item.name} placed an order`);
    }
    return FALLBACK_TICKER_ITEMS;
  }, [tickerOrders]);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return undefined;

    const updateDuration = () => {
      const singleSetWidth = el.scrollWidth / 2;
      if (singleSetWidth > 0) {
        const PIXELS_PER_SECOND = 35;
        const durationSeconds = Math.max(18, singleSetWidth / PIXELS_PER_SECOND);
        setMarqueeDuration(durationSeconds);
      }
    };

    updateDuration();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateDuration);
      observer.observe(el);
      return () => observer.disconnect();
    }
    return undefined;
  }, [tickerMessages]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen]);

  const isRouteActive = (targetPath) => {
    const currentFull = `${location.pathname}${location.search}`;
    if (targetPath.includes('?')) return currentFull === targetPath;
    if (targetPath === '/products') {
      return location.pathname === '/products' && !location.search;
    }
    return location.pathname === targetPath;
  };

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return products.filter((p) => {
      const haystack = `${p.nameEn} ${p.nameTa} ${p.searchKeywords || ''} ${p.brand}`.toLowerCase();
      return haystack.includes(q);
    }).slice(0, 6);
  }, [query, products]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) {
      setSearchFocused(false);
      navigate(`/products?q=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <header className="sticky-top shadow-sm mullai-header">
      {/* Top Announcement Bar */}
      <div className="bg-gold py-1 px-3 mullai-announcement">
        <div className="container-xl d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="fw-bold text-uppercase mullai-tagline">
            ★ {STORE_INFO.tagline}
          </div>
          <div className="d-none d-md-flex align-items-center gap-4 fw-semibold mullai-announcement-meta">
            <span className="d-inline-flex align-items-center gap-1">
              <Clock size={14} />
              Open Daily: {STORE_INFO.timings}
            </span>
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <div className="bg-maroon py-2 py-md-3">
        <div className="container-xl d-flex flex-wrap flex-md-nowrap align-items-center justify-content-between gap-2 gap-md-3">
          {/* Left: Desktop Menu Trigger + Logo */}
          <div className="d-flex align-items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="btn d-none d-md-inline-flex p-2 rounded-3 text-white mullai-menu-trigger flex-shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu size={21} />
            </button>

            <Link
              to="/"
              className="d-flex align-items-center gap-2 text-decoration-none min-w-0 mullai-logo-link"
            >
              <img
                src="/logo.png"
                alt="Mullai & Co Logo"
                className="mullai-logo-circle flex-shrink-0"
              />
              <div className="lh-sm min-w-0">
                <div className="d-flex align-items-baseline gap-1 gap-sm-2 flex-nowrap">
                  <span className="fw-bold text-white text-nowrap mullai-brand-en">
                    {STORE_INFO.nameEn}
                  </span>
                  <span className="font-tamil fw-semibold text-gold text-nowrap mullai-brand-ta">
                    {STORE_INFO.nameTa}
                  </span>
                </div>
                <p className="mb-0 mullai-location-sub d-flex align-items-center gap-1 text-truncate">
                  <MapPin size={11} className="text-gold flex-shrink-0" />
                  <span className="text-truncate">
                    {pincode} • {currentPincodeInfo?.area?.split('/')[0]?.trim() || 'Thanjavur'}
                  </span>
                </p>
              </div>
            </Link>
          </div>

          {/* Search Bar */}
          <div className="position-relative flex-grow-1 mullai-search-wrap order-3 order-md-2">
            <form onSubmit={handleSearchSubmit} className="position-relative">
              <Search size={16} className="mullai-search-icon" />
              <input
                type="text"
                value={query}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setQuery(e.target.value)}
                placeholder='Search "arisi", "paruppu", "oil"...'
                className="form-control mullai-search-input"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="btn btn-link p-0 mullai-search-clear"
                  aria-label="Clear search"
                >
                  <X size={16} />
                </button>
              )}
            </form>

            {searchFocused && query.trim().length > 0 && (
              <div className="mullai-search-dropdown shadow-lg">
                {searchResults.length > 0 ? (
                  <div>
                    <div className="px-3 py-2 text-uppercase fw-semibold mullai-dropdown-header">
                      Matching Products
                    </div>
                    {searchResults.map((item) => (
                      <Link
                        key={item.id}
                        to={`/product/${item.id}`}
                        onClick={() => {
                          setQuery('');
                          setSearchFocused(false);
                        }}
                        className="d-flex align-items-center justify-content-between px-3 py-2 text-decoration-none mullai-dropdown-item"
                      >
                        <div className="d-flex align-items-center gap-2 min-w-0">
                          <img
                            src={item.image}
                            alt={item.nameEn}
                            loading="lazy"
                            decoding="async"
                            className="mullai-dropdown-thumb"
                          />
                          <div className="min-w-0">
                            <p className="mb-0 small fw-semibold text-dark text-truncate">
                              {item.nameEn}
                            </p>
                            <p className="mb-0 font-tamil text-muted text-truncate mullai-dropdown-ta">
                              {item.nameTa}
                            </p>
                          </div>
                        </div>
                        <div className="text-end ms-2 flex-shrink-0">
                          <span className="small fw-bold text-maroon d-block">
                            ₹{item.variants[0].wholesalePrice}
                          </span>
                          <span className="mullai-dropdown-weight text-muted">
                            {item.variants[0].weight}
                          </span>
                        </div>
                      </Link>
                    ))}
                    <button
                      type="button"
                      onMouseDown={handleSearchSubmit}
                      className="btn w-100 py-2 small fw-bold text-maroon bg-gold-light border-0 rounded-0"
                    >
                      View all results for &quot;{query}&quot; →
                    </button>
                  </div>
                ) : (
                  <div className="p-3 text-center small text-muted">
                    No products matched &quot;{query}&quot;. Try <strong>arisi</strong>,{' '}
                    <strong>paruppu</strong>, or <strong>oil</strong>.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Actions (Desktop only — Mobile uses Bottom Navbar) */}
          <div className="d-none d-md-flex align-items-center gap-2 flex-shrink-0 order-2 order-md-3">
            <Link
              to="/products"
              className="btn d-none d-lg-inline-flex align-items-center justify-content-center text-nowrap flex-shrink-0 mullai-nav-action-btn mullai-nav-ghost-btn"
            >
              <ShoppingBag size={15} className="text-gold flex-shrink-0" />
              <span>Products</span>
            </Link>

            <Link
              to="/my-orders"
              className="btn d-inline-flex align-items-center justify-content-center text-nowrap flex-shrink-0 mullai-nav-action-btn mullai-nav-ghost-btn"
            >
              <Package size={15} className="text-gold flex-shrink-0" />
              <span>My Orders</span>
            </Link>

            {isAuthenticated ? (
              <>
                <Link
                  to="/profile"
                  className="btn d-inline-flex align-items-center justify-content-center text-nowrap flex-shrink-0 mullai-nav-action-btn mullai-nav-profile-badge text-decoration-none"
                >
                  <User size={15} className="text-gold flex-shrink-0" />
                  <span className="text-truncate mullai-user-name">{user.name}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setShowLogoutConfirm(true)}
                  className="btn d-inline-flex align-items-center justify-content-center text-nowrap flex-shrink-0 mullai-nav-action-btn mullai-nav-ghost-btn"
                  title="Logout"
                >
                  <LogOut size={15} className="text-gold flex-shrink-0" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setIsLoginModalOpen(true)}
                className="btn d-inline-flex align-items-center justify-content-center text-nowrap flex-shrink-0 mullai-nav-action-btn mullai-nav-ghost-btn"
              >
                <User size={15} className="text-gold flex-shrink-0" />
                <span>OTP Login</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="btn btn-gold d-inline-flex align-items-center justify-content-center text-nowrap flex-shrink-0 mullai-nav-action-btn px-3"
              aria-label="Open shopping cart"
            >
              <ShoppingCart size={16} className="flex-shrink-0" />
              <span>₹{subtotal}</span>
              {itemCount > 0 && (
                <span className="badge rounded-pill bg-maroon text-white">{itemCount}</span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Continuous Seamless Recent Orders Marquee Ticker (Home Page Only) */}
      {isHomePage && (
        <div className="bg-white border-bottom py-2 overflow-hidden mullai-marquee-wrap">
          <div
            ref={trackRef}
            className="mullai-marquee-track d-flex align-items-center text-nowrap"
            style={{
              animationDuration: `${marqueeDuration}s`,
              animationTimingFunction: 'linear',
            }}
          >
            {[...tickerMessages, ...tickerMessages].map((msg, idx) => (
              <span
                key={idx}
                className="d-inline-flex align-items-center gap-2 text-nowrap mullai-ticker-item"
              >
                <span className="mullai-ticker-dot" />
                <span>{msg}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Desktop Slide-out Menu Drawer */}
      {menuOpen && (
        <div className="mullai-menu-overlay d-none d-md-flex">
          <div className="mullai-menu-backdrop" onClick={() => setMenuOpen(false)} />

          <aside className="mullai-menu-drawer bg-white d-flex flex-column shadow-lg">
            {/* Maroon Drawer Header */}
            <div className="bg-maroon px-4 py-3 d-flex align-items-center justify-content-between">
              <Link
                to="/"
                onClick={() => setMenuOpen(false)}
                className="d-flex align-items-center gap-2 text-decoration-none"
              >
                <img
                  src="/logo.png"
                  alt="Mullai & Co Logo"
                  className="mullai-drawer-logo flex-shrink-0"
                />
                <div className="lh-sm">
                  <div className="fw-bold text-white">{STORE_INFO.nameEn}</div>
                  <div className="small font-tamil text-gold">{STORE_INFO.nameTa}</div>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="btn btn-link text-white p-1"
                aria-label="Close navigation menu"
              >
                <X size={20} />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-grow-1 overflow-y-auto p-3 d-flex flex-column gap-4">
              {/* Main Navigation */}
              <div>
                <div className="px-2 mb-2 text-uppercase fw-bold mullai-drawer-section-title">
                  Main Navigation
                </div>
                <div className="d-flex flex-column gap-1">
                  <Link
                    to="/"
                    onClick={() => setMenuOpen(false)}
                    className={`mullai-drawer-link d-flex align-items-center gap-2 px-3 py-2 rounded-3 text-decoration-none ${isRouteActive('/') ? 'is-active' : ''
                      }`}
                  >
                    <Home size={17} />
                    <span>Home / Dashboard</span>
                  </Link>

                  <Link
                    to="/products"
                    onClick={() => setMenuOpen(false)}
                    className={`mullai-drawer-link d-flex align-items-center gap-2 px-3 py-2 rounded-3 text-decoration-none ${isRouteActive('/products') ? 'is-active' : ''
                      }`}
                  >
                    <ShoppingBag size={17} />
                    <span>All Products</span>
                  </Link>

                  <Link
                    to="/my-orders"
                    onClick={() => setMenuOpen(false)}
                    className={`mullai-drawer-link d-flex align-items-center gap-2 px-3 py-2 rounded-3 text-decoration-none ${isRouteActive('/my-orders') ? 'is-active' : ''
                      }`}
                  >
                    <Package size={17} />
                    <span>My Orders</span>
                  </Link>

                  <Link
                    to="/products?category=monthly-combos"
                    onClick={() => setMenuOpen(false)}
                    className={`mullai-drawer-link d-flex align-items-center gap-2 px-3 py-2 rounded-3 text-decoration-none ${isRouteActive('/products?category=monthly-combos') ? 'is-active' : ''
                      }`}
                  >
                    <ShoppingBasket size={17} />
                    <span>Monthly Combos</span>
                  </Link>

                  <Link
                    to="/contact"
                    onClick={() => setMenuOpen(false)}
                    className={`mullai-drawer-link d-flex align-items-center gap-2 px-3 py-2 rounded-3 text-decoration-none ${isRouteActive('/contact') ? 'is-active' : ''
                      }`}
                  >
                    <MapPin size={17} />
                    <span>Store Info &amp; Timings</span>
                  </Link>
                </div>
              </div>

              {/* Account & WhatsApp Actions */}
              <div className="mt-auto border-top pt-3 d-flex flex-column gap-2">

                {isAuthenticated ? (
                  <div className="p-3 rounded-3 bg-light border d-flex align-items-center justify-content-between gap-2">
                    <div className="min-w-0">
                      <div className="small fw-bold text-dark text-truncate">{user.name}</div>
                      <div className="text-muted mullai-drawer-cat-ta">+91 {user.phone}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setShowLogoutConfirm(true);
                      }}
                      className="btn btn-outline-maroon btn-sm rounded-3 d-inline-flex align-items-center gap-1"
                    >
                      <LogOut size={14} /> Logout
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setIsLoginModalOpen(true);
                    }}
                    className="btn btn-outline-maroon w-100 rounded-3 py-2 d-flex align-items-center justify-content-center gap-2"
                  >
                    <User size={16} />
                    OTP Login
                  </button>
                )}

                <a
                  href={`https://wa.me/${STORE_INFO.whatsappNumber}?text=${encodeURIComponent(
                    'Vanakkam Mullai & Co! I would like to place a grocery order.'
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-leaf-green w-100 rounded-3 py-2 d-flex align-items-center justify-content-center gap-2"
                >
                  <MessageCircle size={16} />
                  Direct WhatsApp Order
                </a>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Desktop Logout Confirmation Modal */}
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
    </header>
  );
}
