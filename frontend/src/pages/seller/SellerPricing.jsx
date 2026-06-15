import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { FiDollarSign, FiShoppingBag, FiPercent, FiTrendingUp, FiClock } from 'react-icons/fi';
import { GlassCard, GlassTable, GlassTh, GlassTd, GlassTr } from '../../components/GlassUI';

const formatCurrency = (n) => `₹${Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

const PERIODS = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'all', label: 'All Time' },
];

const CARD_META = [
  { key: 'totalOrders',     label: 'Total Orders',      icon: FiShoppingBag,  color: 'text-blue-400',    bg: 'from-blue-500/20 to-blue-400/5',    fmt: (v) => v ?? 0 },
  { key: 'totalSales',      label: 'Total Sales',        icon: FiDollarSign,   color: 'text-orange-400',  bg: 'from-orange-500/20 to-orange-400/5', fmt: (v) => formatCurrency(v ?? 0) },
  { key: 'adminCut',        label: 'Admin Cut (3%)',     icon: FiPercent,      color: 'text-rose-400',    bg: 'from-rose-500/20 to-rose-400/5',    fmt: (v) => formatCurrency(v ?? 0) },
  { key: 'netEarnings',     label: 'Net Earnings',       icon: FiTrendingUp,   color: 'text-emerald-400', bg: 'from-emerald-500/20 to-emerald-400/5', fmt: (v) => formatCurrency(v ?? 0), highlight: true },
  { key: 'pendingPayments', label: 'Pending Payments',   icon: FiClock,        color: 'text-amber-400',   bg: 'from-amber-500/20 to-amber-400/5',  fmt: (v) => formatCurrency(v ?? 0) },
];

function getStatusBadgeClass(status) {
  const s = (status || '').toLowerCase();
  if (s === 'paid')     return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20';
  if (s === 'pending')  return 'bg-amber-500/15 text-amber-300 border-amber-500/20';
  if (s === 'refunded') return 'bg-sky-500/15 text-sky-400 border-sky-500/20';
  if (s === 'failed')   return 'bg-red-500/15 text-red-400 border-red-500/20';
  return 'bg-slate-500/15 text-slate-400 border-slate-500/20';
}

function SellerPricing() {
  const [state, setState] = useState({ loading: true, summary: null, rows: [] });
  const [period, setPeriod] = useState('all');

  const load = async () => {
    try {
      const { data } = await api.get(`/seller/pricing?period=${period}`);
      setState({
        loading: false,
        summary: data.data?.summary || {},
        rows: data.data?.rows || [],
      });
    } catch (err) {
      setState({ loading: false, summary: null, rows: [] });
      toast.error(err.response?.data?.message || 'Failed to load pricing data');
    }
  };

  useEffect(() => { load(); }, [period]);

  if (state.loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 skeleton rounded-xl" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[1,2,3,4,5].map((i) => <div key={i} className="h-28 skeleton rounded-2xl" />)}
        </div>
        <div className="h-64 skeleton rounded-2xl" />
      </div>
    );
  }

  const s = state.summary || {};

  return (
    <div className="space-y-6">

      {/* Header + Period Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <FiDollarSign className="text-orange-400" /> Pricing &amp; Revenue
          </h1>
          <p className="mt-1 text-sm text-slate-400">Track earnings, commissions, and per-order breakdowns.</p>
        </div>
        <div className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-black/20 p-1 backdrop-blur-md">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              onClick={() => setPeriod(p.value)}
              className={`rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all duration-200 ${
                period === p.value
                  ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-black shadow-lg shadow-orange-500/25'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {CARD_META.map(({ key, label, icon: Icon, color, bg, fmt, highlight }, i) => (
          <motion.div
            key={key}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className={`relative overflow-hidden rounded-2xl border bg-[#050810]/40 backdrop-blur-3xl p-5 ${
              highlight
                ? 'border-orange-500/25 shadow-[0_0_25px_rgba(249,115,22,0.15)]'
                : 'border-white/[0.08]'
            }`}
          >
            {/* Ambient glow */}
            <div className={`absolute top-0 right-0 w-20 h-20 bg-gradient-to-br ${bg} blur-2xl opacity-50 -translate-y-1/2 translate-x-1/2 pointer-events-none`} />
            <div className={`flex h-9 w-9 items-center justify-center rounded-xl bg-black/20 ${color} mb-3 border border-white/[0.04] shadow-inner`}>
              <Icon className="h-4 w-4" />
            </div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{label}</p>
            <p className={`mt-1.5 text-lg font-black tracking-tight ${highlight ? 'text-orange-400' : 'text-white'}`}>
              {fmt(
                key === 'totalSales'   ? (s.totalSales ?? s.totalRevenue ?? 0)
                : key === 'totalOrders' ? s.totalOrders
                : s[key]
              )}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Order Revenue Table */}
      <GlassCard className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-white">Order Payment Details</h2>
            <p className="mt-0.5 text-xs text-slate-500">{state.rows.length} records for selected period</p>
          </div>
        </div>
        <GlassTable>
          <thead>
            <tr>
              <GlassTh>Order ID</GlassTh>
              <GlassTh>Product</GlassTh>
              <GlassTh>Qty</GlassTh>
              <GlassTh className="text-right">Base Price</GlassTh>
              <GlassTh className="text-right">Discount</GlassTh>
              <GlassTh className="text-right">Final Price</GlassTh>
              <GlassTh>Payment Status</GlassTh>
              <GlassTh>Method</GlassTh>
              <GlassTh className="text-right">Revenue Earned</GlassTh>
            </tr>
          </thead>
          <tbody>
            {state.rows.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-16 text-center">
                  <FiDollarSign className="mx-auto mb-3 h-10 w-10 text-slate-600" />
                  <p className="text-sm font-semibold text-slate-400">No order data for the selected period.</p>
                </td>
              </tr>
            ) : (
              state.rows.map((row, idx) => (
                <GlassTr key={`${row.orderId}-${idx}`}>
                  <GlassTd>
                    <span className="font-mono text-xs font-bold tracking-wider text-white">
                      #{String(row.orderId).slice(-6).toUpperCase()}
                    </span>
                  </GlassTd>
                  <GlassTd><span className="font-semibold text-slate-200">{row.product || '–'}</span></GlassTd>
                  <GlassTd><span className="font-semibold text-slate-300">{row.quantity}</span></GlassTd>
                  <GlassTd className="text-right"><span className="font-semibold text-slate-300">{formatCurrency(row.basePrice)}</span></GlassTd>
                  <GlassTd className="text-right">
                    {row.discount > 0
                      ? <span className="text-red-400 font-semibold">-{formatCurrency(row.discount)}</span>
                      : <span className="text-slate-600">—</span>
                    }
                  </GlassTd>
                  <GlassTd className="text-right"><span className="font-bold text-white">{formatCurrency(row.finalPrice)}</span></GlassTd>
                  <GlassTd>
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold border shadow-inner ${getStatusBadgeClass(row.paymentStatus)}`}>
                      {row.paymentStatus || '–'}
                    </span>
                  </GlassTd>
                  <GlassTd><span className="capitalize text-slate-400 font-semibold">{row.paymentMethod || '–'}</span></GlassTd>
                  <GlassTd className="text-right">
                    <span className="font-black text-orange-400">{formatCurrency(row.revenue)}</span>
                  </GlassTd>
                </GlassTr>
              ))
            )}
          </tbody>
        </GlassTable>
      </GlassCard>
    </div>
  );
}

export default SellerPricing;
