import express from 'express';
import {
  approveListPayment,
  createUploadedList,
  deleteUploadedList,
  getUploadedListById,
  getUploadedListHistory,
  getUploadedLists,
  initiateListPayment,
  payUploadedList,
  rejectListPayment,
  sendListOtp,
  updateUploadedList,
  verifyListOtpById,
  verifyUploadedListOtp,
} from '../controllers/uploadedListController.js';
import { uploadImage } from '../middleware/uploadMiddleware.js';
import { protect } from '../middleware/authMiddleware.js';
import { adminOnly } from '../middleware/adminMiddleware.js';

const router = express.Router();

router.post('/', uploadImage.single('listImage'), createUploadedList);
router.post('/verify-otp', adminOnly, verifyUploadedListOtp);
router.get('/history', protect, getUploadedListHistory);
router.get('/', adminOnly, getUploadedLists);
router.get('/:id', getUploadedListById);
router.post('/:id/initiate-payment', initiateListPayment);
router.post('/:id/pay', uploadImage.single('paymentScreenshot'), payUploadedList);
router.post('/:id/approve-payment', adminOnly, approveListPayment);
router.post('/:id/reject-payment', adminOnly, rejectListPayment);
router.post('/:id/send-otp', adminOnly, sendListOtp);
router.post('/:id/verify-otp', adminOnly, verifyListOtpById);
router.patch('/:id', adminOnly, updateUploadedList);
router.delete('/:id', adminOnly, deleteUploadedList);

export default router;
