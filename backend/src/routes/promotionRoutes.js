const express = require('express');
const router = express.Router();
const asyncHandler = require('express-async-handler');
const adminController = require('../controllers/adminController');

// Public: user panel promoted ads
router.get('/active', asyncHandler(adminController.getActivePromotions));

module.exports = router;

