const mongoose = require('mongoose');

const sellerReportSchema = new mongoose.Schema(
  {
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    period: {
      type: String,
      enum: ['daily', 'weekly', 'monthly'],
      default: 'monthly',
    },
    salesTotal: {
      type: Number,
      default: 0,
    },
    inventoryCount: {
      type: Number,
      default: 0,
    },
    payoutAmount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SellerReport', sellerReportSchema);

