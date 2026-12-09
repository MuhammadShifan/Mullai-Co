import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Grid, Home, Package, ShoppingCart, User } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import './MobileBottomNav.css';

export default function MobileBottomNav() {
  const location = useLocation();
  const { itemCount, isCartOpen, setIsCartOpen } = useCart();
  const { isAuthenticated, setIsLoginModalOpen } = useAuth();

  const isActive = (path) => !isCartOpen && location.pathname === path;
  const isCartTabActive = isCartOpen || location.pathname === '/cart';

  return (
    <nav className="d-md-none fixed-bottom bg-white border-top mobile-bottom-nav">
      <div className="row g-0 text-center align-items-center h-100">
        <div className="col">
          <Link
            to="/"
            onClick={() => setIsCartOpen(false)}
            className={`d-flex flex-column align-items-center justify-content-center text-decoration-none mobile-nav-item ${
              isActive('/') ? 'is-active' : ''
            }`}
          >
            <Home size={19} />
            <span>Home</span>
          </Link>
        </div>

        <div className="col">
          <Link
            to="/products"
            onClick={() => setIsCartOpen(false)}
            className={`d-flex flex-column align-items-center justify-content-center text-decoration-none mobile-nav-item ${
              isActive('/products') ? 'is-active' : ''
            }`}
          >
            <Grid size={19} />
            <span>Shop</span>
          </Link>
        </div>

        <div className="col">
          <Link
            to="/my-orders"
            onClick={() => setIsCartOpen(false)}
            className={`d-flex flex-column align-items-center justify-content-center text-decoration-none mobile-nav-item ${
              isActive('/my-orders') ? 'is-active' : ''
            }`}
          >
            <Package size={19} />
            <span>Orders</span>
          </Link>
        </div>

        <div className="col">
          <button
            type="button"
            onClick={() => setIsCartOpen((prev) => !prev)}
            className={`btn btn-link w-100 p-0 d-flex flex-column align-items-center justify-content-center text-decoration-none mobile-nav-item ${
              isCartTabActive ? 'is-active' : ''
            }`}
          >
            <div className="position-relative">
              <ShoppingCart size={19} />
              {itemCount > 0 && (
                <span className="badge rounded-pill bg-maroon text-white mobile-cart-badge">
                  {itemCount}
                </span>
              )}
            </div>
            <span>Cart</span>
          </button>
        </div>

        <div className="col">
          {isAuthenticated ? (
            <Link
              to="/profile"
              onClick={() => setIsCartOpen(false)}
              className={`d-flex flex-column align-items-center justify-content-center text-decoration-none mobile-nav-item ${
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
              className="btn btn-link w-100 p-0 d-flex flex-column align-items-center justify-content-center text-decoration-none mobile-nav-item"
            >
              <User size={19} />
              <span>Login</span>
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
