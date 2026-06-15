import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { FiRefreshCcw, FiCheck, FiX } from 'react-icons/fi';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  GlassCard,
  GlassTable,
  GlassTh,
  GlassTd,
  GlassTr,
  GlassButton,
} from '../../components/GlassUI';

function StatusBadge({ status }) {
  const cfg = {
    pending: 'bg-amber-500/15 text-amber-300 border-amber-500/20',
    approved: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/20',
    rejected: 'bg-red-500/15 text-red-300 border-red-500/20',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold capitalize ${cfg[status] || cfg.pending}`}
    >
      {status}
    </span>
  );
}

const pageVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 30 } },
  exit: { opacity: 0, scale: 0.95, transition: { duration: 0.2 } }
};

function SellerReturns() {
  const [state, setState] = useState({ loading: true, returns: [] });
  const [acting, setActing] = useState({}); // id -> true while request in flight

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/seller/returns');
      setState({ loading: false, returns: data.data || [] });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to load returns');
      setState({ loading: false, returns: [] });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAction = async (id, action) => {
    setActing((prev) => ({ ...prev, [id]: true }));
    try {
      await api.put(`/seller/returns/${id}/${action}`);
      toast.success(action === 'accept' ? 'Return approved' : 'Return rejected');
      await load();
    } catch (err) {
      toast.error(err?.response?.data?.message || `Failed to ${action} return`);
    } finally {
      setActing((prev) => ({ ...prev, [id]: false }));
    }
  };

  if (state.loading) {
    return (
      <div className="space-y-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-16 animate-pulse rounded-2xl bg-white/[0.02] border border-white/[0.05]" />
        ))}
      </div>
    );
  }

  return (
    <motion.div
      variants={pageVariants}
      initial="hidden"
      animate="visible"
      className="space-y-4"
    >
      <motion.div variants={itemVariants}>
        <GlassCard className="p-6 overflow-hidden relative group">
          <div className="absolute top-[-50px] right-[-50px] w-64 h-64 bg-orange-500/5 blur-[80px] rounded-full pointer-events-none group-hover:bg-orange-500/10 transition-colors duration-1000" />
          
          {/* Header */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 relative z-10">
            <div className="flex items-center gap-4">
              <motion.div whileHover={{ rotate: 180 }} transition={{ duration: 0.4 }} className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-orange-500/10 border border-orange-500/20 shadow-inner overflow-hidden relative">
                <FiRefreshCcw className="h-5 w-5 text-orange-400 relative z-10" />
              </motion.div>
              <div>
                <h1 className="text-2xl font-black text-white tracking-tight">Return Requests</h1>
                <p className="text-xs text-slate-500 mt-0.5">{state.returns.length} total request{state.returns.length !== 1 ? 's' : ''} processing</p>
              </div>
            </div>
          </div>

          {/* Table */}
          {state.returns.length === 0 ? (
            <motion.div
              variants={itemVariants}
              className="flex flex-col items-center justify-center gap-4 py-16 relative z-10"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/[0.04] border border-white/[0.06]">
                <FiRefreshCcw className="h-8 w-8 text-slate-500" />
              </div>
              <p className="text-base font-semibold text-slate-400">No return requests yet</p>
              <p className="text-sm text-slate-500">Return requests from customers will appear here.</p>
            </motion.div>
          ) : (
            <div className="overflow-x-auto no-scrollbar relative z-10">
              <GlassTable>
                <thead>
                  <tr>
                    <GlassTh>Order ID</GlassTh>
                    <GlassTh>Customer</GlassTh>
                    <GlassTh>Reason & Condition</GlassTh>
                    <GlassTh>Refund Breakdown</GlassTh>
                    <GlassTh>Date Req</GlassTh>
                    <GlassTh>Status</GlassTh>
                    <GlassTh>Resolution</GlassTh>
                  </tr>
                </thead>
                <tbody>
                  {state.returns.map((r) => {
                    const orderId = r.orderId?._id || r.orderId || '';
                    const orderIdStr = typeof orderId === 'string' ? orderId : orderId.toString();
                    const customerName = r.userId?.name || '—';
                    const customerEmail = r.userId?.email || '';
                    const isActing = !!acting[r._id];

                    return (
                      <motion.tr 
                        key={r._id}
                        variants={itemVariants}
                        layout
                        className="border-b border-white/[0.02] hover:bg-white/[0.02] transition-colors relative"
                      >
                        <GlassTd>
                          <span className="font-mono text-xs font-black tracking-widest text-slate-300">
                            #{orderIdStr.slice(-6).toUpperCase()}
                          </span>
                        </GlassTd>

                        <GlassTd>
                          <div>
                            <p className="font-bold text-white text-[13px]">{customerName}</p>
                            <p className="text-[10px] text-slate-500 truncate max-w-[140px] tracking-wide">{customerEmail}</p>
                          </div>
                        </GlassTd>

                        <GlassTd>
                          <div className="max-w-[220px]">
                            <p className="text-[11px] font-bold text-orange-400 mb-1 leading-tight uppercase tracking-widest">{r.condition || '—'}</p>
                            <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                              {r.reason || '—'}
                            </p>
                          </div>
                        </GlassTd>

                        <GlassTd>
                          <div className="space-y-2 min-w-[150px]">
                            <span className="inline-block rounded-md border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-300">
                              {r.refundMethod === 'online' ? `Online (${r.paymentMethod})` : 'Cash Return'}
                            </span>
                            
                            {r.refundMethod === 'online' && r.paymentMethod && (
                              <div className="text-[10px] text-slate-400 font-mono tracking-wide p-2 bg-[#080C14] rounded-lg border border-white/[0.05]">
                                {r.paymentMethod === 'upi' && r.paymentDetails?.upiId && (
                                  <p className="text-sky-300">UPI: {r.paymentDetails.upiId}</p>
                                )}
                                {r.paymentMethod === 'card' && r.paymentDetails && (
                                  <div className="space-y-0.5">
                                    <p className="text-emerald-300 font-sans font-bold">{r.paymentDetails.cardHolder}</p>
                                    <p>NUM: {r.paymentDetails.cardNumber}</p>
                                    <p>EXP: {r.paymentDetails.expiry} | CVV: ***</p>
                                  </div>
                                )}
                              </div>
                            )}

                            {r.deductionAmount !== undefined && r.refundAmount !== undefined && (
                              <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-[10px] p-2 bg-[#080C14]/50 rounded-lg border border-orange-500/10 space-y-0.5 font-bold tracking-wide">
                                <p className="text-emerald-400 flex justify-between">
                                  Refund: <span>₹{r.refundAmount.toLocaleString()}</span>
                                </p>
                                <p className="text-rose-400 flex justify-between">
                                  Deduct: <span>-₹{r.deductionAmount.toLocaleString()}</span>
                                </p>
                              </motion.div>
                            )}
                          </div>
                        </GlassTd>

                        <GlassTd>
                          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-widest text-center">
                            <p>{new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</p>
                            <p className="text-slate-500 text-[10px]">{new Date(r.createdAt).getFullYear()}</p>
                          </div>
                        </GlassTd>

                        <GlassTd>
                          <StatusBadge status={r.status} />
                        </GlassTd>

                        <GlassTd>
                          {r.status === 'pending' ? (
                            <div className="flex flex-col gap-2">
                              <motion.button
                                whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                                disabled={isActing}
                                onClick={() => handleAction(r._id, 'accept')}
                                className="flex justify-center items-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-bold whitespace-nowrap bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20 transition-colors disabled:opacity-50"
                              >
                                {isActing ? (
                                  <span className="h-3.5 w-3.5 rounded-full border-2 border-emerald-400/40 border-t-emerald-400 animate-spin" />
                                ) : (
                                  <FiCheck className="h-3.5 w-3.5" />
                                )}
                                Accept
                              </motion.button>
                              <motion.button
                                whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                                disabled={isActing}
                                onClick={() => handleAction(r._id, 'reject')}
                                className="flex justify-center items-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-bold whitespace-nowrap bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500/20 transition-colors disabled:opacity-50"
                              >
                                {isActing ? (
                                  <span className="h-3.5 w-3.5 rounded-full border-2 border-rose-400/40 border-t-rose-400 animate-spin" />
                                ) : (
                                  <FiX className="h-3.5 w-3.5" />
                                )}
                                Reject
                              </motion.button>
                            </div>
                          ) : (
                            <div className="flex justify-center items-center h-full">
                               <span className="text-[10px] text-slate-500/50 uppercase font-black tracking-widest bg-white/[0.02] px-2 py-1 rounded">Locked</span>
                            </div>
                          )}
                        </GlassTd>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </GlassTable>
            </div>
          )}
        </GlassCard>
      </motion.div>
    </motion.div>
  );
}

export default SellerReturns;
