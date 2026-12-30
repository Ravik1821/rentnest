import express from 'express';
import {
  addProperty,
  getAllProperties,
  getSingleProperty,
  getManagedProperty,
  updateProperty,
  deleteProperty,
  searchProperties
} from '../controllers/propertyController.js';
import { getPropertyReviews, createReview } from '../controllers/reviewController.js';
import { uploadPropertyImages, validateImageUpload, validateImageUpdate } from '../middleware/upload.js';
import { authenticate, optionalAuthenticate } from '../middleware/auth.js';

const router = express.Router();

router.post('/add', authenticate, uploadPropertyImages, validateImageUpload, addProperty);
router.get('/all', getAllProperties);
router.get('/search', searchProperties);
router.get('/:id/manage', authenticate, getManagedProperty);
// Reviews are readable by guests; a signed-in visitor additionally receives
// their own review flagged with isMine.
router.get('/:id/reviews', optionalAuthenticate, getPropertyReviews);
router.post('/:id/reviews', authenticate, createReview);
router.get('/:id', getSingleProperty);
router.put('/:id', authenticate, uploadPropertyImages, validateImageUpdate, updateProperty);
router.post('/:id/delete', authenticate, deleteProperty);

export default router;
