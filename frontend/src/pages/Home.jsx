import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiTruck, FiShield, FiRotateCcw, FiZap,
  FiSmartphone, FiShoppingBag, FiHome, FiBook,
  FiStar, FiShoppingCart, FiChevronLeft, FiChevronRight,
  FiArrowRight, FiAward, FiClock, FiAlertCircle,
} from 'react-icons/fi';
import api from '../services/api';
import ProductCard from '../components/ProductCard';
import HomePromoBlocks from '../components/HomePromoBlocks';
import { PRODUCT_PLACEHOLDER } from '../constants/images';
import {
  normalizeListFromSettled,
  normalizeHomePromotionsFromSettled,
} from '../utils/normalizeApiList';
import PageWrapper from '../components/PageWrapper';
import Loader from '../components/Loader';

/* ── Fallback slides ─────────────────────────────────────── */
const FALLBACK_SLIDES = [
  {
    id: 'f1',
    gradient: 'from-orange-600 via-amber-950 to-[#080C18]',
    badge: 'New Season Sale',
    title: 'Discover Premium Electronics',
    sub: 'Up to 70% off on top brands. Free delivery on all orders above ₹499.',
    cta: 'Shop Electronics',
    to: '/products/category/Electronics',
    accent: '#ff8c00',
    glow: 'rgba(249,115,22,0.3)',
    icon: FiSmartphone,
  },
  {
    id: 'f2',
    gradient: 'from-blue-600 via-sky-950 to-[#080C18]',
    badge: 'Limited Offer',
    title: 'Fashion Forward All Season',
    sub: 'Trend-setting styles delivered to your door. Latest collection now live.',
    cta: 'Browse Fashion',
    to: '/products/category/Fashion',
    accent: '#3b82f6',
    glow: 'rgba(59,130,246,0.3)',
    icon: FiShoppingBag,
  },
  {
    id: 'f3',
    gradient: 'from-emerald-600 via-teal-950 to-[#080C18]',
    badge: 'Weekend Deals',
    title: 'Transform Your Home & Kitchen',
    sub: 'Curated picks from top sellers. Premium quality, unbeatable prices.',
    cta: 'Shop Home & Kitchen',
    to: '/products/category/Home%20%26%20Kitchen',
    accent: '#10b981',
    glow: 'rgba(16,185,129,0.3)',
    icon: FiHome,
  },
];

const FALLBACK_CATEGORIES = [
  { name: 'Electronics', icon: FiSmartphone },
  { name: 'Fashion', icon: FiShoppingBag },
  { name: 'Home & Kitchen', icon: FiHome },
  { name: 'Books', icon: FiBook },
  { name: 'Beauty', icon: FiStar },
  { name: 'Sports', icon: FiZap },
  { name: 'Grocery', icon: FiShoppingCart },
];

const FEATURES = [
  { title: 'Free Delivery', desc: 'On orders above ₹499', icon: FiTruck, color: 'from-orange-500/20 to-orange-400/5', text: 'text-orange-400', shadow: 'shadow-orange-500/10' },
  { title: 'Secure Payments', desc: '100% protected', icon: FiShield, color: 'from-blue-500/20 to-blue-400/5', text: 'text-blue-400', shadow: 'shadow-blue-500/10' },
  { title: 'Easy Returns', desc: '10-day return policy', icon: FiRotateCcw, color: 'from-purple-500/20 to-purple-400/5', text: 'text-purple-400', shadow: 'shadow-purple-500/10' },
  { title: 'Fast Shipping', desc: '2-5 business days', icon: FiZap, color: 'from-emerald-500/20 to-emerald-400/5', text: 'text-emerald-400', shadow: 'shadow-emerald-500/10' },
];

/* ── Stagger animation vars ─────────────────────────────── */
const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
};
const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } },
};

/* ── Text Animation Components ────────────────── */
function AnimatedTitle({ title }) {
  if (!title) return null;
  const words = title.split(' ');
  return (
    <motion.div initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.12 } } }} className="flex flex-wrap gap-x-3">
      {words.map((w, i) => (
        <motion.span key={i} variants={{ hidden: { opacity: 0, y: 50 }, visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] } } }} className="inline-block">
          {w}
        </motion.span>
      ))}
    </motion.div>
  );
}

