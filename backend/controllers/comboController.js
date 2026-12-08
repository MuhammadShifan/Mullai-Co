import mongoose from 'mongoose';
import Combo from '../models/Combo.js';
import Product from '../models/Product.js';
import { stripEmojis } from '../utils/sanitizeText.js';

const parseItems = (rawItems) => {
  let list = rawItems;
  if (typeof rawItems === 'string') {
    try {
      list = JSON.parse(rawItems);
    } catch {
      list = [];
    }
  }
  if (!Array.isArray(list)) return [];

  return list
    .map((item) => {
      const name = String(item?.name || '').trim();
      const quantityLabel = String(item?.quantityLabel || '').trim();
      if (!name || !quantityLabel) return null;

      const rawId = item?.productId ? String(item.productId).trim() : '';
      const productId = mongoose.Types.ObjectId.isValid(rawId) ? rawId : null;

      const unitMrp = Math.max(0, Number(item?.unitMrp) || 0);
      const hasUnitPrice =
        item?.unitPrice !== undefined && item?.unitPrice !== null && item?.unitPrice !== '';
      const unitPrice = hasUnitPrice ? Math.max(0, Number(item.unitPrice) || 0) : unitMrp;

      return {
        productId,
        name,
        tamilName: stripEmojis(String(item?.tamilName || '')),
        image: String(item?.image || '').trim(),
        quantityLabel,
        qty: Math.max(1, Number(item?.qty) || 1),
        unitPrice,
        unitMrp,
      };
    })
    .filter(Boolean);
};

const resolveComboImage = (req) => {
  if (req.file) {
    return `/uploads/${req.file.filename}`;
  }
  if (typeof req.body?.image === 'string') {
    return req.body.image.trim();
  }
  return undefined;
};

const findMatchingVariant = (product, quantityLabel) => {
  const variants = Array.isArray(product?.variants) ? product.variants : [];
  if (variants.length === 0) return null;
  const target = String(quantityLabel || '').trim().toLowerCase();
  return (
    variants.find((v) => String(v.weightLabel || '').trim().toLowerCase() === target) ||
    variants[0]
  );
};

