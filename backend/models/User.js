import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

const userSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  userId: { type: String, unique: true, required: true, index: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['Customer', 'Owner', 'Admin'], default: 'Customer' },
  phone: { type: String, required: true },
  passwordResetOtp: { type: String },
  passwordResetOtpExpires: { type: Date },
  resetPasswordToken: { type: String },
  resetPasswordExpires: { type: Date },
  failedLoginAttempts: { type: Number, default: 0 },
  loginBlockedUntil: { type: Date, default: null }
}, { timestamps: true, _id: 'String' });

function generateUserId() {
  return `USR_${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
}

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.pre('validate', async function (next) {
  if (!this.userId) {
    this.userId = generateUserId();
  }
  next();
});

userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', userSchema);

export default User;
