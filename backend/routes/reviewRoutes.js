import express from 'express';
import {
  updateReview,
  deleteReview,
  reportReview
} from '../controllers/reviewController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Review-scoped actions. The property-scoped collection endpoints
// (GET/POST /api/properties/:id/reviews) live in propertyRoutes, next to the
// other nested property endpoints.
router.put('/:reviewId', authenticate, updateReview);
router.delete('/:reviewId', authenticate, deleteReview);
router.post('/:reviewId/report', authenticate, reportReview);

export default router;
