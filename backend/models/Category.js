import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    nameEn: { type: String, required: true, unique: true, trim: true },
    nameTa: { type: String, default: '', trim: true },
    description: { type: String, default: '', trim: true },
    slug: { type: String, unique: true, lowercase: true, trim: true },
  },
  { timestamps: true }
);

categorySchema.pre('validate', function (next) {
  if (!this.slug && this.nameEn) {
    this.slug = this.nameEn
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
  next();
});

export default mongoose.model('Category', categorySchema);
