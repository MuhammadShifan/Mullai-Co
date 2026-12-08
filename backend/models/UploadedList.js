import mongoose from 'mongoose';

const uploadedListSchema = new mongoose.Schema(
  {
    customerName: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    deliveryMode: {
      type: String,
      enum: ['Home Delivery', 'Store Pickup'],
      default: 'Home Delivery',
    },
    paymentMode: {
      type: String,
      default: 'Online Payment Only',
      trim: true,
    },
    address: { type: String, default: '', trim: true },
    listImage: { type: String, default: '' },
    extraItems: { type: String, default: '' },
    status: {
      type: String,
      enum: ['New', 'Bill Sent', 'Packed', 'Delivered'],
      default: 'New',
    },
    estimatedBillAmount: { type: Number, default: 0, min: 0 },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Awaiting Payment', 'Verification Pending', 'Paid', 'Expired', 'Rejected'],
      default: 'Pending',
    },
    paymentRefCode: { type: String, default: '', trim: true },
    paymentMethod: { type: String, default: '', trim: true },
    paidAmount: { type: Number, default: 0, min: 0 },
    paidAt: { type: Date, default: null },
    verificationSource: {
      type: String,
      enum: ['Auto-Webhook', 'Admin-Confirmed', ''],
      default: '',
    },
    paymentVerifiedAt: { type: Date, default: null },
    paymentRejectionReason: { type: String, default: '', trim: true },
    utrNumber: { type: String, default: '', trim: true },
    paymentScreenshot: { type: String, default: '' },
    transactionRef: { type: String, default: '', trim: true },
    handoverOtp: { type: String, default: '' },
    otpSentAt: { type: Date, default: null },
    otpVerified: { type: Boolean, default: false },
    otpVerifiedAt: { type: Date, default: null },
    otpVerifiedByName: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

export default mongoose.model('UploadedList', uploadedListSchema);

