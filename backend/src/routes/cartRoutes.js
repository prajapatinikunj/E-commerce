const express = require('express');
const router = express.Router();
const asyncHandler = require('express-async-handler');
const cartController = require('../controllers/cartController');
const { protect } = require('../middleware/auth');

router.get('/', protect, asyncHandler(cartController.getCart));
router.post('/', protect, asyncHandler(cartController.addToCart));
router.put('/:itemId', protect, asyncHandler(cartController.updateCartItem));
router.delete('/:itemId', protect, asyncHandler(cartController.removeFromCart));
router.delete('/', protect, asyncHandler(cartController.clearCart));

module.exports = router;
