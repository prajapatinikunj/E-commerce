import { useEffect, useState, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import api from '../../services/api';
import { Doughnut, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, PointElement, LineElement,
  ArcElement, Tooltip, Legend, Filler,
} from 'chart.js';
import {
  FiUsers, FiShoppingBag, FiPackage, FiDollarSign,
  FiAlertCircle, FiTrendingUp, FiArrowUp, FiArrowDown,
  FiRefreshCw,
} from 'react-icons/fi';
import { isOrderPaid } from '../../utils/orderPayment';
import { GlassCard, GlassTable, GlassTh, GlassTd, GlassTr } from '../../components/GlassUI';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Tooltip, Legend, Filler);

const CHART_COLORS = {
  primary: '#f97316',
  primaryLight: 'rgba(249,115,22,0.12)',
  blue: '#3b82f6',
  green: '#10b981',
  red: '#ef4444',
  amber: '#f59e0b',
  slate: '#64748b',
};

/* ── easing helper ──────────────────────────────────────── */
function easeOutQuart(t) {
  return 1 - Math.pow(1 - t, 4);
}

/* ── Count-Up hook using RAF (Req 1) ────────────────────── */
function useCountUp(end, duration = 1500, enabled = true) {
  const [value, setValue] = useState(0);
  const rafRef = useRef(null);

  useEffect(() => {
    if (!enabled || end === 0) { setValue(end); return; }
    const startTime = performance.now();
    const animate = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      setValue(Math.round(easeOutQuart(progress) * end));
      if (progress < 1) rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [end, duration, enabled]);

  return value;
}

/* ── Skeleton Loader ────────────────────────────────────── */
function SkeletonLoader() {
  return (
    <div className="space-y-6">
      <div className="h-9 w-56 animate-pulse rounded-xl bg-white/[0.05]" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-32 animate-pulse rounded-2xl bg-white/[0.04] border border-white/[0.05]" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="h-80 animate-pulse rounded-2xl bg-white/[0.04] lg:col-span-2 border border-white/[0.05]" />
        <div className="h-80 animate-pulse rounded-2xl bg-white/[0.04] border border-white/[0.05]" />
      </div>
    </div>
  );
}

/* ── Error state ────────────────────────────────────────── */
function ErrorState({ onRetry }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-red-500/20 bg-red-500/5 p-12 text-center"
    >
      <FiAlertCircle className="h-10 w-10 text-red-400/70" />
      <div>
        <p className="text-sm font-semibold text-white/80">Failed to load dashboard</p>
        <p className="mt-1 text-xs text-white/40">Check your API connection and try again.</p>
      </div>
      <motion.button
        whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
        onClick={onRetry}
        className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-2 text-xs font-semibold text-white/70 transition hover:bg-white/[0.08] hover:text-white"
      >
        <FiRefreshCw className="h-3.5 w-3.5" /> Retry
      </motion.button>
    </motion.div>
  );
}

