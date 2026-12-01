import express from 'express';
import {
  createProduct,
  deleteProduct,
  getProductBySlug,
  getProducts,
  updateProduct,
} from '../controllers/productController.js';
import { adminOnly } from '../middleware/adminMiddleware.js';
import { uploadImage } from '../middleware/uploadMiddleware.js';

const router = express.Router();

const productUpload = uploadImage.fields([
  { name: 'image1', maxCount: 1 },
  { name: 'image2', maxCount: 1 },
]);

router.get('/', getProducts);
router.get('/:slug', getProductBySlug);
router.post('/', adminOnly, productUpload, createProduct);
router.put('/:id', adminOnly, productUpload, updateProduct);
router.delete('/:id', adminOnly, deleteProduct);

export default router;
