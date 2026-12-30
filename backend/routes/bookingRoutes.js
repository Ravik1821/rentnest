import express from 'express';
import {
  bookVisit,
  getCustomerBookings,
  getOwnerBookingRequests,
  updateBookingStatus
} from '../controllers/bookingController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.post('/book', authenticate, bookVisit);
router.get('/customer/:customerId', authenticate, getCustomerBookings);
router.get('/owner/:ownerId', authenticate, getOwnerBookingRequests);
router.put('/:id/status', authenticate, updateBookingStatus);

export default router;
