const express = require('express');
const router = express.Router();
const asyncHandler = require('express-async-handler');
const orderController = require('../controllers/orderController');
const { protect } = require('../middleware/auth');

router.post('/', protect, asyncHandler(orderController.createOrder));
router.get('/my-orders', protect, asyncHandler(orderController.getMyOrders));
router.get('/:id', protect, asyncHandler(orderController.getOrderById));
router.put('/:id/cancel', protect, asyncHandler(orderController.cancelOrder));
router.post('/:id/return', protect, asyncHandler(orderController.requestReturn));

module.exports = router;
