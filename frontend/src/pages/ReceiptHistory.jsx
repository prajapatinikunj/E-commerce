import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../services/api';
import toast from 'react-hot-toast';
import { PRODUCT_PLACEHOLDER } from '../constants/images';

function ReceiptHistory() {
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/receipts/history')
      .then(({ data }) => setReceipts(data.data || []))
      .catch(() => {
        setReceipts([]);
        toast.error('Failed to load receipts');
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl animate-pulse rounded-xl glass-panel p-8">
        <div className="h-8 w-48 rounded bg-slate-700" />
        <div className="mt-6 h-64 rounded bg-slate-700" />
      </div>
    );
  }

  const formatDate = (d) =>
    d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '–';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-4xl"
    >
      <h1 className="mb-6 text-2xl font-bold text-white">Receipt History</h1>

      {receipts.length === 0 ? (
        <div className="rounded-xl glass-panel p-12 text-center text-slate-400 shadow-xl ring-1 ring-white/10">
          No receipts yet. Your payment receipts will appear here.
        </div>
      ) : (
        <div className="space-y-6">
          {receipts.map((r) => (
            <motion.div
              key={r._id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="overflow-hidden rounded-xl glass-panel shadow-xl ring-1 ring-white/10"
            >
              {/* Receipt card header */}
              <div className="border-b border-white/10 bg-slate-900/50 backdrop-blur-md px-6 py-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                    <div>
                      <p className="text-xs text-slate-500">Order ID</p>
                      <p className="font-mono font-semibold text-orange-500">
                        #{String(r.orderId).slice(-8).toUpperCase()}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Date</p>
                      <p className="text-white">{formatDate(r.createdAt)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Amount</p>
                      <p className="text-lg font-bold text-white">₹{Number(r.amount).toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Payment Method</p>
                      <p className="text-slate-300">{r.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Online'}</p>
                    </div>
                    <div>
                      <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-xs font-semibold text-emerald-400">
                        {r.status}
                      </span>
                    </div>
                  </div>
                  <Link
                    to={`/receipt/${r.orderId}`}
                    className="rounded-xl bg-gradient-to-r from-orange-500 to-orange-400 px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-[#e67e00]"
                  >
                    View Receipt
                  </Link>
                </div>
              </div>

              {/* Products list */}
              <div className="px-6 py-4">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Products</p>
                <div className="space-y-3">
                  {(r.products || []).map((product, idx) => (
                    <div
                      key={product.productId || idx}
                      className="flex items-center gap-4 rounded-xl border border-white/10 bg-slate-900/40 backdrop-blur-sm p-3"
                    >
                      <img
                        src={product.image || PRODUCT_PLACEHOLDER}
                        alt={product.name}
                        className="h-14 w-14 shrink-0 rounded-xl object-contain glass-panel"
                        onError={(e) => {
                          e.target.src = PRODUCT_PLACEHOLDER;
                          e.target.onerror = null;
                        }}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-white">{product.name}</p>
                        <p className="text-sm text-slate-400">₹{Number(product.price).toLocaleString()} × {product.quantity}</p>
                      </div>
                      <p className="shrink-0 font-semibold text-orange-500">
                        ₹{Number(product.total || product.price * product.quantity).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}

export default ReceiptHistory;
