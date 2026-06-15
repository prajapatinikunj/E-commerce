import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiCheck } from 'react-icons/fi';

function OrderSuccess() {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId') || '';
  const paymentMethod = searchParams.get('method') || 'Online';
  const amount = searchParams.get('amount') || '0';
  const estimated = new Date();
  estimated.setDate(estimated.getDate() + 5);

  const formattedMethod =
    paymentMethod === 'cod'
      ? 'Cash on Delivery'
      : paymentMethod === 'upi'
        ? 'UPI'
        : paymentMethod.replace('_', ' ');

  return (
    <div className="flex min-h-[80vh] items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-md overflow-hidden rounded-[2rem] bg-slate-900/60 p-8 shadow-2xl backdrop-blur-xl ring-1 ring-white/10"
      >
        {/* Subtle Background Glows */}
        <div className="absolute -right-32 -top-32 h-64 w-64 rounded-full bg-emerald-500/20 blur-[80px]" />
        <div className="absolute -bottom-32 -left-32 h-64 w-64 rounded-full bg-cyan-500/10 blur-[80px]" />

        <div className="relative z-10">
          {/* Header section with top-right icon */}
          <div className="flex items-start justify-between">
            <div>
              <motion.h1
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 }}
                className="text-3xl font-bold tracking-tight text-white"
              >
                Payment <br />
                <span className="text-emerald-400">Successful</span>
              </motion.h1>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="mt-2 text-sm text-slate-400"
              >
                Your transaction has been securely processed and completed.
              </motion.p>
            </div>

            <motion.div
              initial={{ scale: 0, rotate: -45 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.3 }}
              className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400/20 to-emerald-500/20 shadow-[0_0_20px_rgba(16,185,129,0.3)] ring-1 ring-emerald-500/40"
            >
              <FiCheck className="h-7 w-7 text-emerald-400" strokeWidth={3} />
            </motion.div>
          </div>

          {/* Details Card */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mt-8 space-y-4 rounded-2xl bg-slate-800/40 p-5 ring-1 ring-white/5"
          >
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <span className="text-sm font-medium text-slate-400">Order Reference</span>
              <span className="font-mono text-sm tracking-widest text-slate-200">
                {orderId ? `#${orderId.slice(-8).toUpperCase()}` : 'N/A'}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <span className="text-sm font-medium text-slate-400">Payment Method</span>
              <span className="text-sm font-medium capitalize text-slate-200">{formattedMethod}</span>
            </div>
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <span className="text-sm font-medium text-slate-400">Est. Delivery</span>
              <span className="text-sm font-medium text-slate-200">
                {estimated.toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </span>
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="font-medium text-slate-400">Amount Paid</span>
              <span className="text-2xl font-bold tracking-tight text-emerald-400">
                ₹{Number(amount).toLocaleString()}
              </span>
            </div>
          </motion.div>

          {/* Action Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mt-8 flex flex-col gap-3 sm:flex-row"
          >
            <Link
              to="/history"
              className="group relative flex flex-1 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-orange-400 px-5 py-4 font-semibold text-black shadow-[0_0_15px_rgba(249,115,22,0.3)] transition-all hover:-translate-y-0.5 hover:from-orange-400 hover:to-orange-300 hover:shadow-[0_0_25px_rgba(249,115,22,0.5)]"
            >
              <span className="relative text-[15px] tracking-wide">View History</span>
            </Link>
            <Link
              to="/home"
              className="flex flex-1 items-center justify-center rounded-xl bg-slate-800/80 px-5 py-4 font-semibold text-white ring-1 ring-white/10 transition-all hover:bg-slate-700 hover:ring-white/20"
            >
              <span className="text-[15px] tracking-wide">Return Home</span>
            </Link>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}

export default OrderSuccess;
