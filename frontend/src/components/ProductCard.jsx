import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useMotionValue, useMotionTemplate, useSpring } from 'framer-motion';
import { useDispatch, useSelector } from 'react-redux';
import { addToCart } from '../redux/slices/cartSlice';
import { addToWishlist, removeFromWishlist } from '../redux/slices/wishlistSlice';
import { PRODUCT_PLACEHOLDER } from '../constants/images';
import { FiHeart, FiShoppingCart, FiEye, FiStar, FiZap, FiCheck } from 'react-icons/fi';

/* ── Skeleton loader version (Req 6) ───────────────────── */
export function ProductCardSkeleton() {
  return (
    <div className="relative flex flex-col h-full min-h-[380px] overflow-hidden rounded-[24px] bg-[#0B0F19] border border-white/[0.05]">
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.03] to-transparent -translate-x-full animate-[shimmer_1.5s_infinite]" />
      <div className="relative z-10 flex flex-1 flex-col p-2">
        <div className="h-[210px] w-full rounded-[18px] bg-white/[0.04] animate-pulse" />
        <div className="flex flex-1 flex-col gap-2 px-3 pt-4 pb-2">
          <div className="h-2.5 w-16 bg-white/[0.05] rounded animate-pulse" />
          <div className="h-4 w-full bg-white/[0.05] rounded animate-pulse" />
          <div className="h-4 w-2/3 bg-white/[0.05] rounded animate-pulse" />
          <div className="mt-auto flex items-end gap-2 pt-3">
            <div className="h-6 w-20 bg-white/[0.05] rounded animate-pulse" />
          </div>
        </div>
        <div className="mt-2 px-2 pb-2">
          <div className="h-11 w-full bg-white/[0.05] rounded-[14px] animate-pulse" />
        </div>
      </div>
    </div>
  );
}

/* ── Star rating ─────────────────────────────────────────── */
function StarRating({ value = 0, count = 0 }) {
  const stars = Math.round(Math.max(0, Math.min(5, value)));
  return (
    <div className="flex items-center gap-1.5 mt-1">
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((s) => (
          <FiStar
            key={s}
            className={`h-3 w-3 ${s <= stars ? 'fill-orange-400 stroke-orange-400 drop-shadow-[0_0_6px_rgba(251,146,60,0.6)]' : 'stroke-white/10'
              }`}
          />
        ))}
      </div>
      {count > 0 && <span className="text-[11px] font-medium text-slate-400">({count})</span>}
    </div>
  );
}

/* ── Discount badge (Req 5) ─────────────────────────────── */
function DiscountBadge({ price, discountPrice }) {
  if (!discountPrice || discountPrice >= price) return null;
  const pct = Math.round(((price - discountPrice) / price) * 100);
  
  const isHighDiscount = pct > 30;

  return (
    <motion.div 
      className="absolute left-3 top-3 z-30 flex items-center gap-1 rounded-full bg-red-500/90 px-2.5 py-1 text-[10px] font-bold text-white border border-red-400/50 backdrop-blur-md"
      animate={isHighDiscount ? {
        boxShadow: [
          '0 0 0px rgba(239,68,68,0)', 
          '0 0 15px rgba(239,68,68,0.8)', 
          '0 0 0px rgba(239,68,68,0)'
        ]
      } : {}}
      transition={isHighDiscount ? { duration: 1.5, repeat: Infinity } : {}}
    >
      <FiZap className="h-2.5 w-2.5 fill-white" />
      -{pct}%
    </motion.div>
  );
}

