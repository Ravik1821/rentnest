import express from 'express';
import {
  getAdminStats,
  getAllUsers,
  deleteUser,
  getAllPropertiesAdmin,
  deletePropertyAdmin,
  approveProperty,
  rejectProperty,
  unlockUser,
  cleanupOrphanProperties,
  getReports,
  getReportById,
  updateReportStatus,
  getAdminReviews,
  deleteReviewAdmin
} from '../controllers/adminController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.get('/stats', authenticate, authorize(['Admin']), getAdminStats);
router.get('/users', authenticate, authorize(['Admin']), getAllUsers);
router.delete('/user/:id', authenticate, authorize(['Admin']), deleteUser);
router.patch('/user/:id/unlock', authenticate, authorize(['Admin']), unlockUser);
router.get('/properties', authenticate, authorize(['Admin']), getAllPropertiesAdmin);
router.patch('/properties/:id/approve', authenticate, authorize(['Admin']), approveProperty);
router.patch('/properties/:id/reject', authenticate, authorize(['Admin']), rejectProperty);
router.delete('/property/:id', authenticate, authorize(['Admin']), deletePropertyAdmin);
router.post('/cleanup-orphans', authenticate, authorize(['Admin']), cleanupOrphanProperties);
router.get('/reports', authenticate, authorize(['Admin']), getReports);
router.get('/reports/:id', authenticate, authorize(['Admin']), getReportById);
router.patch('/reports/:id', authenticate, authorize(['Admin']), updateReportStatus);
// Review moderation: list every review (optionally only flagged or reported
// ones) and remove an inappropriate review.
router.get('/reviews', authenticate, authorize(['Admin']), getAdminReviews);
router.delete('/review/:id', authenticate, authorize(['Admin']), deleteReviewAdmin);

export default router;
