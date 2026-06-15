const express = require('express');
const router = express.Router();
const asyncHandler = require('express-async-handler');
const paymentController = require('../controllers/paymentController');
const { protect } = require('../middleware/auth');

router.post('/create', protect, asyncHandler(paymentController.createPayment));
router.post('/initiate', protect, asyncHandler(paymentController.initiatePayment));
router.post('/confirm', protect, asyncHandler(paymentController.confirmPayment));

router.post('/qr/initiate', protect, asyncHandler(paymentController.initiatePayment));
router.post('/qr/confirm', protect, asyncHandler(paymentController.confirmPayment));

router.get('/:id', protect, asyncHandler(paymentController.getPaymentById));

module.exports = router;
