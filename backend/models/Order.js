import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    englishName: { type: String, required: true },
    tamilName: { type: String, default: '' },
    weightLabel: { type: String, required: true },
    wholesalePrice: { type: Number, required: true },
    mrp: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    image: { type: String, default: '' },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderId: { type: String, unique: true, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    customer: {
      fullName: { type: String, required: true, trim: true },
      mobile: { type: String, required: true, trim: true },
      doorNumber: { type: String, default: '', trim: true },
      street: { type: String, default: '', trim: true },
      landmark: { type: String, default: '', trim: true },
      pincode: { type: String, default: '', trim: true },
    },
    deliveryType: {
      type: String,
      enum: ['Home Delivery', 'Store Pickup'],
      required: true,
    },
    items: { type: [orderItemSchema], required: true },
    wholesaleSubtotal: { type: Number, required: true, min: 0 },
    totalSavings: { type: Number, default: 0, min: 0 },
    deliveryCharge: { type: Number, default: 0, min: 0 },
    payableAmount: { type: Number, required: true, min: 0 },
    paymentMethod: {
      type: String,
      enum: ['UPI', 'Card'],
      required: true,
    },
    paymentRefCode: { type: String, trim: true, default: '' },
    utrNumber: { type: String, trim: true, default: '' },
    paymentScreenshot: { type: String, default: '' },
    paymentStatus: {
      type: String,
      enum: [
        'Awaiting Payment',
        'Pending',
        'Verification Pending',
        'Paid',
        'Expired',
        'Rejected',
        'Failed',
      ],
      default: 'Awaiting Payment',
    },
    paidAt: { type: Date, default: null },
    verificationSource: {
      type: String,
      enum: ['Auto-Webhook', 'Admin-Confirmed', ''],
      default: '',
    },
    paymentVerifiedAt: { type: Date, default: null },
    paymentRejectionReason: { type: String, trim: true, default: '' },
    orderStatus: {
      type: String,
      enum: ['Placed', 'Packed', 'Out for Delivery', 'Delivered', 'Cancelled'],
      default: 'Placed',
    },
    handoverOtp: { type: String, default: '' },
    otpSentAt: { type: Date, default: null },
    otpVerified: { type: Boolean, default: false },
    otpVerifiedAt: { type: Date, default: null },
    otpVerifiedByName: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

export default mongoose.model('Order', orderSchema);

