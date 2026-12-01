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
  Truck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { STORE_INFO } from '../../data/storeConfig';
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
  const { user, isAuthenticated, setIsLoginModalOpen } = useAuth();
  const { reorderItems } = useCart();

  const [myOrders, setMyOrders] = useState([]);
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
      const data = await apiRequest('/orders/my-orders');
      setMyOrders(Array.isArray(data) ? data : []);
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

      {loading ? (
        <div className="mullai-card p-5 text-center small text-muted">
          Loading your order history...
        </div>
      ) : myOrders.length === 0 ? (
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
        <div className="d-flex flex-column gap-4">
          {myOrders.map((order) => {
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

                  <span
                    className={`badge rounded-pill px-3 py-2 ${getOrderStatusClass(
                      order.orderStatus
                    )}`}
                  >
                    {order.orderStatus}
                  </span>
                </div>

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
                            {item.tamilName && (
                              <div className="font-tamil text-muted my-orders-meta text-truncate">
                                {item.tamilName}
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
                    onClick={() =>
                      reorderItems(
                        items.map((i) => ({
                          productId: i.productId,
                          weight: i.weightLabel || i.weight,
                          quantity: i.quantity,
                        }))
                      )
                    }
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
    </div>
  );
}

