const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { AppError } = require('../middleware/errorHandler');
const { normalizePaymentMethodInput } = require('../utils/orderPayment');

exports.createOrder = async (req, res, next) => {
  const mongoose = require('mongoose');
  const { shippingAddress, paymentMethod, orderItems: bodyItems } = req.body;
  
  const canonicalMethod = normalizePaymentMethodInput(paymentMethod);
  if (!canonicalMethod) {
    return next(new AppError('Invalid or missing payment method', 400));
  }

  try {
    let orderItems = bodyItems;
    let fromCart = false;

    if (!orderItems?.length) {
      fromCart = true;
      const cart = await Cart.findOne({ userId: req.user.id }).populate('items.productId');
      if (!cart || !cart.items.length) {
        return next(new AppError('Cart is empty', 400));
      }
      orderItems = cart.items.map((i) => {
        const base = i.productId.price;
        const final = i.productId.discountPrice || i.productId.price;
        const discountPerUnit = Math.max(0, base - final);
        return {
          productId: i.productId._id,
          name: i.productId.title,
          quantity: i.quantity,
          price: final,
          basePrice: base,
          discountPerUnit,
          image: i.productId.images?.[0]?.url || '',
        };
      });
    } else {
      // N+1 Optimization for explicitly provided body orderItems
      const productIds = bodyItems.map((i) => i.productId);
      const products = await Product.find({ _id: { $in: productIds } });
      const productMap = new Map(products.map((p) => [p._id.toString(), p]));

      const enrichedItems = [];
      for (const i of bodyItems) {
        const product = productMap.get(i.productId.toString());
        if (!product) {
          return next(new AppError(`Product ${i.productId} not found`, 404));
        }
        const base = product.price;
        const final = product.discountPrice || product.price;
        const discountPerUnit = Math.max(0, base - final);
        enrichedItems.push({
          productId: product._id,
          name: product.title,
          quantity: i.quantity,
          price: final,
          basePrice: base,
          discountPerUnit,
          image: product.images?.[0]?.url || '',
        });
      }
      orderItems = enrichedItems;
    }

    if (!orderItems.length) {
      return next(new AppError('No valid order items', 400));
    }

    // Pre-flight Stock Locks
    let totalPrice = 0;
    const activeProductIds = orderItems.map((i) => i.productId);
    const activeProducts = await Product.find({ _id: { $in: activeProductIds } });
    const activeMap = new Map(activeProducts.map((p) => [p._id.toString(), p]));

    for (const item of orderItems) {
      const product = activeMap.get(item.productId.toString());
      if (!product) {
        return next(new AppError(`Product ${item.productId} not found`, 404));
      }
      if (!product.isApproved) {
        return next(new AppError(`Product ${product.title} is not available right now`, 400));
      }
      if (product.stock < item.quantity) {
        return next(new AppError(`Insufficient stock for ${product.title}`, 400));
      }
      totalPrice += item.price * item.quantity;
    }

    const taxPrice = totalPrice * 0.05;
    const shippingPrice = totalPrice > 500 ? 0 : 40;
    
    const [order] = await Order.create([{
      userId: req.user.id,
      orderItems,
      shippingAddress,
      paymentMethod: canonicalMethod,
      totalPrice: totalPrice + taxPrice + shippingPrice,
      taxPrice,
      shippingPrice,
    }]);

    if (fromCart) {
      await Cart.findOneAndUpdate({ userId: req.user.id }, { items: [] });
    }

    for (const item of orderItems) {
      await Product.findByIdAndUpdate(item.productId, { $inc: { stock: -item.quantity } });
    }

    res.status(201).json({ success: true, data: order });
  } catch (err) {
    // Catch stock validation
    if (err.name === 'ValidationError') {
      return next(new AppError('Checkout aborted: One of the products ran out of stock.', 400));
    }
    return next(err);
  }
};

