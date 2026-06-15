import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useMotionTemplate } from 'framer-motion';

/* ────────────────────────────────────────────────────────
   Shared Glow & Tilt Logistics
   ──────────────────────────────────────────────────────── */
function use3DTilt(stiffness = 300, damping = 30, maxRotation = 15) {
  const ref = useRef(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rotateX = useSpring(0, { stiffness, damping });
  const rotateY = useSpring(0, { stiffness, damping });
  const [hovering, setHovering] = useState(false);

  const handleMouseMove = (e) => {
    if (!ref.current) return;
    const { left, top, width, height } = ref.current.getBoundingClientRect();
    const x = e.clientX - left;
    const y = e.clientY - top;
    mouseX.set(x);
    mouseY.set(y);
    rotateX.set(((y / height) - 0.5) * -maxRotation);
    rotateY.set(((x / width) - 0.5) * maxRotation);
  };

  const handleMouseEnter = () => setHovering(true);
  const handleMouseLeave = () => {
    setHovering(false);
    rotateX.set(0);
    rotateY.set(0);
  };

  return { ref, mouseX, mouseY, rotateX, rotateY, hovering, handleMouseMove, handleMouseEnter, handleMouseLeave };
}

/* ────────────────────────────────────────────────────────
   Variation 1: The Glass Spotlight Feature Card
   ──────────────────────────────────────────────────────── */
export function FeatureCard({ title, description, icon: Icon, accentColor = 'rgba(59, 130, 246, 0.5)' }) {
  const { ref, mouseX, mouseY, rotateX, rotateY, hovering, handleMouseMove, handleMouseEnter, handleMouseLeave } = use3DTilt(400, 30, 10);

  const spotlight = useMotionTemplate`radial-gradient(300px circle at ${mouseX}px ${mouseY}px, ${accentColor}, transparent 80%)`;
  const glare = useMotionTemplate`radial-gradient(300px circle at ${mouseX}px ${mouseY}px, rgba(255,255,255,0.1), transparent 80%)`;

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{ rotateX, rotateY, transformPerspective: 1000 }}
      whileHover={{ y: -8, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="group relative flex flex-col justify-between overflow-hidden rounded-3xl bg-[#0a0a0a] p-6 shadow-2xl transition-shadow duration-500 hover:shadow-[0_30px_60px_rgba(0,0,0,0.5)] cursor-pointer border border-white/[0.05]"
    >
      {/* Dynamic Backlight */}
      <motion.div className="pointer-events-none absolute -inset-px rounded-3xl opacity-0 transition-opacity duration-500 group-hover:opacity-100" style={{ background: spotlight }} />
      
      {/* Glossy Glare */}
      <motion.div className="pointer-events-none absolute inset-0 z-20 rounded-3xl opacity-0 transition-opacity duration-300 group-hover:opacity-100 mix-blend-overlay" style={{ background: glare }} />

      {/* Glass Pane */}
      <div className="absolute inset-[1px] -z-10 rounded-[23px] bg-white/[0.02] backdrop-blur-3xl" />
      
      {/* Shine Sweep */}
      <div className="absolute inset-0 -translate-x-[150%] skew-x-[-30deg] bg-gradient-to-r from-transparent via-white/10 to-transparent transition-transform duration-1000 group-hover:translate-x-[150%]" />

      <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.05] border border-white/10 shadow-inner mb-8">
        {Icon ? <Icon className="text-2xl text-white opacity-80 group-hover:opacity-100 transition-opacity" /> : <div className="h-6 w-6 bg-white/50 rounded-full" />}
      </div>

      <div className="relative z-10">
        <h3 className="text-xl font-bold tracking-tight text-white/90 group-hover:text-white transition-colors">{title || 'Feature Title'}</h3>
        <p className="mt-2 text-sm text-white/50 leading-relaxed group-hover:text-white/70 transition-colors">
          {description || 'Ultra premium glassmorphism integrated seamlessly with dynamic pointer tracking.'}
        </p>
      </div>
    </motion.div>
  );
}

