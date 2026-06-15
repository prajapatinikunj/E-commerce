const express = require('express');
const router = express.Router();
const asyncHandler = require('express-async-handler');
const userController = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const { uploadSingle } = require('../middleware/upload');

router.get('/profile', protect, asyncHandler(userController.getProfile));
router.put('/profile', protect, uploadSingle, asyncHandler(userController.updateProfile));
router.put('/update-profile', protect, uploadSingle, asyncHandler(userController.updateProfile));
router.put('/change-password', protect, asyncHandler(userController.changePassword));

module.exports = router;
