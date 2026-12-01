import express from 'express';
import {
  createUploadedList,
  deleteUploadedList,
  getUploadedListHistory,
  getUploadedLists,
  updateUploadedList,
} from '../controllers/uploadedListController.js';
import { uploadImage } from '../middleware/uploadMiddleware.js';
import { protect } from '../middleware/authMiddleware.js';
import { adminOnly } from '../middleware/adminMiddleware.js';

const router = express.Router();

router.post('/', uploadImage.single('listImage'), createUploadedList);
router.get('/history', protect, getUploadedListHistory);
router.get('/', adminOnly, getUploadedLists);
router.patch('/:id', adminOnly, updateUploadedList);
router.delete('/:id', adminOnly, deleteUploadedList);

export default router;
