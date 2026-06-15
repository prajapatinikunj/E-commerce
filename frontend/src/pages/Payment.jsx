import { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import QRCode from 'qrcode';
import api from '../services/api';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { FiCreditCard, FiSmartphone, FiShield, FiCheckCircle, FiCheck } from 'react-icons/fi';
import { fetchCart } from '../redux/slices/cartSlice';

const cardSchema = yup.object({
  cardNumber: yup
    .string()
    .transform((v) => v?.replace(/\D/g, '') || '')
    .matches(/^\d{16}$/, 'Enter valid 16-digit card number')
    .required('Card number required'),
  expiry: yup
    .string()
    .transform((v) => {
      const d = (v || '').replace(/\D/g, '');
      if (d.length >= 2) return d.slice(0, 2) + '/' + d.slice(2, 4);
      return v || '';
    })
    .matches(/^(0[1-9]|1[0-2])\/\d{2}$/, 'Use MM/YY format')
    .required('Expiry required'),
  cvv: yup
    .string()
    .matches(/^\d{3,4}$/, 'Enter 3 or 4 digit CVV')
    .required('CVV required'),
  cardHolder: yup.string().min(2, 'Name too short').required('Card holder name required'),
});

function readCheckout() {
  try {
    return JSON.parse(sessionStorage.getItem('checkout') || 'null');
  } catch {
    return null;
  }
}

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

function Payment() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const dispatch = useDispatch();
  const { cart } = useSelector((s) => s.cart);
  const [loading, setLoading] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [upiOption, setUpiOption] = useState('qr');
  const [upiIdInput, setUpiIdInput] = useState('');
  const [timer, setTimer] = useState(null);
  const [qrStarted, setQrStarted] = useState(false);
  const [qrOrderId, setQrOrderId] = useState(null);
  const qrGenerated = useRef(false);
  const confirmCalledRef = useRef(false);
  const timerIntervalRef = useRef(null);
  const checkoutSnapshotRef = useRef(readCheckout());
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  // Helper: show animated success overlay for 2s then navigate
  const navigateAfterSuccess = useCallback((url) => {
    setPaymentSuccess(true);
    setTimeout(() => navigate(url, { replace: true }), 2000);
  }, [navigate]);

  const checkoutData = readCheckout() || checkoutSnapshotRef.current;

  const cartSubtotal = cart?.items?.reduce((s, i) => s + i.price * i.quantity, 0) || 0;
  const taxPrice = cartSubtotal * 0.05;
  const shippingPrice = cartSubtotal > 500 ? 0 : 40;
  const amount = cartSubtotal + taxPrice + shippingPrice;
  const paymentType = checkoutData?.paymentType || 'upi';

  const isSuccess = searchParams.get('success') === 'true';

  useEffect(() => {
    dispatch(fetchCart());
  }, [dispatch]);

  useEffect(() => {
    if (!checkoutData && !isSuccess) navigate('/checkout', { replace: true });
  }, [checkoutData, navigate, isSuccess]);

  useEffect(() => {
    if (paymentType !== 'upi' || qrGenerated.current || amount <= 0) return;
    const upiId = import.meta.env.VITE_UPI_ID || 'ecom@pay';
    const upiString = `upi://pay?pa=${upiId}&pn=eCOM%20Marketplace&am=${amount}&cu=INR`;
    QRCode.toDataURL(upiString, { width: 220, margin: 2 })
      .then(setQrDataUrl)
      .catch(() => {})
      .finally(() => {
        qrGenerated.current = true;
      });
  }, [paymentType, amount]);

  const startQrPaymentFlow = async () => {
    if (!checkoutData) return;
    if (qrStarted || !qrDataUrl) return;

    setLoading(true);
    confirmCalledRef.current = false;
    try {
      const orderRes = await api.post('/orders', {
        shippingAddress: checkoutData.shippingAddress,
        paymentMethod: 'upi',
      });
      const order = orderRes.data?.data;
      if (!order?._id) throw new Error('Order creation failed');

      const upiId = import.meta.env.VITE_UPI_ID || 'ecom@pay';
      const upiPayload = `upi://pay?pa=${upiId}&pn=eCOM%20Marketplace&am=${amount}&cu=INR`;
      await api.post('/payment/initiate', { orderId: order._id, qrPayload: upiPayload });

      setQrOrderId(order._id);
      setQrStarted(true);
      setTimer(null);
      toast.success('Scan the QR and stay on this page…');
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Payment initiation failed');
      setQrStarted(false);
      setQrOrderId(null);
      setTimer(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (paymentType !== 'upi' || upiOption !== 'qr' || !qrDataUrl) return;
    if (!qrStarted || !qrOrderId) return;
    if (timerIntervalRef.current) return;

    let remaining = 30;
    setTimer(remaining);

    timerIntervalRef.current = setInterval(() => {
      remaining -= 1;
      setTimer(remaining);

      if (remaining <= 0) {
        if (timerIntervalRef.current) {
          clearInterval(timerIntervalRef.current);
          timerIntervalRef.current = null;
        }

        if (confirmCalledRef.current) return;
        confirmCalledRef.current = true;

        (async () => {
          try {
            setLoading(true);
            await api.post('/payment/confirm', { orderId: qrOrderId });
            toast.success('Payment Successful');
            sessionStorage.removeItem('checkout');
            checkoutSnapshotRef.current = null;
            dispatch(fetchCart());
            navigateAfterSuccess(`?success=true&orderId=${qrOrderId}`);
          } catch (err) {
            toast.error(err.response?.data?.message || err.message || 'Payment failed');
          } finally {
            setLoading(false);
            setQrStarted(false);
            setQrOrderId(null);
            setTimer(null);
          }
        })();
      }
    }, 1000);

    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    };
  }, [paymentType, upiOption, qrDataUrl, qrStarted, qrOrderId, amount, navigate, dispatch]);

  const payWithUpiId = async () => {
    if (!checkoutData) return;
    const upi = upiIdInput.trim();
    if (!upi || !upi.includes('@')) {
      toast.error('Enter a valid UPI ID');
      return;
    }
    setLoading(true);
    try {
      const { data: orderRes } = await api.post('/orders', {
        shippingAddress: checkoutData.shippingAddress,
        paymentMethod: 'upi',
      });
      const mongoOrderId = orderRes.data._id;
      await api.post('/payment/create', {
        orderId: mongoOrderId,
        paymentMethod: 'upi',
        amount,
        upiId: upi,
      });
      toast.success('Payment Successful');
      sessionStorage.removeItem('checkout');
      checkoutSnapshotRef.current = null;
      dispatch(fetchCart());
      navigateAfterSuccess(`?success=true&orderId=${mongoOrderId}`);
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Payment failed');
    } finally {
      setLoading(false);
    }
  };

  const payWithCard = async (formValues) => {
    if (!checkoutData) return;
    const method = paymentType === 'debit_card' ? 'debit_card' : 'credit_card';
    const digits = (formValues.cardNumber || '').replace(/\D/g, '');
    const cardLast4 = digits.slice(-4);
    setLoading(true);
    try {
      const { data: orderRes } = await api.post('/orders', {
        shippingAddress: checkoutData.shippingAddress,
        paymentMethod: method,
      });
      const mongoOrderId = orderRes.data._id;
      await api.post('/payment/create', {
        orderId: mongoOrderId,
        paymentMethod: method,
        amount,
        cardLast4,
        paymentNote: `Demo ${method} · ${formValues.cardHolder}`,
      });
      toast.success('Payment Successful');
      sessionStorage.removeItem('checkout');
      checkoutSnapshotRef.current = null;
      dispatch(fetchCart());
      navigateAfterSuccess(`?success=true&orderId=${mongoOrderId}`);
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Payment failed');
    } finally {
      setLoading(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!checkoutData) return;
    setLoading(true);
    try {
      if (checkoutData.paymentMethod === 'cod') {
        const { data } = await api.post('/orders', {
          shippingAddress: checkoutData.shippingAddress,
          paymentMethod: 'cod',
        });
        toast.success('Order placed');
        sessionStorage.removeItem('checkout');
        checkoutSnapshotRef.current = null;
        dispatch(fetchCart());
        navigateAfterSuccess(`?success=true&orderId=${data.data._id}`);
        return;
      }
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed');
    } finally {
      setLoading(false);
    }
  };

  if (!checkoutData && !isSuccess) return null;

  return (
    <div className="min-h-screen bg-[#0B0F19] text-white pt-24 pb-12 px-4 relative overflow-hidden">
      {/* Payment success cinematic overlay */}
      <AnimatePresence>
        {paymentSuccess && <PaymentSuccessOverlay />}
      </AnimatePresence>

      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-orange-600/10 blur-[120px] rounded-full pointer-events-none" />

      <div className="relative z-10 max-w-6xl mx-auto">
        <CheckoutStepper step={isSuccess ? 4 : 3} />

        {isSuccess ? (
          <PaymentSuccessUI />
        ) : (
          <div className="flex flex-col lg:flex-row gap-8 items-start mt-8">
            {/* Left: Payment Flow Area */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="flex-1 w-full rounded-[2rem] border border-white/[0.05] bg-[#0E1424]/60 p-6 sm:p-10 backdrop-blur-2xl shadow-2xl relative"
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-black text-white tracking-tight">Complete Payment</h2>
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-xs font-bold shadow-[0_0_15px_rgba(249,115,22,0.15)]">
                  TEST MODE
                </div>
              </div>

              {/* Payment Area */}
              <div className="space-y-6">
                {paymentType === 'cod' && (
                 <div className="space-y-6">
                    <div className="rounded-xl bg-white/[0.02] border border-white/[0.05] p-5">
                      <p className="text-sm font-semibold text-white">Cash on Delivery (COD)</p>
                      <p className="text-sm text-slate-400 mt-1">
                        You will pay directly to the delivery agent when your package arrives.
                      </p>
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handlePlaceOrder}
                      disabled={loading}
                      className="w-full rounded-2xl bg-gradient-to-r from-orange-500 to-amber-400 px-6 py-4 text-sm font-black uppercase tracking-wider text-black shadow-lg shadow-orange-500/25 transition-all hover:shadow-[0_0_30px_rgba(249,115,22,0.4)] hover:brightness-110 disabled:opacity-60"
                    >
                      {loading ? 'Processing...' : 'Place Order Now'}
                    </motion.button>
                 </div>
                )}

                {paymentType === 'upi' && (
                  <div className="space-y-6">
                    <div className="flex bg-[#0B0F19]/50 rounded-2xl p-1.5 border border-white/[0.05]">
                      <button
                        type="button"
                        onClick={() => setUpiOption('qr')}
                        className={`flex-1 rounded-xl px-4 py-3 text-sm font-bold transition-all ${
                          upiOption === 'qr'
                            ? 'bg-[#121826] text-orange-400 shadow-lg border border-white/[0.05]'
                            : 'text-slate-400 hover:text-white hover:bg-white/[0.02]'
                        }`}
                      >
                        Scan QR
                      </button>
                      <button
                        type="button"
                        onClick={() => setUpiOption('id')}
                        className={`flex-1 rounded-xl px-4 py-3 text-sm font-bold transition-all ${
                          upiOption === 'id'
                            ? 'bg-[#121826] text-orange-400 shadow-lg border border-white/[0.05]'
                            : 'text-slate-400 hover:text-white hover:bg-white/[0.02]'
                        }`}
                      >
                        UPI ID
                      </button>
                    </div>

                    {upiOption === 'qr' && qrDataUrl && (
                      <UPIQRSection
                        qrDataUrl={qrDataUrl}
                        amount={amount}
                        upiId={import.meta.env.VITE_UPI_ID || 'ecom@pay'}
                        timer={timer}
                        qrStarted={qrStarted}
                        loading={loading}
                        onPaid={startQrPaymentFlow}
                      />
                    )}

                    {upiOption === 'id' && (
                      <div className="space-y-4 rounded-2xl border border-white/[0.05] bg-white/[0.02] p-6">
                        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">Enter UPI ID</label>
                        <input
                          type="text"
                          value={upiIdInput}
                          onChange={(e) => setUpiIdInput(e.target.value)}
                          placeholder="yourname@upi"
                          className="w-full rounded-xl border border-white/[0.06] bg-[#0B0F19]/50 px-4 py-3 text-white placeholder-slate-500 outline-none transition-all focus:bg-[#0B0F19]/80 focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/20"
                        />
                        <motion.button
                          type="button"
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={payWithUpiId}
                          disabled={loading}
                          className="w-full mt-2 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-400 px-6 py-4 text-sm font-black uppercase tracking-wider text-black shadow-lg shadow-orange-500/25 transition-all hover:shadow-[0_0_30px_rgba(249,115,22,0.4)] disabled:opacity-60"
                        >
                          {loading ? 'Processing...' : 'Pay with UPI'}
                        </motion.button>
                      </div>
                    )}
                  </div>
                )}

                {(paymentType === 'credit_card' || paymentType === 'debit_card') && (
                  <CardFormSection
                    title={paymentType === 'debit_card' ? 'Debit card' : 'Credit card'}
                    onSubmit={payWithCard}
                    loading={loading}
                  />
                )}
              </div>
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
                    ₹{amount.toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center justify-center gap-2 text-xs font-medium text-slate-500">
                  <FiShield className="text-emerald-500" /> Secure SSL Encrypted Checkout
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
}

/* Payment success cinematic overlay — matches Login.jsx style */
function PaymentSuccessOverlay() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0B0F19]/90 backdrop-blur-md"
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.15 }}
        className="flex flex-col items-center gap-5 text-center"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 500, damping: 22, delay: 0.25 }}
          className="flex h-24 w-24 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 shadow-[0_0_60px_rgba(16,185,129,0.4)] ring-1 ring-emerald-500/30"
        >
          <FiCheck className="h-12 w-12" />
        </motion.div>
        <motion.h2
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="text-3xl font-black tracking-tight text-white"
        >
          Payment Successful!
        </motion.h2>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="text-slate-400"
        >
          Your order has been placed
        </motion.p>
      </motion.div>
    </motion.div>
  );
}

