import React, { useState } from 'react';
import {
  Download,
  FileText,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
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
    updateUploadedListStatus,
    updateUploadedListBill,
    deleteUploadedList,
  } = useStore();
  const [statusFilter, setStatusFilter] = useState('All');
  const [lightboxItem, setLightboxItem] = useState(null);
  const [zoomPct, setZoomPct] = useState(100);
  const [billDrafts, setBillDrafts] = useState({});
  const [errorMsg, setErrorMsg] = useState('');

  const filteredLists =
    statusFilter === 'All'
      ? uploadedLists
      : uploadedLists.filter((l) => l.status === statusFilter);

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

  const handleSendWhatsAppBill = async (item) => {
    const currentAmount =
      billDrafts[item.id] !== undefined ? billDrafts[item.id] : item.estimatedBillAmount;
    if (billDrafts[item.id] !== undefined) {
      await handleBillSave(item.id, currentAmount);
    }

    const amountText = currentAmount ? `₹${currentAmount}` : 'being prepared';
    const message = encodeURIComponent(
      `Vanakkam ${item.customerName}! Thank you for sending your Maligai list to Mullai & Co, Thanjavur.\nYour wholesale-priced estimated bill is ${amountText}.\nReply YES to confirm delivery to: ${item.address || 'Thanjavur'}.`
    );
    const cleanedPhone = item.mobile.replace(/\D/g, '');
    const waPhone = cleanedPhone.startsWith('91') ? cleanedPhone : `91${cleanedPhone}`;
    window.open(`https://wa.me/${waPhone}?text=${message}`, '_blank', 'noopener,noreferrer');

    if (item.status === 'New') {
      await handleStatusChange(item.id, 'Bill Sent');
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div>
          <h2 className="h4 fw-bold text-maroon mb-1">Uploaded Grocery Lists</h2>
          <p className="small text-muted mb-0">
            Synced with MongoDB ({uploadedLists.length} lists received)
          </p>
        </div>

        <div className="d-flex flex-wrap gap-1">
          {['All', ...STATUS_OPTIONS].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`btn btn-sm rounded-3 fw-bold ${
                statusFilter === st ? 'btn-maroon' : 'btn-light border text-dark'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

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
          <h3 className="h6 fw-bold text-dark">No Uploaded Lists Found</h3>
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

                      <button
                        type="button"
                        onClick={() => handleSendWhatsAppBill(item)}
                        className="btn btn-leaf-green btn-sm w-100 rounded-3 py-2 mt-1 d-flex align-items-center justify-content-center gap-2"
                      >
                        <MessageCircle size={15} />
                        Send Bill via WhatsApp
                      </button>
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
