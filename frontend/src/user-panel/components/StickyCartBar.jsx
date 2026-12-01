import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import './StickyCartBar.css';

export default function StickyCartBar() {
  const {
    cartItems,
    itemCount,
    subtotal,
    wholesaleSavings,
    amountForFreeDelivery,
    isCartOpen,
    setIsCartOpen,
  } = useCart();
  const location = useLocation();
  const [isPulsing, setIsPulsing] = useState(false);

  useEffect(() => {
    if (itemCount === 0) return;
    setIsPulsing(true);
    const timer = setTimeout(() => setIsPulsing(false), 280);
    return () => clearTimeout(timer);
  }, [itemCount, subtotal]);

  const hiddenRoutes = ['/checkout'];
  const isHiddenRoute =
    hiddenRoutes.includes(location.pathname) || location.pathname.startsWith('/admin');

  if (cartItems.length === 0 || isCartOpen || isHiddenRoute) {
    return null;
  }

  const previewItems = cartItems.slice(0, 3);
  const extraCount = cartItems.length - previewItems.length;

  return (
    <div className="sticky-cart-bar-wrapper">
      <div
        className={`sticky-cart-bar d-flex align-items-center justify-content-between gap-3 px-3 py-2 shadow-lg ${
          isPulsing ? 'is-pulsing' : ''
        }`}
      >
        {/* Left: Overlapping Thumbnails + Count/Total + Savings */}
        <div className="d-flex align-items-center gap-3 min-w-0">
          <div className="d-flex align-items-center flex-shrink-0">
            {previewItems.map((item, idx) => (
              <div
                key={`${item.productId}-${item.weight}`}
                className={`sticky-cart-thumb-wrap d-flex align-items-center justify-content-center ${
                  idx > 0 ? 'sticky-cart-thumb-overlap' : ''
                }`}
              >
                {item.product.image ? (
                  <img
                    src={item.product.image}
                    alt={item.product.nameEn}
                    className="w-100 h-100 object-fit-contain rounded-circle"
                  />
                ) : (
                  <ShoppingBag size={14} className="text-maroon" />
                )}
              </div>
            ))}
            {extraCount > 0 && (
              <div className="sticky-cart-thumb-wrap sticky-cart-thumb-overlap sticky-cart-more d-flex align-items-center justify-content-center fw-bold">
                +{extraCount}
              </div>
            )}
          </div>

          <div className="min-w-0 lh-sm">
            <div className="small fw-bold text-white text-nowrap">
              {itemCount} {itemCount === 1 ? 'Item' : 'Items'} • ₹{subtotal}
            </div>
            <div className="sticky-cart-subtext text-gold fw-semibold text-truncate">
              {wholesaleSavings > 0
                ? `You save ₹${wholesaleSavings}`
                : amountForFreeDelivery > 0
                ? `Add ₹${amountForFreeDelivery} for FREE delivery`
                : 'FREE Thanjavur delivery unlocked'}
            </div>
          </div>
        </div>

        {/* Right: View Cart Button */}
        <button
          type="button"
          onClick={() => setIsCartOpen(true)}
          className="btn btn-gold btn-sm rounded-3 px-3 py-2 d-inline-flex align-items-center gap-1 text-nowrap flex-shrink-0"
        >
          <span>View Cart</span>
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}

