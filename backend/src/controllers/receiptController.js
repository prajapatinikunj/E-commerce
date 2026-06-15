const Receipt = require('../models/Receipt');
const Order = require('../models/Order');
const { AppError } = require('../middleware/errorHandler');

exports.getReceiptByOrderId = async (req, res, next) => {
  try {
    const receipt = await Receipt.findOne({ orderId: req.params.orderId });
    if (!receipt) {
      return next(new AppError('Receipt not found', 404));
    }
    if (receipt.userId.toString() !== req.user.id && req.user.role !== 'admin') {
      return next(new AppError('Not authorized to view this receipt', 403));
    }
    res.status(200).json({ success: true, data: receipt });
  } catch (err) {
    next(new AppError(err.message || 'Failed to fetch receipt', 500));
  }
};

exports.getReceiptHistory = async (req, res, next) => {
  try {
    const receipts = await Receipt.find({ userId: req.user.id })
      .sort('-createdAt')
      .limit(100)
      .lean();
    res.status(200).json({ success: true, data: receipts });
  } catch (err) {
    next(new AppError(err.message || 'Failed to fetch receipt history', 500));
  }
};
