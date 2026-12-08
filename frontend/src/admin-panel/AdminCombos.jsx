import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Boxes,
  Copy,
  Edit3,
  GripVertical,
  Package,
  PackagePlus,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiRequest, resolveImageUrl } from '../utils/api';
import { compressImageFile } from '../utils/imageCompression';
import { stripEmojis } from '../utils/text';
import './AdminCombos.css';

const BADGE_PRESETS = ['Best Seller', 'Value Pack', 'Mini Pack', 'Family Saver', 'Festival Special'];

const EMPTY_FORM = {
  title: '',
  tamilTitle: '',
  idealFor: '',
  badge: 'Value Pack',
  image: '',
  imageFile: null,
  comboPrice: '',
  isActive: true,
  sortOrder: 0,
  items: [],
};

export default function AdminCombos() {
  const { products, refreshCombos } = useStore();
  const [combos, setCombos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [reorderToast, setReorderToast] = useState('');

  // Catalog item picker state
  const [productQuery, setProductQuery] = useState('');

  const loadAdminCombos = useCallback(async () => {
    try {
      setLoading(true);
      const data = await apiRequest('/combos?all=true', { tokenType: 'admin' });
      setCombos(Array.isArray(data) ? data : []);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load monthly combos');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminCombos();
  }, [loadAdminCombos]);

  const kpis = useMemo(() => {
    const total = combos.length;
    const active = combos.filter((c) => c.isActive).length;
    const savingsList = combos
      .filter((c) => c.totalMrp > 0 && c.comboPrice >= 0 && c.totalMrp > c.comboPrice)
      .map((c) => ((c.totalMrp - c.comboPrice) / c.totalMrp) * 100);
    const avgSavings =
      savingsList.length > 0
        ? Math.round(savingsList.reduce((sum, v) => sum + v, 0) / savingsList.length)
        : 0;
    const prices = combos.map((c) => Number(c.comboPrice) || 0).filter((p) => p > 0);
    const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
    const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;
    return { total, active, avgSavings, minPrice, maxPrice };
  }, [combos]);

  const filteredCatalogProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    if (!q) return products.slice(0, 8);
    return products
      .filter((p) =>
        `${p.nameEn} ${p.nameTa} ${p.brand} ${p.category}`.toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [products, productQuery]);

  const livePricing = useMemo(() => {
    const totalLineItems = form.items.length;
    const totalUnits = form.items.reduce((sum, it) => sum + Math.max(1, Number(it.qty) || 1), 0);
    const totalMrp =
      Math.round(
        form.items.reduce(
          (sum, it) =>
            sum + Math.max(1, Number(it.qty) || 1) * Math.max(0, Number(it.unitMrp) || 0),
          0
        ) * 100
      ) / 100;
    const totalActualPrice =
      Math.round(
        form.items.reduce(
          (sum, it) =>
            sum +
            Math.max(1, Number(it.qty) || 1) *
              Math.max(0, Number(it.unitPrice ?? it.unitMrp) || 0),
          0
        ) * 100
      ) / 100;
    const comboPrice = Math.max(0, Number(form.comboPrice) || 0);
    const referenceTotal = totalActualPrice > 0 ? totalActualPrice : totalMrp;
    const savingsVsStore = Math.max(0, Math.round((referenceTotal - comboPrice) * 100) / 100);
    const savingsVsMrp = Math.max(0, Math.round((totalMrp - comboPrice) * 100) / 100);
    const savingsPct =
      totalMrp > 0
        ? Math.round((savingsVsMrp / totalMrp) * 100)
        : referenceTotal > 0
        ? Math.round((savingsVsStore / referenceTotal) * 100)
        : 0;
    return {
      totalLineItems,
      totalUnits,
      totalActualPrice,
      totalMrp,
      comboPrice,
      savings: savingsVsMrp > 0 ? savingsVsMrp : savingsVsStore,
      savingsVsStore,
      savingsPct,
    };
  }, [form.items, form.comboPrice]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, sortOrder: combos.length });
    setProductQuery('');
    setModalOpen(true);
  };

  const openEditModal = (combo) => {
    setEditingId(combo._id);
    setForm({
      title: combo.title || '',
      tamilTitle: stripEmojis(combo.tamilTitle || ''),
      idealFor: combo.idealFor || combo.subtitle || '',
      badge: combo.badge || '',
      image: combo.image || '',
      imageFile: null,
      comboPrice: combo.comboPrice ?? '',
      isActive: combo.isActive !== false,
      sortOrder: combo.sortOrder ?? 0,
      items: (combo.items || []).map((it) => ({
        productId: it.productId || null,
        name: it.name || '',
        tamilName: stripEmojis(it.tamilName || ''),
        image: it.image || '',
        quantityLabel: it.quantityLabel || '',
        qty: Math.max(1, Number(it.qty) || 1),
        unitPrice: Math.max(0, Number(it.unitPrice ?? it.unitMrp) || 0),
        unitMrp: Math.max(0, Number(it.unitMrp) || 0),
      })),
    });
    setProductQuery('');
    setModalOpen(true);
  };

  const handleDuplicate = (combo) => {
    setEditingId(null);
    setForm({
      title: `${combo.title} (Copy)`,
      tamilTitle: combo.tamilTitle || '',
      idealFor: combo.idealFor || combo.subtitle || '',
      badge: combo.badge || '',
      image: combo.image || '',
      imageFile: null,
      comboPrice: combo.comboPrice ?? '',
      isActive: false,
      sortOrder: combos.length,
      items: (combo.items || []).map((it) => ({
        ...it,
        image: it.image || '',
        unitPrice: Math.max(0, Number(it.unitPrice ?? it.unitMrp) || 0),
      })),
    });
    setModalOpen(true);
  };

  const addCatalogProductToBundle = (product, variant) => {
    const v = variant || product.variants?.[0];
    if (!v) return;
    const packLabel = v.weight || v.weightLabel || '1 Pack';
    const sellingPrice = Number(v.wholesalePrice ?? v.mrp ?? 0);
    const mrp = Number(v.mrp ?? sellingPrice);
    const itemImage = product.rawImage || product.image || '';

    setForm((prev) => {
      const existingIdx = prev.items.findIndex(
        (it) => it.productId === product.id && it.quantityLabel === packLabel
      );
      if (existingIdx > -1) {
        const next = [...prev.items];
        next[existingIdx] = {
          ...next[existingIdx],
          qty: (Number(next[existingIdx].qty) || 1) + 1,
          image: next[existingIdx].image || itemImage,
          unitPrice: sellingPrice,
          unitMrp: mrp,
        };
        return { ...prev, items: next };
      }

      return {
        ...prev,
        items: [
          ...prev.items,
          {
            productId: product.id,
            name: product.nameEn,
            tamilName: stripEmojis(product.nameTa || ''),
            image: itemImage,
            quantityLabel: packLabel,
            qty: 1,
            unitPrice: sellingPrice,
            unitMrp: mrp,
          },
        ],
      };
    });
  };

  const handleComboDrop = async (targetId) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }

    const fromIdx = combos.findIndex((c) => c._id === draggedId);
    const toIdx = combos.findIndex((c) => c._id === targetId);
    if (fromIdx === -1 || toIdx === -1) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }

    const reordered = [...combos];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);

    setCombos(reordered);
    setDraggedId(null);
    setDragOverId(null);

    try {
      await apiRequest('/combos/reorder', {
        method: 'PUT',
        body: { orderedIds: reordered.map((c) => c._id) },
        tokenType: 'admin',
      });
      setReorderToast('Combo display order saved!');
      window.setTimeout(() => setReorderToast(''), 2200);
      await refreshCombos();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save combo order');
      await loadAdminCombos();
    }
  };

  const removeBundleItem = (index) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, idx) => idx !== index),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setErrorMsg('');
    setSaving(true);

    try {
      const fd = new FormData();
      fd.append('title', form.title.trim());
      fd.append('tamilTitle', form.tamilTitle.trim());
      fd.append('idealFor', form.idealFor.trim());
      fd.append('badge', form.badge.trim());
      fd.append('comboPrice', String(Math.max(0, Number(form.comboPrice) || 0)));
      fd.append('isActive', String(Boolean(form.isActive)));
      fd.append('sortOrder', String(Number(form.sortOrder) || 0));
      fd.append('items', JSON.stringify(form.items));

      if (form.imageFile) {
        fd.append('imageFile', form.imageFile);
      } else {
        fd.append('image', form.image.trim());
      }

      if (editingId) {
        await apiRequest(`/combos/${editingId}`, {
          method: 'PUT',
          body: fd,
          tokenType: 'admin',
        });
      } else {
        await apiRequest('/combos', {
          method: 'POST',
          body: fd,
          tokenType: 'admin',
        });
      }

      setModalOpen(false);
      await Promise.all([loadAdminCombos(), refreshCombos()]);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save monthly combo');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (combo) => {
    setErrorMsg('');
    try {
      await apiRequest(`/combos/${combo._id}/toggle`, {
        method: 'PATCH',
        tokenType: 'admin',
      });
      await Promise.all([loadAdminCombos(), refreshCombos()]);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update status');
    }
  };

  const handleDelete = async (combo) => {
    if (!window.confirm(`Delete "${combo.title}"?`)) return;
    setErrorMsg('');
    try {
      await apiRequest(`/combos/${combo._id}`, {
        method: 'DELETE',
        tokenType: 'admin',
      });
      await Promise.all([loadAdminCombos(), refreshCombos()]);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to delete combo');
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div>
          <h2 className="h4 fw-bold text-maroon mb-1">Monthly Grocery Combos</h2>
          <p className="small text-muted mb-0">
            Build curated Monthly Maligai Packages with wholesale bundle pricing
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="btn btn-maroon rounded-3 px-3 py-2 d-inline-flex align-items-center gap-2 fw-bold shadow-sm"
        >
          <Plus size={17} className="text-gold" />
          Create Monthly Combo
        </button>
      </div>

      {errorMsg && (
        <div className="alert alert-danger py-2 small fw-semibold mb-0">{errorMsg}</div>
      )}
      {reorderToast && (
        <div className="alert alert-success py-2 small fw-semibold mb-0">{reorderToast}</div>
      )}

      {/* Executive KPI Strip */}
      <div className="row g-3">
        <div className="col-6 col-lg-3">
          <div className="mullai-card p-3 admin-combo-kpi h-100">
            <div className="small text-muted fw-semibold">Total Combos</div>
            <div className="h4 fw-bold text-maroon mb-0 mt-1">{kpis.total}</div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="mullai-card p-3 admin-combo-kpi is-green h-100">
            <div className="small text-muted fw-semibold">Active Packages</div>
            <div className="h4 fw-bold text-leaf-green mb-0 mt-1">{kpis.active}</div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="mullai-card p-3 admin-combo-kpi is-gold h-100">
            <div className="small text-muted fw-semibold">Average Savings</div>
            <div className="h4 fw-bold text-dark mb-0 mt-1">{kpis.avgSavings}% OFF</div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="mullai-card p-3 admin-combo-kpi h-100">
            <div className="small text-muted fw-semibold">Price Range</div>
            <div className="h5 fw-bold text-maroon mb-0 mt-1">
              {kpis.maxPrice > 0 ? `₹${kpis.minPrice} – ₹${kpis.maxPrice}` : '—'}
            </div>
          </div>
        </div>
      </div>

      {/* Combos Grid */}
      {loading ? (
        <div className="mullai-card p-5 text-center small text-muted">
          Loading monthly grocery combos...
        </div>
      ) : combos.length === 0 ? (
        <div className="mullai-card p-5 text-center">
          <Boxes size={34} className="text-maroon mb-2" />
          <h3 className="h6 fw-bold text-dark">No Monthly Combos Created Yet</h3>
          <p className="small text-muted mb-3">
            Create your first Monthly Maligai Package to feature it on the Storefront and Mullai AI.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="btn btn-maroon btn-sm rounded-3 px-4 py-2 fw-bold"
          >
            + Create Monthly Combo
          </button>
        </div>
      ) : (
        <div className="row g-3">
          {combos.map((combo) => {
            const totalMrp = Number(combo.totalMrp) || 0;
            const comboPrice = Number(combo.comboPrice) || 0;
            const imgSrc = resolveImageUrl(combo.image);
            const isDragging = draggedId === combo._id;
            const isDragOver = dragOverId === combo._id && draggedId !== combo._id;

            return (
              <div key={combo._id} className="col-12 col-md-6 col-xl-4">
                <div
                  draggable
                  onDragStart={(e) => {
                    setDraggedId(combo._id);
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverId !== combo._id) setDragOverId(combo._id);
                  }}
                  onDragLeave={() => {
                    if (dragOverId === combo._id) setDragOverId(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleComboDrop(combo._id);
                  }}
                  onDragEnd={() => {
                    setDraggedId(null);
                    setDragOverId(null);
                  }}
                  className={`mullai-card p-3 h-100 d-flex flex-column justify-content-between gap-3 admin-combo-drag-card ${
                    isDragging ? 'is-dragging' : ''
                  } ${isDragOver ? 'is-drag-over' : ''}`}
                >
                  <div>
                    <div className="d-flex align-items-start gap-2">
                      <span
                        className="admin-combo-drag-handle mt-1"
                        title="Drag to reorder"
                        aria-label="Drag to reorder"
                      >
                        <GripVertical size={17} />
                      </span>
                      {imgSrc ? (
                        <img src={imgSrc} alt={combo.title} className="admin-combo-thumb" />
                      ) : (
                        <div className="admin-combo-thumb d-flex align-items-center justify-content-center text-maroon">
                          <Boxes size={24} />
                        </div>
                      )}
                      <div className="flex-grow-1 min-w-0">
                        <div className="d-flex align-items-center justify-content-between gap-2 mb-1">
                          {combo.badge ? (
                            <span className="badge rounded-pill bg-gold text-maroon small">
                              {combo.badge}
                            </span>
                          ) : (
                            <span className="badge rounded-pill bg-light text-muted border small">
                              Combo Pack
                            </span>
                          )}
                          <span className="badge rounded-pill bg-maroon-light text-maroon small">
                            {combo.items?.length || 0} Items
                          </span>
                        </div>
                        <h3 className="h6 fw-bold text-dark mb-0 text-truncate">{combo.title}</h3>
                        {combo.tamilTitle && (
                          <div className="small font-tamil text-muted text-truncate">
                            {combo.tamilTitle}
                          </div>
                        )}
                      </div>
                    </div>

                    {(combo.idealFor || combo.subtitle) && (
                      <p className="small text-muted mt-2 mb-0">
                        {combo.idealFor || combo.subtitle}
                      </p>
                    )}

                    <div className="d-flex align-items-baseline flex-wrap gap-2 mt-3 pt-2 border-top">
                      <span className="h5 fw-bold text-maroon mb-0">₹{comboPrice}</span>
                      {totalMrp > comboPrice && (
                        <span className="small text-muted text-decoration-line-through">
                          ₹{totalMrp}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="d-flex align-items-center justify-content-between pt-2 border-top">
                    <div className="form-check form-switch mb-0">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        role="switch"
                        id={`combo-switch-${combo._id}`}
                        checked={combo.isActive}
                        onChange={() => handleToggle(combo)}
                      />
                      <label
                        className={`form-check-label small fw-semibold ${combo.isActive ? 'text-leaf-green' : 'text-muted'
                          }`}
                        htmlFor={`combo-switch-${combo._id}`}
                      >
                        {combo.isActive ? 'Active' : 'Paused'}
                      </label>
                    </div>

                    <div className="d-flex align-items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(combo)}
                        className="btn btn-sm btn-outline-secondary rounded-2"
                        title="Edit combo"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicate(combo)}
                        className="btn btn-sm btn-outline-secondary rounded-2"
                        title="Duplicate combo"
                      >
                        <Copy size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(combo)}
                        className="btn btn-sm btn-outline-danger rounded-2"
                        title="Delete combo"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Smart Bundle Builder Modal */}
      {modalOpen && (
        <div className="admin-combo-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-combo-modal">
            <div className="admin-combo-modal-header d-flex align-items-center justify-content-between">
              <div className="d-flex align-items-center gap-2">
                <PackagePlus size={20} className="text-gold" />
                <span className="fw-bold">
                  {editingId ? 'Edit Monthly Grocery Combo' : 'Create Monthly Grocery Combo'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="btn btn-sm btn-outline-light rounded-2"
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave} className="admin-combo-modal-body d-flex flex-column gap-4">
              {/* Section 1: Basic Details */}
              <div className="row g-3">
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-bold mb-1">Combo Title *</label>
                  <input
                    type="text"
                    required
                    className="form-control form-control-sm rounded-3"
                    placeholder="e.g., Standard Family Monthly Pack"
                    value={form.title}
                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-bold mb-1">Tamil Title</label>
                  <input
                    type="text"
                    className="form-control form-control-sm rounded-3 font-tamil"
                    placeholder="e.g., மாதாந்திர மளிகை தொகுப்பு"
                    value={form.tamilTitle}
                    onChange={(e) => setForm((p) => ({ ...p, tamilTitle: e.target.value }))}
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-bold mb-1">Ideal For / Subtitle</label>
                  <input
                    type="text"
                    className="form-control form-control-sm rounded-3"
                    placeholder="e.g., Ideal for 3–4 Members • 25 Essential Items"
                    value={form.idealFor}
                    onChange={(e) => setForm((p) => ({ ...p, idealFor: e.target.value }))}
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-bold mb-1">Badge Tag</label>
                  <input
                    type="text"
                    list="combo-badge-presets"
                    className="form-control form-control-sm rounded-3"
                    placeholder="Best Seller"
                    value={form.badge}
                    onChange={(e) => setForm((p) => ({ ...p, badge: e.target.value }))}
                  />
                  <datalist id="combo-badge-presets">
                    {BADGE_PRESETS.map((b) => (
                      <option key={b} value={b} />
                    ))}
                  </datalist>
                </div>

                <div className="col-12 col-md-8">
                  <label className="form-label small fw-bold mb-1">
                    Combo Banner / Image URL or Upload
                  </label>
                  <div className="d-flex gap-2">
                    <input
                      type="text"
                      className="form-control form-control-sm rounded-3"
                      placeholder="https://... or upload an image"
                      value={form.image}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, image: e.target.value, imageFile: null }))
                      }
                    />
                    <label className="btn btn-sm btn-outline-maroon rounded-3 d-inline-flex align-items-center gap-1 flex-shrink-0 mb-0">
                      <Upload size={14} />
                      Upload
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const compressed = await compressImageFile(file);
                            setForm((p) => ({ ...p, imageFile: compressed }));
                          }
                        }}
                      />
                    </label>
                  </div>
                  {form.imageFile && (
                    <div className="small text-leaf-green mt-1">
                      Selected file: {form.imageFile.name}
                    </div>
                  )}
                </div>

                <div className="col-12 col-md-4 d-flex align-items-end">
                  <div className="form-check form-switch mb-1">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="combo-active-check"
                      checked={form.isActive}
                      onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                    />
                    <label className="form-check-label small fw-bold" htmlFor="combo-active-check">
                      Active on Storefront
                    </label>
                  </div>
                </div>
              </div>

              {/* Section 2: Smart Item Picker */}
              <div className="border rounded-4 p-3 bg-light">
                <h4 className="h6 fw-bold text-maroon mb-2">
                  Smart Bundle Item Picker ({form.items.length} items added)
                </h4>

                {/* Search Catalog */}
                <div className="input-group input-group-sm mb-2">
                  <span className="input-group-text bg-white">
                    <Search size={14} className="text-muted" />
                  </span>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Search store catalog products (e.g., Ponni Rice, Toor Dal, Oil)..."
                    value={productQuery}
                    onChange={(e) => setProductQuery(e.target.value)}
                  />
                </div>

                <div className="admin-combo-search-results mb-3">
                  {filteredCatalogProducts.length === 0 ? (
                    <div className="p-2 small text-muted text-center">No matching products</div>
                  ) : (
                    filteredCatalogProducts.map((p) => (
                      <div
                        key={p.id}
                        className="admin-combo-search-row d-flex flex-wrap align-items-center justify-content-between gap-2"
                      >
                        <div className="d-flex align-items-center gap-2 min-w-0">
                          {p.image ? (
                            <img
                              src={p.image}
                              alt={p.nameEn}
                              className="admin-combo-item-thumb"
                              loading="lazy"
                              decoding="async"
                            />
                          ) : (
                            <div className="admin-combo-item-thumb d-flex align-items-center justify-content-center text-muted">
                              <Package size={15} />
                            </div>
                          )}
                          <div className="min-w-0">
                            <span className="small fw-bold text-dark">{p.nameEn}</span>
                            {p.nameTa && (
                              <span className="small font-tamil text-muted ms-2">{p.nameTa}</span>
                            )}
                          </div>
                        </div>
                        <div className="d-flex flex-wrap gap-1">
                          {(p.variants || []).map((v) => (
                            <button
                              key={`${p.id}-${v.weight}`}
                              type="button"
                              onClick={() => addCatalogProductToBundle(p, v)}
                              className="btn btn-outline-maroon btn-sm py-0 px-2"
                              style={{ fontSize: '0.72rem' }}
                            >
                              + {v.weight} (₹{v.wholesalePrice}
                              {v.mrp > v.wholesalePrice ? ` / MRP ₹${v.mrp}` : ''})
                            </button>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Selected Bundle Items List (Read-Only) */}
                {form.items.length > 0 && (
                  <div className="table-responsive bg-white rounded-3 border">
                    <table className="table table-sm align-middle mb-0">
                      <thead className="table-light small">
                        <tr>
                          <th>Item</th>
                          <th style={{ width: 95 }}>Pack</th>
                          <th style={{ width: 65 }}>Qty</th>
                          <th style={{ width: 105 }}>Wholesale</th>
                          <th style={{ width: 95 }}>MRP</th>
                          <th style={{ width: 70 }} className="text-end">
                            Action
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {form.items.map((item, idx) => {
                          const unitSelling = Number(item.unitPrice ?? item.unitMrp) || 0;
                          const unitMrp = Number(item.unitMrp) || 0;
                          const itemImg = resolveImageUrl(item.image);
                          return (
                            <tr key={`${item.name}-${idx}`}>
                              <td>
                                <div className="d-flex align-items-center gap-2">
                                  {itemImg ? (
                                    <img
                                      src={itemImg}
                                      alt={item.name}
                                      className="admin-combo-item-thumb"
                                      loading="lazy"
                                      decoding="async"
                                    />
                                  ) : (
                                    <div className="admin-combo-item-thumb d-flex align-items-center justify-content-center text-muted">
                                      <Package size={15} />
                                    </div>
                                  )}
                                  <div className="min-w-0">
                                    <div className="small fw-bold text-dark">{item.name}</div>
                                    {stripEmojis(item.tamilName) && (
                                      <div className="small font-tamil text-muted">
                                        {stripEmojis(item.tamilName)}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td>
                                <span className="badge bg-maroon-light text-maroon">
                                  {item.quantityLabel}
                                </span>
                              </td>
                              <td>
                                <span className="small fw-bold text-dark">×{item.qty}</span>
                              </td>
                              <td>
                                <span className="small fw-bold text-dark">₹{unitSelling}</span>
                              </td>
                              <td>
                                <span className="small text-muted text-decoration-line-through">
                                  ₹{unitMrp}
                                </span>
                              </td>
                              <td className="text-end">
                                <button
                                  type="button"
                                  className="btn btn-sm btn-outline-danger rounded-2"
                                  onClick={() => removeBundleItem(idx)}
                                  title="Remove item"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Section 3: Live Pricing Summary Box */}
              <div className="admin-combo-pricing-box">
                <div className="row g-3 align-items-center">
                  <div className="col-6 col-md-3">
                    <div className="small text-muted">Bundle Size</div>
                    <div className="fw-bold text-dark">
                      {livePricing.totalLineItems} items ({livePricing.totalUnits})
                    </div>
                  </div>
                  <div className="col-6 col-md-3">
                    <div className="small text-muted">Store Price</div>
                    <div className="fw-bold text-dark">₹{livePricing.totalActualPrice}</div>
                  </div>
                  <div className="col-6 col-md-3">
                    <div className="small text-muted">Total MRP</div>
                    <div className="fw-bold text-muted text-decoration-line-through">
                      ₹{livePricing.totalMrp}
                    </div>
                  </div>
                  <div className="col-6 col-md-3">
                    <label className="form-label small fw-bold text-maroon mb-1">
                      Combo Price (₹) *
                    </label>
                    <input
                      type="number"
                      min="0"
                      required
                      className="form-control form-control-sm fw-bold"
                      placeholder="e.g., 1499"
                      value={form.comboPrice}
                      onChange={(e) => setForm((p) => ({ ...p, comboPrice: e.target.value }))}
                    />
                  </div>
                </div>
              </div>

              <div className="d-flex justify-content-end gap-2 pt-2 border-top">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn btn-outline-secondary rounded-3 px-4"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn btn-maroon rounded-3 px-4 fw-bold"
                >
                  {saving ? 'Saving...' : editingId ? 'Update Combo' : 'Save Monthly Combo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

