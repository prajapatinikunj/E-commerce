const express = require('express');
const router = express.Router();
const asyncHandler = require('express-async-handler');
const bannerController = require('../controllers/bannerController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/', asyncHandler(bannerController.getAllBanners));
router.post('/', protect, authorizeRoles('admin'), asyncHandler(bannerController.createBanner));
router.put('/:id', protect, authorizeRoles('admin'), asyncHandler(bannerController.updateBanner));
router.delete('/:id', protect, authorizeRoles('admin'), asyncHandler(bannerController.deleteBanner));

module.exports = router;

