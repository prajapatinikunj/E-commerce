const express = require('express');
const router = express.Router();
const asyncHandler = require('express-async-handler');
const sellerController = require('../controllers/sellerController');
const { protect, authorize, sellerApproved } = require('../middleware/auth');
const { uploadMultiple, uploadSellerDocs } = require('../middleware/upload');

router.use(protect);
router.use(authorize('seller'));

// Seller onboarding (works even before approval)
router.get('/application', asyncHandler(sellerController.getApplication));
router.post('/application/step1', asyncHandler(sellerController.saveStep1));
router.post('/application/step2', uploadSellerDocs, asyncHandler(sellerController.submitStep2));

// Approved sellers only
router.use(sellerApproved);

router.get('/dashboard', asyncHandler(sellerController.getDashboard));
router.get('/profile', asyncHandler(sellerController.getSellerProfile));
router.put('/profile', asyncHandler(sellerController.updateSellerProfile));
router.get('/products', asyncHandler(sellerController.getSellerProducts));
router.post('/products', uploadMultiple, asyncHandler(sellerController.addProduct));
router.put('/products/:id', uploadMultiple, asyncHandler(sellerController.updateProduct));
router.delete('/products/:id', asyncHandler(sellerController.deleteProduct));
router.get('/orders', asyncHandler(sellerController.getSellerOrders));
router.get('/pricing', asyncHandler(sellerController.getSellerPricing));
router.put('/orders/:id/status', asyncHandler(sellerController.updateOrderStatus));

// Bulk operations
router.post('/products/bulk/price', asyncHandler(sellerController.bulkUpdatePrice));
router.post('/products/bulk/stock', asyncHandler(sellerController.bulkUpdateStock));
router.post('/products/bulk/delete', asyncHandler(sellerController.bulkDeleteProducts));

// Return management
router.get('/returns', asyncHandler(sellerController.getSellerReturns));
router.put('/returns/:id/accept', asyncHandler(sellerController.acceptReturn));
router.put('/returns/:id/reject', asyncHandler(sellerController.rejectReturn));

module.exports = router;
