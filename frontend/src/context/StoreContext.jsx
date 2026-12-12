import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { STORE_INFO } from '../data/storeConfig';
import { apiRequest, resolveImageUrl } from '../utils/api';
import { stripEmojis } from '../utils/text';

const StoreContext = createContext(null);

const DEFAULT_DELIVERY_INFO = 'Same-day Thanjavur Delivery or Free Store Pickup';
const DEFAULT_QUALITY_NOTE =
  '100% Genuine Quality • Packed fresh at Kollupettai Street, Thanjavur';

export const normalizeProduct = (p) => {
  const rawList = (
    Array.isArray(p.images) && p.images.length > 0
      ? p.images
      : p.image
      ? [p.image]
      : []
  )
    .filter(Boolean)
    .slice(0, 2);

  const resolvedList = rawList.map(resolveImageUrl);

  return {
    ...p,
    id: p._id || p.id,
    slug: p.slug || p._id || p.id,
    nameEn: p.englishName || p.nameEn || '',
    nameTa: stripEmojis(p.tamilName || p.nameTa || ''),
    brand: p.brand || '',
    category: p.category || '',
    images: resolvedList,
    rawImages: rawList,
    image: resolvedList[0] || '',
    rawImage: rawList[0] || '',
    inStock: p.inStock !== false,
    variants: (p.variants || []).map((v) => ({
      weight: v.weightLabel || v.weight || '',
      mrp: Number(v.mrp) || 0,
      wholesalePrice: Number(v.wholesalePrice) || 0,
    })),
    description: p.description || '',
    origin: p.origin || '',
    deliveryInfo: p.deliveryInfo || DEFAULT_DELIVERY_INFO,
    qualityNote: p.qualityNote || DEFAULT_QUALITY_NOTE,
    searchKeywords: Array.isArray(p.searchTags)
      ? p.searchTags.join(', ')
      : p.searchKeywords || '',
    isMonthlyCombo: p.category === 'monthly-combos',
    isFeaturedDeal: (p.variants || []).some((v) => Number(v.mrp) > Number(v.wholesalePrice)),
  };
};

const normalizeCategory = (cat) => ({
  ...cat,
  id: cat._id || cat.id,
  nameEn: cat.nameEn || cat.name || '',
  nameTa: stripEmojis(cat.nameTa || ''),
  description: cat.description || '',
});

const normalizeCombo = (c) => {
  const rawItems = Array.isArray(c.items) ? c.items : [];
  const items = rawItems.map((it) => ({
    ...it,
    tamilName: stripEmojis(it.tamilName || ''),
  }));
  const totalMrp = Number(c.totalMrp) || 0;
  const computedActual = items.reduce(
    (sum, it) =>
      sum + Math.max(1, Number(it.qty) || 1) * Math.max(0, Number(it.unitPrice ?? it.unitMrp) || 0),
    0
  );
  const totalActualPrice = Number(c.totalActualPrice) || computedActual || totalMrp;
  const comboPrice = Number(c.comboPrice) || 0;
  const packLabel = `${items.length || 1} Items Pack`;

  return {
    ...c,
    id: c._id || c.id,
    isCombo: true,
    nameEn: c.title || '',
    nameTa: stripEmojis(c.tamilTitle || ''),
    idealFor: c.idealFor || c.subtitle || '',
    badge: c.badge || '',
    image: resolveImageUrl(c.image),
    rawImage: c.image || '',
    items,
    totalActualPrice,
    totalMrp,
    comboPrice,
    variants: [
      {
        weight: packLabel,
        weightLabel: packLabel,
        mrp: totalMrp,
        wholesalePrice: comboPrice,
      },
    ],
  };
};

const normalizeUploadedList = (item) => ({
  ...item,
  id: item._id || item.id,
  customerName: item.customerName || '',
  mobile: item.mobile || '',
  deliveryMode: item.deliveryMode || 'Home Delivery',
  paymentMode: item.paymentMode || 'Online Payment Only',
  paymentStatus: item.paymentStatus || 'Pending',
  paymentMethod: item.paymentMethod || '',
  paidAmount: Number(item.paidAmount) || 0,
  paidAt: item.paidAt || null,
  paymentVerifiedAt: item.paymentVerifiedAt || null,
  paymentRejectionReason: item.paymentRejectionReason || '',
  utrNumber: item.utrNumber || item.transactionRef || '',
  paymentScreenshot: resolveImageUrl(item.paymentScreenshot || ''),
  address: item.address || '',
  listImage: resolveImageUrl(item.listImage),
  extraItems: item.extraItems || '',
  status: item.status || 'New',
  estimatedBillAmount: item.estimatedBillAmount ?? '',
  handoverOtp: item.handoverOtp || '',
  otpSentAt: item.otpSentAt || null,
  otpVerified: Boolean(item.otpVerified),
  otpVerifiedAt: item.otpVerifiedAt || null,
  submittedAt: item.createdAt
    ? new Date(item.createdAt).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '',
});

