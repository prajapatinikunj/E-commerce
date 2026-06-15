import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FiRefreshCcw, FiPieChart, FiBarChart2, FiUsers, FiBox } from 'react-icons/fi';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { GlassCard, GlassTable, GlassTh, GlassTd, GlassTr } from '../../components/GlassUI';

const containerVariants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.1 } } };
const itemVariants = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

function AdminReturnReports() {
  const [state, setState] = useState({ loading: true, data: null });

  const loadData = async () => {
    try {
      const { data } = await api.get('/admin/returns/report');
      setState({ loading: false, data: data.data });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to load return reports');
      setState({ loading: false, data: null });
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (state.loading) {
    return (
      <div className="space-y-4 p-2">
        <div className="h-40 animate-pulse rounded-3xl bg-white/[0.02]" />
        <div className="grid gap-4 md:grid-cols-2">
           <div className="h-64 animate-pulse rounded-3xl bg-white/[0.02]" />
           <div className="h-64 animate-pulse rounded-3xl bg-white/[0.02]" />
        </div>
      </div>
    );
  }

  const report = state.data;

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-orange-500/20 text-orange-400 flex items-center justify-center border border-orange-500/30">
              <FiPieChart />
            </div>
            Return Reports & Analytics
          </h1>
          <p className="text-xs text-slate-400 mt-1">Detailed breakdown of return metrics and seller performance.</p>
        </div>
        <button onClick={loadData} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-sm font-semibold transition-colors">
          <FiRefreshCcw /> Refresh Data
        </button>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <GlassCard className="p-6 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 blur-[50px] rounded-full group-hover:bg-blue-500/20 transition-all" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Total Returns</h3>
              <FiBox className="text-blue-400 text-xl" />
            </div>
            <p className="text-4xl font-black text-white tracking-tight">{report?.totalReturns || 0}</p>
          </div>
        </GlassCard>

        <GlassCard className="p-6 relative overflow-hidden group bg-emerald-500/5">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 blur-[50px] rounded-full group-hover:bg-emerald-500/20 transition-all" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-bold text-emerald-400/80 uppercase tracking-widest">Approved</h3>
              <FiPieChart className="text-emerald-400 text-xl" />
            </div>
            <p className="text-4xl font-black text-emerald-400 tracking-tight">{report?.statusReport?.approved || 0}</p>
          </div>
        </GlassCard>

        <GlassCard className="p-6 relative overflow-hidden group bg-rose-500/5">
          <div className="absolute top-0 right-0 w-32 h-32 bg-rose-500/10 blur-[50px] rounded-full group-hover:bg-rose-500/20 transition-all" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-bold text-rose-400/80 uppercase tracking-widest">Rejected</h3>
              <FiBarChart2 className="text-rose-400 text-xl" />
            </div>
            <p className="text-4xl font-black text-rose-400 tracking-tight">{report?.statusReport?.rejected || 0}</p>
          </div>
        </GlassCard>

        <GlassCard className="p-6 relative overflow-hidden group bg-amber-500/5">
          <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 blur-[50px] rounded-full group-hover:bg-amber-500/20 transition-all" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-bold text-amber-400/80 uppercase tracking-widest">Pending</h3>
              <FiUsers className="text-amber-400 text-xl" />
            </div>
            <p className="text-4xl font-black text-amber-400 tracking-tight">{report?.statusReport?.pending || 0}</p>
          </div>
        </GlassCard>
      </div>

      <motion.div variants={itemVariants}>
        <h2 className="text-lg font-bold text-white mb-4">Seller-Wise Return Metrics</h2>
        <GlassCard className="overflow-hidden">
           {report?.sellerReport?.length > 0 ? (
             <div className="overflow-x-auto no-scrollbar">
               <GlassTable>
                 <thead>
                   <tr>
                     <GlassTh>Seller Account</GlassTh>
                     <GlassTh>Total Returns Filed</GlassTh>
                     <GlassTh>Return Ratio % (Est.)</GlassTh>
                   </tr>
                 </thead>
                 <tbody>
                   {report.sellerReport.map((s, idx) => {
                     const total = report.totalReturns || 1;
                     const percentage = ((s.count / total) * 100).toFixed(1);
                     return (
                       <GlassTr key={idx}>
                         <GlassTd>
                           <p className="font-bold text-white mb-0.5">{s.storeName}</p>
                           <p className="text-[10px] text-slate-500 font-mono tracking-wider">
                             {s.sellerEmail || s.sellerId}
                           </p>
                         </GlassTd>
                         <GlassTd>
                           <span className="text-lg font-black text-orange-400">{s.count}</span>
                         </GlassTd>
                         <GlassTd>
                           <div className="flex items-center gap-3">
                             <div className="h-1.5 w-32 bg-white/[0.05] rounded-full overflow-hidden">
                               <div className="h-full bg-orange-500 rounded-full" style={{ width: `${percentage}%` }} />
                             </div>
                             <span className="text-xs font-bold text-slate-300">{percentage}%</span>
                           </div>
                         </GlassTd>
                       </GlassTr>
                     );
                   })}
                 </tbody>
               </GlassTable>
             </div>
           ) : (
             <div className="p-12 text-center">
               <p className="text-slate-400 font-medium">No seller return data gathered yet.</p>
             </div>
           )}
        </GlassCard>
      </motion.div>
    </motion.div>
  );
}

export default AdminReturnReports;
