import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * RouteProgressBar — NProgress-style thin orange bar at the top of the
 * viewport. Fires on every pathname change (including lazy-chunk loads).
 *
 * Mount once inside your root layout (e.g. MainLayout / AdminLayout /
 * SellerLayout) so it is always in the DOM.
 */
export function RouteProgressBar() {
  const location = useLocation();
  const [visible, setVisible] = useState(false);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    // Start bar immediately on route change
    setWidth(0);
    setVisible(true);

    // Quick jump to a realistic "almost done" width
    const t1 = setTimeout(() => setWidth(30),  10);
    const t2 = setTimeout(() => setWidth(60),  120);
    const t3 = setTimeout(() => setWidth(85),  280);
    const t4 = setTimeout(() => setWidth(100), 450); // complete
    const t5 = setTimeout(() => setVisible(false), 700); // fade out after fill

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      clearTimeout(t5);
    };
  }, [location.pathname]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.25 } }}
          className="fixed top-0 left-0 right-0 z-[99999] h-[2px] pointer-events-none"
          aria-hidden="true"
        >
          {/* Track */}
          <div className="absolute inset-0 bg-white/5" />

          {/* Fill bar */}
          <motion.div
            className="absolute left-0 top-0 h-full rounded-r-full"
            style={{
              background: 'linear-gradient(90deg, #f97316, #fb923c, #fbbf24)',
              boxShadow: '0 0 8px 1px rgba(249,115,22,0.7)',
            }}
            animate={{ width: `${width}%` }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          />

          {/* Glow dot at leading edge */}
          <motion.div
            className="absolute top-1/2 -translate-y-1/2 h-[6px] w-[6px] rounded-full bg-orange-400 shadow-[0_0_10px_4px_rgba(249,115,22,0.8)]"
            animate={{ left: `calc(${width}% - 3px)` }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default RouteProgressBar;
