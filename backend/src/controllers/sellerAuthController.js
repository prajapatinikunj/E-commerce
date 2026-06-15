const asyncHandler = require('express-async-handler');
const Seller = require('../models/Seller');
const SellerApplication = require('../models/SellerApplication');
const { AppError } = require('../middleware/errorHandler');
const createSendToken = require('../utils/sendToken');

exports.register = asyncHandler(async (req, res, next) => {
  const { name, email, phone, password } = req.body;
  const normalizedEmail = email.toLowerCase().trim();

  const exists = await Seller.findOne({ email: normalizedEmail });
  if (exists) return next(new AppError('Email already registered', 400));

  let seller;
  try {
    seller = await Seller.create({
      name,
      email: normalizedEmail,
      phone,
      password,
      isApprovedSeller: false,
      emailVerified: true,
    });
  } catch (err) {
    if (err?.code === 11000) return next(new AppError('Email already registered', 400));
    throw err;
  }

  await SellerApplication.findOneAndUpdate(
    { sellerId: seller._id },
    {
      $setOnInsert: {
        sellerId: seller._id,
        status: 'draft',
        step1: { name, email: normalizedEmail, mobileNumber: phone },
      },
    },
    { upsert: true, new: true }
  );

  // Allow seller to continue onboarding immediately
  await createSendToken(seller, 201, res, { kind: 'seller' });
});

exports.login = asyncHandler(async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = (email || '').toLowerCase().trim();

    const seller = await Seller.findOne({ email: normalizedEmail }).select('+password');
    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Email not registered. Please sign up first.',
      });
    }

    const ok = await seller.comparePassword(password);
    if (!ok) {
      return res.status(401).json({
        success: false,
        message: 'Incorrect password',
      });
    }

    if (seller.isBlocked) {
      return next(new AppError('Your account has been blocked. Please contact support.', 403));
    }

    if (!seller.isApprovedSeller) {
      return next(new AppError('Your account is not approved by admin yet.', 403));
    }

    await createSendToken(seller, 200, res, { kind: 'seller' });
  } catch (err) {
    return next(err);
  }
});

