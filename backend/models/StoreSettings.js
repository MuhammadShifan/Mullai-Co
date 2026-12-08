import mongoose from 'mongoose';

const storeSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'default' },
    upiId: {
      type: String,
      trim: true,
      default: () => process.env.STORE_UPI_ID || 'your-test-upi@okaxis',
    },
    merchantName: {
      type: String,
      trim: true,
      default: 'Mullai & Co',
    },
    webhookSecret: {
      type: String,
      trim: true,
      default: () => process.env.PAYMENT_WEBHOOK_SECRET || 'mullai_upi_secret_2026',
    },
  },
  { timestamps: true }
);

const StoreSettings = mongoose.model('StoreSettings', storeSettingsSchema);

export const getOrCreateStoreSettings = async () => {
  let settings = await StoreSettings.findOne({ key: 'default' });
  if (!settings) {
    settings = await StoreSettings.create({
      key: 'default',
      upiId: process.env.STORE_UPI_ID || 'your-test-upi@okaxis',
      merchantName: 'Mullai & Co',
      webhookSecret: process.env.PAYMENT_WEBHOOK_SECRET || 'mullai_upi_secret_2026',
    });
  }
  return settings;
};

export default StoreSettings;

