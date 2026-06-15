const express = require('express');
const router = express.Router();
const asyncHandler = require('express-async-handler');
const receiptController = require('../controllers/receiptController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/history', asyncHandler(receiptController.getReceiptHistory));
router.get('/user', asyncHandler(receiptController.getReceiptHistory));
router.get('/order/:orderId', asyncHandler(receiptController.getReceiptByOrderId));

module.exports = router;
