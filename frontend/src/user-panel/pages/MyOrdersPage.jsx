import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  CreditCard,
  FileText,
  Image as ImageIcon,
  Lock,
  MapPin,
  Package,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Store,
  Truck,
  X,
  ZoomIn,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { STORE_INFO } from '../../data/storeConfig';
import { stripEmojis } from '../../utils/text';
import { apiRequest, resolveImageUrl } from '../../utils/api';
import './MyOrdersPage.css';

const getOrderStatusClass = (status) => {
  switch (status) {
    case 'Placed':
      return 'order-status-placed';
    case 'Packed':
      return 'order-status-packed';
    case 'Out for Delivery':
      return 'order-status-out';
    case 'Delivered':
      return 'order-status-delivered';
    case 'Cancelled':
      return 'order-status-cancelled';
    default:
      return 'bg-light text-dark';
  }
};

export default function MyOrdersPage() {
  const { user, isAuthenticated, setIsLoginModalOpen, openLoginModal } = useAuth();
  const { reorderItems } = useCart();

  const [myOrders, setMyOrders] = useState([]);
  const [myLists, setMyLists] = useState([]);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'orders' | 'lists'
  const [zoomedListImage, setZoomedListImage] = useState('');
  const [resubmitUtrDrafts, setResubmitUtrDrafts] = useState({});
  const [resubmittingOrderId, setResubmittingOrderId] = useState('');
  const [resubmitError, setResubmitError] = useState({});
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchMyOrders = useCallback(async () => {
    if (!isAuthenticated) {
      setMyOrders([]);
      setMyLists([]);
      return;
    }
    try {
      setLoading(true);
      setErrorMsg('');
      const [ordersData, listsData] = await Promise.all([
        apiRequest('/orders/my-orders'),
        apiRequest('/uploaded-lists/history').catch(() => []),
      ]);
      setMyOrders(Array.isArray(ordersData) ? ordersData : []);
      setMyLists(Array.isArray(listsData) ? listsData : []);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load your orders');
      setMyOrders([]);
      setMyLists([]);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchMyOrders();
  }, [fetchMyOrders]);

  if (!isAuthenticated) {
    return (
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
    );
  }

  return (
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
      {(() => {
        const combinedEntries = [
          ...myOrders.map((o) => ({ entryType: 'order', createdAt: o.createdAt, data: o })),
          ...myLists.map((l) => ({ entryType: 'list', createdAt: l.createdAt, data: l })),
        ].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

        const visibleEntries =
          activeTab === 'orders'
            ? combinedEntries.filter((e) => e.entryType === 'order')
            : activeTab === 'lists'
            ? combinedEntries.filter((e) => e.entryType === 'list')
            : combinedEntries;

        return (
          <>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('all')}
                  className={`btn btn-sm rounded-3 px-3 py-2 fw-semibold ${
                    activeTab === 'all' ? 'btn-maroon' : 'btn-outline-maroon'
                  }`}
                >
                  All Orders ({combinedEntries.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className={`btn btn-sm rounded-3 px-3 py-2 fw-semibold ${
                    activeTab === 'orders' ? 'btn-maroon' : 'btn-outline-maroon'
                  }`}
                >
                  Store Orders ({myOrders.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('lists')}
                  className={`btn btn-sm rounded-3 px-3 py-2 fw-semibold d-inline-flex align-items-center gap-1 ${
                    activeTab === 'lists' ? 'btn-maroon' : 'btn-outline-maroon'
                  }`}
                >
                  <ClipboardList size={14} />
                  Grocery Lists ({myLists.length})
                </button>
              </div>
              <Link
                to="/upload-list"
                className="btn btn-sm rounded-3 px-3 py-2 fw-bold text-maroon border border-warning bg-warning-subtle d-inline-flex align-items-center gap-1"
              >
                <FileText size={14} />
                Upload New Chitty
              </Link>
            </div>

            {loading ? (
              <div className="mullai-card p-5 text-center small text-muted">
                Loading your order &amp; grocery list history...
              </div>
            ) : visibleEntries.length === 0 ? (
              <div className="mullai-card p-5 text-center d-flex flex-column align-items-center gap-2">
                <Package size={36} className="text-maroon" />
                <h2 className="h5 fw-bold text-dark mb-0">
                  {activeTab === 'lists'
                    ? 'No handwritten grocery lists yet'
                    : 'No orders placed yet'}
                </h2>
                <p className="small text-muted mb-2">
                  {activeTab === 'lists'
                    ? 'Upload a photo of your handwritten grocery chitty for wholesale packing.'
                    : "Start shopping Thanjavur's wholesale grocery prices on Rice, Dal, Oils & Combos."}
                </p>
                <Link
                  to={activeTab === 'lists' ? '/upload-list' : '/products'}
                  className="btn btn-maroon rounded-3 px-4 py-2"
                >
                  {activeTab === 'lists' ? 'Upload Grocery List' : 'Browse Groceries'}
                </Link>
              </div>
            ) : (
              <div className="d-flex flex-column gap-4">
                {visibleEntries.map((entry) => {
                  if (entry.entryType === 'list') {
                    const list = entry.data;
                    const chittyId = `#${String(list._id || '').slice(-6).toUpperCase()}`;
                    const dateLabel = list.createdAt
                      ? new Date(list.createdAt).toLocaleString('en-IN', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })
                      : 'Just now';
                    const isPaidOnline = list.paymentStatus === 'Paid';
                    const isStorePickup = list.deliveryMode === 'Store Pickup';
                    const listImageUrl = list.listImage ? resolveImageUrl(list.listImage) : '';

                    return (
                      <div
                        key={`list-${list._id}`}
                        className="mullai-card p-3 p-md-4 d-flex flex-column gap-3"
                      >
                        {/* Top Chitty Row */}
                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pb-3 border-bottom">
                          <div>
                            <div className="d-flex align-items-center gap-2 flex-wrap">
                              <span className="badge text-bg-warning text-dark fw-bold d-inline-flex align-items-center gap-1">
                                <ClipboardList size={12} />
                                Handwritten Grocery List • Chitty {chittyId}
                              </span>
                              <span
                                className={`badge rounded-pill ${
                                  list.status === 'Delivered' || list.status === 'Completed'
                                    ? 'text-bg-success'
                                    : list.status === 'Packed'
                                    ? 'text-bg-primary'
                                    : 'text-bg-warning text-dark'
                                }`}
                              >
                                {list.status || 'Received'}
                              </span>
                              {isStorePickup ? (
                                <span className="badge text-bg-light border text-dark d-inline-flex align-items-center gap-1">
                                  <Store size={12} className="text-maroon" />
                                  Store Pickup
                                </span>
                              ) : (
                                <span className="badge text-bg-light border text-dark d-inline-flex align-items-center gap-1">
                                  <Truck size={12} className="text-maroon" />
                                  Home Delivery
                                </span>
                              )}
                            </div>
                            <div className="small text-muted mt-1">{dateLabel}</div>
                          </div>

                          <div className="text-md-end">
                            <div className="my-orders-meta text-uppercase fw-semibold text-muted">
                              {isPaidOnline ? 'Paid Online' : 'Chitty Payment'}
                            </div>
                            <div className="h5 fw-bold text-maroon mb-0">
                              {isPaidOnline
                                ? `₹${list.paidAmount || list.estimatedBillAmount || 0}`
                                : list.estimatedBillAmount > 0
                                ? `Est. ₹${list.estimatedBillAmount}`
                                : 'Pending'}
                            </div>
                          </div>
                        </div>

                        {/* Chitty Content: Thumbnail + Details */}
                        <div className="row g-3 align-items-start">
                          <div className="col-12 col-md-4">
                            <div className="d-flex align-items-start gap-3">
                              {listImageUrl ? (
                                <button
                                  type="button"
                                  onClick={() => setZoomedListImage(listImageUrl)}
                                  className="position-relative border border-warning rounded-3 bg-light p-1 flex-shrink-0"
                                  title="Click to zoom handwritten list"
                                  style={{ width: '84px', height: '104px' }}
                                >
                                  <img
                                    src={listImageUrl}
                                    alt={`Grocery chitty ${chittyId}`}
                                    className="w-100 h-100 object-fit-contain rounded-2"
                                  />
                                  <span
                                    className="position-absolute bottom-0 end-0 m-1 badge bg-dark bg-opacity-75 p-1 rounded-circle"
                                    aria-hidden="true"
                                  >
                                    <ZoomIn size={11} />
                                  </span>
                                </button>
                              ) : (
                                <div
                                  className="border rounded-3 bg-light d-flex align-items-center justify-content-center text-muted flex-shrink-0"
                                  style={{ width: '84px', height: '104px' }}
                                >
                                  <ImageIcon size={24} />
                                </div>
                              )}
                              <div className="small">
                                <div className="fw-bold text-dark mb-1">Uploaded Chitty</div>
                                {list.extraItems ? (
                                  <p className="text-muted mb-1" style={{ fontSize: '0.8rem' }}>
                                    <span className="fw-semibold text-dark">Notes:</span>{' '}
                                    {list.extraItems}
                                  </p>
                                ) : (
                                  <p className="text-muted mb-1" style={{ fontSize: '0.8rem' }}>
                                    Handwritten photo submitted
                                  </p>
                                )}
                                {listImageUrl && (
                                  <button
                                    type="button"
                                    onClick={() => setZoomedListImage(listImageUrl)}
                                    className="btn btn-link btn-sm p-0 text-maroon fw-semibold text-decoration-none"
                                  >
                                    View Full Chitty
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="col-12 col-md-4">
                            <div className="p-3 rounded-3 bg-light border small h-100">
                              <div className="fw-bold text-dark mb-1 d-flex align-items-center gap-1">
                                <MapPin size={14} className="text-maroon" />
                                {isStorePickup ? 'Pickup Counter' : 'Delivery Address'}
                              </div>
                              <p className="text-muted mb-0">
                                {list.address ||
                                  (isStorePickup
                                    ? 'Store Pickup - Kollupettai Street, Keelavasal, Thanjavur'
                                    : 'Thanjavur')}
                              </p>
                            </div>
                          </div>

                          <div className="col-12 col-md-4">
                            <div className="p-3 rounded-3 border bg-white small h-100 d-flex flex-column justify-content-between gap-2">
                              <div>
                                <div className="fw-bold text-dark mb-1 d-flex align-items-center gap-1">
                                  <CreditCard size={14} className="text-maroon" />
                                  Payment &amp; OTP Status
                                </div>
                                {isPaidOnline ? (
                                  <div className="text-success fw-semibold">
                                    ✓ Payment Verified • Paid (₹{list.paidAmount || list.estimatedBillAmount || 0})
                                  </div>
                                ) : list.paymentStatus === 'Verification Pending' ? (
                                  <div className="text-warning-emphasis fw-semibold">
                                    UTR Verification Pending (UTR: {list.utrNumber || list.transactionRef})
                                  </div>
                                ) : list.paymentStatus === 'Rejected' ? (
                                  <div className="text-danger fw-semibold">
                                    Payment Rejected — Please re-enter valid 12-digit UTR
                                  </div>
                                ) : (
                                  <div className="text-warning-emphasis fw-semibold">
                                    Online Payment Pending
                                  </div>
                                )}
                                <div className="mt-1">
                                  {list.otpVerified ? (
                                    <span className="text-success fw-semibold d-inline-flex align-items-center gap-1">
                                      <ShieldCheck size={14} />
                                      ✓ Handover Verified
                                    </span>
                                  ) : list.otpSentAt ? (
                                    <span className="text-maroon fw-semibold d-inline-flex align-items-center gap-1">
                                      <ShieldCheck size={14} />
                                      ✓ Security OTP Sent to your WhatsApp
                                    </span>
                                  ) : (
                                    <span className="text-muted">
                                      WhatsApp Security OTP will be sent once payment is verified
                                    </span>
                                  )}
                                </div>
                              </div>

                              {(list.paymentStatus === 'Pending' || list.paymentStatus === 'Rejected') && (
                                <Link
                                  to={`/upload-list?payChittyId=${list._id}`}
                                  className="btn btn-maroon btn-sm rounded-3 fw-bold text-center"
                                >
                                  {list.paymentStatus === 'Rejected' ? 'Re-enter 12-Digit UTR' : 'Pay Now'}
                                </Link>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  const order = entry.data;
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
            const items = order.items || [];
            const computedMrp =
              Math.round(
                items.reduce((sum, it) => sum + Number(it.mrp || 0) * Number(it.quantity || 1), 0) *
                  100
              ) / 100;
            const totalDiscount =
              Math.round((Number(order.totalSavings) || 0) * 100) / 100;
            const deliveryFee = Number(order.deliveryCharge) || 0;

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
              <div key={dbId} className="mullai-card p-4 d-flex flex-column gap-3">
                {/* Header Row */}
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pb-3 border-bottom">
                  <div className="d-flex flex-wrap align-items-center gap-3">
                    <div>
                      <span className="fw-bold text-maroon d-block">{order.orderId}</span>
                      <span className="text-muted my-orders-meta">{dateStr}</span>
                    </div>
                    <span className="badge bg-light text-dark border d-inline-flex align-items-center gap-1">
                      <Truck size={12} className="text-maroon" />
                      {order.deliveryType}
                    </span>
                    <span className="badge bg-light text-dark border d-inline-flex align-items-center gap-1">
                      <CreditCard size={12} className="text-maroon" />
                      {order.paymentMethod}
                    </span>
                  </div>

                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    {order.paymentStatus === 'Paid' ? (
                      <span className="badge rounded-pill bg-leaf-green-light text-leaf-green px-3 py-2 fw-bold">
                        ✓ Payment Verified • Paid
                      </span>
                    ) : order.paymentStatus === 'Rejected' ? (
                      <span className="badge rounded-pill bg-danger-subtle text-danger px-3 py-2 fw-bold">
                        Payment Rejected — Re-enter UTR
                      </span>
                    ) : (
                      <span className="badge rounded-pill bg-warning-subtle text-warning-emphasis border border-warning px-3 py-2 fw-bold">
                        UTR Verification Pending {order.utrNumber ? `(${order.utrNumber})` : ''}
                      </span>
                    )}
                    {order.otpVerified && (
                      <span className="badge rounded-pill bg-leaf-green-light text-leaf-green px-3 py-2 fw-bold">
                        ✓ Handover Verified
                      </span>
                    )}
                    <span
                      className={`badge rounded-pill px-3 py-2 ${getOrderStatusClass(
                        order.orderStatus
                      )}`}
                    >
                      {order.orderStatus}
                    </span>
                  </div>
                </div>

                {/* Rejected UTR Inline Re-submit Box */}
                {order.paymentStatus === 'Rejected' && (
                  <div className="p-3 rounded-3 bg-danger-subtle border border-danger-subtle d-flex flex-column gap-2">
                    <div className="small fw-bold text-danger">
                      {order.paymentRejectionReason ||
                        'Your UPI UTR could not be verified. Please enter a valid 12-digit UTR.'}
                    </div>
                    <div className="d-flex flex-wrap align-items-center gap-2">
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
                        placeholder="Enter valid 12-digit UTR"
                        className="form-control form-control-sm fw-bold rounded-3"
                        style={{ maxWidth: 230, letterSpacing: '0.06em' }}
                      />
                      <button
                        type="button"
                        disabled={resubmittingOrderId === dbId}
                        onClick={async () => {
                          const cleanUtr = String(resubmitUtrDrafts[dbId] || '').replace(/\D/g, '');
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
                        className="btn btn-maroon btn-sm rounded-3 fw-bold px-3"
                      >
                        {resubmittingOrderId === dbId ? 'Submitting...' : 'Submit New UTR'}
                      </button>
                    </div>
                    {resubmitError[dbId] && (
                      <div className="small text-danger fw-semibold">{resubmitError[dbId]}</div>
                    )}
                  </div>
                )}

                {/* WhatsApp Security OTP Handover Status */}
                {!order.otpVerified && order.paymentStatus === 'Paid' && order.orderStatus !== 'Cancelled' && (
                  <div
                    className="rounded-3 p-3 d-flex align-items-center gap-2"
                    style={{
                      background: 'linear-gradient(135deg, #fdf2f2 0%, #fef9e7 100%)',
                      border: '1px solid #facc15',
                    }}
                  >
                    <ShieldCheck size={16} className="text-maroon flex-shrink-0" />
                    <div className="small text-dark">
                      <span className="fw-bold text-maroon">
                        ✓ Security OTP Sent to your WhatsApp (+91 {order.customer?.mobile})
                      </span>{' '}
                      — Share your Name and WhatsApp OTP at handover.
                    </div>
                  </div>
                )}

                {/* Ordered Items List */}
                <div className="d-flex flex-column gap-2">
                  {items.map((item, idx) => {
                    const imgSrc = resolveImageUrl(item.image);
                    const lineTotal =
                      Math.round(
                        Number(item.wholesalePrice || 0) * Number(item.quantity || 1) * 100
                      ) / 100;

                    return (
                      <div
                        key={idx}
                        className="d-flex align-items-center justify-content-between gap-3 p-2 rounded-3 bg-light border"
                      >
                        <div className="d-flex align-items-center gap-3 min-w-0">
                          {imgSrc ? (
                            <img
                              src={imgSrc}
                              alt={item.englishName}
                              loading="lazy"
                              decoding="async"
                              className="my-orders-item-thumb"
                            />
                          ) : (
                            <div className="my-orders-item-thumb d-flex align-items-center justify-content-center text-muted">
                              <ImageIcon size={18} />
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

                {/* Address & Price Breakdown */}
                <div className="row g-3 pt-2 border-top align-items-end">
                  <div className="col-12 col-md-6">
                    <div className="p-3 rounded-3 bg-light border small h-100">
                      <div className="fw-bold text-dark mb-1 d-flex align-items-center gap-1">
                        <MapPin size={14} className="text-maroon" />
                        Delivery Address
                      </div>
                      <p className="text-muted mb-0">{addressDisplay}</p>
                    </div>
                  </div>

                  <div className="col-12 col-md-6">
                    <div className="d-flex flex-column gap-1 small">
                      <div className="d-flex justify-content-between text-muted">
                        <span>Total MRP</span>
                        <span className="fw-semibold text-dark">₹{computedMrp}</span>
                      </div>
                      <div className="d-flex justify-content-between text-leaf-green fw-semibold">
                        <span>Wholesale Discount</span>
                        <span>- ₹{totalDiscount}</span>
                      </div>
                      <div className="d-flex justify-content-between text-muted">
                        <span>Delivery Charge</span>
                        <span className={deliveryFee === 0 ? 'text-leaf-green fw-bold' : 'fw-semibold text-dark'}>
                          {deliveryFee === 0 ? 'FREE' : `+ ₹${deliveryFee}`}
                        </span>
                      </div>
                      <div className="d-flex justify-content-between fs-6 fw-bold text-dark pt-2 border-top">
                        <span>Total Paid</span>
                        <span className="text-maroon">₹{order.payableAmount}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Re-order Footer */}
                <div className="d-flex justify-content-end pt-2 border-top">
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
                    className="btn btn-maroon btn-sm rounded-3 px-4 py-2 d-inline-flex align-items-center gap-2"
                  >
                    <RotateCcw size={14} />
                    1-Click Re-order
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        )}
          </>
        );
      })()}

      {zoomedListImage && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.78)', zIndex: 1080 }}
          onClick={() => setZoomedListImage('')}
        >
          <div
            className="position-relative bg-white rounded-4 p-2 shadow-lg"
            style={{ maxWidth: '720px', width: '100%', maxHeight: '90vh' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomedListImage('')}
              className="btn btn-maroon btn-sm rounded-circle position-absolute top-0 end-0 m-2 d-flex align-items-center justify-content-center"
              style={{ width: '32px', height: '32px' }}
              aria-label="Close zoomed chitty preview"
            >
              <X size={16} />
            </button>
            <img
              src={zoomedListImage}
              alt="Full-size handwritten grocery chitty"
              className="w-100 rounded-3 object-fit-contain"
              style={{ maxHeight: '82vh' }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

