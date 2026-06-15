const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const {
  sendMessage,
  getAdminSessions,
  getSessionDetail,
  flagSession,
  getChatbotStats,
} = require('../controllers/chatbotController');
const { protect, authorize } = require('../middleware/auth');

// ─── Soft Auth Middleware ──────────────────────────────────────
// Attaches req.user if a valid token is present.
// Does NOT block the request if no token — allows guest access.
const softAuth = async (req, res, next) => {
  try {
    let token = null;

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.cookies && req.cookies.accessToken) {
      token = req.cookies.accessToken;
    }

    if (!token) return next(); // Guest — no token

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    } catch {
      return next(); // Invalid/expired token — treat as guest
    }

    const kind = decoded.kind === 'seller' ? 'seller' : 'user';
    const Model = kind === 'seller'
      ? require('../models/Seller')
      : require('../models/User');

    const account = await Model.findById(decoded.id).lean();
    if (account && !account.isBlocked) {
      req.user = account;
      req.authKind = kind;
    }
    // If account not found or blocked, still continue as guest
  } catch (err) {
    // Never block on soft-auth errors
  }
  return next();
};

// ─── Public Chat Route (guest + authenticated users) ──────────
router.post('/message', softAuth, sendMessage);

// ─── Admin-only Monitoring Routes ─────────────────────────────
router.get('/admin/sessions', protect, authorize('admin'), getAdminSessions);
router.get('/admin/sessions/:sessionId', protect, authorize('admin'), getSessionDetail);
router.patch('/admin/sessions/:sessionId/flag', protect, authorize('admin'), flagSession);
router.get('/admin/stats', protect, authorize('admin'), getChatbotStats);

module.exports = router;
