const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  role: { type: String, enum: ['user', 'assistant'], required: true },
  content: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
});

const chatSessionSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, unique: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Seller', default: null },
    userRole: {
      type: String,
      enum: ['user', 'seller', 'admin', 'guest'],
      default: 'guest',
    },
    userName: { type: String, default: 'Guest' },
    messages: [messageSchema],
    isActive: { type: Boolean, default: true },
    adminNotes: { type: String, default: '' },
    flagged: { type: Boolean, default: false },
    totalMessages: { type: Number, default: 0 },
    lastActivity: { type: Date, default: Date.now },
    pageContext: { type: String, default: '' }, // Which page user was on
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Auto-update lastActivity and totalMessages
chatSessionSchema.pre('save', function (next) {
  this.lastActivity = new Date();
  this.totalMessages = this.messages.length;
  next();
});

module.exports = mongoose.model('ChatSession', chatSessionSchema);
