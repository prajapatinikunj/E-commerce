const crypto = require('crypto');
const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const Seller = require('../models/Seller');
const SellerApplication = require('../models/SellerApplication');
const { AppError } = require('../middleware/errorHandler');
const createSendToken = require('../utils/sendToken');
const { generateAccessToken, verifyRefreshToken } = require('../utils/tokenUtils');
const logger = require('../utils/logger');

exports.register = asyncHandler(async (req, res, next) => {
  const { name, email, password, phone } = req.body;
  const normalizedEmail = email.toLowerCase().trim();

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    return next(new AppError('Email already registered', 400));
  }

  let user;
  try {
    user = await User.create({
      name,
      email: normalizedEmail,
      password,
      role: 'user',
      phone,
    });
  } catch (err) {
    if (err?.code === 11000) return next(new AppError('Email already registered', 400));
    throw err;
  }

  user.emailVerified = true;
  await user.save({ validateBeforeSave: false });
  createSendToken(user, 201, res);
});

exports.registerUser = exports.register;

exports.login = asyncHandler(async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = (email || '').toLowerCase().trim();

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Email not registered. Please sign up first.',
      });
    }

    const ok = await user.comparePassword(password);
    if (!ok) {
      return res.status(401).json({
        success: false,
        message: 'Incorrect password',
      });
    }

    if (user.isBlocked) {
      return next(new AppError('Your account has been blocked. Please contact support.', 403));
    }

    createSendToken(user, 200, res);
  } catch (err) {
    return next(err);
  }
});

exports.logout = asyncHandler(async (req, res) => {
  if (req.user) {
    await User.findByIdAndUpdate(req.user.id, { refreshToken: null });
  }
  res.cookie('refreshToken', '', { maxAge: 0 });
  res.status(200).json({ success: true, message: 'Logged out successfully' });
});

exports.refresh = asyncHandler(async (req, res, next) => {
  const token = req.cookies?.refreshToken || req.body?.refreshToken;
  if (!token) return next(new AppError('Refresh token required', 401));

  try {
    const decoded = verifyRefreshToken(token);
    const kind = decoded.kind === 'seller' ? 'seller' : 'user';
    const account = kind === 'seller' ? await Seller.findById(decoded.id) : await User.findById(decoded.id);
    if (!account || account.refreshToken !== token) {
      return next(new AppError('Invalid refresh token', 401));
    }
    const accessToken = generateAccessToken(account._id, kind);
    res.json({
      success: true,
      accessToken,
      expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    });
  } catch (err) {
    return next(new AppError('Invalid or expired refresh token', 401));
  }
});

exports.forgotPassword = asyncHandler(async (req, res, next) => {
  const user = await User.findOne({ email: req.body.email.toLowerCase().trim() });
  if (!user) {
    return res.status(200).json({ success: true, message: 'If email exists, reset link will be sent.' });
  }
  const resetToken = crypto.randomBytes(32).toString('hex');
  user.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
  user.passwordResetExpires = Date.now() + 10 * 60 * 1000;
  await user.save({ validateBeforeSave: false });
  logger.info(`Password reset token (mock): ${resetToken} for ${user.email}`);
  res.status(200).json({
    success: true,
    message: 'If email exists, reset link will be sent.',
    resetToken: process.env.NODE_ENV === 'development' ? resetToken : undefined,
  });
});

exports.resetPassword = asyncHandler(async (req, res, next) => {
  const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');
  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
  }).select('+password');
  if (!user) return next(new AppError('Invalid or expired token', 400));
  user.password = req.body.password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();
  createSendToken(user, 200, res);
});

exports.verifyEmail = asyncHandler(async (req, res, next) => {
  const user = await User.findOne({
    emailVerifyToken: req.params.token,
    emailVerifyExpires: { $gt: Date.now() },
  });
  if (!user) return next(new AppError('Invalid or expired verification token', 400));
  user.emailVerified = true;
  user.emailVerifyToken = undefined;
  user.emailVerifyExpires = undefined;
  await user.save({ validateBeforeSave: false });
  res.status(200).json({ success: true, message: 'Email verified successfully' });
});
