import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import { FiPackage, FiRefreshCcw, FiCheckCircle, FiClock, FiTruck, FiHome, FiXCircle } from 'react-icons/fi';

const STEPS = [
  { key: 'pending',    label: 'Order Placed',  icon: FiClock },
  { key: 'processing', label: 'Processing',    icon: FiPackage },
  { key: 'shipped',    label: 'Shipped',       icon: FiTruck },
  { key: 'delivered',  label: 'Delivered',     icon: FiHome },
];

const STATUS_COLOR = {
  pending:    'text-amber-400 bg-amber-500/10 border-amber-500/20',
  processing: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
  shipped:    'text-violet-400 bg-violet-500/10 border-violet-500/20',
  delivered:  'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  cancelled:  'text-rose-400 bg-rose-500/10 border-rose-500/20',
};

function TrackOrder() {
  const { id } = useParams();
  const [state, setState] = useState({ loading: true, order: null, error: null });

  const load = async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const { data } = await api.get(`/orders/${id}`);
      setState({ loading: false, order: data.data, error: null });
    } catch (err) {
      setState({ loading: false, order: null, error: err.response?.data?.message || 'Order not found.' });
    }
  };

  useEffect(() => {
    load();
    // Auto-refresh every 30 seconds to pick up admin/seller status changes
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, [id]);

  if (state.loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="h-8 w-8 rounded-full border-2 border-orange-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (state.error || !state.order) {
    return (
      <div className="rounded-2xl border border-white/[0.06] bg-[#0E1424]/60 p-10 text-center">
        <FiXCircle className="mx-auto mb-3 h-10 w-10 text-rose-400" />
        <p className="text-sm font-semibold text-slate-300">{state.error || 'Order not found.'}</p>
        <Link to="/my-orders" className="mt-4 inline-block text-xs text-orange-400 hover:underline">← Back to orders</Link>
      </div>
    );
  }

  const order = state.order;
  const status = (order.orderStatus || 'pending').toLowerCase();
  const isCancelled = status === 'cancelled';
  const currentIndex = STEPS.findIndex((s) => s.key === status);
  const activeIndex = isCancelled ? -1 : (currentIndex === -1 ? 0 : currentIndex);

  return (
    <div className="space-y-5">
      {/* Header card */}
      <div className="rounded-2xl border border-white/[0.06] bg-[#0E1424]/60 backdrop-blur-xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Order ID</p>
          <p className="font-mono text-sm text-slate-300 break-all">{order._id}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border capitalize ${STATUS_COLOR[status] || STATUS_COLOR.pending}`}>
            {isCancelled ? <FiXCircle /> : <FiCheckCircle />}
            {status}
          </span>
          <button
            onClick={load}
            className="flex items-center gap-1.5 rounded-xl border border-white/[0.06] bg-white/[0.03] px-3 py-1.5 text-xs font-semibold text-slate-400 hover:text-white hover:bg-white/[0.07] transition-all"
          >
            <FiRefreshCcw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      </div>

      {/* Track steps */}
      <div className="rounded-2xl border border-white/[0.06] bg-[#0E1424]/60 backdrop-blur-xl p-6">
        <h2 className="mb-6 text-sm font-bold text-white tracking-tight flex items-center gap-2">
          <FiTruck className="text-orange-400" /> Track Your Order
        </h2>

        {isCancelled ? (
          <div className="flex items-center gap-4 rounded-xl border border-rose-500/20 bg-rose-500/10 px-5 py-4">
            <FiXCircle className="h-8 w-8 shrink-0 text-rose-400" />
            <div>
              <p className="font-bold text-rose-300">Order Cancelled</p>
              <p className="text-xs text-slate-400 mt-0.5">This order has been cancelled.</p>
            </div>
          </div>
        ) : (
          <div className="relative">
            {/* Connector line */}
            <div className="absolute left-5 top-5 bottom-5 w-0.5 bg-white/[0.06] hidden sm:block" />
            <div
              className="absolute left-5 top-5 w-0.5 bg-gradient-to-b from-orange-500 to-orange-400 hidden sm:block transition-all duration-700"
              style={{ height: `${activeIndex <= 0 ? 0 : (activeIndex / (STEPS.length - 1)) * 100}%` }}
            />

            <div className="space-y-1">
              {STEPS.map((step, idx) => {
                const StepIcon = step.icon;
                const isDone      = idx < activeIndex;
                const isCurrent   = idx === activeIndex;
                const isPending   = idx > activeIndex;

                return (
                  <div key={step.key} className={`relative flex items-center gap-4 rounded-xl px-4 py-3.5 transition-all ${isCurrent ? 'bg-orange-500/10 border border-orange-500/20' : 'border border-transparent'}`}>
                    {/* Step icon circle */}
                    <div className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 text-base transition-all duration-500 ${
                      isDone    ? 'border-orange-500 bg-orange-500 text-black shadow-[0_0_12px_rgba(249,115,22,0.5)]' :
                      isCurrent ? 'border-orange-400 bg-orange-500/20 text-orange-400 shadow-[0_0_20px_rgba(249,115,22,0.3)] animate-pulse' :
                                  'border-white/[0.10] bg-white/[0.03] text-slate-600'
                    }`}>
                      {isDone ? <FiCheckCircle className="h-5 w-5" /> : <StepIcon className="h-5 w-5" />}
                    </div>

                    <div className="flex-1">
                      <p className={`text-sm font-bold transition-colors ${
                        isDone    ? 'text-orange-300' :
                        isCurrent ? 'text-white' :
                                    'text-slate-600'
                      }`}>
                        {step.label}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {isDone    ? '✓ Completed' :
                         isCurrent ? '⟳ In progress — updated by seller/admin' :
                                     'Waiting...'}
                      </p>
                    </div>

                    {/* Step number badge */}
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      isDone    ? 'text-orange-400 bg-orange-500/10' :
                      isCurrent ? 'text-orange-300 bg-orange-500/15' :
                                  'text-slate-700 bg-white/[0.03]'
                    }`}>
                      {idx + 1}/{STEPS.length}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Order summary */}
      <div className="rounded-2xl border border-white/[0.06] bg-[#0E1424]/60 backdrop-blur-xl p-5">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Order Summary</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Total', value: `₹${Number(order.totalPrice || 0).toLocaleString()}` },
            { label: 'Payment', value: order.paymentStatus || 'Pending' },
            { label: 'Items', value: order.orderItems?.length || 0 },
            { label: 'Placed', value: order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—' },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-white/[0.05] bg-white/[0.02] px-3 py-2.5">
              <p className="text-[10px] text-slate-500 uppercase tracking-widest">{item.label}</p>
              <p className="text-sm font-bold text-white mt-0.5 capitalize">{item.value}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="text-center">
        <Link to="/my-orders" className="text-xs text-slate-500 hover:text-orange-400 transition-colors">
          ← Back to My Orders
        </Link>
      </div>
    </div>
  );
}

export default TrackOrder;
