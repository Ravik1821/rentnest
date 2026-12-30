import bcrypt from 'bcrypt';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import User from '../models/User.js';

const OTP_EXPIRY_MS = 10 * 60 * 1000;
const RESET_AUTH_EXPIRY_MS = 5 * 60 * 1000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

function generateId(prefix) {
  return `${prefix}_${Math.random().toString(36).substr(2, 9)}`;
}

function generateUserId() {
  return `USR_${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
}

function generateOtp() {
  return crypto.randomInt(100000, 999999).toString();
}

async function getTransporter() {
  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASSWORD;
  const from = process.env.MAIL_FROM;

  if (!host || !port || !user || !pass || !from) {
    console.warn('SMTP configuration is incomplete. Email sending is disabled.');
    return null;
  }

  return nodemailer.createTransport({
    host,
    port: Number(port),
    secure: Number(port) === 465,
    auth: { user, pass }
  });
}

async function sendOtpEmail(email, otp) {
  const transporter = await getTransporter();
  if (!transporter) {
    console.warn(`OTP email for ${email} not sent - SMTP not configured.`);
    return true;
  }

  const from = process.env.MAIL_FROM || 'RentNest <no-reply@rentnest.com>';

  await transporter.sendMail({
    from,
    to: email,
    subject: 'RentNest Password Reset OTP',
    text: `Hello,

Your RentNest password reset OTP is:

${otp}

This OTP is valid for 10 minutes.

If you did not request a password reset, please ignore this email.

Regards,
RentNest`
  });

  return true;
}

export const registerUser = async (req, res) => {
  try {
    const { name, email, password, role, phone } = req.body;

    if (!name || !email || !password || !role || !phone) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (role !== 'Customer' && role !== 'Owner') {
      return res.status(400).json({ message: "Invalid role. Only Customer and Owner are allowed." });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists with this email" });
    }

    const userId = generateUserId();

    const newUser = await User.create({
      _id: generateId('u'),
      userId,
      name,
      email,
      password,
      role,
      phone
    });

    const { password: _, ...userWithoutPassword } = newUser.toObject();

    const token = jwt.sign(
      { userId: newUser.userId, name: newUser.name, role: newUser.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(201).json({
      message: "Registration successful!",
      user: userWithoutPassword,
      token
    });
  } catch (error) {
    console.error("Register Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.role !== 'Admin') {
      if (user.loginBlockedUntil && new Date(user.loginBlockedUntil) > new Date()) {
        const remainingMs = new Date(user.loginBlockedUntil).getTime() - Date.now();
        const remainingMinutes = Math.ceil(remainingMs / (60 * 1000));
        return res.status(403).json({
          message: `Too many failed login attempts. Your account is temporarily locked. Please try again in ${remainingMinutes} minute${remainingMinutes !== 1 ? 's' : ''}.`
        });
      }

      if (user.loginBlockedUntil && new Date(user.loginBlockedUntil) <= new Date()) {
        user.failedLoginAttempts = 0;
        user.loginBlockedUntil = null;
      }
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      if (user.role !== 'Admin') {
        user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
        if (user.failedLoginAttempts >= 3) {
          user.loginBlockedUntil = new Date(Date.now() + 15 * 60 * 1000);
        }
        await user.save();

        if (user.failedLoginAttempts >= 3) {
          return res.status(403).json({
            message: "Too many failed login attempts. Your account is temporarily locked. Please try again in 15 minutes."
          });
        }
      }

      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (user.role !== 'Admin') {
      user.failedLoginAttempts = 0;
      user.loginBlockedUntil = null;
      await user.save();
    }

    const { password: _, ...userWithoutPassword } = user.toObject();

    const token = jwt.sign(
      { userId: user.userId, name: user.name, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(200).json({
      message: "Login successful!",
      user: userWithoutPassword,
      token
    });
  } catch (error) {
    console.error("Login Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const user = await User.findOne({ email });

    if (!user || user.role === 'Admin') {
      return res.status(200).json({
        message: "If an account exists for this email, a password reset OTP has been sent."
      });
    }

    const otp = generateOtp();
    const otpHash = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);

    user.passwordResetOtp = otpHash;
    user.passwordResetOtpExpires = expiresAt;
    await user.save();

    try {
      await sendOtpEmail(email, otp);
    } catch (emailError) {
      console.error('Failed to send OTP email:', emailError);
    }

    return res.status(200).json({
      message: "If an account exists for this email, a password reset OTP has been sent."
    });
  } catch (error) {
    console.error("Forgot Password Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export const verifyResetOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ message: "Email and OTP are required" });
    }

    const user = await User.findOne({ email });
    if (!user || user.role === 'Admin') {
      return res.status(400).json({ message: "Invalid OTP." });
    }

    if (!user.passwordResetOtp || !user.passwordResetOtpExpires) {
      return res.status(400).json({ message: "OTP not found. Please request a new OTP." });
    }

    if (new Date() > user.passwordResetOtpExpires) {
      await User.findByIdAndUpdate(user._id, {
        $unset: { passwordResetOtp: '', passwordResetOtpExpires: '' }
      });
      return res.status(400).json({ message: "OTP expired. Please request a new one." });
    }

    const isValid = await bcrypt.compare(otp, user.passwordResetOtp);
    if (!isValid) {
      return res.status(400).json({ message: "Invalid OTP." });
    }

    const resetAuthToken = crypto.randomBytes(32).toString('hex');
    const resetAuthTokenHash = await bcrypt.hash(resetAuthToken, 10);
    const resetAuthExpires = new Date(Date.now() + RESET_AUTH_EXPIRY_MS);

    await User.findByIdAndUpdate(user._id, {
      resetPasswordToken: resetAuthTokenHash,
      resetPasswordExpires: resetAuthExpires,
      $unset: { passwordResetOtp: '', passwordResetOtpExpires: '' }
    });

    return res.status(200).json({
      message: "OTP verified successfully",
      resetToken: resetAuthToken,
      email: user.email
    });
  } catch (error) {
    console.error("Verify OTP Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { resetToken, password } = req.body;

    if (!resetToken || !password) {
      return res.status(400).json({ message: "Reset token and new password are required" });
    }

    const users = await User.find({ resetPasswordExpires: { $gt: new Date() } });

    let matchedUser = null;
    for (const user of users) {
      if (user.resetPasswordToken) {
        const isMatch = await bcrypt.compare(resetToken, user.resetPasswordToken);
        if (isMatch) {
          matchedUser = user;
          break;
        }
      }
    }

    if (!matchedUser) {
      return res.status(400).json({ message: "Invalid or expired reset session." });
    }

    if (matchedUser.role === 'Admin') {
      await User.findByIdAndUpdate(matchedUser._id, {
        $unset: { resetPasswordToken: '', resetPasswordExpires: '' }
      });
      return res.status(400).json({ message: "Invalid or expired reset session." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await User.findByIdAndUpdate(matchedUser._id, {
      password: hashedPassword,
      $unset: { resetPasswordToken: '', resetPasswordExpires: '' }
    });

    return res.status(200).json({
      message: "Password reset successful"
    });
  } catch (error) {
    console.error("Reset Password Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { name, phone, email } = req.body;
    const requestingUserId = req.user?.userId;

    if (!requestingUserId) {
      return res.status(401).json({ message: "Unauthorized." });
    }

    const user = await User.findOne({ userId: requestingUserId });
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const allowedFields = {};
    if (name !== undefined) {
      const trimmedName = String(name).trim();
      if (!trimmedName) {
        return res.status(400).json({ message: "Name cannot be empty." });
      }
      if (trimmedName.length > 100) {
        return res.status(400).json({ message: "Name is too long." });
      }
      allowedFields.name = trimmedName;
    }

    if (phone !== undefined) {
      const trimmedPhone = String(phone).trim();
      if (!trimmedPhone) {
        return res.status(400).json({ message: "Phone number cannot be empty." });
      }
      allowedFields.phone = trimmedPhone;
    }

    if (email !== undefined) {
      const trimmedEmail = String(email).trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedEmail)) {
        return res.status(400).json({ message: "Invalid email format." });
      }
      const existingUser = await User.findOne({ email: trimmedEmail });
      if (existingUser && existingUser.userId !== requestingUserId) {
        return res.status(400).json({ message: "Email is already in use by another account." });
      }
      allowedFields.email = trimmedEmail;
    }

    if (Object.keys(allowedFields).length === 0) {
      return res.status(400).json({ message: "No valid fields to update." });
    }

    const updatedUser = await User.findOneAndUpdate(
      { userId: requestingUserId },
      allowedFields,
      { new: true }
    );

    const { password: _, ...userWithoutPassword } = updatedUser.toObject();

    return res.status(200).json({
      message: "Profile updated successfully!",
      user: userWithoutPassword
    });
  } catch (error) {
    console.error("Update Profile Error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};
