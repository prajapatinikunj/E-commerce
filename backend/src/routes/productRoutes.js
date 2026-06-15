const express = require('express');
const router = express.Router();
const asyncHandler = require('express-async-handler');
const productController = require('../controllers/productController');

router.get('/', asyncHandler(productController.getAllProducts));
router.get('/search', asyncHandler(productController.searchProducts));
router.get('/trending', asyncHandler(productController.getTrendingProducts));
router.get('/deals', asyncHandler(productController.getDealProducts));
router.get('/promoted', asyncHandler(productController.getPromotedProducts));
router.get('/home-promotions', asyncHandler(productController.getHomePromotions));
router.get('/category/:category', asyncHandler(productController.getByCategory));
router.get('/:id', asyncHandler(productController.getProduct));

module.exports = router;