function UPIQRSection({ qrDataUrl, amount, upiId, timer, qrStarted, loading, onPaid }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center rounded-2xl border border-white/[0.05] bg-white/[0.02] p-8"
    >
      <div className="mb-6 flex items-center gap-2 text-orange-400 font-bold tracking-wide">
        <FiSmartphone className="text-xl" />
        <span>SCAN TO PAY</span>
      </div>
      <div className="rounded-2xl bg-white p-4 shadow-xl">
        <img src={qrDataUrl} alt="UPI QR Code" className="h-48 w-48" />
      </div>
      <p className="mt-5 text-2xl font-black text-white">₹{amount.toLocaleString()}</p>
      <p className="mt-1 text-xs font-medium text-slate-400">{upiId}</p>
      
      {!qrStarted ? (
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onPaid}
          disabled={loading}
          className="mt-8 w-full rounded-2xl bg-gradient-to-r from-orange-500 to-amber-400 px-6 py-4 text-sm font-black uppercase tracking-wider text-black shadow-lg shadow-orange-500/25 transition-all hover:shadow-[0_0_30px_rgba(249,115,22,0.4)] disabled:opacity-60"
        >
          {loading ? 'Please wait…' : "I've paid, confirm payment"}
        </motion.button>
      ) : timer !== null && timer > 0 ? (
        <div className="mt-8 w-full rounded-2xl bg-orange-500/10 border border-orange-500/20 px-6 py-4 text-center">
          <p className="text-sm font-bold text-orange-400">
            Confirming Payment
          </p>
          <div className="w-full bg-white/[0.05] h-1.5 rounded-full mt-3 overflow-hidden">
             <motion.div 
               className="bg-orange-400 h-full"
               initial={{ width: "100%" }}
               animate={{ width: "0%" }}
               transition={{ duration: timer, ease: "linear" }}
             />
          </div>
          <p className="text-xs text-orange-400/60 mt-2">{timer} seconds remaining</p>
        </div>
      ) : (
        <p className="mt-8 text-sm font-bold text-amber-400 animate-pulse">Confirming transaction...</p>
      )}
    </motion.div>
  );
}

