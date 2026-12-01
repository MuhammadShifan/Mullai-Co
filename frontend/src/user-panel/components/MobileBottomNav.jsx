import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FileUp, Grid, Home, Package, ShoppingCart, User } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import './MobileBottomNav.css';

export default function MobileBottomNav() {
  const location = useLocation();
  const { itemCount, setIsCartOpen } = useCart();
  const { isAuthenticated, setIsLoginModalOpen } = useAuth();

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="d-md-none fixed-bottom bg-white border-top mobile-bottom-nav">
      <div className="row g-0 text-center align-items-center h-100">
        <div className="col">
          <Link
            to="/"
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
            className={`d-flex flex-column align-items-center justify-content-center text-decoration-none mobile-nav-item ${
              isActive('/my-orders') ? 'is-active' : ''
            }`}
          >
            <Package size={19} />
            <span>Orders</span>
          </Link>
        </div>

        <div className="col">
          <Link
            to="/upload-list"
            className={`d-flex flex-column align-items-center justify-content-center text-decoration-none mobile-nav-item mobile-nav-upload ${
              isActive('/upload-list') ? 'is-active' : ''
            }`}
          >
            <div className="mobile-upload-circle d-flex align-items-center justify-content-center">
              <FileUp size={15} />
            </div>
            <span>List</span>
          </Link>
        </div>

        <div className="col">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="btn btn-link w-100 p-0 d-flex flex-column align-items-center justify-content-center text-decoration-none mobile-nav-item"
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
            <div className="d-flex flex-column align-items-center justify-content-center mobile-nav-item is-active">
              <User size={19} />
              <span>Logged In</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsLoginModalOpen(true)}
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
