const express = require('express');
const router = express.Router();
const asyncHandler = require('express-async-handler');
const adminController = require('../controllers/adminController');
const categoryController = require('../controllers/categoryController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.use(authorize('admin'));

router.get('/dashboard', asyncHandler(adminController.getDashboard));
router.get('/users', asyncHandler(adminController.getUsers));
router.post('/users', asyncHandler(adminController.createUser));
router.put('/users/:id', asyncHandler(adminController.updateUser));
router.delete('/users/:id', asyncHandler(adminController.deleteUser));
router.put('/users/:id/block', asyncHandler(adminController.blockUser));
router.put('/users/:id/unblock', asyncHandler(adminController.unblockUser));
// Backward-compatible seller approval route
router.put('/users/:id/approve-seller', asyncHandler(adminController.approveUserSeller));

// Seller Manage (applications)
router.get('/sellers', asyncHandler(adminController.getSellers));
router.post('/sellers', asyncHandler(adminController.createSeller));
router.get('/sellers/:id', asyncHandler(adminController.getSellerDetails));
router.put('/sellers/:id', asyncHandler(adminController.updateSeller));
router.put('/sellers/:id/approve', asyncHandler(adminController.approveSeller));
router.put('/sellers/:id/reject', asyncHandler(adminController.rejectSeller));
router.delete('/sellers/:id', asyncHandler(adminController.deleteSeller));
router.get('/products', asyncHandler(adminController.getProducts));
router.get('/inventory', asyncHandler(adminController.getInventory));
router.post('/products', asyncHandler(adminController.createProduct));
router.put('/products/:id', asyncHandler(adminController.updateProduct));
router.put('/products/:id/admin', asyncHandler(adminController.updateProductAdmin));
router.put('/products/:id/approve', asyncHandler(adminController.approveProduct));
router.delete('/products/:id', asyncHandler(adminController.deleteProduct));

// Bulk operations
router.post('/products/bulk/price', asyncHandler(adminController.bulkUpdatePriceAdmin));
router.post('/products/bulk/approve', asyncHandler(adminController.bulkApproveProducts));
router.post('/products/bulk/reject', asyncHandler(adminController.bulkRejectProducts));
router.post('/products/bulk-price', asyncHandler(adminController.bulkUpdatePrices));

// Promotion management
router.post('/promotions', asyncHandler(adminController.createPromotion));
router.post('/promotions/deactivate', asyncHandler(adminController.deactivatePromotion));
router.get('/promotions/active', asyncHandler(adminController.getActivePromotions));
router.put('/products/:id/promotion', asyncHandler(adminController.updatePromotion));

// Categories management
router.get('/categories', asyncHandler(categoryController.getCategoriesPublic));
router.post('/categories', asyncHandler(categoryController.createCategory));
router.put('/categories/:id', asyncHandler(categoryController.updateCategory));
router.delete('/categories/:id', asyncHandler(categoryController.deleteCategory));
router.get('/orders', asyncHandler(adminController.getOrders));
router.put('/orders/:id/status', asyncHandler(adminController.updateOrderStatus));
router.get('/returns/report', asyncHandler(adminController.getReturnReports));
router.get('/returns', asyncHandler(adminController.getReturns));
router.post('/returns', asyncHandler(adminController.createReturn));
router.put('/returns/:id', asyncHandler(adminController.updateReturn));
router.delete('/returns/:id', asyncHandler(adminController.deleteReturn));
router.get('/payments/summary', asyncHandler(adminController.getPaymentsSummary));
router.get('/payments', asyncHandler(adminController.getPayments));
router.get('/logs', asyncHandler(adminController.getLogs));

module.exports = router;
