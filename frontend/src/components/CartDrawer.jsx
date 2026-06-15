import React, { useEffect, useRef, forwardRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { fetchCart, updateCartItem, removeFromCart } from '../redux/slices/cartSlice';
import { closeCartDrawer } from '../redux/slices/uiSlice';
import { PRODUCT_PLACEHOLDER } from '../constants/images';
import {
  FiX, FiShoppingBag, FiMinus, FiPlus, FiTrash2, FiArrowRight, FiPackage,
} from 'react-icons/fi';

/* ── Quantity stepper ─────────────────────────────────────── */
function QtyButton({ onClick, disabled, children }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.88 }}
      onClick={onClick}
      disabled={disabled}
      className={`flex h-7 w-7 items-center justify-center rounded-full border text-xs font-bold transition-all duration-200
        ${disabled
          ? 'border-white/[0.06] text-white/20 cursor-not-allowed'
          : 'border-white/[0.12] bg-white/[0.04] text-white/70 hover:border-orange-500/50 hover:bg-orange-500/10 hover:text-orange-400'
        }`}
    >
      {children}
    </motion.button>
  );
}

/* ── Empty state ──────────────────────────────────────────── */
function EmptyCart({ onClose }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
      className="flex flex-1 flex-col items-center justify-center gap-5 px-6 py-16 text-center"
    >
      <div className="flex h-24 w-24 items-center justify-center rounded-full bg-white/[0.03] border border-white/[0.08] shadow-inner">
        <FiPackage className="h-10 w-10 text-white/20" />
      </div>
      <div>
        <p className="text-lg font-bold text-white/80">Your cart is empty</p>
        <p className="mt-1 text-sm text-white/40">Add items to get started</p>
      </div>
      <motion.button
        whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
        onClick={onClose}
        className="mt-2 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 to-orange-400 px-6 py-2.5 text-sm font-bold text-black shadow-[0_0_20px_rgba(249,115,22,0.35)] transition-all hover:shadow-[0_0_30px_rgba(249,115,22,0.55)]"
      >
        Start Shopping <FiArrowRight />
      </motion.button>
    </motion.div>
  );
}

/* ── Single cart item ─────────────────────────────────────── */
const CartItem = forwardRef(({ item, onQtyChange, onRemove }, ref) => {
  const itemTotal = (item.price * item.quantity).toLocaleString();

  return (
    <motion.div
      ref={ref}
      layout
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20, height: 0, marginBottom: 0 }}
      transition={{ type: 'spring', damping: 25, stiffness: 300 }}
      className="group relative flex gap-4 overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3 backdrop-blur-sm transition-all duration-300 hover:border-white/[0.12] hover:bg-white/[0.05]"
    >
      {/* Shine sweep */}
      <div className="pointer-events-none absolute inset-0 -translate-x-full skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/[0.03] to-transparent transition-transform duration-700 group-hover:translate-x-full" />

      {/* Product image */}
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-white/[0.04] border border-white/[0.06]">
        <img
          src={item.image || PRODUCT_PLACEHOLDER}
          alt={item.name}
          className="h-full w-full object-contain p-1.5 transition-transform duration-500 group-hover:scale-110"
          loading="lazy"
          onError={(e) => { e.target.src = PRODUCT_PLACEHOLDER; e.target.onerror = null; }}
        />
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col justify-between min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className="line-clamp-2 text-sm font-semibold leading-snug text-white/90">{item.name}</p>
          <motion.button
            type="button"
            whileHover={{ scale: 1.15, rotate: 10 }}
            whileTap={{ scale: 0.85 }}
            onClick={() => onRemove(item._id)}
            className="ml-1 mt-0.5 shrink-0 rounded-full p-1 text-white/25 transition-colors hover:bg-rose-500/10 hover:text-rose-400"
          >
            <FiTrash2 className="h-3.5 w-3.5" />
          </motion.button>
        </div>

        <div className="mt-2 flex items-center justify-between gap-2">
          {/* Qty stepper */}
          <div className="flex items-center gap-2">
            <QtyButton disabled={item.quantity <= 1} onClick={() => onQtyChange(item._id, item.quantity - 1)}>
              <FiMinus className="h-3 w-3" />
            </QtyButton>
            <motion.span
              key={item.quantity}
              initial={{ scale: 1.3 }} animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 15 }}
              className="w-6 text-center text-sm font-bold tabular-nums text-white"
            >
              {item.quantity}
            </motion.span>
            <QtyButton onClick={() => onQtyChange(item._id, item.quantity + 1)}>
              <FiPlus className="h-3 w-3" />
            </QtyButton>
          </div>

          {/* Line total */}
          <div className="text-right">
            <span className="text-sm font-bold text-orange-400">₹{itemTotal}</span>
            {item.quantity > 1 && (
              <p className="text-[11px] text-white/30">₹{item.price.toLocaleString()} each</p>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
});

