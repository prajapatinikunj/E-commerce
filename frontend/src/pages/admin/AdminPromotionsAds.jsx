import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  FiImage, FiToggleLeft, FiToggleRight, FiEye, FiZap, FiCheck, FiPackage, FiPlus
} from 'react-icons/fi';
import api from '../../services/api';
import { PRODUCT_PLACEHOLDER } from '../../constants/images';

const fade = {
  hidden:  { opacity: 0, y: 12 },
  visible: (i) => ({ opacity: 1, y: 0, transition: { delay: i * 0.05, duration: 0.4, ease: [0.16, 1, 0.3, 1] } }),
};

/* ── Product row for banner tagging ─────────────────────── */
function ProductBannerRow({ product, bannerMap, onToggle }) {
  const existingBanner = bannerMap[product._id];
  const isPromoted = Boolean(existingBanner && existingBanner.isActive);
  const isInactiveBanner = Boolean(existingBanner && !existingBanner.isActive);

  const price = product.discountPrice ?? product.price ?? 0;
  const image = product.images?.[0]?.url || PRODUCT_PLACEHOLDER;

  return (
    <motion.div
      layout
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border p-3 transition-colors ${
        isPromoted
          ? 'bg-orange-500/10 border-orange-500/30 shadow-[0_0_15px_rgba(249,115,22,0.1)]'
          : 'bg-[#0E1424] border-white/[0.05] hover:border-white/[0.15]'
      }`}
    >
      <div className="flex flex-1 items-center gap-4 min-w-0">
        <div className="h-14 w-14 shrink-0 rounded-lg bg-white overflow-hidden p-1 shadow-inner">
          <img
            src={image} alt={product.title}
            className="w-full h-full object-contain mix-blend-multiply"
          />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold text-white truncate">{product.title}</h3>
          <div className="mt-1 flex items-center gap-3 text-xs">
            <span className="font-bold text-emerald-400">₹{price.toLocaleString()}</span>
            <span className="text-slate-500 truncate">{product.category?.name || product.category || 'Category'}</span>
            {isPromoted && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded bg-orange-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-orange-400">
                <FiZap /> Promoted
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-end gap-3 sm:w-[220px]">
        {/* Order input (if promoted or inactive) */}
        {(isPromoted || isInactiveBanner) && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Order:</span>
            <input
              type="number" min={0} max={99}
              value={existingBanner?.order ?? 0}
              onBlur={(e) => {
                const newOrder = Number(e.target.value);
                if (newOrder !== existingBanner.order) {
                  onToggle(product, true, newOrder);
                }
              }}
              onChange={() => {}} // Controlled by blur in this simple implementation
              title="Lower number = shows first"
              className="w-12 rounded border border-white/[0.1] bg-black/40 px-2 py-1 text-xs text-white text-center outline-none focus:border-orange-500"
            />
          </div>
        )}

        {/* Toggle Button */}
        <motion.button
          whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
          onClick={() => onToggle(product, !isPromoted, existingBanner?.order || 0)}
          className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-bold transition-all shadow-sm ${
            isPromoted
              ? 'bg-orange-500 text-black shadow-orange-500/20'
              : 'bg-white/[0.05] text-slate-300 border border-white/[0.08] hover:bg-white/[0.1] hover:text-white'
          }`}
        >
          {isPromoted ? (
            <><FiCheck className="text-black" /> Promoted</>
          ) : (
            <><FiPlus /> Promote to Banner</>
          )}
        </motion.button>
      </div>
    </motion.div>
  );
}

