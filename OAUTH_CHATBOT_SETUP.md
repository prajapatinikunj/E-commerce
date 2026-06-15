# 🔐 Google + Facebook OAuth & 🤖 Chatbot Fix — Complete Setup Guide

---

## 📦 Files ne COPY karo (Project ma nakhvo):

```
oauth_files/
├── backend/src/
│   ├── models/User.js              → backend/src/models/User.js (REPLACE)
│   ├── controllers/oauthController.js → backend/src/controllers/ (NEW)
│   ├── routes/authRoutes.js        → backend/src/routes/authRoutes.js (REPLACE)
│   └── controllers/chatbotController.js → backend/src/controllers/ (REPLACE)
│   └── routes/chatbotRoutes.js     → backend/src/routes/ (REPLACE)
│
└── frontend/src/
    ├── components/SocialAuthButtons.jsx  → frontend/src/components/ (NEW)
    ├── components/AIChatbot.jsx    → frontend/src/components/ (REPLACE)
    └── redux/slices/authSlice.js   → frontend/src/redux/slices/ (REPLACE)
```

---

## ════════════════════════════════════════════
## PART 1: GOOGLE OAuth SETUP
## ════════════════════════════════════════════

### STEP 1 — Google Cloud Console ma jaao

1. https://console.cloud.google.com/ par jaao
2. New Project banavo (ya existing project select karo)
3. Left menu → "APIs & Services" → "Credentials"
4. "+ CREATE CREDENTIALS" → "OAuth 2.0 Client IDs"
5. Application type: **Web application**
6. Name: "MEJOR Website"

### STEP 2 — Authorized Origins & Redirects add karo

**Authorized JavaScript origins:**
```
http://localhost:3000
http://localhost:5173
https://your-production-domain.com
```

**Authorized redirect URIs:**
```
http://localhost:3000
http://localhost:5173
https://your-production-domain.com
```

7. "CREATE" click karo
8. **Client ID** copy karo (looks like: `123456789-abc.apps.googleusercontent.com`)

### STEP 3 — .env files update karo

**backend/.env ma add karo:**
```env
GOOGLE_CLIENT_ID=123456789-abc.apps.googleusercontent.com
```

**frontend/.env ma add karo:**
```env
VITE_GOOGLE_CLIENT_ID=123456789-abc.apps.googleusercontent.com
```

---

## ════════════════════════════════════════════
## PART 2: FACEBOOK OAuth SETUP
## ════════════════════════════════════════════

### STEP 1 — Facebook Developer Console

1. https://developers.facebook.com/ par jaao
2. "My Apps" → "Create App"
3. App type: **Consumer**
4. App name: "MEJOR"
5. "Create App" click karo

### STEP 2 — Facebook Login add karo

1. Dashboard ma "Add Product" → "Facebook Login" → "Set Up"
2. Platform: **Web**
3. Site URL: `http://localhost:3000` (development)

### STEP 3 — Settings configure karo

1. Left menu → Facebook Login → Settings
2. **Valid OAuth Redirect URIs** ma add karo:
   ```
   http://localhost:3000
   http://localhost:5173
   https://your-production-domain.com
   ```
3. Save Changes

### STEP 4 — App ID copy karo

1. Left menu → Settings → Basic
2. **App ID** copy karo (e.g., `123456789012345`)

### STEP 5 — .env files update karo

**frontend/.env ma add karo:**
```env
VITE_FACEBOOK_APP_ID=123456789012345
```

> **Note:** Facebook backend verification mate no server-side secret needed — 
> hu user's access token directly Facebook Graph API se verify karo chhu.

---

## ════════════════════════════════════════════
## PART 3: LOGIN/REGISTER PAGES MA BUTTONS ADD KARO
## ════════════════════════════════════════════

### Login.jsx ma Social Buttons add karo

**Login.jsx ni top ma import add karo:**
```jsx
import SocialAuthButtons from '../components/SocialAuthButtons';
```

**Login.jsx ma form na pachhal (just before closing `</div>` of the glass card), add karo:**

Find this section in Login.jsx:
```jsx
<motion.div variants={formItem} initial="hidden" animate="show" className="mt-8">
  <div className="relative">
    <div className="absolute inset-0 flex items-center">
      <div className="w-full border-t border-white/[0.06]"></div>
    </div>
    <div className="relative flex justify-center text-sm">
      <span className="bg-[#0E1424] px-4 text-slate-500 font-medium">New to eCOM?</span>
    </div>
  </div>
  <p className="mt-6 text-center ...">
    <Link to="/register" ...>Create an account</Link>
  </p>
</motion.div>
```

