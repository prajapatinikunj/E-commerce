import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from 'chart.js';
import { FiDollarSign, FiCreditCard, FiPieChart, FiTrendingUp, FiFilter, FiCalendar } from 'react-icons/fi';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const methodLabel = (m) => {
  const x = (m || '').toString();
  if (x === 'upi') return 'UPI';
  if (x === 'credit_card') return 'Credit Card';
  if (x === 'debit_card') return 'Debit Card';
  if (x === 'cod') return 'COD';
  return x.replace(/_/g, ' ') || '—';
};

/* ── Animation Variants ── */
const containerVariants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.1 } } };
const cardVariants = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } } };
const tableVariants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.05 } } };
const rowVariants = { hidden: { opacity: 0, x: -10 }, visible: { opacity: 1, x: 0 } };

function AdminPayments() {
  const [state, setState] = useState({ loading: true, summary: null, payments: [] });
  const [status, setStatus] = useState('');
  const [method, setMethod] = useState('');

  const query = useMemo(() => {
    const q = new URLSearchParams();
    if (status) q.set('status', status);
    if (method) q.set('method', method);
    return q.toString();
  }, [status, method]);

  const load = async () => {
    const [summaryRes, listRes] = await Promise.all([
      api.get('/admin/payments/summary'),
      api.get(`/admin/payments${query ? `?${query}` : ''}`),
    ]);
    setState({
      loading: false,
      summary: summaryRes.data.data,
      payments: listRes.data.data,
    });
  };

  useEffect(() => {
    setState((s) => ({ ...s, loading: true }));
    load().catch(() => setState({ loading: false, summary: null, payments: [] }));
  }, [query]);

  if (state.loading && !state.summary) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-3xl bg-white/[0.05]" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-3xl bg-white/[0.05]" />
        <div className="h-96 animate-pulse rounded-3xl bg-white/[0.05]" />
      </div>
    );
  }

  const sum = state.summary;
  const perMethod = sum?.perMethod || [];

  return (
    <div className="space-y-8">
      {/* ── Page Header ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
              <FiDollarSign />
            </div>
            Pricing & Revenue
          </h1>
          <p className="mt-1 text-sm text-slate-400">Manage marketplace transactions, commissions, and seller payouts.</p>
        </div>
        <div className="flex items-center gap-3">
           <div className="flex bg-[#0E1424]/80 backdrop-blur-xl border border-white/[0.1] rounded-xl p-1 shadow-2xl">
              {['Today', 'This Week', 'This Month', 'All Time'].map((t) => (
                 <button key={t} className={`px-4 py-1.5 text-[11px] font-bold uppercase tracking-wider rounded-lg transition-all ${t === 'All Time' ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20' : 'text-slate-500 hover:text-white'}`}>
                   {t}
                 </button>
              ))}
           </div>
        </div>
      </div>

      {/* ── KPI Grid ── */}
      <motion.div variants={containerVariants} initial="hidden" animate="visible" className="grid gap-4 sm:grid-cols-3">
        {/* Total Received */}
        <motion.div variants={cardVariants} whileHover={{ y: -5 }} className="relative overflow-hidden rounded-3xl border border-white/[0.05] bg-[#0E1424]/60 backdrop-blur-2xl p-6 group">
           <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-30 transition-opacity">
              <FiTrendingUp className="text-6xl text-amber-400" />
           </div>
           <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-amber-500/20 blur-[50px] rounded-full pointer-events-none" />
           <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest relative z-10 flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Total Received</p>
           <p className="mt-3 text-3xl font-black text-white relative z-10 tracking-tight">₹{Number(sum?.totalReceived || 0).toLocaleString()}</p>
           <p className="mt-2 text-[11px] text-slate-500 font-medium relative z-10">{sum?.paymentCount || 0} successful payments</p>
        </motion.div>

        {/* Payouts & Commission */}
        <motion.div variants={cardVariants} whileHover={{ y: -5 }} className="relative overflow-hidden rounded-3xl border border-white/[0.05] bg-[#111827]/60 backdrop-blur-2xl p-6 group">
           <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-30 transition-opacity">
              <FiCreditCard className="text-6xl text-emerald-400" />
           </div>
           <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest relative z-10 flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Seller Payouts (Est.)</p>
           <p className="mt-3 text-3xl font-black text-white relative z-10 tracking-tight">₹{Number(sum?.sellerAmount || 0).toLocaleString()}</p>
           <p className="mt-2 text-[11px] font-bold text-emerald-400/80 bg-emerald-400/10 inline-flex px-2 py-0.5 rounded uppercase tracking-wider relative z-10">Admin (3%): ₹{Number(sum?.adminCommission || 0).toLocaleString()}</p>
        </motion.div>

        {/* Method Mix */}
        <motion.div variants={cardVariants} whileHover={{ y: -5 }} className="relative overflow-hidden rounded-3xl border border-white/[0.05] bg-[#0E1424]/60 backdrop-blur-2xl p-6 group">
           <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-30 transition-opacity">
              <FiPieChart className="text-6xl text-sky-400" />
           </div>
           <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest relative z-10 flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-sky-500" /> Distribution by Method</p>
           <ul className="mt-4 space-y-2 text-[11px] relative z-10">
              {perMethod.slice(0, 3).map((m) => (
                <li key={m._id} className="flex justify-between items-center bg-white/[0.03] p-1.5 rounded-lg border border-white/[0.03]">
                  <span className="text-slate-400 font-medium">{methodLabel(m._id)}</span>
                  <span className="text-amber-400 font-bold">₹{Number(m.total || 0).toLocaleString()}</span>
                </li>
              ))}
              {perMethod.length === 0 && <li className="text-slate-500 italic">No payment data available.</li>}
           </ul>
        </motion.div>
      </motion.div>

      {/* ── Visual Analytics ── */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="rounded-3xl border border-white/[0.05] bg-[#0E1424]/40 backdrop-blur-xl p-6 shadow-2xl overflow-hidden relative">
         <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-amber-500/5 to-transparent pointer-events-none" />
         <div className="relative z-10 flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2"><FiPieChart className="text-amber-400" /> Revenue Stream Composition</h2>
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest bg-white/[0.05] px-3 py-1 rounded-full">Chart Performance</div>
         </div>
         <div className="h-[280px] relative z-10">
           <Bar
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: { 
                legend: { display: false },
                tooltip: {
                   backgroundColor: '#0E1424',
                   titleColor: '#f59e0b',
                   bodyColor: '#fff',
                   borderColor: 'rgba(255,255,255,0.1)',
                   borderWidth: 1,
                   padding: 12,
                   cornerRadius: 12,
                   displayColors: false,
                }
              },
              scales: {
                x: { 
                  ticks: { color: '#64748b', font: { size: 10, weight: 'bold' } }, 
                  grid: { display: false } 
                },
                y: {
                  ticks: { 
                    color: '#64748b', 
                    font: { size: 10 },
                    callback: (v) => `₹${Number(v).toLocaleString()}` 
                  },
                  grid: { color: 'rgba(255,255,255,0.03)' },
                },
              },
            }}
            data={{
              labels: perMethod.map((m) => methodLabel(m._id)),
              datasets: [
                {
                  label: 'Revenue',
                  data: perMethod.map((m) => m.total || 0),
                  backgroundColor: 'rgba(245, 158, 11, 0.8)',
                  borderRadius: 8,
                  hoverBackgroundColor: '#f59e0b',
                },
              ],
            }}
          />
         </div>
      </motion.div>

      {/* ── Payment Matrix ── */}
      <div className="rounded-3xl border border-white/[0.05] bg-[#0E1424]/40 backdrop-blur-xl overflow-hidden shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.05] p-6">
           <div>
             <h2 className="text-lg font-bold text-white tracking-tight">Ledger Matrix</h2>
             <p className="text-xs text-slate-500">Atomic listing of all marketplace transactions.</p>
           </div>
           
           <div className="flex flex-wrap gap-2">
             <div className="relative group">
                <FiFilter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <select
                  value={method} onChange={(e) => setMethod(e.target.value)}
                  className="appearance-none rounded-xl border border-white/[0.1] bg-[#0b0f19] py-2 pl-9 pr-8 text-xs text-white outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 backdrop-blur-xl cursor-pointer"
                >
                  <option value="">All Methods</option>
                  <option value="upi">UPI Gateway</option>
                  <option value="credit_card">Credit Card</option>
                  <option value="debit_card">Debit Card</option>
                  <option value="cod">Cash on Delivery</option>
                </select>
             </div>
             
             <div className="relative group">
                <FiCalendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <select
                  value={status} onChange={(e) => setStatus(e.target.value)}
                  className="appearance-none rounded-xl border border-white/[0.1] bg-[#0b0f19] py-2 pl-9 pr-8 text-xs text-white outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 backdrop-blur-xl cursor-pointer"
                >
                  <option value="">All Statuses</option>
                  <option value="success">Successful</option>
                  <option value="pending">Awaiting Sync</option>
                  <option value="failed">Declined</option>
                  <option value="refunded">Refund Issued</option>
                </select>
             </div>
           </div>
        </div>

        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-left text-xs text-white min-w-[900px]">
            <thead className="bg-[#0b0f19] text-slate-500 text-[10px] font-bold uppercase tracking-widest">
              <tr>
                <th className="px-6 py-4">Transaction Context</th>
                <th className="px-6 py-4">Customer</th>
                <th className="px-6 py-4">Method</th>
                <th className="px-6 py-4">Assessment</th>
                <th className="px-6 py-4">Total Amount</th>
                <th className="px-6 py-4 text-center">Commission</th>
                <th className="px-6 py-4 text-right">Net Seller</th>
              </tr>
            </thead>
            <motion.tbody variants={tableVariants} initial="hidden" animate="visible" className="divide-y divide-white/[0.03]">
              <AnimatePresence mode="popLayout">
                {state.payments.map((p) => (
                  <motion.tr variants={rowVariants} key={p._id} layout exit={{ opacity: 0, scale: 0.95 }} className="group hover:bg-white/[0.02] transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-mono font-bold text-amber-500 flex items-center gap-1.5 uppercase">
                        #{p.orderId?._id ? p.orderId._id.slice(-8) : '—'}
                      </div>
                      <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-0.5">{p.orderId?.orderStatus || '—'}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-bold text-slate-200">{p.userId?.name || 'Unknown User'}</div>
                      <div className="text-[10px] text-slate-500">{p.userId?.email}</div>
                    </td>
                    <td className="px-6 py-4 text-slate-400 font-medium">{methodLabel(p.method)}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border ${
                        p.status === 'success' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 
                        p.status === 'pending' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 
                        'bg-slate-500/10 text-slate-400 border-slate-500/20'
                      }`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-black text-white text-sm tracking-tight">
                      ₹{Number(p.totalAmount || p.amount || 0).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-center text-slate-500 font-medium">₹{Number(p.adminCommission || 0).toLocaleString()}</td>
                    <td className="px-6 py-4 text-right font-bold text-slate-200">
                      ₹{Number(p.sellerAmount || 0).toLocaleString()}
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
              {state.payments.length === 0 && (
                <tr>
                   <td colSpan={7} className="px-6 py-12 text-center text-slate-500 font-semibold italic">No matching transactions found in database.</td>
                </tr>
              )}
            </motion.tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default AdminPayments;
