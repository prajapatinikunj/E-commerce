import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FiLogOut, FiGrid, FiDollarSign,
  FiClipboard, FiBarChart2, FiPackage,
  FiExternalLink, FiMenu, FiX, FiAward, FiUser, FiRefreshCcw,
} from 'react-icons/fi';
import { logout } from '../redux/slices/authSlice';
import { useState, Suspense } from 'react';
import AIChatbot from '../components/AIChatbot';
const SIDEBAR_W = 240; // px — keep in sync with ml-[240px] below

const navItems = [
  { label: 'Dashboard',   to: '/seller/dashboard',   icon: FiGrid },
  { label: 'Inventory',   to: '/seller/products',    icon: FiPackage },
  { label: 'Pricing',     to: '/seller/pricing',     icon: FiDollarSign },
  { label: 'Orders',      to: '/seller/orders',      icon: FiClipboard },
  { label: 'Returns',     to: '/seller/returns',     icon: FiRefreshCcw },
  { label: 'Reports',     to: '/seller/reports',     icon: FiBarChart2 },
  { label: 'Performance', to: '/seller/performance', icon: FiAward },
  { label: 'My Profile',  to: '/seller/profile',     icon: FiUser },
];

/* ─── Nav Item ─────────────────────────────────────────────── */
function NavItem({ item, onClick }) {
  return (
    <NavLink key={item.to} to={item.to} onClick={onClick} className="block">
      {({ isActive }) => (
        <div className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 transition-all duration-150
          ${isActive ? 'text-orange-400' : 'text-slate-400 hover:text-slate-100'}`}
        >
          {/* Hover bg */}
          <div className={`absolute inset-0 rounded-xl transition-all duration-150
            ${isActive
              ? 'bg-orange-500/[0.12] border border-orange-500/20'
              : 'bg-transparent group-hover:bg-white/[0.05] border border-transparent'
            }`}
          />

          {/* Active left border accent */}
          {isActive && (
            <motion.span
              layoutId="seller-pill"
              className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.8)]"
              transition={{ type: 'spring', stiffness: 500, damping: 35 }}
            />
          )}

          <item.icon className={`relative z-10 h-[17px] w-[17px] shrink-0 transition-all duration-150
            ${isActive ? 'text-orange-400' : 'text-slate-500 group-hover:text-slate-300'}`}
          />
          <span className="relative z-10 flex-1 text-sm font-medium tracking-tight whitespace-nowrap">
            {item.label}
          </span>
          {isActive && (
            <span className="relative z-10 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-400 shadow-[0_0_6px_rgba(249,115,22,0.9)]" />
          )}
        </div>
      )}
    </NavLink>
  );
}

/* ─── Sidebar Content ──────────────────────────────────────── */
function SidebarContent({ user, onLogout, onNavClick }) {
  const navigate = useNavigate();
  return (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className="flex items-center gap-3 border-b border-white/[0.06] px-5 py-4">
        <button
          onClick={() => navigate('/seller/dashboard')}
          className="flex items-center gap-2.5 group"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-400 text-sm font-black text-black shadow-lg shadow-orange-500/30 group-hover:shadow-orange-500/50 transition-all duration-200">
            S
          </span>
          <div className="leading-none">
            <p className="text-sm font-bold text-white tracking-tight">Seller Hub</p>
            <p className="text-[10px] text-slate-500 tracking-wider">Marketplace Panel</p>
          </div>
        </button>
      </div>

      {/* User pill */}
      <div className="mx-3 mt-3 rounded-xl border border-white/[0.06] bg-white/[0.03] px-3 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-500/30 to-orange-400/5 text-xs font-black text-orange-400 ring-1 ring-orange-500/20">
            {(user?.name?.[0] || 'S').toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-200 truncate">{user?.name?.split(' ')[0] || 'Seller'}</p>
            <p className="text-[10px] text-slate-500 truncate">{user?.email || ''}</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 py-3" style={{ scrollbarWidth: 'none' }}>
        {navItems.map((item) => (
          <NavItem key={item.to} item={item} onClick={onNavClick} />
        ))}

        <div className="my-3 border-t border-white/[0.05]" />

        <a
          href="/home" target="_blank" rel="noreferrer"
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-500 hover:text-slate-300 hover:bg-white/[0.04] transition-all duration-150"
        >
          <FiExternalLink className="h-[17px] w-[17px] shrink-0" />
          <span>View Store</span>
        </a>
      </nav>

      {/* Logout */}
      <div className="border-t border-white/[0.05] p-3">
        <button
          onClick={onLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/[0.05] bg-white/[0.03] px-3 py-2.5 text-sm font-medium text-slate-400 transition-all duration-150 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/20"
        >
          <FiLogOut className="h-4 w-4" /> Sign out
        </button>
      </div>
    </div>
  );
}

/* ─── Main Layout ──────────────────────────────────────────── */
function SellerLayout() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const dispatch  = useDispatch();
  const { user }  = useSelector((s) => s.auth);
  const [mobileOpen, setMobileOpen] = useState(false);

  const onLogout = async () => {
    await dispatch(logout());
    navigate('/login', { replace: true });
  };

  const pageSegment = location.pathname.split('/').pop() || 'dashboard';

  return (
    <div className="flex h-screen overflow-hidden bg-[#080C18] text-slate-100">
      {/* ── Background glow orbs ── */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute top-0 left-0 h-[500px] w-[500px] rounded-full bg-orange-600/[0.07] blur-[130px]" />
        <div className="absolute bottom-0 right-0 h-[600px] w-[600px] rounded-full bg-violet-600/[0.05] blur-[130px]" />
      </div>

      {/* ── Desktop Sidebar — FIXED ── */}
      <aside
        className="hidden md:flex flex-col fixed left-0 top-0 h-screen z-30 border-r border-white/[0.07]"
        style={{ width: SIDEBAR_W, background: 'rgba(8,12,24,0.97)', backdropFilter: 'blur(24px)' }}
      >
        <SidebarContent user={user} onLogout={onLogout} />
      </aside>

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
              initial={{ x: -SIDEBAR_W }} animate={{ x: 0 }} exit={{ x: -SIDEBAR_W }}
              transition={{ type: 'spring', stiffness: 400, damping: 38 }}
              className="fixed left-0 top-0 z-50 h-full flex flex-col border-r border-white/[0.07] md:hidden"
              style={{ width: SIDEBAR_W, background: 'rgba(8,12,24,0.98)', backdropFilter: 'blur(24px)' }}
            >
              <div className="absolute right-3 top-3">
                <button onClick={() => setMobileOpen(false)} className="btn-icon">
                  <FiX className="h-4 w-4" />
                </button>
              </div>
              <SidebarContent user={user} onLogout={onLogout} onNavClick={() => setMobileOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* ── Main content — scrolls independently ── */}
      <div
        className="relative z-10 flex flex-1 flex-col overflow-hidden md:ml-[240px]"
      >
        {/* Sticky header */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/[0.06] px-5 py-3"
          style={{ background: 'rgba(8,12,24,0.92)', backdropFilter: 'blur(20px)' }}
        >
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="btn-icon md:hidden">
              <FiMenu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs">
              <span className="text-slate-500">Seller Hub</span>
              <span className="text-slate-600">/</span>
              <span className="font-semibold text-slate-200 capitalize">
                {pageSegment.replace(/-/g, ' ')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-orange-500/25 to-orange-400/5 text-[11px] font-black text-orange-400 ring-1 ring-orange-500/20">
              {(user?.name?.[0] || 'S').toUpperCase()}
            </span>
            <span className="hidden sm:block text-xs font-medium text-slate-300">{user?.email || ''}</span>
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
      </div>
      <AIChatbot />
    </div>
  );
}

export default SellerLayout;
