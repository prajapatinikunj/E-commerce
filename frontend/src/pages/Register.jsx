import { useRef, useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useDispatch } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { register as registerThunk } from '../redux/slices/authSlice';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { FiUser, FiMail, FiLock, FiPhone, FiEye, FiEyeOff, FiCheck, FiAlertCircle, FiStar, FiZap, FiShield, FiBox } from 'react-icons/fi';
import SocialAuthButtons from '../components/SocialAuthButtons';

/* ──────────────────────────────────────────────────────────
   Validation schema
   ────────────────────────────────────────────────────────── */
const schema = yup.object({
  name:     yup.string().required('Name is required').min(3, 'Min 3 characters').max(50, 'Name too long'),
  email:    yup.string().email('Invalid email').required('Email is required'),
  phone:    yup.string().required('Phone is required').matches(/^\d{10}$/, 'Must be 10 digits'),
  password: yup.string().min(6, 'Min 6 characters').required('Password is required'),
});

/* ──────────────────────────────────────────────────────────
   Floating label field
   ────────────────────────────────────────────────────────── */
function FloatingField({ id, label, type = 'text', icon: Icon, error, registration, autoComplete }) {
  const [focused, setFocused] = useState(false);
  const [hasValue, setHasValue] = useState(false);
  const [showPwd, setShowPwd] = useState(false);

  const isPassword = type === 'password';
  const inputType = isPassword ? (showPwd ? 'text' : 'password') : type;
  const lifted = focused || hasValue;

  return (
    <div className="relative">
      <div className={`relative flex items-center overflow-hidden rounded-xl border backdrop-blur-md transition-all duration-300 ${error
          ? 'border-red-500/50 bg-red-500/10 shadow-[0_0_15px_rgba(239,68,68,0.15)]'
          : focused
            ? 'border-orange-500/50 bg-orange-500/[0.04] shadow-[0_0_20px_rgba(249,115,22,0.15)]'
            : 'border-white/[0.08] bg-[#0E1424]/60 hover:border-white/[0.15] hover:bg-[#0E1424]/80'
        }`}>
        {Icon && (
          <div className={`pl-4 pr-2 transition-colors duration-200 ${focused ? 'text-orange-400' : 'text-slate-500'}`}>
            <Icon className="h-5 w-5 shrink-0" />
          </div>
        )}

        <div className="relative flex-1">
          <label
            htmlFor={id}
            className={`pointer-events-none absolute left-0 font-medium transition-all duration-300 select-none ${lifted
                ? 'top-1.5 text-[10px] text-orange-400 tracking-wider uppercase'
                : 'top-1/2 -translate-y-1/2 text-[14px] text-slate-400'
              }`}
          >
            {label}
          </label>

          <input
            id={id}
            type={inputType}
            autoComplete={autoComplete}
            {...registration}
            onFocus={() => setFocused(true)}
            onBlur={(e) => {
              registration.onBlur?.(e);
              setFocused(false);
              setHasValue(e.target.value.length > 0);
            }}
            onChange={(e) => {
              registration.onChange?.(e);
              setHasValue(e.target.value.length > 0);
            }}
            className="w-full bg-transparent pb-2 pt-[22px] px-1 text-sm font-semibold text-white outline-none placeholder-transparent"
          />
        </div>

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPwd((v) => !v)}
            className="pr-4 text-slate-500 transition-colors hover:text-white"
            tabIndex={-1}
          >
            {showPwd ? <FiEyeOff className="h-5 w-5" /> : <FiEye className="h-5 w-5" />}
          </button>
        )}
      </div>

      <AnimatePresence>
        {error && (
          <motion.p
            initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-red-400"
          >
            <FiAlertCircle className="h-3.5 w-3.5 shrink-0" /> {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ──────────────────────────────────────────────────────────
   Ambient background blobs
   ────────────────────────────────────────────────────────── */
function AmbientBlobs() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 bg-[#080C18] z-0" />
      <motion.div
        className="absolute -top-[20%] -right-[10%] h-[70vw] w-[70vw] rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(234,88,12,0.08) 0%, transparent 70%)', willChange: 'transform' }}
        animate={{ scale: [1, 1.1, 1], x: [0, -50, 0], y: [0, 30, 0] }}
        transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute bottom-[10%] -left-[20%] h-[60vw] w-[60vw] rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(37,99,235,0.08) 0%, transparent 70%)', willChange: 'transform' }}
        animate={{ scale: [1, 1.2, 1], x: [0, 40, 0], y: [0, -50, 0] }}
        transition={{ duration: 25, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
      />
      <motion.div
        className="absolute top-[40%] right-[30%] h-[40vw] w-[40vw] rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(5,150,105,0.04) 0%, transparent 70%)', willChange: 'transform' }}
        animate={{ scale: [1, 1.3, 1], rotate: [0, -90, 0] }}
        transition={{ duration: 30, repeat: Infinity, ease: 'easeInOut', delay: 5 }}
      />
      <div className="absolute inset-0 bg-noise opacity-30 z-10" />
    </div>
  );
}

/* ──────────────────────────────────────────────────────────
   Brand panel — left half
   ────────────────────────────────────────────────────────── */
const TAGLINES = [
  'Your marketplace. Your rules.',
  'Sell & buy with confidence.',
  'Join 100,000+ happy customers.',
];

const ORBIT_ICONS = [
  { icon: FiStar,   color: 'text-amber-400',   bg: 'bg-amber-500/10 border-amber-500/20', r: 130, start: 0,   duration: 15 },
  { icon: FiBox,    color: 'text-blue-400',    bg: 'bg-blue-500/10 border-blue-500/20',   r: 130, start: 90,  duration: 15 },
  { icon: FiZap,    color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20', r: 130, start: 180, duration: 15 },
  { icon: FiShield, color: 'text-purple-400',  bg: 'bg-purple-500/10 border-purple-500/20', r: 130, start: 270, duration: 15 },
];

function BrandPanel() {
  const [taglineIdx, setTaglineIdx] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setTaglineIdx((i) => (i + 1) % TAGLINES.length), 4000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="relative hidden w-full h-full lg:flex flex-col items-center justify-center overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.2) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
          backgroundPosition: 'center center',
          maskImage: 'radial-gradient(ellipse at center, black 20%, transparent 80%)',
          WebkitMaskImage: 'radial-gradient(ellipse at center, black 20%, transparent 80%)',
        }}
      />

      <div className="relative mb-8 flex h-[320px] w-[320px] items-center justify-center">
        <div className="absolute inset-0 rounded-full border border-white/[0.04]" />
        <div className="absolute inset-8 rounded-full border border-white/[0.02]" />
        
        <motion.div
          className="absolute inset-0 rounded-full border border-orange-500/20 shadow-[0_0_60px_rgba(249,115,22,0.1)]"
          animate={{ rotate: 360 }}
          transition={{ duration: 60, repeat: Infinity, ease: 'linear' }}
        />

        {ORBIT_ICONS.map(({ icon: Icon, color, bg, r, start, duration }) => (
          <motion.div
            key={start}
            className="absolute flex items-center justify-center"
            style={{ width: 0, height: 0 }}
            animate={{ rotate: 360 + start }}
            initial={{ rotate: start }}
            transition={{ duration, repeat: Infinity, ease: 'linear' }}
          >
            <motion.div
              style={{ x: r, rotate: -(start) }}
              animate={{ rotate: [-(start), -(start + 360)] }}
              transition={{ duration, repeat: Infinity, ease: 'linear' }}
              className={`flex h-14 w-14 items-center justify-center rounded-2xl border backdrop-blur-xl shadow-lg ${bg}`}
            >
              <Icon className={`h-6 w-6 ${color}`} />
            </motion.div>
          </motion.div>
        ))}

        <div className="relative z-10 flex flex-col items-center justify-center">
          <div className="absolute inset-0 bg-orange-500 animate-glow-pulse rounded-full blur-2xl opacity-40 z-0" />
          <motion.div
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            className="relative z-10 flex h-[100px] w-[100px] items-center justify-center rounded-[32px] bg-gradient-to-br from-orange-500 to-amber-400 text-5xl font-black text-black shadow-[0_4px_40px_rgba(249,115,22,0.6)]"
          >
            e
          </motion.div>
        </div>
      </div>

      <div className="text-center z-10 mt-6 max-w-sm">
        <h2 className="text-3xl font-black tracking-tight text-white mb-2">
          e<span className="bg-clip-text text-transparent bg-gradient-to-r from-orange-400 to-amber-300">COM</span>
        </h2>
        <div className="h-px w-16 bg-gradient-to-r from-transparent via-orange-500/50 to-transparent mx-auto mb-4" />
        
        <div className="h-8 overflow-hidden relative">
          <AnimatePresence mode="wait">
            <motion.p
              key={taglineIdx}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="text-base font-semibold text-slate-300"
            >
              {TAGLINES[taglineIdx]}
            </motion.p>
          </AnimatePresence>
        </div>

        <div className="mt-8 flex items-center justify-center gap-3">
          {['Free Forever', 'Zero Fees', 'Instant Access'].map((t) => (
            <div key={t} className="rounded-full border border-white/[0.05] bg-white/[0.02] backdrop-blur-md px-3.5 py-1.5 text-xs font-semibold text-slate-400 shadow-sm">
              {t}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────────────────────
   Submit button — all states
   ────────────────────────────────────────────────────────── */
function SubmitButton({ status, label, loadingLabel = 'Creating Account...' }) {
  return (
    <motion.button
      type="submit"
      disabled={status === 'loading' || status === 'success'}
      whileHover={status === 'idle' ? { scale: 1.02 } : undefined}
      whileTap={status === 'idle' ? { scale: 0.98 } : undefined}
      className={`group relative w-full overflow-hidden rounded-xl py-3.5 text-base font-bold tracking-wide transition-all duration-300 shadow-xl ${
          status === 'success' ? 'bg-emerald-500 text-white shadow-emerald-500/30'
        : status === 'error'   ? 'bg-red-500 text-white shadow-red-500/30'
        : 'bg-gradient-to-r from-orange-600 via-orange-500 to-amber-500 hover:from-orange-500 hover:via-amber-400 hover:to-orange-500 text-black shadow-orange-500/25 bg-[length:200%_auto] hover:bg-right'
      }`}
    >
      <AnimatePresence mode="wait">
        {status === 'loading' && (
          <motion.span key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex items-center justify-center gap-2">
            <span className="h-5 w-5 rounded-full border-2 border-black/30 border-t-black animate-spin" />
            {loadingLabel}
          </motion.span>
        )}
        {status === 'success' && (
          <motion.span key="success" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
            className="flex items-center justify-center gap-2">
            <FiCheck className="h-5 w-5" /> Account Created
          </motion.span>
        )}
        {(status === 'idle' || status === 'error') && (
          <motion.span key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex items-center justify-center gap-2">
            {label}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

const formContainer = { hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 0.1 } } };
const formItem = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } } };

/* ──────────────────────────────────────────────────────────
   Register page
   ────────────────────────────────────────────────────────── */
function Register() {
  const dispatch   = useDispatch();
  const navigate   = useNavigate();
  const submitting = useRef(false);
  const [submitStatus, setSubmitStatus] = useState('idle');
  const [shake, setShake] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: yupResolver(schema) });

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  };

  const onSubmit = async (values) => {
    if (submitting.current) return;
    submitting.current = true;
    setSubmitStatus('loading');
    try {
      await dispatch(registerThunk(values)).unwrap();
      setSubmitStatus('success');
      toast.success('Account created successfully');
      setTimeout(() => navigate('/home'), 1500);
    } catch (err) {
      setSubmitStatus('error');
      triggerShake();
      toast.error(err || 'Registration failed');
      setTimeout(() => setSubmitStatus('idle'), 2000);
    } finally {
      submitting.current = false;
    }
  };

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-[#080C18]">
      <AmbientBlobs />

      {/* ── Left brand panel (50%) ── */}
      <div className="relative hidden w-[45%] lg:flex">
        <BrandPanel />
      </div>

      {/* ── Right form panel (55%) ── */}
      <div className="relative z-20 flex flex-1 flex-col items-center justify-center p-6 sm:p-12">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-md perspective-1000"
        >
          {/* Authentic Glass Card */}
          <div className="relative overflow-hidden rounded-[32px] border border-white/[0.06] bg-[#0E1424]/60 p-8 shadow-[0_24px_80px_rgba(0,0,0,0.6)] backdrop-blur-3xl sm:p-10 transform transition-all hover:border-white/[0.1] hover:shadow-[0_32px_100px_rgba(0,0,0,0.7)]">
            
            {/* Top accent glow */}
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-orange-500/50 to-transparent" />
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-24 bg-orange-500/10 blur-[40px] pointer-events-none rounded-full" />

            {/* Mobile logo */}
            <div className="mb-6 lg:hidden flex justify-center">
              <motion.div whileHover={{ scale: 1.05 }} className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-[16px] bg-gradient-to-br from-orange-500 to-amber-400 text-lg font-black text-black shadow-lg shadow-orange-500/30">e</div>
                <span className="text-xl font-black tracking-tight text-white">eCOM</span>
              </motion.div>
            </div>

            <div className="text-center md:text-left">
              <h1 className="text-3xl font-black tracking-tight text-white">Create Account</h1>
              <p className="mt-2 text-sm font-medium text-slate-400">Join the next-gen marketplace today.</p>
            </div>

            {/* Form */}
            <motion.form
              onSubmit={handleSubmit(onSubmit)}
              animate={shake ? { x: [-8, 8, -6, 6, -3, 3, 0], transition: { duration: 0.4 } } : "show"}
              variants={formContainer} initial="hidden"
              className="mt-8 space-y-4"
            >
              <motion.div variants={formItem}>
                <FloatingField
                  id="reg-name"
                  label="Full Name"
                  type="text"
                  icon={FiUser}
                  autoComplete="name"
                  error={errors.name?.message}
                  registration={register('name')}
                />
              </motion.div>

              <motion.div variants={formItem}>
                <FloatingField
                  id="reg-email"
                  label="Email Address"
                  type="email"
                  icon={FiMail}
                  autoComplete="email"
                  error={errors.email?.message}
                  registration={register('email')}
                />
              </motion.div>

              <motion.div variants={formItem}>
                <FloatingField
                  id="reg-phone"
                  label="Phone Number"
                  type="tel"
                  icon={FiPhone}
                  autoComplete="tel"
                  error={errors.phone?.message}
                  registration={register('phone')}
                />
              </motion.div>

              <motion.div variants={formItem}>
                <FloatingField
                  id="reg-password"
                  label="Create Password"
                  type="password"
                  icon={FiLock}
                  autoComplete="new-password"
                  error={errors.password?.message}
                  registration={register('password')}
                />
              </motion.div>

              {/* TOS Checkbox */}
              <motion.div variants={formItem} className="flex px-1 pt-1 pb-1">
                <label className="flex items-start gap-3 cursor-pointer group">
                  <div className="relative mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border border-white/20 bg-white/5 transition-colors group-hover:border-orange-500 group-hover:bg-orange-500/10">
                    <input type="checkbox" required className="peer absolute inset-0 opacity-0 cursor-pointer" />
                    <span className="absolute text-orange-400 opacity-0 transition-opacity peer-checked:opacity-100 scale-50 peer-checked:scale-100"><FiCheck size={14} strokeWidth={3}/></span>
                  </div>
                  <span className="text-xs font-semibold text-slate-400 leading-relaxed transition-colors group-hover:text-slate-300">
                    I agree to the {' '}
                    <Link to="/policies" className="text-white hover:text-orange-400 transition-colors">Terms</Link> and{' '}
                    <Link to="/policies" className="text-white hover:text-orange-400 transition-colors">Privacy Policy</Link>.
                  </span>
                </label>
              </motion.div>

              <motion.div variants={formItem} className="pt-2">
                <SubmitButton status={submitStatus} label="Create My Account" />
              </motion.div>
            </motion.form>

            <motion.div variants={formItem} initial="hidden" animate="show" className="mt-6">
              <SocialAuthButtons label="Or register with" />

              <div className="relative mt-6 mb-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-white/[0.06]"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="bg-[#0E1424] px-4 text-slate-500 font-medium">Already registered?</span>
                </div>
              </div>
              <p className="text-center text-sm font-medium text-slate-300">
                <Link to="/login" className="inline-flex items-center gap-1.5 font-bold text-white transition-all hover:text-orange-400 p-2 -m-2 rounded-lg hover:bg-white/5">
                  Sign in instead
                </Link>
              </p>
            </motion.div>

          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {submitStatus === 'success' && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#080C18]/90 backdrop-blur-xl"
          >
             <motion.div 
               initial={{ scale: 0.8, opacity: 0, y: 20 }} 
               animate={{ scale: 1, opacity: 1, y: 0 }} 
               transition={{ type: "spring", stiffness: 300, damping: 25, delay: 0.1 }}
               className="flex flex-col items-center gap-5 text-center p-8 rounded-[32px] border border-emerald-500/20 bg-emerald-500/5 shadow-[0_0_100px_rgba(16,185,129,0.15)]"
             >
               <div className="flex h-24 w-24 items-center justify-center rounded-[32px] bg-gradient-to-br from-emerald-500 to-emerald-400 text-white shadow-[0_0_50px_rgba(16,185,129,0.4)]">
                 <FiCheck className="h-10 w-10" />
               </div>
               <div>
                 <h2 className="text-3xl font-black tracking-tight text-white mb-2">Account Created</h2>
                 <p className="text-emerald-400/80 font-medium tracking-wide">Initializing your workspace...</p>
               </div>
             </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default Register;
