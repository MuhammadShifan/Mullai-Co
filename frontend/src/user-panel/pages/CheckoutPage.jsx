import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  MapPin,
  Smartphone,
  Store,
  Truck,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useDelivery } from '../../context/DeliveryContext';
import { STORE_INFO, THANJAVUR_PINCODES } from '../../data/storeConfig';
import PriceBreakdown from '../components/PriceBreakdown';
import './CheckoutPage.css';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { cartItems, subtotal, totalMrp, wholesaleSavings, couponDiscount, clearCart } = useCart();
  const { user, addresses, createOrder } = useAuth();
  const {
    pincode,
    checkPincode,
    deliveryType,
    setDeliveryType,
  } = useDelivery();

  const [pinInput, setPinInput] = useState(pincode);
  const [pinStatus, setPinStatus] = useState(() => checkPincode(pincode));
  const [customerName, setCustomerName] = useState(user?.name || addresses[0]?.name || '');
  const [phone, setPhone] = useState(user?.phone || addresses[0]?.phone || '');
  const [doorNumber, setDoorNumber] = useState('');
  const [streetArea, setStreetArea] = useState(
    addresses[0] ? `${addresses[0].street}, ${addresses[0].area}` : ''
  );
  const [landmark, setLandmark] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState('');

  if (cartItems.length === 0) {
    return (
      <div className="container py-5 text-center">
        <h1 className="h4 fw-bold text-maroon">No Items to Checkout</h1>
        <p className="small text-muted mt-2">Add grocery items to your cart first.</p>
        <Link to="/products" className="btn btn-maroon rounded-3 px-4 py-2 mt-3">
          Browse Catalog
        </Link>
      </div>
    );
  }

  const deliveryFee =
    deliveryType === 'pickup' || subtotal >= STORE_INFO.freeDeliveryThreshold
      ? 0
      : STORE_INFO.standardDeliveryFee;
  const finalTotal = Math.max(0, subtotal - couponDiscount + deliveryFee);

  const handlePinCheck = (e) => {
    e.preventDefault();
    setPinStatus(checkPincode(pinInput));
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    const trimmedDoor = doorNumber.trim();
    const trimmedStreet = streetArea.trim();
    const trimmedLandmark = landmark.trim();

    const orderPayload = {
      customer: {
        fullName: customerName.trim(),
        mobile: phone.trim(),
        doorNumber: deliveryType === 'home' ? trimmedDoor : '',
        street: deliveryType === 'home' ? trimmedStreet : STORE_INFO.address,
        landmark: deliveryType === 'home' ? trimmedLandmark : '',
        pincode: deliveryType === 'home' ? pinInput : '613001',
      },
      deliveryType: deliveryType === 'home' ? 'Home Delivery' : 'Store Pickup',
      items: cartItems.map((i) => ({
        productId: i.productId,
        englishName: i.product.nameEn,
        tamilName: i.product.nameTa,
        weightLabel: i.weight,
        wholesalePrice: i.variant.wholesalePrice,
        mrp: i.variant.mrp,
        quantity: i.quantity,
        image: i.product.rawImage || i.product.image,
      })),
      wholesaleSubtotal: subtotal,
      totalSavings: wholesaleSavings + couponDiscount,
      deliveryCharge: deliveryFee,
      payableAmount: finalTotal,
      paymentMethod,
    };

    try {
      setPlacingOrder(true);
      setOrderError('');
      const created = await createOrder(orderPayload);
      clearCart();
      navigate(`/order-confirmation/${created.orderId}`, { state: { order: created } });
    } catch (err) {
      setOrderError(err.message || 'Failed to place order. Please try again.');
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <div className="container-xl py-4">
      <h1 className="h4 fw-bold text-maroon mb-4">Checkout</h1>

      <form onSubmit={handlePlaceOrder} className="row g-4 align-items-start">
        <div className="col-12 col-lg-8 d-flex flex-column gap-4">
          {/* 1. Pincode Checker */}
          <div className="mullai-card p-4 d-flex flex-column gap-3">
            <div className="d-flex align-items-center gap-2">
              <MapPin size={19} className="text-maroon" />
              <h2 className="h6 fw-bold text-dark mb-0">1. Check Thanjavur Delivery Pincode</h2>
            </div>

            <div className="d-flex flex-wrap gap-2">
              <input
                type="text"
                maxLength={6}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit pincode (e.g. 613001)"
                className="form-control fw-bold checkout-pin-input"
              />
              <button
                type="button"
                onClick={handlePinCheck}
                className="btn btn-maroon rounded-3 px-4"
              >
                Check Pincode
              </button>
            </div>

            <div className="d-flex flex-wrap gap-1">
              {THANJAVUR_PINCODES.slice(0, 5).map((p) => (
                <button
                  key={p.pincode}
                  type="button"
                  onClick={() => {
                    setPinInput(p.pincode);
                    setPinStatus(checkPincode(p.pincode));
                  }}
                  className={`btn btn-sm rounded-2 fw-bold ${
                    pinInput === p.pincode
                      ? 'btn-outline-maroon bg-maroon-light'
                      : 'btn-light border text-muted'
                  }`}
                >
                  {p.pincode}
                </button>
              ))}
            </div>

            {pinStatus.valid ? (
              <p className="small fw-bold text-leaf-green bg-leaf-green-light p-2 rounded-3 mb-0 d-flex align-items-center gap-2">
                <CheckCircle2 size={16} className="flex-shrink-0" />
                Deliverable to {pinStatus.area} ({pinStatus.pincode}) •{' '}
                {pinStatus.sameDay ? 'Same-Day Delivery Available' : 'Next-Day Delivery'}
              </p>
            ) : (
              <p className="small fw-bold text-warning-emphasis bg-warning-subtle p-2 rounded-3 mb-0">
                Pincode {pinStatus.pincode} is outside Thanjavur city limits. You can still choose{' '}
                <strong>Store Pickup</strong> at Kollupettai Street!
              </p>
            )}
          </div>

          {/* 2. Delivery Type & Address */}
          <div className="mullai-card p-4 d-flex flex-column gap-3">
            <h2 className="h6 fw-bold text-dark mb-0">2. Choose Delivery Type &amp; Address</h2>

            <div className="row g-3">
              <div className="col-12 col-sm-6">
                <button
                  type="button"
                  onClick={() => setDeliveryType('home')}
                  className={`w-100 p-3 rounded-4 text-start checkout-option-card ${
                    deliveryType === 'home' ? 'is-maroon-active' : ''
                  }`}
                >
                  <div className="d-flex align-items-start gap-2">
                    <Truck size={19} className="text-maroon flex-shrink-0 mt-1" />
                    <div>
                      <div className="fw-bold small text-dark">Home Delivery</div>
                      <p className="mb-0 text-muted checkout-sub-text">
                        Delivered to your doorstep in Thanjavur
                      </p>
                    </div>
                  </div>
                </button>
              </div>

              <div className="col-12 col-sm-6">
                <button
                  type="button"
                  onClick={() => setDeliveryType('pickup')}
                  className={`w-100 p-3 rounded-4 text-start checkout-option-card ${
                    deliveryType === 'pickup' ? 'is-green-active' : ''
                  }`}
                >
                  <div className="d-flex align-items-start gap-2">
                    <Store size={19} className="text-leaf-green flex-shrink-0 mt-1" />
                    <div>
                      <div className="fw-bold small text-dark">Store Pickup (FREE)</div>
                      <p className="mb-0 text-muted checkout-sub-text">
                        Collect ready-packed from Kollupettai Street
                      </p>
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {deliveryType === 'pickup' && (
              <div className="p-3 rounded-3 bg-light border small text-dark">
                <strong>Pickup Counter:</strong> {STORE_INFO.address} • Open {STORE_INFO.timings}.
                Your bill &amp; packed bags will be ready within 45 minutes.
              </div>
            )}

            <div className="row g-3 pt-1">
              <div className="col-12 col-sm-6">
                <label className="form-label small fw-bold mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your name"
                  className="form-control rounded-3"
                />
              </div>
              <div className="col-12 col-sm-6">
                <label className="form-label small fw-bold mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="10-digit mobile number"
                  className="form-control rounded-3"
                />
              </div>
            </div>

            {deliveryType === 'home' && (
              <div className="row g-3">
                <div className="col-12 col-sm-6">
                  <label className="form-label small fw-bold mb-1">Door Number *</label>
                  <input
                    type="text"
                    required
                    value={doorNumber}
                    onChange={(e) => setDoorNumber(e.target.value)}
                    placeholder="e.g., 42, Flat 2B"
                    className="form-control rounded-3"
                  />
                </div>
                <div className="col-12 col-sm-6">
                  <label className="form-label small fw-bold mb-1">Street / Area *</label>
                  <input
                    type="text"
                    required
                    value={streetArea}
                    onChange={(e) => setStreetArea(e.target.value)}
                    placeholder="e.g., South Rampart, Keelavasal"
                    className="form-control rounded-3"
                  />
                </div>
                <div className="col-12">
                  <label className="form-label small fw-bold mb-1">Landmark</label>
                  <input
                    type="text"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder="e.g., Near Big Temple"
                    className="form-control rounded-3"
                  />
                </div>
              </div>
            )}
          </div>

          {/* 3. Payment Method */}
          <div className="mullai-card p-4 d-flex flex-column gap-3">
            <h2 className="h6 fw-bold text-dark mb-0">3. Payment Method</h2>
            <div className="row g-3">
              {[
                { id: 'UPI', label: 'UPI (GPay / PhonePe)', icon: Smartphone, sub: 'Instant & Zero Fee' },
                { id: 'Card', label: 'Debit / Credit Card', icon: CreditCard, sub: 'Visa, Master, RuPay' },
                { id: 'COD', label: 'Cash on Delivery', icon: Banknote, sub: 'Pay at doorstep / pickup' },
              ].map((m) => (
                <div key={m.id} className="col-12 col-sm-4">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`w-100 p-3 rounded-3 text-start checkout-option-card ${
                      paymentMethod === m.id ? 'is-maroon-active' : ''
                    }`}
                  >
                    <m.icon size={19} className="text-maroon mb-2" />
                    <div className="small fw-bold text-dark">{m.label}</div>
                    <div className="text-muted checkout-sub-text">{m.sub}</div>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <aside className="col-12 col-lg-4">
          <div className="mullai-card p-4 sticky-top checkout-summary d-flex flex-column gap-3">
            <h2 className="h6 fw-bold text-maroon mb-0">Order Summary</h2>
            <div className="overflow-y-auto d-flex flex-column gap-2 checkout-items-scroll">
              {cartItems.map((item) => (
                <div
                  key={`${item.productId}-${item.weight}`}
                  className="d-flex justify-content-between small gap-2"
                >
                  <span className="text-dark">
                    {item.product.nameEn} ({item.weight}) × {item.quantity}
                  </span>
                  <span className="fw-bold flex-shrink-0">₹{item.lineTotal}</span>
                </div>
              ))}
            </div>

            <PriceBreakdown
              totalMrp={totalMrp}
              wholesaleSavings={wholesaleSavings}
              couponDiscount={couponDiscount}
              deliveryFee={deliveryFee}
              deliveryLabel={deliveryType === 'pickup' ? 'Store Pickup' : 'Delivery Charge'}
              totalAmount={finalTotal}
            />

            {orderError && (
              <div className="alert alert-danger py-2 small fw-semibold mb-0">{orderError}</div>
            )}

            <button
              type="submit"
              disabled={placingOrder}
              className="btn btn-leaf-green w-100 rounded-3 py-2 shadow-sm"
            >
              {placingOrder ? 'Placing Order...' : `Confirm Order • ₹${finalTotal}`}
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
}
