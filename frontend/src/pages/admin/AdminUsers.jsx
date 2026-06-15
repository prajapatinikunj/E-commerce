import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { FiUsers, FiUserPlus, FiEdit2, FiTrash2, FiShield, FiLock, FiUnlock, FiMail, FiPhone, FiCheckCircle, FiX, FiCheck } from 'react-icons/fi';

/* ── Animation Variants ── */
const tableVariants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.05 } } };
const rowVariants = { hidden: { opacity: 0, x: -10 }, visible: { opacity: 1, x: 0 } };
const sidebarVariants = { hidden: { x: '100%', opacity: 0 }, visible: { x: 0, opacity: 1, transition: { type: 'spring', damping: 25, stiffness: 200 } } };
const overlayVariants = { hidden: { opacity: 0 }, visible: { opacity: 1 } };

function AdminUsers() {
  const [state, setState] = useState({ loading: true, users: [] });
  const [modal, setModal] = useState({ open: false, mode: 'create', userId: null });
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'customer', phone: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEdit = modal.mode === 'edit';
  const sidebarTitle = isEdit ? 'Update Identity' : 'Provision New Identity';

  const load = async () => {
    const { data } = await api.get('/admin/users');
    setState({ loading: false, users: data.data });
  };

  useEffect(() => {
    load().catch(() => setState({ loading: false, users: [] }));
  }, []);

  const toggleBlock = async (u) => {
    try {
      if (u.isBlocked) {
        await api.put(`/admin/users/${u._id}/unblock`);
        toast.success(`Access restored for ${u.name}`);
      } else {
        await api.put(`/admin/users/${u._id}/block`);
        toast.error(`Access revoked for ${u.name}`);
      }
      await load();
    } catch (err) { toast.error(err.response?.data?.message || 'Access update failed'); }
  };

  const handleSubmit = async () => {
    try {
      if (!form.name || !form.email || (!isEdit && !form.password)) {
        toast.error('Identity requirements incomplete');
        return;
      }
      setIsSubmitting(true);
      if (isEdit) {
        await api.put(`/admin/users/${modal.userId}`, { 
          name: form.name, email: form.email, phone: form.phone, role: form.role 
        });
        toast.success('Identity record synchronized');
      } else {
        await api.post('/admin/users', form);
        toast.success('New user provisioned successfully');
      }
      setModal({ open: false, mode: 'create', userId: null });
      await load();
    } catch (err) { toast.error(err.response?.data?.message || 'Transaction failed'); }
    finally { setIsSubmitting(false); }
  };

  if (state.loading && state.users.length === 0) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-48 animate-pulse rounded bg-white/[0.05]" />
        <div className="h-96 animate-pulse rounded-3xl bg-white/[0.05]" />
      </div>
    );
  }

  return (
    <div className="relative space-y-8 min-h-[600px]">
      
      {/* ── Page Header ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
              <FiShield />
            </div>
            Identity Registry
          </h1>
          <p className="mt-1 text-sm text-slate-400">Manage user access levels, block malicious accounts, and provision staff.</p>
        </div>
        
        <button
          onClick={() => {
            setForm({ name: '', email: '', password: '', role: 'customer', phone: '' });
            setModal({ open: true, mode: 'create', userId: null });
          }}
          className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-5 py-3 text-xs font-black text-black shadow-lg shadow-emerald-500/20 hover:scale-[1.02] hover:shadow-[0_0_25px_rgba(16,185,129,0.3)] transition-all"
        >
          <FiUserPlus className="text-sm" /> PROVISION IDENTITY
        </button>
      </div>

      {/* ── Identity Matrix Table ── */}
      <div className="rounded-3xl border border-white/[0.05] bg-[#0E1424]/40 backdrop-blur-xl overflow-hidden shadow-2xl">
         <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-left text-sm text-white min-w-[800px]">
             <thead className="bg-[#0b0f19] text-slate-500 text-[10px] font-bold uppercase tracking-widest">
              <tr>
                <th className="px-6 py-4">Identity Name</th>
                <th className="px-6 py-4">Communication (Email)</th>
                <th className="px-6 py-4">Auth Level</th>
                <th className="px-6 py-4">Registry State</th>
                <th className="px-6 py-4 text-right">Administrative Actions</th>
              </tr>
            </thead>
            <motion.tbody variants={tableVariants} initial="hidden" animate="visible" className="divide-y divide-white/[0.03]">
              <AnimatePresence mode="popLayout">
                {state.users.map((u) => (
                  <motion.tr variants={rowVariants} key={u._id} layout exit={{ opacity: 0, x: -20 }} className="group hover:bg-white/[0.02] transition-colors">
                    <td className="px-6 py-4">
                       <div className="font-bold text-slate-200 text-base">{u.name}</div>
                    </td>
                    <td className="px-6 py-4">
                       <div className="flex items-center gap-1.5 text-slate-400 text-xs font-medium">
                         <FiMail className="opacity-50" /> {u.email}
                       </div>
                    </td>
                    <td className="px-6 py-4 capitalize">
                      <span className={`inline-flex px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border ${u.role === 'admin' ? 'text-purple-400 bg-purple-400/10 border-purple-400/20 shadow-[0_0_10px_rgba(168,85,247,0.1)]' : 'text-slate-400 bg-white/[0.05] border-white/[0.05]'}`}>
                         {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                       <div className="flex items-center gap-2">
                         <div className={`w-2 h-2 rounded-full ${u.isBlocked ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.6)]' : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]'}`} />
                         <span className={`text-[10px] font-black uppercase tracking-widest ${u.isBlocked ? 'text-rose-400' : 'text-emerald-400'}`}>
                           {u.isBlocked ? 'Revoked' : 'Active'}
                         </span>
                       </div>
                    </td>
                    <td className="px-6 py-4">
                       <div className="flex items-center justify-end gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                         <button onClick={() => toggleBlock(u)} className={`rounded-lg p-2.5 transition-all ${u.isBlocked ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-black' : 'bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white'}`} title={u.isBlocked ? 'Restore Access' : 'Revoke Access'}>
                           {u.isBlocked ? <FiUnlock /> : <FiLock />}
                         </button>
                         <button
                           onClick={() => {
                             setForm({ name: u.name || '', email: u.email || '', password: '', role: u.role || 'customer', phone: u.phone || '' });
                             setModal({ open: true, mode: 'edit', userId: u._id });
                           }}
                           className="rounded-lg bg-white/[0.05] text-slate-400 hover:bg-emerald-500/20 hover:text-emerald-400 p-2.5 transition-all" title="Modify Registry"
                         >
                           <FiEdit2 />
                         </button>
                         <button
                           onClick={async () => {
                             if (!window.confirm('Erase this identity from registry?')) return;
                             try {
                               await api.delete(`/admin/users/${u._id}`);
                               toast.success('Identity purged');
                               await load();
                             } catch (err) { toast.error('Purge failed'); }
                           }}
                           className="rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white p-2.5 transition-all" title="Purge Record"
                         >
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

      {/* ── Identity Provisioning Sidebar ── */}
      <AnimatePresence>
        {modal.open && (
           <>
             {/* Backdrop */}
             <motion.div variants={overlayVariants} initial="hidden" animate="visible" exit="hidden" onClick={() => setModal({ open: false, mode: 'create', userId: null })} className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm" />
             
             {/* Slide-in Panel */}
             <motion.div variants={sidebarVariants} initial="hidden" animate="visible" exit="hidden" className="fixed right-0 top-0 bottom-0 z-[70] w-full max-w-md border-l border-white/[0.1] bg-[#0b0f19] shadow-[0_0_100px_rgba(0,0,0,0.8)] flex flex-col">
                <div className="p-8 border-b border-white/[0.05] relative overflow-hidden">
                   <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 blur-[40px] rounded-full pointer-events-none" />
                   <div className="flex items-center justify-between relative z-10">
                      <div>
                         <h2 className="text-xl font-bold text-white tracking-tight">{sidebarTitle}</h2>
                         <p className="text-xs text-slate-500 mt-1">Configure security levels and profile data.</p>
                      </div>
                      <button onClick={() => setModal({ open: false, mode: 'create', userId: null })} className="p-2 rounded-xl bg-white/[0.05] text-slate-400 hover:text-white transition-colors">
                         <FiX />
                      </button>
                   </div>
                </div>

                <div className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar">
                   <div className="space-y-4">
                      <div className="space-y-1.5">
                         <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest">Legal Identity Name</label>
                         <input
                           value={form.name} onChange={(e) => setForm(s => ({ ...s, name: e.target.value }))} placeholder="e.g. Alexander Hamilton"
                           className="w-full rounded-2xl border border-white/[0.05] bg-white/[0.02] p-4 text-sm text-white placeholder-slate-700 outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 transition-all"
                         />
                      </div>

                      <div className="space-y-1.5">
                         <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest">Communication Uplink (Email)</label>
                         <div className="relative group">
                            <FiMail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-700 group-focus-within:text-emerald-500 transition-colors" />
                            <input
                              value={form.email} onChange={(e) => setForm(s => ({ ...s, email: e.target.value }))} placeholder="identity@domain.com"
                              className="w-full rounded-2xl border border-white/[0.05] bg-white/[0.02] py-4 pl-12 pr-4 text-sm text-white placeholder-slate-700 outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 transition-all"
                            />
                         </div>
                      </div>

                      {!isEdit && (
                        <div className="space-y-1.5">
                           <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest">Auth Secret (Password)</label>
                           <div className="relative group">
                              <FiLock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-700 group-focus-within:text-emerald-500 transition-colors" />
                              <input
                                value={form.password} onChange={(e) => setForm(s => ({ ...s, password: e.target.value }))} type="password" placeholder="••••••••"
                                className="w-full rounded-2xl border border-white/[0.05] bg-white/[0.02] py-4 pl-12 pr-4 text-sm text-white placeholder-slate-700 outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 transition-all"
                              />
                           </div>
                        </div>
                      )}

                      <div className="space-y-1.5">
                         <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest">Signal Frequency (Phone)</label>
                         <div className="relative group">
                            <FiPhone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-700 group-focus-within:text-emerald-500 transition-colors" />
                            <input
                              value={form.phone} onChange={(e) => setForm(s => ({ ...s, phone: e.target.value }))} placeholder="+1 000 000 000"
                              className="w-full rounded-2xl border border-white/[0.05] bg-white/[0.02] py-4 pl-12 pr-4 text-sm text-white placeholder-slate-700 outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 transition-all"
                            />
                         </div>
                      </div>

                      <div className="space-y-1.5">
                         <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest">Authorization Protocol (Role)</label>
                         <select
                           value={form.role} onChange={(e) => setForm(s => ({ ...s, role: e.target.value }))}
                           className="w-full appearance-none rounded-2xl border border-white/[0.05] bg-[#0E1424] p-4 text-sm text-white outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 cursor-pointer transition-all"
                         >
                           <option value="customer">Standard Consumer</option>
                           <option value="admin">Nexus Administrator</option>
                         </select>
                      </div>
                   </div>
                </div>

                <div className="p-8 border-t border-white/[0.05] bg-white/[0.01]">
                   <button
                     onClick={handleSubmit} disabled={isSubmitting}
                     className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 py-4 text-xs font-black text-black shadow-lg shadow-emerald-500/20 hover:shadow-[0_0_30px_rgba(16,185,129,0.3)] transition-all disabled:opacity-50"
                   >
                     {isSubmitting ? 'Synchronizing Network...' : <><FiCheck /> COMMIT TO REGISTRY</>}
                   </button>
                </div>
             </motion.div>
           </>
        )}
      </AnimatePresence>
    </div>
  );
}

export default AdminUsers;