/* ── Single stat card with count-up (Req 1-4) ──────────── */
function StatCard({ stat, index, show }) {
  const displayValue = useCountUp(stat.value, 1500, show);

  return (
    <GlassCard hoverEffect delay={index * 0.1}>
      <div className="flex items-start justify-between gap-3 p-5">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">{stat.label}</p>

          <p className="mt-2 text-2xl font-black tracking-tight text-white tabular-nums">
            {stat.prefix}{displayValue.toLocaleString()}
          </p>

          {/* Trend badge */}
          {stat.trend !== undefined && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 + 0.4 }}
              className={`mt-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold border ${
                stat.trend >= 0
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  : 'bg-red-500/10 text-red-400 border-red-500/20'
              }`}
            >
              {stat.trend >= 0 ? <FiArrowUp className="h-3 w-3" /> : <FiArrowDown className="h-3 w-3" />}
              {Math.abs(stat.trend)}%
            </motion.div>
          )}

          <p className="mt-2 text-[11px] text-slate-500 leading-relaxed">{stat.sub}</p>
        </div>

        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-black/20 ${stat.color} transition-transform duration-300 hover:scale-110 shadow-inner border border-white/[0.04]`}>
          <stat.icon className="text-xl" />
        </div>
      </div>
    </GlassCard>
  );
}

/* ── Main Component ─────────────────────────────────────── */
function AdminDashboard() {
  const [state, setState] = useState({ loading: true, data: null, error: false });

  const fetchData = useCallback(() => {
    setState({ loading: true, data: null, error: false });
    let isMounted = true;
    (async () => {
      try {
        const { data } = await api.get('/admin/dashboard');
        if (!isMounted) return;
        setState({ loading: false, data: data.data ?? null, error: false });
      } catch {
        if (!isMounted) return;
        setState({ loading: false, data: null, error: true });
      }
    })();
    return () => { isMounted = false; };
  }, []);

  useEffect(() => { return fetchData(); }, [fetchData]);

  /* ── Skeleton ── */
  if (state.loading) return <SkeletonLoader />;

  /* ── Error ── */
  if (state.error || !state.data) return <ErrorState onRetry={fetchData} />;

  const d = state.data;

  /* ── Data derivation (null-safe) ── */
  const monthly = (d.monthlyRevenue || []).map((m) => ({
    label: `${String(m._id?.month ?? '').padStart(2, '0')}/${m._id?.year ?? ''}`,
    revenue: m.revenue ?? 0,
  }));
  const statusCounts = d.orderStatusCounts30d || [];
  const statusLabels = statusCounts.map((s) => (s._id || '').toString());
  const statusValues = statusCounts.map((s) => s.count ?? 0);
  const adminCommission = d.commission?.adminCommission ?? 0;
  const sellerAmount    = d.commission?.sellerAmount ?? 0;

  const stats = [
    {
      label: 'Customers', value: d.totalUsers ?? 0, prefix: '', trend: 8,
      sub: 'Active marketplace buyers',
      icon: FiUsers, color: 'bg-orange-500/15 text-orange-400',
    },
    {
      label: 'Sellers', value: d.totalSellers ?? 0, prefix: '', trend: 3,
      sub: `Pending approvals: ${d.pendingSellerApps ?? 0}`,
      icon: FiShoppingBag, color: 'bg-emerald-500/15 text-emerald-400',
    },
    {
      label: 'Products', value: d.totalProducts ?? 0, prefix: '', trend: -2,
      sub: `Low stock alerts: ${(d.lowStock || []).length}`,
      icon: FiPackage, color: 'bg-blue-500/15 text-blue-400',
    },
    {
      label: 'Total Revenue', value: d.totalSales ?? 0, prefix: '₹', trend: 12,
      sub: `Return rate (30d): ${Number(d.returnRate30d ?? 0).toFixed(2)}%`,
      icon: FiDollarSign, color: 'bg-amber-500/15 text-amber-400',
    },
    {
      label: 'Admin Commission (3%)', value: adminCommission, prefix: '₹', trend: undefined,
      sub: 'Cut from successful payments',
      icon: FiDollarSign, color: 'bg-red-500/15 text-red-400',
    },
    {
      label: 'Seller Payout (97%)', value: sellerAmount, prefix: '₹', trend: undefined,
      sub: 'Net earnings allocated to sellers',
      icon: FiTrendingUp, color: 'bg-emerald-500/15 text-emerald-400',
    },
  ];

  /* ── Chart options ── */
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { labels: { color: '#64748b', font: { size: 11 } } } },
    scales: {
      x: {
        ticks: { color: '#64748b', font: { size: 10 } },
        grid: { color: 'rgba(148,163,184,0.06)' },
      },
      y: {
        ticks: { color: '#64748b', font: { size: 10 }, callback: (v) => `₹${v}` },
        grid: { color: 'rgba(148,163,184,0.06)' },
      },
    },
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom', labels: { color: '#64748b', padding: 14, font: { size: 11 } } },
    },
    cutout: '72%',
  };

  /* ── Removed Shared panel class string in favor of GlassCard ── */

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <h1 className="text-2xl font-black tracking-tight text-white">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">Real-time overview of your marketplace</p>
      </motion.div>

      {/* ── Stat cards (stagger from bottom) ── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((stat, i) => (
          <StatCard key={stat.label} stat={stat} index={i} show={!state.loading} />
        ))}
      </div>

      {/* ── Charts row ── */}
      <div className="grid gap-6 lg:grid-cols-3">
        <GlassCard delay={0.6} className="lg:col-span-2 p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <FiTrendingUp className="text-orange-400" />
              Revenue Analytics
            </h2>
            <span className="rounded-full bg-white/[0.04] border border-white/[0.06] px-2.5 py-1 text-[11px] text-slate-500">
              Paid orders only
            </span>
          </div>
          <div className="h-[260px]">
            <Line options={chartOptions} data={{
              labels: monthly.map((m) => m.label),
              datasets: [{
                label: 'Revenue',
                data: monthly.map((m) => m.revenue),
                borderColor: CHART_COLORS.primary,
                backgroundColor: CHART_COLORS.primaryLight,
                tension: 0.4,
                fill: true,
                pointRadius: 4,
                pointBackgroundColor: CHART_COLORS.primary,
                pointBorderColor: '#0E1424',
                pointBorderWidth: 2,
              }],
            }} />
          </div>
          {monthly.length === 0 && <p className="mt-2 text-xs text-slate-500">No revenue data yet.</p>}
        </GlassCard>

        <GlassCard delay={0.7} className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Orders (30d)</h2>
            <span className="text-[11px] text-slate-500">{d.orders30d ?? 0} total</span>
          </div>
          <div className="h-[260px]">
            <Doughnut options={doughnutOptions} data={{
              labels: statusLabels.map((s) => s.charAt(0).toUpperCase() + s.slice(1)),
              datasets: [{
                data: statusValues,
                backgroundColor: [
                  CHART_COLORS.blue, CHART_COLORS.primary, CHART_COLORS.green,
                  CHART_COLORS.red, CHART_COLORS.slate,
                ],
                borderWidth: 0,
                hoverOffset: 6,
              }],
            }} />
          </div>
          {statusLabels.length === 0 && <p className="mt-2 text-xs text-slate-500">No order data yet.</p>}
        </GlassCard>
      </div>

      {/* ── Low stock + Seller perf ── */}
      <div className="grid gap-6 lg:grid-cols-3">
        <GlassCard delay={0.8} className="lg:col-span-2 p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <FiAlertCircle className="text-amber-400" /> Low Stock Alerts
            </h2>
            <span className="text-[11px] text-slate-500">Threshold ≤ 5</span>
          </div>
          {(d.lowStock || []).length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/[0.06] bg-white/[0.02] p-6 text-center text-xs text-slate-500">
              ✓ No low stock products right now
            </div>
          ) : (
            <GlassTable>
              <thead>
                <tr>
                  <GlassTh>Product</GlassTh>
                  <GlassTh>Category</GlassTh>
                  <GlassTh>Stock</GlassTh>
                  <GlassTh>Seller</GlassTh>
                </tr>
              </thead>
              <tbody>
                {d.lowStock.map((p) => (
                  <GlassTr key={p._id}>
                    <GlassTd><span className="font-medium">{p.title}</span></GlassTd>
                    <GlassTd>{p.category}</GlassTd>
                    <GlassTd>
                      <span className="rounded-full bg-red-500/15 px-2.5 py-1 text-[11px] font-bold text-red-400 border border-red-500/20 shadow-inner">
                        {p.stock}
                      </span>
                    </GlassTd>
                    <GlassTd>{p.sellerId?.name || '—'}</GlassTd>
                  </GlassTr>
                ))}
              </tbody>
            </GlassTable>
          )}
        </GlassCard>

        <GlassCard delay={0.9} className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Seller Performance</h2>
            <span className="text-[11px] text-slate-500">Last 30 days</span>
          </div>
          {(d.sellerPerformance || []).length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/[0.06] bg-white/[0.02] p-6 text-center text-xs text-slate-500">
              No performance data yet.
            </div>
          ) : (
            <div className="space-y-3">
              {d.sellerPerformance.map((s) => (
                <div key={s.sellerId} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 transition-colors hover:bg-white/[0.04]">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-semibold text-white">{s.sellerName || 'Seller'}</p>
                      <p className="text-[11px] text-slate-500">{s.sellerEmail || '—'}</p>
                    </div>
                    <p className="text-sm font-bold text-orange-400">₹{Number(s.revenue ?? 0).toLocaleString()}</p>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-[11px]">
                    {[
                      { label: 'Orders', val: s.ordersCount ?? 0 },
                      { label: 'Items', val: s.itemsSold ?? 0 },
                      { label: 'Per order', val: s.ordersCount ? Math.round((s.itemsSold / s.ordersCount) * 10) / 10 : 0 },
                    ].map((m) => (
                      <div key={m.label} className="rounded-lg bg-white/[0.03] border border-white/[0.05] p-2 text-center">
                        <p className="font-bold text-white">{m.val}</p>
                        <p className="text-slate-500">{m.label}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      {/* ── Recent Orders ── */}
      <GlassCard delay={1.0} className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Recent Orders</h2>
          <span className="text-[11px] text-slate-500">Latest 10</span>
        </div>
        {(d.recentOrders || []).length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/[0.06] bg-white/[0.02] p-6 text-center text-xs text-slate-500">
            No orders yet.
          </div>
        ) : (
          <GlassTable>
            <thead>
              <tr>
                <GlassTh>Order</GlassTh>
                <GlassTh>Payment</GlassTh>
                <GlassTh>Fulfillment</GlassTh>
                <GlassTh>Total</GlassTh>
              </tr>
            </thead>
            <tbody>
              {d.recentOrders.map((o) => (
                <GlassTr key={o._id}>
                  <GlassTd>
                    <span className="font-mono font-semibold">#{o._id.slice(-6).toUpperCase()}</span>
                  </GlassTd>
                  <GlassTd>
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold border shadow-inner ${
                      isOrderPaid(o)
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : 'bg-amber-500/10 text-amber-300 border-amber-500/20'
                    }`}>
                      {isOrderPaid(o) ? 'Paid' : 'Pending'}
                    </span>
                  </GlassTd>
                  <GlassTd>
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize border shadow-inner ${
                      o.orderStatus === 'delivered'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : o.orderStatus === 'cancelled'
                        ? 'bg-red-500/10 text-red-400 border-red-500/20'
                        : 'bg-slate-700/40 text-slate-400 border-white/[0.06]'
                    }`}>
                      {o.orderStatus}
                    </span>
                  </GlassTd>
                  <GlassTd>
                    <span className="font-bold text-orange-400">
                      ₹{Number(o.totalPrice ?? 0).toLocaleString()}
                    </span>
                  </GlassTd>
                </GlassTr>
              ))}
            </tbody>
          </GlassTable>
        )}
      </GlassCard>
    </div>
  );
}

export default AdminDashboard;
