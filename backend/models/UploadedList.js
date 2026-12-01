import mongoose from 'mongoose';

const uploadedListSchema = new mongoose.Schema(
  {
    customerName: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    address: { type: String, default: '', trim: true },
    listImage: { type: String, default: '' },
    extraItems: { type: String, default: '' },
    status: {
      type: String,
      enum: ['New', 'Bill Sent', 'Packed', 'Delivered'],
      default: 'New',
    },
    estimatedBillAmount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('UploadedList', uploadedListSchema);

