import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../services/api';
import toast from 'react-hot-toast';
import { PRODUCT_PLACEHOLDER } from '../constants/images';
import { formatOrderPaymentMethodLabel } from '../utils/orderPayment';

function History() {
  const [state, setState] = useState({ loading: true, orders: [] });
  const [cancelConfirm, setCancelConfirm] = useState(null);

  const fetchOrders = async () => {
    try {
      const { data } = await api.get('/orders/my-orders');
      setState((s) => ({ ...s, loading: false, orders: data.data || [] }));
    } catch (err) {
      setState((s) => ({ ...s, loading: false, orders: [] }));
      toast.error(err.response?.data?.message || 'Failed to load orders');
    }
  };

  useEffect(() => {
    let isMounted = true;
    fetchOrders().then(() => {
      if (!isMounted) return;
    });
    return () => { isMounted = false; };
  }, []);

  const handleCancel = async (orderId) => {
    try {
      await api.put(`/orders/${orderId}/cancel`);
      toast.success('Order cancelled');
      setCancelConfirm(null);
      fetchOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel order');
    }
  };

  if (state.loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded glass-panel" />
        <div className="h-64 animate-pulse rounded-xl bg-slate-800/50 backdrop-blur-md" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl glass-panel p-5 shadow-xl ring-1 ring-white/10">
        <h1 className="text-xl font-bold text-white">Order History</h1>
        <p className="mt-1 text-sm text-slate-400">
          View your orders, product details and request returns.
        </p>
      </div>

      {state.orders.length === 0 ? (
        <div className="rounded-2xl glass-panel p-8 text-center shadow-xl ring-1 ring-white/10">
          <p className="text-slate-400">No orders yet.</p>
          <Link
            to="/products"
            className="mt-3 inline-block rounded-xl bg-gradient-to-r from-orange-500 to-orange-400 px-4 py-2.5 text-sm font-bold text-black hover:from-orange-400 hover:to-orange-300 shadow-[0_0_15px_rgba(249,115,22,0.3)]"
          >
            Browse products
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {state.orders.map((order) => (
            <motion.div
              key={order._id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl glass-panel p-5 shadow-xl ring-1 ring-white/10"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-sm font-semibold text-orange-500">
                    Order #{order._id.slice(-8).toUpperCase()}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {new Date(order.createdAt || '').toLocaleDateString()} ·{' '}
                    {formatOrderPaymentMethodLabel(order.paymentMethod)}
                  </p>
                  <span
                    className={`mt-2 inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                      order.orderStatus === 'delivered'
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : order.orderStatus === 'cancelled'
                        ? 'bg-red-500/20 text-red-400'
                        : 'bg-amber-500/20 text-amber-400'
                    }`}
                  >
                    {order.orderStatus || 'pending'}
                  </span>
                </div>
                <p className="text-lg font-bold text-white">
                  ₹{Number(order.totalPrice || 0).toLocaleString()}
                </p>
              </div>

              <div className="mt-4 space-y-2 border-t border-white/10 pt-4">
                {(order.orderItems || []).map((item, idx) => (
                  <div
                    key={item.productId?._id || item.productId || idx}
                    className="flex items-center gap-3"
                  >
                    <img
                      src={item.image || PRODUCT_PLACEHOLDER}
                      alt={item.name || 'Product'}
                      className="h-14 w-14 rounded-xl bg-slate-700 object-contain"
                      onError={(e) => {
                        e.target.src = PRODUCT_PLACEHOLDER;
                        e.target.onerror = null;
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="truncate text-sm font-medium text-white">
                        {item.name || 'Product'}
                      </p>
                      <p className="text-xs text-slate-400">
                        ₹{Number(item.price || 0).toLocaleString()} × {item.quantity || 1}
                      </p>
                    </div>
                    <p className="text-sm font-semibold text-orange-500">
                      ₹{Number((item.price || 0) * (item.quantity || 1)).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  to={`/order/${order._id}`}
                  className="rounded-xl border border-slate-600 glass-panel px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
                >
                  View details
                </Link>
                {order.orderStatus === 'delivered' && (
                  <button
                    onClick={async () => {
                      const reason =
                        window.prompt('Return reason?', 'Damaged / wrong item') || '';
                      if (!reason.trim()) return;
                      try {
                        await api.post(`/orders/${order._id}/return`, { reason });
                        toast.success('Return request submitted');
                        fetchOrders();
                      } catch (err) {
                        toast.error(err.response?.data?.message || 'Failed');
                      }
                    }}
                    className="rounded-xl border border-slate-600 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-700"
                  >
                    Request return
                  </button>
                )}
                {['pending', 'processing'].includes((order.orderStatus || '').toLowerCase()) && (
                  <button
                    onClick={() => setCancelConfirm(order._id)}
                    className="rounded-xl border border-red-500/50 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-400 hover:bg-red-500/20"
                  >
                    Cancel Order
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {cancelConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-2xl glass-panel p-6 shadow-2xl ring-1 ring-slate-700"
          >
            <h3 className="text-lg font-bold text-white">Cancel order?</h3>
            <p className="mt-2 text-sm text-slate-400">
              This action cannot be undone. Are you sure?
            </p>
            <div className="mt-4 flex gap-3">
              <button
                onClick={() => setCancelConfirm(null)}
                className="rounded-xl border border-slate-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
              >
                No, keep order
              </button>
              <button
                onClick={() => handleCancel(cancelConfirm)}
                className="rounded-xl bg-red-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-600"
              >
                Yes, cancel
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}

export default History;
