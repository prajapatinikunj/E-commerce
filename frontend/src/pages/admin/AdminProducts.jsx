import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { FiTrendingDown, FiCheckCircle, FiTrash2, FiTag, FiSearch, FiPercent } from 'react-icons/fi';

/* ── Animation Variants ── */
const tableVariants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.05 } } };
const rowVariants = { hidden: { opacity: 0, x: -10 }, visible: { opacity: 1, x: 0 } };

function AdminProducts() {
  const [state, setState] = useState({ loading: true, products: [] });
  const [bulk, setBulk] = useState({ category: '', percent: '' });

  const load = async () => {
    const { data } = await api.get('/admin/products?limit=all');
    setState({ loading: false, products: data.data });
  };

  useEffect(() => {
    load().catch(() => setState({ loading: false, products: [] }));
  }, []);

  const approve = async (p) => {
    try {
      await api.put(`/admin/products/${p._id}/approve`);
      toast.success('Product approved');
      await load();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to approve'); }
  };

  const remove = async (p) => {
    try {
      await api.delete(`/admin/products/${p._id}`);
      toast.success('Product deleted');
      await load();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to delete'); }
  };

  const updatePromotion = async (p) => {
    const label = window.prompt('Promotion label (e.g. Mega Sale):', p.promotionLabel || '') ?? '';
    const pctStr = window.prompt('Promotion discount % (0-90):', String(p.promotionDiscountPercent || 0)) ?? '0';
    const pct = Number(pctStr);
    if (!Number.isFinite(pct) || pct < 0 || pct > 90) { toast.error('Invalid percent'); return; }
    try {
      await api.put(`/admin/products/${p._id}/promotion`, { promotionLabel: label, promotionDiscountPercent: pct, promotionActive: pct > 0 });
      toast.success('Promotion updated');
      await load();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to update'); }
  };

  if (state.loading) {
    return (
      <div className="space-y-4 p-2">
        <div className="h-32 animate-pulse rounded-2xl bg-white/[0.02]" />
        <div className="h-96 animate-pulse rounded-2xl bg-white/[0.02]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* ── Bulk Update Glass Card ── */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl border border-white/[0.05] bg-[#0E1424]/60 backdrop-blur-2xl p-6 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 blur-[80px] rounded-full pointer-events-none" />
        
        <div className="relative z-10 flex items-center gap-3 mb-5">
          <div className="h-10 w-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
            <FiTrendingDown className="text-xl" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight">Bulk Price Adjustments</h2>
            <p className="text-xs text-slate-400">Apply mass discounts or markups across categories.</p>
          </div>
        </div>

        <div className="relative z-10 grid gap-4 md:grid-cols-3 items-end">
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Category Filter (Optional)</label>
            <div className="relative group">
              <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                value={bulk.category} onChange={(e) => setBulk(s => ({ ...s, category: e.target.value }))}
                placeholder="e.g. Electronics"
                className="w-full rounded-xl border border-white/[0.06] bg-[#0B0F19]/50 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-600 outline-none transition-all focus:bg-[#0B0F19]/80 focus:ring-1 focus:ring-amber-500/30 focus:border-amber-500/50"
              />
            </div>
          </div>
          
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Adjustment Factor</label>
            <div className="relative group">
              <FiPercent className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                value={bulk.percent} onChange={(e) => setBulk(s => ({ ...s, percent: e.target.value }))}
                placeholder="-10 for 10% discount"
                className="w-full rounded-xl border border-white/[0.06] bg-[#0B0F19]/50 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-600 outline-none transition-all focus:bg-[#0B0F19]/80 focus:ring-1 focus:ring-amber-500/30 focus:border-amber-500/50"
              />
            </div>
          </div>

          <button
            onClick={async () => {
              try {
                const percent = Number(bulk.percent);
                if (!Number.isFinite(percent) || percent === 0) { toast.error('Enter a non‑zero percent'); return; }
                await api.post('/admin/products/bulk-price', { category: bulk.category || undefined, percent });
                toast.success('Bulk price update applied');
                await load();
              } catch (err) { toast.error(err.response?.data?.message || 'Failed to update prices'); }
            }}
            className="rounded-xl w-full bg-gradient-to-r from-amber-500 to-orange-400 py-3 text-xs font-bold text-black shadow-lg shadow-amber-500/20 transition-all hover:scale-[1.02] hover:shadow-[0_0_20px_rgba(245,158,11,0.4)]"
          >
            Apply Mass Update
          </button>
        </div>
      </motion.div>

      {/* ── Inventory Glass Table ── */}
      <div className="rounded-3xl border border-white/[0.05] bg-[#0E1424]/40 backdrop-blur-xl overflow-hidden shadow-2xl">
        <div className="p-6 flex items-center justify-between border-b border-white/[0.05]">
          <h1 className="text-lg font-bold tracking-tight text-white">Full Inventory Matrix</h1>
          <div className="text-xs font-medium text-slate-400 bg-white/[0.05] px-3 py-1 rounded-full">{state.products.length} Items Listed</div>
        </div>
        
        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-left text-sm text-white min-w-[900px]">
             <thead className="bg-[#0b0f19] text-slate-400 text-[10px] font-bold uppercase tracking-widest">
              <tr>
                <th className="px-6 py-4 rounded-tl-xl w-1/4">Product Title</th>
                <th className="px-6 py-4">Linked Seller</th>
                <th className="px-6 py-4">Price / Discount</th>
                <th className="px-6 py-4">Promo Status</th>
                <th className="px-6 py-4 text-center">Approved</th>
                <th className="px-6 py-4 rounded-tr-xl text-right">Admin Actions</th>
              </tr>
            </thead>
            <motion.tbody variants={tableVariants} initial="hidden" animate="visible" className="divide-y divide-white/[0.03]">
              <AnimatePresence>
                {state.products.map((p) => (
                  <motion.tr variants={rowVariants} key={p._id} exit={{ opacity: 0, x: -20 }} className="group hover:bg-white/[0.02] transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-200">{p.title}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex py-1 px-3 border border-white/[0.05] bg-[#0b0f19] rounded-lg text-slate-400 text-xs">
                        {p.sellerId?.name || 'Unknown'}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-mono font-bold text-amber-400 tracking-tight">
                       ₹{(p.discountPrice || p.price).toLocaleString()}
                       {p.discountPrice && p.price > p.discountPrice && (
                         <span className="block text-[10px] font-sans text-slate-500 line-through">₹{p.price.toLocaleString()}</span>
                       )}
                    </td>
                    <td className="px-6 py-4">
                      {p.promotionActive ? (
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2 py-1 text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
                          {p.promotionLabel || `${p.promotionDiscountPercent || 0}% off`}
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">None</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                       {p.isApproved ? (
                          <FiCheckCircle className="text-emerald-400 text-lg mx-auto" />
                       ) : (
                          <span className="w-2 h-2 rounded-full bg-rose-500 block mx-auto shadow-[0_0_8px_rgba(244,63,94,0.8)] animate-pulse" />
                       )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                        {!p.isApproved && (
                          <button onClick={() => approve(p)} className="rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-black p-2 transition-all" title="Approve">
                            <FiCheckCircle />
                          </button>
                        )}
                        <button onClick={() => updatePromotion(p)} className="rounded-lg bg-amber-500/10 text-amber-400 hover:bg-amber-500 hover:text-black p-2 transition-all" title="Manage Promotions">
                          <FiTag />
                        </button>
                        <button onClick={() => remove(p)} className="rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white p-2 transition-all" title="Delete">
                          <FiTrash2 />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </motion.tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default AdminProducts;
