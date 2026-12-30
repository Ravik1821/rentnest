import mongoose from 'mongoose';

const passwordResetOTPSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  otpHash: { type: String, required: true },
  expiresAt: { type: Date, required: true },
  attempts: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

passwordResetOTPSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const PasswordResetOTP = mongoose.model('PasswordResetOTP', passwordResetOTPSchema);

export default PasswordResetOTP;
