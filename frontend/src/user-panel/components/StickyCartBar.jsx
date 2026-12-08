import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowRight, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import './StickyCartBar.css';

const DISMISS_STORAGE_KEY = 'cartBarDismissedUntil';
const DISMISS_DURATION_MS = 60000;
const EXIT_ANIMATION_MS = 300;
const REAPPEAR_ANIMATION_MS = 1400;

const readDismissedUntil = () => {
  try {
    const val = Number(sessionStorage.getItem(DISMISS_STORAGE_KEY) || 0);
    if (val > Date.now()) return val;
    sessionStorage.removeItem(DISMISS_STORAGE_KEY);
    return 0;
  } catch {
    return 0;
  }
};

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
  const [dismissedUntil, setDismissedUntil] = useState(() => readDismissedUntil());
  const [isExiting, setIsExiting] = useState(false);
  const [isReappearing, setIsReappearing] = useState(false);

  const exitTimerRef = useRef(null);
  const reappearTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
      if (reappearTimerRef.current) clearTimeout(reappearTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (itemCount === 0) {
      try {
        sessionStorage.removeItem(DISMISS_STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
      setDismissedUntil(0);
      setIsExiting(false);
      setIsReappearing(false);
      return undefined;
    }

    setIsPulsing(true);
    const timer = setTimeout(() => setIsPulsing(false), 280);
    return () => clearTimeout(timer);
  }, [itemCount, subtotal]);

  useEffect(() => {
    if (!dismissedUntil || itemCount === 0) return undefined;

    const remainingMs = dismissedUntil - Date.now();
    if (remainingMs <= 0) {
      try {
        sessionStorage.removeItem(DISMISS_STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
      setDismissedUntil(0);
      setIsReappearing(true);
      if (reappearTimerRef.current) clearTimeout(reappearTimerRef.current);
      reappearTimerRef.current = setTimeout(() => setIsReappearing(false), REAPPEAR_ANIMATION_MS);
      return undefined;
    }

    const timer = setTimeout(() => {
      try {
        sessionStorage.removeItem(DISMISS_STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
      setDismissedUntil(0);
      setIsReappearing(true);
      if (reappearTimerRef.current) clearTimeout(reappearTimerRef.current);
      reappearTimerRef.current = setTimeout(() => setIsReappearing(false), REAPPEAR_ANIMATION_MS);
    }, remainingMs);

    return () => clearTimeout(timer);
  }, [dismissedUntil, itemCount]);

  const handleDismiss = () => {
    if (isExiting) return;
    setIsExiting(true);
    setIsReappearing(false);

    if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    exitTimerRef.current = setTimeout(() => {
      const until = Date.now() + DISMISS_DURATION_MS;
      try {
        sessionStorage.setItem(DISMISS_STORAGE_KEY, String(until));
      } catch {
        // ignore storage errors
      }
      setDismissedUntil(until);
      setIsExiting(false);
    }, EXIT_ANIMATION_MS);
  };

  const hiddenRoutes = ['/checkout', '/upload-list'];
  const isHiddenRoute =
    hiddenRoutes.includes(location.pathname) || location.pathname.startsWith('/admin');
  const isTemporarilyDismissed = dismissedUntil > Date.now();

  if (cartItems.length === 0 || isCartOpen || isHiddenRoute || (isTemporarilyDismissed && !isExiting)) {
    return null;
  }

  const previewItems = cartItems.slice(0, 3);
  const extraCount = cartItems.length - previewItems.length;

  return (
    <div className="sticky-cart-bar-wrapper">
      <div
        className={`sticky-cart-bar d-flex align-items-center justify-content-between gap-2 gap-sm-3 px-3 py-2 shadow-lg ${
          isPulsing ? 'is-pulsing' : ''
        } ${isExiting ? 'is-exiting' : ''} ${isReappearing ? 'is-reappearing' : ''}`}
      >
        {/* Left: Overlapping Thumbnails + Count/Total + Savings */}
        <div className="d-flex align-items-center gap-2 gap-sm-3 min-w-0">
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

        {/* Right: View Cart Button + Temporary Dismiss (×) */}
        <div className="d-flex align-items-center gap-2 flex-shrink-0">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="btn btn-gold btn-sm rounded-3 px-3 py-2 d-inline-flex align-items-center gap-1 text-nowrap"
          >
            <span>View Cart</span>
            <ArrowRight size={15} />
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            className="sticky-cart-close-btn"
            aria-label="Hide cart bar temporarily"
            title="Hide for 1 minute"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
