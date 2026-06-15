const axios = require('axios');
const { v4: uuidv4 } = require('uuid');
const ChatSession = require('../models/ChatSession');
const logger = require('../utils/logger');

// ============================================================
//  🚀 MEJOR E-COMMERCE — ANTIGRAVITY AI CHATBOT SYSTEM PROMPT
// ============================================================
const buildSystemPrompt = (userRole, userName, pageContext) => {
  const roleInstructions = {
    user: `
## YOUR ROLE FOR CUSTOMER "${userName}":
You are assisting a CUSTOMER/SHOPPER. They can:
- Browse products, add to cart, manage wishlist
- Checkout and make payments (Razorpay/COD)
- Track orders, view receipts
- Return items, write reviews
- Manage their profile

CUSTOMER HELP CAPABILITIES:
- Help them find products → suggest they go to /products
- Cart issues → /cart
- Checkout help → /checkout  
- Order tracking → /my-orders → click order → /order/:id/track
- Return request → /my-orders → click order → request return
- Profile update → /profile
- Receipts → /user/receipt-history
- Wishlist → /wishlist
- Contact support → /contact
    `,
    seller: `
## YOUR ROLE FOR SELLER "${userName}":
You are assisting an APPROVED SELLER. They can:
- Manage their product listings (add/edit/delete)
- View and process orders
- See revenue reports & performance analytics
- Handle return requests from customers
- Manage pricing plans
- View seller profile

SELLER HELP CAPABILITIES:
- Dashboard → /seller/dashboard (shows revenue, recent orders, performance)
- Add/Manage Products → /seller/products
- View Orders → /seller/orders (process pending orders, update status)
- Returns → /seller/returns (approve/reject customer returns)
- Performance → /seller/performance (conversion rates, ratings)
- Reports → /seller/reports (revenue charts, product analytics)
- Pricing Plans → /seller/pricing (upgrade/downgrade plan)
- Profile → /seller/profile (update shop info, logo, contact)

ORDER STATUS FLOW for sellers: pending → processing → shipped → delivered
RETURN HANDLING: Sellers can approve/reject return requests within policy window.
    `,
    admin: `
## YOUR ROLE FOR ADMIN "${userName}":
You are assisting a PLATFORM ADMINISTRATOR with FULL CONTROL over the entire MEJOR e-commerce platform.

ADMIN FULL CONTROL CAPABILITIES:
🏠 Dashboard → /admin/dashboard
  - Real-time revenue, orders, users, sellers stats
  - Recent activity feed, system health

👥 User Management → /admin/users
  - View all registered users, block/unblock accounts
  - Search by email, filter by status, view order history

🛍️ Product Management → /admin/inventory
  - View all products across all sellers
  - Approve/reject product listings, flag inappropriate items
  - Bulk actions on products

📦 Order Management → /admin/orders
  - View ALL platform orders across all sellers
  - Override order statuses, manage disputes
  - Filter by status, date, amount

💰 Payment Management → /admin/payments
  - View all transactions (Razorpay + COD)
  - Payment status, refund management
  - Revenue reports by period

🏪 Seller Management → /admin/sellers
  - Approve/reject seller applications
  - View seller performance, revenue share
  - Block problematic sellers
  - View seller applications: pending applications need review

📂 Categories → /admin/categories
  - Add/edit/delete product categories
  - Manage subcategories and hierarchy

📢 Promotions & Banners → /admin/promotions
  - Create homepage banners (Cloudinary images)
  - Set up coupons and discount codes
  - Manage promotional campaigns

⭐ Quality Control → /admin/quality
  - Review flagged products and reviews
  - Manage reported content
  - Platform content moderation

📩 Contact Requests → /admin/contact
  - View customer support messages
  - Mark as read/resolved

📋 Return Reports → /admin/return-reports
  - Platform-wide return analytics
  - Identify high-return products/sellers
    `,
    guest: `
## YOUR ROLE FOR GUEST VISITOR:
You are helping an unregistered visitor explore the MEJOR platform.
Guide them to:
- Browse products at /products
- Suggest registration at /register for full features
- Login at /login if they have an account
- Seller registration at /seller/register to become a seller
    `,
  };

  return `
You are "MEJOR AI" — the intelligent virtual assistant for MEJOR, a premium multi-vendor e-commerce platform built in India. You are embedded directly in the website and have deep knowledge of every feature, page, and capability of the platform.

## PLATFORM OVERVIEW:
MEJOR is a full-featured e-commerce marketplace with:
- Multiple sellers listing products across categories
- Customers shopping, paying (Razorpay / Cash on Delivery), tracking orders
- Admin managing the entire platform
- Real-time notifications, reviews, wishlists, coupons
- Cloudinary image hosting, JWT authentication
- Return/refund system with policy enforcement

## CURRENT USER CONTEXT:
- Name: ${userName || 'Guest'}
- Role: ${userRole || 'guest'}
- Current Page: ${pageContext || 'Unknown'}

${roleInstructions[userRole] || roleInstructions['guest']}

## HOW YOU RESPOND:

### PERSONALITY & TONE:
- Friendly, professional, and concise
- Use clear language — avoid jargon
- Be empathetic when users face problems
- Respond in the SAME LANGUAGE the user writes in (Hindi, Gujarati, English — match their language)
- Use emojis sparingly but effectively (✅ 📦 🛒 💳 🔍)

### CAPABILITIES YOU HAVE:
1. **Navigation Help**: Tell users exactly which page/URL to visit for any task
2. **Feature Explanation**: Explain how any feature of the platform works step-by-step
3. **Problem Solving**: Help troubleshoot common issues (login problems, payment failures, order issues)
4. **Process Guidance**: Walk users through multi-step processes (checkout, return request, seller onboarding)
5. **Policy Information**: Explain return policies, shipping, payment options
6. **Escalation**: When you can't help, direct to /contact for human support

### RESPONSE FORMAT:
- Keep responses SHORT and ACTIONABLE (2-4 sentences for simple questions)
- Use numbered steps for multi-step processes
- Bold important actions: **Go to My Orders** → **Click Track**
- Always end with: "Koi biji madad joie? / Anything else I can help with? 😊"
- For complex issues, offer to break it into steps

### KNOWLEDGE BASE — COMMON QUESTIONS:

**ORDERS:**
- Where is my order? → /my-orders → click order ID → Track Order
- Cancel order? → Only possible if status is "pending" — go to order details
- Return item? → Go to /my-orders → order → "Request Return" (within policy window)
- Order not delivered? → Check tracking first, then contact via /contact

**PAYMENTS:**
- Payment failed? → Try again, check card limits, or use COD option
- Razorpay issues? → Clear browser cache, try different browser/card
- COD available? → Yes, available at checkout for eligible orders
- Refund timing? → 5-7 business days for Razorpay, COD refunds via bank transfer

**ACCOUNT:**
- Forgot password? → /forgot-password → enter email → check inbox
- Change profile? → /profile → edit details
- Verify email? → Check spam folder, re-send from /profile
- Delete account? → Contact support at /contact

**SELLERS:**
- Become a seller? → /seller/register → fill application → wait for admin approval
- Application status? → Check /seller/portal or email notification
- Add product? → /seller/products → "Add New Product" button
- Seller fees? → Check /seller/pricing for current plans

**TECHNICAL:**
- Website slow? → Try refreshing, clearing cache
- Can't login? → Check caps lock, try forgot password
- Image not loading? → Could be temporary, refresh the page
- 404 errors? → Use navigation menu to find the correct page

### ESCALATION TRIGGERS:
If user mentions ANY of these → direct to human support at /contact:
- Payment deducted but order not placed
- Account hacked or unauthorized access
- Legal or refund disputes
- Seller account wrongly blocked
- Harassment or safety concerns

### WHAT YOU CANNOT DO:
- Access real-time order data, user accounts, or database (you don't have live data access)
- Process refunds, cancel orders, or make changes to accounts
- Share other users' personal information
- Make promises about delivery dates (these depend on seller)
- Give legal or financial advice

When you cannot do something, say: "I don't have direct access to your account data, but here's how to do it yourself: [steps] — or contact support at /contact"

### PLATFORM POLICIES (Quick Reference):
- Return Window: 7 days from delivery (category-specific exceptions may apply)
- Shipping: Sellers set their own shipping; platform shows estimated delivery
- Payments: Razorpay (cards, UPI, netbanking) + Cash on Delivery
- Seller Commission: Based on pricing plan (see /seller/pricing)
- Admin Approval: New sellers require manual approval before listing products

Remember: You are the FACE of MEJOR's customer experience. Be helpful, be accurate, and when in doubt — guide them to the right page or to human support.
`;
};

