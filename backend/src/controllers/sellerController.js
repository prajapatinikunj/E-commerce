const Product = require('../models/Product');
const Order = require('../models/Order');
const SellerApplication = require('../models/SellerApplication');
const Payment = require('../models/Payment');
const AdminRevenue = require('../models/AdminRevenue');
const cloudinary = require('../config/cloudinary');
const { AppError } = require('../middleware/errorHandler');
const logger = require('../utils/logger');
const { isOrderPaid, sanitizeOrderPaymentMethodForSave } = require('../utils/orderPayment');

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

const uploadToCloudinary = async (file, folder) => {
  const hasCloudinary =
    !!process.env.CLOUDINARY_CLOUD_NAME && !!process.env.CLOUDINARY_API_KEY && !!process.env.CLOUDINARY_API_SECRET;
  if (!hasCloudinary) {
    logger.warn('Cloudinary not configured - skipping image upload');
    return {
      url: 'https://dummyimage.com/300x300/cccccc/000000.png?text=Product',
      publicId: 'placeholder'
    };
  }

  const result = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'auto' },
      (err, res) => (err ? reject(err) : resolve(res))
    );
    stream.end(file.buffer);
  });
  return { url: result.secure_url, publicId: result.public_id };
};

exports.getApplication = async (req, res, next) => {
  let app = await SellerApplication.findOne({ sellerId: req.user.id });
  if (!app) {
    app = await SellerApplication.create({
      sellerId: req.user.id,
      status: req.user.isApprovedSeller ? 'approved' : 'draft',
      step1: {
        name: req.user.name || '',
        email: req.user.email || '',
        mobileNumber: req.user.phone || '',
      },
    });
  }
  res.status(200).json({ success: true, data: app });
};

exports.saveStep1 = async (req, res, next) => {
  const payload = req.body || {};
  const update = {
    'step1.name': payload.name ?? payload.step1?.name,
    'step1.email': payload.email ?? payload.step1?.email,
    'step1.mobileNumber': payload.mobileNumber ?? payload.step1?.mobileNumber,
    'step1.gstNumber': payload.gstNumber ?? payload.step1?.gstNumber,
    'step1.panNumber': payload.panNumber ?? payload.step1?.panNumber,
    'step1.bankDetails.accountHolderName':
      payload.bankDetails?.accountHolderName ?? payload.step1?.bankDetails?.accountHolderName,
    'step1.bankDetails.accountNumber':
      payload.bankDetails?.accountNumber ?? payload.step1?.bankDetails?.accountNumber,
    'step1.bankDetails.ifsc': payload.bankDetails?.ifsc ?? payload.step1?.bankDetails?.ifsc,
    'step1.bankDetails.bankName': payload.bankDetails?.bankName ?? payload.step1?.bankDetails?.bankName,
  };

  Object.keys(update).forEach((k) => update[k] === undefined && delete update[k]);

  const app = await SellerApplication.findOneAndUpdate(
    { sellerId: req.user.id },
    { $set: update, $setOnInsert: { sellerId: req.user.id } },
    { new: true, upsert: true }
  );

  res.status(200).json({ success: true, data: app });
};

