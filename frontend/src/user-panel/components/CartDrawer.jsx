import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Tag, Trash2, Truck, X } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { STORE_INFO } from '../../data/storeConfig';
import PriceBreakdown from './PriceBreakdown';
import './CartDrawer.css';

export default function CartDrawer() {
  const {
    cartItems,
    itemCount,
    subtotal,
    totalMrp,
    wholesaleSavings,
    couponDiscount,
    appliedCoupon,
    couponError,
    amountForFreeDelivery,
    freeDeliveryProgress,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeFromCart,
    applyCoupon,
    removeCoupon,
  } = useCart();

  const [couponInput, setCouponInput] = useState('');

  if (!isCartOpen) return null;

  const deliveryFee =
    subtotal === 0 || subtotal >= STORE_INFO.freeDeliveryThreshold
      ? 0
      : STORE_INFO.standardDeliveryFee;
  const finalTotal = Math.max(0, subtotal - couponDiscount + deliveryFee);

  const handleCouponSubmit = (e) => {
    e.preventDefault();
    if (applyCoupon(couponInput)) {
      setCouponInput('');
    }
  };

  return (
    <div className="cart-drawer-overlay">
      <div className="cart-drawer-backdrop" onClick={() => setIsCartOpen(false)} />

      <aside className="cart-drawer-panel d-flex flex-column bg-white shadow-lg">
        {/* Header */}
        <div className="bg-maroon px-4 py-3 d-flex align-items-center justify-content-between">
          <div className="d-flex align-items-center gap-2">
            <ShoppingBag size={20} className="text-gold" />
            <div>
              <h2 className="h6 fw-bold mb-0 text-white">Your Maligai Cart</h2>
              <p className="mb-0 cart-drawer-sub">
                {itemCount} {itemCount === 1 ? 'item' : 'items'} • Wholesale Rates Applied
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            className="btn btn-link text-white p-1"
            aria-label="Close cart"
          >
            <X size={20} />
          </button>
        </div>

        {/* Free Delivery Progress Bar */}
        <div className="px-4 py-3 bg-leaf-green-light border-bottom">
          <div className="d-flex align-items-center gap-2 small fw-semibold text-leaf-green mb-2">
            <Truck size={16} className="flex-shrink-0" />
            {amountForFreeDelivery > 0 ? (
              <span>
                Add <strong>₹{amountForFreeDelivery}</strong> more for{' '}
                <strong className="text-decoration-underline">FREE Thanjavur delivery</strong>
              </span>
            ) : (
              <span>Unlocked! FREE Thanjavur Home Delivery on this order 🎉</span>
            )}
          </div>
          <progress
            className="mullai-delivery-progress"
            value={freeDeliveryProgress}
            max="100"
          />
        </div>

        {/* Cart Items */}
        <div className="flex-grow-1 overflow-y-auto px-4 py-3 cart-drawer-body d-flex flex-column gap-3">
          {cartItems.length === 0 ? (
            <div className="my-auto text-center py-5">
              <div className="cart-empty-icon mx-auto mb-3 d-flex align-items-center justify-content-center">
                <ShoppingBag size={30} />
              </div>
              <h3 className="h6 fw-bold text-dark">Your cart is empty</h3>
              <p className="small text-muted mx-auto cart-empty-copy">
                Add Ponni Rice, Toor Dal, Chekku Oil, or Monthly Maligai Combos at wholesale prices.
              </p>
              <Link
                to="/products"
                onClick={() => setIsCartOpen(false)}
                className="btn btn-maroon btn-sm rounded-3 px-4 py-2 mt-2"
              >
                Browse Wholesale Items
              </Link>
            </div>
          ) : (
            cartItems.map((item) => (
              <div
                key={`${item.productId}-${item.weight}`}
                className="mullai-card p-3 d-flex gap-3"
              >
                <img
                  src={item.product.image}
                  alt={item.product.nameEn}
                  loading="lazy"
                  decoding="async"
                  className="cart-item-thumb"
                />
                <div className="flex-grow-1 min-w-0">
                  <div className="d-flex align-items-start justify-content-between gap-2">
                    <div className="min-w-0">
                      <Link
                        to={`/product/${item.productId}`}
                        onClick={() => setIsCartOpen(false)}
                        className="small fw-bold text-dark text-decoration-none d-block text-truncate cart-item-title"
                      >
                        {item.product.nameEn}
                      </Link>
                      <p className="mb-0 font-tamil text-muted text-truncate cart-item-ta">
                        {item.product.nameTa}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId, item.weight)}
                      className="btn btn-link text-muted p-0"
                      aria-label="Remove item"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <div className="d-flex align-items-center justify-content-between mt-2">
                    <span className="badge bg-light text-dark border fw-semibold">
                      {item.weight}
                    </span>

                    <div className="d-flex align-items-center gap-3">
                      <div className="btn-group btn-group-sm" role="group">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.weight, -1)}
                          className="btn btn-outline-secondary"
                          aria-label="Decrease quantity"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="btn btn-light disabled fw-bold text-dark border">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.weight, 1)}
                          className="btn btn-outline-secondary"
                          aria-label="Increase quantity"
                        >
                          <Plus size={12} />
                        </button>
                      </div>

                      <div className="text-end">
                        <div className="small fw-bold text-dark">₹{item.lineTotal}</div>
                        <div className="text-muted text-decoration-line-through cart-item-mrp">
                          ₹{item.lineMrpTotal}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Summary */}
        {cartItems.length > 0 && (
          <div className="border-top bg-white p-4 d-flex flex-column gap-3">
            {appliedCoupon ? (
              <div className="d-flex align-items-center justify-content-between px-3 py-2 rounded-3 bg-leaf-green-light border small">
                <span className="fw-semibold text-leaf-green d-inline-flex align-items-center gap-1">
                  <Tag size={14} />
                  Coupon <strong>{appliedCoupon.code}</strong> (-₹{couponDiscount})
                </span>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="btn btn-link btn-sm p-0 text-maroon fw-bold text-decoration-none"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div>
                <form onSubmit={handleCouponSubmit} className="input-group input-group-sm">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Coupon code (try MULLAI50)"
                    className="form-control text-uppercase"
                  />
                  <button type="submit" className="btn btn-outline-maroon">
                    Apply
                  </button>
                </form>
                {couponError && <p className="text-danger small mb-0 mt-1">{couponError}</p>}
              </div>
            )}

            <PriceBreakdown
              totalMrp={totalMrp}
              wholesaleSavings={wholesaleSavings}
              couponDiscount={couponDiscount}
              deliveryFee={deliveryFee}
              deliveryLabel="Delivery Charge"
              totalAmount={finalTotal}
            />

            <div className="row g-2">
              <div className="col-6">
                <Link
                  to="/cart"
                  onClick={() => setIsCartOpen(false)}
                  className="btn btn-outline-maroon w-100 rounded-3 py-2"
                >
                  View Cart
                </Link>
              </div>
              <div className="col-6">
                <Link
                  to="/checkout"
                  onClick={() => setIsCartOpen(false)}
                  className="btn btn-maroon w-100 rounded-3 py-2"
                >
                  Checkout →
                </Link>
              </div>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
