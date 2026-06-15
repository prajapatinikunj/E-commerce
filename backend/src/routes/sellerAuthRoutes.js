const express = require('express');
const { body } = require('express-validator');
const sellerAuthController = require('../controllers/sellerAuthController');
const validateRequest = require('../middleware/validateRequest');

const router = express.Router();

router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 3, max: 50 }).withMessage('Name must be 3 to 50 characters'),
    body('email').trim().isEmail().withMessage('Please provide a valid email').normalizeEmail(),
    body('phone')
      .trim()
      .matches(/^\d{10}$/)
      .withMessage('Phone must be 10 digits'),
    body('password')
      .isString()
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters'),
  ],
  validateRequest,
  sellerAuthController.register
);

router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Please provide a valid email').normalizeEmail(),
    body('password').isString().notEmpty().withMessage('Password is required'),
  ],
  validateRequest,
  sellerAuthController.login
);

module.exports = router;

