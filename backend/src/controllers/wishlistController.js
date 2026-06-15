const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');
const { AppError } = require('../middleware/errorHandler');

const getOrCreateWishlist = async (userId) => {
  let wishlist = await Wishlist.findOne({ userId });
  if (!wishlist) wishlist = await Wishlist.create({ userId, productIds: [] });
  return wishlist;
};

exports.getWishlist = async (req, res, next) => {
  const wishlist = await getOrCreateWishlist(req.user.id);
  const products = await Product.find({ _id: { $in: wishlist.productIds }, isApproved: true });
  res.status(200).json({ success: true, data: products });
};

exports.addToWishlist = async (req, res, next) => {
  const { productId } = req.body;
  const product = await Product.findById(productId);
  if (!product) return next(new AppError('Product not found', 404));
  const wishlist = await getOrCreateWishlist(req.user.id);
  if (wishlist.productIds.some((id) => id.toString() === productId)) {
    return res.status(200).json({ success: true, data: wishlist, message: 'Already in wishlist' });
  }
  wishlist.productIds.push(productId);
  await wishlist.save();
  res.status(200).json({ success: true, data: wishlist });
};

exports.removeFromWishlist = async (req, res, next) => {
  const wishlist = await getOrCreateWishlist(req.user.id);
  wishlist.productIds = wishlist.productIds.filter((id) => id.toString() !== req.params.productId);
  await wishlist.save();
  res.status(200).json({ success: true, data: wishlist });
};
