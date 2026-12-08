import express from 'express';
import { getPublicUpiSettings } from '../controllers/paymentController.js';

const router = express.Router();

router.get('/upi', getPublicUpiSettings);

export default router;

