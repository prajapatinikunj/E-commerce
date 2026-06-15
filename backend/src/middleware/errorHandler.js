const logger = require('../utils/logger');

const sendErrorDev = (err, res) => {
  logger.error('DEV ERROR:', {
    message: err.message,
    statusCode: err.statusCode || 500,
    stack: err.stack,
  });
  
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message,
    stack: err.stack,
    error: err,
  });
};

const sendErrorProd = (err, res) => {
  if (err.isOperational) {
    logger.warn('OPERATIONAL ERROR:', {
      message: err.message,
      statusCode: err.statusCode || 500,
    });
    res.status(err.statusCode || 500).json({
      success: false,
      message: err.message,
    });
  } else {
    logger.error('UNOPERATIONAL ERROR:', {
      message: err.message,
      stack: err.stack,
      error: err,
    });
    res.status(500).json({
      success: false,
      message: 'Something went wrong!',
    });
  }
};

class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

const handleDuplicateFieldsDB = (err) => {
  const field = Object.keys(err.keyPattern || {})[0] || 'field';

  if (field === 'email') {
    return new AppError('Email already registered', 400);
  }

  return new AppError(`Duplicate value for ${field}`, 400);
};

const normalizeError = (err) => {
  if (!err) return err;

  // Preserve instance identity for AppError
  if (err instanceof AppError) return err;

  // Mongoose / Mongo common cases
  if (err.name === 'CastError') return new AppError('Invalid ID', 400);
  if (err?.code === 11000) return handleDuplicateFieldsDB(err);
  if (err.name === 'ValidationError') return new AppError(err.message, 400);
  if (err.name === 'JsonWebTokenError') return new AppError('Invalid token', 401);
  if (err.name === 'TokenExpiredError') return new AppError('Token expired', 401);

  return err;
};

const globalErrorHandler = (err, req, res, next) => {
  const normalized = normalizeError(err) || err;
  normalized.statusCode = normalized.statusCode || 500;

  if (process.env.NODE_ENV === 'development') return sendErrorDev(normalized, res);
  return sendErrorProd(normalized, res);
};

module.exports = { globalErrorHandler, AppError };
