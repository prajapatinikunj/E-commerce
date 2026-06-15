const express = require('express');
const router = express.Router();
const asyncHandler = require('express-async-handler');
const contactController = require('../controllers/contactController');
const { protect, authorize } = require('../middleware/auth');

// Public: customer submits contact message
router.post('/', asyncHandler(contactController.createContact));

// Admin: view all contact messages
router.get('/', protect, authorize('admin'), asyncHandler(contactController.getContacts));

module.exports = router;

