const mongoose = require('mongoose');

const adminRevenueSchema = new mongoose.Schema(
  {
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
      required: true,
      index: true,
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Seller',
      required: true,
      index: true,
    },

    // Commission split (3% admin / 97% seller)
    totalAmount: { type: Number, required: true, min: 0 },
    adminCommission: { type: Number, required: true, min: 0 },
    sellerAmount: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

adminRevenueSchema.index({ paymentId: 1, sellerId: 1 });

module.exports = mongoose.model('AdminRevenue', adminRevenueSchema);

