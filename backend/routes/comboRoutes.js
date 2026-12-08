import express from 'express';
import {
  createCombo,
  deleteCombo,
  getCombos,
  reorderCombos,
  toggleComboStatus,
  updateCombo,
} from '../controllers/comboController.js';
import { adminOnly } from '../middleware/adminMiddleware.js';
import { uploadImage } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.get('/', getCombos);
router.post('/', adminOnly, uploadImage.single('imageFile'), createCombo);
router.put('/reorder', adminOnly, reorderCombos);
router.put('/:id', adminOnly, uploadImage.single('imageFile'), updateCombo);
router.patch('/:id/toggle', adminOnly, toggleComboStatus);
router.delete('/:id', adminOnly, deleteCombo);

export default router;

