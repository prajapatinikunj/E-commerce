const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Seller = require('../models/Seller');
const logger = require('../utils/logger');

const normalizeRole = (role) => (role === 'customer' ? 'user' : role);

exports.protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization?.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies?.accessToken) {
    token = req.cookies.accessToken;
  }
  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized. Please login.' });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    const kind = decoded.kind === 'seller' ? 'seller' : 'user';
    const account =
      kind === 'seller' ? await Seller.findById(decoded.id) : await User.findById(decoded.id);

    if (!account) {
      return res.status(401).json({ success: false, message: 'Account no longer exists.' });
    }
    if (account.isBlocked) {
      return res.status(403).json({ success: false, message: 'Your account has been blocked.' });
    }
    account.role = normalizeRole(account.role);
    req.user = account;
    req.authKind = kind;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token expired. Please login again.' });
    }
    logger.error('Auth middleware error:', err);
    return res.status(401).json({ success: false, message: 'Not authorized.' });
  }
};

exports.authorize = (...roles) => {
  return (req, res, next) => {
    const role = normalizeRole(req.user.role);
    if (!roles.includes(role)) {
      return res.status(403).json({
        success: false,
        message: `Role '${role}' is not authorized to access this route.`,
      });
    }
    next();
  };
};

exports.sellerApproved = (req, res, next) => {
  if (req.user.role === 'seller' && !req.user.isApprovedSeller) {
    return res.status(403).json({
      success: false,
      message: 'Your account is not approved by admin yet.',
    });
  }
  next();
};
