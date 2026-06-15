const Product = require('../models/Product');
const { AppError } = require('../middleware/errorHandler');

const buildQuery = (req) => {
  const query = {};
  if (req.query.category) query.category = new RegExp(req.query.category, 'i');
  if (req.query.brand) query.brand = new RegExp(req.query.brand, 'i');
  if (req.query.minPrice || req.query.maxPrice) {
    query.price = {};
    if (req.query.minPrice) query.price.$gte = Number(req.query.minPrice);
    if (req.query.maxPrice) query.price.$lte = Number(req.query.maxPrice);
  }
  if (req.query.rating) query.ratingsAverage = { $gte: Number(req.query.rating) };
  return query;
};

exports.getAllProducts = async (req, res, next) => {
  const filter = { isApproved: true };
  Object.assign(filter, buildQuery(req));

  // `Product.category` stores a Category ObjectId, so map incoming category name/slug -> ObjectId.
  if (req.query.category) {
    const Category = require('../models/Category');
    const catStr = req.query.category.toString().trim();
    const cat = await Category.findOne({
      $or: [{ slug: catStr.toLowerCase() }, { name: { $regex: catStr, $options: 'i' } }],
    });
    filter.category = cat?._id || null;
  }

  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(24, Math.max(1, parseInt(req.query.limit) || 12));
  const skip = (page - 1) * limit;
  const sort = req.query.sort || '-createdAt';
  const allowedSort = ['price', '-price', '-ratingsAverage', '-createdAt', 'createdAt'];
  const sortBy = allowedSort.includes(sort) ? sort : '-createdAt';

  const [products, total] = await Promise.all([
    Product.find(filter).sort(sortBy).skip(skip).limit(limit).populate('sellerId', 'name').lean(),
    Product.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: products,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
};

exports.getProduct = async (req, res, next) => {
  const product = await Product.findById(req.params.id).populate('sellerId', 'name');
  if (!product) return next(new AppError('Product not found', 404));
  if (req.user?.role !== 'admin' && req.user?.id !== product.sellerId?.id && !product.isApproved) {
    return next(new AppError('Product not found', 404));
  }
  res.status(200).json({ success: true, data: product });
};

exports.searchProducts = async (req, res, next) => {
  const q = (req.query.q || req.query.query || '').toString().trim();
  const filter = { isApproved: true };
  if (q) {
    filter.$text = { $search: q };
  }
  Object.assign(filter, buildQuery(req));

  if (req.query.category) {
    const Category = require('../models/Category');
    const catStr = req.query.category.toString().trim();
    const cat = await Category.findOne({
      $or: [{ slug: catStr.toLowerCase() }, { name: { $regex: catStr, $options: 'i' } }],
    });
    filter.category = cat?._id || null;
  }

  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(24, Math.max(1, parseInt(req.query.limit) || 12));
  const skip = (page - 1) * limit;
  const sort = req.query.sort || '-createdAt';

  let query = Product.find(filter, q ? { score: { $meta: 'textScore' } } : {});
  if (q) query = query.sort({ score: { $meta: 'textScore' } });
  else query = query.sort(sort);

  const [products, total] = await Promise.all([
    query.skip(skip).limit(limit).populate('sellerId', 'name').lean(),
    Product.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: products,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
};

exports.getTrendingProducts = async (req, res, next) => {
  const limit = Math.min(12, Math.max(1, parseInt(req.query.limit, 10) || 8));
  // Trending = admin "trending" flag; promotion ads use GET /products/promoted only.
  let rows = await Product.find({ isApproved: true, isTrending: true })
    .sort('-updatedAt -createdAt')
    .limit(limit)
    .populate('sellerId', 'name')
    .populate('category', 'name')
    .lean();

  if (!rows.length) {
    rows = await Product.find({ isApproved: true })
      .sort('-ratingsAverage -ratingsQuantity -createdAt')
      .limit(limit)
      .populate('sellerId', 'name')
      .populate('category', 'name')
      .lean();
  }

  res.status(200).json({ success: true, data: rows });
};

exports.getDealProducts = async (req, res, next) => {
  const limit = Math.min(12, Math.max(1, parseInt(req.query.limit, 10) || 8));
  const dealFilter = {
    isApproved: true,
    $or: [
      { isDeal: true },
      { discountPrice: { $ne: null, $exists: true, $gt: 0 } },
      { promotionDiscountPercent: { $gt: 0 } },
    ],
  };
  let rows = await Product.find(dealFilter)
    .sort('-updatedAt -createdAt')
    .limit(limit)
    .populate('sellerId', 'name')
    .populate('category', 'name')
    .lean();

  if (!rows.length) {
    rows = await Product.find({
      isApproved: true,
      discountPrice: { $ne: null, $exists: true, $gt: 0 },
    })
      .sort('-updatedAt')
      .limit(limit)
      .populate('sellerId', 'name')
      .populate('category', 'name')
      .lean();
  }

  res.status(200).json({ success: true, data: rows });
};

exports.getByCategory = async (req, res, next) => {
  const Category = require('../models/Category');
  const catStr = (req.params.category || '').toString().trim();
  const cat = await Category.findOne({
    $or: [{ slug: catStr.toLowerCase() }, { name: { $regex: catStr, $options: 'i' } }],
  });
  if (!cat) {
    return res.status(200).json({
      success: true,
      data: [],
      pagination: { page: 1, limit: 12, total: 0, pages: 0 },
    });
  }

  const filter = { isApproved: true, category: cat._id };
  Object.assign(filter, buildQuery(req));
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(24, parseInt(req.query.limit) || 12);
  const skip = (page - 1) * limit;
  const [products, total] = await Promise.all([
    Product.find(filter).sort('-createdAt').skip(skip).limit(limit).populate('sellerId', 'name').lean(),
    Product.countDocuments(filter),
  ]);
  res.status(200).json({
    success: true,
    data: products,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
};

exports.getPromotedProducts = async (req, res, next) => {
  const limit = Math.min(12, Math.max(1, parseInt(req.query.limit, 10) || 8));
  const promoted = await Product.find({
    isApproved: true,
    $or: [{ isPromoted: true }, { promotionActive: true }],
  })
    .sort('-updatedAt -createdAt')
    .limit(limit)
    .populate('sellerId', 'name')
    .populate('category', 'name');

  res.status(200).json({
    success: true,
    data: promoted,
  });
};

/**
 * Homepage promotional blocks: (1) admin Promotion Ads (isPromoted),
 * (2) inventory / catalog promotions (promotionActive, in stock), excluding admin-ad IDs to reduce duplication.
 */
exports.getHomePromotions = async (req, res, next) => {
  const limitAdmin = Math.min(16, Math.max(1, parseInt(req.query.limitAdmin, 10) || 8));
  const limitInv = Math.min(16, Math.max(1, parseInt(req.query.limitInventory, 10) || 8));
  const pop = [
    { path: 'sellerId', select: 'name' },
    { path: 'category', select: 'name' },
  ];

  const adminAds = await Product.find({ isApproved: true, isPromoted: true })
    .sort('-updatedAt -createdAt')
    .limit(limitAdmin)
    .populate(pop);

  const adminIds = adminAds.map((p) => p._id);

  let inventoryPromotions = await Product.find({
    isApproved: true,
    promotionActive: true,
    stock: { $gt: 0 },
    ...(adminIds.length ? { _id: { $nin: adminIds } } : {}),
  })
    .sort('-updatedAt -createdAt')
    .limit(limitInv)
    .populate(pop);

  if (!inventoryPromotions.length) {
    inventoryPromotions = await Product.find({
      isApproved: true,
      promotionActive: true,
      isPromoted: { $ne: true },
      stock: { $gt: 0 },
    })
      .sort('-updatedAt -createdAt')
      .limit(limitInv)
      .populate(pop);
  }

  res.status(200).json({
    success: true,
    data: { adminAds, inventoryPromotions },
  });
};
