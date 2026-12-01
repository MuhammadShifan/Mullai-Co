import express from 'express';
import {
  createCategory,
  deleteCategory,
  getCategories,
} from '../controllers/categoryController.js';
import { adminOnly } from '../middleware/adminMiddleware.js';

const router = express.Router();

router.get('/', getCategories);
router.post('/', adminOnly, createCategory);
router.delete('/:id', adminOnly, deleteCategory);

export default router;
