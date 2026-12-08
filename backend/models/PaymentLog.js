import mongoose from 'mongoose';

const paymentLogSchema = new mongoose.Schema(
  {
    paymentRefCode: { type: String, unique: true, required: true, trim: true },
    referenceType: {
      type: String,
      enum: ['Order', 'GroceryList', 'PreBooking'],
      required: true,
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    referenceDisplayId: { type: String, default: '', trim: true },
    customerName: { type: String, default: '', trim: true },
    customerPhone: { type: String, default: '', trim: true },
    amount: { type: Number, required: true, min: 0 },
    selectedApp: {
      type: String,
      enum: ['GPay', 'PhonePe', 'Paytm', 'QR', ''],
      default: '',
    },
    status: {
      type: String,
      enum: ['Awaiting Payment', 'Paid', 'Expired'],
      default: 'Awaiting Payment',
    },
    verificationSource: {
      type: String,
      enum: ['Auto-Webhook', 'Admin-Confirmed', ''],
      default: '',
    },
    rawAlertSnippet: { type: String, default: '', trim: true },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.model('PaymentLog', paymentLogSchema);

