import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { FiRefreshCcw, FiEdit2, FiTrash2, FiSearch, FiFilter, FiSave, FiX, FiInfo } from 'react-icons/fi';

const statusOptions = [
  { value: 'pending', label: 'Pending Assessment' },
  { value: 'approved', label: 'Approved Return' },
  { value: 'rejected', label: 'Rejected Return' },
];

/* ── Animation Variants ── */
const tableVariants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.05 } } };
const rowVariants = { hidden: { opacity: 0, x: -10 }, visible: { opacity: 1, x: 0 } };

function AdminReturns() {
  const [status, setStatus] = useState('pending');
  const [state, setState] = useState({ loading: true, returns: [] });
  const [form, setForm] = useState({ orderId: '', userId: '', reason: '', status: 'pending' });
  const [editingId, setEditingId] = useState(null);

  const query = useMemo(() => {
    const q = new URLSearchParams();
    if (status) q.set('status', status.split(' ')[0]); // Extract 'pending', 'approved', etc.
    return q.toString();
  }, [status]);

  const load = async () => {
    const { data } = await api.get(`/admin/returns${query ? `?${query}` : ''}`);
    setState({ loading: false, returns: data.data });
  };

  useEffect(() => {
    setState((s) => ({ ...s, loading: true }));
    load().catch(() => setState({ loading: false, returns: [] }));
  }, [query]);

  const resetForm = () => {
    setForm({ orderId: '', userId: '', reason: '', status: 'pending' });
    setEditingId(null);
  };

  const submit = async () => {
    try {
      if (!form.orderId || !form.userId || !form.reason) { toast.error('Required fields missing'); return; }
      if (editingId) {
        await api.put(`/admin/returns/${editingId}`, { reason: form.reason, status: form.status.split(' ')[0] });
        toast.success('Return updated successfully');
      } else {
        await api.post('/admin/returns', { ...form, status: form.status.split(' ')[0] });
        toast.success('Manual return logged');
      }
      resetForm();
      await load();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save return'); }
  };

  const remove = async (id) => {
    try {
      const ok = window.confirm('Permanently delete this return log?');
      if (!ok) return;
      await api.delete(`/admin/returns/${id}`);
      toast.success('Return log erased');
      await load();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to delete'); }
  };

  if (state.loading) {
    return (
      <div className="space-y-4 p-2">
        <div className="h-48 animate-pulse rounded-3xl bg-white/[0.02]" />
        <div className="h-96 animate-pulse rounded-3xl bg-white/[0.02]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* ── Top Header & Filters ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-orange-500/20 text-orange-400 flex items-center justify-center border border-orange-500/30">
              <FiRefreshCcw />
            </div>
            Returns Center
          </h1>
          <p className="text-xs text-slate-400 mt-1">Manage, approve, or reject customer return requests.</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative group">
             <FiFilter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 transition-colors group-hover:text-orange-400" />
             <select
               value={status} onChange={(e) => setStatus(e.target.value)}
               className="appearance-none rounded-xl border border-white/[0.1] bg-[#0E1424]/80 py-2.5 pl-9 pr-10 text-sm text-white outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/30 backdrop-blur-md cursor-pointer transition-all hover:bg-white/[0.05]"
             >
               <option value="pending">Pending Review</option>
               <option value="approved">Approved Returns</option>
               <option value="rejected">Rejected Returns</option>
               <option value="">All History</option>
             </select>
          </div>
        </div>
      </div>

      {/* ── Manual Insert / Editor Card ── */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl border border-white/[0.1] bg-[#0b0f19] shadow-2xl relative overflow-hidden">
        {/* Glow */}
        <div className="absolute -left-32 -top-32 w-64 h-64 bg-orange-600/20 blur-[100px] rounded-full pointer-events-none" />
        
        <div className="p-6 relative z-10">
           <div className="flex items-center justify-between mb-4 border-b border-white/[0.05] pb-4">
             <h2 className="text-sm font-bold uppercase tracking-widest text-slate-300">
               {editingId ? 'Modify Return Log' : 'Manual Return Entry'}
             </h2>
             <AnimatePresence>
               {(form.orderId || form.userId || editingId) && (
                 <motion.button initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} onClick={resetForm} className="text-xs font-bold text-slate-500 hover:text-white transition-colors flex items-center gap-1">
                   <FiX /> Clear Editor
                 </motion.button>
               )}
             </AnimatePresence>
           </div>

           <div className="grid gap-4 md:grid-cols-4 lg:grid-cols-5 items-end">
              <div className="space-y-1.5 lg:col-span-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Order ID</label>
                <div className="relative">
                  <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    value={form.orderId} onChange={(e) => setForm(s => ({ ...s, orderId: e.target.value }))} placeholder="Paste Order ID"
                    className="w-full rounded-xl border border-white/[0.06] bg-white/[0.02] py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-600 outline-none transition-all focus:bg-white/[0.05] focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/20"
                  />
                </div>
              </div>
              
              <div className="space-y-1.5 lg:col-span-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">User ID</label>
                <input
                  value={form.userId} onChange={(e) => setForm(s => ({ ...s, userId: e.target.value }))} placeholder="Paste User ID"
                  className="w-full rounded-xl border border-white/[0.06] bg-white/[0.02] py-2.5 px-3 text-sm text-white placeholder-slate-600 outline-none transition-all focus:bg-white/[0.05] focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/20"
                />
              </div>

              <div className="space-y-1.5 lg:col-span-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status Override</label>
                <select
                  value={form.status} onChange={(e) => setForm((s) => ({ ...s, status: e.target.value }))}
                  className="w-full appearance-none rounded-xl border border-white/[0.06] bg-[#0E1424] py-2.5 px-3 text-sm text-white outline-none cursor-pointer focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/20"
                >
                  {statusOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5 lg:col-span-2">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Return Reason</label>
                <div className="flex gap-2">
                  <input
                    value={form.reason} onChange={(e) => setForm((s) => ({ ...s, reason: e.target.value }))} placeholder="e.g. Defective Item"
                    className="flex-1 rounded-xl border border-white/[0.06] bg-white/[0.02] py-2.5 px-3 text-sm text-white placeholder-slate-600 outline-none transition-all focus:bg-white/[0.05] focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/20"
                  />
                  <button
                    onClick={submit}
                    className="flex shrink-0 items-center gap-1.5 rounded-xl bg-orange-500 px-5 py-2.5 text-xs font-bold text-black hover:bg-orange-400 transition-all hover:scale-105 shadow-lg shadow-orange-500/20"
                  >
                    <FiSave /> {editingId ? 'Save' : 'Log'}
                  </button>
                </div>
              </div>
           </div>
        </div>
      </motion.div>

      {/* ── Returns Glass Table ── */}
      <div className="rounded-3xl border border-white/[0.05] bg-[#0E1424]/40 backdrop-blur-xl overflow-hidden shadow-2xl">
         <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-left text-sm text-white min-w-[900px]">
             <thead className="bg-[#0b0f19] text-slate-400 text-[10px] font-bold uppercase tracking-widest">
              <tr>
                <th className="px-6 py-4 rounded-tl-xl w-1/4">Order Context</th>
                <th className="px-6 py-4 w-1/4">Customer</th>
                <th className="px-6 py-4">Assessment</th>
                <th className="px-6 py-4 w-1/3">Stated Reason</th>
                <th className="px-6 py-4 rounded-tr-xl text-right">Actions</th>
              </tr>
            </thead>
            <motion.tbody variants={tableVariants} initial="hidden" animate="visible" className="divide-y divide-white/[0.03]">
              <AnimatePresence>
                {state.returns.length === 0 && (
                  <motion.tr initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <td colSpan="5" className="px-6 py-12 text-center text-slate-500">
                       <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-white/[0.02] mb-3">
                         <FiInfo className="text-xl" />
                       </div>
                       <p className="font-semibold text-slate-400 text-base">No return records found</p>
                       <p className="text-xs mt-1">Try adjusting your filters above.</p>
                    </td>
                  </motion.tr>
                )}
                {state.returns.map((r) => {
                  const statusStyle = 
                    r.status === 'approved' ? 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20' :
                    r.status === 'rejected' ? 'text-rose-400 bg-rose-400/10 border-rose-400/20' :
                    'text-amber-400 bg-amber-400/10 border-amber-400/20';

                  return (
                    <motion.tr variants={rowVariants} key={r._id} exit={{ opacity: 0, x: -20 }} className="group hover:bg-white/[0.02] transition-colors align-top">
                      <td className="px-6 py-4">
                        <div className="font-mono text-xs font-bold text-slate-200">
                          #{r.orderId?._id ? r.orderId._id.slice(-8).toUpperCase() : 'UNKNOWN'}
                        </div>
                        <div className="mt-1 text-[10px] uppercase font-bold tracking-wider text-slate-500">
                          Order state: {r.orderId?.orderStatus || 'N/A'}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-bold text-slate-200 text-xs">{r.userId?.name || 'Unknown User'}</div>
                        <div className="text-[11px] text-slate-500">{r.userId?.email || 'No email provided'}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center rounded-md border px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${statusStyle}`}>
                          {r.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-xs text-slate-400 leading-relaxed max-w-sm line-clamp-2" title={r.reason}>
                           {r.reason || 'No reason provided'}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => {
                              setForm({ orderId: r.orderId?._id || r.orderId, userId: r.userId?._id || r.userId, reason: r.reason || '', status: r.status || 'pending' });
                              setEditingId(r._id);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="rounded-lg bg-white/[0.05] text-slate-400 hover:bg-orange-500/20 hover:text-orange-400 p-2.5 transition-all" title="Edit Assessment"
                          >
                            <FiEdit2 />
                          </button>
                          <button onClick={() => remove(r._id)} className="rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white p-2.5 transition-all" title="Delete Log">
                            <FiTrash2 />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            </motion.tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default AdminReturns;
