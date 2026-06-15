const express = require('express');
const router = express.Router();
const asyncHandler = require('express-async-handler');
const wishlistController = require('../controllers/wishlistController');
const { protect } = require('../middleware/auth');

router.get('/', protect, asyncHandler(wishlistController.getWishlist));
router.post('/', protect, asyncHandler(wishlistController.addToWishlist));
router.delete('/:productId', protect, asyncHandler(wishlistController.removeFromWishlist));

module.exports = router;
