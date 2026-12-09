import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import compression from 'compression';
import cors from 'cors';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { initAdmin } from './config/initAdmin.js';
import Category from './models/Category.js';
import Product from './models/Product.js';
import Combo from './models/Combo.js';
import { stripEmojis } from './utils/sanitizeText.js';
import { errorHandler, notFound } from './middleware/errorMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import adminAuthRoutes from './routes/adminAuthRoutes.js';
import productRoutes from './routes/productRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import uploadedListRoutes from './routes/uploadedListRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import comboRoutes from './routes/comboRoutes.js';
import { protect } from './middleware/authMiddleware.js';
import { updateProfile } from './controllers/authController.js';
import paymentRoutes from './routes/paymentRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const startServer = async () => {
  await connectDB();
  await initAdmin();

  try {
    await Category.collection.dropIndex('name_1');
  } catch {
    // Ignore if stale index does not exist
  }

  // One-time safe cleanup: strip stray emojis from existing Product & Combo Tamil fields
  try {
    const productsToClean = await Product.find({
      tamilName: { $exists: true, $ne: '' },
    })
      .select('tamilName')
      .lean();
    for (const p of productsToClean) {
      const cleaned = stripEmojis(p.tamilName);
      if (cleaned !== p.tamilName) {
        await Product.updateOne({ _id: p._id }, { $set: { tamilName: cleaned } });
      }
    }

    const combosToClean = await Combo.find().select('tamilTitle items').lean();
    for (const c of combosToClean) {
      const cleanedTitle = stripEmojis(c.tamilTitle || '');
      let changed = cleanedTitle !== (c.tamilTitle || '');
      const cleanedItems = (c.items || []).map((it) => {
        const cleanedTa = stripEmojis(it.tamilName || '');
        if (cleanedTa !== (it.tamilName || '')) changed = true;
        return { ...it, tamilName: cleanedTa };
      });
      if (changed) {
        await Combo.updateOne(
          { _id: c._id },
          { $set: { tamilTitle: cleanedTitle, items: cleanedItems } }
        );
      }
    }
  } catch (cleanupErr) {
    console.warn('[Emoji Cleanup Warning]:', cleanupErr?.message || cleanupErr);
  }

  const app = express();
  app.use(compression());

  const allowedOrigins = Array.from(
    new Set([
      'http://localhost:5173',
      'https://mullai-co.vercel.app',
      env.CLIENT_URL.replace(/\/+$/, ''),
    ])
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin.replace(/\/+$/, ''))) {
          return callback(null, true);
        }
        return callback(new Error(`CORS blocked for origin: ${origin}`));
      },
      credentials: true,
    })
  );
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

  app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'ok', store: 'Mullai & Co' });
  });

  app.use('/api/auth', authRoutes);
  app.put('/api/users/profile', protect, updateProfile);
  app.use('/api/admin', adminAuthRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/uploaded-lists', uploadedListRoutes);
  app.use('/api/grocery-lists', uploadedListRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/chat', chatRoutes);
  app.use('/api/combos', comboRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/settings', settingsRoutes);

  app.use(notFound);
  app.use(errorHandler);

  app.listen(env.PORT, () => {
    console.log(`Mullai & Co API server running on port ${env.PORT}`);
  });
};

startServer();
