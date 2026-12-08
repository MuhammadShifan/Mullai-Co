import React, { useState } from 'react';
import { Check, Image as ImageIcon, MessageCircle, ShoppingBag, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest, resolveImageUrl } from '../utils/api';
import './AdminOrdersPage.css';

const ORDER_STATUSES = ['Placed', 'Packed', 'Out for Delivery', 'Delivered', 'Cancelled'];

export default function AdminOrdersPage() {
  const { orders, ordersLoading, fetchAllOrders, updateOrderStatus } = useAuth();
  const [filterStatus, setFilterStatus] = useState('All');
  const [errorMsg, setErrorMsg] = useState('');
  const [processingOrderId, setProcessingOrderId] = useState('');
  const [zoomedScreenshot, setZoomedScreenshot] = useState('');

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

  const handleApproveOrderPayment = async (ord) => {
    const dbId = ord._id || ord.id;
    try {
      setErrorMsg('');
      setProcessingOrderId(dbId);
      const res = await apiRequest(`/orders/${dbId}/approve-payment`, {
        method: 'POST',
        tokenType: 'admin',
      });
      await fetchAllOrders();

      const otp = res?.otp;
      if (otp) {
        const digits = String(ord.customer?.mobile || '').replace(/\D/g, '');
        const cleanPhone = digits.length === 10 ? `91${digits}` : digits;
        const waText = `Vanakkam ${ord.customer?.fullName || 'Customer'}!
Your UPI Payment of ₹${ord.payableAmount} (UTR: ${ord.utrNumber || 'Verified'}) for Mullai & Co Order #${ord.orderId} (${ord.deliveryType}) is *VERIFIED & APPROVED*.

Your Handover Security OTP: *${otp}*
Please share your Name and this 4-digit OTP at handover.`;

        window.open(
          `https://wa.me/${cleanPhone}?text=${encodeURIComponent(waText)}`,
          '_blank',
          'noopener,noreferrer'
        );
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to approve order payment');
    } finally {
      setProcessingOrderId('');
    }
  };

  const handleRejectOrderPayment = async (ord) => {
    const dbId = ord._id || ord.id;
    const reason = window.prompt(
      `Reject UTR ${ord.utrNumber || ''} for Order #${ord.orderId}? Optional reason:`,
      'Invalid or unverified UPI UTR. Please submit a valid 12-digit UTR.'
    );
    if (reason === null) return;
    try {
      setErrorMsg('');
      setProcessingOrderId(dbId);
      await apiRequest(`/orders/${dbId}/reject-payment`, {
        method: 'POST',
        body: { reason },
        tokenType: 'admin',
      });
      await fetchAllOrders();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to reject order payment');
    } finally {
      setProcessingOrderId('');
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
                          {ord.paymentMethod} • ₹{ord.payableAmount}
                        </div>
                        {ord.paymentStatus === 'Verification Pending' ? (
                          <div className="mt-1 p-2 rounded-3 bg-warning-subtle border border-warning d-flex flex-column gap-2">
                            <div className="fw-bold text-warning-emphasis" style={{ fontSize: '0.73rem' }}>
                              Verify UPI Payment • UTR: {ord.utrNumber || 'N/A'}
                            </div>
                            {ord.paymentScreenshot && (
                              <button
                                type="button"
                                onClick={() =>
                                  setZoomedScreenshot(resolveImageUrl(ord.paymentScreenshot))
                                }
                                className="btn btn-light btn-sm border d-inline-flex align-items-center gap-1 align-self-start"
                                style={{ fontSize: '0.7rem' }}
                              >
                                <ImageIcon size={12} className="text-maroon" />
                                View Screenshot
                              </button>
                            )}
                            <div className="d-flex flex-wrap gap-1">
                              <button
                                type="button"
                                disabled={processingOrderId === dbId}
                                onClick={() => handleApproveOrderPayment(ord)}
                                className="btn btn-leaf-green btn-sm rounded-3 fw-bold d-inline-flex align-items-center gap-1"
                                style={{ fontSize: '0.72rem' }}
                              >
                                <Check size={12} />
                                {processingOrderId === dbId
                                  ? 'Approving...'
                                  : 'Approve Payment & Send OTP ✓'}
                              </button>
                              <button
                                type="button"
                                disabled={processingOrderId === dbId}
                                onClick={() => handleRejectOrderPayment(ord)}
                                className="btn btn-outline-danger btn-sm rounded-3 fw-bold"
                                style={{ fontSize: '0.72rem' }}
                              >
                                Reject UTR
                              </button>
                            </div>
                          </div>
                        ) : ord.paymentStatus === 'Rejected' ? (
                          <div className="mt-1">
                            <span className="badge rounded-pill bg-danger-subtle text-danger fw-bold">
                              UTR Rejected ({ord.utrNumber || 'Invalid'})
                            </span>
                          </div>
                        ) : (
                          <div className="mt-1 d-flex flex-wrap gap-1">
                            <span className="badge rounded-pill bg-leaf-green-light text-leaf-green fw-bold">
                              ✓ Paid {ord.utrNumber ? `• UTR ${ord.utrNumber}` : ''}
                            </span>
                            {ord.otpVerified ? (
                              <span className="badge rounded-pill bg-leaf-green-light text-leaf-green">
                                ✓ OTP Verified
                              </span>
                            ) : (
                              <span className="badge rounded-pill bg-gold-light text-maroon border border-warning">
                                Pending Handover OTP
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="fw-bold text-dark">₹{ord.payableAmount}</td>
                      <td>
                        <div className="d-flex flex-column gap-2">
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
                          {!ord.otpVerified && ord.handoverOtp && (
                            <a
                              href={`https://wa.me/${(() => {
                                const d = String(ord.customer?.mobile || '').replace(/\D/g, '');
                                return d.length === 10 ? `91${d}` : d;
                              })()}?text=${encodeURIComponent(
                                `Vanakkam ${ord.customer?.fullName || 'Customer'}! Your Mullai & Co Order #${ord.orderId} (${ord.deliveryType}) Security OTP is: *${ord.handoverOtp}*.\nPlease share your Name and this OTP at handover.`
                              )}`}
                              target="_blank"
                              rel="noreferrer"
                              className="btn btn-outline-success btn-sm rounded-3 d-inline-flex align-items-center justify-content-center gap-1"
                              style={{ fontSize: '0.72rem' }}
                            >
                              <MessageCircle size={12} />
                              Send / Resend OTP on WhatsApp
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {zoomedScreenshot && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.78)', zIndex: 1080 }}
          onClick={() => setZoomedScreenshot('')}
        >
          <div
            className="position-relative bg-white rounded-4 p-2 shadow-lg"
            style={{ maxWidth: '520px', width: '100%' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomedScreenshot('')}
              className="btn btn-maroon btn-sm rounded-circle position-absolute top-0 end-0 m-2 d-flex align-items-center justify-content-center"
              style={{ width: '32px', height: '32px' }}
              aria-label="Close payment screenshot"
            >
              <X size={16} />
            </button>
            <img
              src={zoomedScreenshot}
              alt="UPI payment screenshot"
              className="w-100 rounded-3 object-fit-contain"
              style={{ maxHeight: '78vh' }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
