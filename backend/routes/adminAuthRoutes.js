import express from 'express';
import {
  changeAdminPassword,
  getAdminMe,
  loginAdmin,
} from '../controllers/adminAuthController.js';
import {
  confirmAdminPayment,
  getAdminPaymentLogs,
  updateAdminUpiSettings,
} from '../controllers/paymentController.js';
import { adminOnly } from '../middleware/adminMiddleware.js';

const router = express.Router();

router.post('/login', loginAdmin);
router.get('/me', adminOnly, getAdminMe);
router.put('/change-password', adminOnly, changeAdminPassword);
router.put('/settings/upi', adminOnly, updateAdminUpiSettings);
router.get('/payments', adminOnly, getAdminPaymentLogs);
router.post('/payments/:paymentRefCode/confirm', adminOnly, confirmAdminPayment);

export default router;

