import { motion } from 'framer-motion';

function GlobalLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0B0F19] fixed inset-0 z-50">
      <motion.div
        className="relative flex h-24 w-24 items-center justify-center"
        animate={{ rotateZ: 360 }}
        transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
      >
        <div className="absolute inset-0 rounded-full border-b-2 border-orange-500 blur-[2px]" />
        <div className="absolute inset-2 animate-spin-smooth rounded-full border-t-2 border-cyan-400 blur-[1px]" />
        <div className="text-xl font-bold text-white tracking-widest animate-pulse">eC</div>
      </motion.div>
    </div>
  );
}

export default GlobalLoader;