const buildProductPayload = (productData) => {
  const variants = (productData.variants || []).map((v) => ({
    weightLabel: v.weight || v.weightLabel,
    mrp: Number(v.mrp),
    wholesalePrice: Number(v.wholesalePrice),
  }));

  const rawTags = Array.isArray(productData.searchTags)
    ? productData.searchTags
    : String(productData.searchKeywords || '').split(',');
  const searchTags = Array.from(
    new Set(
      rawTags
        .flatMap((t) => String(t || '').split(','))
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
    )
  );

  const slots = productData.imageSlots || [
    { url: productData.image || '', file: null },
    { url: '', file: null },
  ];
  const slot1 = slots[0] || { url: '', file: null };
  const slot2 = slots[1] || { url: '', file: null };
  const hasFile = Boolean(slot1.file || slot2.file);

  if (hasFile) {
    const fd = new FormData();
    if (slot1.file) {
      fd.append('image1', slot1.file);
    } else {
      fd.append('image1Url', (slot1.url || '').trim());
    }
    if (slot2.file) {
      fd.append('image2', slot2.file);
    } else {
      fd.append('image2Url', (slot2.url || '').trim());
    }
    fd.append('englishName', productData.nameEn);
    fd.append('tamilName', productData.nameTa);
    fd.append('brand', productData.brand);
    fd.append('category', productData.category);
    fd.append('inStock', String(Boolean(productData.inStock)));
    fd.append('variants', JSON.stringify(variants));
    fd.append('description', productData.description || '');
    fd.append('origin', productData.origin || '');
    fd.append('deliveryInfo', productData.deliveryInfo || '');
    fd.append('qualityNote', productData.qualityNote || '');
    fd.append('searchTags', JSON.stringify(searchTags));
    return fd;
  }

  const orderedImages = [(slot1.url || '').trim(), (slot2.url || '').trim()]
    .filter(Boolean)
    .slice(0, 2);

  return {
    englishName: productData.nameEn,
    tamilName: productData.nameTa,
    brand: productData.brand,
    category: productData.category,
    images: orderedImages,
    image: orderedImages[0] || '',
    inStock: Boolean(productData.inStock),
    variants,
    description: productData.description || '',
    origin: productData.origin || '',
    deliveryInfo: productData.deliveryInfo || '',
    qualityNote: productData.qualityNote || '',
    searchTags,
  };
};