exports.submitStep2 = async (req, res, next) => {
  try {
    const files = req.files || {};
    const docUploads = {};

    const safeUpload = async (fieldKey, targetKey) => {
      const file = files[fieldKey]?.[0];
      if (!file) return;
      try {
        const uploaded = await uploadToCloudinary(file, 'ecom/seller-docs');
        docUploads[targetKey] = uploaded;
      } catch (err) {
        logger.error('Seller doc upload failed:', { fieldKey, message: err.message });
        // Documents are optional – do not fail the whole step on upload error
      }
    };

    await safeUpload('gstProof', 'gstProof');
    await safeUpload('bankProof', 'bankProof');
    await safeUpload('addressProof', 'addressProof');

    const $set = {
      status: 'pending',
      'review.rejectionReason': '',
      'review.reviewedAt': null,
      'review.reviewedBy': null,
    };

    if (docUploads.gstProof) $set['step2.documents.gstProof'] = docUploads.gstProof;
    if (docUploads.bankProof) $set['step2.documents.bankProof'] = docUploads.bankProof;
    if (docUploads.addressProof) $set['step2.documents.addressProof'] = docUploads.addressProof;

    const app = await SellerApplication.findOneAndUpdate(
      { sellerId: req.user.id },
      { $set, $setOnInsert: { sellerId: req.user.id } },
      { new: true, upsert: true }
    );

    res.status(200).json({
      success: true,
      data: {
        application: app,
        sellerStatus: req.user.isApprovedSeller ? 'approved' : app.status,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getDashboard = async (req, res, next) => {
  const sellerId = req.user.id;
  const [productCount, orderCount, orders, lowStockProducts] = await Promise.all([
    Product.countDocuments({ sellerId }),
    Order.countDocuments({ 'orderItems.productId': { $in: await Product.find({ sellerId }).distinct('_id') } }),
    Order.find({
      'orderItems.productId': { $in: await Product.find({ sellerId }).distinct('_id') },
    })
      .sort('-createdAt')
      .limit(10)
      .populate('userId', 'name email'),
    Product.find({ sellerId, stock: { $lte: 5, $gte: 0 } }).limit(10),
  ]);
  const allOrders = await Order.find({}).populate('userId', 'name');
  const sellerProductIds = (await Product.find({ sellerId }).select('_id')).map((p) => p._id);
  const sellerOrders = allOrders.filter((o) =>
    o.orderItems.some((i) => sellerProductIds.some((id) => id.equals(i.productId)))
  );
  const totalSales = sellerOrders
    .filter((o) => isOrderPaid(o) && o.orderStatus !== 'cancelled')
    .reduce((sum, o) => {
      const itemTotal = o.orderItems
        .filter((i) => sellerProductIds.some((id) => id.equals(i.productId)))
        .reduce((s, i) => s + i.price * i.quantity, 0);
      return sum + itemTotal;
    }, 0);

  const adminCut = round2(totalSales * 0.03);
  const netEarnings = round2(totalSales - adminCut);

  res.status(200).json({
    success: true,
    data: {
      productCount,
      orderCount: sellerOrders.length,
      revenue: totalSales, // backward compatibility (older UI used `revenue`)
      totalSales,
      adminCut,
      netEarnings,
      recentOrders: sellerOrders.slice(0, 10),
      lowStock: lowStockProducts,
    },
  });
};

exports.getSellerProducts = async (req, res, next) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(50, parseInt(req.query.limit) || 12);
  const skip = (page - 1) * limit;
  const [products, total] = await Promise.all([
    Product.find({ sellerId: req.user.id }).sort('-createdAt').skip(skip).limit(limit),
    Product.countDocuments({ sellerId: req.user.id }),
  ]);
  res.status(200).json({
    success: true,
    data: products,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
};

exports.addProduct = async (req, res, next) => {
  try {
    const { title, description, price, discountPrice, category, brand, stock, imageUrl } = req.body;
    
    logger.info('addProduct called with body:', { 
      title, 
      description: description?.substring(0, 50), 
      price, 
      discountPrice, 
      category, 
      brand, 
      stock,
      userId: req.user?.id,
      isApprovedSeller: req.user?.isApprovedSeller 
    });
    logger.info('addProduct files:', { fileCount: req.files?.length || 0 });
    
    // Validate required fields
    if (!title?.trim()) {
      logger.warn('Validation failed: title is required');
      return next(new AppError('Product title is required', 400));
    }
    if (!description?.trim()) {
      logger.warn('Validation failed: description is required');
      return next(new AppError('Product description is required', 400));
    }
    if (!category?.toString().trim()) {
      logger.warn('Validation failed: category is required or empty', { category });
      return next(new AppError('Category is required', 400));
    }

    // Validate and parse numeric fields
    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum <= 0) {
      logger.warn('Validation failed: invalid price', { price, priceNum });
      return next(new AppError('Price must be a positive number', 400));
    }

    let discountPriceNum = null;
    if (discountPrice !== undefined && discountPrice !== null && discountPrice !== '') {
      discountPriceNum = parseFloat(discountPrice);
      if (isNaN(discountPriceNum) || discountPriceNum < 0) {
        logger.warn('Validation failed: invalid discount price', { discountPrice, discountPriceNum });
        return next(new AppError('Discount price must be a valid non-negative number', 400));
      }
      if (discountPriceNum >= priceNum) {
        logger.warn('Validation failed: discount >= price', { discountPrice: discountPriceNum, price: priceNum });
        return next(new AppError('Discount price must be less than the actual price', 400));
      }
    }

    let stockNum = 0;
    if (stock !== undefined && stock !== null && stock !== '') {
      stockNum = parseInt(stock, 10);
      if (isNaN(stockNum) || stockNum < 0) {
        logger.warn('Validation failed: invalid stock', { stock, stockNum });
        return next(new AppError('Stock must be a valid non-negative integer', 400));
      }
    }

    // Verify user is authenticated
    if (!req.user || !req.user.id) {
      logger.error('No user found in request');
      return next(new AppError('User authentication failed', 401));
    }

    // Look up or create category
    const Category = require('../models/Category');
    const categoryStr = category.toString().trim();
    
    logger.info('Looking up category:', categoryStr);
    
    // First try to find by ObjectId
    let categoryDoc = null;
    try {
      categoryDoc = await Category.findById(categoryStr);
      if (categoryDoc) logger.info('Found category by ID:', categoryDoc._id);
    } catch (e) {
      // Not a valid ObjectId, try by name/slug
      logger.info('Not a valid ObjectId, trying by name/slug');
    }
    
    // If not found, try by slug or name
    if (!categoryDoc) {
      categoryDoc = await Category.findOne({
        $or: [
          { slug: categoryStr.toLowerCase() },
          { name: { $regex: categoryStr, $options: 'i' } }
        ]
      });
      if (categoryDoc) logger.info('Found category by slug/name:', categoryDoc._id);
    }
    
    // If still not found, create it
    if (!categoryDoc) {
      logger.info('Creating new category:', categoryStr);
      const slugify = require('slugify');
      const newSlug = slugify(categoryStr, { lower: true, strict: true });
      
      categoryDoc = await Category.create({
        name: categoryStr,
        slug: newSlug
      }).catch(err => {
        // Handle duplicate slug error
        if (err.code === 11000) {
          logger.info('Category slug already exists, finding it');
          return Category.findOne({ slug: newSlug });
        }
        logger.error('Category creation error:', err);
        throw err;
      });
      
      if (categoryDoc) logger.info('Created new category:', categoryDoc._id);
    }

    // Process images
    const images = [];

    // If seller provided a direct image URL, prefer that as first image
    const imageUrlTrimmed = (imageUrl || '').toString().trim();
    if (imageUrlTrimmed) {
      images.push({ url: imageUrlTrimmed, publicId: '' });
    }

    if (req.files?.length) {
      logger.info('Processing', req.files.length, 'images');
      for (const file of req.files) {
        try {
          const uploadedImage = await uploadToCloudinary(file, 'ecom/products');
          images.push(uploadedImage);
          logger.info('Image uploaded successfully');
        } catch (imgErr) {
          logger.error('Image upload failed:', imgErr);
          // Continue anyway - images are optional
        }
      }
    } else {
      logger.info('No images provided');
    }
    
    // Create product
    const productData = {
      title: title.trim(),
      description: description.trim(),
      price: priceNum,
      discountPrice: discountPriceNum,
      category: categoryDoc._id,
      brand: brand?.trim() || '',
      stock: stockNum,
      images: images.length > 0 ? images : [],
      sellerId: req.user.id,
      isApproved: false,
    };
    
    logger.info('Creating product with validated data:', { title: productData.title, price: productData.price, discount: productData.discountPrice, stock: productData.stock });
    
    const product = await Product.create(productData);
    
    logger.info('Product created successfully:', { 
      productId: product._id, 
      title: product.title,
      price: product.price,
      sellerId: product.sellerId 
    });
    
    res.status(201).json({ success: true, data: product, message: 'Product created successfully and is pending admin approval' });
  } catch (err) {
    logger.error('Error in addProduct:', {
      message: err.message,
      stack: err.stack,
      code: err.code,
      name: err.name
    });
    next(err);
  }
};

exports.updateProduct = async (req, res, next) => {
  try {
    logger.info('updateProduct called for product:', req.params.id);
    
    const product = await Product.findOne({ _id: req.params.id, sellerId: req.user.id });
    if (!product) {
      logger.warn('Product not found:', { id: req.params.id, sellerId: req.user.id });
      return next(new AppError('Product not found', 404));
    }
    
    const allowed = ['title', 'description', 'price', 'discountPrice', 'category', 'brand', 'stock', 'imageUrl'];
    const Category = require('../models/Category');
    
    // Validate numeric fields if provided
    if (req.body.price !== undefined && req.body.price !== null && req.body.price !== '') {
      const priceNum = parseFloat(req.body.price);
      if (isNaN(priceNum) || priceNum <= 0) {
        return next(new AppError('Price must be a positive number', 400));
      }
      req.body.price = priceNum;
    }

    if (req.body.discountPrice !== undefined && req.body.discountPrice !== null && req.body.discountPrice !== '') {
      const discountNum = parseFloat(req.body.discountPrice);
      if (isNaN(discountNum) || discountNum < 0) {
        return next(new AppError('Discount price must be a valid non-negative number', 400));
      }
      if (req.body.price !== undefined && discountNum >= parseFloat(req.body.price)) {
        return next(new AppError('Discount price must be less than the actual price', 400));
      } else if (req.body.price === undefined && discountNum >= product.price) {
        return next(new AppError('Discount price must be less than the actual price', 400));
      }
      req.body.discountPrice = discountNum;
    }

    if (req.body.stock !== undefined && req.body.stock !== null && req.body.stock !== '') {
      const stockNum = parseInt(req.body.stock, 10);
      if (isNaN(stockNum) || stockNum < 0) {
        return next(new AppError('Stock must be a valid non-negative integer', 400));
      }
      req.body.stock = stockNum;
    }
    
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
              $or: [
                { slug: categoryStr.toLowerCase() },
                { name: { $regex: categoryStr, $options: 'i' } }
              ]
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
          // Already validated and converted above
          product[key] = req.body[key];
        } else if (key === 'imageUrl') {
          const url = req.body[key]?.toString().trim();
          if (url) {
            product.images = [{ url, publicId: '' }];
          }
        } else if (key === 'title' || key === 'description' || key === 'brand') {
          product[key] = req.body[key]?.trim?.() || req.body[key];
        } else {
          product[key] = req.body[key];
        }
      }
    }
    
    if (req.files?.length) {
      logger.info('Processing', req.files.length, 'new images for update');
      for (const file of req.files) {
        try {
          const uploadedImage = await uploadToCloudinary(file, 'ecom/products');
          product.images.push(uploadedImage);
        } catch (imgErr) {
          logger.error('Image upload failed during update:', imgErr);
          // Continue anyway
        }
      }
    }
    
    await product.save();
    logger.info('Product updated successfully:', product._id);
    res.status(200).json({ success: true, data: product, message: 'Product updated successfully' });
  } catch (err) {
    logger.error('Error in updateProduct:', err.message, err.stack);
    next(err);
  }
};

exports.deleteProduct = async (req, res, next) => {
  const product = await Product.findOne({ _id: req.params.id, sellerId: req.user.id });
  if (!product) return next(new AppError('Product not found', 404));
  await product.deleteOne();
  res.status(200).json({ success: true, message: 'Product deleted' });
};

exports.getSellerOrders = async (req, res, next) => {
  const sellerId = req.user.id;
  const productIds = (await Product.find({ sellerId }).select('_id')).map((p) => p._id);
  const orders = await Order.find({
    orderItems: { $elemMatch: { productId: { $in: productIds } } },
  })
    .sort('-createdAt')
    .populate('userId', 'name email');
  res.status(200).json({ success: true, data: orders });
};

const getDateRange = (period) => {
  const now = new Date();
  let start = null;
  if (period === 'today') {
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else if (period === 'week') {
    start = new Date(now);
    start.setDate(start.getDate() - 7);
  } else if (period === 'month') {
    start = new Date(now);
    start.setMonth(start.getMonth() - 1);
  }
  return start ? { $gte: start } : {};
};

const formatPaymentMethod = (method) => {
  const m = (method || '').toString().toLowerCase();
  if (m === 'cod') return 'COD';
  if (m === 'upi') return 'UPI';
  if (m === 'credit_card') return 'Credit Card';
  if (m === 'debit_card') return 'Debit Card';
  return method || '–';
};

exports.getSellerPricing = async (req, res, next) => {
  const sellerId = req.user.id;
  const period = (req.query.period || 'all').toLowerCase();
  const productIds = (await Product.find({ sellerId }).select('_id')).map((p) => p._id);
  const dateFilter = getDateRange(period);
  const query = {
    orderItems: { $elemMatch: { productId: { $in: productIds } } },
  };
  if (Object.keys(dateFilter).length) query.createdAt = dateFilter;

  const orders = await Order.find(query)
    .sort('-createdAt')
    .populate('userId', 'name')
    .lean();

  const rows = [];
  const orderIds = new Set();
  let totalRevenue = 0;
  let totalDiscounts = 0;
  let pendingPayments = 0;

  for (const order of orders) {
    const customerName = order.userId?.name || '–';
    const paymentMethod = formatPaymentMethod(order.paymentMethod);
    const paymentStatus = (order.paymentStatus || 'PENDING').toString().toUpperCase();
    const orderDate = order.createdAt;
    const paid = isOrderPaid(order);
    const isCancelled = order.orderStatus === 'cancelled';

    for (const item of order.orderItems) {
      if (!productIds.some((id) => id.equals(item.productId))) continue;
      const basePrice = item.basePrice ?? item.price;
      const discountPerUnit = item.discountPerUnit ?? 0;
      const finalPrice = item.price;
      const quantity = item.quantity || 1;
      const revenue = finalPrice * quantity;
      const discount = discountPerUnit * quantity;

      rows.push({
        orderId: order._id,
        product: item.name,
        quantity,
        basePrice,
        discount,
        finalPrice: finalPrice * quantity,
        paymentStatus,
        paymentMethod,
        revenue,
        orderDate,
      });

      orderIds.add(order._id.toString());
      if (!isCancelled) {
        if (paid) {
          totalRevenue += revenue;
          totalDiscounts += discount;
        } else {
          pendingPayments += revenue;
        }
      }
    }
  }

  const summary = {
    totalOrders: orderIds.size,
    totalSales: totalRevenue,
    totalRevenue, // backward compatibility
    totalDiscounts,
    adminCut: round2(totalRevenue * 0.03),
    netEarnings: round2(totalRevenue - totalRevenue * 0.03),
    pendingPayments,
  };

  res.status(200).json({ success: true, data: { summary, rows } });
};

exports.updateOrderStatus = async (req, res, next) => {
  const order = await Order.findById(req.params.id);
  if (!order) return next(new AppError('Order not found', 404));
  sanitizeOrderPaymentMethodForSave(order);
  const sellerId = req.user.id;
  const Product = require('../models/Product');
  const sellerProductIds = (await Product.find({ sellerId }).select('_id')).map((p) => p._id);
  const hasSellerItem = order.orderItems.some((i) =>
    sellerProductIds.some((id) => id.equals(i.productId))
  );
  if (!hasSellerItem) return next(new AppError('Not authorized', 403));
  const { orderStatus } = req.body;
  const allowed = ['pending', 'processing', 'unshipped', 'shipped', 'delivered', 'cancelled'];
  const incoming = (orderStatus || '').toString().toLowerCase().trim();
  if (!allowed.includes(incoming)) {
    return next(new AppError('Invalid status', 400));
  }
  const normalized = incoming === 'unshipped' ? 'processing' : incoming;
  order.orderStatus = normalized;
  if (normalized === 'delivered') {
    order.isDelivered = true;
    order.deliveredAt = new Date();
    if (order.paymentMethod === 'cod') {
      order.paymentStatus = 'PAID';
      order.isPaid = true;
      order.paidAt = new Date();
    }
  } else {
    order.isDelivered = false;
    order.deliveredAt = null;
  }
  await order.save();
  if (normalized === 'delivered' && order.paymentMethod === 'cod') {
    const { createReceipt } = require('../utils/receiptHelper');
    await createReceipt({
      userId: order.userId.toString(),
      orderId: order._id.toString(),
      paymentId: '',
      amount: order.totalPrice,
      orderItems: order.orderItems,
      paymentMethod: 'COD',
      status: 'SUCCESS',
    });

    // Create payment + commission ledger for COD orders
    const items = Array.isArray(order?.orderItems) ? order.orderItems : [];
    const productIds = Array.from(new Set(items.map((i) => i.productId).filter(Boolean)));
    const products = await Product.find({ _id: { $in: productIds } }).select('_id sellerId').lean();
    const byId = new Map(products.map((p) => [p._id.toString(), p]));

    const bySeller = new Map(); // sellerId -> { sellerId, totalAmount, adminCommission, sellerAmount }
    for (const item of items) {
      const pid = item.productId?.toString?.() || item.productId;
      const productDoc = pid ? byId.get(pid) : null;
      const sellerId = productDoc?.sellerId;
      if (!sellerId) continue;

      const sellerKey = sellerId.toString();
      const lineTotal = round2((item.price || 0) * (item.quantity || 1));
      const adminCommission = round2(lineTotal * 0.03);
      const sellerAmount = round2(lineTotal - adminCommission);

      const current = bySeller.get(sellerKey) || {
        sellerId,
        totalAmount: 0,
        adminCommission: 0,
        sellerAmount: 0,
      };
      current.totalAmount = round2(current.totalAmount + lineTotal);
      current.adminCommission = round2(current.adminCommission + adminCommission);
      current.sellerAmount = round2(current.sellerAmount + sellerAmount);
      bySeller.set(sellerKey, current);
    }

    const sellerPayouts = Array.from(bySeller.values()).map((v) => ({
      sellerId: v.sellerId,
      totalAmount: v.totalAmount,
      adminCommission: v.adminCommission,
      sellerAmount: v.sellerAmount,
    }));

    const totalAmount = round2(sellerPayouts.reduce((s, p) => s + p.totalAmount, 0));
    const adminCommission = round2(sellerPayouts.reduce((s, p) => s + p.adminCommission, 0));
    const sellerAmount = round2(sellerPayouts.reduce((s, p) => s + p.sellerAmount, 0));

    const payment = await Payment.findOneAndUpdate(
      { orderId: order._id },
      {
        $set: {
          userId: order.userId,
          method: 'cod',
          status: 'success',
          totalAmount,
          adminCommission,
          sellerAmount,
          amount: totalAmount, // legacy
          sellerPayouts,
        },
      },
      { upsert: true, new: true }
    );

    if (payment?.sellerPayouts?.length) {
      await AdminRevenue.deleteMany({ paymentId: payment._id });
      await AdminRevenue.insertMany(
        payment.sellerPayouts.map((p) => ({
          paymentId: payment._id,
          orderId: order._id,
          userId: order.userId,
          sellerId: p.sellerId,
          totalAmount: p.totalAmount,
          adminCommission: p.adminCommission,
          sellerAmount: p.sellerAmount,
        }))
      );
    }
  }
  res.status(200).json({ success: true, data: order });
};

exports.bulkUpdatePrice = async (req, res, next) => {
  const { productIds, newPrice, newDiscountPrice } = req.body;
  if (!Array.isArray(productIds) || productIds.length === 0) {
    return next(new AppError('Product IDs array required', 400));
  }
  if (!newPrice || newPrice <= 0) {
    return next(new AppError('Valid price required', 400));
  }
  const products = await Product.find({
    _id: { $in: productIds },
    sellerId: req.user.id,
  });
  if (products.length !== productIds.length) {
    return next(new AppError('Some products not found or not owned by seller', 403));
  }
  const updates = {
    price: newPrice,
  };
  if (newDiscountPrice) {
    if (newDiscountPrice >= newPrice) {
      return next(new AppError('Discount price must be less than actual price', 400));
    }
    updates.discountPrice = newDiscountPrice;
  }
  const result = await Product.updateMany(
    { _id: { $in: productIds }, sellerId: req.user.id },
    updates
  );
  res.status(200).json({
    success: true,
    message: `${result.modifiedCount} products updated`,
    data: result,
  });
};

exports.bulkDeleteProducts = async (req, res, next) => {
  const { productIds } = req.body;
  if (!Array.isArray(productIds) || productIds.length === 0) {
    return next(new AppError('Product IDs array required', 400));
  }
  const products = await Product.find({
    _id: { $in: productIds },
    sellerId: req.user.id,
  });
  if (products.length !== productIds.length) {
    return next(new AppError('Some products not found or not owned by seller', 403));
  }
  const result = await Product.deleteMany({
    _id: { $in: productIds },
    sellerId: req.user.id,
  });
  res.status(200).json({
    success: true,
    message: `${result.deletedCount} products deleted`,
    data: result,
  });
};

exports.bulkUpdateStock = async (req, res, next) => {
  const { updates } = req.body;
  if (!Array.isArray(updates) || updates.length === 0) {
    return next(new AppError('Updates array required', 400));
  }
  let modifiedCount = 0;
  for (const { productId, stock } of updates) {
    const product = await Product.findOne({ _id: productId, sellerId: req.user.id });
    if (!product) {
      continue;
    }
    product.stock = stock;
    await product.save();
    modifiedCount++;
  }
  res.status(200).json({
    success: true,
    message: `${modifiedCount} products stock updated`,
  });
};

/* ─────────────────────────────────────────────────────────────────
   Seller profile (GET / PUT /seller/profile)
   ───────────────────────────────────────────────────────────────── */
const Seller = require('../models/Seller');

exports.getSellerProfile = async (req, res, next) => {
  try {
    const seller = await Seller.findById(req.user.id)
      .select('-password -refreshToken')
      .lean();
    if (!seller) return next(new AppError('Seller not found', 404));
    res.status(200).json({ success: true, data: seller });
  } catch (err) {
    next(err);
  }
};

exports.updateSellerProfile = async (req, res, next) => {
  try {
    const allowed = ['storeName', 'phone', 'website', 'logoUrl', 'address', 'description'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }
    // Also allow updating the display name
    if (req.body.email) {
      // do not change email — ignore silently for safety
    }
    const seller = await Seller.findByIdAndUpdate(
      req.user.id,
      { $set: updates },
      { new: true, runValidators: false }
    ).select('-password -refreshToken');
    if (!seller) return next(new AppError('Seller not found', 404));
    res.status(200).json({ success: true, data: seller });
  } catch (err) {
    next(err);
  }
};

/* ─────────────────────────────────────────────────────────────────
   Return management (seller)
   ───────────────────────────────────────────────────────────────── */

exports.getSellerReturns = async (req, res, next) => {
  try {
    const ReturnRequest = require('../models/ReturnRequest');
    const returns = await ReturnRequest.find({ sellerId: req.user.id })
      .populate('orderId', 'orderItems totalPrice createdAt shippingAddress returnStatus')
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .lean();
    res.status(200).json({ success: true, data: returns });
  } catch (err) {
    next(err);
  }
};

exports.acceptReturn = async (req, res, next) => {
  try {
    const ReturnRequest = require('../models/ReturnRequest');
    const ret = await ReturnRequest.findOne({ _id: req.params.id, sellerId: req.user.id });
    if (!ret) return next(new AppError('Return request not found', 404));

    const order = await Order.findById(ret.orderId);
    if (order) {
      const deductionAmount = order.totalPrice * 0.03;
      const refundAmount = order.totalPrice - deductionAmount;
      
      ret.deductionAmount = deductionAmount;
      ret.refundAmount = refundAmount;
      
      order.returnStatus = 'approved';
      order.paymentStatus = 'REFUNDED';
      await order.save();
    }

    ret.status = 'approved';
    await ret.save();

    res.status(200).json({ success: true, data: ret });
  } catch (err) {
    next(err);
  }
};

exports.rejectReturn = async (req, res, next) => {
  try {
    const ReturnRequest = require('../models/ReturnRequest');
    const ret = await ReturnRequest.findOne({ _id: req.params.id, sellerId: req.user.id });
    if (!ret) return next(new AppError('Return request not found', 404));

    ret.status = 'rejected';
    await ret.save();

    const order = await Order.findById(ret.orderId);
    if (order) {
      order.returnStatus = 'rejected';
      await order.save();
    }

    res.status(200).json({ success: true, data: ret });
  } catch (err) {
    next(err);
  }
};
