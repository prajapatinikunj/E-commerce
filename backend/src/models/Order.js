const mongoose = require('mongoose');
const { LEGACY_ONLINE_PM } = require('../utils/orderPayment');

const orderItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  name: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  price: { type: Number, required: true },
  basePrice: { type: Number },
  discountPerUnit: { type: Number, default: 0 },
  image: { type: String, default: '' },
});

const orderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    orderItems: [orderItemSchema],
    shippingAddress: {
      fullName: { type: String, required: true },
      address: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, default: '' },
      postalCode: { type: String, required: true },
      phone: { type: String, required: true },
    },
    paymentMethod: {
      type: String,
      enum: ['upi', 'credit_card', 'debit_card', 'cod'],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['PENDING', 'PAID', 'FAILED', 'REFUNDED'],
      default: 'PENDING',
    },
    isPaid: { type: Boolean, default: false },
    paidAt: Date,
    paymentId: { type: String, default: '' },
    transactionDetails: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    orderStatus: {
      type: String,
      enum: ['pending', 'processing', 'confirmed', 'shipped', 'delivered', 'cancelled'],
      default: 'pending',
    },
    totalPrice: { type: Number, required: true },
    taxPrice: { type: Number, default: 0 },
    shippingPrice: { type: Number, default: 0 },
    isDelivered: { type: Boolean, default: false },
    deliveredAt: Date,
    createdAt: { type: Date, default: Date.now },
    returnStatus: {
      type: String,
      enum: ['none', 'requested', 'approved', 'rejected'],
      default: 'none',
    },
    returnRequestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ReturnRequest',
      default: null,
    },
  },
  { timestamps: true }
);

orderSchema.index({ userId: 1 });
orderSchema.index({ orderStatus: 1 });
orderSchema.index({ createdAt: -1 });

orderSchema.pre('validate', function (next) {
  const map = {
    [LEGACY_ONLINE_PM]: 'credit_card',
    card: 'credit_card',
    rupay: 'debit_card',
    netbanking: 'credit_card',
  }; // legacy DB values → canonical enums
  if (this.paymentMethod && map[this.paymentMethod]) {
    this.paymentMethod = map[this.paymentMethod];
  }
  if (this.paymentStatus) {
    const lower = this.paymentStatus.toString().trim().toLowerCase();
    const norm = { pending: 'PENDING', paid: 'PAID', failed: 'FAILED', refunded: 'REFUNDED' }[lower];
    if (norm) this.paymentStatus = norm;
  }
  next();
});

module.exports = mongoose.model('Order', orderSchema);
