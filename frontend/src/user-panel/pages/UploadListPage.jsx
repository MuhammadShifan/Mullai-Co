import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Calculator,
  Camera,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  CreditCard,
  FileText,
  FileUp,
  Lock,
  MapPin,
  Minus,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Smartphone,
  Store,
  Tag,
  Trash2,
  Truck,
  X,
  ZoomIn,
} from 'lucide-react';
import { STORE_INFO } from '../../data/storeConfig';
import { useStore } from '../../context/StoreContext';
import { useAuth } from '../../context/AuthContext';
import { apiRequest, resolveImageUrl } from '../../utils/api';
import { compressImageFile } from '../../utils/imageCompression';
import AutoUpiPayBox from '../components/AutoUpiPayBox';
import './UploadListPage.css';

const PENDING_UPLOAD_KEY = 'mullai_pending_upload_list';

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

const QUICK_AMOUNTS = [500, 1000, 2000];

export default function UploadListPage() {
  const location = useLocation();
  const { addUploadedList } = useStore();
  const { user, isAuthenticated, setIsLoginModalOpen, openLoginModal } = useAuth();
  const resumingRef = useRef(false);
  const paymentSectionRef = useRef(null);

  const [previewUrl, setPreviewUrl] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [fileName, setFileName] = useState('');
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [deliveryMode, setDeliveryMode] = useState('Home Delivery');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submittedSlip, setSubmittedSlip] = useState(null);
  const [activePaymentList, setActivePaymentList] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [paymentAmount, setPaymentAmount] = useState('500');
  const [activePaymentRefCode, setActivePaymentRefCode] = useState('');
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState('');
  const [copiedId, setCopiedId] = useState(false);
  const [zoomedImageUrl, setZoomedImageUrl] = useState('');

  // Logged-in user's uploaded lists history
  const [historyItems, setHistoryItems] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');

  // Live Store Wholesale Rate Card & Chitty Estimate state
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [rateSearch, setRateSearch] = useState('');
  const [rateCategory, setRateCategory] = useState('All');
  const [selectedVariants, setSelectedVariants] = useState({});
  const [chittyEstimate, setChittyEstimate] = useState({});
  const [isMobileRateDrawerOpen, setIsMobileRateDrawerOpen] = useState(false);
  const [paymentEstimateInfo, setPaymentEstimateInfo] = useState(null);

  // Fetch active catalog products for Live Store Wholesale Rate Card
  useEffect(() => {
    let active = true;
    const loadProducts = async () => {
      try {
        setProductsLoading(true);
        const data = await apiRequest('/products');
        if (!active) return;
        const list = Array.isArray(data) ? data.filter((p) => p.inStock !== false) : [];
        setCatalogProducts(list);
      } catch {
        if (active) setCatalogProducts([]);
      } finally {
        if (active) setProductsLoading(false);
      }
    };
    loadProducts();
    return () => {
      active = false;
    };
  }, []);

  const rateCategories = useMemo(() => {
    const cats = new Set();
    catalogProducts.forEach((p) => {
      if (p.category) cats.add(p.category);
    });
    return ['All', ...Array.from(cats)];
  }, [catalogProducts]);

  const filteredRateProducts = useMemo(() => {
    const q = rateSearch.trim().toLowerCase();
    return catalogProducts.filter((p) => {
      if (rateCategory !== 'All' && p.category !== rateCategory) return false;
      if (!q) return true;
      return (
        String(p.englishName || '').toLowerCase().includes(q) ||
        String(p.tamilName || '').toLowerCase().includes(q) ||
        String(p.brand || '').toLowerCase().includes(q) ||
        String(p.category || '').toLowerCase().includes(q)
      );
    });
  }, [catalogProducts, rateCategory, rateSearch]);

  const estimateItems = useMemo(() => Object.values(chittyEstimate), [chittyEstimate]);
  const estimateTotal = useMemo(
    () =>
      estimateItems.reduce(
        (sum, item) => sum + Number(item.wholesalePrice || 0) * Number(item.qty || 0),
        0
      ),
    [estimateItems]
  );
  const estimateCount = useMemo(
    () => estimateItems.reduce((sum, item) => sum + Number(item.qty || 0), 0),
    [estimateItems]
  );
  const estimateSummaryText = useMemo(() => {
    if (estimateItems.length === 0) return '';
    return estimateItems
      .map(
        (item) =>
          `${item.englishName} (${item.weightLabel}) × ${item.qty} = ₹${
            Number(item.wholesalePrice || 0) * Number(item.qty || 0)
          }`
      )
      .join(', ');
  }, [estimateItems]);

  const updateEstimateQty = useCallback((product, variant, delta) => {
    if (!product || !variant) return;
    const productId = product._id || product.id;
    const weightLabel = variant.weightLabel || 'Pack';
    const key = `${productId}__${weightLabel}`;
    setChittyEstimate((prev) => {
      const existing = prev[key];
      const nextQty = (existing?.qty || 0) + delta;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      }
      return {
        ...prev,
        [key]: {
          key,
          productId,
          englishName: product.englishName,
          weightLabel,
          wholesalePrice: Number(variant.wholesalePrice || 0),
          qty: nextQty,
        },
      };
    });
  }, []);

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

  // Poll every 15s while Digital Counter Slip is visible so status & estimated bill update live
  useEffect(() => {
    if (!submitted || !submittedSlip?.id || !isAuthenticated) return undefined;

    const pollStatus = async () => {
      try {
        const data = await apiRequest('/uploaded-lists/history');
        if (!Array.isArray(data)) return;
        setHistoryItems(data);
        const match = data.find((it) => String(it._id) === String(submittedSlip.id));
        if (match) {
          setSubmittedSlip((prev) =>
            prev
              ? {
                  ...prev,
                  status: match.status || prev.status,
                  estimatedBillAmount: match.estimatedBillAmount ?? prev.estimatedBillAmount,
                  paymentStatus: match.paymentStatus || prev.paymentStatus,
                  paymentMethod: match.paymentMethod || prev.paymentMethod,
                  paidAmount: match.paidAmount ?? prev.paidAmount,
                  otpSentAt: match.otpSentAt || prev.otpSentAt,
                  otpVerified: Boolean(match.otpVerified),
                  listImage: match.listImage ? resolveImageUrl(match.listImage) : prev.listImage,
                }
              : prev
          );
        }
      } catch {
        // ignore transient polling errors
      }
    };

    const interval = window.setInterval(pollStatus, 15000);
    return () => window.clearInterval(interval);
  }, [submitted, submittedSlip?.id, isAuthenticated]);

  const handleCopyChittyId = async (chittyCode) => {
    try {
      await navigator.clipboard.writeText(chittyCode);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const openInlinePayment = useCallback((listObj, estimateOverride = null) => {
    if (!listObj) return;
    const normalized = {
      ...listObj,
      id: listObj._id || listObj.id,
      listImage: resolveImageUrl(listObj.listImage || ''),
    };
    setActivePaymentList(normalized);
    const est = Number(normalized.estimatedBillAmount) || 0;
    const calcTotal = Number(estimateOverride?.total) || 0;
    const calcCount = Number(estimateOverride?.count) || 0;
    if (est > 0) {
      setPaymentAmount(String(est));
      setPaymentEstimateInfo(null);
    } else if (calcTotal > 0) {
      setPaymentAmount(String(calcTotal));
      setPaymentEstimateInfo({ total: calcTotal, count: calcCount });
    } else {
      setPaymentAmount('500');
      setPaymentEstimateInfo(null);
    }
    setPaymentMethod('UPI');
    setActivePaymentRefCode('');
    setPayError('');
    setSubmitted(false);
    window.setTimeout(() => {
      paymentSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  }, []);

  // Support ?chittyId=... or ?payChittyId=...
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const chittyId = params.get('chittyId');
    const payChittyId = params.get('payChittyId');
    const targetId = payChittyId || chittyId;
    if (!targetId) return;

    let active = true;
    const loadChittySlip = async () => {
      try {
        const data = await apiRequest(`/uploaded-lists/${targetId}`);
        if (!active || !data) return;
        if (data.mobile) setPhone(data.mobile);
        if (data.extraItems) setNotes(data.extraItems);
        if (data.deliveryMode) setDeliveryMode(data.deliveryMode);

        if (payChittyId && data.paymentStatus !== 'Paid') {
          openInlinePayment(data);
        } else {
          setSubmittedSlip({
            ...data,
            id: data._id || data.id,
            listImage: resolveImageUrl(data.listImage || ''),
          });
          setActivePaymentList(null);
          setSubmitted(true);
        }
      } catch {
        // ignore if invalid chittyId
      }
    };
    loadChittySlip();
    return () => {
      active = false;
    };
  }, [location.search, openInlinePayment]);

  const handleFileChange = async (e) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;
    const file = await compressImageFile(rawFile);
    setImageFile(file);
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => setPreviewUrl(reader.result);
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (!isAuthenticated || !user?.phone || resumingRef.current) return;

    let draftRaw = null;
    try {
      draftRaw = sessionStorage.getItem(PENDING_UPLOAD_KEY);
    } catch {
      return;
    }
    if (!draftRaw) return;

    let draft = null;
    try {
      draft = JSON.parse(draftRaw);
    } catch {
      sessionStorage.removeItem(PENDING_UPLOAD_KEY);
      return;
    }

    if (!draft?.pendingUploadSubmit) return;

    resumingRef.current = true;
    try {
      sessionStorage.removeItem(PENDING_UPLOAD_KEY);
    } catch {
      // ignore
    }

    const resumeUpload = async () => {
      try {
        setSubmitting(true);
        setErrorMsg('');

        const restoredName =
          draft.name ||
          (user.name && !user.name.startsWith('Customer (') ? user.name : '') ||
          'Customer';
        const restoredPhone = String(user.phone).replace(/\D/g, '');
        const restoredMode =
          draft.deliveryMode === 'Store Pickup' ? 'Store Pickup' : 'Home Delivery';
        const restoredAddress =
          restoredMode === 'Store Pickup'
            ? 'Store Pickup - Kollupettai Street, Keelavasal'
            : draft.address || 'Thanjavur';
        const restoredNotes = draft.notes || '';

        setName(restoredName);
        setPhone(restoredPhone);
        setDeliveryMode(restoredMode);
        setAddress(restoredMode === 'Home Delivery' ? restoredAddress : '');
        setNotes(restoredNotes);
        if (draft.fileName) setFileName(draft.fileName);
        if (draft.previewUrl) setPreviewUrl(draft.previewUrl);

        let restoredFile = null;
        if (draft.previewUrl) {
          const res = await fetch(draft.previewUrl);
          const blob = await res.blob();
          restoredFile = new File([blob], draft.fileName || 'grocery-list.webp', {
            type: blob.type || 'image/webp',
          });
          setImageFile(restoredFile);
        }

        const created = await addUploadedList(
          {
            customerName: restoredName,
            mobile: restoredPhone,
            deliveryMode: restoredMode,
            address: restoredAddress,
            extraItems: restoredNotes,
          },
          restoredFile
        );
        window.dispatchEvent(new Event('mullai-activity-updated'));
        await fetchHistory();
        openInlinePayment(
          created,
          draft.estimateTotal > 0
            ? { total: draft.estimateTotal, count: draft.estimateCount || 0 }
            : null
        );
      } catch (err) {
        setErrorMsg(err.message || 'Failed to complete your saved grocery list upload.');
      } finally {
        setSubmitting(false);
        resumingRef.current = false;
      }
    };

    resumeUpload();
  }, [isAuthenticated, user, location.search, addUploadedList, fetchHistory]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const resolvedAddress =
      deliveryMode === 'Store Pickup'
        ? 'Store Pickup - Kollupettai Street, Keelavasal'
        : address.trim();

    const combinedExtraItems = estimateSummaryText
      ? notes.trim()
        ? `${notes.trim()}\n\nChitty Estimate: ${estimateSummaryText}`
        : `Chitty Estimate: ${estimateSummaryText}`
      : notes.trim();

    if (!isAuthenticated) {
      try {
        sessionStorage.setItem(
          PENDING_UPLOAD_KEY,
          JSON.stringify({
            name: name.trim(),
            deliveryMode,
            address: resolvedAddress,
            notes: combinedExtraItems,
            estimateTotal,
            estimateCount,
            fileName,
            previewUrl,
            pendingUploadSubmit: true,
          })
        );
      } catch {
        // ignore storage quota errors
      }
      openLoginModal({
        message: 'Please login with your mobile number to submit your grocery list',
        redirectTo: '/upload-list?resumeUpload=true',
      });
      return;
    }

    const cleanedPhone = (phone || user?.phone || '').replace(/\D/g, '');
    try {
      setSubmitting(true);
      setErrorMsg('');
      const created = await addUploadedList(
        {
          customerName: name.trim(),
          mobile: cleanedPhone,
          deliveryMode,
          address: resolvedAddress,
          extraItems: combinedExtraItems,
        },
        imageFile
      );
      window.dispatchEvent(new Event('mullai-activity-updated'));
      await fetchHistory();
      openInlinePayment(
        created,
        estimateTotal > 0 ? { total: estimateTotal, count: estimateCount } : null
      );
    } catch (err) {
      setErrorMsg(err.message || 'Failed to upload list. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInlinePayNow = async (e) => {
    e.preventDefault();
    if (!activePaymentList?.id) return;
    const numericAmount = Number(paymentAmount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setPayError('Please enter a valid payment amount greater than ₹0.');
      return;
    }

    try {
      setPaying(true);
      setPayError('');
      const res = await apiRequest(`/uploaded-lists/${activePaymentList.id}/initiate-payment`, {
        method: 'POST',
        body: { amount: numericAmount },
      });
      if (!res?.paymentRefCode) {
        throw new Error('Could not start UPI payment session.');
      }
      setActivePaymentRefCode(res.paymentRefCode);
      await fetchHistory();
    } catch (err) {
      setPayError(err.message || 'Failed to generate UPI QR. Please try again.');
    } finally {
      setPaying(false);
    }
  };

  const renderRateCard = ({ isDrawer = false } = {}) => (
    <div className={isDrawer ? 'd-flex flex-column h-100 overflow-hidden' : 'mullai-card rate-card-sticky'}>
      {/* Rate Card Header + Search + Category Pills */}
      <div className="p-3 border-bottom bg-white d-flex flex-column gap-2 flex-shrink-0">
        {!isDrawer && (
          <div className="d-flex align-items-center justify-content-between gap-2">
            <div>
              <span className="badge rounded-pill bg-gold text-maroon fw-bold mb-1" style={{ fontSize: '0.68rem' }}>
                Live Store Rates
              </span>
              <h2 className="h6 fw-bold text-maroon mb-0 d-flex align-items-center gap-1">
                <Tag size={15} /> Store Wholesale Rate Card
              </h2>
            </div>
            <span className="small text-muted fw-semibold">
              {filteredRateProducts.length} items
            </span>
          </div>
        )}

        <div className="position-relative">
          <Search
            size={15}
            className="text-muted position-absolute top-50 translate-middle-y"
            style={{ left: '12px' }}
          />
          <input
            type="text"
            value={rateSearch}
            onChange={(e) => setRateSearch(e.target.value)}
            placeholder="Search product or Tamil name..."
            className="form-control form-control-sm rounded-3 ps-5"
          />
        </div>

        <div className="rate-card-categories">
          {rateCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setRateCategory(cat)}
              className={`rate-cat-pill ${rateCategory === cat ? 'is-active' : ''}`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Product List */}
      <div className="rate-card-list p-3 bg-light">
        {productsLoading ? (
          <div className="text-center small text-muted py-4">Loading store wholesale rates...</div>
        ) : filteredRateProducts.length === 0 ? (
          <div className="text-center small text-muted py-4">
            No matching products found. Try another search or category.
          </div>
        ) : (
          filteredRateProducts.map((product) => {
            const productId = product._id || product.id;
            const variants = Array.isArray(product.variants) ? product.variants : [];
            const activeIdx = Math.min(
              selectedVariants[productId] || 0,
              Math.max(0, variants.length - 1)
            );
            const activeVariant = variants[activeIdx] || {
              weightLabel: '1 Pack',
              mrp: 0,
              wholesalePrice: 0,
            };
            const key = `${productId}__${activeVariant.weightLabel || 'Pack'}`;
            const qtyInEstimate = chittyEstimate[key]?.qty || 0;
            const thumbSrc = resolveImageUrl(product.image || product.images?.[0] || '');

            return (
              <div key={productId} className="rate-product-row">
                {thumbSrc ? (
                  <img
                    src={thumbSrc}
                    alt={product.englishName}
                    className="rate-product-thumb"
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div className="rate-product-thumb d-flex align-items-center justify-content-center text-muted">
                    <Package size={18} />
                  </div>
                )}

                <div className="flex-grow-1 min-w-0 d-flex flex-column gap-1">
                  <div className="small fw-bold text-dark lh-sm">{product.englishName}</div>
                  {product.tamilName && (
                    <div className="font-tamil text-muted lh-sm" style={{ fontSize: '0.73rem' }}>
                      {product.tamilName}
                    </div>
                  )}

                  {variants.length > 0 && (
                    <div className="d-flex flex-wrap gap-1 pt-1">
                      {variants.map((v, vIdx) => (
                        <button
                          key={`${productId}-${v.weightLabel}-${vIdx}`}
                          type="button"
                          onClick={() =>
                            setSelectedVariants((prev) => ({ ...prev, [productId]: vIdx }))
                          }
                          className={`rate-variant-pill ${activeIdx === vIdx ? 'is-active' : ''}`}
                        >
                          {v.weightLabel}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="d-flex align-items-center justify-content-between gap-2 pt-1">
                    <div className="d-flex align-items-baseline gap-2">
                      <span className="fw-bold text-maroon" style={{ fontSize: '0.92rem' }}>
                        ₹{Number(activeVariant.wholesalePrice || 0).toLocaleString('en-IN')}
                      </span>
                      {Number(activeVariant.mrp) > Number(activeVariant.wholesalePrice) && (
                        <span
                          className="text-muted text-decoration-line-through"
                          style={{ fontSize: '0.72rem' }}
                        >
                          ₹{Number(activeVariant.mrp).toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>

                    {qtyInEstimate > 0 ? (
                      <div className="rate-qty-control">
                        <button
                          type="button"
                          onClick={() => updateEstimateQty(product, activeVariant, -1)}
                          className="rate-qty-btn"
                          aria-label={`Decrease ${product.englishName}`}
                        >
                          <Minus size={13} />
                        </button>
                        <span className="small fw-bold text-maroon px-1">{qtyInEstimate}</span>
                        <button
                          type="button"
                          onClick={() => updateEstimateQty(product, activeVariant, 1)}
                          className="rate-qty-btn"
                          aria-label={`Increase ${product.englishName}`}
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => updateEstimateQty(product, activeVariant, 1)}
                        className="btn btn-outline-maroon btn-sm rounded-3 py-1 px-2 d-inline-flex align-items-center gap-1"
                        style={{ fontSize: '0.7rem' }}
                        title="Add to Chitty Estimate"
                      >
                        <Plus size={12} /> Add
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Sticky Estimate Footer (Desktop Rate Card) */}
      {!isDrawer && estimateCount > 0 && (
        <div className="rate-card-footer-bar d-flex align-items-center justify-content-between gap-2 flex-shrink-0">
          <div className="small">
            <span className="text-gold fw-bold">
              Chitty Estimate: ₹{estimateTotal.toLocaleString('en-IN')}
            </span>{' '}
            <span className="text-white-50">
              ({estimateCount} {estimateCount === 1 ? 'item' : 'items'})
            </span>
          </div>
          <button
            type="button"
            onClick={() => setChittyEstimate({})}
            className="btn btn-link btn-sm text-gold fw-bold p-0 text-decoration-none"
          >
            Clear
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="container-xl py-4 upload-list-container d-flex flex-column gap-4">
      <div>
        <span className="badge rounded-pill bg-gold text-uppercase mb-2">Fast Grocery Billing</span>
        <h1 className="h3 fw-bold text-maroon mb-1">Upload Handwritten Grocery List</h1>
        <p className="small font-tamil text-muted mb-0">
          உங்கள் கையெழுத்து மளிகை பட்டியலை பதிவேற்றுங்கள் — மொத்த விலையில் பில் அனுப்புவோம்
        </p>
      </div>

      <div className="row g-4 align-items-start">
        {/* Desktop Left Column: Sticky Live Store Wholesale Rate Card */}
        <div className="col-12 col-lg-5 d-none d-lg-block">
          {renderRateCard({ isDrawer: false })}
        </div>

        {/* Right Column (Full width on mobile/tablet, 7 cols on desktop): Upload, Payment, Slip & History */}
        <div className="col-12 col-lg-7 d-flex flex-column gap-4">

      {submitted ? (() => {
        const chittyCode = `#${String(submittedSlip?.id || 'NEW001').slice(-6).toUpperCase()}`;
        const slipImage = resolveImageUrl(submittedSlip?.listImage || '') || previewUrl;
        const estAmount = Number(submittedSlip?.estimatedBillAmount) || 0;
        const slipStatus = submittedSlip?.status || 'New';
        const slipDeliveryMode = submittedSlip?.deliveryMode || deliveryMode || 'Home Delivery';
        const slipPayStatus = submittedSlip?.paymentStatus || 'Pending';
        const isPaid = slipPayStatus === 'Paid';
        const isVerificationPending = slipPayStatus === 'Verification Pending';
        const isRejected = slipPayStatus === 'Rejected';
        const paidAmount = Number(submittedSlip?.paidAmount) || 0;
        const slipUtr = submittedSlip?.utrNumber || submittedSlip?.transactionRef || '';
        const isBillReady =
          estAmount > 0 || ['Bill Sent', 'Packed', 'Delivered'].includes(slipStatus);

        return (
          <div className="mullai-card counter-slip-card p-4 p-md-5 d-flex flex-column gap-4">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="counter-slip-id-pill">
                <span>Chitty ID: {chittyCode}</span>
                <button
                  type="button"
                  onClick={() => handleCopyChittyId(chittyCode)}
                  className="counter-slip-copy-btn"
                >
                  {copiedId ? <Check size={12} /> : <Copy size={12} />}
                  {copiedId ? 'Copied!' : 'Copy'}
                </button>
              </div>
              <span className="counter-slip-seal">
                <ShieldCheck size={14} />
                Verified Chitty • Kollupettai Counter
              </span>
            </div>

            <div className="d-flex flex-column flex-sm-row align-items-start gap-3 p-3 rounded-4 bg-light border">
              {slipImage ? (
                <button
                  type="button"
                  onClick={() => setZoomedImageUrl(slipImage)}
                  className="counter-slip-thumb-btn shadow-sm"
                  title="Click to zoom chitty photo"
                >
                  <img src={slipImage} alt="Uploaded grocery chitty" />
                </button>
              ) : (
                <div className="counter-slip-thumb-btn d-flex align-items-center justify-content-center text-muted">
                  <FileText size={28} />
                </div>
              )}

              <div className="flex-grow-1 min-w-0">
                <h2 className="h5 fw-bold text-dark mb-1">
                  Digital Grocery Counter Slip
                </h2>
                <p className="small text-muted mb-2 d-flex flex-wrap align-items-center gap-2">
                  <span>Updates sent to</span>
                  <span className="badge rounded-pill bg-maroon-light text-maroon fw-bold">
                    +91 {phone}
                  </span>
                  <span className="badge rounded-pill bg-gold text-maroon fw-bold">
                    {slipDeliveryMode}
                  </span>
                  {isPaid ? (
                    <span className="badge rounded-pill bg-leaf-green-light text-leaf-green fw-bold">
                      ✓ Paid Online (₹{paidAmount.toLocaleString('en-IN')} •{' '}
                      {submittedSlip?.paymentMethod || 'UPI'})
                    </span>
                  ) : (
                    <span className="badge rounded-pill bg-light text-dark border fw-semibold">
                      Online Payment Only
                    </span>
                  )}
                </p>
                {notes.trim() ? (
                  <div className="small text-dark bg-white border rounded-3 p-2">
                    <strong className="text-maroon">Extra Items:</strong> {notes.trim()}
                  </div>
                ) : (
                  <div className="small text-muted">
                    Handwritten chitty image received by our Kollupettai billing counter.
                  </div>
                )}
              </div>
            </div>

            {(isBillReady || !isPaid) && (
              <div className="counter-bill-box d-flex flex-wrap align-items-center justify-content-between gap-3">
                <div>
                  <div className="small text-muted fw-semibold">
                    {isPaid
                      ? 'Payment Verified & Completed'
                      : isVerificationPending
                      ? 'Payment Submitted • Verification Pending'
                      : isRejected
                      ? 'Payment Rejected — Please Re-enter Valid UTR'
                      : 'Estimated Wholesale Bill'}
                  </div>
                  <div className="h4 fw-bold text-maroon mb-0">
                    {isPaid
                      ? `✓ Paid ₹${paidAmount.toLocaleString('en-IN')} (${submittedSlip?.paymentMethod || 'UPI'})`
                      : isVerificationPending
                      ? `₹${paidAmount.toLocaleString('en-IN')} • UTR: ${slipUtr}`
                      : estAmount > 0
                      ? `₹${estAmount.toLocaleString('en-IN')}`
                      : slipStatus}
                  </div>
                  {isVerificationPending && (
                    <div className="small text-muted mt-1">
                      Our billing team is verifying your UPI UTR (<strong>{slipUtr}</strong>). Once
                      verified, your 4-digit Handover Security OTP will be sent to your WhatsApp.
                    </div>
                  )}
                </div>
                {isPaid ? (
                  <span className="badge rounded-pill bg-leaf-green text-white px-3 py-2 fw-bold">
                    ✓ Paid Online
                  </span>
                ) : isVerificationPending ? (
                  <span className="badge rounded-pill bg-warning text-dark px-3 py-2 fw-bold">
                    Verification Pending
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => openInlinePayment(submittedSlip)}
                    className="btn btn-maroon rounded-3 px-4 py-2 fw-bold"
                  >
                    {isRejected ? 'Re-submit 12-Digit UTR' : 'Pay Now (UPI QR)'}
                  </button>
                )}
              </div>
            )}

            {/* Security OTP Handover Guidance (OTP sent exclusively to WhatsApp) */}
            {submittedSlip?.otpVerified ? (
              <div className="p-3 rounded-4 bg-leaf-green-light border border-success-subtle d-flex align-items-center justify-content-center gap-2 text-leaf-green fw-bold">
                <ShieldCheck size={18} />
                <span>✓ Handover Verified &amp; Delivered</span>
              </div>
            ) : submittedSlip?.otpSentAt ? (
              <div
                className="rounded-4 p-3 d-flex align-items-start gap-2"
                style={{
                  background: 'linear-gradient(135deg, #fdf2f2 0%, #fef9e7 100%)',
                  border: '1.5px solid #facc15',
                }}
              >
                <ShieldCheck size={18} className="text-maroon flex-shrink-0 mt-1" />
                <div className="small text-dark">
                  <span className="fw-bold text-maroon d-block">
                    ✓ Security OTP Sent to your WhatsApp (+91 {phone})
                  </span>
                  <span className="text-muted">
                    Share your <strong>Name + 4-digit WhatsApp OTP</strong> at handover.
                  </span>
                </div>
              </div>
            ) : (
              <div className="rounded-4 p-3 bg-light border d-flex align-items-start gap-2">
                <ShieldCheck size={18} className="text-maroon flex-shrink-0 mt-1" />
                <p className="small text-muted mb-0">
                  Our billing team is reviewing your list. Your 4-digit Handover Security OTP will
                  be sent directly to your WhatsApp (<strong>+91 {phone}</strong>).
                </p>
              </div>
            )}

            <div className="d-flex flex-wrap justify-content-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setSubmittedSlip(null);
                  setPreviewUrl(null);
                  setImageFile(null);
                  setFileName('');
                  setNotes('');
                }}
                className="btn btn-maroon rounded-3 px-4 py-2 fw-bold"
              >
                Upload Another List
              </button>
            </div>
          </div>
        );
      })() : activePaymentList ? (() => {
        const payCode = `#${String(activePaymentList.id || '').slice(-6).toUpperCase()}`;
        const payThumb = resolveImageUrl(activePaymentList.listImage || '') || previewUrl;
        const lockedBill = Number(activePaymentList.estimatedBillAmount) || 0;
        const payMode = activePaymentList.deliveryMode || deliveryMode || 'Home Delivery';

        return (
          <form
            ref={paymentSectionRef}
            onSubmit={handleInlinePayNow}
            className="mullai-card counter-slip-card p-4 p-md-5 d-flex flex-column gap-4"
          >
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 border-bottom pb-3">
              <div>
                <span className="badge rounded-pill bg-gold text-maroon fw-bold mb-1">
                  Chitty {payCode}
                </span>
                <h2 className="h5 fw-bold text-maroon mb-0">Complete Online Chitty Payment</h2>
              </div>
              <span className="badge rounded-pill bg-maroon-light text-maroon fw-bold px-3 py-2">
                Online Payment Only — No Cash on Delivery
              </span>
            </div>

            {payError && (
              <div className="alert alert-danger py-2 small fw-semibold mb-0">{payError}</div>
            )}

            <div className="d-flex align-items-center gap-3 p-3 rounded-4 bg-light border">
              {payThumb ? (
                <button
                  type="button"
                  onClick={() => setZoomedImageUrl(payThumb)}
                  className="counter-slip-thumb-btn shadow-sm"
                  title="Click to zoom chitty"
                >
                  <img src={payThumb} alt="Uploaded grocery list" />
                </button>
              ) : (
                <div className="counter-slip-thumb-btn d-flex align-items-center justify-content-center text-muted">
                  <FileText size={24} />
                </div>
              )}
              <div className="small d-flex flex-column gap-1">
                <div className="fw-bold text-dark">{activePaymentList.customerName || name}</div>
                <div className="text-muted">+91 {activePaymentList.mobile || phone}</div>
                <div>
                  <span className="badge rounded-pill bg-gold text-maroon fw-bold">{payMode}</span>
                </div>
              </div>
            </div>

            {lockedBill > 0 ? (
              <div className="p-3 rounded-3 bg-gold-light border border-warning d-flex align-items-center justify-content-between">
                <div>
                  <div className="small text-muted fw-semibold">Confirmed Wholesale Bill</div>
                  <div className="h4 fw-bold text-maroon mb-0">
                    ₹{lockedBill.toLocaleString('en-IN')}
                  </div>
                </div>
                <span className="badge bg-maroon text-gold px-3 py-2 rounded-pill">
                  Store Verified
                </span>
              </div>
            ) : (
              <div className="d-flex flex-column gap-2">
                <label className="form-label small fw-bold text-dark mb-0">
                  Payable / Advance Amount (₹) *
                </label>
                {paymentEstimateInfo?.total > 0 && (
                  <div className="small fw-semibold text-maroon bg-gold-light border border-warning rounded-3 px-3 py-2">
                    Calculated from {paymentEstimateInfo.count} selected rate-card{' '}
                    {paymentEstimateInfo.count === 1 ? 'item' : 'items'} — editable if your list has
                    extra items
                  </div>
                )}
                <input
                  type="number"
                  min="1"
                  required
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="form-control form-control-lg fw-bold rounded-3"
                />
                {!paymentEstimateInfo?.total && (
                  <div className="d-flex flex-wrap gap-2 pt-1">
                    {QUICK_AMOUNTS.map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setPaymentAmount(String(val))}
                        className={`btn btn-sm rounded-pill px-3 fw-bold ${
                          Number(paymentAmount) === val ? 'btn-maroon' : 'btn-outline-maroon'
                        }`}
                      >
                        ₹{val.toLocaleString('en-IN')}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activePaymentRefCode ? (
              <div className="d-flex flex-column gap-3">
                <AutoUpiPayBox
                  paymentRefCode={activePaymentRefCode}
                  amount={Number(paymentAmount || 0)}
                  customerName={activePaymentList.customerName || name}
                  referenceDisplayId={`Chitty ${payCode}`}
                  onPaid={() => {
                    fetchHistory();
                  }}
                />
                <div className="d-flex justify-content-between align-items-center pt-1">
                  <button
                    type="button"
                    onClick={() => setActivePaymentRefCode('')}
                    className="btn btn-outline-secondary btn-sm rounded-3 px-3 py-2"
                  >
                    Change Amount
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedSlip(activePaymentList);
                      setActivePaymentList(null);
                      setActivePaymentRefCode('');
                      setSubmitted(true);
                    }}
                    className="btn btn-outline-maroon btn-sm rounded-3 px-3 py-2 fw-bold"
                  >
                    View Counter Slip
                  </button>
                </div>
              </div>
            ) : (
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top">
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedSlip(activePaymentList);
                    setActivePaymentList(null);
                    setSubmitted(true);
                  }}
                  className="btn btn-outline-secondary btn-sm rounded-3 px-3 py-2"
                >
                  View Counter Slip
                </button>
                <button
                  type="submit"
                  disabled={paying}
                  className="btn btn-maroon rounded-3 px-4 py-2 fw-bold d-inline-flex align-items-center gap-2"
                >
                  <ShieldCheck size={17} className="text-gold" />
                  {paying
                    ? 'Generating UPI QR...'
                    : `Generate Shop UPI QR & Pay (₹${Number(paymentAmount || 0).toLocaleString(
                        'en-IN'
                      )})`}
                </button>
              </div>
            )}
          </form>
        );
      })() : (
        <form onSubmit={handleSubmit} className="mullai-card p-4 p-md-5 d-flex flex-column gap-4">
          {errorMsg && (
            <div className="alert alert-danger py-2 small fw-semibold mb-0">{errorMsg}</div>
          )}

          {/* Mobile-only Action Banner to Open Live Wholesale Rate Sheet Drawer */}
          <div className="d-lg-none">
            <button
              type="button"
              onClick={() => setIsMobileRateDrawerOpen(true)}
              className="rate-mobile-banner d-flex align-items-center justify-content-between gap-2"
            >
              <div className="d-flex align-items-center gap-2 min-w-0">
                <Calculator size={18} className="text-gold flex-shrink-0" />
                <div className="min-w-0">
                  <div className="small fw-bold text-white lh-sm">
                    Check Store Prices &amp; Calculate Total
                  </div>
                  <div className="text-white-50" style={{ fontSize: '0.72rem' }}>
                    Tap items from our wholesale rate card to auto-calculate
                  </div>
                </div>
              </div>
              {estimateCount > 0 ? (
                <span className="badge rounded-pill bg-gold text-maroon fw-bold px-2 py-1 flex-shrink-0">
                  ₹{estimateTotal.toLocaleString('en-IN')} • {estimateCount}{' '}
                  {estimateCount === 1 ? 'item' : 'items'}
                </span>
              ) : (
                <span className="badge rounded-pill bg-gold text-maroon fw-bold px-2 py-1 flex-shrink-0">
                  View Rates
                </span>
              )}
            </button>
          </div>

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

          {/* Delivery vs Store Pickup Selector */}
          <div className="d-flex flex-column gap-3">
            <label className="form-label small fw-bold text-dark mb-0">
              2. Choose Collection Method
            </label>
            <div className="row g-3">
              <div className="col-12 col-sm-6">
                <button
                  type="button"
                  onClick={() => setDeliveryMode('Home Delivery')}
                  className={`w-100 upload-delivery-card ${
                    deliveryMode === 'Home Delivery' ? 'is-selected' : ''
                  }`}
                >
                  <div className="d-flex align-items-center gap-2 fw-bold text-maroon mb-1">
                    <Truck size={17} />
                    <span>Home Delivery</span>
                  </div>
                  <div className="small text-muted">
                    Delivered to your doorstep in Thanjavur
                  </div>
                </button>
              </div>
              <div className="col-12 col-sm-6">
                <button
                  type="button"
                  onClick={() => setDeliveryMode('Store Pickup')}
                  className={`w-100 upload-delivery-card ${
                    deliveryMode === 'Store Pickup' ? 'is-selected' : ''
                  }`}
                >
                  <div className="d-flex align-items-center gap-2 fw-bold text-maroon mb-1">
                    <Store size={17} />
                    <span>Store Pickup</span>
                  </div>
                  <div className="small text-muted">
                    Collect ready-packed from Kollupettai Street, Keelavasal
                  </div>
                </button>
              </div>
            </div>

            <div className="upload-online-notice d-flex align-items-center gap-2">
              <CreditCard size={16} className="flex-shrink-0" />
              <span>Online Payment Only (UPI / GPay / PhonePe / Card) — No Cash on Delivery</span>
            </div>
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
                Mobile Number {isAuthenticated ? '*' : '(Auto-filled on Login)'}
              </label>
              <input
                type="tel"
                required={isAuthenticated}
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                placeholder="10-digit mobile number"
                className="form-control rounded-3"
              />
            </div>
          </div>

          {deliveryMode === 'Home Delivery' ? (
            <div>
              <label className="form-label small fw-bold text-dark mb-1">
                Thanjavur Delivery Address *
              </label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Door No, Street, Area & Pincode in Thanjavur"
                className="form-control rounded-3"
              />
            </div>
          ) : (
            <div className="p-3 rounded-3 bg-light border d-flex align-items-start gap-2">
              <MapPin size={17} className="text-maroon flex-shrink-0 mt-1" />
              <div className="small">
                <div className="fw-bold text-dark">Store Pickup Address</div>
                <div className="text-muted">
                  Mullai &amp; Co, Kollupettai Street, Keelavasal, Thanjavur - 613001
                </div>
              </div>
            </div>
          )}

          <div className="pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="btn btn-maroon w-100 rounded-3 py-2 fw-bold"
            >
              {submitting ? 'Submitting...' : 'Submit List and Make Payment'}
            </button>
          </div>
        </form>
      )}

      {/* Your Previous Grocery Lists */}
      <section className="mullai-card p-4 p-md-5 d-flex flex-column gap-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2">
            <ClipboardList size={20} className="text-maroon" />
            <div>
              <h2 className="h5 fw-bold text-maroon mb-0">Your Previous Grocery Lists</h2>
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

                  const imgUrl = resolveImageUrl(item.listImage || item.imageUrl || item.image || '');

                  return (
                    <div
                      key={item._id}
                      className="p-3 rounded-3 bg-light border d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3"
                    >
                      <div className="d-flex align-items-center gap-3 min-w-0">
                        {imgUrl ? (
                          <button
                            type="button"
                            onClick={() => setZoomedImageUrl(imgUrl)}
                            className="history-thumb-btn"
                            title="Click to view full chitty photo"
                          >
                            <img src={imgUrl} alt="Submitted grocery list" loading="lazy" decoding="async" />
                          </button>
                        ) : (
                          <div className="history-thumb-btn is-empty text-muted">
                            <FileText size={20} />
                          </div>
                        )}

                        <div className="d-flex flex-column gap-1 min-w-0">
                          <div className="d-flex flex-wrap align-items-center gap-2">
                            <span className="small fw-bold text-maroon">
                              #{String(item._id).slice(-6).toUpperCase()}
                            </span>
                            <span className="badge rounded-pill bg-gold text-maroon" style={{ fontSize: '0.68rem' }}>
                              {item.deliveryMode || 'Home Delivery'}
                            </span>
                            <span className="text-muted history-date-text">• {formattedDate}</span>
                          </div>
                          <p className="small text-dark mb-0 text-break">
                            {item.extraItems ? item.extraItems : 'Handwritten list submitted'}
                          </p>
                        </div>
                      </div>

                      <div className="d-flex flex-wrap align-items-center gap-2 flex-shrink-0">
                        {item.paymentStatus === 'Paid' ? (
                          <span className="badge rounded-pill bg-leaf-green-light text-leaf-green fw-bold px-2 py-1">
                            ✓ Payment Verified • Paid (₹{Number(item.paidAmount || 0).toLocaleString('en-IN')})
                          </span>
                        ) : item.paymentStatus === 'Verification Pending' ? (
                          <span className="badge rounded-pill bg-warning-subtle text-warning-emphasis border border-warning fw-bold px-2 py-1">
                            UTR Verification Pending ({item.utrNumber || item.transactionRef})
                          </span>
                        ) : item.paymentStatus === 'Rejected' ? (
                          <button
                            type="button"
                            onClick={() => openInlinePayment(item)}
                            className="btn btn-outline-danger btn-sm rounded-pill px-3 py-1 fw-bold"
                            style={{ fontSize: '0.72rem' }}
                          >
                            Payment Rejected — Re-enter UTR
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openInlinePayment(item)}
                            className="btn btn-maroon btn-sm rounded-pill px-3 py-1 fw-bold"
                            style={{ fontSize: '0.72rem' }}
                          >
                            Pay Now
                          </button>
                        )}
                        {item.otpVerified ? (
                          <span className="badge rounded-pill bg-leaf-green-light text-leaf-green fw-bold px-2 py-1">
                            ✓ Handover Verified &amp; Delivered
                          </span>
                        ) : item.otpSentAt ? (
                          <span className="badge rounded-pill bg-gold text-maroon px-2 py-1 fw-bold">
                            ✓ OTP Sent to WhatsApp
                          </span>
                        ) : null}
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

      {/* Image Preview / Zoom Modal */}
      {zoomedImageUrl && (
        <div
          className="chitty-zoom-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomedImageUrl('')}
        >
          <div className="chitty-zoom-dialog shadow-lg" onClick={(e) => e.stopPropagation()}>
            <div className="bg-maroon text-white px-3 py-2 d-flex align-items-center justify-content-between">
              <span className="small fw-bold d-inline-flex align-items-center gap-1">
                <ZoomIn size={15} className="text-gold" /> Grocery List Photo
              </span>
              <button
                type="button"
                onClick={() => setZoomedImageUrl('')}
                className="btn btn-sm btn-outline-light rounded-2"
                aria-label="Close image preview"
              >
                <X size={15} />
              </button>
            </div>
            <img src={zoomedImageUrl} alt="Zoomed grocery list" className="chitty-zoom-img p-2" />
          </div>
        </div>
      )}
        </div>
      </div>

      {/* Mobile Full-Height Bottom Sheet / Slide-Up Rate Drawer (< lg) */}
      {isMobileRateDrawerOpen && (
        <div
          className="rate-drawer-backdrop d-lg-none"
          role="dialog"
          aria-modal="true"
          aria-label="Store Wholesale Rate Card"
          onClick={() => setIsMobileRateDrawerOpen(false)}
        >
          <div className="rate-drawer-sheet shadow-lg" onClick={(e) => e.stopPropagation()}>
            {/* Sticky Drawer Header */}
            <div className="bg-maroon text-white px-3 py-3 d-flex align-items-center justify-content-between flex-shrink-0 border-bottom border-warning">
              <div className="d-flex align-items-center gap-2">
                <Tag size={17} className="text-gold" />
                <div>
                  <div className="small fw-bold lh-sm">Store Wholesale Rate Card</div>
                  <div className="text-white-50" style={{ fontSize: '0.7rem' }}>
                    Tap + to add items &amp; calculate your chitty total
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileRateDrawerOpen(false)}
                className="btn btn-sm btn-outline-light rounded-circle d-flex align-items-center justify-content-center"
                style={{ width: '32px', height: '32px' }}
                aria-label="Close rate card drawer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Scrollable Search, Categories & Product List */}
            <div className="flex-grow-1 overflow-hidden d-flex flex-column">
              {renderRateCard({ isDrawer: true })}
            </div>

            {/* Sticky Drawer Footer */}
            <div className="rate-card-footer-bar d-flex align-items-center justify-content-between gap-2 flex-shrink-0">
              <div className="small">
                <div className="text-gold fw-bold">
                  Estimated Total: ₹{estimateTotal.toLocaleString('en-IN')}
                </div>
                <div className="text-white-50" style={{ fontSize: '0.7rem' }}>
                  {estimateCount} {estimateCount === 1 ? 'item' : 'items'} selected
                  {estimateCount > 0 && (
                    <>
                      {' '}
                      •{' '}
                      <button
                        type="button"
                        onClick={() => setChittyEstimate({})}
                        className="btn btn-link btn-sm text-gold p-0 fw-bold text-decoration-underline"
                        style={{ fontSize: '0.7rem' }}
                      >
                        Clear
                      </button>
                    </>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileRateDrawerOpen(false)}
                className="btn btn-gold btn-sm rounded-3 fw-bold px-3 py-2 text-maroon"
              >
                Done &amp; Return to Upload
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
