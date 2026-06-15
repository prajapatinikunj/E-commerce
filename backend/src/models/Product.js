const mongoose = require('mongoose');
const slugify = require('slugify');

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Product title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    discountPrice: {
      type: Number,
      default: null,
      min: 0,
      validate: {
        validator: function () {
          return !this.discountPrice || this.discountPrice < this.price;
        },
        message: 'Discount price must be less than actual price',
      },
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    brand: {
      type: String,
      default: '',
      trim: true,
    },
    images: [
      {
        url: String,
        publicId: String,
      },
    ],
    stock: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    ratingsAverage: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingsQuantity: {
      type: Number,
      default: 0,
    },
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Seller',
      required: true,
      index: true,
    },
    isApproved: {
      type: Boolean,
      default: false,
      index: true,
    },
    isTrending: {
      type: Boolean,
      default: false,
      index: true,
    },
    isDeal: {
      type: Boolean,
      default: false,
      index: true,
    },
    promotionLabel: {
      type: String,
      default: '',
      trim: true,
      maxlength: 80,
    },
    promotionDiscountPercent: {
      type: Number,
      min: 0,
      max: 90,
      default: 0,
    },
    promotionActive: {
      type: Boolean,
      default: false,
      index: true,
    },
    // Homepage banner promotion fields
    isPromoted: {
      type: Boolean,
      default: false,
      index: true,
    },
    bannerImage: {
      type: String,
      default: '',
      trim: true,
    },
    bannerText: {
      type: String,
      default: '',
      trim: true,
      maxlength: 140,
    },
    promotionExpiresAt: Date,
    bulkPriceRules: [
      {
        minQuantity: { type: Number, required: true },
        discountPercent: { type: Number, required: true, min: 0, max: 100 },
      },
    ],
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

productSchema.index({ title: 'text', description: 'text' });
productSchema.index({ category: 1 });
productSchema.index({ price: 1 });
productSchema.index({ ratingsAverage: -1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ isApproved: 1, createdAt: -1 });
productSchema.index({ category: 1, isApproved: 1 });
productSchema.index({ isApproved: 1, isTrending: 1, createdAt: -1 });
productSchema.index({ isApproved: 1, isDeal: 1, discountPrice: 1, createdAt: -1 });

productSchema.pre('save', function (next) {
  if (this.isModified('title')) {
    this.slug = slugify(this.title, { lower: true, strict: true }) + '-' + Date.now();
  }
  next();
});

module.exports = mongoose.model('Product', productSchema);
