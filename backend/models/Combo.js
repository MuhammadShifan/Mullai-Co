import mongoose from 'mongoose';
import { stripEmojis } from '../utils/sanitizeText.js';

const comboItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
    name: { type: String, required: true, trim: true },
    tamilName: { type: String, default: '', trim: true },
    image: { type: String, default: '', trim: true },
    quantityLabel: { type: String, required: true, trim: true },
    qty: { type: Number, default: 1, min: 1 },
    unitPrice: { type: Number, min: 0 },
    unitMrp: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const comboSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    tamilTitle: { type: String, default: '', trim: true },
    subtitle: { type: String, default: '', trim: true },
    idealFor: { type: String, default: '', trim: true },
    badge: { type: String, default: '', trim: true },
    image: { type: String, default: '', trim: true },
    items: { type: [comboItemSchema], default: [] },
    totalSellingPrice: { type: Number, default: 0, min: 0 },
    totalActualPrice: { type: Number, default: 0, min: 0 },
    totalMrp: { type: Number, default: 0, min: 0 },
    comboPrice: { type: Number, required: true, min: 0 },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

comboSchema.pre('validate', function (next) {
  if (typeof this.tamilTitle === 'string') {
    this.tamilTitle = stripEmojis(this.tamilTitle);
  }
  for (const item of this.items || []) {
    if (typeof item.tamilName === 'string') {
      item.tamilName = stripEmojis(item.tamilName);
    }
  }

  if (!this.idealFor && this.subtitle) {
    this.idealFor = this.subtitle;
  } else if (!this.subtitle && this.idealFor) {
    this.subtitle = this.idealFor;
  }

  let computedTotalMrp = 0;
  let computedTotalActual = 0;

  for (const item of this.items || []) {
    const qty = Math.max(1, Number(item.qty) || 1);
    const unitMrp = Math.max(0, Number(item.unitMrp) || 0);
    if (item.unitPrice === undefined || item.unitPrice === null) {
      item.unitPrice = unitMrp;
    }
    const unitPrice = Math.max(0, Number(item.unitPrice) || 0);
    computedTotalMrp += qty * unitMrp;
    computedTotalActual += qty * unitPrice;
  }

  if ((this.items || []).length > 0) {
    this.totalMrp = Math.round(computedTotalMrp * 100) / 100;
    this.totalActualPrice = Math.round(computedTotalActual * 100) / 100;
    this.totalSellingPrice = this.totalActualPrice;
  } else {
    this.totalMrp = Math.max(0, Number(this.totalMrp) || 0);
    this.totalActualPrice = Math.max(0, Number(this.totalActualPrice) || this.totalMrp);
    this.totalSellingPrice = this.totalActualPrice;
  }

  next();
});

export default mongoose.model('Combo', comboSchema);

