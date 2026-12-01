import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, Truck } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { COUPON_CODES, STORE_INFO } from '../../data/storeConfig';
import PriceBreakdown from '../components/PriceBreakdown';
import './CartPage.css';

export default function CartPage() {
  const {
    cartItems,
    subtotal,
    totalMrp,
    wholesaleSavings,
    couponDiscount,
    appliedCoupon,
    couponError,
    amountForFreeDelivery,
    freeDeliveryProgress,
    updateQuantity,
    removeFromCart,
    applyCoupon,
    removeCoupon,
  } = useCart();

  const [couponInput, setCouponInput] = useState('');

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

  if (cartItems.length === 0) {
    return (
      <div className="container py-5 text-center">
        <div className="cart-page-empty-icon mx-auto mb-3 d-flex align-items-center justify-content-center">
          <ShoppingBag size={36} />
        </div>
        <h1 className="h4 fw-bold text-dark">Your Cart is Empty</h1>
        <p className="small text-muted mt-2">
          Explore Thanjavur&apos;s best wholesale prices on Ponni Rice, Dals, Chekku Oils &amp; Combos.
        </p>
        <Link
          to="/products"
          className="btn btn-maroon rounded-3 px-4 py-2 mt-3 d-inline-flex align-items-center gap-2"
        >
          Start Shopping <ArrowRight size={16} />
        </Link>
      </div>
    );
  }

  return (
    <div className="container-xl py-4">
      <h1 className="h4 fw-bold text-maroon mb-4">Shopping Cart</h1>

      <div className="p-3 p-md-4 rounded-4 bg-leaf-green-light border mb-4">
        <div className="d-flex align-items-center gap-2 small fw-bold text-leaf-green mb-2">
          <Truck size={18} />
          {amountForFreeDelivery > 0 ? (
            <span>Add ₹{amountForFreeDelivery} more for FREE Thanjavur Home Delivery!</span>
          ) : (
            <span>Congratulations! You unlocked FREE Thanjavur Home Delivery 🎉</span>
          )}
        </div>
        <progress
          className="mullai-delivery-progress"
          value={freeDeliveryProgress}
          max="100"
        />
      </div>

      <div className="row g-4 align-items-start">
        <div className="col-12 col-lg-8 d-flex flex-column gap-3">
          {cartItems.map((item) => (
            <div
              key={`${item.productId}-${item.weight}`}
              className="mullai-card p-3 d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3"
            >
              <div className="d-flex align-items-center gap-3">
                <img
                  src={item.product.image}
                  alt={item.product.nameEn}
                  loading="lazy"
                  decoding="async"
                  className="cart-page-thumb"
                />
                <div>
                  <Link
                    to={`/product/${item.productId}`}
                    className="fw-bold text-dark text-decoration-none cart-page-item-title"
                  >
                    {item.product.nameEn}
                  </Link>
                  <p className="small font-tamil text-muted mb-1">{item.product.nameTa}</p>
                  <div className="d-flex align-items-center gap-2">
                    <span className="badge bg-light text-dark border fw-bold">{item.weight}</span>
                    <span className="small fw-bold text-leaf-green">
                      Saved ₹{item.lineSavings}
                    </span>
                  </div>
                </div>
              </div>

              <div className="d-flex align-items-center justify-content-between justify-content-sm-end gap-4">
                <div className="btn-group btn-group-sm" role="group">
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.productId, item.weight, -1)}
                    className="btn btn-outline-secondary"
                    aria-label="Decrease quantity"
                  >
                    <Minus size={14} />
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
                    <Plus size={14} />
                  </button>
                </div>

                <div className="text-end cart-page-price-col">
                  <div className="fw-bold text-dark">₹{item.lineTotal}</div>
                  <div className="small text-muted text-decoration-line-through">
                    ₹{item.lineMrpTotal}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => removeFromCart(item.productId, item.weight)}
                  className="btn btn-link text-muted p-1"
                  aria-label="Remove item"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>

        <aside className="col-12 col-lg-4">
          <div className="mullai-card p-4 sticky-top cart-page-summary d-flex flex-column gap-3">
            <h2 className="h6 fw-bold text-maroon mb-0">Bill Summary</h2>

            {appliedCoupon ? (
              <div className="d-flex align-items-center justify-content-between p-2 rounded-3 bg-leaf-green-light border small">
                <span className="fw-bold text-leaf-green d-inline-flex align-items-center gap-1">
                  <Tag size={14} />
                  {appliedCoupon.code} (-₹{couponDiscount})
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
              <div className="d-flex flex-column gap-2">
                <form onSubmit={handleCouponSubmit} className="input-group input-group-sm">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Enter coupon code"
                    className="form-control text-uppercase"
                  />
                  <button type="submit" className="btn btn-maroon">
                    Apply
                  </button>
                </form>
                {couponError && <p className="text-danger small mb-0">{couponError}</p>}
                <div className="d-flex flex-wrap gap-1">
                  {COUPON_CODES.map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => applyCoupon(c.code)}
                      className="btn btn-sm bg-gold-light text-maroon border cart-coupon-chip"
                    >
                      Tap to use {c.code}
                    </button>
                  ))}
                </div>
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

            <Link
              to="/checkout"
              className="btn btn-maroon w-100 rounded-3 py-2 d-flex align-items-center justify-content-center gap-2"
            >
              Proceed to Checkout <ArrowRight size={16} />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
