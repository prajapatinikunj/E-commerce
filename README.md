## eCOM Marketplace – Amazon-like E‑commerce Platform

Production-ready MERN marketplace with customers, sellers, and admin panel.

### Tech Stack

- **Frontend**: React (Vite), Tailwind CSS, React Router, Redux Toolkit, Axios, React Hook Form + Yup, Framer Motion, react-hot-toast
- **Backend**: Node.js, Express.js, MongoDB + Mongoose, JWT (access + refresh), Bcrypt, Multer, Cloudinary, local/demo payments (UPI, cards, COD), Winston, Helmet, Rate limiting, CORS, dotenv

### Backend Overview

- Strict MVC in `backend/src`:
  - `models`: `User`, `Product`, `Order`, `Cart`, `Wishlist`, `Review`
  - `controllers`: `auth`, `user`, `product`, `order`, `cart`, `wishlist`, `review`, `payment`, `seller`, `admin`
  - `routes`: `/api/auth`, `/api/users`, `/api/products`, `/api/orders`, `/api/cart`, `/api/wishlist`, `/api/reviews`, `/api/payment`, `/api/seller`, `/api/admin`
- Security & observability:
  - `helmet`, `cors`, `express-rate-limit`, `express-mongo-sanitize`, `cookie-parser`
  - Central `AppError` + global error handler
  - `winston` logger with file logs
- Auth:
  - Register/login/logout/refresh
  - Forgot/reset password (mock email via logs)
  - Email verification (mock)
  - Role-based access (`customer`, `seller`, `admin`) and seller approval
- Commerce:
  - Catalog with search, filters, pagination, ratings
  - Cart, wishlist, orders, demo payments (UPI / cards / COD)
  - Reviews, ratings aggregation
  - Seller dashboard (products, orders, revenue, low stock)
  - Admin dashboard (metrics, monthly revenue, users/products/orders, logs)

### Frontend Overview

- Entry: `frontend/src/main.jsx`, `App.jsx`
- Layout & shared:
  - `MainLayout`, `Navbar`, `Footer`, `GlobalLoader`, `ErrorBoundary`
  - Route guards: `ProtectedRoute`, `AdminRoute`, `SellerRoute`
  - `ProductCard` and other UI building blocks
- Redux:
  - `authSlice`: login/register/logout/refresh/profile, localStorage persistence
  - `cartSlice`: cart fetch/add/update/remove/clear
  - `productSlice`: search & filters
- Pages:
  - Customer: `Home`, `Products`, `ProductDetail`, `Cart`, `Wishlist`, `Checkout`, `Payment`, `MyOrders`, `OrderDetail`, `TrackOrder`, `Profile`, `Login`, `Register`, `ForgotPassword`, `ResetPassword`, `VerifyEmail`, `NotFound`
  - Seller: `seller/SellerDashboard`, `seller/SellerProducts`, `seller/SellerOrders`
  - Admin: `admin/AdminDashboard`, `admin/AdminUsers`, `admin/AdminProducts`, `admin/AdminOrders`
- API client: `src/services/api.js` with Axios, JWT headers, and automatic refresh via `/auth/refresh`.

### Environment Variables

Use `.env.example` at project root as a template:

- Backend:
  - `NODE_ENV`, `PORT`, `MONGODB_URI`
  - `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN`
  - `CLIENT_URL`, `FRONTEND_URL`
  - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- Frontend:
  - `VITE_API_URL` (e.g. `http://localhost:5000/api`)
  - Optional: `VITE_UPI_ID` (UPI QR demo label)

### Local Development

1. **Backend**
   - `cd backend`
   - `npm install`
   - Copy `backend/.env.example` to `backend/.env` and fill secrets (or use root `.env` and keep values in sync).
   - Start MongoDB locally, then:
     - `npm run seed` (optional, creates admin/sellers/customer + products).
     - `npm run dev`

2. **Frontend**
   - `cd frontend`
   - `npm install`
   - Create `.env` in `frontend`:
     - `VITE_API_URL=http://localhost:5000/api`
     - Optional: `VITE_UPI_ID=ecom@pay` (UPI QR demo)
   - `npm run dev`
   - App runs at `http://localhost:5173`.

### Docker / Production

1. Copy `.env.example` to `.env` at project root and set production values.
2. Build & run with Docker Compose:

```bash
docker-compose up --build
```

- Mongo: `localhost:27017`
- Backend API: `http://localhost:5000/api`
- Frontend: `http://localhost:5173`

### Seed Data (for testing)

Run once (requires Mongo and backend env):

```bash
cd backend
npm run seed
```

Creates:

- **Admin**: `admin@example.com` / `admin123`
- **Seller**: `seller@example.com` / `seller123`
- **Seller 2**: `seller2@example.com` / `seller123`
- **Customer**: `customer@example.com` / `customer123`

### Notes

- Email and password reset flows are mocked (tokens logged via Winston/console in dev).
- Payments use a built-in demo flow (no external gateway). Run `npm run migrate:payments` once if upgrading from older DBs with legacy method strings.
- Wishlist UI is scaffolded; you can wire it fully to `/api/wishlist` the same way as cart.

