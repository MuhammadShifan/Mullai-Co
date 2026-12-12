import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CreditCard,
  Image as ImageIcon,
  Lock,
  MapPin,
  Package,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Store,
  Truck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { STORE_INFO } from '../../data/storeConfig';
import { stripEmojis } from '../../utils/text';
import { apiRequest, resolveImageUrl } from '../../utils/api';
import SubPageTopBar from '../components/SubPageTopBar';
import './MyOrdersPage.css';

const getOrderStatusClass = (status) => {
  switch (status) {
    case 'Placed':
      return 'bg-gold text-maroon';
    case 'Packed':
      return 'bg-maroon-light text-maroon';
    case 'Out for Delivery':
      return 'bg-info-subtle text-info-emphasis';
    case 'Delivered':
      return 'bg-leaf-green-light text-leaf-green';
    case 'Cancelled':
      return 'bg-danger-subtle text-danger';
    default:
      return 'bg-light text-dark';
  }
};

export default function MyOrdersPage() {
  const { user, isAuthenticated, setIsLoginModalOpen, openLoginModal } = useAuth();
  const { reorderItems } = useCart();

  const [myOrders, setMyOrders] = useState([]);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'delivery' | 'pickup'
  const [resubmitUtrDrafts, setResubmitUtrDrafts] = useState({});
  const [resubmittingOrderId, setResubmittingOrderId] = useState('');
  const [resubmitError, setResubmitError] = useState({});
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchMyOrders = useCallback(async () => {
    if (!isAuthenticated) {
      setMyOrders([]);
      return;
    }
    try {
      setLoading(true);
      setErrorMsg('');
      const ordersData = await apiRequest('/orders/my-orders');
      setMyOrders(Array.isArray(ordersData) ? ordersData : []);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load your orders');
      setMyOrders([]);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchMyOrders();
  }, [fetchMyOrders]);

  if (!isAuthenticated) {
    return (
      <>
        <SubPageTopBar title="My Orders" />
        <div className="container py-5 my-orders-guest-box">
        <div className="mullai-card p-4 p-md-5 text-center d-flex flex-column align-items-center gap-3">
          <div className="my-orders-lock-icon d-flex align-items-center justify-content-center">
            <Lock size={28} />
          </div>
          <h1 className="h4 fw-bold text-maroon mb-0">My Orders</h1>
          <p className="small text-muted mb-1">
            Please login with your mobile number to view your order history and track live status.
          </p>
          <button
            type="button"
            onClick={() => setIsLoginModalOpen(true)}
            className="btn btn-maroon rounded-3 px-4 py-2"
          >
            Login with OTP
          </button>
        </div>
        </div>
      </>
    );
  }

  const sortedOrders = [...myOrders].sort(
    (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
  );

  const visibleOrders =
    activeTab === 'delivery'
      ? sortedOrders.filter((o) => o.deliveryType === 'Home Delivery')
      : activeTab === 'pickup'
        ? sortedOrders.filter((o) => o.deliveryType === 'Store Pickup')
        : sortedOrders;

  return (
    <>
      <SubPageTopBar title="My Orders" />
      <div className="container-xl py-4 d-flex flex-column gap-4">
      {/* Header */}
      <div className="mullai-card p-4 d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div className="d-flex align-items-center gap-3">
          <div className="my-orders-header-icon d-flex align-items-center justify-content-center flex-shrink-0">
            <Package size={22} />
          </div>
          <div>
            <h1 className="h4 fw-bold text-maroon mb-0">My Orders</h1>
            <p className="small text-muted mb-0">
              Orders for <span className="badge bg-light text-dark border">+91 {user?.phone}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchMyOrders}
          disabled={loading}
          className="btn btn-outline-maroon btn-sm rounded-3 px-3 py-2 d-inline-flex align-items-center gap-1"
        >
          <RefreshCw size={14} className={loading ? 'my-orders-spin' : ''} />
          Refresh
        </button>
      </div>

      {errorMsg && (
        <div className="alert alert-danger py-2 small fw-semibold mb-0">{errorMsg}</div>
      )}

      {/* Filter Tabs */}
      <div className="d-flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('all')}
          className={`btn btn-sm rounded-3 px-3 py-2 fw-semibold ${activeTab === 'all' ? 'btn-maroon' : 'btn-outline-maroon'
            }`}
        >
          All Orders ({sortedOrders.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('delivery')}
          className={`btn btn-sm rounded-3 px-3 py-2 fw-semibold d-inline-flex align-items-center gap-1 ${activeTab === 'delivery' ? 'btn-maroon' : 'btn-outline-maroon'
            }`}
        >
          <Truck size={14} />
          Home Delivery ({sortedOrders.filter((o) => o.deliveryType === 'Home Delivery').length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('pickup')}
          className={`btn btn-sm rounded-3 px-3 py-2 fw-semibold d-inline-flex align-items-center gap-1 ${activeTab === 'pickup' ? 'btn-maroon' : 'btn-outline-maroon'
            }`}
        >
          <Store size={14} />
          Store Pickup ({sortedOrders.filter((o) => o.deliveryType === 'Store Pickup').length})
        </button>
      </div>

      {loading ? (
        <div className="mullai-card p-5 text-center small text-muted">
          Loading your order history...
        </div>
      ) : visibleOrders.length === 0 ? (
        <div className="mullai-card p-5 text-center d-flex flex-column align-items-center gap-2">
          <Package size={36} className="text-maroon" />
          <h2 className="h5 fw-bold text-dark mb-0">No orders placed yet</h2>
          <p className="small text-muted mb-2">
            Start shopping Thanjavur&apos;s wholesale grocery prices on Rice, Dal, Oils &amp; Combos.
          </p>
          <Link to="/products" className="btn btn-maroon rounded-3 px-4 py-2">
            Browse Groceries
          </Link>
        </div>
      ) : (
        <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-4">
          {visibleOrders.map((order) => {
            const dbId = order._id || order.id;
            const dateStr = order.createdAt
              ? new Date(order.createdAt).toLocaleString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })
              : '';
            const items = Array.isArray(order.items) ? order.items : [];
            const addressDisplay =
              order.deliveryType === 'Store Pickup'
                ? `Store Pickup — ${STORE_INFO.address}`
                : [
                  order.customer?.doorNumber,
                  order.customer?.street,
                  order.customer?.landmark ? `Landmark: ${order.customer.landmark}` : '',
                  order.customer?.pincode ? `Thanjavur - ${order.customer.pincode}` : '',
                ]
                  .filter(Boolean)
                  .join(', ');

            return (
              <div key={dbId} className="col">
                <div className="bg-white border rounded-4 shadow-sm p-4 d-flex flex-column justify-content-between gap-3 h-100">
                  <div className="d-flex flex-column gap-3">
                    {/* Card Header */}
                    <div className="d-flex flex-column gap-2 pb-2 border-bottom">
                      <div className="d-flex align-items-start justify-content-between gap-2">
                        <div>
                          <span className="fw-bold text-maroon d-block">{order.orderId}</span>
                          <span className="text-muted my-orders-meta">{dateStr}</span>
                        </div>
                        <span
                          className={`badge rounded-pill px-2 py-1 ${getOrderStatusClass(
                            order.orderStatus
                          )}`}
                        >
                          {order.orderStatus}
                        </span>
                      </div>

                      <div className="d-flex flex-wrap gap-1">
                        {order.paymentStatus === 'Paid' ? (
                          <span className="badge rounded-pill bg-leaf-green-light text-leaf-green fw-bold">
                            ✓ Paid
                          </span>
                        ) : order.paymentStatus === 'Rejected' ? (
                          <span className="badge rounded-pill bg-danger-subtle text-danger fw-bold">
                            Payment Rejected
                          </span>
                        ) : (
                          <span className="badge rounded-pill bg-warning-subtle text-warning-emphasis border border-warning fw-bold">
                            Awaiting Payment
                          </span>
                        )}
                        {order.otpVerified && (
                          <span className="badge rounded-pill bg-leaf-green-light text-leaf-green fw-bold">
                            ✓ Handover Verified
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Rejected UTR Re-submit */}
                    {order.paymentStatus === 'Rejected' && (
                      <div className="p-2 rounded-3 bg-danger-subtle border border-danger-subtle d-flex flex-column gap-2">
                        <div className="small fw-bold text-danger">
                          {order.paymentRejectionReason ||
                            'UPI payment rejected. Please enter a valid 12-digit UTR.'}
                        </div>
                        <div className="d-flex gap-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={12}
                            value={resubmitUtrDrafts[dbId] || ''}
                            onChange={(e) =>
                              setResubmitUtrDrafts((prev) => ({
                                ...prev,
                                [dbId]: e.target.value.replace(/\D/g, '').slice(0, 12),
                              }))
                            }
                            placeholder="Enter 12-digit UTR"
                            className="form-control form-control-sm fw-bold rounded-3"
                          />
                          <button
                            type="button"
                            disabled={resubmittingOrderId === dbId}
                            onClick={async () => {
                              const cleanUtr = String(resubmitUtrDrafts[dbId] || '').replace(
                                /\D/g,
                                ''
                              );
                              if (!/^\d{12}$/.test(cleanUtr)) {
                                setResubmitError((prev) => ({
                                  ...prev,
                                  [dbId]: 'Enter exact 12-digit numeric UTR.',
                                }));
                                return;
                              }
                              try {
                                setResubmittingOrderId(dbId);
                                setResubmitError((prev) => ({ ...prev, [dbId]: '' }));
                                await apiRequest(`/orders/${dbId}/resubmit-utr`, {
                                  method: 'POST',
                                  body: { utrNumber: cleanUtr },
                                });
                                setResubmitUtrDrafts((prev) => ({ ...prev, [dbId]: '' }));
                                await fetchMyOrders();
                              } catch (err) {
                                setResubmitError((prev) => ({
                                  ...prev,
                                  [dbId]: err.message || 'Failed to submit UTR',
                                }));
                              } finally {
                                setResubmittingOrderId('');
                              }
                            }}
                            className="btn btn-maroon btn-sm rounded-3 fw-bold px-2 flex-shrink-0"
                          >
                            Submit
                          </button>
                        </div>
                        {resubmitError[dbId] && (
                          <div className="small text-danger fw-semibold">{resubmitError[dbId]}</div>
                        )}
                      </div>
                    )}

                    {/* WhatsApp Security OTP Status */}
                    {!order.otpVerified &&
                      order.paymentStatus === 'Paid' &&
                      order.orderStatus !== 'Cancelled' && (
                        <div
                          className="rounded-3 p-2 d-flex align-items-center gap-2"
                          style={{
                            background: 'linear-gradient(135deg, #fdf2f2 0%, #fef9e7 100%)',
                            border: '1px solid #facc15',
                          }}
                        >
                          <ShieldCheck size={15} className="text-maroon flex-shrink-0" />
                          <span className="text-dark" style={{ fontSize: '0.74rem' }}>
                            <strong className="text-maroon">OTP Sent to WhatsApp</strong> — Share
                            Name + OTP at handover.
                          </span>
                        </div>
                      )}

                    {/* Compact Scrollable Items Box */}
                    <div
                      className="d-flex flex-column gap-2 overflow-y-auto pe-1"
                      style={{ maxHeight: 165 }}
                    >
                      {items.map((item, idx) => {
                        const imgSrc = resolveImageUrl(item.image);
                        const lineTotal =
                          Math.round(
                            Number(item.wholesalePrice || 0) * Number(item.quantity || 1) * 100
                          ) / 100;

                        return (
                          <div
                            key={idx}
                            className="d-flex align-items-center justify-content-between gap-2 p-2 rounded-3 bg-light border"
                          >
                            <div className="d-flex align-items-center gap-2 min-w-0">
                              {imgSrc ? (
                                <img
                                  src={imgSrc}
                                  alt={item.englishName}
                                  loading="lazy"
                                  decoding="async"
                                  className="rounded-2 object-fit-contain bg-white border flex-shrink-0"
                                  style={{ width: 38, height: 38 }}
                                />
                              ) : (
                                <div
                                  className="rounded-2 bg-white border d-flex align-items-center justify-content-center text-muted flex-shrink-0"
                                  style={{ width: 38, height: 38 }}
                                >
                                  <ImageIcon size={15} />
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="small fw-bold text-dark text-truncate">
                                  {item.englishName}
                                </div>
                                {stripEmojis(item.tamilName) && (
                                  <div className="font-tamil text-muted my-orders-meta text-truncate">
                                    {stripEmojis(item.tamilName)}
                                  </div>
                                )}
                                <div className="my-orders-meta text-muted">
                                  {item.weightLabel} × {item.quantity}
                                </div>
                              </div>
                            </div>
                            <div className="small fw-bold text-dark flex-shrink-0">₹{lineTotal}</div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Tinted Summary & Address Box */}
                    <div className="p-3 rounded-3 bg-light border small d-flex flex-column gap-2">
                      <div className="d-flex align-items-center justify-content-between gap-2">
                        <span className="fw-bold text-dark d-inline-flex align-items-center gap-1">
                          {order.deliveryType === 'Store Pickup' ? (
                            <Store size={13} className="text-maroon" />
                          ) : (
                            <Truck size={13} className="text-maroon" />
                          )}
                          {order.deliveryType}
                        </span>
                        <span className="text-muted d-inline-flex align-items-center gap-1">
                          <CreditCard size={12} /> {order.paymentMethod}
                        </span>
                      </div>
                      <div
                        className="text-muted d-flex align-items-start gap-1"
                        style={{ fontSize: '0.75rem' }}
                      >
                        <MapPin size={13} className="text-maroon flex-shrink-0 mt-1" />
                        <span>{addressDisplay}</span>
                      </div>
                      <div className="d-flex justify-content-between align-items-center pt-2 border-top fw-bold">
                        <span className="text-dark">Total Paid</span>
                        <span className="fs-6 text-maroon">₹{order.payableAmount}</span>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <button
                    type="button"
                    onClick={() => {
                      if (!isAuthenticated) {
                        openLoginModal({
                          message: 'Please login with your mobile number to complete your order',
                          redirectTo: '/checkout',
                        });
                        return;
                      }
                      reorderItems(
                        items.map((i) => ({
                          productId: i.productId,
                          weight: i.weightLabel || i.weight,
                          quantity: i.quantity,
                        }))
                      );
                    }}
                    className="btn btn-maroon btn-sm w-100 rounded-3 py-2 fw-bold d-inline-flex align-items-center justify-content-center gap-2"
                  >
                    <RotateCcw size={14} />
                    Buy again
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      </div>
    </>
  );
}
