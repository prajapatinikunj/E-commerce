import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FiLogOut, FiGrid, FiClipboard, FiPackage,
  FiDollarSign, FiTrendingUp, FiMessageSquare, FiUsers,
  FiShoppingBag, FiExternalLink, FiMenu, FiX, FiImage,
  FiChevronLeft, FiChevronRight, FiRefreshCcw
} from 'react-icons/fi';
import { logout } from '../redux/slices/authSlice';
import { useState, Suspense } from 'react';

const navItems = [
  { label: 'Dashboard',  to: '/admin/dashboard',   icon: FiGrid },
  { label: 'Orders',     to: '/admin/orders',       icon: FiClipboard },
  { label: 'Inventory',  to: '/admin/inventory',    icon: FiPackage },
  { label: 'Categories', to: '/admin/categories',   icon: FiShoppingBag },
  { label: 'Banners',    to: '/admin/promotions',   icon: FiImage },
  { label: 'Returns',    to: '/admin/return-reports', icon: FiRefreshCcw },
  { label: 'Payments',   to: '/admin/payments',     icon: FiDollarSign },
  { label: 'Quality',    to: '/admin/quality',      icon: FiTrendingUp },
  { label: 'Contact',    to: '/admin/contact',      icon: FiMessageSquare },
  { label: 'Sellers',    to: '/admin/sellers',      icon: FiUsers },
  { label: 'Users',      to: '/admin/users',        icon: FiUsers },
  { label: 'AI Chatbot', to: '/admin/chatbot',      icon: FiMessageSquare },
];

const PAGE_LABELS = {
  dashboard:  'Dashboard',
  orders:     'Orders',
  inventory:  'Inventory',
  categories: 'Categories',
  promotions: 'Banners & Promotions',
  payments:   'Payments',
  quality:    'Quality Control',
  contact:    'Contact Messages',
  sellers:    'Seller Management',
  users:      'User Management',
  chatbot:    'AI Chatbot Monitor',
};

const EXPANDED_W = 240;
const COLLAPSED_W = 64;

/* ─── Nav item ─────────────────────────────────────────────── */
function AdminNavItem({ item, collapsed, onClick }) {
  return (
    <NavLink to={item.to} onClick={onClick} className="block" title={collapsed ? item.label : undefined}>
      {({ isActive }) => (
        <div className={`group relative flex items-center rounded-xl px-3 py-2.5 transition-all duration-150
          ${collapsed ? 'justify-center' : 'gap-3'}
          ${isActive ? 'text-orange-400' : 'text-slate-400 hover:text-slate-100'}`}
        >
          <div className={`absolute inset-0 rounded-xl transition-all duration-150
            ${isActive
              ? 'bg-orange-500/[0.12] border border-orange-500/20'
              : 'bg-transparent group-hover:bg-white/[0.05] border border-transparent'
            }`}
          />
          {isActive && (
            <motion.span
              layoutId="admin-pill"
              className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.8)]"
              transition={{ type: 'spring', stiffness: 500, damping: 35 }}
            />
          )}
          <item.icon className={`relative z-10 h-[17px] w-[17px] shrink-0 transition-colors duration-150
            ${isActive ? 'text-orange-400' : 'text-slate-500 group-hover:text-slate-300'}`}
          />
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ duration: 0.18 }}
                className="relative z-10 flex-1 overflow-hidden whitespace-nowrap text-sm font-medium tracking-tight"
              >
                {item.label}
              </motion.span>
            )}
          </AnimatePresence>
          {isActive && !collapsed && (
            <span className="relative z-10 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-400 shadow-[0_0_6px_rgba(249,115,22,0.9)]" />
          )}
        </div>
      )}
    </NavLink>
  );
}