function TypewriterText({ text }) {
  const [displayed, setDisplayed] = useState('');
  useEffect(() => {
    if (!text) return;
    let i = 0;
    setDisplayed('');
    const t = setInterval(() => {
      setDisplayed(text.slice(0, i + 1));
      i++;
      if (i >= text.length) clearInterval(t);
    }, 35);
    return () => clearInterval(t);
  }, [text]);
  return <span>{displayed}</span>;
}

/* ── Hero Banner Slider ─────────────────────────────────── */
function BannerSlider({ banners }) {
  const slides = banners.length > 0 ? banners : FALLBACK_SLIDES;
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(1);
  const timerRef = useRef(null);

  const go = useCallback((next) => {
    setDirection(next > current ? 1 : -1);
    setCurrent(next);
  }, [current]);

  const prev = () => go((current - 1 + slides.length) % slides.length);
  const next = () => go((current + 1) % slides.length);

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setCurrent((c) => (c + 1) % slides.length);
      setDirection(1);
    }, 6500);
    return () => clearInterval(timerRef.current);
  }, [slides.length]);

  const resetTimer = () => {
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setCurrent((c) => (c + 1) % slides.length);
      setDirection(1);
    }, 6500);
  };

  const variants = {
    enter: (d) => ({ rotateY: d > 0 ? -12 : 12, z: -100, opacity: 0 }),
    center: { rotateY: 0, z: 0, opacity: 1, transition: { duration: 0.9, ease: [0.16, 1, 0.3, 1] } },
    exit: (d) => ({ rotateY: d > 0 ? 12 : -12, z: -100, opacity: 0, transition: { duration: 0.7 } }),
  };

  const particles = useMemo(() => Array.from({ length: 15 }).map(() => ({
    top: `${Math.random() * 100}%`,
    left: `${Math.random() * 100}%`,
    size: 3 + Math.random() * 4,
    duration: 3 + Math.random() * 5,
    delay: Math.random() * 2,
  })), []);

  return (
    <section
      aria-label="Featured promotions"
      className="relative overflow-hidden rounded-[2.5rem] shadow-[0_20px_80px_rgba(0,0,0,0.8)] bg-[#080C18] border border-white/[0.04]"
      style={{ minHeight: '520px', perspective: 1200 }}
    >
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <motion.div className="absolute -top-[150px] -left-[150px] w-[500px] h-[500px] rounded-full" style={{ background: 'radial-gradient(circle, rgba(234,88,12,0.15) 0%, transparent 70%)', willChange: 'transform' }} animate={{ scale: [1, 1.2, 1], rotate: [0, 90, 0] }} transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }} />
        <motion.div className="absolute top-[10%] -right-[150px] w-[600px] h-[600px] rounded-full" style={{ background: 'radial-gradient(circle, rgba(147,51,234,0.10) 0%, transparent 70%)', willChange: 'transform' }} animate={{ scale: [1, 1.3, 1], rotate: [0, -90, 0] }} transition={{ duration: 12, repeat: Infinity, ease: "easeInOut", delay: 2 }} />
        <div className="absolute inset-0 bg-noise opacity-[0.25]" />
        {particles.map((p, i) => (
          <motion.div key={i} className="absolute rounded-full pointer-events-none" style={{ top: p.top, left: p.left, width: p.size, height: p.size, background: 'rgba(255,255,255,0.6)', willChange: 'transform' }} animate={{ y: [0, -40, 0], x: [0, 20, 0], opacity: [0.2, 0.9, 0.2] }} transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: "easeInOut" }} />
        ))}
      </div>

      <AnimatePresence initial={false} custom={direction}>
        {slides.map((slide, i) => {
          if (i !== current) return null;
          const isReal = Boolean(slide.imageUrl);
          const FallIcon = slide.icon;

          return (
            <motion.div
              key={slide._id || slide.id}
              custom={direction}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              className="absolute inset-0 w-full h-full transform-style-3d z-10"
            >
              {isReal ? (
                /* ── Real banner from API ── */
                <Link to={slide.linkUrl || '/products'} className="block w-full h-full relative group">
                  <div className="relative w-full h-full overflow-hidden" style={{ minHeight: '520px' }}>
                    <img
                      src={slide.imageUrl}
                      alt={slide.title || 'Banner'}
                      className="w-full h-full object-cover transition-transform duration-[12s] group-hover:scale-110 ease-out"
                      style={{ minHeight: '520px' }}
                      onError={(e) => { e.currentTarget.src = PRODUCT_PLACEHOLDER; e.currentTarget.onerror = null; }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#080C18] via-[#080C18]/80 to-transparent" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#080C18]/60 via-transparent to-transparent" />
                    <div className="absolute inset-0 flex items-center">
                      <div className="max-w-xl px-10 sm:px-16">
                        <motion.p
                          initial={{ opacity: 0, y: 10, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 0.2 }}
                          className="inline-flex items-center gap-2 rounded-full bg-orange-500/20 border border-orange-500/40 px-4 py-1.5 text-xs font-black text-orange-400 uppercase tracking-[0.2em] shadow-[0_0_20px_rgba(249,115,22,0.3)]"
                        >
                          <FiAward className="shrink-0 text-sm" /> Premium Selection
                        </motion.p>
                        {slide.title && (
                          <h2 className="mt-6 text-5xl md:text-7xl font-black text-white leading-[1.1] tracking-tight drop-shadow-2xl">
                            <AnimatedTitle title={slide.title} />
                          </h2>
                        )}

                        <div className="mt-6 min-h-[60px] text-lg text-slate-300 leading-relaxed font-semibold drop-shadow">
                          {slide.sub && <TypewriterText text={slide.sub} />}
                        </div>

                        {slide.product && (
                          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="mt-8 flex items-end gap-5">
                            <span className="text-4xl sm:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-emerald-300 block drop-shadow-md">
                              ₹{(slide.product.discountPrice ?? slide.product.price ?? 0).toLocaleString()}
                            </span>
                            {slide.product.promotionActive && slide.product.promotionDiscountPercent > 0 && (
                              <span className="mb-2 rounded-lg bg-red-500/20 px-3 py-1 text-sm font-black text-red-400 border border-red-500/30 block shadow-lg shadow-red-500/20">
                                {slide.product.promotionDiscountPercent}% OFF
                              </span>
                            )}
                          </motion.div>
                        )}

                        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
                          <span className="mt-10 inline-flex items-center gap-3 rounded-xl bg-gradient-to-r from-orange-500 to-amber-400 px-8 py-4 text-base font-black text-black shadow-[0_0_30px_rgba(249,115,22,0.5)] hover:shadow-[0_0_50px_rgba(249,115,22,0.8)] hover:-translate-y-1 hover:brightness-110 transition-all duration-300">
                            Explore Now <FiArrowRight className="text-xl" />
                          </span>
                        </motion.div>
                      </div>
                    </div>
                  </div>
                </Link>
              ) : (
                /* ── Fallback gradient slide ── */
                <div className={`relative w-full h-full bg-gradient-to-br ${slide.gradient} flex items-center overflow-hidden`} style={{ minHeight: '520px' }}>
                  <div
                    className="absolute inset-0 opacity-[0.05] pointer-events-none mix-blend-screen"
                    style={{
                      backgroundImage: 'radial-gradient(circle at center, white 1px, transparent 1px)',
                      backgroundSize: '40px 40px',
                    }}
                  />

                  <div className="absolute right-12 top-1/2 -translate-y-1/2 hidden md:flex items-center justify-center p-12">
                    <motion.div
                      animate={{ y: [-20, 20, -20], rotate: [-2, 2, -2] }}
                      transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
                      className="w-[340px] h-[340px] rounded-[3rem] flex items-center justify-center shadow-[0_32px_100px_rgba(0,0,0,0.8)] backdrop-blur-2xl bg-white/[0.02] border"
                      style={{
                        borderColor: `${slide.accent}30`,
                        boxShadow: `0 32px 100px ${slide.glow}, inset 0 0 40px ${slide.glow}`,
                      }}
                    >
                      {FallIcon && <FallIcon className="w-40 h-40 drop-shadow-2xl" style={{ color: slide.accent }} />}
                    </motion.div>
                  </div>

                  <div className="relative z-10 max-w-2xl px-10 sm:px-16">
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }}
                      className="inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-black uppercase tracking-[0.2em] relative overflow-hidden"
                      style={{ borderColor: `${slide.accent}50`, color: slide.accent, background: `${slide.accent}15` }}
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full animate-[shimmer_3s_infinite]" />
                      <FiAward className="shrink-0 text-sm" /> {slide.badge}
                    </motion.div>

                    <h2 className="mt-8 text-5xl md:text-7xl font-black text-white leading-[1.05] tracking-tight drop-shadow-2xl flex-wrap flex">
                      <AnimatedTitle title={slide.title} />
                    </h2>

                    <div className="mt-8 min-h-[60px] max-w-lg text-lg text-slate-300 leading-relaxed font-semibold drop-shadow">
                      <TypewriterText text={slide.sub} />
                    </div>

                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
                      <Link
                        to={slide.to}
                        className="mt-10 inline-flex items-center gap-3 rounded-xl px-10 py-4 text-base font-black text-black shadow-lg transition-all duration-300 hover:-translate-y-1 hover:brightness-110"
                        style={{
                          background: `linear-gradient(135deg, ${slide.accent}, ${slide.accent}e6)`,
                          boxShadow: `0 10px 40px ${slide.glow}`,
                        }}
                      >
                        {slide.cta} <FiArrowRight className="text-xl" />
                      </Link>
                    </motion.div>
                  </div>
                </div>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>

      {/* Controls */}
      {slides.length > 1 && (
        <>
          <button
            onClick={() => { prev(); resetTimer(); }}
            aria-label="Previous banner"
            className="absolute left-6 top-1/2 -translate-y-1/2 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-[#080C18]/40 border border-white/10 text-white backdrop-blur-xl transition-all hover:bg-white/10 hover:border-white/30 hover:scale-110 shadow-2xl"
          >
            <FiChevronLeft className="text-3xl" />
          </button>
          <button
            onClick={() => { next(); resetTimer(); }}
            aria-label="Next banner"
            className="absolute right-6 top-1/2 -translate-y-1/2 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-[#080C18]/40 border border-white/10 text-white backdrop-blur-xl transition-all hover:bg-white/10 hover:border-white/30 hover:scale-110 shadow-2xl"
          >
            <FiChevronRight className="text-3xl" />
          </button>

          <div className="absolute bottom-8 left-1/2 z-20 -translate-x-1/2 flex items-center gap-3 bg-[#080C18]/60 backdrop-blur-md px-4 py-2 rounded-full border border-white/10">
            {slides.map((_, i) => (
              <button
                key={i}
                onClick={() => { go(i); resetTimer(); }}
                aria-label={`Go to slide ${i + 1}`}
                className={`h-2 rounded-full transition-all duration-500 ease-out ${i === current
                    ? 'w-8 bg-orange-500 shadow-[0_0_15px_rgba(249,115,22,0.9)]'
                    : 'w-2.5 bg-white/30 hover:bg-white/60'
                  }`}
              />
            ))}
          </div>

          {/* Seamless Progress bar */}
          <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-[#080C18]/50 z-20">
            <motion.div
              key={current}
              className="h-full bg-gradient-to-r from-orange-500 via-amber-400 to-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.8)]"
              initial={{ width: '0%', opacity: 0 }}
              animate={{ width: '100%', opacity: 1 }}
              transition={{ width: { duration: 6.5, ease: 'linear' }, opacity: { duration: 0.4 } }}
            />
          </div>
        </>
      )}
    </section>
  );
}

/* ── Category Card ──────────────────────────────────────── */
function ShopCategoryCard({ uiCat, dbCat, to }) {
  const [imgFailed, setImgFailed] = useState(false);
  const Icon = uiCat.icon;
  const name = dbCat?.name || uiCat.name;
  const image = (dbCat?.image || '').trim();
  const showImg = Boolean(image) && !imgFailed;

  return (
    <Link
      to={to}
      className="group relative flex items-center gap-4 overflow-hidden rounded-full border border-white/[0.08] bg-[#0E1424]/80 p-2.5 pr-6 backdrop-blur-3xl transition-all duration-300 ease-out hover:-translate-y-1 hover:border-orange-500/50 hover:shadow-[0_16px_50px_rgba(249,115,22,0.25)] hover:bg-[#121826]"
    >
      <div className="bg-noise opacity-30 pointer-events-none" />
      <span className="relative z-10 flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-orange-500/20 to-[#080C18] text-orange-400 ring-1 ring-orange-500/30 transition-all duration-300 group-hover:scale-105 group-hover:from-orange-500/40 group-hover:shadow-[0_0_30px_rgba(249,115,22,0.5)]">
        {showImg ? (
          <img src={image} alt="" className="h-full w-full object-cover" onError={() => setImgFailed(true)} />
        ) : (
          <Icon className="h-7 w-7 shrink-0" aria-hidden />
        )}
      </span>
      <span className="relative z-10 whitespace-nowrap text-base font-black tracking-tight text-slate-300 transition-colors duration-300 group-hover:text-white">
        {name}
      </span>
    </Link>
  );
}

/* ── Neon Deals countdown timer ──────────────────────────────── */
function DealsTimer() {
  const [time, setTime] = useState({ h: 11, m: 59, s: 59 });
  useEffect(() => {
    const timer = setInterval(() => {
      setTime((t) => {
        let { h, m, s } = t;
        s -= 1;
        if (s < 0) { s = 59; m -= 1; }
        if (m < 0) { m = 59; h -= 1; }
        if (h < 0) { h = 23; m = 59; s = 59; }
        return { h, m, s };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const pad = (n) => String(n).padStart(2, '0');
  return (
    <div className="flex items-center gap-3 bg-[#0E1424]/80 border border-red-500/30 backdrop-blur-xl px-4 py-2 rounded-xl shadow-[0_0_20px_rgba(239,68,68,0.15)]">
      <FiClock className="text-red-500 text-lg shrink-0 animate-pulse" />
      <span className="text-xs font-bold text-red-400 uppercase tracking-widest hidden sm:inline-block">Ends In</span>
      <div className="flex items-center gap-1.5 font-mono text-base font-black text-white">
        <span className="bg-[#080C18] text-white px-2 py-1 rounded border border-white/10">{pad(time.h)}</span>
        <span className="text-red-500">:</span>
        <span className="bg-[#080C18] text-white px-2 py-1 rounded border border-white/10">{pad(time.m)}</span>
        <span className="text-red-500">:</span>
        <span className="bg-[#080C18] text-red-400 px-2 py-1 rounded border border-red-500/20">{pad(time.s)}</span>
      </div>
    </div>
  );
}

/* ── Section Header ───────────────────────────────────── */
function SectionHeader({ title, icon: Icon, rightNode, highlight, glowColor }) {
  return (
    <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <motion.h2
        initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true }} transition={{ duration: 0.5, ease: 'easeOut' }}
        className="flex items-center gap-4 text-3xl md:text-4xl font-black tracking-tight text-white drop-shadow-xl"
      >
        {Icon && (
          <div className="relative">
            <div className={`absolute inset-0 blur-xl opacity-50 ${glowColor}`} />
            <Icon className="relative z-10" />
          </div>
        )}
        <span className="bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
          {title.split(highlight)[0]}
          <span className={`bg-clip-text text-transparent bg-gradient-to-r ${highlight.color}`}>{highlight.text}</span>
          {title.split(highlight.text)[1]}
        </span>
        <div className={`h-1 w-16 rounded-full bg-gradient-to-r ${highlight.color} hidden sm:block shadow-[0_0_10px_${glowColor}]`} />
      </motion.h2>
      {rightNode && (
        <div className="flex shrink-0 items-center justify-end">
          {rightNode}
        </div>
      )}
    </div>
  );
}

/* ── Section skeleton ───────────────────────────────────── */
function SectionSkeleton({ count = 4 }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4 w-full">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="h-80 rounded-[24px] skeleton" />
      ))}
    </div>
  );
}

/* ── Empty state bg-[#0E1424]─────────────────────────── */
function SectionEmpty({ children }) {
  return (
    <div className="col-span-full rounded-3xl border border-dashed border-white/[0.1] bg-[#0E1424]/50 backdrop-blur-md px-4 py-16 text-center shadow-xl">
      <p className="text-base font-semibold text-slate-400">{children}</p>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   MAIN HOME COMPONENT
   ───────────────────────────────────────────────────────── */
function Home() {
  const [banners, setBanners] = useState([]);
  const [adminAds, setAdminAds] = useState([]);
  const [inventoryPromotions, setInventoryPromotions] = useState([]);
  const [trending, setTrending] = useState([]);
  const [deals, setDeals] = useState([]);
  const [latestProducts, setLatestProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [homeFetchError, setHomeFetchError] = useState(false);
  const [err, setErr] = useState({ homePromo: false, trending: false, deals: false, latest: false });

  useEffect(() => {
    let cancelled = false;
    let guard;

    const safe = (list) => (Array.isArray(list) ? list : []).filter((p) => p && (p._id || p.id));

    (async () => {
      try {
        setLoading(true);
        guard = setTimeout(() => { if (!cancelled) setLoading(false); }, 15000);

        const [homePromoRes, trendingRes, dealsRes, latestRes] = await Promise.allSettled([
          api.get('/products/home-promotions?limitAdmin=8&limitInventory=8', { timeout: 12000 }),
          api.get('/products/trending?limit=8', { timeout: 12000 }),
          api.get('/products/deals?limit=8', { timeout: 12000 }),
          api.get('/products?limit=12&sort=-createdAt', { timeout: 12000 }),
        ]);
        if (cancelled) return;

        const promo = normalizeHomePromotionsFromSettled(homePromoRes);
        setAdminAds(safe(promo.adminAds));
        setInventoryPromotions(safe(promo.inventoryPromotions));
        setTrending(safe(normalizeListFromSettled(trendingRes)));
        setDeals(safe(normalizeListFromSettled(dealsRes)));
        setLatestProducts(safe(normalizeListFromSettled(latestRes)));
        setErr({
          homePromo: homePromoRes.status === 'rejected',
          trending: trendingRes.status === 'rejected',
          deals: dealsRes.status === 'rejected',
          latest: latestRes.status === 'rejected',
        });
        setHomeFetchError(
          homePromoRes.status === 'rejected' &&
          trendingRes.status === 'rejected' &&
          dealsRes.status === 'rejected' &&
          latestRes.status === 'rejected'
        );
      } catch (e) {
        if (!cancelled) console.error('Home fetch error:', e);
      } finally {
        clearTimeout(guard);
        if (!cancelled) setLoading(false);
      }
    })();

    /* Banners */
    (async () => {
      try {
        const { data } = await api.get('/banners', { timeout: 10000 });
        if (cancelled) return;
        const raw = Array.isArray(data?.data) ? data.data : [];
        const activeBanners = raw.filter((b) => b.isActive !== false);

        const enrichedBanners = await Promise.all(activeBanners.map(async (b) => {
          const match = b.linkUrl?.match(/\/product\/([a-zA-Z0-9_-]+)/);
          if (match && match[1]) {
            try {
              const pData = await api.get(`/products/${match[1]}`, { timeout: 5000 });
              const p = pData.data?.data || pData.data?.product;
              if (p) return { ...b, product: p, title: p.title || b.title };
            } catch { /* ignore inner error */ }
          }
          return b;
        }));

        if (!cancelled) setBanners(enrichedBanners);
      } catch { if (!cancelled) setBanners([]); }
    })();

    /* Categories */
    (async () => {
      try {
        const res = await api.get('/categories');
        if (cancelled) return;
        const rows = res.data?.categories || res.data?.data || [];
        setCategories(Array.isArray(rows) ? rows : []);
        setCategoriesLoading(false);
      } catch { if (!cancelled) { setCategories([]); setCategoriesLoading(false); } }
    })();

    return () => { cancelled = true; clearTimeout(guard); };
  }, []);

  if (loading || categoriesLoading) {
    return <Loader />;
  }

  return (
    <PageWrapper>
      <div className="space-y-16 pb-16">
      
      {homeFetchError && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-6 py-4 text-sm font-bold text-red-400 shadow-[0_0_20px_rgba(239,68,68,0.15)] backdrop-blur-md flex items-center gap-3">
          <FiAlertCircle className="w-6 h-6" /> System experiencing heavy load. Displaying cached marketplace data.
        </div>
      )}

      {/* ── 1. Hero Banner Slider ── */}
      <BannerSlider banners={banners} />

      {/* ── 2. Feature Highlights (Glass Blocks) ── */}
      <motion.section
        variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }}
        className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4" aria-label="Key features"
      >
        {FEATURES.map((f) => (
          <motion.div
            key={f.title} variants={fadeUp} whileHover={{ y: -6, scale: 1.02 }}
            className={`group relative flex items-center gap-5 overflow-hidden rounded-[24px] border border-white/[0.06] bg-[#0E1424]/60 p-5 backdrop-blur-3xl transition-all duration-300 shadow-xl hover:border-white/20 hover:shadow-[0_24px_60px_rgba(0,0,0,0.5)]`}
          >
            <div className={`absolute -inset-1 bg-gradient-to-r ${f.color} opacity-0 group-hover:opacity-20 blur-xl transition-opacity duration-500`} />
            <div className={`relative z-10 flex h-16 w-16 shrink-0 items-center justify-center rounded-[18px] bg-[#080C18] border border-white/5 shadow-inner transition-transform duration-500 group-hover:scale-110 group-hover:shadow-[0_0_20px_rgba(255,255,255,0.05)]`}>
               <div className={`absolute inset-0 bg-gradient-to-br ${f.color} opacity-20 rounded-[18px]`} />
               <f.icon className={`text-[28px] drop-shadow-md ${f.text}`} />
            </div>
            <div className="relative z-10">
              <p className="text-base font-black text-white tracking-wide">{f.title}</p>
              <p className="mt-1 text-sm font-semibold text-slate-400">{f.desc}</p>
            </div>
          </motion.div>
        ))}
      </motion.section>

      {/* ── 3. Shop by Category ── */}
      <section aria-labelledby="category-heading">
        <SectionHeader 
          title="Explore Categories"
          highlight={{ text: 'Categories', color: 'from-orange-400 to-amber-300'}}
          glowColor="bg-orange-500/20"
        />
        <div className="flex gap-4 overflow-x-auto no-scrollbar pb-6 pt-2 sm:grid sm:grid-cols-4 lg:grid-cols-7 sm:overflow-visible">
          {categoriesLoading
            ? Array.from({ length: 7 }).map((_, i) => <div key={i} className="h-32 w-32 shrink-0 rounded-full skeleton sm:w-auto" />)
            : (categories.length ? categories : FALLBACK_CATEGORIES).map((rawCat, idx) => {
              const uiCat = categories.length
                ? { name: rawCat?.name || `Cat ${idx + 1}`, icon: FALLBACK_CATEGORIES[idx % FALLBACK_CATEGORIES.length].icon }
                : rawCat;
              const dbCat = categories.length ? rawCat : undefined;
              const name = uiCat.name;
              const to = `/products/category/${encodeURIComponent(name)}`;
              return (
                <motion.div
                  key={dbCat?._id || `${uiCat.name}-${idx}`}
                  initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ delay: idx * 0.05, duration: 0.5, ease: 'easeOut' }}
                  className="shrink-0 sm:shrink"
                >
                  <ShopCategoryCard uiCat={uiCat} dbCat={dbCat} to={to} />
                </motion.div>
              );
            })}
        </div>
      </section>

      {/* ── 4. Promo Blocks ── */}
      <HomePromoBlocks
        adminAds={adminAds}
        inventoryPromotions={inventoryPromotions}
        loading={loading}
        error={!loading && err.homePromo}
      />

      {/* ── 5. Trending ── */}
      <section aria-labelledby="trending-heading">
         <SectionHeader 
          title="Trending Now"
          highlight={{ text: 'Trending', color: 'from-blue-400 to-indigo-300'}}
          glowColor="bg-blue-500/20"
          icon={FiZap}
          rightNode={
            <Link to="/products" className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#0E1424]/60 px-5 py-2.5 text-sm font-bold text-white transition-all hover:bg-white/10 hover:border-white/20 hover:scale-105 shadow-md">
              See all <FiArrowRight className="text-orange-400" />
            </Link>
          }
        />
        <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.1 }} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {loading && <SectionSkeleton />}
          {!loading && err.trending && <SectionEmpty>Could not load trending products.</SectionEmpty>}
          {!loading && !err.trending && trending.map((p) => (
             <motion.div key={String(p._id ?? p.id)} variants={fadeUp} className="h-full">
               <ProductCard product={p} variant="home" />
             </motion.div>
          ))}
          {!loading && !err.trending && trending.length === 0 && <SectionEmpty>No trending products right now.</SectionEmpty>}
        </motion.div>
      </section>

      {/* ── 6. Deals of the Day ── */}
      <section aria-labelledby="deals-heading">
        <SectionHeader 
          title="Flash Deals"
          highlight={{ text: 'Flash', color: 'from-red-400 to-orange-400'}}
          glowColor="bg-red-500/20"
          rightNode={
            <div className="flex items-center gap-4 flex-wrap justify-end">
              {!loading && <DealsTimer />}
              <Link to="/products?sort=-createdAt&hasDiscount=true" className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#0E1424]/60 px-5 py-2.5 text-sm font-bold text-white transition-all hover:bg-white/10 hover:border-white/20 hover:scale-105 shadow-md">
                View deals <FiArrowRight className="text-red-400" />
              </Link>
            </div>
          }
        />
        <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.1 }} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {loading && <SectionSkeleton />}
          {!loading && err.deals && <SectionEmpty>Could not load deals.</SectionEmpty>}
          {!loading && !err.deals && deals.map((p) => (
            <motion.div key={String(p._id ?? p.id)} variants={fadeUp} className="h-full">
              <ProductCard product={p} variant="home" />
            </motion.div>
          ))}
          {!loading && !err.deals && deals.length === 0 && <SectionEmpty>No active deals right now — check back soon!</SectionEmpty>}
        </motion.div>
      </section>

      {/* ── 7. Latest Arrivals ── */}
      <section aria-labelledby="latest-heading">
        <SectionHeader 
          title="Latest Arrivals"
          highlight={{ text: 'Latest', color: 'from-emerald-400 to-teal-300'}}
          glowColor="bg-emerald-500/20"
          rightNode={
            <Link to="/products?sort=-createdAt" className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#0E1424]/60 px-5 py-2.5 text-sm font-bold text-white transition-all hover:bg-white/10 hover:border-white/20 hover:scale-105 shadow-md">
              View latest <FiArrowRight className="text-emerald-400" />
            </Link>
          }
        />
        <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.1 }} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {loading && <SectionSkeleton />}
          {!loading && err.latest && <SectionEmpty>Could not load products.</SectionEmpty>}
          {!loading && !err.latest && latestProducts.map((p) => (
             <motion.div key={String(p._id ?? p.id)} variants={fadeUp} className="h-full">
               <ProductCard product={p} variant="home" />
             </motion.div>
          ))}
          {!loading && !err.latest && latestProducts.length === 0 && <SectionEmpty>No new products listed yet.</SectionEmpty>}
        </motion.div>
      </section>
      </div>
    </PageWrapper>
  );
}

export default Home;
