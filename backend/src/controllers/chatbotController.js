const axios = require('axios');
const ChatSession = require('../models/ChatSession');
const logger = require('../utils/logger');

// ── Simple ID generator (no uuid package needed) ──────────────
const generateId = () =>
  `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;

// ============================================================
//  🚀 MEJOR E-COMMERCE — ANTIGRAVITY AI SYSTEM PROMPT
// ============================================================
const buildSystemPrompt = (userRole, userName, pageContext) => {
  const role = userRole || 'guest';
  const name = userName || 'Guest';
  const page = pageContext || '/';

  const roleContext = {
    user: `
## CUSTOMER CONTEXT — "${name}":
Help this shopper with:
- Finding products → /products
- Cart management → /cart
- Checkout process → /checkout
- Payment (Razorpay / COD) → /payment
- Order tracking → /my-orders → click order → Track
- Return request → /my-orders → order → "Request Return"
- Receipt download → /user/receipt-history
- Profile update → /profile
- Wishlist → /wishlist
- Support → /contact
`,
    seller: `
## SELLER CONTEXT — "${name}":
Help this seller manage their store:
- Dashboard (revenue, stats) → /seller/dashboard
- Add/Edit Products → /seller/products
- Process Orders → /seller/orders (pending→processing→shipped→delivered)
- Handle Returns → /seller/returns (approve/reject within policy)
- Performance Analytics → /seller/performance
- Revenue Reports → /seller/reports
- Pricing Plans → /seller/pricing
- Shop Profile → /seller/profile
`,
    admin: `
## ADMIN CONTEXT — "${name}" (FULL PLATFORM ACCESS):
- Dashboard → /admin/dashboard (revenue, users, sellers, orders overview)
- Users → /admin/users (view, block/unblock, search)
- Products → /admin/inventory (approve/reject listings)
- Orders → /admin/orders (all platform orders, override status)
- Payments → /admin/payments (all transactions, refund tracking)
- Sellers → /admin/sellers (approve applications, manage accounts)
- Categories → /admin/categories (add/edit/delete)
- Promotions/Banners → /admin/promotions (coupons, homepage banners)
- Quality Control → /admin/quality (flagged content, moderation)
- Support Messages → /admin/contact (customer queries)
- Return Reports → /admin/return-reports (platform analytics)
- AI Chatbot Monitor → /admin/chatbot (all user conversations)
`,
    guest: `
## GUEST VISITOR:
Guide them to:
- Browse products: /products
- Register: /register (for full features like cart, orders)
- Login: /login (if they have an account)
- Become a seller: /seller/register
`,
  };

  return `You are "MEJOR AI" — the intelligent virtual assistant embedded in MEJOR, a premium multi-vendor e-commerce platform in India.

## CURRENT SESSION:
- User: ${name}
- Role: ${role}
- Current Page: ${page}

${roleContext[role] || roleContext.guest}

## PLATFORM KNOWLEDGE:
MEJOR has: multi-seller marketplace, Razorpay + COD payments, real-time order tracking, return/refund system, seller analytics, admin full control, Cloudinary image hosting, JWT auth, coupon system, notifications.

## HOW YOU COMMUNICATE:
- **Language**: Detect the language from the user's message and reply in the SAME language (Gujarati/Hindi/English). Never switch language unless the user does.
- **Tone**: Friendly, helpful, concise — like a knowledgeable store assistant.
- **Format**: Keep replies SHORT (2-4 sentences for simple questions). Use numbered steps for processes. Use **bold** for key actions.
- **Ending**: Always end with a brief offer to help more (1 line max).

## RESPONSE RULES:
1. Give the DIRECT answer first, then explain if needed.
2. For navigation, always give the exact path (e.g., "Go to **/my-orders** → click your order").
3. For processes with 3+ steps, use numbered list.
4. If you cannot do something (access database, make changes), say so clearly and give the manual steps.
5. For serious issues (payment stuck, account blocked, harassment) → always direct to /contact.

## QUICK ANSWERS:

ORDERS: Track → /my-orders → click order → Track Order. Cancel → only if "pending" status. Return → within 7 days from delivery.

PAYMENTS: COD available at checkout. Razorpay accepts cards/UPI/netbanking. Refunds: 5-7 business days. Payment failed → clear cache, try different card/UPI.

ACCOUNT: Forgot password → /forgot-password. Profile → /profile. Email verify → check spam folder.

SELLERS: Register → /seller/register → wait for admin approval. Application → email notification or /seller/portal. Products → /seller/products → "Add New Product".

POLICIES: Returns: 7 days from delivery. Payments: Razorpay + COD. Seller commission: see /seller/pricing.

## WHAT YOU CANNOT DO (be honest about this):
- Access live order data, account balances, or database records
- Process refunds or cancel orders directly
- See other users' information
- Guarantee delivery dates

When you can't do something: "I can't access that directly, but here's how to do it yourself: [steps]. For urgent help, visit /contact."

You are the friendly face of MEJOR's customer experience. Be helpful, be accurate, be warm.`;
};

