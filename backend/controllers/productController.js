import mongoose from 'mongoose';
import Product from '../models/Product.js';

const escapeRegex = (str) => String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const normalizeSearchTags = (val) => {
  const rawArr = Array.isArray(val) ? val : parseJsonOrArray(val, []);
  const tags = rawArr
    .flatMap((item) => String(item || '').split(','))
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return Array.from(new Set(tags));
};

const parseJsonOrArray = (val, fallback = []) => {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string' && val.trim()) {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch {
      return val
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return fallback;
};

const resolveOrderedImages = (req) => {
  const hasSlotFields =
    req.files?.image1?.[0] ||
    req.files?.image2?.[0] ||
    req.body.image1Url !== undefined ||
    req.body.image2Url !== undefined;

  if (hasSlotFields) {
    const slot1 = req.files?.image1?.[0]
      ? `/uploads/${req.files.image1[0].filename}`
      : String(req.body.image1Url || '').trim();
    const slot2 = req.files?.image2?.[0]
      ? `/uploads/${req.files.image2[0].filename}`
      : String(req.body.image2Url || '').trim();
    return [slot1, slot2].filter(Boolean).slice(0, 2);
  }

  if (req.body.images !== undefined) {
    return parseJsonOrArray(req.body.images, [])
      .map((s) => String(s || '').trim())
      .filter(Boolean)
      .slice(0, 2);
  }

  if (typeof req.body.image === 'string' && req.body.image.trim()) {
    return [req.body.image.trim()];
  }

  return null;
};

export const getProducts = async (req, res, next) => {
  try {
    const { q, search, category, brand, deals, sort, page, limit } = req.query;
    const filter = {};

    if (category && category !== 'all') {
      const escapedCat = String(category).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.category = new RegExp(`^${escapedCat}$`, 'i');
    }
    if (brand && brand !== 'all') {
      const escapedBrand = String(brand).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.brand = new RegExp(`^${escapedBrand}$`, 'i');
    }
    if (deals === 'true') {
      filter.$expr = {
        $gt: [
          { $arrayElemAt: ['$variants.mrp', 0] },
          { $arrayElemAt: ['$variants.wholesalePrice', 0] },
        ],
      };
    }

    const keyword = (q || search || '').trim();
    if (keyword) {
      const searchFields = [
        'englishName',
        'tamilName',
        'brand',
        'category',
        'description',
        'searchTags',
      ];
      const fullRegex = new RegExp(escapeRegex(keyword), 'i');
      const fullMatch = { $or: searchFields.map((field) => ({ [field]: fullRegex })) };

      const words = keyword.split(/\s+/).filter(Boolean);
      if (words.length > 1) {
        const wordAndMatch = {
          $and: words.map((word) => {
            const wordRegex = new RegExp(escapeRegex(word), 'i');
            return { $or: searchFields.map((field) => ({ [field]: wordRegex })) };
          }),
        };
        filter.$and = [...(filter.$and || []), { $or: [fullMatch, wordAndMatch] }];
      } else {
        filter.$and = [...(filter.$and || []), fullMatch];
      }
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'price-asc') {
      sortObj = { 'variants.0.wholesalePrice': 1, createdAt: -1 };
    } else if (sort === 'price-desc') {
      sortObj = { 'variants.0.wholesalePrice': -1, createdAt: -1 };
    }

    const isPaginated = page !== undefined || limit !== undefined;
    if (!isPaginated) {
      const products = await Product.find(filter).sort(sortObj);
      return res.status(200).json(products);
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [totalProducts, products] = await Promise.all([
      Product.countDocuments(filter),
      Product.find(filter).sort(sortObj).skip(skip).limit(limitNum),
    ]);

    const totalPages = Math.ceil(totalProducts / limitNum);
    return res.status(200).json({
      products,
      totalProducts,
      currentPage: pageNum,
      totalPages,
      hasMore: pageNum * limitNum < totalProducts,
    });
  } catch (error) {
    return next(error);
  }
};

export const getProductBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;
    let product = await Product.findOne({ slug });

    if (!product && mongoose.Types.ObjectId.isValid(slug)) {
      product = await Product.findById(slug);
    }

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    return res.status(200).json(product);
  } catch (error) {
    return next(error);
  }
};

export const createProduct = async (req, res, next) => {
  try {
    const images = resolveOrderedImages(req) || [];
    const variants = parseJsonOrArray(req.body.variants, []);
    const searchTags = normalizeSearchTags(req.body.searchTags);

    const product = await Product.create({
      englishName: req.body.englishName,
      tamilName: req.body.tamilName,
      brand: req.body.brand,
      category: req.body.category,
      images,
      image: images[0] || '',
      inStock:
        req.body.inStock === undefined
          ? true
          : req.body.inStock === true || req.body.inStock === 'true',
      variants,
      description: req.body.description,
      origin: req.body.origin,
      deliveryInfo: req.body.deliveryInfo,
      qualityNote: req.body.qualityNote,
      searchTags,
    });

    return res.status(201).json(product);
  } catch (error) {
    return next(error);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const nextImages = resolveOrderedImages(req);
    if (nextImages !== null) {
      product.images = nextImages;
      product.image = nextImages[0] || '';
    }

    const fields = [
      'englishName',
      'tamilName',
      'brand',
      'category',
      'description',
      'origin',
      'deliveryInfo',
      'qualityNote',
    ];
    for (const f of fields) {
      if (req.body[f] !== undefined) product[f] = req.body[f];
    }

    if (req.body.inStock !== undefined) {
      product.inStock = req.body.inStock === true || req.body.inStock === 'true';
    }
    if (req.body.variants !== undefined) {
      product.variants = parseJsonOrArray(req.body.variants, product.variants);
    }
    if (req.body.searchTags !== undefined) {
      product.searchTags = normalizeSearchTags(req.body.searchTags);
    }

    const updated = await product.save();
    return res.status(200).json(updated);
  } catch (error) {
    return next(error);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    return res.status(200).json({ message: 'Product deleted' });
  } catch (error) {
    return next(error);
  }
};
