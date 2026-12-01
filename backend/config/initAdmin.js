import bcrypt from 'bcryptjs';
import Admin from '../models/Admin.js';
import { env } from './env.js';

export const initAdmin = async () => {
  const adminEmail = env.ADMIN_EMAIL.toLowerCase().trim();
  const existing = await Admin.findOne({ email: adminEmail });

  if (!existing) {
    const hashedPassword = await bcrypt.hash(env.ADMIN_INITIAL_PASSWORD, 12);
    await Admin.create({
      email: adminEmail,
      password: hashedPassword,
    });
    console.log('Initial admin account created.');
  }
};

