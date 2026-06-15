import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { motion, AnimatePresence } from 'framer-motion';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { sellerLogin } from '../../redux/slices/authSlice';
import { FiMail, FiLock, FiArrowRight } from 'react-icons/fi';

const schema = yup.object({
  email: yup.string().email('Invalid email format').required('Email is required'),
  password: yup.string().required('Password is required'),
});

function SellerLogin() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading } = useSelector((s) => s.auth);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: yupResolver(schema) });

  const onSubmit = async (values) => {
    try {
      await dispatch(sellerLogin(values)).unwrap();
      toast.success('Welcome back to your dashboard');
      navigate('/seller/dashboard', { replace: true });
    } catch (err) {
      toast.error(err || 'Seller login failed');
      if ((err || '').toString().includes('not approved')) {
        navigate('/seller', { replace: true });
      }
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 overflow-hidden bg-[#0B0F19]">
      {/* ── Cinematic Animated Background ── */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Core ambient glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gradient-to-br from-orange-600/20 to-transparent blur-[120px] rounded-full opacity-60 animate-glow-pulse" />
        
        {/* Floating shapes */}
        <motion.div
          animate={{ y: [-20, 20, -20], x: [-10, 10, -10], rotate: [0, 5, 0] }}
          transition={{ duration: 7, ease: "easeInOut", repeat: Infinity }}
          className="absolute top-[10%] left-[15%] w-64 h-64 bg-orange-500/10 blur-[80px] rounded-full"
        />
        <motion.div
          animate={{ y: [20, -20, 20], x: [10, -10, 10], rotate: [0, -5, 0] }}
          transition={{ duration: 9, ease: "easeInOut", repeat: Infinity }}
          className="absolute bottom-[10%] right-[15%] w-80 h-80 bg-blue-500/10 blur-[90px] rounded-full"
        />

        {/* Grid texture */}
        <div 
          className="absolute inset-0 opacity-[0.03]"
          style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)', backgroundSize: '40px 40px' }}
        />
      </div>

      {/* ── Glassmorphism Card ── */}
      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-[420px] z-10"
      >
        <div className="rounded-3xl border border-white/[0.08] bg-[#0E1424]/60 backdrop-blur-3xl shadow-[0_24px_80px_rgba(0,0,0,0.6)] p-8">
          
          <div className="text-center mb-8">
            <motion.div 
              initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.2 }}
              className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-400 p-[1px] mb-4 shadow-lg shadow-orange-500/30"
            >
              <div className="w-full h-full bg-[#0E1424] rounded-2xl flex items-center justify-center">
                <span className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-amber-400">S</span>
              </div>
            </motion.div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">Seller Portal</h1>
            <p className="text-sm text-slate-400 mt-1">Manage your marketplace business</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Email */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Email Address</label>
              <div className="relative group">
                <FiMail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 transition-colors group-focus-within:text-orange-400" />
                <input
                  type="email"
                  placeholder="seller@example.com"
                  className={`w-full rounded-xl border bg-[#0B0F19]/50 py-3.5 pl-11 pr-4 text-sm text-white placeholder-slate-600 outline-none transition-all duration-300 focus:bg-[#0B0F19]/80 focus:ring-2 focus:ring-orange-500/20 ${errors.email ? 'border-red-500/50' : 'border-white/[0.06] hover:border-white/[0.15] focus:border-orange-500/50'}`}
                  {...register('email')}
                />
              </div>
              <AnimatePresence>
                {errors.email && (
                  <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="text-xs text-red-400">
                    {errors.email.message}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Password</label>
              <div className="relative group">
                <FiLock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 transition-colors group-focus-within:text-orange-400" />
                <input
                  type="password"
                  placeholder="••••••••"
                  className={`w-full rounded-xl border bg-[#0B0F19]/50 py-3.5 pl-11 pr-4 text-sm text-white placeholder-slate-600 outline-none transition-all duration-300 focus:bg-[#0B0F19]/80 focus:ring-2 focus:ring-orange-500/20 ${errors.password ? 'border-red-500/50' : 'border-white/[0.06] hover:border-white/[0.15] focus:border-orange-500/50'}`}
                  {...register('password')}
                />
              </div>
              <AnimatePresence>
                {errors.password && (
                  <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="text-xs text-red-400">
                    {errors.password.message}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              type="submit"
              disabled={loading}
              className="relative w-full rounded-xl bg-gradient-to-r from-orange-500 to-amber-400 py-3.5 text-sm font-bold text-black shadow-lg shadow-orange-500/25 overflow-hidden transition-all duration-300 hover:shadow-orange-500/40 hover:-translate-y-0.5 disabled:opacity-70 disabled:cursor-not-allowed group"
            >
              <span className="relative z-10 flex items-center justify-center gap-2">
                {loading ? 'Authenticating...' : 'Sign In'} 
                {!loading && <FiArrowRight className="transition-transform group-hover:translate-x-1" />}
              </span>
              <div className="absolute inset-0 bg-white/20 opacity-0 transition-opacity group-hover:opacity-100" />
            </motion.button>
          </form>

          <div className="mt-8 pt-6 border-t border-white/[0.06] flex items-center justify-between text-xs text-slate-400 font-medium">
            <Link to="/seller/register" className="hover:text-white transition-colors">
              New seller?
            </Link>
            <Link to="/home" className="hover:text-white transition-colors">
              Back to Marketplace
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default SellerLogin;
