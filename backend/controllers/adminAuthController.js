import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';
import { env } from '../config/env.js';

const signAdminToken = (admin) =>
  jwt.sign({ id: admin._id, email: admin.email, role: 'admin' }, env.JWT_SECRET, {
    expiresIn: '7d',
  });

export const loginAdmin = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').toLowerCase().trim();
    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const admin = await Admin.findOne({ email });
    if (!admin) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    return res.status(200).json({
      token: signAdminToken(admin),
      admin: {
        id: admin._id,
        email: admin.email,
        role: 'admin',
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const getAdminMe = async (req, res) => {
  return res.status(200).json({
    id: req.admin._id,
    email: req.admin.email,
    role: 'admin',
  });
};

export const changeAdminPassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res
        .status(400)
        .json({ message: 'Current password, new password, and confirmation are required' });
    }

    if (String(newPassword).length < 8) {
      return res
        .status(400)
        .json({ message: 'New password must be at least 8 characters long' });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: 'New password and confirm password do not match' });
    }

    const admin = await Admin.findById(req.admin._id);
    if (!admin) {
      return res.status(404).json({ message: 'Admin account not found' });
    }

    const isMatch = await bcrypt.compare(String(currentPassword), admin.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    admin.password = await bcrypt.hash(String(newPassword), 12);
    await admin.save();

    return res.status(200).json({ message: 'Password updated successfully' });
  } catch (error) {
    return next(error);
  }
};