/* ── Main card ─────────────────────────────────────────── */
function ProductCard({ product, variant = 'default' }) {
  const dispatch = useDispatch();
  const [cartAnim, setCartAnim] = useState(false);
  const [loadingCart, setLoadingCart] = useState(false);
  const [hovering, setHovering] = useState(false);

  // Spotlight & 3D Tilt (Req 1)
  const cardRef = useRef(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  
  const rotateX = useSpring(0, { stiffness: 400, damping: 30 });
  const rotateY = useSpring(0, { stiffness: 400, damping: 30 });

  function handleMouseMove({ currentTarget, clientX, clientY }) {
    const { left, top, width, height } = currentTarget.getBoundingClientRect();
    const x = clientX - left;
    const y = clientY - top;
    
    mouseX.set(x);
    mouseY.set(y);

    // Calculate rotation limits (-12deg to 12deg)
    const rX = ((y / height) - 0.5) * -24;
    const rY = ((x / width) - 0.5) * 24;
    
    rotateX.set(rX);
    rotateY.set(rY);
  }

  function handleMouseLeave() {
    setHovering(false);
    rotateX.set(0);
    rotateY.set(0);
  }

  const productId = product?._id ?? product?.id;
  if (!product || !productId) return null;

  /* eslint-disable-next-line react-hooks/rules-of-hooks */
  const wishlistIds = useSelector((s) => s.wishlist?.productIds || []);
  const isWishlisted = wishlistIds.some((id) => id?.toString() === productId?.toString());

  const price = product.discountPrice ?? product.price ?? 0;
  const original = product.discountPrice && product.discountPrice < product.price ? product.price : null;
  const imgSrc = product.images?.[0]?.url || PRODUCT_PLACEHOLDER;
  const category = (typeof product.category === 'object' ? product.category?.name : product.category) || 'Product';
  const isNew = product.isNew || (product.createdAt && Date.now() - new Date(product.createdAt).getTime() < 7 * 24 * 3600 * 1000);

  const toggleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isWishlisted) dispatch(removeFromWishlist({ productId }));
    else dispatch(addToWishlist({ productId }));
  };

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setLoadingCart(true);
    // Fake a small delay for API feedback visual
    await new Promise(r => setTimeout(r, 600));
    dispatch(addToCart({ productId, quantity: 1 }));
    setLoadingCart(false);
    setCartAnim(true);
    setTimeout(() => setCartAnim(false), 1500); // Req 3 reverts after 1.5s
  };

  const actionContainerVars = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.05 } }
  };
  const actionItemVars = {
    hidden: { opacity: 0, y: 16 },
    visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 400, damping: 25 } }
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={handleMouseLeave}
      style={{ rotateX, rotateY, transformPerspective: 1200 }} // Req 1
      className="group relative flex h-full flex-col overflow-hidden rounded-[24px] bg-[#0B0F19] transition-shadow duration-500 hover:shadow-[0_20px_40px_rgba(0,0,0,0.6)]"
    >
      {/* Spotlight Border Glow */}
      <motion.div
        className="pointer-events-none absolute -inset-px rounded-[24px] opacity-0 transition duration-500 group-hover:opacity-100 z-10"
        style={{
          background: useMotionTemplate`
            radial-gradient(
              400px circle at ${mouseX}px ${mouseY}px,
              rgba(249, 115, 22, 0.4),
              transparent 80%
            )
          `,
        }}
      />

      {/* Inner noise & glass container */}
      <div className="absolute inset-[1px] rounded-[23px] bg-[#0E1424]/90 backdrop-blur-3xl z-0 pointer-events-none" />
      <div className="bg-noise rounded-[23px] pointer-events-none" />

      {/* Content wrapper */}
      <div className="relative z-20 flex flex-1 flex-col p-2">
        {/* ── Image area ── */}
        <div className="relative flex items-center justify-center overflow-hidden rounded-[18px] bg-white/5" style={{ height: 210 }}>
          <motion.img
            src={imgSrc}
            alt={product.title || 'Product'}
            className="z-10 max-h-[85%] max-w-[85%] object-contain drop-shadow-[0_10px_30px_rgba(0,0,0,0.6)]"
            animate={{ scale: hovering ? 1.08 : 1 }} // Req 4
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            loading="lazy"
            onError={(e) => { e.target.src = PRODUCT_PLACEHOLDER; e.target.onerror = null; }}
          />

          <DiscountBadge price={product.price} discountPrice={product.discountPrice} />
          {isNew && !product.discountPrice && (
            <div className="absolute left-3 top-3 z-30 flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-1 text-[10px] font-bold text-emerald-400 border border-emerald-500/30 backdrop-blur-md shadow-lg">
              NEW
            </div>
          )}
          {product.promotionActive && (
            <div className="absolute left-3 top-3 z-30 flex items-center gap-1 rounded-full bg-orange-500/20 px-2.5 py-1 text-[10px] font-bold text-orange-400 border border-orange-500/30 backdrop-blur-md shadow-lg">
              {product.promotionLabel || 'Sponsored'}
            </div>
          )}

          {/* Mask to capture link clicks but leave actions clickable */}
          <Link to={`/product/${productId}`} className="absolute inset-0 z-20" />

          {/* Quick Actions (Req 2) */}
          <AnimatePresence>
            {hovering && (
              <motion.div
                variants={actionContainerVars}
                initial="hidden" animate="visible" exit="hidden"
                className="absolute inset-x-0 bottom-4 z-40 flex justify-center gap-2 px-4"
              >
                <motion.button
                  variants={actionItemVars}
                  onClick={toggleWishlist}
                  className={`flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-xl shadow-2xl transition hover:scale-110 ${isWishlisted
                      ? 'bg-rose-500/20 text-rose-400 border border-rose-500/50'
                      : 'bg-black/60 text-white/90 border border-white/20 hover:bg-black/80'
                    }`}
                >
                  <FiHeart className={`h-4 w-4 ${isWishlisted ? 'fill-rose-400' : ''}`} />
                </motion.button>
                <motion.button
                  variants={actionItemVars}
                  onClick={(e) => { e.preventDefault(); /* open quick view modal logic */ }}
                  className="flex h-10 flex-1 items-center justify-center gap-2 rounded-full border border-white/20 bg-black/60 px-4 text-xs font-bold text-white backdrop-blur-xl shadow-2xl transition hover:bg-black/80 hover:scale-[1.03]"
                >
                  <FiEye /> Quick View
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ── Text Content ── */}
        <Link to={`/product/${productId}`} className="flex flex-1 flex-col gap-1 px-3 pt-4 pb-2 z-20">
          <span className="text-[10px] font-black uppercase tracking-widest text-orange-500 drop-shadow-md">
            {category}
          </span>
          <h3 className="line-clamp-2 text-sm font-semibold leading-relaxed text-slate-100 group-hover:text-white transition-colors">
            {product.title || 'Premium Product'}
          </h3>
          <StarRating value={product.ratingsAverage || 0} count={product.ratingsQuantity || 0} />

          <div className="mt-auto flex items-end gap-2 pt-3">
            <span className="text-xl font-bold tracking-tight text-white drop-shadow-md">
              ₹{Number(price).toLocaleString()}
            </span>
            {original && (
              <span className="mb-0.5 text-xs font-medium text-white/40 line-through">
                ₹{Number(original).toLocaleString()}
              </span>
            )}
          </div>
        </Link>

        {/* ── Add to Cart (Req 3) ── */}
        <div className="mt-2 px-2 pb-2 z-20">
          <button
            disabled={loadingCart || cartAnim}
            onClick={handleAddToCart}
            className={`group/btn relative w-full overflow-hidden rounded-[14px] px-4 py-3 text-sm font-bold transition-all duration-300 ${
              cartAnim 
                ? 'bg-emerald-500 text-white shadow-[0_0_20px_rgba(16,185,129,0.3)]' 
                : 'bg-white/[0.04] border border-white/[0.08] text-white/90 hover:bg-gradient-to-r hover:from-orange-500 hover:to-orange-400 hover:border-transparent hover:text-black hover:shadow-[0_0_20px_rgba(249,115,22,0.4)]'
            }`}
          >
            <AnimatePresence mode="wait">
              {loadingCart ? (
                <motion.span
                   key="loading"
                   initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                   className="flex items-center justify-center gap-2"
                >
                  <span className="h-4 w-4 rounded-full border-2 border-white/20 border-t-white animate-spin" />
                  Adding...
                </motion.span>
              ) : cartAnim ? (
                <motion.span
                  key="added"
                  initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                  className="flex items-center justify-center gap-2 drop-shadow-md"
                >
                  <FiCheck className="text-lg" /> Added
                </motion.span>
              ) : (
                <motion.span
                  key="add"
                  initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }}
                  className="flex items-center justify-center gap-2 drop-shadow-md transition-transform group-hover/btn:scale-105"
                >
                  <FiShoppingCart className="h-4 w-4" /> Add to Cart
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export default ProductCard;
