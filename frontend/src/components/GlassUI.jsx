import React from 'react';
import { motion } from 'framer-motion';

/* ─── GlassCard ─────────────────────────────────────────────── */
export function GlassCard({ children, className = '', hoverEffect = false, delay = 0, ...props }) {
  const base = 'rounded-2xl border border-white/[0.07] bg-[#0D1120]/80 backdrop-blur-2xl shadow-[0_4px_24px_rgba(0,0,0,0.4)] relative overflow-hidden';

  if (hoverEffect) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        whileHover={{
          y: -3,
          borderColor: 'rgba(249,115,22,0.25)',
          boxShadow: '0 16px 40px rgba(0,0,0,0.5), 0 0 0 1px rgba(249,115,22,0.12)',
          transition: { type: 'spring', stiffness: 350, damping: 25 },
        }}
        className={`${base} ${className}`}
        {...props}
      >
        <div className="relative z-10">{children}</div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className={`${base} ${className}`}
      {...props}
    >
      <div className="relative z-10">{children}</div>
    </motion.div>
  );
}

/* ─── GlassTable ────────────────────────────────────────────── */
export function GlassTable({ children, className = '' }) {
  return (
    <div className={`w-full overflow-x-auto rounded-xl border border-white/[0.06] ${className}`}
      style={{ scrollbarWidth: 'thin' }}
    >
      <table className="w-full min-w-[640px] text-sm text-left">
        {children}
      </table>
    </div>
  );
}

export function GlassTh({ children, className = '' }) {
  return (
    <th className={`px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 bg-white/[0.03] border-b border-white/[0.07] whitespace-nowrap ${className}`}>
      {children}
    </th>
  );
}

export function GlassTd({ children, className = '' }) {
  return (
    <td className={`px-4 py-3.5 border-b border-white/[0.04] text-slate-300 ${className}`}>
      {children}
    </td>
  );
}

export function GlassTr({ children, className = '', ...props }) {
  return (
    <tr
      className={`transition-colors duration-150 hover:bg-orange-500/[0.04] ${className}`}
      {...props}
    >
      {children}
    </tr>
  );
}

/* ─── GlassButton ───────────────────────────────────────────── */
export const GlassButton = React.forwardRef(({ children, className = '', variant = 'outline', ...props }, ref) => {
  const base = 'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-orange-500/40 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    outline: 'border border-white/[0.10] bg-white/[0.03] text-slate-200 hover:bg-white/[0.08] hover:border-white/[0.20] hover:text-white',
    solid:   'bg-gradient-to-r from-orange-500 to-amber-400 text-black shadow-[0_4px_12px_rgba(249,115,22,0.3)] hover:shadow-[0_6px_20px_rgba(249,115,22,0.5)] hover:brightness-110',
    danger:  'border border-red-500/20 bg-red-500/10 text-red-400 hover:bg-red-500/20 hover:text-red-300 hover:border-red-500/30',
    success: 'border border-emerald-500/20 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 hover:text-emerald-300 hover:border-emerald-500/30',
  };

  return (
    <button ref={ref} className={`${base} ${variants[variant] || variants.outline} ${className}`} {...props}>
      {children}
    </button>
  );
});

GlassButton.displayName = 'GlassButton';

/* ─── GlassInput ────────────────────────────────────────────── */
export const GlassInput = React.forwardRef(({ className = '', ...props }, ref) => (
  <input
    ref={ref}
    className={`w-full rounded-xl border border-white/[0.09] bg-white/[0.03] px-4 py-2.5 text-sm text-white placeholder-slate-500
      transition-all duration-150 focus:border-orange-500/50 focus:bg-white/[0.06] focus:outline-none focus:ring-1 focus:ring-orange-500/30
      hover:border-white/[0.16] ${className}`}
    {...props}
  />
));
GlassInput.displayName = 'GlassInput';

/* ─── GlassSelect ───────────────────────────────────────────── */
export const GlassSelect = React.forwardRef(({ children, className = '', ...props }, ref) => (
  <select
    ref={ref}
    className={`w-full rounded-xl border border-white/[0.09] bg-[#0D1120] px-4 py-2.5 text-sm text-white
      transition-all duration-150 focus:border-orange-500/50 focus:outline-none focus:ring-1 focus:ring-orange-500/30
      hover:border-white/[0.16] [&>option]:bg-[#0D1120] [&>option]:text-white ${className}`}
    {...props}
  >
    {children}
  </select>
));
GlassSelect.displayName = 'GlassSelect';

/* ─── GlassBadge ────────────────────────────────────────────── */
export function GlassBadge({ children, color = 'default', className = '' }) {
  const colors = {
    default:  'bg-white/[0.06] border-white/[0.10] text-slate-300',
    orange:   'bg-orange-500/15 border-orange-500/25 text-orange-300',
    emerald:  'bg-emerald-500/15 border-emerald-500/25 text-emerald-300',
    red:      'bg-red-500/15 border-red-500/25 text-red-300',
    amber:    'bg-amber-500/15 border-amber-500/25 text-amber-300',
    sky:      'bg-sky-500/15 border-sky-500/25 text-sky-300',
    violet:   'bg-violet-500/15 border-violet-500/25 text-violet-300',
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wide ${colors[color] || colors.default} ${className}`}>
      {children}
    </span>
  );
}

/* ─── GlassStatCard ─────────────────────────────────────────── */
export function GlassStatCard({ label, value, icon: Icon, color = 'orange', delta, delay = 0 }) {
  const colorMap = {
    orange:  { bg: 'bg-orange-500/10',  ring: 'ring-orange-500/20',  text: 'text-orange-400'  },
    emerald: { bg: 'bg-emerald-500/10', ring: 'ring-emerald-500/20', text: 'text-emerald-400' },
    sky:     { bg: 'bg-sky-500/10',     ring: 'ring-sky-500/20',     text: 'text-sky-400'     },
    violet:  { bg: 'bg-violet-500/10',  ring: 'ring-violet-500/20',  text: 'text-violet-400'  },
    amber:   { bg: 'bg-amber-500/10',   ring: 'ring-amber-500/20',   text: 'text-amber-400'   },
  };
  const c = colorMap[color] || colorMap.orange;

  return (
    <GlassCard delay={delay} className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500 mb-1">{label}</p>
          <p className="text-2xl font-black text-white tracking-tight">{value}</p>
          {delta && (
            <p className={`mt-1 text-xs font-semibold ${delta.startsWith('+') ? 'text-emerald-400' : 'text-red-400'}`}>
              {delta} <span className="text-slate-500 font-normal">vs last month</span>
            </p>
          )}
        </div>
        {Icon && (
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${c.bg} ring-1 ${c.ring}`}>
            <Icon className={`h-5 w-5 ${c.text}`} />
          </div>
        )}
      </div>
    </GlassCard>
  );
}
