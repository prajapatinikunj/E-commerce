const mongoose = require('mongoose');

const receiptSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true,
      unique: true,
    },
    paymentId: { type: String, default: '' },
    amount: { type: Number, required: true },
    products: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        name: { type: String, required: true },
        image: { type: String, default: '' },
        price: { type: Number, required: true },
        quantity: { type: Number, required: true },
        total: { type: Number, required: true },
      },
    ],
    paymentMethod: { type: String, enum: ['ONLINE', 'COD'], required: true },
    status: { type: String, enum: ['SUCCESS', 'PENDING'], default: 'SUCCESS' },
  },
  { timestamps: true }
);

receiptSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Receipt', receiptSchema);
