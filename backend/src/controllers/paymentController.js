const crypto = require('crypto');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Payment = require('../models/Payment');
const AdminRevenue = require('../models/AdminRevenue');
const { AppError } = require('../middleware/errorHandler');
const { createReceipt } = require('../utils/receiptHelper');
const logger = require('../utils/logger');
const { isOrderPaid } = require('../utils/orderPayment');

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

function toOrderPaymentMethod(recordMethod) {
  const m = (recordMethod || '').toString().toLowerCase();
  if (m === 'upi') return 'upi';
  if (m === 'credit_card' || m === 'card') return 'credit_card';
  if (m === 'debit_card' || m === 'rupay') return 'debit_card';
  if (m === 'cod') return 'cod';
  return 'upi';
}

function normalizeRecordMethod(input) {
  const m = (input || '').toString().toLowerCase().trim();
  if (m === 'upi') return 'upi';
  if (['credit_card', 'creditcard', 'card', 'netbanking'].includes(m)) return 'credit_card';
  if (['debit_card', 'debitcard', 'rupay', 'debit'].includes(m)) return 'debit_card';
  return null;
}

function generateTransactionId() {
  return `LOCAL-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
}

const computeCommissionSplitForOrder = async (order) => {
  const items = Array.isArray(order?.orderItems) ? order.orderItems : [];
  if (!items.length) {
    return { totalAmount: 0, adminCommission: 0, sellerAmount: 0, sellerPayouts: [] };
  }

  const productIds = Array.from(new Set(items.map((i) => i.productId).filter(Boolean)));
  const products = await Product.find({ _id: { $in: productIds } }).select('_id sellerId').lean();
  const byId = new Map(products.map((p) => [p._id.toString(), p]));

  const bySeller = new Map();

  for (const item of items) {
    const pid = item.productId?.toString?.() || item.productId;
    const productDoc = pid ? byId.get(pid) : null;
    const sellerId = productDoc?.sellerId?.toString?.() || productDoc?.sellerId;
    if (!sellerId) continue;

    const lineTotal = round2((item.price || 0) * (item.quantity || 1));
    const current = bySeller.get(sellerId) || { totalAmount: 0, adminCommission: 0, sellerAmount: 0 };
    const adminCommission = round2(lineTotal * 0.03);
    const sellerAmount = round2(lineTotal - adminCommission);

    current.totalAmount = round2(current.totalAmount + lineTotal);
    current.adminCommission = round2(current.adminCommission + adminCommission);
    current.sellerAmount = round2(current.sellerAmount + sellerAmount);
    bySeller.set(sellerId, current);
  }

  const sellerPayouts = Array.from(bySeller.entries()).map(([sellerId, v]) => ({
    sellerId,
    totalAmount: v.totalAmount,
    adminCommission: v.adminCommission,
    sellerAmount: v.sellerAmount,
  }));

  const totalAmount = round2(sellerPayouts.reduce((s, p) => s + p.totalAmount, 0));
  const adminCommission = round2(sellerPayouts.reduce((s, p) => s + p.adminCommission, 0));
  const sellerAmount = round2(sellerPayouts.reduce((s, p) => s + p.sellerAmount, 0));

  return { totalAmount, adminCommission, sellerAmount, sellerPayouts };
};

async function finalizeLocalPayment(orderDoc, recordMethod, extras = {}) {
  let order =
    orderDoc && typeof orderDoc.toObject === 'function'
      ? await Order.findById(orderDoc._id)
      : await Order.findById(orderDoc);

  if (!order) throw new AppError('Order not found', 404);

  if (isOrderPaid(order)) {
    const existingPay = await Payment.findOne({ orderId: order._id });
    return { order, payment: existingPay };
  }

  const commission = await computeCommissionSplitForOrder(order);
  const transactionId = (extras.transactionId || '').toString().trim() || generateTransactionId();
  const provider = 'local-demo';
  const upiId = (extras.upiId || '').toString().trim();
  const cardLast4 = (extras.cardLast4 || '').toString().trim().slice(-4);
  const paymentNote = (extras.paymentNote || '').toString().trim();

  const payment = await Payment.findOneAndUpdate(
    { orderId: order._id },
    {
      $set: {
        userId: order.userId,
        method: recordMethod,
        status: 'success',
        totalAmount: commission.totalAmount,
        adminCommission: commission.adminCommission,
        sellerAmount: commission.sellerAmount,
        amount: commission.totalAmount,
        sellerPayouts: commission.sellerPayouts,
        provider,
        transactionId,
        upiId,
        cardLast4,
        paymentNote,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  order.paymentStatus = 'PAID';
  order.isPaid = true;
  order.paidAt = new Date();
  order.orderStatus = 'confirmed';
  order.paymentMethod = toOrderPaymentMethod(recordMethod);
  order.paymentId = transactionId;
  order.transactionDetails = {
    provider,
    transactionId,
    upiId: upiId || undefined,
    cardLast4: cardLast4 || undefined,
    completedAt: new Date().toISOString(),
  };
  await order.save();

  await createReceipt({
    userId: order.userId.toString(),
    orderId: order._id.toString(),
    paymentId: transactionId,
    amount: order.totalPrice,
    orderItems: order.orderItems,
    paymentMethod: 'ONLINE',
    status: 'SUCCESS',
  });

  if (payment?.sellerPayouts?.length) {
    await AdminRevenue.deleteMany({ paymentId: payment._id });
    await AdminRevenue.insertMany(
      payment.sellerPayouts.map((p) => ({
        paymentId: payment._id,
        orderId: order._id,
        userId: order.userId,
        sellerId: p.sellerId,
        totalAmount: p.totalAmount,
        adminCommission: p.adminCommission,
        sellerAmount: p.sellerAmount,
      }))
    );
  }

  const freshOrder = await Order.findById(order._id);
  const freshPayment = await Payment.findById(payment._id);
  return { order: freshOrder, payment: freshPayment };
}

exports.createPayment = async (req, res, next) => {
  try {
    const { orderId, paymentMethod, amount, upiId, cardLast4, paymentNote } = req.body || {};
    if (!orderId) return next(new AppError('orderId is required', 400));

    const recordMethod = normalizeRecordMethod(paymentMethod);
    if (!recordMethod) {
      return next(new AppError('Invalid paymentMethod. Use upi, credit_card, or debit_card', 400));
    }

    const order = await Order.findById(orderId);
    if (!order) return next(new AppError('Order not found', 404));
    if (order.userId.toString() !== req.user.id) return next(new AppError('Not authorized', 403));
    if (order.paymentMethod === 'cod') {
      return next(new AppError('Use cash on delivery flow for COD orders', 400));
    }

    if (amount != null && Number(amount) !== Number(order.totalPrice)) {
      return next(new AppError('Amount does not match order total', 400));
    }

    if (isOrderPaid(order)) {
      const payment = await Payment.findOne({ orderId: order._id });
      return res.status(200).json({
        success: true,
        message: 'Payment Successful',
        data: { order, payment },
      });
    }

    const { order: o, payment: p } = await finalizeLocalPayment(order, recordMethod, {
      upiId,
      cardLast4,
      paymentNote,
    });

    res.status(200).json({
      success: true,
      message: 'Payment Successful',
      data: { order: o, payment: p },
    });
  } catch (err) {
    if (err instanceof AppError) return next(err);
    logger.error('createPayment error:', err);
    next(new AppError(err.message || 'Payment failed', 500));
  }
};

exports.initiatePayment = async (req, res, next) => {
  try {
    const { orderId, qrPayload = '' } = req.body || {};
    if (!orderId) return next(new AppError('orderId is required', 400));

    const order = await Order.findById(orderId);
    if (!order) return next(new AppError('Order not found', 404));
    if (order.userId.toString() !== req.user.id) return next(new AppError('Not authorized', 403));

    if (isOrderPaid(order)) {
      return res.status(200).json({
        success: true,
        data: { order, payment: await Payment.findOne({ orderId }) },
      });
    }

    const existing = await Payment.findOne({ orderId, status: 'pending' });
    if (existing) {
      return res.status(200).json({ success: true, data: existing });
    }

    const commission = await computeCommissionSplitForOrder(order);
    const payment = await Payment.create({
      orderId: order._id,
      userId: order.userId,
      method: 'upi',
      status: 'pending',
      totalAmount: commission.totalAmount,
      adminCommission: commission.adminCommission,
      sellerAmount: commission.sellerAmount,
      amount: commission.totalAmount,
      sellerPayouts: commission.sellerPayouts,
      qrPayload,
      provider: 'local-demo',
      autoSuccessAt: new Date(Date.now() + 30_000),
    });

    res.status(201).json({
      success: true,
      data: {
        paymentId: payment._id,
        orderId: order._id,
        autoSuccessAt: payment.autoSuccessAt,
      },
    });
  } catch (err) {
    logger.error('initiatePayment error:', err);
    next(new AppError(err.message || 'Failed to initiate payment', 500));
  }
};

exports.confirmPayment = async (req, res, next) => {
  try {
    const { orderId } = req.body || {};
    if (!orderId) return next(new AppError('orderId is required', 400));

    const order = await Order.findById(orderId);
    if (!order) return next(new AppError('Order not found', 404));
    if (order.userId.toString() !== req.user.id) return next(new AppError('Not authorized', 403));

    if (isOrderPaid(order)) {
      const payment = await Payment.findOne({ orderId });
      return res.status(200).json({
        success: true,
        message: 'Payment Successful',
        data: { order, payment },
      });
    }

    const pending = await Payment.findOne({ orderId, status: 'pending' });
    if (!pending) return next(new AppError('No pending payment for this order', 404));

    if (pending.autoSuccessAt && Date.now() + 750 < pending.autoSuccessAt.getTime()) {
      return next(new AppError('Please wait for the payment timer to finish', 400));
    }

    const { order: o, payment: p } = await finalizeLocalPayment(order, 'upi', {
      transactionId: `UPIQR-${pending._id.toString()}`,
    });

    res.status(200).json({
      success: true,
      message: 'Payment Successful',
      data: { order: o, payment: p },
    });
  } catch (err) {
    if (err instanceof AppError) return next(err);
    logger.error('confirmPayment error:', err);
    next(new AppError(err.message || 'Failed to confirm payment', 500));
  }
};

exports.getPaymentById = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid payment id', 400));
    }
    const payment = await Payment.findById(req.params.id).populate(
      'orderId',
      'totalPrice orderStatus paymentStatus isPaid'
    );
    if (!payment) return next(new AppError('Payment not found', 404));

    const owner = payment.userId?.toString() === req.user.id;
    const admin = req.user.role === 'admin';
    if (!owner && !admin) return next(new AppError('Not authorized', 403));

    res.status(200).json({ success: true, data: payment });
  } catch (err) {
    next(new AppError(err.message || 'Failed to load payment', 500));
  }
};
