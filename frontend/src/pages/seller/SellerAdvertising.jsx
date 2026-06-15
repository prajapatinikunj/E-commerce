import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiTrendingUp, FiDollarSign, FiEye, FiTarget,
  FiPlay, FiPause, FiPlus, FiX, FiZap, FiBarChart2,
} from 'react-icons/fi';

/* ── Animation helpers ─────────────────────────────────── */
const fade = { hidden: { opacity: 0, y: 16 }, visible: (i) => ({ opacity: 1, y: 0, transition: { delay: i * 0.06, duration: 0.4, ease: [0.16, 1, 0.3, 1] } }) };

/* ── Mock campaign data ────────────────────────────────── */
const INITIAL_CAMPAIGNS = [
  { id: 'c1', name: 'Electronics Season Sale', status: 'active',  budget: 5000,  spent: 2340,  impressions: 24800, clicks: 610,  ctr: 2.46 },
  { id: 'c2', name: 'Fashion Week Launch',     status: 'paused',  budget: 3000,  spent: 1100,  impressions: 11200, clicks: 185,  ctr: 1.65 },
  { id: 'c3', name: 'Home & Kitchen Bundle',   status: 'active',  budget: 2500,  spent: 480,   impressions: 6700,  clicks: 95,   ctr: 1.42 },
];

const STAT_CARDS = [
  { label: 'Active Campaigns',  value: 2,        unit: '',  icon: FiTarget,    color: 'from-orange-500/20 to-orange-400/5', text: 'text-orange-400' },
  { label: 'Total Budget',      value: '₹10,500', unit: '', icon: FiDollarSign, color: 'from-blue-500/20 to-blue-400/5',    text: 'text-blue-400' },
  { label: 'Total Impressions', value: '42,700',  unit: '', icon: FiEye,        color: 'from-purple-500/20 to-purple-400/5', text: 'text-purple-400' },
  { label: 'Avg. CTR',          value: '1.84%',   unit: '', icon: FiBarChart2,  color: 'from-emerald-500/20 to-emerald-400/5', text: 'text-emerald-400' },
];

