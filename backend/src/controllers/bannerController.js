const Banner = require('../models/Banner');
const { AppError } = require('../middleware/errorHandler');

exports.getActiveBanners = async (req, res, next) => {
  const banners = await Banner.find({ active: true }).sort({ position: 1, createdAt: -1 });
  
  // Transform to match frontend expectations
  const mappedBanners = banners.map(b => {
    const doc = b.toObject();
    return { ...doc, isActive: doc.active, order: doc.position };
  });

  res.status(200).json({ success: true, data: mappedBanners });
};

exports.getAllBanners = async (req, res, next) => {
  const banners = await Banner.find().sort({ position: 1, createdAt: -1 });
  const mappedBanners = banners.map(b => {
    const doc = b.toObject();
    return { ...doc, isActive: doc.active, order: doc.position };
  });
  res.status(200).json({ success: true, data: mappedBanners });
};

exports.createBanner = async (req, res, next) => {
  const { title, imageUrl, linkUrl, isActive, order } = req.body;
  const banner = await Banner.create({
    title,
    imageUrl,
    linkUrl,
    active: isActive !== undefined ? isActive : true,
    position: order || 0
  });

  const doc = banner.toObject();
  res.status(201).json({ success: true, data: { ...doc, isActive: doc.active, order: doc.position } });
};

exports.updateBanner = async (req, res, next) => {
  const { title, imageUrl, linkUrl, isActive, order } = req.body;
  
  const updateData = {};
  if (title !== undefined) updateData.title = title;
  if (imageUrl !== undefined) updateData.imageUrl = imageUrl;
  if (linkUrl !== undefined) updateData.linkUrl = linkUrl;
  if (isActive !== undefined) updateData.active = isActive;
  if (order !== undefined) updateData.position = order;

  const banner = await Banner.findByIdAndUpdate(req.params.id, updateData, {
    new: true,
    runValidators: true,
  });

  if (!banner) {
    return next(new AppError('No banner found with that ID', 404));
  }

  const doc = banner.toObject();
  res.status(200).json({ success: true, data: { ...doc, isActive: doc.active, order: doc.position } });
};

exports.deleteBanner = async (req, res, next) => {
  const banner = await Banner.findByIdAndDelete(req.params.id);
  if (!banner) {
    return next(new AppError('No banner found with that ID', 404));
  }
  res.status(200).json({ success: true, message: 'Banner deleted' });
};