/* ────────────────────────────────────────────────────────
   Variation 2: The Neon Gradient Stat Card
   ──────────────────────────────────────────────────────── */
export function StatCard({ label, value, trend = '+12%', isPositive = true }) {
  return (
    <motion.div
      whileHover={{ y: -5, scale: 1.03 }}
      whileTap={{ scale: 0.95 }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="group relative overflow-hidden rounded-2xl bg-[#111111] p-1 cursor-pointer shadow-xl"
    >
      {/* Animated Gradient Border */}
      <div className="absolute inset-x-0 -top-full bottom-0 z-0 animate-[spin_4s_linear_infinite] bg-[conic-gradient(from_90deg_at_50%_50%,#000000_0%,#3b82f6_50%,#a855f7_100%)] opacity-30 group-hover:opacity-100 transition-opacity duration-500" />
      
      <div className="relative z-10 flex h-full w-full flex-col justify-between rounded-xl bg-[#0B0F19] p-5 backdrop-blur-2xl">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold uppercase tracking-wider text-slate-400">{label || 'Total Revenue'}</span>
          <span className={`flex items-center gap-1 rounded-full px-2 py-1 text-xs font-bold ${isPositive ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
            {trend}
          </span>
        </div>
        <div className="mt-4">
          <h2 className="text-4xl font-black tracking-tighter text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.1)]">
            {value || '$42,500'}
          </h2>
        </div>
      </div>
    </motion.div>
  );
}

/* ────────────────────────────────────────────────────────
   Variation 3: The Minimal Depth Profile Card
   ──────────────────────────────────────────────────────── */
export function ProfileCard({ name, role, avatarUrl }) {
  const { ref, mouseX, mouseY, rotateX, rotateY, handleMouseMove, handleMouseEnter, handleMouseLeave } = use3DTilt(500, 40, 12);
  const glow = useMotionTemplate`radial-gradient(150px circle at ${mouseX}px ${mouseY}px, rgba(255,255,255,0.15), transparent 80%)`;

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{ rotateX, rotateY, transformPerspective: 800 }}
      className="group relative flex flex-col items-center justify-center overflow-hidden rounded-[32px] bg-white/[0.03] border border-white/[0.08] p-8 backdrop-blur-3xl shadow-[0_8px_32px_rgba(0,0,0,0.4)]"
    >
      <motion.div className="pointer-events-none absolute inset-0 mix-blend-overlay" style={{ background: glow }} />

      <div className="relative mb-5 flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-white/10 to-transparent p-1 shadow-[0_0_30px_rgba(255,255,255,0.05)] ring-1 ring-white/20 transition-transform duration-500 group-hover:scale-110">
        <div className="h-full w-full overflow-hidden rounded-full bg-[#111]">
          {avatarUrl ? (
            <img src={avatarUrl} alt={name} className="h-full w-full object-cover" />
          ) : (
            <div className="h-full w-full bg-gradient-to-tr from-purple-500 to-blue-500" />
          )}
        </div>
      </div>
      
      <h3 className="text-xl font-bold tracking-tight text-white mb-1 transition-transform group-hover:-translate-y-1">{name || 'Alex Morgan'}</h3>
      <p className="text-sm font-medium text-white/50 transition-transform group-hover:-translate-y-1">{role || 'Lead Designer'}</p>
      
      <div className="mt-6 flex gap-3 opacity-0 translate-y-4 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0">
        <button className="rounded-full bg-white px-5 py-2 text-xs font-bold text-black hover:bg-slate-200 active:scale-95 transition-all">Follow</button>
        <button className="rounded-full border border-white/20 bg-transparent px-5 py-2 text-xs font-bold text-white hover:bg-white/10 active:scale-95 transition-all">Message</button>
      </div>
    </motion.div>
  );
}
