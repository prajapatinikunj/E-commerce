const mongoose = require('mongoose');
const logger = require('../utils/logger');

const connectDB = async () => {
  try {
    const uri =
      process.env.MONGODB_URI ||
      process.env.MONGO_URI ||
      (process.env.NODE_ENV === 'development' ? 'mongodb://localhost:27017/ecom' : null);
    if (!uri) {
      throw new Error('MONGODB_URI (or MONGO_URI) is required');
    }
    const conn = await mongoose.connect(uri, {
      dbName: process.env.MONGO_DB_NAME || undefined,
    });
    logger.info(`MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    logger.error(`MongoDB Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
