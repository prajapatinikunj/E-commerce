const mongoose = require('mongoose');
const { LEGACY_ONLINE_PM } = require('../utils/orderPayment');

const paymentSchema = new mongoose.Schema(
  {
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
    method: {
      type: String,
      required: true,
      enum: ['upi', 'credit_card', 'debit_card', 'cod'],
    },
    status: {
      type: String,
      enum: ['pending', 'success', 'failed', 'refunded'],
      default: 'pending',
      index: true,
    },
    totalAmount: { type: Number, required: true, min: 0, index: true },
    adminCommission: { type: Number, required: true, min: 0 },
    sellerAmount: { type: Number, required: true, min: 0 },
    amount: { type: Number, required: true, min: 0 },
    sellerPayouts: [
      {
        sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Seller', required: true, index: true },
        totalAmount: { type: Number, required: true, min: 0 },
        adminCommission: { type: Number, required: true, min: 0 },
        sellerAmount: { type: Number, required: true, min: 0 },
      },
    ],
    autoSuccessAt: { type: Date, index: true },
    qrPayload: { type: String, default: '' },
    provider: { type: String, default: 'local-demo', trim: true },
    transactionId: { type: String, default: '', trim: true, index: true },
    upiId: { type: String, default: '', trim: true },
    cardLast4: { type: String, default: '', trim: true },
    paymentNote: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

paymentSchema.pre('validate', function (next) {
  const methodMap = {
    [LEGACY_ONLINE_PM]: 'credit_card',
    card: 'credit_card',
    rupay: 'debit_card',
    netbanking: 'credit_card',
  };
  if (this.method && methodMap[this.method]) this.method = methodMap[this.method];
  if (this.status === 'paid') this.status = 'success';
  next();
});

module.exports = mongoose.model('Payment', paymentSchema);