/* ── Create Campaign Modal ─────────────────────────────── */
function CreateCampaignModal({ onClose, onCreate }) {
  const [form, setForm] = useState({ name: '', budget: '', product: '' });
  const [saving, setSaving] = useState(false);

  const handleCreate = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    await new Promise((r) => setTimeout(r, 800));
    onCreate({ id: `c${Date.now()}`, name: form.name, status: 'active', budget: Number(form.budget) || 1000, spent: 0, impressions: 0, clicks: 0, ctr: 0 });
    setSaving(false);
    onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md"
    >
      <motion.div
        initial={{ scale: 0.92, y: 24 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.92, y: 24 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        className="w-full max-w-md rounded-2xl glass-panel border border-white/[0.10] p-6 shadow-2xl"
      >
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <FiZap className="text-orange-400" /> Create Campaign
          </h3>
          <button onClick={onClose} className="btn-icon"><FiX /></button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-400 uppercase tracking-wide">Campaign Name</label>
            <input
              value={form.name} onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
              placeholder="e.g. Summer Sale 2026"
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-400 uppercase tracking-wide">Daily Budget (₹)</label>
            <input
              type="number" value={form.budget} onChange={(e) => setForm((s) => ({ ...s, budget: e.target.value }))}
              placeholder="e.g. 500"
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-400 uppercase tracking-wide">Target Product / Category</label>
            <input
              value={form.product} onChange={(e) => setForm((s) => ({ ...s, product: e.target.value }))}
              placeholder="e.g. Electronics"
              className="input-field"
            />
          </div>
        </div>

        <div className="mt-6 flex gap-3">
          <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <motion.button
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
            onClick={handleCreate}
            disabled={saving || !form.name.trim()}
            className="btn-primary flex-1"
          >
            {saving ? 'Creating…' : 'Launch Campaign'}
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ── Campaign row ──────────────────────────────────────── */
function CampaignRow({ camp, onToggle }) {
  const isActive = camp.status === 'active';
  const pct = camp.budget > 0 ? Math.round((camp.spent / camp.budget) * 100) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-4 transition hover:border-white/[0.12] hover:bg-white/[0.05]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`h-2 w-2 rounded-full ${isActive ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
            <p className="font-semibold text-white text-sm">{camp.name}</p>
            <span className={`badge ${isActive ? 'badge-success' : 'badge-warning'}`}>
              {camp.status}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-4 text-xs">
            <div>
              <p className="text-slate-500">Impressions</p>
              <p className="font-bold text-white">{camp.impressions.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-slate-500">Clicks</p>
              <p className="font-bold text-white">{camp.clicks.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-slate-500">CTR</p>
              <p className="font-bold text-orange-400">{camp.ctr.toFixed(2)}%</p>
            </div>
          </div>
          <div className="mt-3">
            <div className="mb-1 flex justify-between text-[11px] text-slate-500">
              <span>Budget used</span>
              <span>₹{camp.spent.toLocaleString()} / ₹{camp.budget.toLocaleString()} ({pct}%)</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <motion.div
                initial={{ width: 0 }} animate={{ width: `${pct}%` }}
                transition={{ duration: 1.1, ease: [0.4, 0, 0.2, 1] }}
                className={`h-full rounded-full ${pct > 80 ? 'bg-red-500' : 'bg-gradient-to-r from-orange-500 to-amber-400'}`}
              />
            </div>
          </div>
        </div>
        <motion.button
          whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.93 }}
          onClick={() => onToggle(camp.id)}
          className={`flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
            isActive
              ? 'bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 border border-amber-500/20'
              : 'bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 border border-emerald-500/20'
          }`}
        >
          {isActive ? <><FiPause /> Pause</> : <><FiPlay /> Resume</>}
        </motion.button>
      </div>
    </motion.div>
  );
}

/* ── Main component ────────────────────────────────────── */
function SellerAdvertising() {
  const [campaigns,   setCampaigns] = useState(INITIAL_CAMPAIGNS);
  const [showModal,   setShowModal] = useState(false);

  const handleToggle = (id) => {
    setCampaigns((prev) =>
      prev.map((c) => c.id === id ? { ...c, status: c.status === 'active' ? 'paused' : 'active' } : c)
    );
  };

  const handleCreate = (newCamp) => {
    setCampaigns((prev) => [newCamp, ...prev]);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <FiTrendingUp className="text-orange-400" /> Advertising
          </h1>
          <p className="mt-1 text-sm text-slate-400">Manage your sponsored product campaigns</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
          onClick={() => setShowModal(true)}
          className="btn-primary"
        >
          <FiPlus /> New Campaign
        </motion.button>
      </div>

      {/* Stat cards */}
      <motion.div
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        variants={{ visible: { transition: { staggerChildren: 0.06 } } }}
        initial="hidden" animate="visible"
      >
        {STAT_CARDS.map((s, i) => (
          <motion.div
            key={s.label} custom={i} variants={fade}
            whileHover={{ y: -4, boxShadow: '0 16px 40px rgba(0,0,0,0.3)' }}
            className="glass-panel p-5"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{s.label}</p>
                <p className="mt-2 text-2xl font-bold text-white">{s.value}</p>
              </div>
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${s.color}`}>
                <s.icon className={`text-lg ${s.text}`} />
              </div>
            </div>
          </motion.div>
        ))}
      </motion.div>

      {/* Campaign list */}
      <div>
        <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-400">
          Your Campaigns ({campaigns.length})
        </h2>
        <div className="space-y-3">
          {campaigns.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/[0.08] py-12 text-center text-slate-500">
              No campaigns yet. Click <strong>New Campaign</strong> to get started.
            </div>
          ) : (
            campaigns.map((c) => (
              <CampaignRow key={c.id} camp={c} onToggle={handleToggle} />
            ))
          )}
        </div>
      </div>

      {/* Tips */}
      <div className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-4">
        <h3 className="mb-2 text-sm font-bold text-blue-300 flex items-center gap-2">
          <FiZap /> Advertising Tips
        </h3>
        <ul className="space-y-1 text-xs text-slate-400 list-disc list-inside">
          <li>Set a daily budget that aligns with your expected return per click.</li>
          <li>Target specific categories or products to maximize relevance.</li>
          <li>Monitor CTR weekly — above 2% is excellent for marketplace ads.</li>
          <li>Pause underperforming campaigns and reallocate budget to top performers.</li>
        </ul>
      </div>

      {/* Modal */}
      <AnimatePresence>
        {showModal && <CreateCampaignModal onClose={() => setShowModal(false)} onCreate={handleCreate} />}
      </AnimatePresence>
    </div>
  );
}

export default SellerAdvertising;