exports.getMyOrders = async (req, res, next) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(20, parseInt(req.query.limit) || 10);
  const skip = (page - 1) * limit;
  const [orders, total] = await Promise.all([
    Order.find({ userId: req.user.id }).sort('-createdAt').skip(skip).limit(limit),
    Order.countDocuments({ userId: req.user.id }),
  ]);
  res.status(200).json({
    success: true,
    data: orders,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
};

exports.getOrderById = async (req, res, next) => {
  const order = await Order.findById(req.params.id);
  if (!order) return next(new AppError('Order not found', 404));
  if (req.user.role === 'admin') {
    // ok
  } else if (req.user.role === 'seller') {
    const sellerProductIds = await Product.find({ sellerId: req.user.id }).distinct('_id');
    const allowed = order.orderItems.some((i) => sellerProductIds.some((id) => id.equals(i.productId)));
    if (!allowed) return next(new AppError('Not authorized', 403));
  } else if (order.userId.toString() !== req.user.id) {
    return next(new AppError('Not authorized', 403));
  }
  res.status(200).json({ success: true, data: order });
};

exports.cancelOrder = async (req, res, next) => {
  const order = await Order.findById(req.params.id);
  if (!order) return next(new AppError('Order not found', 404));
  if (order.userId.toString() !== req.user.id) return next(new AppError('Not authorized', 403));
  if (!['pending', 'processing'].includes(order.orderStatus)) {
    return next(new AppError('Order cannot be cancelled', 400));
  }
  order.orderStatus = 'cancelled';
  await order.save();
  for (const item of order.orderItems) {
    await Product.findByIdAndUpdate(item.productId, { $inc: { stock: item.quantity } });
  }
  res.status(200).json({ success: true, data: order });
};

// User-facing return request
exports.requestReturn = async (req, res, next) => {
  const order = await Order.findById(req.params.id);
  if (!order) return next(new AppError('Order not found', 404));
  if (order.userId.toString() !== req.user.id) return next(new AppError('Not authorized', 403));

  const { condition, reason: rawReason, refundMethod, paymentMethod, paymentDetails } = req.body || {};
  
  if (!condition) {
    return next(new AppError('Product condition is required', 400));
  }
  if (condition.toLowerCase().includes('damaged by user') || condition === 'User damaged product') {
    return next(new AppError('Return is not allowed: Product damaged by user', 400));
  }

  // Validate refundMethod
  if (!['cash', 'online'].includes(refundMethod)) {
    return next(new AppError('refundMethod must be cash or online', 400));
  }
  
  if (refundMethod === 'online') {
    if (!['card', 'upi'].includes(paymentMethod)) {
      return next(new AppError('Online refund requires valid paymentMethod (card or upi)', 400));
    }
    if (paymentMethod === 'card') {
      if (!paymentDetails?.cardNumber || !paymentDetails?.cardHolder || !paymentDetails?.expiry || !paymentDetails?.cvv) {
        return next(new AppError('Incomplete card details', 400));
      }
    } else if (paymentMethod === 'upi') {
      if (!paymentDetails?.upiId) {
        return next(new AppError('UPI ID is required', 400));
      }
    }
  }

  // Allow returns only for delivered orders
  if (order.orderStatus !== 'delivered') {
    return next(new AppError('Only delivered orders can be returned', 400));
  }

  // No duplicate return
  if (order.returnStatus !== 'none') {
    return next(new AppError('Return already requested for this order', 400));
  }

  // 7-day return window
  const deliveryDate = order.deliveredAt || order.updatedAt || order.createdAt;
  if (!deliveryDate) {
    return next(new AppError('Delivery date not recorded for this order', 400));
  }
  const daysSinceDelivery = (Date.now() - new Date(deliveryDate).getTime()) / (1000 * 60 * 60 * 24);
  if (daysSinceDelivery > 7) {
    return next(new AppError('Return window of 7 days has expired', 400));
  }

  const reason = (rawReason || '').toString().trim();
  if (!reason) return next(new AppError('Return reason is required', 400));

  // Get sellerId from the first order item's product
  const ReturnRequest = require('../models/ReturnRequest');
  let sellerId = null;
  try {
    if (order.orderItems && order.orderItems.length > 0) {
      const firstProduct = await Product.findById(order.orderItems[0].productId).select('sellerId').lean();
      if (firstProduct) sellerId = firstProduct.sellerId;
    }
  } catch (_) { /* ignore lookup failure */ }

  const setPayload = { 
    condition, 
    reason, 
    refundMethod, 
    sellerId, 
    status: 'pending' 
  };
  
  if (refundMethod === 'online') {
    setPayload.paymentMethod = paymentMethod;
    setPayload.paymentDetails = paymentDetails;
  }

  // Upsert one return per order+user
  const ret = await ReturnRequest.findOneAndUpdate(
    { orderId: order._id, userId: req.user.id },
    { $set: setPayload },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  // Update order
  order.returnStatus = 'requested';
  order.returnRequestId = ret._id;
  order.orderStatus = 'cancelled';
  await order.save();

  res.status(200).json({ success: true, data: ret });
};

