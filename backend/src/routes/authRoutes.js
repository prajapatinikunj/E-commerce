const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const oauthController = require('../controllers/oauthController');
const sellerAuthController = require('../controllers/sellerAuthController');
const { protect } = require('../middleware/auth');
const Joi = require('joi');
const { validate } = require('../middleware/validate');

const registerSchema = Joi.object({
  name: Joi.string().min(3).max(50).required(),
  email: Joi.string().email().required(),
  phone: Joi.string()
    .pattern(/^\d{10}$/)
    .required(),
  password: Joi.string().min(6).required(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

const resetSchema = Joi.object({
  password: Joi.string().min(6).required(),
});

// ── Manual Auth ────────────────────────────────────────────────
router.post('/register-user', validate(registerSchema), authController.registerUser);
router.post('/register-seller', validate(registerSchema), sellerAuthController.register);
router.post('/register', validate(registerSchema), authController.registerUser);
router.post('/login', validate(loginSchema), authController.login);
router.post('/logout', protect, authController.logout);
router.post('/refresh', authController.refresh);
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password/:token', validate(resetSchema), authController.resetPassword);
router.get('/verify-email/:token', authController.verifyEmail);

// ── Social OAuth ───────────────────────────────────────────────
// Google: Frontend sends Google ID token (credential from Google Identity Services)
router.post('/google/verify', oauthController.googleVerify);

// Facebook: Frontend sends Facebook access token (from Facebook JS SDK)
router.post('/facebook/verify', oauthController.facebookVerify);

module.exports = router;
