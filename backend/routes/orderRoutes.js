import express from 'express';
import {
  approveOrderPayment,
  createOrder,
  getAllOrders,
  getMyOrders,
  getRecentOrdersTicker,
  rejectOrderPayment,
  resubmitOrderUtr,
  updateOrderStatus,
  verifyHandoverOtp,
} from '../controllers/orderController.js';
import { optionalAuth, protect } from '../middleware/authMiddleware.js';
import { adminOnly } from '../middleware/adminMiddleware.js';
import { uploadImage } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.post('/', optionalAuth, uploadImage.single('paymentScreenshot'), createOrder);
router.post('/verify-otp', adminOnly, verifyHandoverOtp);
router.get('/recent-ticker', getRecentOrdersTicker);
router.get('/recent-activity', getRecentOrdersTicker);
router.get('/my-orders', protect, getMyOrders);
router.get('/', adminOnly, getAllOrders);
router.post('/:id/approve-payment', adminOnly, approveOrderPayment);
router.post('/:id/reject-payment', adminOnly, rejectOrderPayment);
router.post('/:id/resubmit-utr', protect, uploadImage.single('paymentScreenshot'), resubmitOrderUtr);
router.patch('/:id', adminOnly, updateOrderStatus);

export default router;
