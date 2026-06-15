const Review = require('../models/Review');
const Order = require('../models/Order');
const { AppError } = require('../middleware/errorHandler');

exports.createReview = async (req, res, next) => {
  const { productId, rating, comment } = req.body;
  const existing = await Review.findOne({ productId, userId: req.user.id });
  if (existing) return next(new AppError('You have already reviewed this product', 400));
  const purchased = await Order.findOne({
    userId: req.user.id,
    'orderItems.productId': productId,
    orderStatus: 'delivered',
  });
  const review = await Review.create({
    productId,
    userId: req.user.id,
    rating,
    comment: comment || '',
  });
  res.status(201).json({ success: true, data: review });
};

exports.getProductReviews = async (req, res, next) => {
  const reviews = await Review.find({ productId: req.params.productId })
    .populate('userId', 'name profileImage')
    .sort('-createdAt');
  res.status(200).json({ success: true, data: reviews });
};

exports.updateReview = async (req, res, next) => {
  const review = await Review.findOne({ _id: req.params.id, userId: req.user.id });
  if (!review) return next(new AppError('Review not found', 404));
  review.rating = req.body.rating ?? review.rating;
  review.comment = req.body.comment ?? review.comment;
  await review.save();
  res.status(200).json({ success: true, data: review });
};

exports.deleteReview = async (req, res, next) => {
  const review = await Review.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
  if (!review) return next(new AppError('Review not found', 404));
  res.status(200).json({ success: true, message: 'Review deleted' });
};
