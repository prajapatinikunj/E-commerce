import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { FiCreditCard, FiSmartphone, FiPackage, FiCornerDownRight, FiShield, FiCheckCircle } from 'react-icons/fi';
import { fetchCart } from '../redux/slices/cartSlice';

const schema = yup.object({
  fullName: yup.string().required('Full name is required'),
  address: yup.string().required('Address is required'),
  city: yup.string().required('City is required'),
  state: yup.string().optional(),
  postalCode: yup.string().required('Postal code is required').max(10, 'Max 10 characters'),
  phone: yup.string().required('Phone is required').matches(/^\d{10}$/, 'Enter valid 10-digit phone number'),
  paymentChoice: yup
    .string()
    .oneOf(['upi', 'credit_card', 'debit_card', 'cod'])
    .required('Select payment method'),
});

const PAYMENT_OPTIONS = [
  { id: 'upi', label: 'UPI', sub: 'GPay, PhonePe, Paytm', icon: FiSmartphone },
  { id: 'credit_card', label: 'Credit Card', sub: 'Visa, Mastercard', icon: FiCreditCard },
  { id: 'debit_card', label: 'Debit Card', sub: 'All banks supported', icon: FiCornerDownRight },
  { id: 'cod', label: 'Cash on Delivery', sub: 'Pay when you receive', icon: FiPackage },
];

