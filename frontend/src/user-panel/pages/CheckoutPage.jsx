import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  Smartphone,
  Store,
  Truck,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useDelivery } from '../../context/DeliveryContext';
import { STORE_INFO } from '../../data/storeConfig';
import PriceBreakdown from '../components/PriceBreakdown';
import AutoUpiPayBox from '../components/AutoUpiPayBox';
import SubPageTopBar from '../components/SubPageTopBar';
import './CheckoutPage.css';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { cartItems, subtotal, totalMrp, wholesaleSavings, clearCart } = useCart();
  const { user, isAuthenticated, openLoginModal, addresses, createOrder } = useAuth();
  const {
    checkPincode,
    deliveryType,
    setDeliveryType,
  } = useDelivery();

  const [pinInput, setPinInput] = useState('');
  const [pinStatus, setPinStatus] = useState({ valid: false, pincode: '' });
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [doorNumber, setDoorNumber] = useState('');
  const [streetArea, setStreetArea] = useState('');
  const [landmark, setLandmark] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [pendingOrder, setPendingOrder] = useState(null);

  useEffect(() => {
    if (!isAuthenticated) {
      openLoginModal({
        message: 'Please login with your mobile number to complete your order',
        redirectTo: '/checkout',
      });
    }
  }, [isAuthenticated, openLoginModal]);

  useEffect(() => {
    if (!isAuthenticated || !user) return;
    let saved = user.savedDeliveryDetails || {};
    if (!saved.fullName && !saved.doorNumber && !saved.street && !saved.doorStreet) {
      try {
        const localSaved = JSON.parse(localStorage.getItem('mullai_saved_delivery') || '{}');
        if (localSaved && typeof localSaved === 'object') {
          saved = localSaved;
        }
      } catch {
        // ignore storage errors
      }
    }

    const fallbackName =
      saved.fullName ||
      (user.name && !user.name.startsWith('Customer (') ? user.name : '') ||
      addresses[0]?.name ||
      '';
    const fallbackDoor = saved.doorNumber || addresses[0]?.doorNumber || '';
    const fallbackStreetParts = [
      saved.street || (!saved.doorNumber ? saved.doorStreet : ''),
      saved.city,
    ]
      .filter(Boolean)
      .join(', ');
    const fallbackStreet = fallbackStreetParts || addresses[0]?.street || '';

    setCustomerName((prev) => prev || fallbackName);
    setPhone((prev) => prev || user.phone || addresses[0]?.phone || '');
    setDoorNumber((prev) => prev || fallbackDoor);
    setStreetArea((prev) => prev || fallbackStreet);
    setLandmark((prev) => prev || saved.landmark || addresses[0]?.landmark || '');
    if (saved.pincode) {
      setPinInput(saved.pincode);
      setPinStatus(checkPincode(saved.pincode));
    }
  }, [isAuthenticated, user, addresses, checkPincode]);

  if (!isAuthenticated) {
    return (
      <div className="container py-5 text-center" style={{ maxWidth: 520 }}>
        <div className="mullai-card p-4 p-md-5 d-flex flex-column align-items-center gap-3">
          <div className="rounded-circle bg-maroon-light text-maroon p-3">
            <Lock size={28} />
          </div>
          <h1 className="h5 fw-bold text-dark mb-0">
            Please login with your mobile number to complete your order
          </h1>
          <p className="small text-muted mb-0">
            Your cart items are safely saved. Verify your mobile OTP to proceed to checkout.
          </p>
          <button
            type="button"
            onClick={() =>
              openLoginModal({
                message: 'Please login with your mobile number to complete your order',
                redirectTo: '/checkout',
              })
            }
            className="btn btn-maroon rounded-3 px-4 py-2 fw-bold"
          >
            Login with Mobile OTP
          </button>
        </div>
      </div>
    );
  }

  if (pendingOrder) {
    return (
      <>
        <SubPageTopBar title="Checkout" />
        <div className="container-xl py-4" style={{ maxWidth: 820 }}>
        <div className="mb-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
          <h1 className="h4 fw-bold text-maroon mb-0">Complete UPI Payment</h1>
          <Link to="/my-orders" className="btn btn-outline-maroon btn-sm rounded-3 fw-bold">
            Go to My Orders
          </Link>
        </div>
        <AutoUpiPayBox
          paymentRefCode={pendingOrder.paymentRefCode}
          amount={pendingOrder.payableAmount}
          customerName={pendingOrder.customer?.fullName}
          referenceDisplayId={pendingOrder.orderId}
          summaryNode={
            <div className="p-3 rounded-3 bg-white border small d-flex flex-column gap-2">
              <div className="fw-bold text-maroon">Order Summary ({pendingOrder.orderId})</div>
              {(pendingOrder.items || []).map((it, idx) => (
                <div key={idx} className="d-flex justify-content-between">
                  <span>
                    {it.englishName} ({it.weightLabel}) × {it.quantity}
                  </span>
                  <span className="fw-bold">₹{it.wholesalePrice * it.quantity}</span>
                </div>
              ))}
              <div className="d-flex justify-content-between border-top pt-2 fw-bold text-dark">
                <span>Total Paid ({pendingOrder.deliveryType})</span>
                <span className="text-maroon">₹{pendingOrder.payableAmount}</span>
              </div>
            </div>
          }
        />
        </div>
      </>
    );
  }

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

  const deliveryFee = deliveryType === 'pickup' ? 0 : STORE_INFO.standardDeliveryFee;
  const finalTotal = Math.max(0, subtotal + deliveryFee);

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
      totalSavings: wholesaleSavings,
      deliveryCharge: deliveryFee,
      payableAmount: finalTotal,
      paymentMethod: 'UPI',
    };

    try {
      setPlacingOrder(true);
      setOrderError('');
      const created = await createOrder(orderPayload);
      clearCart();
      setPendingOrder(created);
    } catch (err) {
      setOrderError(err.message || 'Failed to place order. Please try again.');
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <>
      <SubPageTopBar title="Checkout" />
      <div className="container-xl py-4">
        <h1 className="h4 fw-bold text-maroon mb-4">Checkout</h1>

      <form onSubmit={handlePlaceOrder} className="row g-4 align-items-start">
        <div className="col-12 col-lg-8">
          <div className="mullai-card p-4 p-md-5 d-flex flex-column gap-4 bg-white rounded-4 border shadow-sm">
            {/* Delivery Method */}
            <div className="d-flex flex-column gap-3">
              <h2 className="h6 fw-bold text-maroon mb-0">Delivery Method</h2>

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
            </div>

            {/* Customer & Address Details */}
            <div className="border-top pt-4 d-flex flex-column gap-3">
              <h2 className="h6 fw-bold text-maroon mb-0">Customer &amp; Address Details</h2>

              <div className="row g-3">
                <div className="col-12 col-sm-6">
                  <label className="form-label small fw-bold mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter your full name"
                    className="form-control rounded-3"
                    style={{ height: 44 }}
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
                    placeholder="Enter 10-digit mobile number"
                    className="form-control rounded-3"
                    style={{ height: 44 }}
                  />
                </div>

                {deliveryType === 'home' && (
                  <>
                    <div className="col-12 col-sm-6">
                      <label className="form-label small fw-bold mb-1">Door Number *</label>
                      <input
                        type="text"
                        required
                        value={doorNumber}
                        onChange={(e) => setDoorNumber(e.target.value)}
                        placeholder="Enter door / flat number"
                        className="form-control rounded-3"
                        style={{ height: 44 }}
                      />
                    </div>
                    <div className="col-12 col-sm-6">
                      <label className="form-label small fw-bold mb-1">Street Name *</label>
                      <input
                        type="text"
                        required
                        value={streetArea}
                        onChange={(e) => setStreetArea(e.target.value)}
                        placeholder="Enter street name"
                        className="form-control rounded-3"
                        style={{ height: 44 }}
                      />
                    </div>
                    <div className="col-12 col-sm-6">
                      <label className="form-label small fw-bold mb-1">Pincode *</label>
                      <input
                        type="text"
                        required
                        inputMode="numeric"
                        maxLength={6}
                        value={pinInput}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                          setPinInput(val);
                          if (val.length === 6) {
                            setPinStatus(checkPincode(val));
                          } else {
                            setPinStatus({ valid: false, pincode: val });
                          }
                        }}
                        placeholder="Enter 6-digit pincode"
                        className="form-control rounded-3"
                        style={{ height: 44 }}
                      />
                      {pinInput.length === 6 && (
                        <div className="mt-1" style={{ fontSize: '0.74rem' }}>
                          {pinStatus.valid ? (
                            <span className="text-leaf-green fw-bold d-inline-flex align-items-center gap-1">
                              <CheckCircle2 size={13} />
                              Deliverable to {pinStatus.area} ({pinStatus.pincode})
                            </span>
                          ) : (
                            <span className="text-warning-emphasis fw-semibold">
                              Outside Thanjavur city limits — Store Pickup is always available.
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="col-12 col-sm-6">
                      <label className="form-label small fw-bold mb-1">Landmark</label>
                      <input
                        type="text"
                        value={landmark}
                        onChange={(e) => setLandmark(e.target.value)}
                        placeholder="Enter nearby landmark (optional)"
                        className="form-control rounded-3"
                        style={{ height: 44 }}
                      />
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Payment Method */}
            <div className="border-top pt-4 d-flex flex-wrap align-items-center justify-content-between gap-2">
              <h2 className="h6 fw-bold text-maroon mb-0">Payment Method</h2>
              <span className="badge rounded-pill bg-gold text-maroon fw-bold px-3 py-2">
                Online Payment Only — ₹0 Gateway Fee
              </span>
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
              className="btn btn-maroon w-100 rounded-3 py-2 fw-bold shadow-sm"
            >
              {placingOrder ? 'Generating UPI QR...' : `Proceed to Pay • ₹${finalTotal}`}
            </button>
          </div>
        </aside>
      </form>
      </div>
    </>
  );
}
