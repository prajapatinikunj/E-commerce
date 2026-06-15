import { lazy, Suspense, useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { useDispatch } from 'react-redux';
import { fetchProfile } from './redux/slices/authSlice';
import MainLayout from './layouts/MainLayout';
import AdminLayout from './layouts/AdminLayout';
import SellerLayout from './layouts/SellerLayout';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import SellerRoute from './components/SellerRoute';
import SellerApprovedRoute from './components/SellerApprovedRoute';
import GlobalLoader from './components/GlobalLoader';
import Loader from './components/Loader';
import ErrorBoundary from './components/ErrorBoundary';
import TopBarProgress from './components/TopBarProgress';

const Home = lazy(() => import('./pages/Home'));
const Products = lazy(() => import('./pages/Products'));
const ProductDetail = lazy(() => import('./pages/ProductDetail'));
const Cart = lazy(() => import('./pages/Cart'));
const Wishlist = lazy(() => import('./pages/Wishlist'));
const Checkout = lazy(() => import('./pages/Checkout'));
const Payment = lazy(() => import('./pages/Payment'));
const MyOrders = lazy(() => import('./pages/MyOrders'));
const OrderDetail = lazy(() => import('./pages/OrderDetail'));
const TrackOrder = lazy(() => import('./pages/TrackOrder'));
const Profile = lazy(() => import('./pages/Profile'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const Policies = lazy(() => import('./pages/Policies'));
const OrderSuccess = lazy(() => import('./pages/OrderSuccess'));
const Receipt = lazy(() => import('./pages/Receipt'));
const ReceiptHistory = lazy(() => import('./pages/ReceiptHistory'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const VerifyEmail = lazy(() => import('./pages/VerifyEmail'));
const SellerPortal = lazy(() => import('./pages/seller/SellerPortal'));
const SellerLogin = lazy(() => import('./pages/seller/SellerLogin'));
const SellerRegister = lazy(() => import('./pages/seller/SellerRegister'));
const SellerDashboard = lazy(() => import('./pages/seller/SellerDashboard'));
const SellerProducts = lazy(() => import('./pages/seller/SellerProducts'));
const SellerOrders = lazy(() => import('./pages/seller/SellerOrders'));
const SellerPricing = lazy(() => import('./pages/seller/SellerPricing'));

const SellerReports = lazy(() => import('./pages/seller/SellerReports'));
const SellerProfile = lazy(() => import('./pages/seller/SellerProfile'));
const SellerPerformance = lazy(() => import('./pages/seller/SellerPerformance'));
const SellerReturns = lazy(() => import('./pages/seller/SellerReturns'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'));
const AdminProducts = lazy(() => import('./pages/admin/AdminProducts'));
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders'));
const AdminSellers = lazy(() => import('./pages/admin/AdminSellers'));
const AdminPayments = lazy(() => import('./pages/admin/AdminPayments'));
const AdminCategories = lazy(() => import('./pages/admin/AdminCategories'));
const AdminPromotionsAds = lazy(() => import('./pages/admin/AdminPromotionsAds'));
const AdminQuality = lazy(() => import('./pages/admin/AdminQuality'));
const AdminContacts = lazy(() => import('./pages/admin/AdminContacts'));
const AdminReturnReports = lazy(() => import('./pages/admin/AdminReturnReports'));
const AdminChatbotSessions = lazy(() => import('./pages/admin/AdminChatbotSessions'));
const NotFound = lazy(() => import('./pages/NotFound'));

function App() {
  const dispatch = useDispatch();
  const location = useLocation();
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      dispatch(fetchProfile()).finally(() => setIsInitializing(false));
    } else {
      setIsInitializing(false);
    }
  }, [dispatch]);

  if (isInitializing) return <GlobalLoader />;

  return (
    <ErrorBoundary>
      <TopBarProgress />
      <Suspense fallback={<Loader />}>
        <Routes>
          <Route element={<MainLayout />}>
            {/* Public auth + info pages */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password/:token" element={<ResetPassword />} />
            <Route path="/verify-email/:token" element={<VerifyEmail />} />
            <Route path="/seller" element={<SellerPortal />} />
            <Route path="/seller/login" element={<SellerLogin />} />
            <Route path="/seller/register" element={<SellerRegister />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/policies" element={<Policies />} />

            {/* Customer catalog */}
            <Route path="/" element={<Navigate to="/home" replace />} />
            <Route path="/home" element={<Home />} />
            <Route path="/products" element={<Products />} />
            <Route path="/products/category/:category" element={<Products />} />
            <Route path="/product/:id" element={<ProductDetail />} />

            {/* Authenticated area */}
            <Route element={<ProtectedRoute />}>
              <Route path="/cart" element={<Cart />} />
              <Route path="/wishlist" element={<Wishlist />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/payment" element={<Payment />} />
              <Route path="/my-orders" element={<MyOrders />} />
              <Route path="/order-success" element={<OrderSuccess />} />
              <Route path="/order/:id" element={<OrderDetail />} />
              <Route path="/order/:id/track" element={<TrackOrder />} />
              <Route path="/receipt/:orderId" element={<Receipt />} />
              <Route path="/user/receipt-history" element={<ReceiptHistory />} />
              <Route path="/profile" element={<Profile />} />
            </Route>

            <Route path="/404" element={<NotFound />} />
            <Route path="*" element={<Navigate to="/404" replace />} />
          </Route>

          {/* Admin area (separate layout) */}
          <Route element={<AdminRoute />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin-dashboard" element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/orders" element={<AdminOrders />} />
              <Route path="/admin/inventory" element={<AdminProducts />} />
              <Route path="/admin/products" element={<Navigate to="/admin/inventory" replace />} />
              <Route path="/admin/payments" element={<AdminPayments />} />
              <Route path="/admin/categories" element={<AdminCategories />} />
              <Route path="/admin/promotions" element={<AdminPromotionsAds />} />
              <Route path="/admin/quality" element={<AdminQuality />} />
              <Route path="/admin/contact" element={<AdminContacts />} />
              <Route path="/admin/sellers" element={<AdminSellers />} />
              <Route path="/admin/users" element={<AdminUsers />} />
              <Route path="/admin/return-reports" element={<AdminReturnReports />} />
              <Route path="/admin/chatbot" element={<AdminChatbotSessions />} />
            </Route>
          </Route>

          {/* Seller area (separate layout; approved sellers only) */}
          <Route element={<SellerRoute />}>
            <Route element={<SellerApprovedRoute />}>
              <Route element={<SellerLayout />}>
                <Route path="/seller/dashboard" element={<SellerDashboard />} />
                <Route path="/seller/products" element={<SellerProducts />} />
                <Route path="/seller/pricing" element={<SellerPricing />} />
                <Route path="/seller/orders" element={<SellerOrders />} />

                <Route path="/seller/reports" element={<SellerReports />} />
                <Route path="/seller/performance" element={<SellerPerformance />} />
                <Route path="/seller/returns" element={<SellerReturns />} />
                <Route path="/seller/profile" element={<SellerProfile />} />
              </Route>
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}

export default App;
