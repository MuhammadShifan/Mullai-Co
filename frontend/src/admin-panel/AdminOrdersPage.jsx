import React, { useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './AdminOrdersPage.css';

const ORDER_STATUSES = ['Placed', 'Packed', 'Out for Delivery', 'Delivered', 'Cancelled'];

export default function AdminOrdersPage() {
  const { orders, ordersLoading, updateOrderStatus } = useAuth();
  const [filterStatus, setFilterStatus] = useState('All');
  const [errorMsg, setErrorMsg] = useState('');

  const visibleOrders =
    filterStatus === 'All' ? orders : orders.filter((o) => o.orderStatus === filterStatus);

  const handleStatusChange = async (orderDbId, newStatus) => {
    try {
      setErrorMsg('');
      await updateOrderStatus(orderDbId, newStatus);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update order status');
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div>
          <h2 className="h4 fw-bold text-maroon mb-1">Orders Management</h2>
          <p className="small text-muted mb-0">
            Synced with MongoDB ({orders.length} total orders)
          </p>
        </div>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="form-select form-select-sm fw-bold rounded-3 admin-orders-filter"
        >
          <option value="All">All Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {errorMsg && (
        <div className="alert alert-danger py-2 small fw-semibold mb-0">{errorMsg}</div>
      )}

      {ordersLoading ? (
        <div className="mullai-card p-5 text-center small text-muted">
          Loading orders from MongoDB...
        </div>
      ) : visibleOrders.length === 0 ? (
        <div className="mullai-card p-5 text-center">
          <ShoppingBag size={32} className="text-maroon mb-2" />
          <h3 className="h6 fw-bold text-dark">No Orders Found</h3>
        </div>
      ) : (
        <div className="mullai-card overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 admin-orders-table">
              <thead className="table-light">
                <tr>
                  <th>Order ID &amp; Date</th>
                  <th>Customer / Address</th>
                  <th>Items</th>
                  <th>Delivery &amp; Payment</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {visibleOrders.map((ord) => {
                  const dbId = ord._id || ord.id;
                  const dateLabel = ord.createdAt
                    ? new Date(ord.createdAt).toLocaleDateString('en-IN')
                    : ord.date || '';
                  return (
                    <tr key={dbId}>
                      <td>
                        <div className="small fw-bold text-maroon">{ord.orderId}</div>
                        <div className="admin-order-sub text-muted">{dateLabel}</div>
                      </td>
                      <td>
                        <div className="small fw-bold text-dark">
                          {ord.customer?.fullName || 'Customer'}
                        </div>
                        <div className="admin-order-sub text-muted">
                          +91 {ord.customer?.mobile}{' '}
                          {ord.customer?.street ? `• ${ord.customer.doorNumber} ${ord.customer.street}` : ''}
                        </div>
                      </td>
                      <td>
                        <div className="d-flex flex-column gap-1">
                          {(ord.items || []).map((it, idx) => (
                            <span key={idx} className="admin-order-sub text-dark">
                              {it.englishName} ({it.weightLabel}) × {it.quantity}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <div className="small fw-semibold text-dark">{ord.deliveryType}</div>
                        <div className="admin-order-sub text-muted">
                          {ord.paymentMethod} ({ord.paymentStatus})
                        </div>
                      </td>
                      <td className="fw-bold text-dark">₹{ord.payableAmount}</td>
                      <td>
                        <select
                          value={ord.orderStatus}
                          onChange={(e) => handleStatusChange(dbId, e.target.value)}
                          className="form-select form-select-sm fw-bold rounded-3 admin-order-status-select"
                        >
                          {ORDER_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
