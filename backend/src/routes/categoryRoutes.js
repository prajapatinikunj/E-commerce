const express = require('express');
const router = express.Router();
const asyncHandler = require('express-async-handler');
const categoryController = require('../controllers/categoryController');

// Public: used by user panel category dropdowns
router.get('/categories', asyncHandler(categoryController.getCategoriesPublic));
// Backward-compatible path if mounted as /api/categories
router.get('/', asyncHandler(categoryController.getCategoriesPublic));

module.exports = router;

