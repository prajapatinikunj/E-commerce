import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';
import toast from 'react-hot-toast';
import { PRODUCT_PLACEHOLDER } from '../constants/images';
import { isOrderPaid, formatOrderPaymentMethodLabel } from '../utils/orderPayment';
import { FiBox, FiTruck, FiMapPin, FiRefreshCw, FiExternalLink, FiX, FiCreditCard, FiSmartphone } from 'react-icons/fi';

/* ── Animation Variants ── */
const staggerContainer = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.1 } } };
const fadeUp = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.5 } } };
const modalVariants = { hidden: { opacity: 0, scale: 0.95 }, visible: { opacity: 1, scale: 1 } };

function OrderDetail() {
  const { id } = useParams();
  const [state, setState] = useState({ loading: true, order: null });

  // Return Modal State
  const [returnModalOpen, setReturnModalOpen] = useState(false);
  const [returnSubmitting, setReturnSubmitting] = useState(false);
  const [rf, setRf] = useState({
    condition: '', // "Received damaged", "Wrong item", "Damaged by user"
    reason: '',
    refundMethod: 'cash', // 'cash' or 'online'
    paymentMethod: 'card', // 'card' or 'upi'
    cardNumber: '',
    cardHolder: '',
    expiry: '',
    cvv: '',
    upiId: ''
  });

  useEffect(() => {
    let isMounted = true;
    const fetchOrder = async () => {
      try {
        const { data } = await api.get(`/orders/${id}`);
        if (!isMounted) return;
        setState({ loading: false, order: data.data });
      } catch {
        if (!isMounted) return;
        setState({ loading: false, order: null });
      }
    };
    fetchOrder();
    return () => { isMounted = false; };
  }, [id]);

  if (state.loading) {
    return (
      <div className="mx-auto max-w-4xl p-6">
        <div className="h-40 animate-pulse rounded-2xl bg-white/[0.05]" />
        <div className="mt-4 h-64 animate-pulse rounded-2xl bg-white/[0.05]" />
      </div>
    );
  }

  if (!state.order) {
    return (
      <div className="mx-auto max-w-4xl p-6 text-center">
        <p className="text-sm font-semibold text-slate-400">Order not found.</p>
        <Link to="/home" className="mt-4 inline-block text-amazon-orange hover:underline">Return Home</Link>
      </div>
    );
  }

  const o = state.order;
  const isPaid = isOrderPaid(o);
  const statusColor = 
    o.orderStatus === 'delivered' ? 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20' :
    o.orderStatus === 'shipped' ? 'text-blue-400 bg-blue-400/10 border-blue-400/20' :
    'text-amber-400 bg-amber-400/10 border-amber-400/20';

  const refundDeduction = o.totalPrice * 0.03;
  const refundEstimated = Math.max(0, o.totalPrice - refundDeduction);

  const handleSubmitReturn = async (e) => {
    e.preventDefault();
    if (!rf.condition) return toast.error('Please select product condition');
    if (rf.condition === 'Damaged by user') return toast.error('Return is not allowed: Product damaged by user');
    if (!rf.reason.trim()) return toast.error('Please provide a reason');

    if (rf.refundMethod === 'online') {
      if (rf.paymentMethod === 'card') {
        if (!rf.cardNumber || !rf.cardHolder || !rf.expiry || !rf.cvv) return toast.error('Please complete card info');
      } else if (rf.paymentMethod === 'upi') {
        if (!rf.upiId) return toast.error('Please enter UPI ID');
      }
    }

    try {
      setReturnSubmitting(true);
      const payload = {
        condition: rf.condition,
        reason: rf.reason,
        refundMethod: rf.refundMethod,
      };
      if (rf.refundMethod === 'online') {
        payload.paymentMethod = rf.paymentMethod;
        payload.paymentDetails = {
          cardNumber: rf.cardNumber, cardHolder: rf.cardHolder, expiry: rf.expiry, cvv: rf.cvv, upiId: rf.upiId
        };
      }

      await api.post(`/orders/${o._id}/return`, payload);
      toast.success('Return request submitted securely');
      setReturnModalOpen(false);
      
      // Reload order state
      const { data } = await api.get(`/orders/${id}`);
      setState({ loading: false, order: data.data });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to request return');
    } finally {
      setReturnSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl p-4 sm:p-6 lg:p-8 space-y-6">
      
      {/* ── Order Header Card ── */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl border border-white/[0.05] bg-[#0E1424]/60 backdrop-blur-2xl p-6 md:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-orange-500/10 blur-[80px] rounded-full pointer-events-none" />
        
        <div className="relative z-10 flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.05] pb-6 mb-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="h-10 w-10 rounded-xl bg-orange-500/20 text-orange-400 flex items-center justify-center flex-shrink-0">
                <FiBox className="text-xl" />
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-white">Order <span className="font-mono text-orange-400 uppercase">#{o._id.slice(-8)}</span></h1>
            </div>
            <p className="text-sm text-slate-400 ml-13">
              Placed on <span className="text-slate-300 font-medium">{new Date(o.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-slate-500 uppercase tracking-widest font-bold mb-1">Total Amount</p>
            <p className="text-3xl font-black text-white tracking-tight">₹{Number(o.totalPrice || 0).toLocaleString()}</p>
          </div>
        </div>

        <div className="relative z-10 grid gap-6 sm:grid-cols-2 md:grid-cols-3">
          {/* Fulfillment Status */}
          <div className="space-y-2">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Fulfillment</p>
            <span className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${statusColor}`}>
              <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" /> {o.orderStatus || 'Pending'}
            </span>
            <div className="pt-2">
              <Link to={`/order/${o._id}/track`} className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-400 hover:text-orange-300 transition-colors">
                <FiTruck /> Track Shipment
              </Link>
            </div>
          </div>

          {/* Payment Status */}
          <div className="space-y-2">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Payment</p>
            <div className="flex items-center gap-2">
              <span className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${isPaid ? 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20' : 'text-rose-400 bg-rose-400/10 border-rose-400/20'}`}>
                {isPaid ? 'Paid' : 'Pending'}
              </span>
              <span className="text-xs font-medium text-slate-400 block mt-1 px-1">{formatOrderPaymentMethodLabel(o.paymentMethod)}</span>
            </div>
            {o.orderStatus === 'delivered' && o.returnStatus === 'none' && (
              <div className="pt-2">
                <button
                  onClick={() => setReturnModalOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-rose-400 transition-colors bg-white/[0.04] px-3 py-1.5 rounded-lg border border-white/[0.05]"
                >
                  <FiRefreshCw /> Return Product
                </button>
              </div>
            )}
            {o.returnStatus && o.returnStatus !== 'none' && (
              <div className="pt-2">
                <p className="text-xs font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1">
                   Return: <span className={o.returnStatus === 'approved' ? 'text-emerald-400' : 'text-amber-400'}>{o.returnStatus}</span>
                </p>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* ── Order Items & Address Grid ── */}
      <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="grid gap-6 md:grid-cols-3">
        {/* Items List */}
        <motion.div variants={fadeUp} className="md:col-span-2 rounded-3xl border border-white/[0.05] bg-[#0E1424]/40 backdrop-blur-xl p-6">
          <h2 className="text-lg font-bold text-white tracking-tight mb-4 flex items-center gap-2"><FiBox className="text-orange-400" /> Items Summary</h2>
          <ul className="space-y-3">
            {(o.orderItems || []).map((item, idx) => (
              <li key={item.productId || item._id || idx} className="flex gap-4 p-4 rounded-2xl bg-white/[0.02] border border-white/[0.02] hover:bg-white/[0.04] transition-colors">
                <img src={item.image || PRODUCT_PLACEHOLDER} alt={item.name || 'Product'} className="h-16 w-16 rounded-xl object-contain bg-[#0B0F19] p-1" loading="lazy" />
                <div className="flex-1 flex flex-col justify-center">
                  <Link to={`/product/${item.productId}`} className="font-semibold text-slate-200 hover:text-orange-400 hover:underline transition-colors line-clamp-1 inline-flex items-center gap-1">
                    {item.name || 'Product'} <FiExternalLink className="opacity-50 text-[10px]" />
                  </Link>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-xs text-slate-500 font-medium">Quantity: {item.quantity || 1}</span>
                    <span className="text-sm font-bold text-slate-300 tracking-tight">₹{Number(item.price || 0).toLocaleString()}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </motion.div>

        {/* Shipping Address */}
        <motion.div variants={fadeUp} className="rounded-3xl border border-white/[0.05] bg-[#0E1424]/40 backdrop-blur-xl p-6 h-fit shrink-0">
          <h2 className="text-lg font-bold text-white tracking-tight mb-4 flex items-center gap-2"><FiMapPin className="text-orange-400" /> Shipping Destination</h2>
          <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.02] text-sm text-slate-400 leading-relaxed">
            <p className="font-bold text-slate-200 text-base mb-2">{o.shippingAddress?.fullName || '-'}</p>
            <p>{o.shippingAddress?.address || '-'}</p>
            <p>{o.shippingAddress?.city || ''}, {o.shippingAddress?.state || ''} {o.shippingAddress?.postalCode || ''}</p>
            <p className="mt-3 pt-3 border-t border-white/[0.05] font-mono text-slate-300 flex items-center gap-2">
              <span className="text-xs text-slate-500">TEL</span> {o.shippingAddress?.phone || '-'}
            </p>
          </div>
        </motion.div>
      </motion.div>

      {/* ── Return Request Modal ── */}
      <AnimatePresence>
        {returnModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setReturnModalOpen(false)} className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
            <motion.div variants={modalVariants} initial="hidden" animate="visible" exit="hidden" className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-white/[0.1] bg-[#0c1222] shadow-2xl p-6 md:p-8">
              
              <div className="absolute top-0 right-0 w-64 h-64 bg-orange-600/10 blur-[80px] rounded-full pointer-events-none" />
              
              <button onClick={() => setReturnModalOpen(false)} className="absolute right-6 top-6 text-slate-500 hover:text-white transition-colors">
                <FiX className="text-xl" />
              </button>

              <h2 className="text-2xl font-black text-white mb-6">Product Return</h2>

              <form onSubmit={handleSubmitReturn} className="space-y-5 relative z-10">
                {/* Condition */}
                <div className="space-y-1.5">
                   <label className="text-xs font-bold uppercase tracking-widest text-slate-400">Current Condition</label>
                   <select 
                     value={rf.condition} onChange={(e) => setRf({...rf, condition: e.target.value})}
                     className="w-full rounded-xl border border-white/[0.1] bg-[#0E1424] py-3 px-4 text-sm text-white outline-none focus:border-orange-500/50"
                   >
                     <option value="" disabled>Select condition...</option>
                     <option value="Received damaged / Wrong item">Received damaged / Wrong item</option>
                     <option value="Size issue / Does not fit">Size issue / Does not fit</option>
                     <option value="Damaged by user">User damaged product (Not Returnable)</option>
                   </select>
                   {rf.condition === 'Damaged by user' && (
                     <p className="text-xs text-rose-500 font-bold mt-1">Return is not allowed for user damaged products.</p>
                   )}
                </div>

                {/* Reason */}
                <div className="space-y-1.5">
                   <label className="text-xs font-bold uppercase tracking-widest text-slate-400">Detailed Reason</label>
                   <textarea
                     value={rf.reason} onChange={(e) => setRf({...rf, reason: e.target.value})} rows="2"
                     className="w-full rounded-xl border border-white/[0.1] bg-[#0E1424] py-3 px-4 text-sm text-white outline-none focus:border-orange-500/50 resize-none placeholder-slate-600"
                     placeholder="Please provide explicit details..."
                   ></textarea>
                </div>

                {/* Refund Method */}
                <div className="space-y-2">
                   <label className="text-xs font-bold uppercase tracking-widest text-slate-400">Refund Method</label>
                   <div className="grid grid-cols-2 gap-3">
                     <button type="button" onClick={() => setRf({...rf, refundMethod: 'cash'})} className={`py-3 rounded-xl border font-bold text-sm transition-all flex justify-center items-center gap-2 ${rf.refundMethod === 'cash' ? 'border-orange-500/50 bg-orange-500/10 text-orange-400' : 'border-white/[0.1] bg-white/[0.02] text-slate-500 hover:text-slate-300'}`}>
                       Cash
                     </button>
                     <button type="button" onClick={() => setRf({...rf, refundMethod: 'online'})} className={`py-3 rounded-xl border font-bold text-sm transition-all flex justify-center items-center gap-2 ${rf.refundMethod === 'online' ? 'border-orange-500/50 bg-orange-500/10 text-orange-400' : 'border-white/[0.1] bg-white/[0.02] text-slate-500 hover:text-slate-300'}`}>
                       Online Options
                     </button>
                   </div>
                </div>

                <AnimatePresence>
                  {rf.refundMethod === 'online' && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="space-y-4 overflow-hidden">
                       
                       <div className="grid grid-cols-2 gap-3 mt-4">
                         <button type="button" onClick={() => setRf({...rf, paymentMethod: 'card'})} className={`py-2 rounded-lg border text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${rf.paymentMethod === 'card' ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400' : 'border-white/[0.1] text-slate-500'}`}>
                           <FiCreditCard /> Card Transfer
                         </button>
                         <button type="button" onClick={() => setRf({...rf, paymentMethod: 'upi'})} className={`py-2 rounded-lg border text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${rf.paymentMethod === 'upi' ? 'border-sky-500/50 bg-sky-500/10 text-sky-400' : 'border-white/[0.1] text-slate-500'}`}>
                           <FiSmartphone /> UPI Request
                         </button>
                       </div>

                       <div className="p-4 rounded-xl border border-white/[0.05] bg-white/[0.02] space-y-3">
                          {rf.paymentMethod === 'upi' ? (
                             <div className="space-y-1.5">
                               <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Connected UPI ID</label>
                               <input value={rf.upiId} onChange={(e) => setRf({...rf, upiId: e.target.value})} className="w-full rounded-lg border border-white/[0.1] bg-black/50 py-2.5 px-3 text-sm text-white outline-none focus:border-sky-500/50 placeholder-slate-700" placeholder="user@bank" />
                             </div>
                          ) : (
                             <div className="grid gap-3">
                               <div className="space-y-1.5">
                                 <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Card Holder Name</label>
                                 <input value={rf.cardHolder} onChange={(e) => setRf({...rf, cardHolder: e.target.value})} className="w-full rounded-lg border border-white/[0.1] bg-black/50 py-2.5 px-3 text-sm text-white outline-none focus:border-emerald-500/50" />
                               </div>
                               <div className="space-y-1.5">
                                 <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Card Number</label>
                                 <input value={rf.cardNumber} onChange={(e) => setRf({...rf, cardNumber: e.target.value})} maxLength={19} className="w-full rounded-lg border border-white/[0.1] bg-black/50 py-2.5 px-3 text-sm text-white outline-none focus:border-emerald-500/50 font-mono tracking-widest" placeholder="XXXX XXXX XXXX XXXX" />
                               </div>
                               <div className="grid grid-cols-2 gap-3">
                                  <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Expiry (MM/YY)</label>
                                    <input value={rf.expiry} onChange={(e) => setRf({...rf, expiry: e.target.value})} maxLength={5} className="w-full rounded-lg border border-white/[0.1] bg-black/50 py-2.5 px-3 text-sm text-white outline-none focus:border-emerald-500/50 font-mono" placeholder="MM/YY" />
                                  </div>
                                  <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">CVV</label>
                                    <input value={rf.cvv} onChange={(e) => setRf({...rf, cvv: e.target.value})} maxLength={4} type="password" className="w-full rounded-lg border border-white/[0.1] bg-black/50 py-2.5 px-3 text-sm text-white outline-none focus:border-emerald-500/50 font-mono tracking-widest" placeholder="***" />
                                  </div>
                               </div>
                             </div>
                          )}
                       </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Arithmetic Section */}
                <div className="mt-4 p-4 rounded-xl border border-orange-500/20 bg-orange-500/5 space-y-2">
                  <div className="flex justify-between text-xs font-bold text-slate-400">
                    <span>Original Price</span>
                    <span>₹{Number(o.totalPrice || 0).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-[11px] font-bold text-rose-400">
                    <span>Service Deduction (3%)</span>
                    <span>- ₹{Number(refundDeduction).toLocaleString(undefined, {minimumFractionDigits: 1, maximumFractionDigits: 1})}</span>
                  </div>
                  <div className="pt-2 border-t border-orange-500/20 flex justify-between font-black text-white text-sm">
                    <span>Estimated Refund</span>
                    <span className="text-emerald-400">₹{Number(refundEstimated).toLocaleString(undefined, {minimumFractionDigits: 1, maximumFractionDigits: 1})}</span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-2 font-medium leading-relaxed">
                    By submitting, you acknowledge that a 3% deduction applies if the seller approves the return. You will be refunded the estimated total.
                  </p>
                </div>

                <motion.button
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                  disabled={rf.condition === 'Damaged by user' || returnSubmitting}
                  type="submit"
                  className="w-full py-3.5 rounded-xl bg-orange-500 text-black font-black text-sm tracking-wide shadow-lg shadow-orange-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {returnSubmitting ? 'Processing Request...' : 'Confirm Return Strategy'}
                </motion.button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default OrderDetail;
