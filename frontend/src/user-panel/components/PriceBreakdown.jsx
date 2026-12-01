import React from 'react';
import './PriceBreakdown.css';

export default function PriceBreakdown({
  totalMrp,
  wholesaleSavings,
  couponDiscount = 0,
  deliveryFee = 0,
  deliveryLabel = 'Delivery Charge',
  totalAmount,
}) {
  const totalDiscount = Math.round((wholesaleSavings + couponDiscount) * 100) / 100;

  return (
    <div className="d-flex flex-column gap-2">
      <div className="d-flex flex-column gap-2 small border-top pt-3">
        <div className="d-flex justify-content-between text-muted">
          <span>Total MRP</span>
          <span className="fw-semibold text-dark">₹{totalMrp}</span>
        </div>

        <div className="d-flex justify-content-between text-leaf-green fw-semibold">
          <span>Wholesale Discount</span>
          <span>- ₹{wholesaleSavings}</span>
        </div>

        {couponDiscount > 0 && (
          <div className="d-flex justify-content-between text-leaf-green fw-semibold">
            <span>Coupon Discount</span>
            <span>- ₹{couponDiscount}</span>
          </div>
        )}

        <div className="d-flex justify-content-between text-muted">
          <span>{deliveryLabel}</span>
          <span className={deliveryFee === 0 ? 'text-leaf-green fw-bold' : 'fw-semibold text-dark'}>
            {deliveryFee === 0 ? 'FREE' : `+ ₹${deliveryFee}`}
          </span>
        </div>

        <div className="d-flex justify-content-between fs-5 fw-bold text-dark pt-2 mt-1 border-top">
          <span>Total Amount</span>
          <span className="text-maroon">₹{totalAmount}</span>
        </div>
      </div>

      {totalDiscount > 0 && (
        <div className="price-savings-banner rounded-3 px-3 py-2 text-center small fw-bold">
          🎉 You are saving ₹{totalDiscount} on this order!
        </div>
      )}
    </div>
  );
}

