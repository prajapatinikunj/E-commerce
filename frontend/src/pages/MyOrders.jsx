import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX, FiRotateCcw, FiCheckCircle, FiAlertCircle, FiLoader } from 'react-icons/fi';
import api from '../services/api';
import toast from 'react-hot-toast';
import { isOrderPaid, formatOrderPaymentMethodLabel } from '../utils/orderPayment';

/* ─── helpers ─── */
function canReturn(order) {
  if (order.orderStatus !== 'delivered') return false;
  if (order.returnStatus !== 'none') return false;
  if (!order.deliveredAt) return false;
  const diffDays = (Date.now() - new Date(order.deliveredAt).getTime()) / (1000 * 60 * 60 * 24);
  return diffDays <= 7;
}

function returnDaysLeft(order) {
  if (!order.deliveredAt) return 0;
  const diffDays = (Date.now() - new Date(order.deliveredAt).getTime()) / (1000 * 60 * 60 * 24);
  return Math.max(0, Math.ceil(7 - diffDays));
}

function returnWindowExpired(order) {
  if (order.orderStatus !== 'delivered') return false;
  if (order.returnStatus !== 'none') return false;
  if (!order.deliveredAt) return false;
  const diffDays = (Date.now() - new Date(order.deliveredAt).getTime()) / (1000 * 60 * 60 * 24);
  return diffDays > 7;
}

/* ─── status badge ─── */
function ReturnBadge({ returnStatus }) {
  if (returnStatus === 'requested') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-500/15 border border-orange-500/30 px-3 py-1 text-xs font-bold text-orange-300">
        <FiRotateCcw className="h-3.5 w-3.5" />
        Return Requested — Awaiting seller approval
      </span>
    );
  }
  if (returnStatus === 'approved') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-300">
        <FiCheckCircle className="h-3.5 w-3.5" />
        Return Successful
      </span>
    );
  }
  if (returnStatus === 'rejected') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 border border-red-500/30 px-3 py-1 text-xs font-bold text-red-300">
        <FiAlertCircle className="h-3.5 w-3.5" />
        Return Rejected
      </span>
    );
  }
  return null;
}

/* ─── 2-step return modal ─── */
/* ─── main component ─── */
function MyOrders() {
  const [state, setState] = useState({ loading: true, orders: [] });

  const loadOrders = useCallback(async () => {
    setState((s) => ({ ...s, loading: true }));
    try {
      const { data } = await api.get('/orders/my-orders');
      setState({ loading: false, orders: data?.data || [] });
    } catch {
      setState({ loading: false, orders: [] });
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  if (state.loading) {
    return (
      <div className="space-y-3 p-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-white/[0.03] border border-white/[0.05]" />
        ))}
      </div>
    );
  }

  if (!state.orders.length) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-white/[0.06] bg-[#0E1424]/60 p-12 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/[0.05]">
          <FiRotateCcw className="h-8 w-8 text-slate-500" />
        </div>
        <p className="text-base font-semibold text-slate-300">No orders yet</p>
        <p className="text-sm text-slate-500">Your orders will appear here once you place them.</p>
      </div>
    );
  }

  const statusColor = (status) => {
    if (status === 'delivered') return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
    if (status === 'cancelled') return 'text-red-400 bg-red-500/10 border-red-500/20';
    if (status === 'shipped') return 'text-sky-400 bg-sky-500/10 border-sky-500/20';
    return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
  };

  return (
    <>
      <div className="space-y-4">
        <h1 className="text-xl font-black tracking-tight text-white mb-2">Your Orders</h1>
        {state.orders.map((o) => (
          <motion.div
            key={o._id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-white/[0.06] bg-[#0E1424]/70 p-5 backdrop-blur-sm shadow-lg"
          >
            {/* Header row */}
            <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
              <div>
                <p className="font-mono text-sm font-black tracking-widest text-white">
                  #{o._id.slice(-6).toUpperCase()}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </p>
              </div>
              <p className="text-lg font-black text-white">
                ₹{Number(o.totalPrice || 0).toLocaleString('en-IN')}
              </p>
            </div>

            {/* Status row */}
            <div className="flex flex-wrap gap-2 mb-3">
              <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold capitalize ${statusColor(o.orderStatus)}`}>
                {o.orderStatus || 'pending'}
              </span>
              <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${isOrderPaid(o) ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-amber-500/10 border-amber-500/20 text-amber-400'}`}>
                {isOrderPaid(o) ? 'Paid' : 'Payment Pending'}
              </span>
              <span className="inline-flex items-center rounded-full border border-white/[0.07] bg-white/[0.04] px-2.5 py-0.5 text-[11px] text-slate-400">
                {formatOrderPaymentMethodLabel(o.paymentMethod)}
              </span>
            </div>

            {/* Return status */}
            {o.returnStatus && o.returnStatus !== 'none' && (
              <div className="mb-3">
                <ReturnBadge returnStatus={o.returnStatus} />
              </div>
            )}

            {/* Return window messages */}
            {canReturn(o) && (
              <p className="mb-3 text-xs font-semibold text-amber-400">
                ⏳ Return available for {returnDaysLeft(o)} more day{returnDaysLeft(o) !== 1 ? 's' : ''}
              </p>
            )}
            {returnWindowExpired(o) && (
              <p className="mb-3 text-xs text-slate-500">Return window expired</p>
            )}

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-white/[0.05]">
              <Link
                to={`/order/${o._id}`}
                className="text-xs font-semibold text-orange-400 hover:text-orange-300 transition-colors"
              >
                View order details →
              </Link>

              {canReturn(o) && (
                <Link
                  to={`/order/${o._id}`}
                  className="ml-auto flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-orange-500 px-4 py-2 text-xs font-black text-white shadow-md shadow-rose-500/20 hover:shadow-rose-500/40 transition-all hover:brightness-110"
                >
                  <FiRotateCcw className="h-3.5 w-3.5" />
                  Initiate Return
                </Link>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </>
  );
}

export default MyOrders;
