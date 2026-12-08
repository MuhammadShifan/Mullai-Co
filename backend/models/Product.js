import mongoose from 'mongoose';
import { stripEmojis } from '../utils/sanitizeText.js';

const variantSchema = new mongoose.Schema(
  {
    weightLabel: { type: String, required: true, trim: true },
    mrp: { type: Number, required: true, min: 0 },
    wholesalePrice: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    englishName: { type: String, required: true, trim: true },
    tamilName: { type: String, required: true, trim: true },
    slug: { type: String, unique: true, lowercase: true, trim: true },
    brand: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    image: { type: String, default: '' },
    images: {
      type: [String],
      default: [],
      validate: [(val) => val.length <= 2, 'Maximum 2 product images allowed'],
    },
    inStock: { type: Boolean, default: true },
    variants: { type: [variantSchema], default: [] },
    description: { type: String, default: '' },
    origin: { type: String, default: '' },
    deliveryInfo: { type: String, default: '' },
    qualityNote: { type: String, default: '' },
    searchTags: { type: [String], default: [] },
  },
  { timestamps: true }
);

productSchema.pre('validate', function (next) {
  if (typeof this.tamilName === 'string') {
    this.tamilName = stripEmojis(this.tamilName);
  }

  if (!this.slug && this.englishName) {
    const base = this.englishName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    this.slug = `${base}-${Date.now().toString(36).slice(-4)}`;
  }

  if (Array.isArray(this.images) && this.images.length > 0) {
    this.images = this.images.filter(Boolean).slice(0, 2);
    this.image = this.images[0] || '';
  } else if (this.image) {
    this.images = [this.image];
  } else {
    this.images = [];
    this.image = '';
  }

  next();
});

export default mongoose.model('Product', productSchema);
