import express from 'express';
import { getMyReports, getMyReport } from '../controllers/reportController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.get('/my', authenticate, getMyReports);
router.get('/:id', authenticate, getMyReport);

export default router;