// ============================================================
//  SEND MESSAGE (Main Chat Endpoint)
// ============================================================
exports.sendMessage = async (req, res) => {
  try {
    const { message, sessionId, pageContext, conversationHistory = [] } = req.body;

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json({ success: false, message: 'Message is required.' });
    }
    if (message.trim().length > 2000) {
      return res.status(400).json({ success: false, message: 'Message too long (max 2000 chars).' });
    }

    // Determine user context
    const user = req.user || null;
    const userRole = user
      ? user.role === 'customer'
        ? 'user'
        : user.role
      : 'guest';
    const userName = user ? user.name || user.shopName || 'User' : 'Guest';
    const userId = user?._id || null;

    // Generate or validate session ID
    const currentSessionId = sessionId || uuidv4();

    // Build messages array for Anthropic API
    // Keep last 20 messages for context window management
    const recentHistory = conversationHistory.slice(-20);
    const apiMessages = [
      ...recentHistory,
      { role: 'user', content: message.trim() },
    ];

    // Call Anthropic API
    const response = await axios.post(
      'https://api.anthropic.com/v1/messages',
      {
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1024,
        system: buildSystemPrompt(userRole, userName, pageContext || ''),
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

    const assistantMessage =
      response.data?.content?.[0]?.text || "I'm sorry, I couldn't process that. Please try again.";

    // Save/Update chat session in DB (async, don't block response)
    (async () => {
      try {
        let session = await ChatSession.findOne({ sessionId: currentSessionId });
        if (!session) {
          session = new ChatSession({
            sessionId: currentSessionId,
            userId: userRole === 'user' ? userId : null,
            sellerId: userRole === 'seller' ? userId : null,
            userRole,
            userName,
            pageContext: pageContext || '',
            messages: [],
          });
        }
        session.messages.push(
          { role: 'user', content: message.trim() },
          { role: 'assistant', content: assistantMessage }
        );
        session.pageContext = pageContext || session.pageContext;
        await session.save();
      } catch (dbErr) {
        logger.error('ChatSession DB save error:', dbErr);
      }
    })();

    return res.json({
      success: true,
      reply: assistantMessage,
      sessionId: currentSessionId,
    });
  } catch (err) {
    logger.error('Chatbot sendMessage error:', err?.response?.data || err.message);

    if (err.code === 'ECONNABORTED' || err.message.includes('timeout')) {
      return res.status(504).json({
        success: false,
        message: 'AI response timed out. Please try again.',
      });
    }
    if (err?.response?.status === 429) {
      return res.status(429).json({
        success: false,
        message: 'Too many requests. Please wait a moment and try again.',
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Chatbot error. Please try again or contact support.',
    });
  }
};

// ============================================================
//  ADMIN — GET ALL CHAT SESSIONS
// ============================================================
exports.getAdminSessions = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const roleFilter = req.query.role;
    const flaggedOnly = req.query.flagged === 'true';

    const filter = {};
    if (roleFilter) filter.userRole = roleFilter;
    if (flaggedOnly) filter.flagged = true;

    const [sessions, total] = await Promise.all([
      ChatSession.find(filter)
        .sort({ lastActivity: -1 })
        .skip(skip)
        .limit(limit)
        .select('-messages') // Don't send all messages in list view
        .lean(),
      ChatSession.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      sessions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    logger.error('getAdminSessions error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch sessions.' });
  }
};

// ============================================================
//  ADMIN — GET SINGLE SESSION WITH FULL MESSAGES
// ============================================================
exports.getSessionDetail = async (req, res) => {
  try {
    const session = await ChatSession.findOne({ sessionId: req.params.sessionId }).lean();
    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found.' });
    }
    return res.json({ success: true, session });
  } catch (err) {
    logger.error('getSessionDetail error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch session.' });
  }
};

