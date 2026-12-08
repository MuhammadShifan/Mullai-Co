import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  Edit2,
  GripVertical,
  Image as ImageIcon,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { resolveImageUrl } from '../utils/api';
import { compressImageFile } from '../utils/imageCompression';
import './AdminProductsPage.css';

const EMPTY_SLOT = { url: '', file: null, preview: '' };

const EMPTY_FORM = {
  nameEn: '',
  nameTa: '',
  brand: '',
  category: '',
  inStock: true,
  description: '',
  origin: 'Tamil Nadu',
  deliveryInfo: 'Free Delivery above ₹500',
  qualityNote: '100% Genuine Quality • Packed fresh at Kollupettai Street, Thanjavur',
  searchKeywords: '',
  variants: [{ weight: '1kg', mrp: '', wholesalePrice: '' }],
};

export default function AdminProductsPage() {
  const {
    products,
    productsLoading,
    productsError,
    categories,
    addProduct,
    updateProduct,
    deleteProduct,
    toggleProductStock,
  } = useStore();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageSlots, setImageSlots] = useState([{ ...EMPTY_SLOT }, { ...EMPTY_SLOT }]);
  const [draggedSlotIdx, setDraggedSlotIdx] = useState(null);
  const [dragOverSlotIdx, setDragOverSlotIdx] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: '', type: 'success' }), 3500);
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== 'all' && p.category !== catFilter) return false;
      if (q) {
        const hay = `${p.nameEn} ${p.nameTa} ${p.brand} ${p.searchKeywords || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, search, catFilter]);

  const openAddModal = () => {
    setEditingId(null);
    setImageSlots([{ ...EMPTY_SLOT }, { ...EMPTY_SLOT }]);
    setDraggedSlotIdx(null);
    setDragOverSlotIdx(null);
    setForm({
      ...EMPTY_FORM,
      category: categories[0]?.slug || categories[0]?.id || '',
      variants: [{ weight: '1kg', mrp: '', wholesalePrice: '' }],
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (prod) => {
    setEditingId(prod.id);
    const rawArr = prod.rawImages && prod.rawImages.length > 0 ? prod.rawImages : prod.rawImage ? [prod.rawImage] : [];
    const resolvedArr = prod.images && prod.images.length > 0 ? prod.images : prod.image ? [prod.image] : [];
    setImageSlots([
      { url: rawArr[0] || '', file: null, preview: resolvedArr[0] || '' },
      { url: rawArr[1] || '', file: null, preview: resolvedArr[1] || '' },
    ]);
    setDraggedSlotIdx(null);
    setDragOverSlotIdx(null);
    setForm({
      nameEn: prod.nameEn || '',
      nameTa: prod.nameTa || '',
      brand: prod.brand || '',
      category: prod.category || categories[0]?.slug || categories[0]?.id || '',
      inStock: Boolean(prod.inStock),
      description: prod.description || '',
      origin: prod.origin || '',
      deliveryInfo: prod.deliveryInfo || 'Free Delivery above ₹500',
      qualityNote:
        prod.qualityNote ||
        '100% Genuine Quality • Packed fresh at Kollupettai Street, Thanjavur',
      searchKeywords: prod.searchKeywords || '',
      variants:
        prod.variants && prod.variants.length > 0
          ? prod.variants.map((v) => ({ ...v }))
          : [{ weight: '1kg', mrp: '', wholesalePrice: '' }],
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSlotFileUpload = async (slotIdx, e) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;
    const file = await compressImageFile(rawFile);
    const reader = new FileReader();
    reader.onload = () => {
      setImageSlots((prev) => {
        const next = [...prev];
        next[slotIdx] = { url: '', file, preview: reader.result };
        return next;
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSlotUrlChange = (slotIdx, urlVal) => {
    setImageSlots((prev) => {
      const next = [...prev];
      next[slotIdx] = {
        url: urlVal,
        file: null,
        preview: resolveImageUrl(urlVal.trim()),
      };
      return next;
    });
  };

  const handleClearSlot = (slotIdx) => {
    setImageSlots((prev) => {
      const next = [...prev];
      next[slotIdx] = { ...EMPTY_SLOT };
      return next;
    });
  };

  const swapImageSlots = () => {
    setImageSlots((prev) => [prev[1], prev[0]]);
  };

  const handleSlotDragStart = (idx) => {
    setDraggedSlotIdx(idx);
  };

  const handleSlotDragOver = (e, idx) => {
    e.preventDefault();
    if (dragOverSlotIdx !== idx) {
      setDragOverSlotIdx(idx);
    }
  };

  const handleSlotDragLeave = () => {
    setDragOverSlotIdx(null);
  };

  const handleSlotDrop = (e, targetIdx) => {
    e.preventDefault();
    if (draggedSlotIdx !== null && draggedSlotIdx !== targetIdx) {
      swapImageSlots();
    }
    setDraggedSlotIdx(null);
    setDragOverSlotIdx(null);
  };

  const handleSlotDragEnd = () => {
    setDraggedSlotIdx(null);
    setDragOverSlotIdx(null);
  };

  const handleVariantChange = (idx, field, value) => {
    setForm((prev) => {
      const next = [...prev.variants];
      next[idx] = { ...next[idx], [field]: value };
      return { ...prev, variants: next };
    });
  };

  const addVariantRow = () => {
    setForm((prev) => ({
      ...prev,
      variants: [...prev.variants, { weight: '', mrp: '', wholesalePrice: '' }],
    }));
  };

  const removeVariantRow = (idx) => {
    if (form.variants.length <= 1) return;
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== idx),
    }));
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!form.nameEn.trim() || !form.nameTa.trim() || !form.brand.trim() || !form.category) {
      setFormError('English Name, Tamil Name, Brand Name, and Category are required.');
      return;
    }

    const parsedVariants = form.variants.map((v) => ({
      weight: v.weight.trim(),
      mrp: Number(v.mrp),
      wholesalePrice: Number(v.wholesalePrice),
    }));

    const hasInvalidVariant = parsedVariants.some(
      (v) => !v.weight || !v.mrp || v.mrp <= 0 || !v.wholesalePrice || v.wholesalePrice <= 0
    );
    if (hasInvalidVariant) {
      setFormError('Each pack variant must have a valid Weight, MRP (> 0), and Wholesale Price (> 0).');
      return;
    }

    const isValidImageRef = (val) =>
      val.startsWith('/uploads/') || /^https?:\/\/.+/i.test(val);

    const slot1 = imageSlots[0] || {};
    const slot1Url = (slot1.url || '').trim();
    if (!slot1.file && !isValidImageRef(slot1Url)) {
      setFormError(
        'Primary Image (Slot 1) is required: upload a local image, or enter a valid /uploads/... path or http(s):// URL.'
      );
      return;
    }

    const slot2 = imageSlots[1] || {};
    const slot2Url = (slot2.url || '').trim();
    if (!slot2.file && slot2Url && !isValidImageRef(slot2Url)) {
      setFormError(
        'Secondary Image (Slot 2) must be a valid /uploads/... path or http(s):// URL.'
      );
      return;
    }

    const payload = {
      ...form,
      nameEn: form.nameEn.trim(),
      nameTa: form.nameTa.trim(),
      brand: form.brand.trim(),
      imageSlots,
      variants: parsedVariants,
    };

    try {
      setSaving(true);
      setFormError('');
      if (editingId) {
        await updateProduct(editingId, payload);
        showToast(`Updated "${payload.nameEn}" in MongoDB`);
      } else {
        await addProduct(payload);
        showToast(`Added "${payload.nameEn}" to MongoDB`);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err.message || 'Failed to save product');
      showToast(err.message || 'Failed to save product', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (prod) => {
    if (!window.confirm(`Delete "${prod.nameEn}" from Mullai & Co catalog?`)) return;
    try {
      await deleteProduct(prod.id);
      showToast(`Deleted "${prod.nameEn}"`);
    } catch (err) {
      showToast(err.message || 'Failed to delete product', 'error');
    }
  };

  const handleStockToggle = async (prod) => {
    try {
      const updated = await toggleProductStock(prod.id);
      showToast(`"${prod.nameEn}" marked ${updated.inStock ? 'In Stock' : 'Out of Stock'}`);
    } catch (err) {
      showToast(err.message || 'Failed to update stock status', 'error');
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      {toast.message && (
        <div
          className={`admin-toast shadow-lg d-flex align-items-center gap-2 px-4 py-2 rounded-3 ${
            toast.type === 'error' ? 'is-error' : ''
          }`}
        >
          {toast.type === 'error' ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}
          <span className="small fw-bold">{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div>
          <h2 className="h4 fw-bold text-maroon mb-1">Products Management</h2>
          <p className="small text-muted mb-0">
            Synced with MongoDB ({products.length} products)
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="btn btn-maroon rounded-3 px-4 py-2 d-inline-flex align-items-center gap-2"
        >
          <Plus size={17} />
          Add New Product
        </button>
      </div>

      {productsError && (
        <div className="alert alert-danger py-2 small fw-semibold mb-0">
          Failed to load products from backend: {productsError}
        </div>
      )}

      {/* Filters Bar */}
      <div className="mullai-card p-3">
        <div className="row g-2 align-items-center">
          <div className="col-12 col-md-7">
            <div className="position-relative">
              <Search size={16} className="admin-search-icon" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by English name, Tamil name, brand, or tags..."
                className="form-control form-control-sm admin-search-input rounded-3"
              />
            </div>
          </div>
          <div className="col-12 col-md-5">
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="form-select form-select-sm rounded-3 fw-semibold"
            >
              <option value="all">All Categories ({products.length})</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug || c.id}>
                  {c.nameEn}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Products Table */}
      <div className="mullai-card overflow-hidden">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 admin-products-table">
            <thead className="table-light">
              <tr>
                <th>Product</th>
                <th>Brand</th>
                <th>Category</th>
                <th>Starting Price</th>
                <th>Stock Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {productsLoading ? (
                <tr>
                  <td colSpan={6} className="text-center py-5 small text-muted">
                    Loading products from MongoDB...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-5">
                    <p className="small fw-bold text-dark mb-1">No products added yet</p>
                    <p className="small text-muted mb-3">
                      Start building your Mullai &amp; Co wholesale catalog.
                    </p>
                    <button
                      type="button"
                      onClick={openAddModal}
                      className="btn btn-maroon btn-sm rounded-3 px-4 py-2 d-inline-flex align-items-center gap-1"
                    >
                      <Plus size={15} /> Add Your First Product
                    </button>
                  </td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-4 text-muted small">
                    No products match your search.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((prod) => {
                  const firstVar = prod.variants[0] || { weight: '-', mrp: 0, wholesalePrice: 0 };
                  const catObj = categories.find(
                    (c) => c.slug === prod.category || c.id === prod.category
                  );
                  return (
                    <tr key={prod.id}>
                      <td>
                        <div className="d-flex align-items-center gap-3">
                          {prod.image ? (
                            <img
                              src={prod.image}
                              alt={prod.nameEn}
                              loading="lazy"
                              decoding="async"
                              className="admin-prod-thumb"
                            />
                          ) : (
                            <div className="admin-prod-thumb d-flex align-items-center justify-content-center bg-light text-muted">
                              <ImageIcon size={18} />
                            </div>
                          )}
                          <div>
                            <div className="small fw-bold text-dark">{prod.nameEn}</div>
                            <div className="font-tamil text-muted admin-prod-ta">
                              {prod.nameTa}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="small fw-semibold text-muted">{prod.brand}</td>
                      <td>
                        <span className="badge bg-light text-dark border">
                          {catObj?.nameEn || prod.category}
                        </span>
                      </td>
                      <td>
                        <div className="small fw-bold text-maroon">
                          ₹{firstVar.wholesalePrice}{' '}
                          <span className="text-muted fw-normal">({firstVar.weight})</span>
                        </div>
                        <div className="text-muted text-decoration-line-through admin-prod-mrp">
                          MRP ₹{firstVar.mrp}
                        </div>
                      </td>
                      <td>
                        <div className="form-check form-switch mb-0">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            role="switch"
                            checked={Boolean(prod.inStock)}
                            onChange={() => handleStockToggle(prod)}
                            aria-label={`Toggle stock for ${prod.nameEn}`}
                          />
                          <span
                            className={`small fw-bold ${
                              prod.inStock ? 'text-leaf-green' : 'text-danger'
                            }`}
                          >
                            {prod.inStock ? 'In Stock' : 'Out of Stock'}
                          </span>
                        </div>
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(prod)}
                            className="btn btn-light border btn-sm p-2"
                            title="Edit product"
                          >
                            <Edit2 size={14} className="text-maroon" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(prod)}
                            className="btn btn-light border btn-sm p-2"
                            title="Delete product"
                          >
                            <Trash2 size={14} className="text-danger" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="admin-modal-overlay p-3">
          <div className="admin-modal-backdrop" onClick={() => setModalOpen(false)} />
          <div className="admin-modal-dialog bg-white rounded-4 shadow-lg overflow-hidden d-flex flex-column">
            <div className="bg-maroon px-4 py-3 d-flex align-items-center justify-content-between">
              <h3 className="h6 fw-bold mb-0 text-white">
                {editingId ? 'Edit Product Details' : 'Add New Product'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="btn btn-link text-white p-1"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-4 overflow-y-auto d-flex flex-column gap-3">
              {formError && (
                <div className="alert alert-danger py-2 small fw-semibold mb-0">{formError}</div>
              )}

              {/* 2 Image Slots with Drag-and-Drop Reordering */}
              <div className="p-3 rounded-3 bg-light border d-flex flex-column gap-2">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                  <label className="form-label small fw-bold text-dark mb-0">
                    Product Images (Up to 2 • Drag &amp; Drop to Reorder)
                  </label>
                  <button
                    type="button"
                    onClick={swapImageSlots}
                    className="btn btn-outline-maroon btn-sm rounded-3 py-1 px-2 d-inline-flex align-items-center gap-1"
                  >
                    <ArrowLeftRight size={13} /> Swap Slots
                  </button>
                </div>

                <div className="row g-3">
                  {imageSlots.map((slot, idx) => (
                    <div key={idx} className="col-12 col-md-6">
                      <div
                        draggable
                        onDragStart={() => handleSlotDragStart(idx)}
                        onDragOver={(e) => handleSlotDragOver(e, idx)}
                        onDragLeave={handleSlotDragLeave}
                        onDrop={(e) => handleSlotDrop(e, idx)}
                        onDragEnd={handleSlotDragEnd}
                        className={`admin-image-slot-card bg-white rounded-3 p-3 h-100 d-flex flex-column gap-2 ${
                          dragOverSlotIdx === idx ? 'is-drag-over' : ''
                        } ${draggedSlotIdx === idx ? 'is-dragging' : ''}`}
                      >
                        <div className="d-flex align-items-center justify-content-between gap-2">
                          <div className="d-flex align-items-center gap-1">
                            <GripVertical size={15} className="text-muted admin-drag-handle" />
                            <span
                              className={`badge ${
                                idx === 0 ? 'bg-maroon text-white' : 'bg-gold text-maroon'
                              }`}
                            >
                              {idx === 0 ? '1st / Primary' : '2nd Image (Optional)'}
                            </span>
                          </div>
                          {slot.preview && (
                            <button
                              type="button"
                              onClick={() => handleClearSlot(idx)}
                              className="btn btn-link btn-sm text-danger p-0 text-decoration-none d-inline-flex align-items-center gap-1"
                              title="Remove image"
                            >
                              <X size={14} /> Remove
                            </button>
                          )}
                        </div>

                        <div className="d-flex align-items-center gap-3">
                          {slot.preview ? (
                            <img
                              src={slot.preview}
                              alt={`Slot ${idx + 1} preview`}
                              className="admin-form-img-preview rounded-3 border flex-shrink-0"
                            />
                          ) : (
                            <div className="admin-form-img-placeholder rounded-3 border d-flex align-items-center justify-content-center text-muted flex-shrink-0">
                              <ImageIcon size={22} />
                            </div>
                          )}

                          <div className="flex-grow-1 d-flex flex-column gap-2 min-w-0">
                            <input
                              type="text"
                              value={slot.url}
                              onChange={(e) => handleSlotUrlChange(idx, e.target.value)}
                              placeholder="Paste image URL (https://...) or /uploads/..."
                              className="form-control form-control-sm rounded-3"
                            />
                            <label className="btn btn-outline-maroon btn-sm rounded-3 align-self-start d-inline-flex align-items-center gap-1">
                              <Upload size={13} /> Upload Local Image
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleSlotFileUpload(idx, e)}
                                className="d-none"
                              />
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Names & Brand */}
              <div className="row g-3">
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-bold mb-1">English Product Name *</label>
                  <input
                    type="text"
                    required
                    value={form.nameEn}
                    onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
                    placeholder="e.g., Premium Idli Rice (CR-1009)"
                    className="form-control form-control-sm rounded-3"
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-bold mb-1">Tamil Product Name *</label>
                  <input
                    type="text"
                    required
                    value={form.nameTa}
                    onChange={(e) => setForm({ ...form, nameTa: e.target.value })}
                    placeholder="e.g., இட்லி அரிசி"
                    className="form-control form-control-sm rounded-3 font-tamil"
                  />
                </div>
                <div className="col-12 col-md-4">
                  <label className="form-label small fw-bold mb-1">Brand Name *</label>
                  <input
                    type="text"
                    required
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    placeholder="e.g., Kaveri Gold"
                    className="form-control form-control-sm rounded-3"
                  />
                </div>
                <div className="col-12 col-md-4">
                  <label className="form-label small fw-bold mb-1">Category *</label>
                  <select
                    required
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="form-select form-select-sm rounded-3"
                  >
                    {categories.length === 0 ? (
                      <option value="">No categories added yet</option>
                    ) : (
                      categories.map((c) => (
                        <option key={c.id} value={c.slug || c.id}>
                          {c.nameEn}
                        </option>
                      ))
                    )}
                  </select>
                </div>
                <div className="col-12 col-md-4">
                  <label className="form-label small fw-bold mb-1">Stock Status</label>
                  <div className="form-check form-switch pt-1">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="adminStockToggle"
                      checked={form.inStock}
                      onChange={(e) => setForm({ ...form, inStock: e.target.checked })}
                    />
                    <label className="form-check-label small fw-semibold" htmlFor="adminStockToggle">
                      {form.inStock ? 'In Stock at Thanjavur Store' : 'Out of Stock'}
                    </label>
                  </div>
                </div>
              </div>

              {/* Dynamic Variants */}
              <div className="p-3 rounded-3 bg-light border d-flex flex-column gap-2">
                <div className="d-flex align-items-center justify-content-between">
                  <label className="small fw-bold text-maroon mb-0">
                    Pack Weight &amp; Pricing Variants *
                  </label>
                  <button
                    type="button"
                    onClick={addVariantRow}
                    className="btn btn-outline-maroon btn-sm rounded-3 py-1 px-2 d-inline-flex align-items-center gap-1"
                  >
                    <Plus size={13} /> Add Weight
                  </button>
                </div>

                {form.variants.map((v, idx) => {
                  const mrpNum = Number(v.mrp) || 0;
                  const wsNum = Number(v.wholesalePrice) || 0;
                  const saveAmt = mrpNum > wsNum ? mrpNum - wsNum : 0;
                  const savePct = mrpNum > 0 && saveAmt > 0 ? Math.round((saveAmt / mrpNum) * 100) : 0;

                  return (
                    <div key={idx} className="row g-2 align-items-center bg-white p-2 rounded-3 border">
                      <div className="col-6 col-sm-3">
                        <input
                          type="text"
                          required
                          value={v.weight}
                          onChange={(e) => handleVariantChange(idx, 'weight', e.target.value)}
                          placeholder="Weight (1kg)"
                          className="form-control form-control-sm"
                        />
                      </div>
                      <div className="col-6 col-sm-2">
                        <input
                          type="number"
                          required
                          min="1"
                          value={v.mrp}
                          onChange={(e) => handleVariantChange(idx, 'mrp', e.target.value)}
                          placeholder="MRP ₹"
                          className="form-control form-control-sm"
                        />
                      </div>
                      <div className="col-6 col-sm-3">
                        <input
                          type="number"
                          required
                          min="1"
                          value={v.wholesalePrice}
                          onChange={(e) =>
                            handleVariantChange(idx, 'wholesalePrice', e.target.value)
                          }
                          placeholder="Wholesale ₹"
                          className="form-control form-control-sm"
                        />
                      </div>
                      <div className="col-4 col-sm-3">
                        {saveAmt > 0 ? (
                          <span className="badge bg-gold text-maroon">
                            Save {savePct}% / ₹{saveAmt} off
                          </span>
                        ) : (
                          <span className="small text-muted">No discount</span>
                        )}
                      </div>
                      <div className="col-2 col-sm-1 text-end">
                        <button
                          type="button"
                          disabled={form.variants.length <= 1}
                          onClick={() => removeVariantRow(idx)}
                          className="btn btn-link btn-sm text-danger p-0"
                          aria-label="Remove variant"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Description & Store Details */}
              <div>
                <label className="form-label small fw-bold mb-1">Product Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Short plump parboiled idli rice that grinds into fluffy batter..."
                  className="form-control form-control-sm rounded-3"
                />
              </div>

              <div className="row g-3">
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-bold mb-1">Origin</label>
                  <input
                    type="text"
                    value={form.origin}
                    onChange={(e) => setForm({ ...form, origin: e.target.value })}
                    placeholder="e.g., Tamil Nadu"
                    className="form-control form-control-sm rounded-3"
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-bold mb-1">Delivery Info / Badge Text</label>
                  <input
                    type="text"
                    value={form.deliveryInfo}
                    onChange={(e) => setForm({ ...form, deliveryInfo: e.target.value })}
                    className="form-control form-control-sm rounded-3"
                  />
                </div>
              </div>

              <div className="row g-3">
                <div className="col-12 col-md-7">
                  <label className="form-label small fw-bold mb-1">Quality / Store Note</label>
                  <input
                    type="text"
                    value={form.qualityNote}
                    onChange={(e) => setForm({ ...form, qualityNote: e.target.value })}
                    className="form-control form-control-sm rounded-3"
                  />
                </div>
                <div className="col-12 col-md-5">
                  <label className="form-label small fw-bold mb-1">
                    Search Tags (Optional)
                  </label>
                  <input
                    type="text"
                    value={form.searchKeywords}
                    onChange={(e) => setForm({ ...form, searchKeywords: e.target.value })}
                    placeholder="idli arisi, rice, cr-1009"
                    className="form-control form-control-sm rounded-3"
                  />
                </div>
              </div>

              <div className="d-flex justify-content-end gap-2 pt-2 border-top">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn btn-light border rounded-3 px-4"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn btn-maroon rounded-3 px-4"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