REPLACE WITH:
```jsx
<motion.div variants={formItem} initial="hidden" animate="show" className="mt-6">
  <SocialAuthButtons label="Or sign in with" />

  <div className="relative mt-6 mb-4">
    <div className="absolute inset-0 flex items-center">
      <div className="w-full border-t border-white/[0.06]"></div>
    </div>
    <div className="relative flex justify-center text-sm">
      <span className="bg-[#0E1424] px-4 text-slate-500 font-medium">New to eCOM?</span>
    </div>
  </div>
  <p className="text-center text-sm font-medium text-slate-300">
    <Link to="/register" className="inline-flex items-center gap-1.5 font-bold text-white transition-all hover:text-orange-400 p-2 -m-2 rounded-lg hover:bg-white/5">
      Create an account
    </Link>
  </p>
</motion.div>
```

### Register.jsx ma pan same karo:

**Register.jsx ni top ma:**
```jsx
import SocialAuthButtons from '../components/SocialAuthButtons';
```

**Register.jsx ma "Already registered?" section ni upar add karo:**
```jsx
<SocialAuthButtons label="Or register with" />
```

---

## ════════════════════════════════════════════
## PART 4: CHATBOT ERRORS — SHU FIX THAYO
## ════════════════════════════════════════════

### Fixes in chatbotController.js:
✅ `page` variable reference error fix thayo
✅ `uuid` dependency removed (no npm install needed)
✅ Conversation history validation added (bad format entries filtered)
✅ `setImmediate` use karyo DB save mate (non-blocking)
✅ Better error messages for each HTTP status code
✅ Input trimming before sending

### Fixes in chatbotRoutes.js:
✅ Inline JWT logic removed — clean separate `softAuth` middleware
✅ `require()` inside async (memory-safe pattern)
✅ Lean query for better performance

### Fixes in AIChatbot.jsx:
✅ `messages.indexOf()` bug fixed — proper history building
✅ Double-send race condition fixed (isLoadingRef)
✅ Session ID stored in sessionStorage (survives re-renders, not page refreshes)
✅ `aria-*` attributes added for accessibility
✅ Textarea auto-resize properly implemented
✅ Error messages in both Gujarati and English
✅ `maxLength={2000}` added to textarea
✅ Unread count only increments when minimized (not closed)

---

## ════════════════════════════════════════════
## PART 5: BACKEND app.js MA CHATBOT ROUTE ADD KARO
## ════════════════════════════════════════════

(If not already done from previous setup)

**backend/src/app.js ma add karo:**
```js
const chatbotRoutes = require('./routes/chatbotRoutes');
// ...existing routes...
app.use('/api/chatbot', chatbotRoutes);  // ← add before static file serving
```

---

## ════════════════════════════════════════════
## PART 6: ANTHROPIC API KEY CONFIRM KARO
## ════════════════════════════════════════════

**backend/.env:**
```env
ANTHROPIC_API_KEY=sk-ant-api03-your-key-here
```

Get key from: https://console.anthropic.com/

---

## ✅ Final Checklist:

- [ ] Google Client ID → backend/.env + frontend/.env
- [ ] Facebook App ID → frontend/.env
- [ ] Anthropic API Key → backend/.env
- [ ] SocialAuthButtons.jsx → frontend/src/components/
- [ ] SocialAuthButtons imported in Login.jsx and Register.jsx
- [ ] Updated User.js model (password/phone optional)
- [ ] oauthController.js → backend/src/controllers/
- [ ] Updated authRoutes.js (has /google/verify and /facebook/verify)
- [ ] Updated authSlice.js (has socialLoginSuccess action)
- [ ] Fixed AIChatbot.jsx, chatbotController.js, chatbotRoutes.js
- [ ] app.js has: app.use('/api/chatbot', chatbotRoutes)

---

## ❓ Common Problems:

**"Google sign-in popup nathi aavto"**
→ VITE_GOOGLE_CLIENT_ID set che ke nahi check karo in frontend/.env
→ Authorized origins ma localhost:5173 add che ke nahi check karo

**"Facebook login error"**
→ VITE_FACEBOOK_APP_ID set che ke nahi check karo
→ Facebook app "Live" mode ma che ke "Development" ma — development ma only test users log in kari shake

**"OAuth account email nathi maldo"**  
→ Facebook account par verified email hovu joie
→ User ne email share karvanu permission approve karvu padse

**"Chatbot still not working"**
→ ANTHROPIC_API_KEY check karo
→ app.js ma chatbot route add thayo ke nahi check karo
→ Backend restart karo: `npm run dev`
