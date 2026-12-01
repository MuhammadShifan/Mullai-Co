import React, { useCallback, useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ClipboardList,
  FileUp,
  Lock,
  MessageCircle,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { STORE_INFO } from '../../data/storeConfig';
import { useStore } from '../../context/StoreContext';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../utils/api';
import './UploadListPage.css';

const getHistoryStatusClass = (status) => {
  switch (status) {
    case 'New':
      return 'status-badge-new';
    case 'Bill Sent':
      return 'status-badge-bill-sent';
    case 'Packed':
      return 'status-badge-packed';
    case 'Delivered':
      return 'status-badge-delivered';
    default:
      return 'bg-light text-dark';
  }
};

export default function UploadListPage() {
  const { addUploadedList } = useStore();
  const { user, isAuthenticated, setIsLoginModalOpen } = useAuth();

  const [previewUrl, setPreviewUrl] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [fileName, setFileName] = useState('');
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitted, setSubmitted] = useState(false);

  // Logged-in user's uploaded lists history
  const [historyItems, setHistoryItems] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');

  // Auto-fill form when logged in
  useEffect(() => {
    if (isAuthenticated && user?.phone) {
      setPhone((prev) => prev || user.phone);
      if (user.name && !user.name.startsWith('Customer (')) {
        setName((prev) => prev || user.name);
      }
    }
  }, [isAuthenticated, user]);

  const fetchHistory = useCallback(async () => {
    if (!isAuthenticated) {
      setHistoryItems([]);
      return;
    }
    try {
      setHistoryLoading(true);
      setHistoryError('');
      const data = await apiRequest('/uploaded-lists/history');
      setHistoryItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setHistoryError(err.message || 'Failed to load your uploaded lists');
      setHistoryItems([]);
    } finally {
      setHistoryLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => setPreviewUrl(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanedPhone = phone.replace(/\D/g, '');
    try {
      setSubmitting(true);
      setErrorMsg('');
      await addUploadedList(
        {
          customerName: name.trim(),
          mobile: cleanedPhone,
          address: address.trim(),
          extraItems: notes.trim(),
        },
        imageFile
      );
      if (isAuthenticated) {
        await fetchHistory();
      }
      setSubmitted(true);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to upload list. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappUrl = `https://wa.me/${STORE_INFO.whatsappNumber}?text=${encodeURIComponent(
    `Vanakkam Mullai & Co! I am sending my Maligai list.\nName: ${name || 'Customer'}\nPhone: ${phone || 'Not provided'
    }\nAddress: ${address || 'Thanjavur'}\nNotes: ${notes || 'Attached photo on WhatsApp'}`
  )}`;

  return (
    <div className="container py-4 upload-list-container d-flex flex-column gap-4">
      <div>
        <span className="badge rounded-pill bg-gold text-uppercase mb-2">Fast Maligai Billing</span>
        <h1 className="h3 fw-bold text-maroon mb-1">Upload Handwritten Grocery List</h1>
        <p className="small font-tamil text-muted mb-0">
          உங்கள் கையெழுத்து மளிகை பட்டியலை பதிவேற்றுங்கள் — மொத்த விலையில் பில் அனுப்புவோம்
        </p>
      </div>

      {submitted ? (
        <div className="mullai-card p-4 p-md-5 text-center d-flex flex-column gap-3">
          <div className="upload-success-icon mx-auto d-flex align-items-center justify-content-center">
            <CheckCircle2 size={36} />
          </div>
          <h2 className="h5 fw-bold text-dark mb-0">
            List Received by Kollupettai Street Counter!
          </h2>
          <p className="small text-muted mx-auto upload-success-copy mb-0">
            Our billing team will call/WhatsApp you on <strong>+91 {phone}</strong> within 20
            minutes with your wholesale bill estimate.
          </p>
          <div className="d-flex flex-wrap justify-content-center gap-3 pt-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-leaf-green rounded-3 px-4 py-2 d-inline-flex align-items-center gap-2"
            >
              <MessageCircle size={16} />
              Also Send Photo on WhatsApp
            </a>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setPreviewUrl(null);
                setImageFile(null);
                setFileName('');
                setNotes('');
              }}
              className="btn btn-outline-secondary rounded-3 px-4 py-2 fw-bold"
            >
              Upload Another List
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mullai-card p-4 p-md-5 d-flex flex-column gap-4">
          {errorMsg && (
            <div className="alert alert-danger py-2 small fw-semibold mb-0">{errorMsg}</div>
          )}
          <div>
            <label className="form-label small fw-bold text-dark mb-2">
              1. Upload or Capture List Photo
            </label>
            {previewUrl ? (
              <div className="rounded-4 border bg-light p-3">
                <img
                  src={previewUrl}
                  alt="Uploaded grocery list preview"
                  className="d-block mx-auto rounded-3 upload-preview-img"
                />
                <div className="d-flex align-items-center justify-content-between mt-3 px-2 small">
                  <span className="fw-semibold text-dark text-truncate">{fileName}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewUrl(null);
                      setImageFile(null);
                      setFileName('');
                    }}
                    className="btn btn-link btn-sm text-maroon fw-bold text-decoration-none d-inline-flex align-items-center gap-1"
                  >
                    <Trash2 size={15} /> Remove
                  </button>
                </div>
              </div>
            ) : (
              <label className="upload-dropzone rounded-4 p-4 p-md-5 d-flex flex-column align-items-center justify-content-center text-center">
                <div className="upload-dropzone-icon d-flex align-items-center justify-content-center mb-3">
                  <FileUp size={28} />
                </div>
                <p className="small fw-bold text-dark mb-1">
                  Tap to take a photo or choose from gallery
                </p>
                <p className="text-muted upload-dropzone-hint mb-3">
                  Supports Tamil or English handwritten chitty (JPG, PNG)
                </p>
                <span className="btn btn-maroon btn-sm rounded-3 px-3 py-2 d-inline-flex align-items-center gap-2">
                  <Camera size={15} className="text-gold" /> Choose / Capture Photo
                </span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="d-none"
                />
              </label>
            )}
          </div>

          <div>
            <label className="form-label small fw-bold text-dark mb-1">
              Or Type / Add Extra Items (Optional)
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Ponni Rice 25kg, Toor Dal 2kg, Gingelly Oil 1L, Karuppu Kavuni 1kg..."
              className="form-control rounded-3"
            />
          </div>

          <div className="row g-3">
            <div className="col-12 col-sm-6">
              <label className="form-label small fw-bold text-dark mb-1">Your Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Lakshmi Narayanan"
                className="form-control rounded-3"
              />
            </div>
            <div className="col-12 col-sm-6">
              <label className="form-label small fw-bold text-dark mb-1">
                WhatsApp / Mobile Number *
              </label>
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

          <div>
            <label className="form-label small fw-bold text-dark mb-1">
              Thanjavur Delivery Address *
            </label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street, Area & Pincode (or type Store Pickup)"
              className="form-control rounded-3"
            />
          </div>

          <div className="row g-3 pt-1">
            <div className="col-12 col-sm-6">
              <button
                type="submit"
                disabled={submitting}
                className="btn btn-maroon w-100 rounded-3 py-2"
              >
                {submitting ? 'Submitting...' : 'Submit List for Wholesale Quote'}
              </button>
            </div>
            <div className="col-12 col-sm-6">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-leaf-green w-100 rounded-3 py-2 d-flex align-items-center justify-content-center gap-2"
              >
                <MessageCircle size={16} />
                Direct WhatsApp Submission
              </a>
            </div>
          </div>
        </form>
      )}

      {/* Your Previous Uploaded Lists (Logged-In Only, Strictly NO Photos) */}
      <section className="mullai-card p-4 p-md-5 d-flex flex-column gap-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2">
            <ClipboardList size={20} className="text-maroon" />
            <div>
              <h2 className="h5 fw-bold text-maroon mb-0">Your Previous Uploaded Lists</h2>
            </div>
          </div>

          {isAuthenticated && (
            <button
              type="button"
              onClick={fetchHistory}
              disabled={historyLoading}
              className="btn btn-outline-maroon btn-sm rounded-3 px-3 py-1 d-inline-flex align-items-center gap-1"
              title="Refresh status"
            >
              <RefreshCw size={14} className={historyLoading ? 'spin-icon' : ''} />
              Refresh
            </button>
          )}
        </div>

        {!isAuthenticated ? (
          <div className="p-4 rounded-4 bg-light border text-center d-flex flex-column align-items-center gap-2">
            <Lock size={24} className="text-maroon" />
            <p className="small text-muted mb-1">
              Please login with your mobile number to view your previous uploaded lists and live status.
            </p>
            <button
              type="button"
              onClick={() => setIsLoginModalOpen(true)}
              className="btn btn-maroon btn-sm rounded-3 px-4 py-2"
            >
              Login with OTP
            </button>
          </div>
        ) : (
          <>
            {historyError && (
              <div className="alert alert-danger py-2 small fw-semibold mb-0">{historyError}</div>
            )}

            {historyLoading ? (
              <div className="p-4 text-center small text-muted">Loading your uploaded lists...</div>
            ) : historyItems.length === 0 ? (
              <div className="p-4 rounded-3 bg-light border text-center small text-muted">
                No previous lists found for +91 {user?.phone}.
              </div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {historyItems.map((item) => {
                  const formattedDate = item.createdAt
                    ? new Date(item.createdAt).toLocaleString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                    : '';

                  return (
                    <div
                      key={item._id}
                      className="p-3 rounded-3 bg-light border d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2"
                    >
                      <div className="d-flex flex-column gap-1">
                        <div className="d-flex flex-wrap align-items-center gap-2">
                          <span className="small fw-bold text-maroon">
                            #{String(item._id).slice(-6).toUpperCase()}
                          </span>
                          <span className="text-muted history-date-text">• {formattedDate}</span>
                        </div>
                        <p className="small text-dark mb-0">
                          {item.extraItems ? item.extraItems : 'Handwritten list submitted'}
                        </p>
                      </div>

                      <div className="d-flex flex-wrap align-items-center gap-2 flex-shrink-0">
                        {Number(item.estimatedBillAmount) > 0 && (
                          <span className="badge bg-white text-dark border px-2 py-1">
                            Bill Estimate: ₹{Number(item.estimatedBillAmount).toLocaleString('en-IN')}
                          </span>
                        )}
                        <span
                          className={`badge rounded-pill px-3 py-2 ${getHistoryStatusClass(
                            item.status
                          )}`}
                        >
                          {item.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
