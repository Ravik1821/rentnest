import express from 'express';
import { registerUser, loginUser, forgotPassword, verifyResetOtp, resetPassword, updateProfile } from '../controllers/authController.js';
import { forgotPasswordLimiter, otpLimiter, resetPasswordLimiter } from '../middleware/rateLimiter.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/forgot-password', forgotPasswordLimiter, forgotPassword);
router.post('/verify-reset-otp', otpLimiter, verifyResetOtp);
router.post('/reset-password', resetPasswordLimiter, resetPassword);
router.put('/profile', authenticate, updateProfile);

export default router;
