import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';

const otpStore = new Map();

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, env.JWT_SECRET, { expiresIn: '30d' });

export const sendOtp = async (req, res, next) => {
  try {
    const mobile = String(req.body.mobile || '').replace(/\D/g, '');
    if (mobile.length !== 10) {
      return res.status(400).json({ message: 'Valid 10-digit mobile number is required' });
    }

    const otp = String(Math.floor(1000 + Math.random() * 9000));
    otpStore.set(mobile, { otp, expiresAt: Date.now() + 5 * 60 * 1000 });

    return res.status(200).json({
      success: true,
      message: 'OTP generated (SMS gateway integration pending)',
      demoOtp: otp,
    });
  } catch (error) {
    return next(error);
  }
};

export const verifyOtp = async (req, res, next) => {
  try {
    const mobile = String(req.body.mobile || '').replace(/\D/g, '');
    const otp = String(req.body.otp || '').trim();
    const name = String(req.body.name || '').trim();

    if (mobile.length !== 10 || otp.length !== 4) {
      return res.status(400).json({ message: 'Valid 10-digit mobile and 4-digit OTP are required' });
    }

    const record = otpStore.get(mobile);
    if (!record || record.expiresAt < Date.now() || record.otp !== otp) {
      return res.status(401).json({ message: 'Invalid or expired OTP' });
    }

    otpStore.delete(mobile);

    let user = await User.findOne({ mobile });
    if (!user) {
      user = await User.create({ mobile, name, role: 'customer' });
    } else if (name && !user.name) {
      user.name = name;
      await user.save();
    }

    return res.status(200).json({
      token: signToken(user),
      user: {
        id: user._id,
        mobile: user.mobile,
        name: user.name,
        role: user.role,
        savedDeliveryDetails: user.savedDeliveryDetails || {},
        savedAddresses: user.savedAddresses,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const adminLogin = async (req, res, next) => {
  try {
    const mobile = String(req.body.mobile || '').trim();
    if (!mobile) {
      return res.status(400).json({ message: 'Admin mobile number is required' });
    }

    const adminUser = await User.findOne({ mobile, role: 'admin' });
    if (!adminUser) {
      return res.status(401).json({
        message: 'Admin account not found or admin auth integration pending',
      });
    }

    return res.status(200).json({
      token: signToken(adminUser),
      user: {
        id: adminUser._id,
        mobile: adminUser.mobile,
        name: adminUser.name,
        role: adminUser.role,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const getMe = async (req, res) => {
  return res.status(200).json({
    id: req.user._id,
    mobile: req.user.mobile,
    name: req.user.name,
    role: req.user.role,
    savedDeliveryDetails: req.user.savedDeliveryDetails || {},
    savedAddresses: req.user.savedAddresses,
  });
};

export const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (typeof req.body.name === 'string') {
      user.name = req.body.name.trim();
    }

    if (req.body.savedDeliveryDetails && typeof req.body.savedDeliveryDetails === 'object') {
      const details = req.body.savedDeliveryDetails;
      const doorNumber = String(details.doorNumber || '').trim();
      const street = String(details.street || '').trim();
      user.savedDeliveryDetails = {
        fullName: String(details.fullName || '').trim(),
        doorNumber,
        street,
        doorStreet: String(details.doorStreet || [doorNumber, street].filter(Boolean).join(', ')).trim(),
        city: String(details.city || '').trim(),
        pincode: String(details.pincode || '').trim(),
        landmark: String(details.landmark || '').trim(),
      };
      if (user.savedDeliveryDetails.fullName) {
        user.name = user.savedDeliveryDetails.fullName;
      }
    }

    if (Array.isArray(req.body.savedAddresses)) {
      user.savedAddresses = req.body.savedAddresses;
    }

    const updated = await user.save();
    return res.status(200).json({
      id: updated._id,
      mobile: updated.mobile,
      name: updated.name,
      role: updated.role,
      savedDeliveryDetails: updated.savedDeliveryDetails || {},
      savedAddresses: updated.savedAddresses,
    });
  } catch (error) {
    return next(error);
  }
};
