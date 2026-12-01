import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { initAdmin } from './config/initAdmin.js';
import Category from './models/Category.js';
import { errorHandler, notFound } from './middleware/errorMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import adminAuthRoutes from './routes/adminAuthRoutes.js';
import productRoutes from './routes/productRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import uploadedListRoutes from './routes/uploadedListRoutes.js';
import orderRoutes from './routes/orderRoutes.js';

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

  const app = express();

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
  app.use('/api/admin', adminAuthRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/uploaded-lists', uploadedListRoutes);
  app.use('/api/orders', orderRoutes);

  app.use(notFound);
  app.use(errorHandler);

  app.listen(env.PORT, () => {
    console.log(`Mullai & Co API server running on port ${env.PORT}`);
  });
};

startServer();