/* ── Main Drawer ──────────────────────────────────────────── */
function CartDrawer() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const open = useSelector((s) => s.ui.cartDrawerOpen);
  const { cart } = useSelector((s) => s.cart);
  const cartCount = useSelector((s) =>
    s.cart?.cart?.items?.reduce((acc, item) => acc + (item.quantity || 1), 0) || 0
  );

  /* Lock body scroll */
  useEffect(() => {
    if (!open) { document.body.style.overflow = ''; return; }
    document.body.style.overflow = 'hidden';
    dispatch(fetchCart());
    return () => { document.body.style.overflow = ''; };
  }, [open, dispatch]);

  const handleQtyChange = (itemId, quantity) => {
    if (quantity < 1) return;
    dispatch(updateCartItem({ itemId, quantity }));
  };

  const handleRemove = (itemId) => dispatch(removeFromCart(itemId));
  const handleClose = () => dispatch(closeCartDrawer());

  const items = cart?.items || [];
  const subtotal = items.reduce((sum, i) => sum + (i.price || 0) * (i.quantity || 1), 0);
  const savings = items.reduce((sum, i) => {
    const orig = i.originalPrice || i.price;
    return sum + (orig - i.price) * i.quantity;
  }, 0);

  /* Slide variants */
  const drawerVariants = {
    hidden: { x: '100%', opacity: 0.5 },
    visible: { x: 0, opacity: 1, transition: { type: 'spring', damping: 28, stiffness: 280 } },
    exit: { x: '100%', opacity: 0, transition: { duration: 0.25, ease: 'easeIn' } },
  };

  const backdropVariants = {
    hidden: { opacity: 0, backdropFilter: 'blur(0px)' },
    visible: { opacity: 1, backdropFilter: 'blur(8px)', transition: { duration: 0.3 } },
    exit: { opacity: 0, transition: { duration: 0.2 } },
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[10000] flex justify-end">
          {/* Backdrop */}
          <motion.div
            variants={backdropVariants}
            initial="hidden" animate="visible" exit="exit"
            className="absolute inset-0 bg-black/60"
            onClick={handleClose}
            aria-hidden="true"
          />

          {/* Drawer Panel */}
          <motion.aside
            variants={drawerVariants}
            initial="hidden" animate="visible" exit="exit"
            className="relative flex h-full w-full max-w-[400px] flex-col overflow-hidden border-l border-white/[0.07] bg-[#0B0F19] shadow-[0_0_80px_rgba(0,0,0,0.8)] will-change-transform"
            role="dialog"
            aria-modal="true"
            aria-label="Shopping Cart"
          >
            {/* Ambient background orbs */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="absolute -top-32 -right-32 h-64 w-64 rounded-full bg-orange-500/10 blur-[80px]" />
              <div className="absolute -bottom-32 -left-32 h-64 w-64 rounded-full bg-purple-500/10 blur-[80px]" />
            </div>

            {/* ── Header ── */}
            <div className="relative z-10 flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/10 border border-orange-500/20">
                  <FiShoppingBag className="h-4 w-4 text-orange-400" />
                </div>
                <div>
                  <h1 className="text-base font-bold text-white">Your Cart</h1>
                  <p className="text-xs text-white/40">
                    {cartCount > 0 ? `${cartCount} item${cartCount > 1 ? 's' : ''}` : 'Empty'}
                  </p>
                </div>
              </div>
              <motion.button
                type="button"
                whileHover={{ scale: 1.1, rotate: 90 }}
                whileTap={{ scale: 0.9 }}
                onClick={handleClose}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-white/60 transition-all hover:border-white/20 hover:bg-white/[0.08] hover:text-white"
              >
                <FiX className="h-4 w-4" />
              </motion.button>
            </div>

            {/* ── Items list ── */}
            <div className="relative z-10 flex-1 overflow-y-auto overscroll-contain px-4 py-4"
              style={{ scrollbarWidth: 'none' }}
            >
              {!items.length ? (
                <EmptyCart onClose={handleClose} />
              ) : (
                <motion.div layout className="flex flex-col gap-3">
                  <AnimatePresence mode="popLayout">
                    {items.map((item) => (
                      <CartItem
                        key={item._id}
                        item={item}
                        onQtyChange={handleQtyChange}
                        onRemove={handleRemove}
                      />
                    ))}
                  </AnimatePresence>
                </motion.div>
              )}
            </div>

            {/* ── Footer ── */}
            <AnimatePresence>
              {items.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  className="relative z-10 border-t border-white/[0.07] bg-[#0B0F19] px-5 py-4 space-y-3"
                >
                  {/* Savings badge */}
                  {savings > 0 && (
                    <div className="flex items-center justify-between rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-3 py-2">
                      <span className="text-xs font-medium text-emerald-400/80">You're saving</span>
                      <span className="text-xs font-bold text-emerald-400">₹{savings.toLocaleString()}</span>
                    </div>
                  )}

                  {/* Subtotal row */}
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-white/50">Subtotal</span>
                    <motion.span
                      key={subtotal}
                      initial={{ scale: 1.12 }} animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                      className="text-lg font-black text-white tabular-nums"
                    >
                      ₹{subtotal.toLocaleString()}
                    </motion.span>
                  </div>

                  <p className="text-[11px] text-white/30 leading-relaxed">
                    Taxes & delivery calculated at checkout.
                  </p>

                  {/* CTA */}
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02, boxShadow: '0 0 30px rgba(249,115,22,0.5)' }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => { handleClose(); navigate('/cart'); }}
                    className="group relative w-full overflow-hidden rounded-2xl bg-gradient-to-r from-orange-500 to-orange-400 px-6 py-3.5 text-sm font-extrabold text-black shadow-[0_0_20px_rgba(249,115,22,0.3)] transition-all"
                  >
                    {/* Shine sweep */}
                    <span className="pointer-events-none absolute inset-0 -translate-x-full skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                    <span className="relative flex items-center justify-center gap-2">
                      View Cart & Checkout <FiArrowRight className="transition-transform group-hover:translate-x-1" />
                    </span>
                  </motion.button>

                  {/* Continue shopping */}
                  <button
                    type="button"
                    onClick={handleClose}
                    className="w-full text-center text-xs font-semibold text-white/35 transition-colors hover:text-white/70"
                  >
                    Continue Shopping
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

export default CartDrawer;
