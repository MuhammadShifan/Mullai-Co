import React, { useState } from 'react';
import {
  Check,
  Download,
  FileText,
  Image as ImageIcon,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  Search,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../utils/api';
import './AdminUploadedListsPage.css';

const STATUS_OPTIONS = ['New', 'Bill Sent', 'Packed', 'Delivered'];
const ZOOM_STEPS = [75, 100, 125, 150, 200];

const getStatusBadgeClass = (status) => {
  switch (status) {
    case 'New':
      return 'bg-gold text-maroon';
    case 'Bill Sent':
      return 'bg-info-subtle text-info-emphasis';
    case 'Packed':
      return 'bg-maroon-light text-maroon';
    case 'Delivered':
      return 'bg-leaf-green-light text-leaf-green';
    default:
      return 'bg-light text-dark';
  }
};

export default function AdminUploadedListsPage() {
  const {
    uploadedLists,
    listsLoading,
    refreshUploadedLists,
    updateUploadedListStatus,
    updateUploadedListBill,
    deleteUploadedList,
  } = useStore();
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [lightboxItem, setLightboxItem] = useState(null);
  const [zoomPct, setZoomPct] = useState(100);
  const [billDrafts, setBillDrafts] = useState({});
  const [sendingOtpId, setSendingOtpId] = useState('');
  const [otpInputs, setOtpInputs] = useState({});
  const [otpErrors, setOtpErrors] = useState({});
  const [verifyingOtpId, setVerifyingOtpId] = useState('');
  const [processingPaymentId, setProcessingPaymentId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const filteredLists = uploadedLists.filter((l) => {
    const matchesStatus = statusFilter === 'All' || l.status === statusFilter;
    if (!matchesStatus) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const shortId = `#${String(l.id || '').slice(-6).toLowerCase()}`;
    const haystack = `${l.customerName || ''} ${shortId} ${l.id || ''} ${l.mobile || ''} ${
      l.address || ''
    } ${l.extraItems || ''}`.toLowerCase();
    return haystack.includes(q);
  });

  const openLightbox = (item) => {
    setLightboxItem(item);
    setZoomPct(100);
  };

  const handleZoomIn = () => {
    const idx = ZOOM_STEPS.indexOf(zoomPct);
    if (idx < ZOOM_STEPS.length - 1) setZoomPct(ZOOM_STEPS[idx + 1]);
  };

  const handleZoomOut = () => {
    const idx = ZOOM_STEPS.indexOf(zoomPct);
    if (idx > 0) setZoomPct(ZOOM_STEPS[idx - 1]);
  };

  const handleStatusChange = async (id, status) => {
    try {
      setErrorMsg('');
      await updateUploadedListStatus(id, status);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update status');
    }
  };

  const handleBillSave = async (id, amount) => {
    try {
      setErrorMsg('');
      await updateUploadedListBill(id, amount);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save bill amount');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this uploaded grocery list?')) return;
    try {
      setErrorMsg('');
      await deleteUploadedList(id);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to delete uploaded list');
    }
  };

  const handleSendWhatsAppOtp = async (item) => {
    const rawAmount =
      billDrafts[item.id] !== undefined ? billDrafts[item.id] : item.estimatedBillAmount;
    const numericAmount = Number(rawAmount);
    const billAmount = Number.isFinite(numericAmount) && numericAmount > 0 ? numericAmount : 0;

    try {
      setErrorMsg('');
      setSendingOtpId(item.id);

      const res = await apiRequest(`/uploaded-lists/${item.id}/send-otp`, {
        method: 'POST',
        body: billAmount > 0 ? { estimatedAmount: billAmount } : {},
        tokenType: 'admin',
      });

      const otp = res?.otp;
      if (!otp) {
        throw new Error('Failed to generate Security OTP');
      }

      await refreshUploadedLists();

      const digits = String(item.mobile || '').replace(/\D/g, '');
      const cleanPhone = digits.length === 10 ? `91${digits}` : digits;
      const shortId = String(item.id || '').slice(-6).toUpperCase();
      const deliveryLabel = item.deliveryMode || 'Store Pickup';

      const whatsappMessage = `Vanakkam ${item.customerName},
Greetings from Mullai & Co (Keelavasal, Thanjavur)!

Your Grocery List (#${shortId}) is ready for ${deliveryLabel}.${
        billAmount > 0
          ? `\nEstimated Wholesale Bill: ₹${billAmount} (Online Payment Only - No Cash on Delivery)`
          : ''
      }
Your Handover Security OTP: *${otp}*

Please share your Name and this 4-digit OTP at our Kollupettai Shop Counter / Delivery Partner when collecting your groceries.`;

      window.open(
        `https://wa.me/${cleanPhone}?text=${encodeURIComponent(whatsappMessage)}`,
        '_blank',
        'noopener,noreferrer'
      );
    } catch (err) {
      setErrorMsg(err.message || 'Failed to send Security OTP via WhatsApp');
    } finally {
      setSendingOtpId('');
    }
  };

  const handleApproveListPayment = async (item) => {
    try {
      setErrorMsg('');
      setProcessingPaymentId(item.id);
      const res = await apiRequest(`/grocery-lists/${item.id}/approve-payment`, {
        method: 'POST',
        tokenType: 'admin',
      });
      await refreshUploadedLists();

      const otp = res?.otp;
      if (otp) {
        const digits = String(item.mobile || '').replace(/\D/g, '');
        const cleanPhone = digits.length === 10 ? `91${digits}` : digits;
        const shortId = String(item.id || '').slice(-6).toUpperCase();
        const deliveryLabel = item.deliveryMode || 'Store Pickup';

        const whatsappMessage = `Vanakkam ${item.customerName},
Greetings from Mullai & Co (Keelavasal, Thanjavur)!

Your UPI Payment of ₹${Number(item.paidAmount || 0).toLocaleString('en-IN')} (UTR: ${
          item.utrNumber || 'Verified'
        }) for Grocery List (#${shortId} • ${deliveryLabel}) is *VERIFIED & APPROVED*.
Your Handover Security OTP: *${otp}*

Please share your Name and this 4-digit OTP at handover.`;

        window.open(
          `https://wa.me/${cleanPhone}?text=${encodeURIComponent(whatsappMessage)}`,
          '_blank',
          'noopener,noreferrer'
        );
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to approve list payment');
    } finally {
      setProcessingPaymentId('');
    }
  };

  const handleRejectListPayment = async (item) => {
    const reason = window.prompt(
      `Reject UTR ${item.utrNumber || ''} for ${item.customerName}? Optional reason:`,
      'Invalid or unverified UPI UTR. Please submit a valid 12-digit UTR.'
    );
    if (reason === null) return;
    try {
      setErrorMsg('');
      setProcessingPaymentId(item.id);
      await apiRequest(`/grocery-lists/${item.id}/reject-payment`, {
        method: 'POST',
        body: { reason },
        tokenType: 'admin',
      });
      await refreshUploadedLists();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to reject list payment');
    } finally {
      setProcessingPaymentId('');
    }
  };

  const handleInlineOtpChange = async (itemId, rawValue) => {
    const digits = String(rawValue || '').replace(/\D/g, '').slice(0, 4);
    setOtpInputs((prev) => ({ ...prev, [itemId]: digits }));
    setOtpErrors((prev) => ({ ...prev, [itemId]: '' }));

    if (digits.length === 4) {
      try {
        setVerifyingOtpId(itemId);
        await apiRequest(`/uploaded-lists/${itemId}/verify-otp`, {
          method: 'POST',
          body: { otp: digits },
          tokenType: 'admin',
        });
        setOtpInputs((prev) => ({ ...prev, [itemId]: '' }));
        await refreshUploadedLists();
      } catch (err) {
        setOtpErrors((prev) => ({
          ...prev,
          [itemId]: err.message || "Invalid OTP — check customer's WhatsApp",
        }));
        setOtpInputs((prev) => ({ ...prev, [itemId]: '' }));
      } finally {
        setVerifyingOtpId('');
      }
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div>
          <h2 className="h4 fw-bold text-maroon mb-1">Customers Grocery Lists</h2>
          <p className="small text-muted mb-0">
            Synced with MongoDB ({uploadedLists.length} lists received)
          </p>
        </div>
      </div>

      <div className="d-flex flex-column flex-lg-row align-items-stretch align-items-lg-center justify-content-between gap-2">
        <div className="input-group input-group-sm" style={{ maxWidth: 460 }}>
          <span className="input-group-text bg-white">
            <Search size={14} className="text-muted" />
          </span>
          <input
            type="text"
            className="form-control"
            placeholder="Search by Customer Name, List ID (#87C53B), Mobile Number, or Address..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="d-flex flex-wrap gap-1">
          {['All', ...STATUS_OPTIONS].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`btn btn-sm rounded-3 fw-bold ${statusFilter === st ? 'btn-maroon' : 'btn-light border text-dark'
                }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {searchQuery.trim() && (
        <div className="small text-muted fw-semibold">
          Showing {filteredLists.length} matching {filteredLists.length === 1 ? 'list' : 'lists'}
        </div>
      )}

      {errorMsg && (
        <div className="alert alert-danger py-2 small fw-semibold mb-0">{errorMsg}</div>
      )}

      {listsLoading ? (
        <div className="mullai-card p-5 text-center small text-muted">
          Loading uploaded lists from MongoDB...
        </div>
      ) : filteredLists.length === 0 ? (
        <div className="mullai-card p-5 text-center">
          <FileText size={32} className="text-maroon mb-2" />
          <h3 className="h6 fw-bold text-dark">No Customers Grocery Lists Found</h3>
          <p className="small text-muted mb-0">
            Lists submitted by customers on /upload-list will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="row g-3">
          {filteredLists.map((item) => {
            const billValue =
              billDrafts[item.id] !== undefined
                ? billDrafts[item.id]
                : item.estimatedBillAmount || '';

            return (
              <div key={item.id} className="col-12">
                <div className="mullai-card p-3 p-md-4">
                  <div className="row g-3 align-items-start">
                    {/* Photo Thumbnail */}
                    <div className="col-12 col-md-3">
                      {item.listImage ? (
                        <button
                          type="button"
                          onClick={() => openLightbox(item)}
                          className="btn p-0 w-100 border rounded-3 overflow-hidden position-relative list-thumb-btn"
                          title="Click to zoom handwritten list"
                        >
                          <img
                            src={item.listImage}
                            alt={`List from ${item.customerName}`}
                            loading="lazy"
                            decoding="async"
                            className="w-100 list-thumb-img"
                          />
                          <span className="badge bg-dark bg-opacity-75 text-white list-zoom-hint d-inline-flex align-items-center gap-1">
                            <ZoomIn size={12} /> Click to Zoom
                          </span>
                        </button>
                      ) : (
                        <div className="rounded-3 border bg-light p-4 text-center text-muted small">
                          No photo attached (Text only)
                        </div>
                      )}
                    </div>

                    {/* Customer & Items Info */}
                    <div className="col-12 col-md-5 d-flex flex-column gap-2">
                      <div className="d-flex flex-wrap align-items-center gap-2">
                        <span className="small fw-bold text-maroon">
                          #{item.id.slice(-6).toUpperCase()}
                        </span>
                        <span className="text-muted list-date-text">• {item.submittedAt}</span>
                        <span className={`badge rounded-pill ${getStatusBadgeClass(item.status)}`}>
                          {item.status}
                        </span>
                        <span className="badge rounded-pill bg-gold text-maroon">
                          {item.deliveryMode || 'Home Delivery'}
                        </span>
                        {item.paymentStatus === 'Paid' ? (
                          <span className="badge rounded-pill bg-leaf-green-light text-leaf-green fw-bold">
                            ✓ Paid (₹{Number(item.paidAmount || 0).toLocaleString('en-IN')} •{' '}
                            {item.utrNumber ? `UTR ${item.utrNumber}` : item.paymentMethod || 'UPI'})
                          </span>
                        ) : item.paymentStatus === 'Verification Pending' ? (
                          <span className="badge rounded-pill bg-warning-subtle text-warning-emphasis border border-warning fw-bold">
                            Verify UPI Payment • UTR: {item.utrNumber || 'N/A'} (₹
                            {Number(item.paidAmount || 0).toLocaleString('en-IN')})
                          </span>
                        ) : item.paymentStatus === 'Rejected' ? (
                          <span className="badge rounded-pill bg-danger-subtle text-danger fw-bold">
                            UTR Rejected ({item.utrNumber || 'Invalid'})
                          </span>
                        ) : (
                          <span className="badge rounded-pill bg-light text-dark border">
                            {item.paymentMode || 'Online Payment Only'}
                          </span>
                        )}
                        {item.otpVerified ? (
                          <span className="badge rounded-pill bg-leaf-green-light text-leaf-green fw-bold">
                            ✓ OTP Verified
                          </span>
                        ) : item.otpSentAt ? (
                          <span className="badge rounded-pill bg-gold text-maroon fw-bold">
                            OTP Sent ✓
                          </span>
                        ) : (
                          <span className="badge rounded-pill bg-gold-light text-maroon border border-warning">
                            Pending Handover OTP
                          </span>
                        )}
                      </div>

                      <h3 className="h6 fw-bold text-dark mb-0">{item.customerName}</h3>

                      <div className="d-flex flex-wrap align-items-center gap-3 small">
                        <a
                          href={`tel:+91${item.mobile}`}
                          className="text-decoration-none fw-semibold text-dark d-inline-flex align-items-center gap-1"
                        >
                          <Phone size={14} className="text-maroon" />
                          +91 {item.mobile}
                        </a>
                        <a
                          href={`https://wa.me/91${item.mobile.replace(/\D/g, '')}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-decoration-none fw-semibold text-leaf-green d-inline-flex align-items-center gap-1"
                        >
                          <MessageCircle size={14} />
                          WhatsApp Chat
                        </a>
                      </div>

                      {item.address && (
                        <p className="small text-muted mb-0 d-flex align-items-start gap-1">
                          <MapPin size={14} className="text-maroon flex-shrink-0 mt-1" />
                          <span>{item.address}</span>
                        </p>
                      )}

                      {item.extraItems && (
                        <div className="p-2 rounded-3 bg-light border small mt-1">
                          <span className="fw-bold text-dark d-block mb-1">Typed Extra Items:</span>
                          <span className="text-muted">{item.extraItems}</span>
                        </div>
                      )}
                    </div>

                    {/* Status & Quick Billing */}
                    <div className="col-12 col-md-4 d-flex flex-column gap-2 border-start-md ps-md-3">
                      <div className="d-flex align-items-center justify-content-between">
                        <label className="form-label small fw-bold mb-0">Update Status</label>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="btn btn-link btn-sm text-danger p-0"
                          title="Delete list"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                      <select
                        value={item.status}
                        onChange={(e) => handleStatusChange(item.id, e.target.value)}
                        className="form-select form-select-sm fw-bold rounded-3"
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

                      <div>
                        <label className="form-label small fw-bold mb-1">
                          Estimated Bill Amount (₹)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={billValue}
                          onChange={(e) =>
                            setBillDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                          onBlur={() => {
                            if (billDrafts[item.id] !== undefined) {
                              handleBillSave(item.id, billDrafts[item.id]);
                            }
                          }}
                          placeholder="e.g. 1850"
                          className="form-control form-control-sm rounded-3 fw-bold"
                        />
                      </div>

                      {item.paymentStatus === 'Verification Pending' && (
                        <div className="p-2 rounded-3 bg-warning-subtle border border-warning d-flex flex-column gap-2">
                          <div className="small fw-bold text-warning-emphasis">
                            Verify UPI Payment • UTR: {item.utrNumber || 'N/A'} (₹
                            {Number(item.paidAmount || 0).toLocaleString('en-IN')})
                          </div>
                          {item.paymentScreenshot && (
                            <button
                              type="button"
                              onClick={() =>
                                openLightbox({
                                  customerName: `${item.customerName} — Payment Screenshot`,
                                  listImage: item.paymentScreenshot,
                                })
                              }
                              className="btn btn-light btn-sm border d-inline-flex align-items-center gap-1 align-self-start"
                              style={{ fontSize: '0.72rem' }}
                            >
                              <ImageIcon size={13} className="text-maroon" />
                              View Payment Screenshot
                            </button>
                          )}
                          <div className="d-flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={processingPaymentId === item.id}
                              onClick={() => handleApproveListPayment(item)}
                              className="btn btn-leaf-green btn-sm rounded-3 fw-bold d-inline-flex align-items-center gap-1"
                            >
                              <Check size={14} />
                              {processingPaymentId === item.id
                                ? 'Approving...'
                                : 'Approve Payment & Send OTP ✓'}
                            </button>
                            <button
                              type="button"
                              disabled={processingPaymentId === item.id}
                              onClick={() => handleRejectListPayment(item)}
                              className="btn btn-outline-danger btn-sm rounded-3 fw-bold"
                            >
                              Reject UTR
                            </button>
                          </div>
                        </div>
                      )}

                      {item.otpVerified ? (
                        <div className="p-2 rounded-3 bg-leaf-green-light border border-success-subtle text-center text-leaf-green small fw-bold">
                          ✓ OTP Verified • Delivered
                        </div>
                      ) : (
                        <>
                          {item.otpSentAt && (
                            <div className="p-2 rounded-3 bg-light border d-flex flex-column gap-1">
                              <label className="form-label small fw-bold text-maroon mb-0">
                                Enter 4-Digit Customer OTP
                              </label>
                              <div className="d-flex align-items-center gap-2">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={4}
                                  disabled={verifyingOtpId === item.id}
                                  value={otpInputs[item.id] || ''}
                                  onChange={(e) => handleInlineOtpChange(item.id, e.target.value)}
                                  placeholder="4-digit OTP"
                                  className="form-control form-control-sm fw-bold text-center rounded-3"
                                  style={{ letterSpacing: '0.2em' }}
                                />
                                {verifyingOtpId === item.id && (
                                  <span
                                    className="spinner-border spinner-border-sm text-maroon flex-shrink-0"
                                    role="status"
                                    aria-label="Verifying OTP"
                                  />
                                )}
                              </div>
                              {otpErrors[item.id] && (
                                <div className="text-danger fw-semibold" style={{ fontSize: '0.73rem' }}>
                                  {otpErrors[item.id]}
                                </div>
                              )}
                            </div>
                          )}

                          <button
                            type="button"
                            disabled={sendingOtpId === item.id}
                            onClick={() => handleSendWhatsAppOtp(item)}
                            className="btn btn-leaf-green btn-sm w-100 rounded-3 py-2 mt-1 d-flex align-items-center justify-content-center gap-2"
                          >
                            <MessageCircle size={15} />
                            {sendingOtpId === item.id
                              ? 'Generating OTP...'
                              : item.otpSentAt
                              ? 'Resend OTP'
                              : 'Send OTP via WhatsApp'}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full-Screen Zoomable Image Lightbox */}
      {lightboxItem && (
        <div className="lightbox-overlay">
          <div className="lightbox-backdrop" onClick={() => setLightboxItem(null)} />
          <div className="lightbox-toolbar d-flex flex-wrap align-items-center justify-content-between gap-2 px-3 py-2">
            <div className="text-white small fw-bold">
              {lightboxItem.customerName} ({zoomPct}%)
            </div>
            <div className="d-flex align-items-center gap-2">
              <button
                type="button"
                onClick={handleZoomOut}
                className="btn btn-dark btn-sm border-secondary"
                aria-label="Zoom out"
              >
                <ZoomOut size={16} />
              </button>
              <button
                type="button"
                onClick={() => setZoomPct(100)}
                className="btn btn-dark btn-sm border-secondary"
                aria-label="Reset zoom"
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                onClick={handleZoomIn}
                className="btn btn-dark btn-sm border-secondary"
                aria-label="Zoom in"
              >
                <ZoomIn size={16} />
              </button>
              <a
                href={lightboxItem.listImage}
                download={`list-${lightboxItem.id}.jpg`}
                className="btn btn-gold btn-sm d-inline-flex align-items-center gap-1"
              >
                <Download size={14} /> Download
              </a>
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                className="btn btn-danger btn-sm"
                aria-label="Close lightbox"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <div className="lightbox-stage overflow-auto d-flex align-items-center justify-content-center p-4">
            <img
              src={lightboxItem.listImage}
              alt={`Handwritten list from ${lightboxItem.customerName}`}
              className={`lightbox-img zoom-${zoomPct} rounded-3 shadow-lg`}
            />
          </div>
        </div>
      )}
    </div>
  );
}
