import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Boxes, Grid, Home, Package, ShoppingCart, User } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import './MobileBottomNav.css';

export default function MobileBottomNav() {
  const location = useLocation();
  const { itemCount, isCartOpen, setIsCartOpen } = useCart();
  const { isAuthenticated, setIsLoginModalOpen } = useAuth();

  const isActive = (path) => !isCartOpen && location.pathname === path;
  const isCombosActive =
    !isCartOpen && (location.pathname === '/combos' || location.pathname === '/monthly-combos');
  const isCartTabActive = isCartOpen || location.pathname === '/cart';

  return (
    <nav className="d-md-none fixed-bottom bg-white border-top mobile-bottom-nav">
      <div className="mobile-bottom-nav-grid h-100">
        <Link
          to="/"
          onClick={() => setIsCartOpen(false)}
          className={`mobile-nav-item text-decoration-none ${isActive('/') ? 'is-active' : ''}`}
        >
          <Home size={19} />
          <span>Home</span>
        </Link>

        <Link
          to="/products"
          onClick={() => setIsCartOpen(false)}
          className={`mobile-nav-item text-decoration-none ${
            isActive('/products') ? 'is-active' : ''
          }`}
        >
          <Grid size={19} />
          <span>Shop</span>
        </Link>

        <Link
          to="/combos"
          onClick={() => setIsCartOpen(false)}
          className={`mobile-nav-item text-decoration-none ${isCombosActive ? 'is-active' : ''}`}
        >
          <Boxes size={19} />
          <span>Combos</span>
        </Link>

        <Link
          to="/my-orders"
          onClick={() => setIsCartOpen(false)}
          className={`mobile-nav-item text-decoration-none ${
            isActive('/my-orders') ? 'is-active' : ''
          }`}
        >
          <Package size={19} />
          <span>Orders</span>
        </Link>

        <button
          type="button"
          onClick={() => setIsCartOpen((prev) => !prev)}
          className={`btn btn-link p-0 mobile-nav-item text-decoration-none ${
            isCartTabActive ? 'is-active' : ''
          }`}
        >
          <div className="position-relative d-inline-flex align-items-center justify-content-center">
            <ShoppingCart size={19} />
            {itemCount > 0 && (
              <span className="badge rounded-pill bg-maroon text-white mobile-cart-badge">
                {itemCount}
              </span>
            )}
          </div>
          <span>Cart</span>
        </button>

        {isAuthenticated ? (
          <Link
            to="/profile"
            onClick={() => setIsCartOpen(false)}
            className={`mobile-nav-item text-decoration-none ${
              isActive('/profile') ? 'is-active' : ''
            }`}
          >
            <User size={19} />
            <span>Profile</span>
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => {
              setIsCartOpen(false);
              setIsLoginModalOpen(true);
            }}
            className="btn btn-link p-0 mobile-nav-item text-decoration-none"
          >
            <User size={19} />
            <span>Login</span>
          </button>
        )}
      </div>
    </nav>
  );
}
