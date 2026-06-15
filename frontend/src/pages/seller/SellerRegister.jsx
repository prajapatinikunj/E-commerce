import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { motion, AnimatePresence } from 'framer-motion';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiUser, FiMail, FiPhone, FiLock, FiEye, FiEyeOff, FiCheckCircle, FiArrowRight, FiBriefcase } from 'react-icons/fi';
import { sellerRegister } from '../../redux/slices/authSlice';

// Validation Schema
const schema = yup.object({
  name: yup.string().required('Username is required').min(3, 'Username must be at least 3 characters').max(50),
  email: yup.string().email('Invalid email').required('Email is required'),
  phone: yup
    .string()
    .required('Phone is required')
    .matches(/^\d+$/, 'Phone must contain only numbers')
    .matches(/^\d{10}$/, 'Phone must be 10 digits'),
  password: yup.string().required('Password is required').min(6, 'Password must be at least 6 characters'),
});

/* ── Animation Variants ── */
const staggerContainer = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } },
};

/* ── Component ── */
function SellerRegister() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading } = useSelector((s) => s.auth);

  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: yupResolver(schema) });

  const onSubmit = async (values) => {
    try {
      await dispatch(sellerRegister(values)).unwrap();
      toast.success('Account created! Proceed to verification.');
      navigate('/seller', { replace: true });
    } catch (err) {
      toast.error(err || 'Seller registration failed');
    }
  };

  const features = [
    { title: 'Global Reach', desc: 'Access millions of active shoppers globally.' },
    { title: 'Advanced Analytics', desc: 'Track performance with real-time data.' },
    { title: 'Secure Payouts', desc: 'Get paid quickly and transparently.' },
  ];

  return (
    <div className="relative min-h-screen bg-[#0B0F19] text-white overflow-hidden flex flex-col md:flex-row">
      
      {/* ── Cinematic Backgrounds ── */}
      <div className="absolute inset-0 pointer-events-none w-full h-full">
        {/* Ambient Splashes */}
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-orange-600/20 blur-[140px] rounded-full animate-pulse opacity-50" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-blue-600/15 blur-[150px] rounded-full opacity-60" />
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5 mix-blend-overlay" />
      </div>

      {/* ── Left Side: Branding & Features (Hidden on small mobile, visible on lg/md) ── */}
      <motion.div 
        initial={{ opacity: 0, x: -50 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="hidden md:flex flex-col justify-center w-5/12 lg:w-1/2 p-12 lg:p-20 relative z-10 border-r border-white/[0.05] bg-gradient-to-br from-[#0B0F19] to-transparent backdrop-blur-sm"
      >
        <Link to="/home" className="absolute top-10 left-12 inline-flex items-center gap-2 text-sm font-semibold text-slate-400 hover:text-white transition-colors">
          &larr; Back to Marketplace
        </Link>
        
        <div className="max-w-md">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-400 p-[1px] mb-8 shadow-2xl shadow-orange-500/20">
            <div className="w-full h-full bg-[#0E1424] rounded-2xl flex items-center justify-center">
              <FiBriefcase className="text-3xl text-orange-400" />
            </div>
          </div>
          
          <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight mb-6 leading-tight text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400">
            Start Selling <br className="hidden lg:block"/>Like a Pro.
          </h1>
          <p className="text-slate-400 mb-10 text-lg">
            Join thousands of successful sellers. Setup your store in minutes and reach a global audience immediately.
          </p>

          <motion.ul variants={staggerContainer} initial="hidden" animate="visible" className="space-y-6">
            {features.map((f, i) => (
              <motion.li key={i} variants={fadeUp} className="flex items-start gap-4">
                <FiCheckCircle className="text-xl text-emerald-400 mt-1 shrink-0 drop-shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                <div>
                  <h3 className="font-bold text-white text-base">{f.title}</h3>
                  <p className="text-sm text-slate-400 mt-0.5">{f.desc}</p>
                </div>
              </motion.li>
            ))}
          </motion.ul>
        </div>
      </motion.div>

      {/* ── Right Side: Glassmorphism Form ── */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 relative z-10">
        
        {/* Mobile back link */}
        <Link to="/home" className="md:hidden absolute top-6 left-6 inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors z-20">
          &larr; Back
        </Link>

        <motion.div 
          initial={{ opacity: 0, y: 40, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
          className="w-full max-w-[460px]"
        >
          {/* Main Card */}
          <div className="rounded-3xl border border-white/[0.08] bg-[#0E1424]/70 backdrop-blur-3xl shadow-[0_32px_100px_rgba(0,0,0,0.7)] p-8 sm:p-10 relative overflow-hidden">
            
            {/* Inner top glow lighting */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-px bg-gradient-to-r from-transparent via-orange-500/50 to-transparent shadow-[0_0_20px_rgba(249,115,22,0.4)]" />

            <div className="text-center md:text-left mb-8">
              <span className="inline-block py-1 px-3 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-xs font-bold uppercase tracking-wider mb-4">
                Step 1 of 3
              </span>
              <h2 className="text-2xl font-bold text-white tracking-tight">Create Seller Account</h2>
              <p className="text-sm text-slate-400 mt-1">Fill in your basic details to begin.</p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              
              {/* Username */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Username</label>
                <div className="relative group">
                  <FiUser className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 transition-colors group-focus-within:text-orange-400" />
                  <input
                    type="text"
                    placeholder="e.g. John Doe"
                    disabled={loading}
                    className={`w-full rounded-xl border bg-[#0B0F19]/50 py-3.5 pl-11 pr-4 text-sm text-white placeholder-slate-600 outline-none transition-all duration-300 focus:bg-[#0B0F19]/80 focus:ring-2 focus:ring-orange-500/20 disabled:opacity-50 ${errors.name ? 'border-red-500/50' : 'border-white/[0.06] hover:border-white/[0.15] focus:border-orange-500/50'}`}
                    {...register('name')}
                  />
                </div>
                <AnimatePresence>
                  {errors.name && (
                    <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="text-xs text-red-400">
                      {errors.name.message}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>

              {/* Email */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Email Address</label>
                <div className="relative group">
                  <FiMail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 transition-colors group-focus-within:text-orange-400" />
                  <input
                    type="email"
                    placeholder="seller@example.com"
                    disabled={loading}
                    className={`w-full rounded-xl border bg-[#0B0F19]/50 py-3.5 pl-11 pr-4 text-sm text-white placeholder-slate-600 outline-none transition-all duration-300 focus:bg-[#0B0F19]/80 focus:ring-2 focus:ring-orange-500/20 disabled:opacity-50 ${errors.email ? 'border-red-500/50' : 'border-white/[0.06] hover:border-white/[0.15] focus:border-orange-500/50'}`}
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

              {/* Phone */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Phone Number</label>
                <div className="relative group">
                  <FiPhone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 transition-colors group-focus-within:text-orange-400" />
                  <input
                    type="tel"
                    inputMode="numeric"
                    placeholder="10 digit mobile number"
                    disabled={loading}
                    className={`w-full rounded-xl border bg-[#0B0F19]/50 py-3.5 pl-11 pr-4 text-sm text-white placeholder-slate-600 outline-none transition-all duration-300 focus:bg-[#0B0F19]/80 focus:ring-2 focus:ring-orange-500/20 disabled:opacity-50 ${errors.phone ? 'border-red-500/50' : 'border-white/[0.06] hover:border-white/[0.15] focus:border-orange-500/50'}`}
                    {...register('phone')}
                  />
                </div>
                <AnimatePresence>
                  {errors.phone && (
                    <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="text-xs text-red-400">
                      {errors.phone.message}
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
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Minimum 6 characters"
                    disabled={loading}
                    className={`w-full rounded-xl border bg-[#0B0F19]/50 py-3.5 pl-11 pr-12 text-sm text-white placeholder-slate-600 outline-none transition-all duration-300 focus:bg-[#0B0F19]/80 focus:ring-2 focus:ring-orange-500/20 disabled:opacity-50 ${errors.password ? 'border-red-500/50' : 'border-white/[0.06] hover:border-white/[0.15] focus:border-orange-500/50'}`}
                    {...register('password')}
                  />
                  <button
                    type="button"
                    tabIndex="-1"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors p-1"
                  >
                    {showPassword ? <FiEyeOff /> : <FiEye />}
                  </button>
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
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={loading}
                className="relative w-full mt-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-400 py-3.5 text-sm font-bold text-black shadow-lg shadow-orange-500/25 overflow-hidden transition-all duration-300 hover:shadow-[0_0_30px_rgba(249,115,22,0.4)] disabled:opacity-70 disabled:cursor-not-allowed group"
              >
                <span className="relative z-10 flex items-center justify-center gap-2">
                  {loading ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-black" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Creating Account...
                    </>
                  ) : (
                    <>Continue to Verification <FiArrowRight className="transition-transform group-hover:translate-x-1" /></>
                  )}
                </span>
                <div className="absolute inset-0 bg-white/20 opacity-0 transition-opacity group-hover:opacity-100" />
              </motion.button>
            </form>

            <div className="mt-8 pt-6 border-t border-white/[0.06] text-center">
              <p className="text-xs text-slate-400">
                Already have a seller account?{' '}
                <Link to="/seller/login" className="font-bold text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-amber-300 hover:opacity-80 transition-opacity">
                  Sign in here
                </Link>
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default SellerRegister;
