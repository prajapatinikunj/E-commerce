const mongoose = require('mongoose');

const returnRequestSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    condition: {
      type: String,
      required: [true, 'Product condition is required'],
    },
    reason: {
      type: String,
      required: [true, 'Return reason is required'],
      maxlength: [500, 'Reason too long'],
    },
    refundMethod: {
      type: String,
      enum: ['cash', 'online'],
      required: true,
    },
    paymentMethod: {
      type: String,
      enum: ['card', 'upi', null],
      default: null,
    },
    paymentDetails: {
      cardHolder: String,
      cardNumber: String,
      expiry: String,
      cvv: String,
      upiId: String,
    },
    refundAmount: {
      type: Number,
    },
    deductionAmount: {
      type: Number,
    },
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Seller',
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ReturnRequest', returnRequestSchema);