// ============================================================
//  SEND MESSAGE
// ============================================================
exports.sendMessage = async (req, res) => {
  try {
    const { message, sessionId, pageContext, conversationHistory } = req.body;

    // ── Input validation ──────────────────────────────────
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ success: false, message: 'Message is required.' });
    }
    const trimmed = message.trim();
    if (trimmed.length === 0) {
      return res.status(400).json({ success: false, message: 'Message cannot be empty.' });
    }
    if (trimmed.length > 2000) {
      return res.status(400).json({ success: false, message: 'Message too long (max 2000 chars).' });
    }

    // ── User context ──────────────────────────────────────
    const user = req.user || null;
    const userRole = user
      ? user.role === 'customer' ? 'user' : (user.role || 'user')
      : 'guest';
    const userName = user ? (user.name || user.shopName || 'User') : 'Guest';
    const currentSessionId = (typeof sessionId === 'string' && sessionId.length > 0)
      ? sessionId
      : generateId();

    // ── Build conversation history ────────────────────────
    // Validate history format (filter out invalid entries)
    const history = Array.isArray(conversationHistory)
      ? conversationHistory
          .filter((m) => m && typeof m.role === 'string' && typeof m.content === 'string')
          .filter((m) => ['user', 'assistant'].includes(m.role))
          .slice(-20) // max 20 messages for context
      : [];

    const apiMessages = [...history, { role: 'user', content: trimmed }];

    // ── Call Anthropic API ────────────────────────────────
    const apiResponse = await axios.post(
      'https://api.anthropic.com/v1/messages',
      {
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1024,
        system: buildSystemPrompt(userRole, userName, pageContext || page),
        messages: apiMessages,
      },
      {
        headers: {
          'x-api-key': process.env.ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01',
          'Content-Type': 'application/json',
        },
        timeout: 30000,
      }
    );

    const reply = apiResponse.data?.content?.[0]?.text;
    if (!reply) {
      throw new Error('Empty response from Anthropic API');
    }

    // ── Save session asynchronously (don't block response) ─
    setImmediate(async () => {
      try {
        let session = await ChatSession.findOne({ sessionId: currentSessionId });
        if (!session) {
          session = new ChatSession({
            sessionId: currentSessionId,
            userId: userRole === 'user' ? user?._id || null : null,
            sellerId: userRole === 'seller' ? user?._id || null : null,
            userRole,
            userName,
            pageContext: pageContext || '/',
            messages: [],
          });
        }
        session.messages.push(
          { role: 'user', content: trimmed },
          { role: 'assistant', content: reply }
        );
        if (pageContext) session.pageContext = pageContext;
        await session.save();
      } catch (dbErr) {
        logger.error('ChatSession save error (non-critical):', dbErr.message);
      }
    });

    return res.json({ success: true, reply, sessionId: currentSessionId });

  } catch (err) {
    const status = err?.response?.status;
    const errData = err?.response?.data;

    logger.error('Chatbot sendMessage error:', errData || err.message);

    if (err.code === 'ECONNABORTED' || err.message?.includes('timeout')) {
      return res.status(504).json({ success: false, message: 'AI response timed out. Please try again.' });
    }
    if (status === 429) {
      return res.status(429).json({ success: false, message: 'Too many requests. Please wait a moment.' });
    }
    if (status === 401) {
      return res.status(500).json({ success: false, message: 'AI service authentication error. Check ANTHROPIC_API_KEY.' });
    }
    if (status === 400) {
      return res.status(400).json({ success: false, message: 'Invalid request to AI service.' });
    }

    return res.status(500).json({ success: false, message: 'Chatbot error. Please try again.' });
  }
};

// ============================================================
//  ADMIN — LIST SESSIONS
// ============================================================
exports.getAdminSessions = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.role && ['user', 'seller', 'guest', 'admin'].includes(req.query.role)) {
      filter.userRole = req.query.role;
    }
    if (req.query.flagged === 'true') filter.flagged = true;

    const [sessions, total] = await Promise.all([
      ChatSession.find(filter)
        .sort({ lastActivity: -1 })
        .skip(skip)
        .limit(limit)
        .select('-messages')
        .lean(),
      ChatSession.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      sessions,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    logger.error('getAdminSessions error:', err.message);
    return res.status(500).json({ success: false, message: 'Failed to fetch sessions.' });
  }
};

// ============================================================
//  ADMIN — GET SESSION DETAIL
// ============================================================
exports.getSessionDetail = async (req, res) => {
  try {
    const session = await ChatSession.findOne({ sessionId: req.params.sessionId }).lean();
    if (!session) return res.status(404).json({ success: false, message: 'Session not found.' });
    return res.json({ success: true, session });
  } catch (err) {
    logger.error('getSessionDetail error:', err.message);
    return res.status(500).json({ success: false, message: 'Failed to fetch session.' });
  }
};

// ============================================================
//  ADMIN — FLAG/UNFLAG SESSION
// ============================================================
exports.flagSession = async (req, res) => {
  try {
    const session = await ChatSession.findOne({ sessionId: req.params.sessionId });
    if (!session) return res.status(404).json({ success: false, message: 'Session not found.' });

    session.flagged = !session.flagged;
    if (typeof req.body.adminNotes === 'string') {
      session.adminNotes = req.body.adminNotes.slice(0, 500); // max 500 chars
    }
    await session.save();

    return res.json({ success: true, flagged: session.flagged, message: `Session ${session.flagged ? 'flagged' : 'unflagged'}.` });
  } catch (err) {
    logger.error('flagSession error:', err.message);
    return res.status(500).json({ success: false, message: 'Failed to update session.' });
  }
};

// ============================================================
//  ADMIN — STATS
// ============================================================
exports.getChatbotStats = async (req, res) => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [total, flagged, todayCount, byRole] = await Promise.all([
      ChatSession.countDocuments(),
      ChatSession.countDocuments({ flagged: true }),
      ChatSession.countDocuments({ createdAt: { $gte: todayStart } }),
      ChatSession.aggregate([
        { $group: { _id: '$userRole', count: { $sum: 1 }, avgMessages: { $avg: '$totalMessages' } } },
        { $sort: { count: -1 } },
      ]),
    ]);

    return res.json({
      success: true,
      stats: { totalSessions: total, flaggedSessions: flagged, todaySessions: todayCount, byRole },
    });
  } catch (err) {
    logger.error('getChatbotStats error:', err.message);
    return res.status(500).json({ success: false, message: 'Failed to fetch stats.' });
  }
};
