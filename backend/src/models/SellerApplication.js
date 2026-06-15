const mongoose = require('mongoose');

const sellerApplicationSchema = new mongoose.Schema(
  {
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Seller',
      required: true,
      unique: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['draft', 'pending', 'approved', 'rejected'],
      default: 'draft',
      index: true,
    },
    step1: {
      name: { type: String, default: '' },
      email: { type: String, default: '' },
      mobileNumber: { type: String, default: '' },
      gstNumber: { type: String, default: '' },
      panNumber: { type: String, default: '' },
      bankDetails: {
        accountHolderName: { type: String, default: '' },
        accountNumber: { type: String, default: '' },
        ifsc: { type: String, default: '' },
        bankName: { type: String, default: '' },
      },
    },
    step2: {
      gstVerified: { type: Boolean, default: false },
      bankVerified: { type: Boolean, default: false },
      documents: {
        gstProof: {
          url: { type: String, default: '' },
          publicId: { type: String, default: '' },
        },
        bankProof: {
          url: { type: String, default: '' },
          publicId: { type: String, default: '' },
        },
        addressProof: {
          url: { type: String, default: '' },
          publicId: { type: String, default: '' },
        },
      },
    },
    review: {
      reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      reviewedAt: Date,
      rejectionReason: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

sellerApplicationSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('SellerApplication', sellerApplicationSchema);