export const syncCombosWithProductPrices = async (combos) => {
  if (!Array.isArray(combos) || combos.length === 0) return combos;

  const productIds = new Set();
  const productNames = new Set();

  for (const combo of combos) {
    for (const item of combo.items || []) {
      if (item.productId && mongoose.Types.ObjectId.isValid(String(item.productId))) {
        productIds.add(String(item.productId));
      }
      if (item.name) {
        productNames.add(String(item.name).trim());
      }
    }
  }

  if (productIds.size === 0 && productNames.size === 0) return combos;

  const orClauses = [];
  if (productIds.size > 0) {
    orClauses.push({ _id: { $in: Array.from(productIds) } });
  }
  if (productNames.size > 0) {
    orClauses.push({
      englishName: {
        $in: Array.from(productNames).map(
          (n) => new RegExp(`^${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
        ),
      },
    });
  }

  const products = await Product.find({ $or: orClauses })
    .select('englishName image images variants')
    .lean();

  const byId = new Map();
  const byName = new Map();
  for (const p of products) {
    byId.set(String(p._id), p);
    if (p.englishName) {
      byName.set(String(p.englishName).trim().toLowerCase(), p);
    }
  }

  return combos.map((combo) => {
    let totalSelling = 0;
    let totalMrp = 0;

    const syncedItems = (combo.items || []).map((item) => {
      const qty = Math.max(1, Number(item.qty) || 1);
      const storedMrp = Math.max(0, Number(item.unitMrp) || 0);
      const hasStoredPrice = item.unitPrice !== undefined && item.unitPrice !== null;
      let unitPrice = hasStoredPrice ? Math.max(0, Number(item.unitPrice) || 0) : storedMrp;
      let unitMrp = storedMrp;
      let itemImage = String(item.image || '').trim();

      const matchedProduct =
        (item.productId && byId.get(String(item.productId))) ||
        byName.get(String(item.name || '').trim().toLowerCase());

      if (matchedProduct) {
        if (!itemImage) {
          itemImage =
            matchedProduct.image ||
            (Array.isArray(matchedProduct.images) ? matchedProduct.images[0] : '') ||
            '';
        }
        if (!hasStoredPrice || unitPrice === unitMrp) {
          const variant = findMatchingVariant(matchedProduct, item.quantityLabel);
          if (variant) {
            unitPrice = Math.max(0, Number(variant.wholesalePrice ?? variant.mrp) || 0);
            unitMrp = Math.max(0, Number(variant.mrp ?? unitPrice) || 0);
          }
        }
      }

      totalSelling += qty * unitPrice;
      totalMrp += qty * unitMrp;

      return {
        ...item,
        tamilName: stripEmojis(item.tamilName || ''),
        image: itemImage,
        qty,
        unitPrice,
        unitMrp,
      };
    });

    const roundedSelling = Math.round(totalSelling * 100) / 100;
    const roundedMrp = Math.round(totalMrp * 100) / 100;

    return {
      ...combo,
      tamilTitle: stripEmojis(combo.tamilTitle || ''),
      items: syncedItems,
      totalSellingPrice: syncedItems.length > 0 ? roundedSelling : Number(combo.totalSellingPrice ?? combo.totalActualPrice) || 0,
      totalActualPrice: syncedItems.length > 0 ? roundedSelling : Number(combo.totalActualPrice) || 0,
      totalMrp: syncedItems.length > 0 ? roundedMrp : Number(combo.totalMrp) || 0,
    };
  });
};

export const getCombos = async (req, res, next) => {
  try {
    const showAll = req.query.all === 'true';
    const filter = showAll ? {} : { isActive: true };
    const projection = showAll
      ? '-__v'
      : 'title tamilTitle subtitle idealFor badge image items totalSellingPrice totalActualPrice totalMrp comboPrice isActive sortOrder';
    const combos = await Combo.find(filter)
      .select(projection)
      .sort({ sortOrder: 1, createdAt: -1 })
      .lean();
    const synced = await syncCombosWithProductPrices(combos);
    res.json(synced);
  } catch (err) {
    next(err);
  }
};

export const createCombo = async (req, res, next) => {
  try {
    const title = String(req.body?.title || '').trim();
    const comboPrice = Number(req.body?.comboPrice);

    if (!title) {
      res.status(400);
      throw new Error('Combo title is required');
    }
    if (!Number.isFinite(comboPrice) || comboPrice < 0) {
      res.status(400);
      throw new Error('Valid combo price is required');
    }

    const items = parseItems(req.body?.items);
    const idealFor = String(req.body?.idealFor || req.body?.subtitle || '').trim();
    const image = resolveComboImage(req) ?? '';

    const combo = await Combo.create({
      title,
      tamilTitle: String(req.body?.tamilTitle || '').trim(),
      subtitle: idealFor,
      idealFor,
      badge: String(req.body?.badge || '').trim(),
      image,
      items,
      comboPrice,
      isActive:
        req.body?.isActive === undefined
          ? true
          : req.body.isActive === true || req.body.isActive === 'true',
      sortOrder: Number(req.body?.sortOrder) || 0,
    });

    res.status(201).json(combo);
  } catch (err) {
    next(err);
  }
};

export const updateCombo = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400);
      throw new Error('Invalid combo ID');
    }

    const combo = await Combo.findById(id);
    if (!combo) {
      res.status(404);
      throw new Error('Combo not found');
    }

    if (req.body?.title !== undefined) combo.title = String(req.body.title).trim();
    if (req.body?.tamilTitle !== undefined) combo.tamilTitle = String(req.body.tamilTitle).trim();
    if (req.body?.idealFor !== undefined || req.body?.subtitle !== undefined) {
      const text = String(req.body.idealFor ?? req.body.subtitle ?? '').trim();
      combo.idealFor = text;
      combo.subtitle = text;
    }
    if (req.body?.badge !== undefined) combo.badge = String(req.body.badge).trim();

    const resolvedImg = resolveComboImage(req);
    if (resolvedImg !== undefined) {
      combo.image = resolvedImg;
    }

    if (req.body?.items !== undefined) {
      combo.items = parseItems(req.body.items);
    }
    if (req.body?.comboPrice !== undefined) {
      combo.comboPrice = Math.max(0, Number(req.body.comboPrice) || 0);
    }
    if (req.body?.isActive !== undefined) {
      combo.isActive = req.body.isActive === true || req.body.isActive === 'true';
    }
    if (req.body?.sortOrder !== undefined) {
      combo.sortOrder = Number(req.body.sortOrder) || 0;
    }

    const updated = await combo.save();
    res.json(updated);
  } catch (err) {
    next(err);
  }
};

export const toggleComboStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400);
      throw new Error('Invalid combo ID');
    }

    const combo = await Combo.findById(id);
    if (!combo) {
      res.status(404);
      throw new Error('Combo not found');
    }

    combo.isActive = !combo.isActive;
    const updated = await combo.save();
    res.json(updated);
  } catch (err) {
    next(err);
  }
};

export const deleteCombo = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400);
      throw new Error('Invalid combo ID');
    }

    const deleted = await Combo.findByIdAndDelete(id);
    if (!deleted) {
      res.status(404);
      throw new Error('Combo not found');
    }

    res.json({ message: 'Combo deleted', id: deleted._id });
  } catch (err) {
    next(err);
  }
};

export const reorderCombos = async (req, res, next) => {
  try {
    const rawIds = Array.isArray(req.body?.orderedIds) ? req.body.orderedIds : [];
    const validIds = rawIds
      .map((id) => String(id || '').trim())
      .filter((id) => mongoose.Types.ObjectId.isValid(id));

    if (validIds.length === 0) {
      res.status(400);
      throw new Error('orderedIds array is required');
    }

    const bulkOps = validIds.map((id, index) => ({
      updateOne: {
        filter: { _id: id },
        update: { $set: { sortOrder: index } },
      },
    }));

    await Combo.bulkWrite(bulkOps);
    res.json({ message: 'Combos reordered', orderedIds: validIds });
  } catch (err) {
    next(err);
  }
};