/* ─── Sidebar Content ──────────────────────────────────────── */
function AdminSidebarContent({ user, onLogout, collapsed, onNavClick }) {
  const navigate = useNavigate();
  return (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className={`flex items-center border-b border-white/[0.06] px-3 py-4 ${collapsed ? 'justify-center' : 'gap-3 px-5'}`}>
        <button onClick={() => navigate('/admin/dashboard')} className="flex items-center gap-2.5 group">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-400 text-sm font-black text-black shadow-lg shadow-orange-500/30 group-hover:shadow-orange-500/50 transition-all duration-200">
            A
          </span>
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ duration: 0.18 }}
                className="leading-none overflow-hidden"
              >
                <p className="text-sm font-bold text-white tracking-tight whitespace-nowrap">Admin Panel</p>
                <p className="text-[10px] text-slate-500 tracking-wider whitespace-nowrap">Marketplace Control</p>
              </motion.div>
            )}
          </AnimatePresence>
        </button>
      </div>

      {/* User pill */}
      <AnimatePresence>
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18 }}
            className="mx-3 mt-3 overflow-hidden rounded-xl border border-white/[0.06] bg-white/[0.03] px-3 py-2.5"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-500/30 to-orange-400/5 text-xs font-black text-orange-400 ring-1 ring-orange-500/20">
                {(user?.name?.[0] || 'A').toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-200 truncate">{user?.name || 'Admin'}</p>
                <p className="text-[10px] text-slate-500 truncate">{user?.email || ''}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Nav */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 py-3" style={{ scrollbarWidth: 'none' }}>
        {navItems.map((item) => (
          <AdminNavItem key={item.to} item={item} collapsed={collapsed} onClick={onNavClick} />
        ))}

        <div className="my-3 border-t border-white/[0.05]" />

        <a
          href="/home" target="_blank" rel="noreferrer"
          title={collapsed ? 'View Store' : undefined}
          className={`flex items-center rounded-xl px-3 py-2.5 text-sm font-medium text-slate-500 hover:text-slate-300 hover:bg-white/[0.04] transition-all duration-150
            ${collapsed ? 'justify-center' : 'gap-3'}`}
        >
          <FiExternalLink className="h-[17px] w-[17px] shrink-0" />
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ duration: 0.18 }}
                className="overflow-hidden whitespace-nowrap"
              >
                View Store
              </motion.span>
            )}
          </AnimatePresence>
        </a>
      </nav>

      {/* Collapse toggle — desktop only */}
      <div className="hidden md:flex border-t border-white/[0.05] px-3 py-2 justify-end">
        <motion.button
          whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
          className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-slate-400 hover:text-white hover:bg-white/[0.1] transition-all duration-150"
        >
          {collapsed ? <FiChevronRight className="h-3.5 w-3.5" /> : <FiChevronLeft className="h-3.5 w-3.5" />}
        </motion.button>
      </div>

      {/* Logout */}
      <div className={`border-t border-white/[0.05] p-3 ${collapsed ? 'flex justify-center' : ''}`}>
        <motion.button
          whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
          onClick={onLogout}
          title={collapsed ? 'Sign out' : undefined}
          className={`flex items-center justify-center gap-2 rounded-xl border border-white/[0.05] bg-white/[0.03] px-3 py-2.5 text-sm font-medium text-slate-400 transition-all duration-150 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/20
            ${collapsed ? 'w-10 h-10' : 'w-full'}`}
        >
          <FiLogOut className="h-4 w-4 shrink-0" />
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ duration: 0.18 }}
                className="whitespace-nowrap overflow-hidden"
              >
                Sign out
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>
      </div>
    </div>
  );
}

