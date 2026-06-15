# 🤖 MEJOR AI Chatbot — Complete Integration Guide

## Files Created (Copy these to your project):

```
chatbot_files/
├── backend/
│   └── src/
│       ├── models/ChatSession.js          → Copy to: backend/src/models/
│       ├── controllers/chatbotController.js → Copy to: backend/src/controllers/
│       └── routes/chatbotRoutes.js        → Copy to: backend/src/routes/
└── frontend/
    └── src/
        ├── components/AIChatbot.jsx        → Copy to: frontend/src/components/
        └── pages/admin/AdminChatbotSessions.jsx → Copy to: frontend/src/pages/admin/
```

---

## STEP 1 — Add API Key to Backend `.env`

Open: `backend/.env` and add:
```env
ANTHROPIC_API_KEY=sk-ant-your-key-here
```

Get your API key from: https://console.anthropic.com/

---

## STEP 2 — Install `uuid` package in Backend

```bash
cd backend
npm install uuid
```

---

## STEP 3 — Register Chatbot Route in `backend/src/app.js`

Add these 2 lines to your `app.js`:

```js
// At the top with other requires:
const chatbotRoutes = require('./routes/chatbotRoutes');

// With the other app.use() routes (BEFORE the static frontend serving):
app.use('/api/chatbot', chatbotRoutes);
```

Your app.js routes section should look like:
```js
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
// ... (all your existing routes)
app.use('/api/chatbot', chatbotRoutes);   // ← ADD THIS

app.use(express.static(path.join(__dirname, '../../frontend/dist'))); // keep this last
```

---

## STEP 4 — Add Chatbot to Frontend `MainLayout.jsx`

Open: `frontend/src/layouts/MainLayout.jsx`

Add import at the top:
```jsx
import AIChatbot from '../components/AIChatbot';
```

Add `<AIChatbot />` just before the closing tag of your layout:
```jsx
export default function MainLayout() {
  return (
    <>
      <Navbar />
      <Outlet />
      <Footer />
      <AIChatbot />   {/* ← ADD THIS */}
    </>
  );
}
```

---

## STEP 5 — Add SellerLayout Support (Optional)

Open: `frontend/src/layouts/SellerLayout.jsx`

```jsx
import AIChatbot from '../components/AIChatbot';

// Inside the layout JSX:
<AIChatbot />
```

---

## STEP 6 — Add Admin Chatbot Monitor Page

Open: `frontend/src/App.jsx`

Add import:
```jsx
const AdminChatbotSessions = lazy(() => import('./pages/admin/AdminChatbotSessions'));
```

Add route inside the Admin routes section:
```jsx
<Route path="/admin/chatbot" element={<AdminChatbotSessions />} />
```

---

## STEP 7 — Add to Admin Sidebar Navigation

In your `AdminLayout.jsx`, add this nav link:
```jsx
<NavLink to="/admin/chatbot">
  🤖 AI Chatbot
</NavLink>
```

---

## STEP 8 — Add to Admin Routes File (Backend)

The admin chatbot APIs are already protected in `chatbotRoutes.js`.
No additional changes needed in `adminRoutes.js`.

---

## ✅ What the Chatbot Can Do:

### For CUSTOMERS (User Role):
- Answer questions about orders, returns, payments
- Guide them through checkout process
- Explain return/refund policy
- Navigate to any page with direct links
- Help with account issues

### For SELLERS:
- Explain seller dashboard features
- Help add/manage products
- Guide through order processing
- Explain performance metrics
- Assist with return handling

### For ADMIN:
- Full platform feature explanations
- Guide through all admin panels
- Explain how to approve sellers, manage users, etc.
- Platform policy explanations

### For GUESTS:
- Welcome message + guide to register
- Basic product/shopping questions
- Direct to seller registration

---

## 🔒 Security Features:
- Soft authentication (guests can chat without login)
- All admin monitoring APIs require admin auth
- Message length limits (2000 chars max)
- Rate limiting inherited from your existing setup
- No real user data is shared with AI (context only)

---

## 📊 Admin Monitoring (at /admin/chatbot):
- See ALL chat sessions from users/sellers/guests
- Full conversation history per session
- Filter by role (user/seller/guest)
- Flag suspicious conversations
- Add admin notes to sessions
- View stats: total sessions, today's count, by role

---

## 🚀 Website Improvement Suggestions:

### High Priority:
1. **Add Search Bar** to Navbar with autocomplete for products
2. **Wishlist to Cart** — Quick "Add All to Cart" button on wishlist page
3. **Order Notifications** — Real-time status push notifications
4. **Product Reviews** — Add photo upload capability to reviews

### Medium Priority:
5. **Recently Viewed Products** — Show on homepage/product pages
6. **Seller Response Time** — Display avg response time on seller profile
7. **Price History Chart** — Show product price trend graph on ProductDetail
8. **Coupon at Cart Level** — Apply coupon directly in cart (currently only at checkout)

### UX Improvements:
9. **Loading Skeletons** — Already have SkeletonCard, use more consistently
10. **Dark Mode** — Toggle in navbar for better night shopping UX
11. **Mobile Bottom Navigation** — Sticky tab bar for mobile (Home, Search, Cart, Orders, Profile)
12. **Live Chat Escalation** — Let chatbot sessions connect to real admin via WebSocket

### SEO / Performance:
13. **Meta Tags** — Add product-specific meta titles/descriptions
14. **Sitemap.xml** — Auto-generated for products/categories
15. **Image Lazy Loading** — Ensure all product images use loading="lazy"

---

## ❓ FAQ:

**Q: Chatbot bahej vat kre che, API key kaiya nakhvu?**
A: `backend/.env` ma `ANTHROPIC_API_KEY=sk-ant-...` nakhvo.

**Q: Error: Cannot POST /api/chatbot/message?**
A: app.js ma `app.use('/api/chatbot', chatbotRoutes)` add karyu ke nahi check karo.

**Q: Chatbot visible nathi?**
A: `MainLayout.jsx` ma `<AIChatbot />` add karyo ke nahi check karo.

**Q: Admin chatbot monitor page nathi dextuj?**
A: App.jsx ma route add karo aur AdminLayout sidebar ma link add karo.
