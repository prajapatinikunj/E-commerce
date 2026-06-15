const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { AppError } = require('../middleware/errorHandler');

const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ userId });
  if (!cart) cart = await Cart.create({ userId, items: [] });
  return cart;
};

exports.getCart = async (req, res, next) => {
  const cart = await getOrCreateCart(req.user.id);
  await cart.populate('items.productId');
  res.status(200).json({ success: true, data: cart });
};

exports.addToCart = async (req, res, next) => {
  const { productId, quantity = 1 } = req.body;
  const product = await Product.findById(productId);
  if (!product || !product.isApproved) return next(new AppError('Product not found', 404));
  if (product.stock < quantity) return next(new AppError('Insufficient stock', 400));

  let cart = await getOrCreateCart(req.user.id);
  const existing = cart.items.find((i) => i.productId.toString() === productId);
  if (existing) {
    existing.quantity += quantity;
    if (existing.quantity > product.stock) return next(new AppError('Insufficient stock', 400));
  } else {
    cart.items.push({
      productId,
      name: product.title,
      price: product.discountPrice || product.price,
      quantity,
      image: product.images?.[0]?.url || '',
    });
  }
  await cart.save();
  await cart.populate('items.productId');
  res.status(200).json({ success: true, data: cart });
};

exports.updateCartItem = async (req, res, next) => {
  const { quantity } = req.body;
  const cart = await getOrCreateCart(req.user.id);
  const item = cart.items.id(req.params.itemId);
  if (!item) return next(new AppError('Cart item not found', 404));
  const product = await Product.findById(item.productId);
  if (product.stock < quantity) return next(new AppError('Insufficient stock', 400));
  item.quantity = quantity;
  await cart.save();
  await cart.populate('items.productId');
  res.status(200).json({ success: true, data: cart });
};

exports.removeFromCart = async (req, res, next) => {
  const cart = await getOrCreateCart(req.user.id);
  cart.items = cart.items.filter((i) => i._id.toString() !== req.params.itemId);
  await cart.save();
  await cart.populate('items.productId');
  res.status(200).json({ success: true, data: cart });
};

exports.clearCart = async (req, res, next) => {
  await Cart.findOneAndUpdate({ userId: req.user.id }, { items: [] });
  res.status(200).json({ success: true, message: 'Cart cleared' });
};
