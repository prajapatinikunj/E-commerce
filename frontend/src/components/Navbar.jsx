import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion';
import { logout } from '../redux/slices/authSlice';
import {
  FiHeart, FiMenu, FiSearch, FiShoppingCart, FiUser,
  FiX, FiChevronDown, FiHome, FiPackage, FiTag,
  FiInfo, FiPhone, FiLogOut, FiSettings,
} from 'react-icons/fi';
import api from '../services/api';
import { loadWishlist } from '../redux/slices/wishlistSlice';
import { openCartDrawer } from '../redux/slices/uiSlice';

/* ── User dropdown menu ─────────────────────────────────── */
const userMenuItems = (navigate, handleLogout) => [
  { label: 'My Profile', icon: FiUser, action: () => navigate('/profile') },
  { label: 'My Orders', icon: FiPackage, action: () => navigate('/my-orders') },
  { label: 'Wishlist', icon: FiHeart, action: () => navigate('/wishlist') },
  { divider: true },
  { label: 'Sign Out', icon: FiLogOut, action: handleLogout, danger: true },
];

function Navbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, accessToken } = useSelector((s) => s.auth);
  const cartCount = useSelector((s) => s.cart?.cart?.items?.reduce((acc, item) => acc + (item.quantity || 1), 0) || 0);
  const wishCount = useSelector((s) => s.wishlist?.productIds?.length || 0);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const [categories, setCategories] = useState(['All']);
  const [catsLoading, setCatsLoading] = useState(true);

  const userRef = useRef(null);
  const searchRef = useRef(null);

  /* Scroll Progress (Req 5) */
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 100, damping: 30, restDelta: 0.001 });

  /* Scroll detection */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* Close mobile / user on route change */
  useEffect(() => {
    setMobileOpen(false);
    setUserOpen(false);
    setSearchOpen(false);
  }, [location]);

  /* Click-outside for user dropdown */
  useEffect(() => {
    const handler = (e) => {
      if (userRef.current && !userRef.current.contains(e.target)) setUserOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  /* Load categories */
  useEffect(() => {
    let mounted = true;
    api.get('/categories')
      .then(({ data }) => {
        if (!mounted) return;
        const list = data?.categories || data?.data || [];
        setCategories(['All', ...list.map((c) => c.name).filter(Boolean)]);
        setCatsLoading(false);
      })
      .catch(() => { if (mounted) { setCategories(['All']); setCatsLoading(false); } });
    return () => { mounted = false; };
  }, []);

  /* Load wishlist */
  useEffect(() => {
    if (user && accessToken) dispatch(loadWishlist());
  }, [user, accessToken, dispatch]);

  const handleLogout = async () => {
    await dispatch(logout());
    navigate('/login');
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams(location.search);
    if (query.trim()) params.set('q', query.trim());
    else params.delete('q');
    if (category && category !== 'All') params.set('category', category);
    else params.delete('category');
    navigate(`/products?${params.toString()}`);
    setMobileOpen(false);
    setSearchOpen(false);
  };

  /* Nav links config */
  const navLinks = [
    { label: 'Home', to: '/home', icon: FiHome },
    { label: 'Products', to: '/products', icon: FiPackage },
    { label: 'Deals', to: '/products?sort=-createdAt&hasDiscount=true', icon: FiTag },
    { label: 'About', to: '/about', icon: FiInfo },
    { label: 'Contact', to: '/contact', icon: FiPhone },
    ...(user?.role === 'seller'
      ? [{ label: 'Seller Panel', to: '/seller/dashboard', icon: FiSettings }]
      : []),
    ...(user?.role === 'admin'
      ? [{ label: 'Admin Panel', to: '/admin/dashboard', icon: FiSettings }]
      : []),
  ];

  /* Staggered variables for mobile menu (Req 4) */
  const mobileContainerVars = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.06, delayChildren: 0.1 } },
    exit: { opacity: 0, transition: { staggerChildren: 0.03, staggerDirection: -1 } }
  };
  
  const mobileItemVars = {
    hidden: { opacity: 0, x: -20 },
    visible: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -20 }
  };

  /* Staggered variables for user dropdown (Req 6) */
  const dropdownContainerVars = {
    hidden: { opacity: 0, y: -8, scale: 0.97, pointerEvents: 'none' },
    visible: {
      opacity: 1, y: 0, scale: 1, pointerEvents: 'auto',
      transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1], staggerChildren: 0.04 }
    },
    exit: {
      opacity: 0, y: -6, scale: 0.97,
      transition: { duration: 0.15 }
    },
  };

  const dropdownItemVars = {
    hidden: { opacity: 0, x: 10 },
    visible: { opacity: 1, x: 0 }
  };

  const linkCls = ({ isActive }) =>
    `relative px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${isActive
      ? 'text-orange-400'
      : 'text-slate-300 hover:text-white'
    }`;

  return (
    <>
      {/* Top Scroll Progress Bar */}
      <motion.div
        className="fixed top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-orange-500 to-amber-400 z-[60] origin-left shadow-[0_0_8px_rgba(249,115,22,0.8)]"
        style={{ scaleX }}
      />
      
      <header
        className={`sticky top-[2px] z-50 transition-all duration-300 ${scrolled
            ? 'shadow-[0_4px_32px_rgba(0,0,0,0.5)] backdrop-blur-2xl bg-[#0B0F19]/95 border-b border-white/[0.06]'
            : 'bg-[#0B0F19]/80 backdrop-blur-xl border-b border-white/[0.04]'
          }`}
      >
        {/* ── Top bar ── */}
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            animate={{ paddingTop: scrolled ? '10px' : '12px', paddingBottom: scrolled ? '10px' : '12px' }}
            transition={{ duration: 0.3 }}
            className="flex items-center gap-3"
          >
            {/* Mobile menu toggle */}
            <button
              onClick={() => setMobileOpen((v) => !v)}
              className="btn-icon md:hidden"
              aria-label="Toggle menu"
            >
              <FiMenu />
            </button>

            {/* Logo */}
            <Link to="/home" className="flex items-center gap-2 shrink-0">
              <motion.span
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.97 }}
                className="flex items-center gap-1 rounded-xl bg-gradient-to-r from-orange-500 to-orange-400 px-2.5 py-1.5 text-sm font-black text-black shadow-lg shadow-orange-500/25"
              >
                <span>e</span>
                <span className="font-extrabold">COM</span>
              </motion.span>
              <span className="hidden sm:flex flex-col leading-none">
                <span className="text-[10px] font-bold text-slate-300 tracking-widest uppercase">Marketplace</span>
                <span className="text-[9px] text-orange-400/70 tracking-wider">Deliver to India</span>
              </span>
            </Link>

            {/* Desktop Search */}
            <form
              onSubmit={handleSearch}
              className="ml-4 hidden flex-1 max-w-2xl md:flex items-center"
            >
              <div className="flex w-full overflow-hidden rounded-xl bg-white shadow-md transition-all duration-200 focus-within:shadow-lg focus-within:shadow-orange-500/10">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-32 border-r border-gray-200 bg-gray-50 px-3 py-2.5 text-xs font-semibold text-gray-700 outline-none shrink-0"
                  aria-label="Filter by category"
                >
                  {catsLoading && <option value="All">Loading…</option>}
                  {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="flex-1 px-4 py-2.5 text-sm text-gray-900 outline-none bg-white"
                  placeholder="Search products, brands and more…"
                />
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.97 }}
                  type="submit"
                  className="flex items-center justify-center bg-gradient-to-r from-orange-500 to-orange-400 px-5 text-black transition-all hover:from-orange-400 hover:to-amber-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]"
                  aria-label="Search"
                >
                  <FiSearch className="text-lg" />
                </motion.button>
              </div>
            </form>

            {/* Right actions */}
            <div className="ml-auto flex items-center gap-1">
              {/* Mobile search toggle */}
              <motion.button
                whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                onClick={() => setSearchOpen(true)}
                className="btn-icon md:hidden"
                aria-label="Search"
              >
                <FiSearch />
              </motion.button>

              {/* Wishlist */}
              <motion.button
                whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                onClick={() => navigate('/wishlist')}
                className="relative hidden sm:flex btn-icon"
                aria-label="Wishlist"
              >
                <FiHeart />
                <AnimatePresence>
                  {wishCount > 0 && (
                    <motion.span
                      key="wc" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                      className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-gradient-to-r from-rose-500 to-rose-400 text-[10px] font-black text-white"
                    >
                      {wishCount}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>

              {/* Cart (Req 3 Scale Pop) */}
              <motion.button
                whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                onClick={() => user && accessToken ? dispatch(openCartDrawer()) : navigate('/login')}
                className="relative btn-icon"
                aria-label="Cart"
              >
                <FiShoppingCart />
                <AnimatePresence mode="popLayout">
                  {cartCount > 0 && (
                    <motion.span
                      key={cartCount}
                      initial={{ scale: 0, rotate: -20 }} 
                      animate={{ scale: 1, rotate: 0 }} 
                      exit={{ scale: 0 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 15 }}
                      className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-gradient-to-r from-orange-500 to-orange-400 text-[10px] font-black text-black shadow-lg"
                    >
                      {cartCount}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>

              {/* User area */}
              {user ? (
                <div className="relative" ref={userRef}>
                  <motion.button
                    whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                    onClick={() => setUserOpen((v) => !v)}
                    className="hidden sm:flex items-center gap-2 rounded-xl border border-white/[0.10] bg-white/[0.05] px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/[0.10] hover:border-white/[0.18] transition-all duration-200"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-orange-400 text-xs font-black text-black">
                      {(user.name?.[0] || 'U').toUpperCase()}
                    </span>
                    <span className="max-w-[80px] truncate">{user.name?.split(' ')[0] || 'Account'}</span>
                    <motion.div animate={{ rotate: userOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
                      <FiChevronDown className="text-slate-400 text-sm" />
                    </motion.div>
                  </motion.button>

                  <AnimatePresence>
                    {userOpen && (
                      <motion.div
                        variants={dropdownContainerVars}
                        initial="hidden" animate="visible" exit="exit"
                        className="absolute right-0 top-full mt-2 w-52 rounded-2xl glass-panel border border-white/[0.10] py-1.5 shadow-2xl overflow-hidden"
                      >
                        <div className="px-4 py-2.5 border-b border-white/[0.06]">
                          <p className="text-xs font-bold text-white truncate">{user.name}</p>
                          <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                        </div>
                        {userMenuItems(navigate, handleLogout).map((item, i) =>
                          item.divider ? (
                            <motion.div variants={dropdownItemVars} key={i} className="my-1 mx-3 h-px bg-white/[0.06]" />
                          ) : (
                            <motion.button
                              variants={dropdownItemVars}
                              key={item.label}
                              onClick={() => { item.action(); setUserOpen(false); }}
                              className={`flex w-full items-center gap-3 px-4 py-2.5 text-xs font-medium transition-all duration-150 hover:bg-white/[0.06] ${item.danger ? 'text-red-400 hover:text-red-300' : 'text-slate-300 hover:text-white'
                                }`}
                            >
                              <item.icon className="text-sm opacity-70" />
                              {item.label}
                            </motion.button>
                          )
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <motion.button
                    whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                    onClick={() => navigate('/login')}
                    className="hidden sm:flex rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-slate-900 transition hover:bg-gray-100 shadow-sm"
                  >
                    Sign In
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                    onClick={() => navigate('/register')}
                    className="hidden lg:flex rounded-xl border border-orange-500/50 px-4 py-2 text-xs font-bold text-orange-400 transition hover:bg-orange-500/10"
                  >
                    Register
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                    onClick={() => navigate('/login')}
                    className="sm:hidden rounded-xl bg-white px-3 py-2 text-xs font-extrabold text-slate-900"
                  >
                    Login
                  </motion.button>
                </div>
              )}
            </div>
          </motion.div>
        </div>

        {/* ── Category nav strip ── */}
        <nav className="border-t border-white/[0.04]" aria-label="Main navigation">
          <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto no-scrollbar px-4 sm:px-6 lg:px-8">
            {navLinks.map((link) => (
              <div key={link.to} className="relative shrink-0">
                <NavLink to={link.to} className={linkCls}>
                  {({ isActive }) => (
                    <>
                      {link.label}
                      {isActive && (
                        <motion.span
                          layoutId="navUnderline" // Req 1
                          className="absolute -bottom-[1px] left-0 right-0 h-[2px] rounded-full bg-gradient-to-r from-orange-500 to-amber-400"
                          style={{ boxShadow: '0 0 8px rgba(249,115,22,0.5)' }}
                          transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                        />
                      )}
                    </>
                  )}
                </NavLink>
              </div>
            ))}
          </div>
        </nav>

        {/* ── Mobile drawer menu (Req 4) ── */}
        <AnimatePresence>
          {mobileOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm md:hidden"
                onClick={() => setMobileOpen(false)}
              />
              <motion.div
                initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
                transition={{ type: 'spring', damping: 30, stiffness: 300 }}
                className="fixed left-0 top-0 z-[110] h-full w-4/5 max-w-sm flex flex-col border-r border-white/[0.06] bg-[#0a0e17] shadow-2xl md:hidden"
              >
                <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-4">
                  <Link to="/home" className="flex items-center gap-2" onClick={() => setMobileOpen(false)}>
                    <span className="rounded-lg bg-gradient-to-r from-orange-500 to-orange-400 px-2.5 py-1 text-xs font-black text-black">eCOM</span>
                    <span className="text-sm font-bold text-white">Marketplace</span>
                  </Link>
                  {/* Close button 180deg spin (Req 7) */}
                  <motion.button 
                    onClick={() => setMobileOpen(false)} 
                    className="btn-icon"
                    initial={{ rotate: -180, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: 180, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    whileTap={{ scale: 0.9 }}
                  >
                    <FiX />
                  </motion.button>
                </div>

                {user && (
                  <div className="border-b border-white/[0.06] px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-orange-400 text-sm font-black text-black">
                        {(user.name?.[0] || 'U').toUpperCase()}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-white">{user.name}</p>
                        <p className="text-xs text-slate-500">{user.email}</p>
                      </div>
                    </div>
                  </div>
                )}

                <motion.nav 
                  variants={mobileContainerVars}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5"
                >
                  {navLinks.map((link) => (
                    <motion.div variants={mobileItemVars} key={link.to}>
                      <NavLink
                        to={link.to}
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${isActive
                            ? 'bg-orange-500/10 text-orange-400'
                            : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
                          }`
                        }
                      >
                        <link.icon className="h-4 w-4 shrink-0 opacity-70" />
                        {link.label}
                      </NavLink>
                    </motion.div>
                  ))}
                </motion.nav>

                <div className="border-t border-white/[0.06] p-3 space-y-2">
                  {user ? (
                    <button
                      onClick={() => { handleLogout(); setMobileOpen(false); }}
                      className="flex w-full items-center gap-2 rounded-xl bg-red-500/10 px-3 py-2.5 text-sm font-semibold text-red-400 transition hover:bg-red-500/20"
                    >
                      <FiLogOut className="h-4 w-4" /> Sign Out
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <button onClick={() => { navigate('/login'); setMobileOpen(false); }}
                        className="flex-1 rounded-xl bg-white py-2 text-sm font-extrabold text-slate-900">
                        Sign In
                      </button>
                      <button onClick={() => { navigate('/register'); setMobileOpen(false); }}
                        className="flex-1 rounded-xl border border-orange-500/50 py-2 text-sm font-bold text-orange-400 hover:bg-orange-500/10 transition">
                        Register
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </header>

      {/* ── Full-Page Search Overlay (Req 2) ── */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20, backdropFilter: 'blur(0px)' }} 
            animate={{ opacity: 1, y: 0, backdropFilter: 'blur(24px)' }} 
            exit={{ opacity: 0, y: -20, backdropFilter: 'blur(0px)' }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-[200] bg-[#0B0F19]/90 flex flex-col px-4 pt-[15vh] items-center"
          >
            <div className="w-full max-w-3xl flex justify-end mb-4">
              <motion.button
                initial={{ rotate: -90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setSearchOpen(false)}
                className="btn-icon bg-white/[0.05] border border-white/[0.1] hover:bg-white/[0.1] p-3 rounded-full"
              >
                <FiX className="text-xl" />
              </motion.button>
            </div>
            <motion.form 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1 }}
              onSubmit={handleSearch} 
              className="w-full max-w-3xl relative"
            >
              <div className="flex w-full overflow-hidden rounded-2xl bg-white shadow-2xl transition-all duration-200 shadow-orange-500/20">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-32 sm:w-40 border-r border-gray-200 bg-gray-50 px-3 py-4 text-sm font-semibold text-gray-700 outline-none shrink-0"
                  aria-label="Filter by category"
                >
                  {catsLoading && <option value="All">Loading…</option>}
                  {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="flex-1 px-5 py-4 text-lg font-medium text-gray-900 outline-none bg-white"
                  placeholder="Search products, brands and more…"
                  autoFocus
                />
                <button
                  type="submit"
                  className="flex items-center justify-center bg-gradient-to-r from-orange-500 to-orange-400 px-6 sm:px-8 text-black transition-all hover:from-orange-400 hover:to-amber-300"
                >
                  <FiSearch className="text-2xl" />
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default Navbar;
