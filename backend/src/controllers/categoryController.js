const slugify = require('slugify');
const Category = require('../models/Category');
const { AppError } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

const normalizeName = (name) => (name || '').toString().trim();

exports.getCategoriesPublic = async (req, res, next) => {
  try {
    const categories = await Category.find({}).sort('name').select('name slug image');
    // Return both keys for compatibility with existing and new frontend code.
    res.status(200).json({ success: true, categories, data: categories });
  } catch (err) {
    next(new AppError(err.message || 'Failed to fetch categories', 500));
  }
};

exports.createCategory = async (req, res, next) => {
  try {
    const name = normalizeName(req.body?.name);
    if (!name) return next(new AppError('Category name is required', 400));

    const slug = slugify(name, { lower: true, strict: true });
    const image = (req.body?.image || '').toString().trim();
    const category = await Category.create({ name, slug, image });
    res.status(201).json({ success: true, data: category });
  } catch (err) {
    if (err?.code === 11000) return next(new AppError('Category already exists', 400));
    logger.error('createCategory error:', err);
    next(new AppError(err.message || 'Failed to create category', 500));
  }
};

exports.updateCategory = async (req, res, next) => {
  try {
    const id = req.params.id;
    const name = normalizeName(req.body?.name);
    if (!name) return next(new AppError('Category name is required', 400));

    const slug = slugify(name, { lower: true, strict: true });
    const image = req.body?.image !== undefined ? (req.body.image || '').toString().trim() : undefined;
    const category = await Category.findByIdAndUpdate(
      id,
      image !== undefined ? { name, slug, image } : { name, slug },
      { new: true, runValidators: true }
    );
    if (!category) return next(new AppError('Category not found', 404));

    res.status(200).json({ success: true, data: category });
  } catch (err) {
    if (err?.code === 11000) return next(new AppError('Category already exists', 400));
    next(new AppError(err.message || 'Failed to update category', 500));
  }
};

exports.deleteCategory = async (req, res, next) => {
  try {
    const id = req.params.id;
    const category = await Category.findByIdAndDelete(id);
    if (!category) return next(new AppError('Category not found', 404));

    res.status(200).json({ success: true, message: 'Category deleted' });
  } catch (err) {
    next(new AppError(err.message || 'Failed to delete category', 500));
  }
};