function CheckoutStepper({ step }) {
  const steps = ['Cart', 'Checkout', 'Payment'];
  return (
    <div className="mb-8 flex items-center justify-center gap-2 sm:gap-4 w-full">
      {steps.map((s, i) => {
        const active = i + 1 === step;
        const done = i + 1 < step;
        return (
          <div key={s} className="flex items-center gap-2 sm:gap-4">
            <div className="flex flex-col items-center gap-2">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-all ${
                  done
                    ? 'bg-emerald-500 text-black shadow-[0_0_15px_rgba(16,185,129,0.4)]'
                    : active
                    ? 'bg-orange-500 text-black shadow-[0_0_15px_rgba(249,115,22,0.4)] ring-4 ring-orange-500/20'
                    : 'bg-[#0E1424] text-slate-500 border border-white/[0.05]'
                }`}
              >
                {done ? <FiCheckCircle size={14} /> : i + 1}
              </div>
              <span className={`text-[10px] sm:text-xs font-bold uppercase tracking-wider ${active ? 'text-orange-400' : done ? 'text-emerald-400' : 'text-slate-500'}`}>
                {s}
              </span>
            </div>
            {i !== steps.length - 1 && (
              <div className={`h-[2px] w-8 sm:w-16 mb-5 ${done ? 'bg-emerald-500' : 'bg-white/[0.05]'}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function Checkout() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { cart, loading } = useSelector((s) => s.cart);

  useEffect(() => {
    dispatch(fetchCart());
  }, [dispatch]);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { paymentChoice: 'upi' },
  });

  const selectedPayment = watch('paymentChoice') || 'upi';

  const cartSubtotal = cart?.items?.reduce((s, i) => s + i.price * i.quantity, 0) || 0;
  const taxPrice = cartSubtotal * 0.05;
  const shippingPrice = cartSubtotal > 500 ? 0 : 40;
  const totalAmount = cartSubtotal + taxPrice + shippingPrice;

  const onSubmit = (values) => {
    const { paymentChoice, ...shippingAddress } = values;
    const paymentMethod = paymentChoice;
    const paymentType = paymentChoice;
    sessionStorage.setItem(
      'checkout',
      JSON.stringify({
        shippingAddress,
        paymentMethod,
        paymentType,
      })
    );
    navigate('/payment');
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-white pt-24 pb-12 px-4 relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-orange-600/10 blur-[120px] rounded-full pointer-events-none" />

      <div className="relative z-10 max-w-6xl mx-auto">
        <CheckoutStepper step={2} />

        <div className="flex flex-col lg:flex-row gap-8 items-start mt-8">
          {/* Left: Form Area */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1 w-full rounded-[2rem] border border-white/[0.05] bg-[#0E1424]/60 p-6 sm:p-10 backdrop-blur-2xl shadow-2xl"
          >
            <h2 className="mb-8 text-2xl font-black text-white tracking-tight">Shipping Details</h2>
            
            <form id="checkout-form" onSubmit={handleSubmit(onSubmit)} className="space-y-6 text-sm">
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">Full name</label>
                  <input
                    className="w-full rounded-xl border border-white/[0.06] bg-[#0B0F19]/50 px-4 py-3 text-white placeholder-slate-500 outline-none transition-all focus:bg-[#0B0F19]/80 focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/20"
                    placeholder="John Doe"
                    {...register('fullName')}
                  />
                  {errors.fullName && <p className="text-xs text-red-400">{errors.fullName.message}</p>}
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">Phone (10 digits)</label>
                  <input
                    type="tel" maxLength={10}
                    className="w-full rounded-xl border border-white/[0.06] bg-[#0B0F19]/50 px-4 py-3 text-white placeholder-slate-500 outline-none transition-all focus:bg-[#0B0F19]/80 focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/20"
                    placeholder="9876543210"
                    {...register('phone')}
                  />
                  {errors.phone && <p className="text-xs text-red-400">{errors.phone.message}</p>}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">Complete Address</label>
                <textarea
                  rows={3}
                  className="w-full rounded-xl border border-white/[0.06] bg-[#0B0F19]/50 px-4 py-3 text-white placeholder-slate-500 outline-none transition-all focus:bg-[#0B0F19]/80 focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/20 resize-none"
                  placeholder="Street, building, landmark"
                  {...register('address')}
                />
                {errors.address && <p className="text-xs text-red-400">{errors.address.message}</p>}
              </div>

              <div className="grid gap-5 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">City</label>
                  <input
                    className="w-full rounded-xl border border-white/[0.06] bg-[#0B0F19]/50 px-4 py-3 text-white outline-none focus:border-orange-500/50"
                    placeholder="Mumbai" {...register('city')}
                  />
                  {errors.city && <p className="text-xs text-red-400">{errors.city.message}</p>}
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">State</label>
                  <input
                    className="w-full rounded-xl border border-white/[0.06] bg-[#0B0F19]/50 px-4 py-3 text-white outline-none focus:border-orange-500/50"
                    placeholder="Maharashtra" {...register('state')}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">Postal code</label>
                  <input
                    type="text" maxLength={10}
                    className="w-full rounded-xl border border-white/[0.06] bg-[#0B0F19]/50 px-4 py-3 text-white outline-none focus:border-orange-500/50"
                    placeholder="400001" {...register('postalCode')}
                  />
                  {errors.postalCode && <p className="text-xs text-red-400">{errors.postalCode.message}</p>}
                </div>
              </div>

              <div className="pt-6 border-t border-white/[0.05]">
                <h3 className="mb-4 text-base font-bold text-white flex items-center gap-2">
                  <FiShield className="text-orange-400" /> Secure Payment Method
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  {PAYMENT_OPTIONS.map((opt) => {
                    const isSelected = selectedPayment === opt.id;
                    return (
                      <motion.label
                        key={opt.id}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className={`flex cursor-pointer xl:items-center items-start gap-4 rounded-2xl border p-4 transition-all duration-300 ${
                          isSelected
                            ? 'border-orange-500/50 bg-gradient-to-r from-orange-500/10 to-orange-400/5 shadow-[0_0_20px_rgba(249,115,22,0.15)]'
                            : 'border-white/[0.05] bg-white/[0.02] hover:border-white/[0.1] hover:bg-white/[0.04]'
                        }`}
                      >
                        <div className="relative flex items-center justify-center w-5 h-5 mt-0.5 xl:mt-0">
                          <input
                            type="radio"
                            value={opt.id}
                            {...register('paymentChoice')}
                            className="peer absolute h-full w-full opacity-0 cursor-pointer"
                          />
                          <div className={`h-4 w-4 rounded-full border-2 transition-colors ${isSelected ? 'border-orange-500' : 'border-slate-500'}`} />
                          {isSelected && <div className="absolute w-2 h-2 rounded-full bg-orange-400" />}
                        </div>
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B0F19] mr-1 border border-white/[0.05] shadow-inner text-slate-300">
                          <opt.icon className={`text-lg ${isSelected ? 'text-orange-400' : ''}`} />
                        </div>
                        <div>
                          <p className="font-bold text-white">{opt.label}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">{opt.sub}</p>
                        </div>
                      </motion.label>
                    );
                  })}
                </div>
                {errors.paymentChoice && <p className="mt-2 text-xs text-red-400">{errors.paymentChoice.message}</p>}
              </div>
            </form>
          </motion.div>

          {/* Right: Order Summary */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
            className="w-full lg:w-[400px] shrink-0 space-y-6"
          >
            <div className="rounded-[2rem] border border-white/[0.05] bg-[#0E1424]/60 p-6 sm:p-8 backdrop-blur-2xl shadow-2xl">
              <h3 className="text-lg font-black text-white mb-6">Order Summary</h3>
              
              <div className="max-h-[200px] overflow-y-auto no-scrollbar mb-6 space-y-4 pr-2">
                {cart?.items?.map((item) => (
                  <div key={item.product?._id} className="flex items-center gap-4">
                    <div className="h-14 w-14 rounded-xl bg-white/[0.05] overflow-hidden border border-white/[0.05] flex-shrink-0">
                      <img src={item.product?.images?.[0]?.url || '/placeholder.png'} className="w-full h-full object-cover" alt="" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-white truncate">{item.product?.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5">Qty: {item.quantity}</p>
                    </div>
                    <div className="text-sm font-bold text-white">
                      ₹{(item.price * item.quantity).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-3 pt-6 border-t border-white/[0.06] text-sm">
                <div className="flex justify-between text-slate-400">
                  <span>Subtotal</span>
                  <span className="text-white font-semibold">₹{cartSubtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Tax (5%)</span>
                  <span className="text-white font-semibold">₹{taxPrice.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Shipping</span>
                  <span className={shippingPrice === 0 ? 'text-emerald-400 font-bold' : 'text-white font-semibold'}>
                    {shippingPrice === 0 ? 'FREE' : `₹${shippingPrice}`}
                  </span>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-white/[0.06] flex items-center justify-between pb-6">
                <span className="text-lg font-black text-white">Total</span>
                <span className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-amber-300">
                  ₹{totalAmount.toLocaleString()}
                </span>
              </div>

              <motion.button
                form="checkout-form" type="submit"
                whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                className="w-full rounded-2xl bg-gradient-to-r from-orange-500 to-amber-400 px-6 py-4 text-sm font-black uppercase tracking-wider text-black shadow-lg shadow-orange-500/25 transition-all hover:shadow-[0_0_30px_rgba(249,115,22,0.4)] hover:brightness-110"
              >
                Continue to Payment
              </motion.button>

              <div className="mt-6 flex items-center justify-center gap-2 text-xs font-medium text-slate-500">
                <FiShield className="text-emerald-500" /> Secure SSL Encrypted Checkout
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

export default Checkout;