/* ── Main component ─────────────────────────────────────── */
function AdminPromotionsAds() {
  const [products,  setProducts]  = useState([]);
  const [banners,   setBanners]   = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [filter,    setFilter]    = useState('all'); // 'all' | 'promoted'

  // Load everything
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        // Fetch all products (using public endpoint if admin fails, to ensure we get a list)
        const prodPromise = api.get('/admin/products').catch(() => api.get('/products?limit=100'));
        const banPromise  = api.get('/banners').catch(() => ({ data: { data: [] } }));
        
        const [prodRes, banRes] = await Promise.all([prodPromise, banPromise]);
        if (!mounted) return;

        const pData = prodRes.data?.data || prodRes.data?.products || [];
        const bData = Array.isArray(banRes.data?.data) ? banRes.data.data : [];

        setProducts(pData);
        setBanners(bData);
      } catch (err) {
        toast.error('Failed to load data');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  // Map product ID to its corresponding Banner (based on linkUrl matching /product/ID)
  const bannerMap = {};
  banners.forEach((b) => {
    const match = b.linkUrl?.match(/\/product\/([a-zA-Z0-9_-]+)/);
    if (match && match[1]) {
      bannerMap[match[1]] = b;
    }
  });

  const handleTogglePromote = async (product, activate, updatedOrder) => {
    const existing = bannerMap[product._id];
    
    // Opt 1: Update existing banner to turn it on/off or change order
    if (existing) {
      const updatedBanner = { ...existing, isActive: activate, order: updatedOrder };
      // Optimistic
      setBanners((prev) => prev.map((b) => b._id === existing._id ? updatedBanner : b));
      try {
        await api.put(`/banners/${existing._id}`, updatedBanner);
        if (activate) toast.success(`${product.title} banner activated`);
        else toast.success(`${product.title} banner deactivated`);
      } catch {
        toast.error('Failed to update banner');
        setBanners((prev) => prev.map((b) => b._id === existing._id ? existing : b));
      }
    } 
    // Opt 2: Create new banner pointing to this product
    else if (activate) {
      const payload = {
        title: product.title,
        imageUrl: product.images?.[0]?.url || PRODUCT_PLACEHOLDER,
        linkUrl: `/product/${product._id}`,
        isActive: true,
        order: updatedOrder || 0
      };
      
      // Optimistic
      const tempId = `temp_${Date.now()}`;
      setBanners((prev) => [...prev, { ...payload, _id: tempId }]);
      try {
        const { data } = await api.post('/banners', payload);
        const saved = data?.data || data?.banner;
        setBanners((prev) => prev.map((b) => b._id === tempId ? (saved || { ...payload, _id: tempId }) : b));
        toast.success(`${product.title} added to banners`);
      } catch {
        toast.error('Failed to create banner');
        setBanners((prev) => prev.filter((b) => b._id !== tempId));
      }
    }
  };

  const activeCount = banners.filter((b) => b.isActive).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <FiZap className="text-orange-400" /> Dynamic Banners
          </h1>
          <p className="mt-1 text-sm text-slate-400">Select products below to instantly feature them on the homepage carousel.</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${filter === 'all' ? 'bg-orange-500 text-black' : 'bg-white/[0.05] text-slate-400 hover:text-white'}`}
          >
            All Products
          </button>
          <button 
            onClick={() => setFilter('promoted')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${filter === 'promoted' ? 'bg-orange-500 text-black' : 'bg-white/[0.05] text-slate-400 hover:text-white'}`}
          >
            Promoted ({activeCount})
          </button>
        </div>
      </div>

      {/* Preview note */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-blue-500/20 bg-blue-500/5 px-4 py-3">
        <FiEye className="text-blue-400 shrink-0" />
        <p className="text-xs text-slate-400 flex-1">
          Products tagged as <strong>Promoted</strong> will automatically appear in the home page cinematic hero slider. You can set the display order; lower values show first.
        </p>
        <a href="/home" target="_blank" rel="noreferrer" className="shrink-0 text-xs font-bold text-blue-400 hover:underline">
          Preview Homepage &rarr;
        </a>
      </div>

      {/* Product List */}
      <div className="rounded-2xl border border-white/[0.05] bg-[#0B0F19]/60 backdrop-blur-md overflow-hidden">
        <div className="border-b border-white/[0.05] bg-white/[0.02] px-5 py-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
            <FiPackage /> Select Products to Promote
          </h2>
        </div>
        
        <div className="p-4 space-y-2">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-20 skeleton rounded-xl" />)
          ) : (
            <AnimatePresence>
              {products
                .filter((p) => filter === 'all' || bannerMap[p._id]?.isActive)
                .map((product, i) => (
                  <motion.div key={product._id} custom={i} variants={fade} initial="hidden" animate="visible" layout>
                    <ProductBannerRow 
                      product={product} 
                      bannerMap={bannerMap} 
                      onToggle={handleTogglePromote} 
                    />
                  </motion.div>
                ))}
              {products.length === 0 && (
                <div className="py-10 text-center text-slate-500">
                  <FiPackage className="mx-auto h-8 w-8 mb-2 opacity-50" />
                  <p>No products found to promote.</p>
                </div>
              )}
            </AnimatePresence>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminPromotionsAds;
