import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import { FiActivity, FiUsers, FiShoppingCart, FiDollarSign, FiBox, FiArrowDownRight, FiAlertTriangle } from 'react-icons/fi';

/* ── Animation Variants ── */
const containerVariants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.1 } } };
const cardVariants = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } } };

function AdminQuality() {
  const [state, setState] = useState({ loading: true, data: null });

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const { data } = await api.get('/admin/dashboard');
        if (!isMounted) return;
        setState({ loading: false, data: data?.data || null });
      } catch {
        if (!isMounted) return;
        setState({ loading: false, data: null });
      }
    })();
    return () => { isMounted = false; };
  }, []);

  if (state.loading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-48 animate-pulse rounded bg-white/[0.05]" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-3xl bg-white/[0.05]" />
          ))}
        </div>
      </div>
    );
  }

  const d = state.data || {};
  const returnRate = Number(d.returnRate30d ?? 0);
  const lowStockCount = (d.lowStock || []).length;

  return (
    <div className="space-y-8">
      
      {/* ── Page Header ── */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-orange-500/20 text-orange-400 flex items-center justify-center border border-orange-500/30">
             <FiActivity />
          </div>
          Quality Command Center
        </h1>
        <p className="mt-1 text-sm text-slate-400">High-level marketplace signals, conversion velocities, and health diagnostics.</p>
      </div>

      {/* ── Top Level KPIs ── */}
      <motion.div variants={containerVariants} initial="hidden" animate="visible" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        
        {/* Total Users */}
        <motion.div variants={cardVariants} whileHover={{ y: -5 }} className="relative overflow-hidden rounded-3xl border border-white/[0.05] bg-[#0E1424]/60 backdrop-blur-2xl p-6 group">
           <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-30 transition-opacity">
              <FiUsers className="text-6xl text-sky-400" />
           </div>
           <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest relative z-10 flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-sky-500" /> Total Users</p>
           <p className="mt-3 text-4xl font-black text-white relative z-10 tracking-tight">{d.totalUsers ?? 0}</p>
        </motion.div>

        {/* Total Orders */}
        <motion.div variants={cardVariants} whileHover={{ y: -5 }} className="relative overflow-hidden rounded-3xl border border-white/[0.05] bg-[#0E1424]/60 backdrop-blur-2xl p-6 group">
           <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-30 transition-opacity">
              <FiShoppingCart className="text-6xl text-emerald-400" />
           </div>
           <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest relative z-10 flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Total Orders</p>
           <p className="mt-3 text-4xl font-black text-white relative z-10 tracking-tight">{d.totalOrders ?? 0}</p>
        </motion.div>

        {/* Total Revenue */}
        <motion.div variants={cardVariants} whileHover={{ y: -5 }} className="relative overflow-hidden rounded-3xl border border-white/[0.05] bg-[#0E1424]/60 backdrop-blur-2xl p-6 group">
           <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-30 transition-opacity">
              <FiDollarSign className="text-6xl text-amber-400" />
           </div>
           <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-amber-500/20 blur-[50px] rounded-full pointer-events-none group-hover:bg-amber-500/30 transition-colors" />
           <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest relative z-10 flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Gross Revenue</p>
           <p className="mt-3 text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-400 relative z-10 tracking-tight">
             ₹{Number(d.totalSales ?? 0).toLocaleString()}
           </p>
        </motion.div>

        {/* Total Products */}
        <motion.div variants={cardVariants} whileHover={{ y: -5 }} className="relative overflow-hidden rounded-3xl border border-white/[0.05] bg-[#0E1424]/60 backdrop-blur-2xl p-6 group">
           <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-30 transition-opacity">
              <FiBox className="text-6xl text-purple-400" />
           </div>
           <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest relative z-10 flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-purple-500" /> SKU Count</p>
           <p className="mt-3 text-4xl font-black text-white relative z-10 tracking-tight">{d.totalProducts ?? 0}</p>
        </motion.div>

      </motion.div>

      {/* ── Diagnostic Signals ── */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.5 }} className="rounded-3xl border border-white/[0.05] bg-gradient-to-r from-[#0E1424]/40 to-[#0B0F19]/80 backdrop-blur-3xl shadow-2xl p-6 md:p-8">
        <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2 mb-6"><FiActivity className="text-orange-400" /> Infrastructure Signals</h2>
        
        <div className="grid gap-6 sm:grid-cols-2">
          
          {/* Return Rate Alert */}
          <div className={`relative overflow-hidden rounded-2xl p-6 border ${returnRate > 5 ? 'border-rose-500/30 bg-rose-500/10' : 'border-white/[0.06] bg-white/[0.02]'}`}>
             {returnRate > 5 && <div className="absolute top-0 left-0 w-full h-full bg-rose-500/5 animate-pulse" />}
             <div className="relative z-10 flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <FiArrowDownRight className={returnRate > 5 ? "text-rose-400" : "text-slate-500"} /> Return Rate (30d)
                  </p>
                  <p className={`mt-2 text-3xl font-black ${returnRate > 5 ? "text-rose-400 drop-shadow-[0_0_15px_rgba(244,63,94,0.5)]" : "text-white"}`}>
                    {returnRate.toFixed(2)}%
                  </p>
                  {returnRate > 5 && <p className="mt-2 text-xs font-bold text-rose-300 bg-rose-500/20 inline-flex px-2 py-1 rounded">Critically high returns detected</p>}
                </div>
                <div className={`p-3 rounded-xl ${returnRate > 5 ? 'bg-rose-500/20 text-rose-400' : 'bg-white/[0.05] text-slate-500'}`}>
                   {returnRate > 5 ? <FiAlertTriangle className="text-2xl" /> : <FiActivity className="text-2xl" />}
                </div>
             </div>
          </div>

          {/* Low Stock Alerts */}
          <div className={`relative overflow-hidden rounded-2xl p-6 border ${lowStockCount > 5 ? 'border-amber-500/30 bg-amber-500/10' : 'border-white/[0.06] bg-white/[0.02]'}`}>
             {lowStockCount > 5 && <div className="absolute top-0 left-0 w-full h-full bg-amber-500/5 animate-pulse" />}
             <div className="relative z-10 flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <FiAlertTriangle className={lowStockCount > 5 ? "text-amber-400" : "text-slate-500"} /> Low Stock Triggers
                  </p>
                  <p className={`mt-2 text-3xl font-black ${lowStockCount > 5 ? "text-amber-400 drop-shadow-[0_0_15px_rgba(245,158,11,0.5)]" : "text-white"}`}>
                    {lowStockCount} <span className="text-sm font-medium text-slate-500">Items</span>
                  </p>
                  {lowStockCount > 5 && <p className="mt-2 text-xs font-bold text-amber-300 bg-amber-500/20 inline-flex px-2 py-1 rounded">Seller replenishment needed</p>}
                </div>
                <div className={`p-3 rounded-xl ${lowStockCount > 5 ? 'bg-amber-500/20 text-amber-400' : 'bg-white/[0.05] text-slate-500'}`}>
                   <FiBox className="text-2xl" />
                </div>
             </div>
          </div>

        </div>
      </motion.div>
    </div>
  );
}

export default AdminQuality;