function CardFormSection({ title, onSubmit, loading }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: yupResolver(cardSchema) });

  return (
    <motion.form
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-5 rounded-2xl border border-white/[0.05] bg-white/[0.02] p-6 sm:p-8"
    >
      <div className="flex items-center gap-2 text-white font-bold tracking-wide border-b border-white/[0.05] pb-4 mb-2">
        <FiCreditCard className="text-orange-400 text-xl" />
        <span>{title}</span>
      </div>
      
      <div className="space-y-1.5">
        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">Name on Card</label>
        <input
          {...register('cardHolder')}
          placeholder="e.g. John Doe"
          className="w-full rounded-xl border border-white/[0.06] bg-[#0B0F19]/50 px-4 py-3 text-white placeholder-slate-500 outline-none transition-all focus:bg-[#0B0F19]/80 focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/20"
        />
        {errors.cardHolder && <p className="text-xs text-red-400">{errors.cardHolder.message}</p>}
      </div>
      
      <div className="space-y-1.5">
        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">Card number</label>
        <div className="relative">
          <input
            {...register('cardNumber')}
            placeholder="1234 5678 9012 3456"
            maxLength={19}
            className="w-full rounded-xl border border-white/[0.06] bg-[#0B0F19]/50 pl-4 pr-10 py-3 text-white placeholder-slate-500 outline-none transition-all focus:bg-[#0B0F19]/80 focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/20 tracking-widest font-mono"
          />
          <FiCreditCard className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500" />
        </div>
        {errors.cardNumber && <p className="text-xs text-red-400">{errors.cardNumber.message}</p>}
      </div>
      
      <div className="grid grid-cols-2 gap-5">
        <div className="space-y-1.5">
          <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">Expiry</label>
          <input
            {...register('expiry')}
            placeholder="MM/YY"
            maxLength={5}
            className="w-full rounded-xl border border-white/[0.06] bg-[#0B0F19]/50 px-4 py-3 text-white placeholder-slate-500 outline-none transition-all focus:bg-[#0B0F19]/80 focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/20 font-mono tracking-widest text-center"
          />
          {errors.expiry && <p className="text-xs text-red-400">{errors.expiry.message}</p>}
        </div>
        <div className="space-y-1.5">
          <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">CVV</label>
          <input
            type="password"
            {...register('cvv')}
            placeholder="•••"
            maxLength={4}
            className="w-full rounded-xl border border-white/[0.06] bg-[#0B0F19]/50 px-4 py-3 text-white placeholder-slate-500 outline-none transition-all focus:bg-[#0B0F19]/80 focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/20 font-mono tracking-widest text-center"
          />
          {errors.cvv && <p className="text-xs text-red-400">{errors.cvv.message}</p>}
        </div>
      </div>
      
      <motion.button
        type="submit"
        disabled={loading}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="mt-2 w-full rounded-2xl bg-gradient-to-r from-orange-500 to-amber-400 px-6 py-4 text-sm font-black uppercase tracking-wider text-black shadow-lg shadow-orange-500/25 transition-all hover:shadow-[0_0_30px_rgba(249,115,22,0.4)] disabled:opacity-60"
      >
        {loading ? 'Processing…' : 'Pay Secured'}
      </motion.button>
    </motion.form>
  );
}