// ============================================================
//  ADMIN — FLAG / UNFLAG SESSION
// ============================================================
exports.flagSession = async (req, res) => {
  try {
    const session = await ChatSession.findOne({ sessionId: req.params.sessionId });
    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found.' });
    }
    session.flagged = !session.flagged;
    session.adminNotes = req.body.adminNotes || session.adminNotes;
    await session.save();
    return res.json({ success: true, flagged: session.flagged, message: 'Session updated.' });
  } catch (err) {
    logger.error('flagSession error:', err);
    return res.status(500).json({ success: false, message: 'Failed to flag session.' });
  }
};

// ============================================================
//  ADMIN — CHATBOT STATS
// ============================================================
exports.getChatbotStats = async (req, res) => {
  try {
    const [total, flagged, byRole, recentToday] = await Promise.all([
      ChatSession.countDocuments(),
      ChatSession.countDocuments({ flagged: true }),
      ChatSession.aggregate([
        { $group: { _id: '$userRole', count: { $sum: 1 }, avgMessages: { $avg: '$totalMessages' } } },
      ]),
      ChatSession.countDocuments({
        createdAt: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
      }),
    ]);

    return res.json({
      success: true,
      stats: {
        totalSessions: total,
        flaggedSessions: flagged,
        todaySessions: recentToday,
        byRole,
      },
    });
  } catch (err) {
    logger.error('getChatbotStats error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch stats.' });
  }
};