export function StoreProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState('');

  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  const [combos, setCombos] = useState([]);
  const [combosLoading, setCombosLoading] = useState(true);

  const [uploadedLists, setUploadedLists] = useState([]);
  const [listsLoading, setListsLoading] = useState(true);

  // Clear legacy localStorage keys so MongoDB is the single source of truth
  useEffect(() => {
    try {
      localStorage.removeItem('mullai_products');
      localStorage.removeItem('mullai_categories');
      localStorage.removeItem('mullai_uploaded_lists');
    } catch {
      // ignore
    }
  }, []);

  const refreshProducts = useCallback(async () => {
    try {
      setProductsLoading(true);
      setProductsError('');
      const data = await apiRequest('/products');
      setProducts(Array.isArray(data) ? data.map(normalizeProduct) : []);
    } catch (err) {
      setProductsError(err.message);
      setProducts([]);
    } finally {
      setProductsLoading(false);
    }
  }, []);

  const refreshCategories = useCallback(async () => {
    try {
      setCategoriesLoading(true);
      const data = await apiRequest('/categories');
      setCategories(Array.isArray(data) ? data.map(normalizeCategory) : []);
    } catch {
      setCategories([]);
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

  const refreshCombos = useCallback(async () => {
    try {
      setCombosLoading(true);
      const data = await apiRequest('/combos');
      setCombos(Array.isArray(data) ? data.map(normalizeCombo) : []);
    } catch {
      setCombos([]);
    } finally {
      setCombosLoading(false);
    }
  }, []);

  const refreshUploadedLists = useCallback(async () => {
    let hasAdminToken = false;
    try {
      hasAdminToken = Boolean(localStorage.getItem('mullai_admin_token'));
    } catch {
      hasAdminToken = false;
    }
    if (!hasAdminToken) {
      setUploadedLists([]);
      setListsLoading(false);
      return;
    }
    try {
      setListsLoading(true);
      const data = await apiRequest('/uploaded-lists', { tokenType: 'admin' });
      setUploadedLists(Array.isArray(data) ? data.map(normalizeUploadedList) : []);
    } catch {
      setUploadedLists([]);
    } finally {
      setListsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProducts();
    refreshCategories();
    refreshCombos();
    refreshUploadedLists();
  }, [refreshProducts, refreshCategories, refreshCombos, refreshUploadedLists]);

  const addProduct = async (productData) => {
    const body = buildProductPayload(productData);
    const created = await apiRequest('/products', { method: 'POST', body });
    const normalized = normalizeProduct(created);
    setProducts((prev) => [normalized, ...prev]);
    return normalized;
  };

  const updateProduct = async (id, productData) => {
    const body = buildProductPayload(productData);
    const updated = await apiRequest(`/products/${id}`, { method: 'PUT', body });
    const normalized = normalizeProduct(updated);
    setProducts((prev) => prev.map((p) => (p.id === id ? normalized : p)));
    return normalized;
  };

  const deleteProduct = async (id) => {
    await apiRequest(`/products/${id}`, { method: 'DELETE' });
    setProducts((prev) => prev.filter((p) => p.id !== id));
  };

  const toggleProductStock = async (id) => {
    const target = products.find((p) => p.id === id);
    if (!target) return;
    const updated = await apiRequest(`/products/${id}`, {
      method: 'PUT',
      body: { inStock: !target.inStock },
    });
    const normalized = normalizeProduct(updated);
    setProducts((prev) => prev.map((p) => (p.id === id ? normalized : p)));
    return normalized;
  };

  const addCategory = async (cat) => {
    const data = await apiRequest('/categories', {
      method: 'POST',
      body: {
        nameEn: cat.nameEn,
        nameTa: cat.nameTa,
        description: cat.description,
      },
    });
    const created = normalizeCategory(data);
    setCategories((prev) => [...prev, created]);
    return created;
  };

  const deleteCategory = async (id) => {
    await apiRequest(`/categories/${id}`, { method: 'DELETE' });
    setCategories((prev) => prev.filter((c) => c.id !== id));
  };

  const addUploadedList = async (listData, imageFile = null) => {
    const fd = new FormData();
    fd.append('customerName', listData.customerName);
    fd.append('mobile', listData.mobile);
    fd.append('deliveryMode', listData.deliveryMode || 'Home Delivery');
    fd.append('paymentMode', 'Online Payment Only');
    fd.append('address', listData.address || '');
    fd.append('extraItems', listData.extraItems || '');
    if (imageFile) {
      fd.append('listImage', imageFile);
    }

    const created = await apiRequest('/uploaded-lists', { method: 'POST', body: fd });
    const normalized = normalizeUploadedList(created);
    setUploadedLists((prev) => [normalized, ...prev]);
    return normalized;
  };

  const updateUploadedListStatus = async (id, status) => {
    const updated = await apiRequest(`/uploaded-lists/${id}`, {
      method: 'PATCH',
      body: { status },
    });
    const normalized = normalizeUploadedList(updated);
    setUploadedLists((prev) => prev.map((item) => (item.id === id ? normalized : item)));
    return normalized;
  };

  const updateUploadedListBill = async (id, estimatedBillAmount) => {
    const updated = await apiRequest(`/uploaded-lists/${id}`, {
      method: 'PATCH',
      body: { estimatedBillAmount: Number(estimatedBillAmount) || 0 },
    });
    const normalized = normalizeUploadedList(updated);
    setUploadedLists((prev) => prev.map((item) => (item.id === id ? normalized : item)));
    return normalized;
  };

  const deleteUploadedList = async (id) => {
    await apiRequest(`/uploaded-lists/${id}`, { method: 'DELETE' });
    setUploadedLists((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <StoreContext.Provider
      value={{
        products,
        productsLoading,
        productsError,
        categories,
        categoriesLoading,
        combos,
        combosLoading,
        uploadedLists,
        listsLoading,
        refreshProducts,
        refreshCategories,
        refreshCombos,
        refreshUploadedLists,
        addProduct,
        updateProduct,
        deleteProduct,
        toggleProductStock,
        addCategory,
        deleteCategory,
        addUploadedList,
        updateUploadedListStatus,
        updateUploadedListBill,
        deleteUploadedList,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export const useStore = () => {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
};
