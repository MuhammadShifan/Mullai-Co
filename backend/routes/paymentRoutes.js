import express from 'express';
import {
  getPaymentStatus,
  handleBankAlertWebhook,
  initiatePaymentSession,
  updateSelectedPaymentApp,
} from '../controllers/paymentController.js';

const router = express.Router();

router.post('/initiate', initiatePaymentSession);
router.patch('/:paymentRefCode/app', updateSelectedPaymentApp);
router.get('/status/:paymentRefCode', getPaymentStatus);
router.post('/webhook/bank-alert', handleBankAlertWebhook);

export default router;

