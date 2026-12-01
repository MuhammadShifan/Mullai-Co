import express from 'express';
import {
  createOrder,
  getAllOrders,
  getMyOrders,
  getRecentOrdersTicker,
  updateOrderStatus,
} from '../controllers/orderController.js';
import { optionalAuth, protect } from '../middleware/authMiddleware.js';
import { adminOnly } from '../middleware/adminMiddleware.js';

const router = express.Router();

router.post('/', optionalAuth, createOrder);
router.get('/recent-ticker', getRecentOrdersTicker);
router.get('/my-orders', protect, getMyOrders);
router.get('/', adminOnly, getAllOrders);
router.patch('/:id', adminOnly, updateOrderStatus);

export default router;
