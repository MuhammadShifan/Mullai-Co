import mongoose from 'mongoose';

const savedAddressSchema = new mongoose.Schema(
  {
    doorNumber: { type: String, required: true, trim: true },
    street: { type: String, required: true, trim: true },
    landmark: { type: String, default: '', trim: true },
    pincode: { type: String, required: true, trim: true },
  },
  { _id: true }
);

const savedDeliveryDetailsSchema = new mongoose.Schema(
  {
    fullName: { type: String, default: '', trim: true },
    doorNumber: { type: String, default: '', trim: true },
    street: { type: String, default: '', trim: true },
    doorStreet: { type: String, default: '', trim: true },
    city: { type: String, default: '', trim: true },
    pincode: { type: String, default: '', trim: true },
    landmark: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    mobile: { type: String, required: true, unique: true, trim: true },
    name: { type: String, default: '', trim: true },
    role: {
      type: String,
      enum: ['customer', 'admin'],
      default: 'customer',
    },
    savedDeliveryDetails: { type: savedDeliveryDetailsSchema, default: () => ({}) },
    savedAddresses: { type: [savedAddressSchema], default: [] },
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);

