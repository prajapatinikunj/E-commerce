const express = require('express');
const router = express.Router();
const {
  sendMessage,
  getAdminSessions,
  getSessionDetail,
  flagSession,
  getChatbotStats,
} = require('../controllers/chatbotController');
const { protect, authorize } = require('../middleware/auth');

// ─── Public / Authenticated Chat ───────────────────────────────
// Works for guests (no auth), logged-in users, sellers, and admins
// protect middleware is optional here — we handle null user inside controller
router.post(
  '/message',
  (req, res, next) => {
    // Soft-auth: attach user if token present, but don't block guests
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer') ? authHeader.split(' ')[1] : req.cookies?.accessToken;
    if (!token) return next(); // Guest — skip auth
    // Try to verify token; if fails, continue as guest
    try {
      const jwt = require('jsonwebtoken');
      const User = require('../models/User');
      const Seller = require('../models/Seller');
      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      const Model = decoded.kind === 'seller' ? Seller : User;
      Model.findById(decoded.id)
        .then((account) => {
          if (account && !account.isBlocked) req.user = account;
          next();
        })
        .catch(() => next());
    } catch {
      next(); // Token invalid — continue as guest
    }
  },
  sendMessage
);

// ─── Admin-only Chat Management ────────────────────────────────
router.use(protect, authorize('admin'));

router.get('/admin/sessions', getAdminSessions);
router.get('/admin/sessions/:sessionId', getSessionDetail);
router.patch('/admin/sessions/:sessionId/flag', flagSession);
router.get('/admin/stats', getChatbotStats);

module.exports = router;