function PaymentSuccessUI() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      className="max-w-xl mx-auto rounded-[2rem] bg-[#0E1424]/80 p-8 sm:p-12 text-center backdrop-blur-xl border border-emerald-500/20 shadow-[0_20px_60px_rgba(16,185,129,0.15)] mt-8"
    >
      <motion.div 
        initial={{ scale: 0, rotate: -45 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15 }}
        className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400/20 to-emerald-500/20 ring-1 ring-emerald-500/40 shadow-[0_0_30px_rgba(16,185,129,0.3)] mb-6"
      >
        <FiCheckCircle className="h-12 w-12 text-emerald-400" />
      </motion.div>
      <h2 className="text-3xl font-black text-white mb-10">Successful</h2>
      
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <Link 
          to="/"
          className="flex-1 rounded-xl bg-white/[0.05] border border-white/[0.1] px-6 py-4 text-sm font-bold text-white transition-all hover:bg-white/[0.1] hover:scale-[1.02]"
        >
          Home Page
        </Link>
        <Link 
          to="/history"
          className="flex-1 rounded-xl bg-gradient-to-r from-orange-500 to-amber-400 px-6 py-4 text-sm font-black text-black shadow-lg shadow-orange-500/25 transition-all hover:scale-[1.02] hover:shadow-[0_0_30px_rgba(249,115,22,0.4)]"
        >
          History
        </Link>
      </div>
    </motion.div>
  );
}

export default Payment;
