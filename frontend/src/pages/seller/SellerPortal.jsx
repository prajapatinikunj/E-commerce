import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { fetchProfile } from '../../redux/slices/authSlice';
import { FiCheckCircle, FiArrowRight, FiShield, FiTrendingUp, FiCreditCard, FiGlobe, FiAlertCircle } from 'react-icons/fi';

/* ── Animation Variants ── */
const staggerContainer = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.1 } } };
const fadeUp = { hidden: { opacity: 0, y: 30 }, visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } } };

/* ── Stepper Component ── */
const stepTitles = ['Sign Up Details', 'Verify Documents', 'Pending Approval'];

function Stepper({ currentStep, approved }) {
  return (
    <div className="mb-8 overflow-x-auto pb-4 no-scrollbar">
      <div className="flex items-center justify-between min-w-[500px]">
        {stepTitles.map((title, idx) => {
          const step = idx + 1;
          const done = approved ? true : step < currentStep;
          const active = step === currentStep && !approved;
          
          return (
            <div key={title} className="flex flex-1 items-center">
              <div className="flex flex-col items-center gap-2 w-full">
                <div className="relative flex items-center justify-center w-full">
                  
                  {/* Left Line */}
                  <div className="absolute left-0 w-1/2 h-0.5">
                    {idx !== 0 && (
                      <div className={`h-full ${done || active ? 'bg-orange-500' : 'bg-white/[0.05]'}`} />
                    )}
                  </div>

                  {/* Right Line */}
                  <div className="absolute right-0 w-1/2 h-0.5">
                    {idx !== stepTitles.length - 1 && (
                      <div className={`h-full ${done ? 'bg-orange-500' : 'bg-white/[0.05]'}`} />
                    )}
                  </div>

                  {/* Circle */}
                  <div
                    className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold shadow-lg transition-all duration-500 ${
                      done ? 'bg-emerald-500 text-black shadow-emerald-500/30 ring-4 ring-emerald-500/20' : 
                      active ? 'bg-orange-500 text-black shadow-orange-500/40 ring-4 ring-orange-500/30 scale-110' : 
                      'bg-[#0E1424] border border-white/[0.1] text-slate-500'
                    }`}
                  >
                    {done ? <FiCheckCircle className="text-xl" /> : step}
                  </div>
                </div>
                <div className={`text-xs font-bold uppercase tracking-wider mt-1 ${done ? 'text-emerald-400' : active ? 'text-orange-400 drop-shadow-md' : 'text-slate-500'}`}>
                  {title}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ── Seller Landing Hero (Unauthenticated) ── */
function LandingHero() {
  const navigate = useNavigate();
  return (
    <div className="relative min-h-screen bg-[#0B0F19] text-white overflow-hidden flex flex-col">
      {/* Cinematic Backgrounds */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[600px] h-[600px] bg-orange-600/15 blur-[150px] rounded-full opacity-60 animate-glow-pulse" />
        <div className="absolute bottom-[-10%] right-[10%] w-[500px] h-[500px] bg-blue-600/15 blur-[140px] rounded-full opacity-50" />
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-[0.03] mix-blend-overlay" />
      </div>

      <nav className="relative z-10 p-6 flex justify-between items-center max-w-7xl mx-auto w-full">
        <Link to="/home" className="text-2xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-amber-300">
          eCOM<span className="text-white">Seller</span>
        </Link>
        <Link to="/home" className="text-sm font-semibold text-slate-400 hover:text-white transition-colors">
          Back to Marketplace
        </Link>
      </nav>

      <main className="flex-1 max-w-7xl mx-auto px-6 flex flex-col justify-center w-full relative z-10 py-12">
        <div className="max-w-3xl">
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="inline-block py-1.5 px-4 rounded-full border border-orange-500/30 bg-orange-500/10 text-orange-400 text-xs font-bold uppercase tracking-widest mb-6 shadow-[0_0_15px_rgba(249,115,22,0.15)]">
            Partner Program
          </motion.p>
          <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.8 }} className="text-5xl md:text-7xl font-black text-white leading-[1.1] tracking-tight mb-6">
            Build your brand. <br className="hidden md:block"/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-amber-300 to-orange-500">Reach millions.</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="text-lg md:text-xl text-slate-400 mb-10 max-w-2xl leading-relaxed">
            Join the ultimate premium marketplace. List your products effortlessly, track real-time analytics, and grow your business with our state-of-the-art seller tools.
          </motion.p>
          
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="flex flex-wrap items-center gap-4">
            <button onClick={() => navigate('/seller/register')} className="group relative rounded-xl bg-gradient-to-r from-orange-500 to-amber-400 px-8 py-4 font-bold text-black shadow-lg shadow-orange-500/25 transition-all duration-300 hover:shadow-[0_0_30px_rgba(249,115,22,0.4)] hover:-translate-y-1">
              <span className="flex items-center gap-2">Start Selling Now <FiArrowRight className="transition-transform group-hover:translate-x-1" /></span>
            </button>
            <button onClick={() => navigate('/seller/login')} className="rounded-xl border border-white/[0.1] bg-white/[0.03] px-8 py-4 font-bold text-white backdrop-blur-md transition-all hover:bg-white/[0.08] hover:border-white/[0.2]">
              Seller Login
            </button>
          </motion.div>
        </div>

        <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-24">
          {[
            { icon: FiGlobe, title: "Global Reach", desc: "Sell to customers worldwide instantly." },
            { icon: FiTrendingUp, title: "Real-time Analytics", desc: "Track conversions and revenue daily." },
            { icon: FiShield, title: "Secure Platform", desc: "Bank-grade protection for your data." },
            { icon: FiCreditCard, title: "Fast Payouts", desc: "Get paid directly to your bank account." }
          ].map((f, i) => (
            <motion.div key={i} variants={fadeUp} whileHover={{ y: -5, borderColor: 'rgba(249,115,22,0.3)' }} className="rounded-2xl border border-white/[0.05] bg-[#0E1424]/60 backdrop-blur-md p-6 glass-panel transition-all">
              <div className="w-12 h-12 rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-400 flex items-center justify-center text-xl mb-4 shadow-inner">
                <f.icon />
              </div>
              <h3 className="font-bold text-white text-lg mb-2">{f.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </motion.div>
      </main>
    </div>
  );
}

/* ── Main Portal Component ── */
function SellerPortal() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((s) => s.auth);

  const [loading, setLoading] = useState(false);
  const [application, setApplication] = useState(null);
  const [step, setStep] = useState(1);

  const approved = !!user?.isApprovedSeller;

  const derivedStep = useMemo(() => {
    if (approved) return 3;
    if (!application) return 1;
    if (application.status === 'pending') return 3;
    const hasStep1 = Boolean(application.step1?.gstNumber || application.step1?.panNumber || application.step1?.bankDetails?.accountNumber);
    const hasDocs =
      Boolean(application.step2?.documents?.gstProof?.url) ||
      Boolean(application.step2?.documents?.bankProof?.url) ||
      Boolean(application.step2?.documents?.addressProof?.url);
    if (!hasStep1) return 1;
    if (!hasDocs) return 2;
    return 3;
  }, [application, approved]);

  const [form1, setForm1] = useState({
    name: '', email: '', mobileNumber: '', gstNumber: '', panNumber: '',
    bankDetails: { accountHolderName: '', accountNumber: '', ifsc: '', bankName: '' },
  });
  const [docs, setDocs] = useState({ gstProof: null, bankProof: null, addressProof: null });

  const loadApplication = async () => {
    const { data } = await api.get('/seller/application');
    setApplication(data.data);
    setForm1((prev) => ({
      ...prev,
      ...(data.data?.step1 || {}),
      bankDetails: { ...prev.bankDetails, ...(data.data?.step1?.bankDetails || {}) },
    }));
  };

  useEffect(() => {
    if (!user || user.role !== 'seller') return;
    loadApplication().catch(() => {});
  }, [user]);

  useEffect(() => setStep(derivedStep), [derivedStep]);

  if (user?.role === 'seller' && approved) {
    return <Navigate to="/seller/dashboard" replace />;
  }

  // Not logged in or logged in as standard user -> Landing page
  if (!user || user.role !== 'seller') {
    return (
      <>
        {user && user.role !== 'seller' && (
          <div className="fixed top-0 left-0 w-full z-50 bg-amber-500/90 text-black text-center py-2 text-xs font-bold font-sans drop-shadow-md">
            Note: You are currently logged in as a Buyer. You must sign out to register as a Seller.
          </div>
        )}
        <LandingHero />
      </>
    );
  }

  /* ── Authenticated Seller Onboarding View ── */
  return (
    <div className="relative min-h-screen bg-[#0B0F19] text-white pb-20">
      
      {/* Background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-[400px] bg-orange-600/10 blur-[100px] rounded-full opacity-50" />
      </div>

      <nav className="relative z-10 p-6 flex justify-between items-center max-w-5xl mx-auto border-b border-white/[0.05] mb-10">
        <div>
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400 tracking-tight">Seller Onboarding</h1>
          <p className="text-xs text-slate-500 mt-1">Complete your profile to start selling</p>
        </div>
        <div className="text-xs font-medium text-slate-400 bg-white/[0.05] border border-white/[0.05] px-4 py-2 rounded-full backdrop-blur-md">
          Signed in as <span className="font-bold text-white">{user.email}</span>
        </div>
      </nav>

      <main className="relative z-10 max-w-4xl mx-auto px-6">
        <Stepper currentStep={step} approved={approved} />

        <div className="mt-8 rounded-3xl border border-white/[0.08] bg-[#0E1424]/70 backdrop-blur-3xl shadow-2xl p-6 md:p-10">
          <AnimatePresence mode="wait">
            
            {/* ── STEP 1 ── */}
            {step === 1 && (
              <motion.div key="step1" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} transition={{ duration: 0.3 }}>
                <h2 className="mb-6 text-xl font-bold text-white flex items-center gap-2">
                  <FiCheckCircle className="text-orange-400" /> Business Details
                </h2>
                <div className="grid gap-5 md:grid-cols-2">
                  {[
                    { label: "Legal Name", val: form1.name, set: 'name' },
                    { label: "Email Address", val: form1.email, set: 'email', type: 'email' },
                    { label: "Mobile Number", val: form1.mobileNumber, set: 'mobileNumber' },
                    { label: "GST Number", val: form1.gstNumber, set: 'gstNumber' },
                    { label: "PAN Card Number", val: form1.panNumber, set: 'panNumber' },
                  ].map((f, i) => (
                    <div key={i} className="space-y-1.5">
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">{f.label}</label>
                      <input
                        type={f.type || 'text'} value={f.val} onChange={(e) => setForm1(s => ({ ...s, [f.set]: e.target.value }))}
                        className="w-full rounded-xl border border-white/[0.06] bg-[#0B0F19]/50 py-3 px-4 text-sm text-white outline-none transition-all focus:bg-[#0B0F19]/80 focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/20"
                      />
                    </div>
                  ))}
                </div>
                
                <h3 className="mt-8 mb-5 text-sm font-bold text-slate-300 uppercase tracking-widest border-b border-white/[0.05] pb-2">Bank Details</h3>
                <div className="grid gap-5 md:grid-cols-2">
                  {[
                    { label: "Account Holder Name", val: form1.bankDetails.accountHolderName, set: 'accountHolderName' },
                    { label: "Account Number", val: form1.bankDetails.accountNumber, set: 'accountNumber' },
                    { label: "IFSC Code", val: form1.bankDetails.ifsc, set: 'ifsc' },
                    { label: "Bank Name", val: form1.bankDetails.bankName, set: 'bankName' },
                  ].map((f, i) => (
                    <div key={i} className="space-y-1.5">
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">{f.label}</label>
                      <input
                        value={f.val} onChange={(e) => setForm1(s => ({ ...s, bankDetails: { ...s.bankDetails, [f.set]: e.target.value } }))}
                        className="w-full rounded-xl border border-white/[0.06] bg-[#0B0F19]/50 py-3 px-4 text-sm text-white outline-none transition-all focus:bg-[#0B0F19]/80 focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/20"
                      />
                    </div>
                  ))}
                </div>

                <div className="mt-8 pt-6 border-t border-white/[0.06] flex justify-end">
                  <motion.button
                    whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} disabled={loading}
                    onClick={async () => {
                      try {
                        setLoading(true);
                        await api.post('/seller/application/step1', form1);
                        toast.success('Business details saved!');
                        await loadApplication();
                      } catch (err) { toast.error(err.response?.data?.message || 'Failed to save'); } 
                      finally { setLoading(false); }
                    }}
                    className="rounded-xl bg-gradient-to-r from-orange-500 to-amber-400 px-6 py-3 font-bold text-black shadow-lg shadow-orange-500/20 disabled:opacity-50"
                  >
                    Save & Continue
                  </motion.button>
                </div>
              </motion.div>
            )}

            {/* ── STEP 2 ── */}
            {step === 2 && (
              <motion.div key="step2" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} transition={{ duration: 0.3 }}>
                <h2 className="mb-6 text-xl font-bold text-white flex items-center gap-2">
                  <FiCheckCircle className="text-orange-400" /> Document Verification
                </h2>
                <div className="grid gap-6 md:grid-cols-3">
                  {[
                    { label: "GST Proof", key: 'gstProof', desc: "Image or PDF" },
                    { label: "Bank Proof", key: 'bankProof', desc: "Cancelled cheque / passbook" },
                    { label: "Address Proof", key: 'addressProof', desc: "Utility bill / Aadhaar" },
                  ].map((doc, i) => (
                    <label key={i} className="group relative cursor-pointer overflow-hidden rounded-2xl border border-dashed border-white/[0.2] bg-[#0B0F19]/30 p-6 text-center transition-all hover:bg-[#0B0F19]/50 hover:border-orange-500/50">
                      <div className="mx-auto w-10 h-10 rounded-full bg-white/[0.05] flex items-center justify-center mb-3 group-hover:bg-orange-500/20 group-hover:text-orange-400 transition-colors">
                        <FiCheckCircle className="text-lg opacity-50 group-hover:opacity-100" />
                      </div>
                      <div className="font-bold text-white text-sm">{doc.label}</div>
                      <div className="mt-1 text-xs text-slate-500">{doc.desc}</div>
                      <input
                        type="file" accept="image/*,application/pdf"
                        onChange={(e) => setDocs(s => ({ ...s, [doc.key]: e.target.files?.[0] || null }))}
                        className="mt-4 block w-full text-xs text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-white/[0.05] file:text-white hover:file:bg-white/[0.1] transition-all"
                      />
                      {docs[doc.key] && (
                        <div className="mt-3 text-xs font-bold text-emerald-400 bg-emerald-500/10 py-1 rounded inline-block px-2">
                          Selected: {docs[doc.key].name.substring(0,15)}...
                        </div>
                      )}
                    </label>
                  ))}
                </div>

                <div className="mt-8 pt-6 border-t border-white/[0.06] flex items-center justify-between">
                  <button onClick={() => setStep(1)} className="text-sm font-bold text-slate-400 hover:text-white transition-colors">
                    &larr; Back
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} disabled={loading}
                    onClick={async () => {
                      try {
                        setLoading(true);
                        const fd = new FormData();
                        if (docs.gstProof) fd.append('gstProof', docs.gstProof);
                        if (docs.bankProof) fd.append('bankProof', docs.bankProof);
                        if (docs.addressProof) fd.append('addressProof', docs.addressProof);
                        await api.post('/seller/application/step2', fd);
                        toast.success('Documents submitted securely');
                        await loadApplication();
                      } catch (err) { toast.error(err.response?.data?.message || 'Failed to submit'); } 
                      finally { setLoading(false); }
                    }}
                    className="rounded-xl bg-gradient-to-r from-orange-500 to-amber-400 px-6 py-3 font-bold text-black shadow-lg shadow-orange-500/20 disabled:opacity-50"
                  >
                    Submit Securely
                  </motion.button>
                </div>
              </motion.div>
            )}

            {/* ── STEP 3 ── */}
            {step === 3 && (
              <motion.div key="step3" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3 }} className="text-center py-10">
                <div className="mx-auto w-20 h-20 rounded-full bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mb-6">
                  <div className="w-10 h-10 rounded-full border-t-2 border-b-2 border-blue-400 animate-spin" />
                </div>
                <h2 className="text-2xl font-bold text-white tracking-tight">Review in Progress</h2>
                <p className="mt-2 text-slate-400 max-w-sm mx-auto">
                  Our admin team is currently verifying your business credentials. We'll send you an email once approved.
                </p>

                {application?.review?.rejectionReason && (
                 <div className="mx-auto mt-6 max-w-md rounded-2xl border border-red-500/30 bg-red-500/10 p-5 text-left">
                    <div className="flex items-center gap-2 font-bold text-red-400 mb-2">
                      <FiAlertCircle /> Application Requires Action
                    </div>
                    <div className="text-sm text-red-200">{application.review.rejectionReason}</div>
                 </div>
                )}

                <div className="mt-10 flex items-center justify-center gap-4">
                  <motion.button
                    whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} disabled={loading}
                    onClick={async () => {
                      try {
                        setLoading(true);
                        await dispatch(fetchProfile()).unwrap();
                        await loadApplication();
                        toast.success('Status refreshed');
                      } catch { toast.error('Failed to refresh status'); } 
                      finally { setLoading(false); }
                    }}
                    className="rounded-xl border border-white/[0.1] bg-white/[0.05] px-6 py-3 font-bold text-white transition-all hover:bg-white/[0.1]"
                  >
                    Check Status
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

export default SellerPortal;
