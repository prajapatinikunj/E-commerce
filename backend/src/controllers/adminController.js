const User = require('../models/User');
const Seller = require('../models/Seller');
const Product = require('../models/Product');
const Order = require('../models/Order');
const SellerApplication = require('../models/SellerApplication');
const Payment = require('../models/Payment');
const AdminRevenue = require('../models/AdminRevenue');
const { AppError } = require('../middleware/errorHandler');
const ReturnRequest = require('../models/ReturnRequest');
const { paidOrderMatch, sanitizeOrderPaymentMethodForSave } = require('../utils/orderPayment');

exports.getDashboard = async (req, res, next) => {
  const now = new Date();
  const since30d = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [totalUsers, totalSellers, totalProducts, totalOrders, orders, lowStock, pendingSellerApps] = await Promise.all([
    User.countDocuments({ role: { $in: ['user', 'customer'] } }),
    Seller.countDocuments({}),
    Product.countDocuments(),
    Order.countDocuments(),
    Order.find({}).sort('-createdAt').limit(10),
    Product.find({ isApproved: true, stock: { $lte: 5, $gte: 0 } })
      .sort('stock')
      .limit(10)
      .select('title stock category brand sellerId')
      .populate('sellerId', 'name email'),
    SellerApplication.countDocuments({ status: { $in: ['pending', 'draft', 'rejected'] } }),
  ]);
  const totalSales = await Order.aggregate([
    { $match: { ...paidOrderMatch, orderStatus: { $ne: 'cancelled' } } },
    { $group: { _id: null, total: { $sum: '$totalPrice' } } },
  ]);
  const monthlyRevenue = await Order.aggregate([
    { $match: { ...paidOrderMatch, orderStatus: { $ne: 'cancelled' } } },
    {
      $group: {
        _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
        revenue: { $sum: '$totalPrice' },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
  ]);

  const [commissionTotalsAll, commissionTotals30d] = await Promise.all([
    AdminRevenue.aggregate([
      { $group: { _id: null, totalSales: { $sum: '$totalAmount' }, adminCommission: { $sum: '$adminCommission' }, sellerAmount: { $sum: '$sellerAmount' } } },
    ]),
    AdminRevenue.aggregate([
      { $match: { createdAt: { $gte: since30d } } },
      { $group: { _id: null, totalSales: { $sum: '$totalAmount' }, adminCommission: { $sum: '$adminCommission' }, sellerAmount: { $sum: '$sellerAmount' } } },
    ]),
  ]);

  const commissionAll = commissionTotalsAll[0] || { totalSales: 0, adminCommission: 0, sellerAmount: 0 };
  const commission30d = commissionTotals30d[0] || { totalSales: 0, adminCommission: 0, sellerAmount: 0 };

  const [orders30d, returns30d, orderStatusCounts30d] = await Promise.all([
    Order.countDocuments({ createdAt: { $gte: since30d } }),
    ReturnRequest.countDocuments({ createdAt: { $gte: since30d } }),
    Order.aggregate([
      { $match: { createdAt: { $gte: since30d } } },
      { $group: { _id: '$orderStatus', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
  ]);

  // Seller performance (last 30 days): revenue + orders containing seller items
  const sellerPerformance = await Order.aggregate([
    { $match: { createdAt: { $gte: since30d }, ...paidOrderMatch, orderStatus: { $ne: 'cancelled' } } },
    { $unwind: '$orderItems' },
    {
      $lookup: {
        from: 'products',
        localField: 'orderItems.productId',
        foreignField: '_id',
        as: 'product',
      },
    },
    { $unwind: '$product' },
    {
      $group: {
        _id: '$product.sellerId',
        revenue: { $sum: { $multiply: ['$orderItems.price', '$orderItems.quantity'] } },
        itemsSold: { $sum: '$orderItems.quantity' },
        orderIds: { $addToSet: '$_id' },
      },
    },
    {
      $project: {
        revenue: 1,
        itemsSold: 1,
        ordersCount: { $size: '$orderIds' },
      },
    },
    { $sort: { revenue: -1 } },
    { $limit: 5 },
    {
      $lookup: {
        from: 'sellers',
        localField: '_id',
        foreignField: '_id',
        as: 'seller',
      },
    },
    { $unwind: { path: '$seller', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        sellerId: '$_id',
        revenue: 1,
        itemsSold: 1,
        ordersCount: 1,
        sellerName: '$seller.name',
        sellerEmail: '$seller.email',
      },
    },
  ]);

  res.status(200).json({
    success: true,
    data: {
      totalUsers,
      totalSellers,
      totalProducts,
      totalOrders,
      totalSales: totalSales[0]?.total || 0,
        commission: {
          totalSales: commissionAll.totalSales || 0,
          adminCommission: commissionAll.adminCommission || 0,
          sellerAmount: commissionAll.sellerAmount || 0,
          last30d: {
            totalSales: commission30d.totalSales || 0,
            adminCommission: commission30d.adminCommission || 0,
            sellerAmount: commission30d.sellerAmount || 0,
          },
        },
      monthlyRevenue,
      recentOrders: orders,
      lowStock,
      returnRate30d: orders30d > 0 ? Number(((returns30d / orders30d) * 100).toFixed(2)) : 0,
      returns30d,
      orders30d,
      orderStatusCounts30d,
      pendingSellerApps,
      sellerPerformance,
    },
  });
};

exports.getUsers = async (req, res, next) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(50, parseInt(req.query.limit) || 10);
  const skip = (page - 1) * limit;
  // Only "normal users" live in users collection. Sellers are stored separately.
  const filter = { role: { $in: ['user', 'customer'] } };
  const [users, total] = await Promise.all([
    User.find(filter).select('-password -refreshToken').sort('-createdAt').skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  res.status(200).json({
    success: true,
    data: users,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
};

exports.createUser = async (req, res, next) => {
  const { name, email, password, role, phone } = req.body;
  if (!name || !email || !password) return next(new AppError('name, email and password are required', 400));
  if (role && role.toString().toLowerCase() === 'seller') {
    return next(new AppError('Use seller registration for sellers', 400));
  }
  const normalizedEmail = email.toLowerCase().trim();
  const exists = await User.findOne({ email: normalizedEmail });
  if (exists) return next(new AppError('Email already registered', 400));
  let user;
  try {
    user = await User.create({
      name,
      email: normalizedEmail,
      password,
      role: role || 'user',
      phone: phone || '',
      emailVerified: true,
    });
  } catch (err) {
    if (err?.code === 11000) return next(new AppError('Email already registered', 400));
    throw err;
  }
  res.status(201).json({
    success: true,
    data: { id: user._id, name: user.name, email: user.email, role: user.role, phone: user.phone },
  });
};

exports.updateUser = async (req, res, next) => {
  const allowed = ['name', 'email', 'phone', 'role', 'isBlocked', 'isApprovedSeller'];
  const patch = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) patch[key] = req.body[key];
  }

  if (patch.email) {
    const exists = await User.findOne({ email: patch.email, _id: { $ne: req.params.id } });
    if (exists) return next(new AppError('Email already registered', 400));
  }

  const user = await User.findByIdAndUpdate(req.params.id, patch, { new: true }).select('-password -refreshToken');
  if (!user) return next(new AppError('User not found', 404));
  res.status(200).json({ success: true, data: user });
};

exports.deleteUser = async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) return next(new AppError('User not found', 404));
  if (user.role === 'admin') return next(new AppError('Cannot delete admin user', 400));

  await user.deleteOne();
  res.status(200).json({ success: true, message: 'User deleted' });
};

exports.blockUser = async (req, res, next) => {
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isBlocked: true },
    { new: true }
  ).select('-password');
  if (!user) return next(new AppError('User not found', 404));
  res.status(200).json({ success: true, data: user });
};

exports.unblockUser = async (req, res, next) => {
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isBlocked: false },
    { new: true }
  ).select('-password');
  if (!user) return next(new AppError('User not found', 404));
  res.status(200).json({ success: true, data: user });
};

// Legacy route: sellers are no longer stored in users collection.
exports.approveUserSeller = async (req, res, next) => {
  return next(new AppError('Sellers are stored in sellers collection. Use /api/admin/sellers/:id/approve', 400));
};

exports.approveSeller = async (req, res, next) => {
  const seller = await Seller.findById(req.params.id);
  if (!seller) return next(new AppError('Seller not found', 404));

  seller.isApprovedSeller = true;
  await seller.save({ validateBeforeSave: false });

  await SellerApplication.findOneAndUpdate(
    { sellerId: seller._id },
    {
      $set: {
        status: 'approved',
        'review.reviewedBy': req.user.id,
        'review.reviewedAt': new Date(),
        'review.rejectionReason': '',
      },
      $setOnInsert: { sellerId: seller._id },
    },
    { upsert: true }
  );

  res.status(200).json({ success: true, data: seller });
};

exports.rejectSeller = async (req, res, next) => {
  const seller = await Seller.findById(req.params.id);
  if (!seller) return next(new AppError('Seller not found', 404));

  seller.isApprovedSeller = false;
  await seller.save({ validateBeforeSave: false });

  const reason = (req.body?.reason || '').toString().slice(0, 500);
  const app = await SellerApplication.findOneAndUpdate(
    { sellerId: seller._id },
    {
      $set: {
        status: 'rejected',
        'review.reviewedBy': req.user.id,
        'review.reviewedAt': new Date(),
        'review.rejectionReason': reason,
      },
      $setOnInsert: { sellerId: seller._id },
    },
    { upsert: true, new: true }
  );

  res.status(200).json({ success: true, data: { seller, application: app } });
};

exports.getSellers = async (req, res, next) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(50, parseInt(req.query.limit) || 10);
  const skip = (page - 1) * limit;
  const status = (req.query.status || '').toString().trim();

  let sellerIdFilter = null;
  if (status) {
    const apps = await SellerApplication.find({ status }).select('sellerId');
    sellerIdFilter = apps.map((a) => a.sellerId);
  }

  const baseFilter = {};
  if (sellerIdFilter) baseFilter._id = { $in: sellerIdFilter };

  const [sellers, total] = await Promise.all([
    Seller.find(baseFilter).select('-password -refreshToken').sort('-createdAt').skip(skip).limit(limit).lean(),
    Seller.countDocuments(baseFilter),
  ]);

  const apps = await SellerApplication.find({ sellerId: { $in: sellers.map((s) => s._id) } })
    .select('sellerId status step1 step2 review updatedAt createdAt')
    .lean();
  const appBySellerId = new Map(apps.map((a) => [a.sellerId.toString(), a]));

  const rows = sellers.map((s) => {
    const app = appBySellerId.get(s._id.toString());
    return {
      seller: s,
      status: app?.status || (s.isApprovedSeller ? 'approved' : 'draft'),
      submittedAt: app?.updatedAt || s.updatedAt,
      application: app || null,
      rejectionReason: app?.review?.rejectionReason || '',
    };
  });

  res.status(200).json({
    success: true,
    data: rows,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
};

exports.getSellerDetails = async (req, res, next) => {
  const seller = await Seller.findById(req.params.id).select('-password -refreshToken');
  if (!seller) return next(new AppError('Seller not found', 404));
  const application = await SellerApplication.findOne({ sellerId: seller._id });
  res.status(200).json({ success: true, data: { seller, application } });
};

exports.createSeller = async (req, res, next) => {
  const { name, email, password, phone, approveNow, step1 } = req.body || {};
  if (!name || !email || !password) return next(new AppError('name, email and password are required', 400));
  const normalizedEmail = email.toLowerCase().trim();
  const exists = await Seller.findOne({ email: normalizedEmail });
  if (exists) return next(new AppError('Email already registered', 400));

  let seller;
  try {
    seller = await Seller.create({
      name,
      email: normalizedEmail,
      password,
      phone: phone || '',
      isApprovedSeller: !!approveNow,
      emailVerified: true,
    });
  } catch (err) {
    if (err?.code === 11000) return next(new AppError('Email already registered', 400));
    throw err;
  }

  const application = await SellerApplication.create({
    sellerId: seller._id,
    status: approveNow ? 'approved' : 'pending',
    step1: {
      name: step1?.name || name,
      email: step1?.email || normalizedEmail,
      mobileNumber: step1?.mobileNumber || phone || '',
      gstNumber: step1?.gstNumber || '',
      panNumber: step1?.panNumber || '',
      bankDetails: {
        accountHolderName: step1?.bankDetails?.accountHolderName || '',
        accountNumber: step1?.bankDetails?.accountNumber || '',
        ifsc: step1?.bankDetails?.ifsc || '',
        bankName: step1?.bankDetails?.bankName || '',
      },
    },
    review: approveNow
      ? { reviewedBy: req.user.id, reviewedAt: new Date(), rejectionReason: '' }
      : undefined,
  });

  res.status(201).json({ success: true, data: { seller, application } });
};

exports.updateSeller = async (req, res, next) => {
  const seller = await Seller.findById(req.params.id);
  if (!seller) return next(new AppError('Seller not found', 404));

  const allowedSeller = ['name', 'email', 'phone', 'isBlocked', 'isApprovedSeller'];
  for (const key of allowedSeller) {
    if (req.body[key] !== undefined) seller[key] = req.body[key];
  }

  if (req.body.email) {
    const exists = await Seller.findOne({ email: req.body.email, _id: { $ne: seller._id } });
    if (exists) return next(new AppError('Email already registered', 400));
  }

  await seller.save({ validateBeforeSave: false });

  const step1 = req.body.step1 || {};
  const patch = {};
  const map = {
    name: 'step1.name',
    email: 'step1.email',
    mobileNumber: 'step1.mobileNumber',
    gstNumber: 'step1.gstNumber',
    panNumber: 'step1.panNumber',
  };
  Object.keys(map).forEach((k) => {
    if (step1[k] !== undefined) patch[map[k]] = step1[k];
  });
  if (step1.bankDetails?.accountHolderName !== undefined)
    patch['step1.bankDetails.accountHolderName'] = step1.bankDetails.accountHolderName;
  if (step1.bankDetails?.accountNumber !== undefined)
    patch['step1.bankDetails.accountNumber'] = step1.bankDetails.accountNumber;
  if (step1.bankDetails?.ifsc !== undefined) patch['step1.bankDetails.ifsc'] = step1.bankDetails.ifsc;
  if (step1.bankDetails?.bankName !== undefined) patch['step1.bankDetails.bankName'] = step1.bankDetails.bankName;

  const application = await SellerApplication.findOneAndUpdate(
    { sellerId: seller._id },
    { $set: patch, $setOnInsert: { sellerId: seller._id } },
    { upsert: true, new: true }
  );

  res.status(200).json({ success: true, data: { seller, application } });
};

exports.deleteSeller = async (req, res, next) => {
  const seller = await Seller.findById(req.params.id);
  if (!seller) return next(new AppError('Seller not found', 404));

  await SellerApplication.deleteOne({ sellerId: seller._id });
  await Product.deleteMany({ sellerId: seller._id });
  await seller.deleteOne();

  res.status(200).json({ success: true, message: 'Seller deleted' });
};

exports.getProducts = async (req, res, next) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const isAll = req.query.limit === 'all';
  const limit = isAll ? 0 : Math.max(1, parseInt(req.query.limit) || 100);
  const skip = isAll ? 0 : (page - 1) * limit;
  const filter = {};
  if (req.query.approved !== undefined) filter.isApproved = req.query.approved === 'true';
  const [products, total] = await Promise.all([
    Product.find(filter).populate('sellerId', 'name email').sort('-createdAt').skip(skip).limit(limit).lean(),
    Product.countDocuments(filter),
  ]);
  res.status(200).json({
    success: true,
    data: products,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
};

exports.approveProduct = async (req, res, next) => {
  const product = await Product.findByIdAndUpdate(
    req.params.id,
    { isApproved: true },
    { new: true }
  );
  if (!product) return next(new AppError('Product not found', 404));
  res.status(200).json({ success: true, data: product });
};

exports.deleteProduct = async (req, res, next) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) return next(new AppError('Product not found', 404));
  res.status(200).json({ success: true, message: 'Product deleted' });
};

// Admin inventory helpers
exports.createProduct = async (req, res, next) => {
  try {
    const { title, description, price, discountPrice, category, brand, stock, sellerId } = req.body || {};
    if (!title?.trim() || !description?.trim() || price == null || !category?.toString().trim() || !sellerId) {
      return next(new AppError('title, description, price, category and sellerId are required', 400));
    }
    
    const Category = require('../models/Category');
    const categoryStr = category.toString().trim();
    
    let categoryDoc = null;
    try {
      categoryDoc = await Category.findById(categoryStr);
    } catch (e) {
      // Not a valid ObjectId
    }
    
    if (!categoryDoc) {
      categoryDoc = await Category.findOne({
        $or: [{ slug: categoryStr.toLowerCase() }, { name: { $regex: categoryStr, $options: 'i' } }]
      });
    }
    
    if (!categoryDoc) {
      const slugify = require('slugify');
      categoryDoc = await Category.create({
        name: categoryStr,
        slug: slugify(categoryStr, { lower: true, strict: true })
      }).catch(err => {
        if (err.code === 11000) {
          return Category.findOne({ slug: slugify(categoryStr, { lower: true, strict: true }) });
        }
        throw err;
      });
    }
    
    const product = await Product.create({
      title: title.trim(),
      description: description.trim(),
      price: Number(price),
      discountPrice: discountPrice ? Number(discountPrice) : null,
      category: categoryDoc._id,
      brand: brand?.trim() || '',
      stock: stock ? Math.max(0, Number(stock)) : 0,
      sellerId,
      isApproved: false,
    });
    res.status(201).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
};

exports.updateProduct = async (req, res, next) => {
  try {
    const allowed = [
      'title',
      'description',
      'price',
      'discountPrice',
      'category',
      'brand',
      'stock',
      'promotionLabel',
      'promotionDiscountPercent',
      'promotionActive',
      'promotionExpiresAt',
    ];
    
    const product = await Product.findById(req.params.id);
    if (!product) return next(new AppError('Product not found', 404));
    
    const Category = require('../models/Category');
    
    for (const k of allowed) {
      if (req.body[k] !== undefined && req.body[k] !== null) {
        if (k === 'category') {
          const categoryStr = req.body[k].toString().trim();
          
          let categoryDoc = null;
          try {
            categoryDoc = await Category.findById(categoryStr);
          } catch (e) {
            // Not a valid ObjectId
          }
          
          if (!categoryDoc) {
            categoryDoc = await Category.findOne({
              $or: [{ slug: categoryStr.toLowerCase() }, { name: { $regex: categoryStr, $options: 'i' } }]
            });
          }
          
          if (!categoryDoc) {
            const slugify = require('slugify');
            categoryDoc = await Category.create({
              name: categoryStr,
              slug: slugify(categoryStr, { lower: true, strict: true })
            }).catch(err => {
              if (err.code === 11000) {
                return Category.findOne({ slug: slugify(categoryStr, { lower: true, strict: true }) });
              }
              throw err;
            });
          }
          
          product[k] = categoryDoc._id;
        } else if (k === 'price' || k === 'discountPrice' || k === 'stock') {
          product[k] = Number(req.body[k]);
        } else {
          product[k] = req.body[k];
        }
      }
    }
    
    await product.save();
    res.status(200).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
};

exports.bulkUpdatePrices = async (req, res, next) => {
  const { category, sellerId, percent } = req.body || {};
  const p = Number(percent);
  if (!Number.isFinite(p) || p === 0) return next(new AppError('percent must be a non‑zero number', 400));

  const filter = {};
  if (category) filter.category = category;
  if (sellerId) filter.sellerId = sellerId;

  const factor = 1 + p / 100;
  const result = await Product.updateMany(filter, {
    $mul: { price: factor, discountPrice: factor },
  });
  res.status(200).json({
    success: true,
    data: { matched: result.matchedCount ?? result.n, modified: result.modifiedCount ?? result.nModified },
  });
};

exports.updatePromotion = async (req, res, next) => {
  const {
    promotionLabel,
    promotionDiscountPercent,
    promotionActive,
    promotionExpiresAt,
    isPromoted,
    bannerImage,
    bannerText,
  } = req.body || {};
  const patch = {};
  if (promotionLabel !== undefined) patch.promotionLabel = promotionLabel;
  if (promotionDiscountPercent !== undefined) patch.promotionDiscountPercent = promotionDiscountPercent;
  if (promotionActive !== undefined) patch.promotionActive = !!promotionActive;
  if (promotionExpiresAt !== undefined) patch.promotionExpiresAt = promotionExpiresAt || null;
  if (isPromoted !== undefined) patch.isPromoted = !!isPromoted;
  if (bannerImage !== undefined) patch.bannerImage = (bannerImage || '').toString().trim();
  if (bannerText !== undefined) patch.bannerText = (bannerText || '').toString().trim();

  const product = await Product.findByIdAndUpdate(req.params.id, patch, { new: true });
  if (!product) return next(new AppError('Product not found', 404));
  res.status(200).json({ success: true, data: product });
};

exports.getOrders = async (req, res, next) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(50, parseInt(req.query.limit) || 10);
  const skip = (page - 1) * limit;
  const [orders, total] = await Promise.all([
    Order.find({})
      .populate('userId', 'name email')
      .sort('-createdAt')
      .skip(skip)
      .limit(limit)
      .lean(),
    Order.countDocuments(),
  ]);
  res.status(200).json({
    success: true,
    data: orders,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
};

exports.updateOrderStatus = async (req, res, next) => {
  const allowed = ['pending', 'processing', 'unshipped', 'shipped', 'delivered', 'cancelled'];
  const incoming = (req.body?.orderStatus || '').toString().toLowerCase().trim();
  if (!allowed.includes(incoming)) return next(new AppError('Invalid status', 400));

  const normalized = incoming === 'unshipped' ? 'processing' : incoming;
  const order = await Order.findById(req.params.id);
  if (!order) return next(new AppError('Order not found', 404));
  sanitizeOrderPaymentMethodForSave(order);

  order.orderStatus = normalized;
  if (normalized === 'delivered') {
    order.isDelivered = true;
    order.deliveredAt = new Date();
  }
  if (normalized !== 'delivered') {
    order.isDelivered = false;
    order.deliveredAt = null;
  }

  await order.save();
  res.status(200).json({ success: true, data: order });
};

// Returns management
exports.getReturns = async (req, res, next) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(50, parseInt(req.query.limit) || 10);
  const skip = (page - 1) * limit;
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  const [returns, total] = await Promise.all([
    ReturnRequest.find(filter)
      .populate('orderId', 'orderStatus totalPrice')
      .populate('userId', 'name email')
      .sort('-createdAt')
      .skip(skip)
      .limit(limit)
      .lean(),
    ReturnRequest.countDocuments(filter),
  ]);
  res.status(200).json({
    success: true,
    data: returns,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
};

exports.createReturn = async (req, res, next) => {
  const { orderId, userId, reason, status } = req.body || {};
  if (!orderId || !userId || !reason) return next(new AppError('orderId, userId and reason are required', 400));
  const ret = await ReturnRequest.create({
    orderId,
    userId,
    reason,
    status: status || 'pending',
  });
  res.status(201).json({ success: true, data: ret });
};

exports.updateReturn = async (req, res, next) => {
  const { reason, status } = req.body || {};
  const patch = {};
  if (reason !== undefined) patch.reason = reason;
  if (status !== undefined) patch.status = status;
  const ret = await ReturnRequest.findByIdAndUpdate(req.params.id, patch, { new: true });
  if (!ret) return next(new AppError('Return not found', 404));
  res.status(200).json({ success: true, data: ret });
};

exports.deleteReturn = async (req, res, next) => {
  const ret = await ReturnRequest.findByIdAndDelete(req.params.id);
  if (!ret) return next(new AppError('Return not found', 404));
  res.status(200).json({ success: true, message: 'Return deleted' });
};

// Payments summary
exports.getPaymentsSummary = async (req, res, next) => {
  const [summary, perMethod, recent] = await Promise.all([
    Payment.aggregate([
      { $match: { status: 'success' } },
      {
        $group: {
          _id: null,
          totalReceived: { $sum: '$totalAmount' },
          adminCommission: { $sum: '$adminCommission' },
          sellerAmount: { $sum: '$sellerAmount' },
          count: { $sum: 1 },
        },
      },
    ]),
    Payment.aggregate([
      { $match: { status: 'success' } },
      {
        $group: {
          _id: '$method',
          total: { $sum: '$totalAmount' },
          adminCommission: { $sum: '$adminCommission' },
          sellerAmount: { $sum: '$sellerAmount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ]),
    Payment.find({})
      .sort('-createdAt')
      .limit(20)
      .populate('userId', 'name email')
      .populate('orderId', 'orderStatus paymentStatus isPaid totalPrice'),
  ]);

  const base = summary[0] || { totalReceived: 0, count: 0 };
  const totalReceived = base.totalReceived || 0;
  const adminCommissionTotal = base.adminCommission || 0;
  const sellerAmountTotal = base.sellerAmount || 0;

  res.status(200).json({
    success: true,
    data: {
      totalReceived,
      paymentCount: base.count || 0,
      perMethod,
      adminCommission: adminCommissionTotal,
      sellerAmount: sellerAmountTotal,
      platformRevenueEstimate: adminCommissionTotal, // kept for backward compatibility with existing UI text
      recent,
    },
  });
};

exports.getPayments = async (req, res, next) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(50, parseInt(req.query.limit) || 20);
  const skip = (page - 1) * limit;
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.method) filter.method = req.query.method;

  const [payments, total] = await Promise.all([
    Payment.find(filter)
      .sort('-createdAt')
      .skip(skip)
      .limit(limit)
      .populate('userId', 'name email')
      .populate('orderId', 'orderStatus paymentStatus isPaid totalPrice'),
    Payment.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: payments,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
};
exports.getLogs = async (req, res, next) => {
  const fs = require('fs');
  const path = require('path');
  const logDir = path.join(process.cwd(), 'logs');
  let content = '';
  try {
    content = fs.readFileSync(path.join(logDir, 'combined.log'), 'utf8');
    content = content.split('\n').slice(-100).reverse().join('\n');
  } catch (e) {
    content = 'No logs yet.';
  }
  res.status(200).json({ success: true, data: { logs: content } });
};

// INVENTORY MANAGEMENT

exports.getInventory = async (req, res, next) => {
  const { page = 1, limit = 20, category, searchTerm, approval } = req.query;
  const skip = (page - 1) * limit;
  const filter = {};
  if (approval) filter.isApproved = approval === 'approved';
  if (category) filter.category = category;
  if (searchTerm) {
    filter.$or = [
      { title: { $regex: searchTerm, $options: 'i' } },
      { brand: { $regex: searchTerm, $options: 'i' } },
    ];
  }
  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort('-createdAt')
      .skip(skip)
      .limit(parseInt(limit))
      .populate('sellerId', 'name email')
      .populate('category', 'name'),
    Product.countDocuments(filter),
  ]);
  res.status(200).json({
    success: true,
    data: products,
    pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) },
  });
};

exports.updateProductAdmin = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return next(new AppError('Product not found', 404));
    
    const allowed = [
      'title',
      'description',
      'price',
      'discountPrice',
      'category',
      'brand',
      'stock',
      'isApproved',
    ];
    
    const Category = require('../models/Category');
    
    for (const key of allowed) {
      if (req.body[key] !== undefined && req.body[key] !== null) {
        if (key === 'category') {
          const categoryStr = req.body[key].toString().trim();
          
          let categoryDoc = null;
          try {
            categoryDoc = await Category.findById(categoryStr);
          } catch (e) {
            // Not a valid ObjectId
          }
          
          if (!categoryDoc) {
            categoryDoc = await Category.findOne({
              $or: [{ slug: categoryStr.toLowerCase() }, { name: { $regex: categoryStr, $options: 'i' } }]
            });
          }
          
          if (!categoryDoc) {
            const slugify = require('slugify');
            categoryDoc = await Category.create({
              name: categoryStr,
              slug: slugify(categoryStr, { lower: true, strict: true })
            }).catch(err => {
              if (err.code === 11000) {
                return Category.findOne({ slug: slugify(categoryStr, { lower: true, strict: true }) });
              }
              throw err;
            });
          }
          
          product[key] = categoryDoc._id;
        } else if (key === 'price' || key === 'discountPrice' || key === 'stock') {
          product[key] = Number(req.body[key]);
        } else {
          product[key] = req.body[key];
        }
      }
    }
    
    await product.save();
    res.status(200).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
};

exports.bulkUpdatePriceAdmin = async (req, res, next) => {
  const { productIds, newPrice, newDiscountPrice } = req.body;
  if (!Array.isArray(productIds) || productIds.length === 0) {
    return next(new AppError('Product IDs array required', 400));
  }
  if (!newPrice || newPrice <= 0) {
    return next(new AppError('Valid price required', 400));
  }
  const updates = { price: newPrice };
  if (newDiscountPrice) {
    if (newDiscountPrice >= newPrice) {
      return next(new AppError('Discount price must be less than actual price', 400));
    }
    updates.discountPrice = newDiscountPrice;
  }
  const result = await Product.updateMany({ _id: { $in: productIds } }, updates);
  res.status(200).json({
    success: true,
    message: `${result.modifiedCount} products updated`,
    data: result,
  });
};

exports.bulkApproveProducts = async (req, res, next) => {
  const { productIds } = req.body;
  if (!Array.isArray(productIds) || productIds.length === 0) {
    return next(new AppError('Product IDs array required', 400));
  }
  const result = await Product.updateMany({ _id: { $in: productIds } }, { isApproved: true });
  res.status(200).json({
    success: true,
    message: `${result.modifiedCount} products approved`,
    data: result,
  });
};

exports.bulkRejectProducts = async (req, res, next) => {
  const { productIds } = req.body;
  if (!Array.isArray(productIds) || productIds.length === 0) {
    return next(new AppError('Product IDs array required', 400));
  }
  const result = await Product.deleteMany({ _id: { $in: productIds } });
  res.status(200).json({
    success: true,
    message: `${result.deletedCount} products rejected and deleted`,
    data: result,
  });
};

// PROMOTION MANAGEMENT

exports.createPromotion = async (req, res, next) => {
  const { productIds, promotionLabel, promotionDiscountPercent, promotionExpiresAt } = req.body;
  if (!Array.isArray(productIds) || productIds.length === 0) {
    return next(new AppError('Product IDs array required', 400));
  }
  if (!promotionLabel) {
    return next(new AppError('Promotion label required', 400));
  }
  if (promotionDiscountPercent < 0 || promotionDiscountPercent > 90) {
    return next(new AppError('Discount percent must be between 0 and 90', 400));
  }
  const updateData = {
    promotionLabel,
    promotionDiscountPercent,
    promotionActive: true,
  };
  if (promotionExpiresAt) {
    updateData.promotionExpiresAt = new Date(promotionExpiresAt);
  }
  const result = await Product.updateMany({ _id: { $in: productIds } }, updateData);
  res.status(200).json({
    success: true,
    message: `Promotion applied to ${result.modifiedCount} products`,
    data: result,
  });
};

exports.deactivatePromotion = async (req, res, next) => {
  const { productIds } = req.body;
  if (!Array.isArray(productIds) || productIds.length === 0) {
    return next(new AppError('Product IDs array required', 400));
  }
  const result = await Product.updateMany(
    { _id: { $in: productIds } },
    { promotionActive: false }
  );
  res.status(200).json({
    success: true,
    message: `Promotion deactivated on ${result.modifiedCount} products`,
    data: result,
  });
};

exports.getActivePromotions = async (req, res, next) => {
  const { page = 1, limit = 20 } = req.query;
  const skip = (page - 1) * limit;
  const [products, total] = await Promise.all([
    Product.find({
      promotionActive: true,
      $or: [
        { promotionExpiresAt: { $gte: new Date() } },
        { promotionExpiresAt: { $exists: false } },
      ],
    })
      .sort('-createdAt')
      .skip(skip)
      .limit(parseInt(limit))
      .populate('sellerId', 'name email')
      .populate('category', 'name'),
    Product.countDocuments({
      promotionActive: true,
      $or: [
        { promotionExpiresAt: { $gte: new Date() } },
        { promotionExpiresAt: { $exists: false } },
      ],
    }),
  ]);
  res.status(200).json({
    success: true,
    data: products,
    pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) },
  });
};

exports.getReturnReports = async (req, res, next) => {
  try {
    const ReturnRequest = require('../models/ReturnRequest');
    const Seller = require('../models/Seller');
    const User = require('../models/User'); // fallback if seller name isn't present
    
    const [totalReturns, statusCounts, sellerCounts] = await Promise.all([
      ReturnRequest.countDocuments(),
      ReturnRequest.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      ReturnRequest.aggregate([
        { $group: { _id: '$sellerId', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ])
    ]);

    // Populate seller names
    const sellerReport = [];
    for (const sc of sellerCounts) {
      if (!sc._id) continue;
      // Seller model uses `name` field (not storeName). Check sellers collection first, then users.
      const seller = await Seller.findById(sc._id).select('name email storeName');
      const user = !seller ? await User.findById(sc._id).select('name email') : null;
      sellerReport.push({
        sellerId: sc._id,
        storeName: seller?.storeName || seller?.name || user?.name || 'Unknown Seller',
        sellerEmail: seller?.email || user?.email || '',
        count: sc.count
      });
    }

    const stats = { pending: 0, approved: 0, rejected: 0 };
    statusCounts.forEach(sc => {
      if (stats[sc._id] !== undefined) stats[sc._id] = sc.count;
    });

    res.status(200).json({
      success: true,
      data: {
        totalReturns,
        statusReport: stats,
        sellerReport
      }
    });
  } catch (err) {
    next(err);
  }
};