/* ─── Admin Layout ─────────────────────────────────────────── */
function AdminLayout() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const dispatch  = useDispatch();
  const { user }  = useSelector((s) => s.auth);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed]   = useState(false);

  const onLogout = async () => {
    await dispatch(logout());
    navigate('/login', { replace: true });
  };

  const segment   = location.pathname.split('/').pop() || 'dashboard';
  const pageTitle = PAGE_LABELS[segment] || segment.charAt(0).toUpperCase() + segment.slice(1);
  const sidebarW  = collapsed ? COLLAPSED_W : EXPANDED_W;

  return (
    <div className="flex h-screen overflow-hidden bg-[#080C18] text-slate-100">
      {/* Background glow orbs */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute top-0 left-0 h-[500px] w-[500px] rounded-full bg-orange-600/[0.07] blur-[130px]" />
        <div className="absolute bottom-0 right-0 h-[600px] w-[600px] rounded-full bg-violet-600/[0.05] blur-[130px]" />
      </div>

      {/* ── Desktop Sidebar — FIXED ── */}
      <motion.aside
        animate={{ width: sidebarW }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="hidden md:flex flex-col fixed left-0 top-0 h-screen z-30 border-r border-white/[0.07] overflow-hidden"
        style={{ background: 'rgba(8,12,24,0.97)', backdropFilter: 'blur(24px)' }}
        onClick={(e) => {
          // Collapse toggle clicks bubble up — handle via the button click correctly
        }}
      >
        <div
          style={{ width: EXPANDED_W }} // inner content always at max width; clip via parent
          className="flex h-full flex-col"
        >
          <AdminSidebarContent
            user={user}
            onLogout={onLogout}
            collapsed={collapsed}
          />
        </div>

        {/* Collapse toggle overlay */}
        <button
          onClick={() => setCollapsed((v) => !v)}
          className="absolute bottom-[52px] right-0 flex h-7 w-7 items-center justify-center rounded-l-lg border border-r-0 border-white/[0.08] bg-[#080C18] text-slate-400 hover:text-white transition-colors duration-150"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <FiChevronRight className="h-3.5 w-3.5" /> : <FiChevronLeft className="h-3.5 w-3.5" />}
        </button>
      </motion.aside>

      {/* ── Mobile overlay ── */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm md:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -EXPANDED_W }} animate={{ x: 0 }} exit={{ x: -EXPANDED_W }}
              transition={{ type: 'spring', stiffness: 400, damping: 38 }}
              className="fixed left-0 top-0 z-50 h-full flex flex-col border-r border-white/[0.07] overflow-hidden md:hidden"
              style={{ width: EXPANDED_W, background: 'rgba(8,12,24,0.98)', backdropFilter: 'blur(24px)' }}
            >
              <div className="absolute right-3 top-3">
                <button onClick={() => setMobileOpen(false)} className="btn-icon">
                  <FiX className="h-4 w-4" />
                </button>
              </div>
              <AdminSidebarContent
                user={user}
                onLogout={onLogout}
                collapsed={false}
                onNavClick={() => setMobileOpen(false)}
              />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* ── Main content — scrolls independently ── */}
      <motion.div
        animate={{ marginLeft: sidebarW }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 flex flex-1 flex-col overflow-hidden md:ml-0 ml-0 min-w-0"
      >
        {/* Sticky header */}
        <header
          className="sticky top-0 z-20 flex items-center justify-between border-b border-white/[0.06] px-5 py-3"
          style={{ background: 'rgba(8,12,24,0.92)', backdropFilter: 'blur(20px)' }}
        >
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="btn-icon md:hidden">
              <FiMenu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs">
              <span className="text-slate-500">Admin</span>
              <span className="text-slate-600">/</span>
              <span className="font-semibold text-slate-200">{pageTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-orange-500/25 to-orange-400/5 text-[11px] font-black text-orange-400 ring-1 ring-orange-500/20">
              {(user?.name?.[0] || 'A').toUpperCase()}
            </span>
            <span className="hidden sm:block text-xs font-medium text-slate-300">{user?.email || 'admin'}</span>
          </div>
        </header>

        {/* Scrollable page area */}
        <main className="flex-1 overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            <Suspense fallback={
              <div className="flex min-h-[60vh] items-center justify-center">
                <div className="h-8 w-8 rounded-full border-2 border-orange-500 border-t-transparent animate-spin" />
              </div>
            }>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </motion.div>
    </div>
  );
}

export default AdminLayout;
