const express = require('express');
const router = express.Router();
const asyncHandler = require('express-async-handler');
const reviewController = require('../controllers/reviewController');
const { protect } = require('../middleware/auth');

router.post('/', protect, asyncHandler(reviewController.createReview));
router.get('/product/:productId', asyncHandler(reviewController.getProductReviews));
router.put('/:id', protect, asyncHandler(reviewController.updateReview));
router.delete('/:id', protect, asyncHandler(reviewController.deleteReview));

module.exports = router;
