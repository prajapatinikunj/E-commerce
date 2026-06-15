import { Fragment, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { FiUsers, FiFilter, FiEye, FiCheckCircle, FiXCircle, FiCalendar, FiFileText, FiMapPin, FiPhone, FiAlertCircle } from 'react-icons/fi';

/* ── Animation Variants ── */
const tableVariants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.05 } } };
const rowVariants = { hidden: { opacity: 0, x: -10 }, visible: { opacity: 1, x: 0 } };
const detailVariants = { hidden: { opacity: 0, height: 0 }, visible: { opacity: 1, height: 'auto', transition: { duration: 0.4, ease: 'circOut' } } };

function AdminSellers() {
  const [status, setStatus] = useState('pending');
  const [state, setState] = useState({ loading: true, sellers: [], openId: null });

  const query = useMemo(() => {
    const q = new URLSearchParams();
    if (status) q.set('status', status);
    return q.toString();
  }, [status]);

  const load = async () => {
    const { data } = await api.get(`/admin/sellers${query ? `?${query}` : ''}`);
    setState((s) => ({ ...s, loading: false, sellers: data.data }));
  };

  useEffect(() => {
    setState((s) => ({ ...s, loading: true }));
    load().catch(() => setState((s) => ({ ...s, loading: false, sellers: [] })));
  }, [query]);

  const approve = async (sellerId) => {
    try {
      await api.put(`/admin/sellers/${sellerId}/approve`);
      toast.success('Seller credentials validated and approved');
      await load();
    } catch (err) { toast.error(err.response?.data?.message || 'Approval failed'); }
  };

  const reject = async (sellerId) => {
    try {
      const reason = window.prompt('Provide rejection context (Optional):', '') || '';
      await api.put(`/admin/sellers/${sellerId}/reject`, { reason });
      toast.success('Application rejected');
      await load();
    } catch (err) { toast.error(err.response?.data?.message || 'Rejection failed'); }
  };

  if (state.loading && state.sellers.length === 0) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-48 animate-pulse rounded bg-white/[0.05]" />
        <div className="h-96 animate-pulse rounded-3xl bg-white/[0.05]" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      
      {/* ── Page Header & Navigation ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-orange-500/20 text-orange-400 flex items-center justify-center border border-orange-500/30">
              <FiUsers />
            </div>
            Seller Ecosystem
          </h1>
          <p className="mt-1 text-sm text-slate-400">Review onboarding applications and manage seller eligibility.</p>
        </div>

        <div className="flex items-center gap-2">
           <div className="relative group">
              <FiFilter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 transition-colors group-hover:text-orange-400" />
              <select
                value={status} onChange={(e) => setStatus(e.target.value)}
                className="appearance-none rounded-xl border border-white/[0.1] bg-[#0E1424]/80 py-2.5 pl-9 pr-10 text-xs font-bold uppercase tracking-wider text-white outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/30 backdrop-blur-md cursor-pointer transition-all hover:bg-white/[0.05]"
              >
                <option value="pending">Awaiting Review</option>
                <option value="approved">Approved Partners</option>
                <option value="rejected">Declined Applications</option>
                <option value="draft">Incomplete Drafts</option>
                <option value="">Global Directory</option>
              </select>
           </div>
        </div>
      </div>

      {/* ── Seller Glass Matrix ── */}
      <div className="rounded-3xl border border-white/[0.05] bg-[#0E1424]/40 backdrop-blur-xl overflow-hidden shadow-2xl">
        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-left text-sm text-white min-w-[900px]">
            <thead className="bg-[#0b0f19] text-slate-400 text-[10px] font-bold uppercase tracking-widest">
              <tr>
                <th className="px-6 py-4 rounded-tl-xl w-1/4">Entity Profile</th>
                <th className="px-6 py-4">Current Status</th>
                <th className="px-6 py-4 flex items-center gap-1.5"><FiCalendar /> Logged At</th>
                <th className="px-6 py-4 rounded-tr-xl text-right">Operational Actions</th>
              </tr>
            </thead>
            <motion.tbody variants={tableVariants} initial="hidden" animate="visible" className="divide-y divide-white/[0.03]">
               {state.sellers.map((row) => {
                const u = row.seller;
                const app = row.application;
                const isOpen = state.openId === u?._id;
                const statusColor = 
                  row.status === 'approved' ? 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20' :
                  row.status === 'rejected' ? 'text-rose-400 bg-rose-400/10 border-rose-400/20' :
                  'text-amber-400 bg-amber-400/10 border-amber-400/20';

                return (
                  <Fragment key={u?._id || Math.random()}>
                    <motion.tr variants={rowVariants} className={`group transition-all ${isOpen ? 'bg-white/[0.04]' : 'hover:bg-white/[0.02]'}`}>
                      <td className="px-6 py-5">
                        <div className="font-bold text-slate-200 text-base flex items-center gap-2">
                           {u?.name || 'Seller Entity'}
                           {u?.isApprovedSeller && <FiCheckCircle className="text-emerald-400 text-sm" title="Verified Badge" />}
                        </div>
                        <div className="text-xs text-slate-500 font-medium mt-0.5">{u?.email}</div>
                      </td>
                      <td className="px-6 py-5">
                         <span className={`inline-flex px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border ${statusColor}`}>
                            {row.status}
                         </span>
                      </td>
                      <td className="px-6 py-5 font-medium text-slate-400 text-xs">
                        {row.submittedAt ? new Date(row.submittedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : 'Pending Submission'}
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex items-center justify-end gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => setState((s) => ({ ...s, openId: isOpen ? null : u?._id }))}
                            className={`rounded-lg p-2.5 transition-all flex items-center gap-1.5 text-xs font-bold ${isOpen ? 'bg-orange-500 text-black' : 'bg-white/[0.05] text-slate-400 hover:bg-white/[0.1] hover:text-white'}`}
                          >
                            <FiEye /> {isOpen ? 'Collapse' : 'Inspect'}
                          </button>
                          
                          <AnimatePresence>
                             {!u?.isApprovedSeller && row.status !== 'approved' && (
                               <motion.button initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} onClick={() => approve(u?._id)} className="rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-black p-2.5 transition-all" title="Grant Approval">
                                  <FiCheckCircle />
                               </motion.button>
                             )}
                          </AnimatePresence>

                          <AnimatePresence>
                             {row.status !== 'rejected' && (
                               <motion.button initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} onClick={() => reject(u?._id)} className="rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white p-2.5 transition-all" title="Decline Application">
                                  <FiXCircle />
                               </motion.button>
                             )}
                          </AnimatePresence>
                        </div>
                      </td>
                    </motion.tr>
                    
                    {/* ── Expanded Inspection Panel ── */}
                    <AnimatePresence>
                      {isOpen && (
                        <tr>
                          <td colSpan={4} className="p-0 border-b border-white/[0.05] bg-black/20">
                             <motion.div variants={detailVariants} initial="hidden" animate="visible" exit="hidden" className="overflow-hidden">
                               <div className="p-8 grid gap-6 md:grid-cols-3">
                                  
                                  {/* Step 1: Core Credentials */}
                                  <div className="rounded-2xl border border-white/[0.05] bg-white/[0.02] p-5 relative group/card overflow-hidden">
                                     <div className="absolute top-0 right-0 p-4 opacity-5 group-hover/card:opacity-10 transition-opacity">
                                        <FiFileText className="text-5xl" />
                                     </div>
                                     <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-orange-500/80 mb-4 flex items-center gap-2">
                                        <span className="w-1.5 h-1.5 rounded-full bg-orange-500" /> Statutory Details
                                     </h3>
                                     <div className="space-y-3">
                                        <div>
                                          <p className="text-[10px] text-slate-500 font-bold uppercase mb-0.5">Tax Identification (GST)</p>
                                          <p className="font-mono text-slate-200 text-sm">{app?.step1?.gstNumber || 'N/A'}</p>
                                        </div>
                                        <div>
                                          <p className="text-[10px] text-slate-500 font-bold uppercase mb-0.5">Permanent Account (PAN)</p>
                                          <p className="font-mono text-slate-200 text-sm">{app?.step1?.panNumber || 'N/A'}</p>
                                        </div>
                                        <div>
                                          <p className="text-[10px] text-slate-500 font-bold uppercase mb-0.5">Direct Contact</p>
                                          <p className="text-slate-200 text-sm flex items-center gap-2"><FiPhone className="text-xs text-slate-500" /> {app?.step1?.mobileNumber || 'N/A'}</p>
                                        </div>
                                     </div>
                                  </div>

                                  {/* Step 2: Document Verification */}
                                  <div className="rounded-2xl border border-white/[0.05] bg-white/[0.02] p-5 md:col-span-2 relative group/card overflow-hidden">
                                     <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-500/80 mb-4 flex items-center gap-2">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Authenticity Proofs
                                     </h3>
                                     <div className="grid gap-4 sm:grid-cols-3">
                                        {[
                                          { label: 'GST Certificate', status: app?.step2?.documents?.gstProof?.url },
                                          { label: 'Bank Statement', status: app?.step2?.documents?.bankProof?.url },
                                          { label: 'Address Utility', status: app?.step2?.documents?.addressProof?.url },
                                        ].map((doc, i) => (
                                          <div key={i} className="bg-black/40 border border-white/[0.05] rounded-xl p-3 flex flex-col items-center justify-center text-center group/doc hover:bg-white/[0.05] transition-all cursor-pointer">
                                             <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-2 ${doc.status ? 'bg-emerald-500/10 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.1)]' : 'bg-rose-500/10 text-rose-400'}`}>
                                                {doc.status ? <FiCheckCircle /> : <FiAlertCircle />}
                                             </div>
                                             <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{doc.label}</p>
                                             <p className="text-[9px] text-slate-500 mt-1">{doc.status ? 'Verified & Decrypted' : 'Missing Payload'}</p>
                                          </div>
                                        ))}
                                     </div>

                                     {app?.review?.rejectionReason && (
                                       <div className="mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-start gap-3">
                                          <FiAlertCircle className="text-rose-400 mt-1 shrink-0" />
                                          <div>
                                             <p className="text-[10px] font-black uppercase tracking-widest text-rose-400">Rejection Context</p>
                                             <p className="text-xs text-slate-300 mt-1">{app.review.rejectionReason}</p>
                                          </div>
                                       </div>
                                     )}
                                  </div>

                               </div>
                             </motion.div>
                          </td>
                        </tr>
                      )}
                    </AnimatePresence>
                  </Fragment>
                );
              })}
            </motion.tbody>
          </table>
        </div>
        
        {state.sellers.length === 0 && (
          <div className="py-20 text-center text-slate-500">
             <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-white/[0.02] mb-4">
                <FiUsers className="text-3xl opacity-20" />
             </div>
             <p className="font-bold text-slate-400 text-lg">No application records found</p>
             <p className="text-xs mt-1">Change your filtration criteria or wait for new recruits.</p>
          </div>
        )}
      </div>

    </div>
  );
}

export default AdminSellers;
