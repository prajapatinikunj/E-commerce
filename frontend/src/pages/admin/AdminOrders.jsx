import { useEffect, useState } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { isOrderPaid, formatOrderPaymentMethodLabel } from '../../utils/orderPayment';
import { GlassCard, GlassTable, GlassTh, GlassTd, GlassTr, GlassSelect } from '../../components/GlassUI';

const statusOptions = [
  { value: 'pending', label: 'Pending' },
  { value: 'unshipped', label: 'Unshipped' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

const normalizeStatusLabel = (s) => {
  const v = (s || '').toString().toLowerCase();
  if (v === 'processing') return 'Unshipped';
  return v ? v.charAt(0).toUpperCase() + v.slice(1) : '-';
};

function AdminOrders() {
  const [state, setState] = useState({ loading: true, orders: [] });
  const [savingId, setSavingId] = useState(null);

  useEffect(() => {
    let isMounted = true;
    let timer;
    const load = async (silent = false) => {
      if (!silent) setState((s) => ({ ...s, loading: true }));
      try {
        const { data } = await api.get('/admin/orders');
        if (!isMounted) return;
        setState({ loading: false, orders: data?.data || [] });
      } catch {
        if (!isMounted) return;
        setState({ loading: false, orders: [] });
      }
    };
    (async () => {
      try {
        await load(false);
      } catch {
        if (!isMounted) return;
        setState({ loading: false, orders: [] });
      }
    })();
    timer = window.setInterval(() => {
      load(true).catch(() => {});
    }, 10_000);
    return () => {
      isMounted = false;
      if (timer) window.clearInterval(timer);
    };
  }, []);

  if (state.loading) {
    return <div className="h-40 animate-pulse rounded-2xl bg-white/[0.02] border border-white/[0.05]" />;
  }

  return (
    <GlassCard className="p-6">
      <h1 className="mb-6 text-2xl font-black text-white tracking-tight">Marketplace Orders</h1>
      
      <GlassTable>
        <thead>
          <tr>
            <GlassTh>Order ID</GlassTh>
            <GlassTh>User</GlassTh>
            <GlassTh>Products</GlassTh>
            <GlassTh>Total</GlassTh>
            <GlassTh>Payment</GlassTh>
            <GlassTh>Fulfillment</GlassTh>
          </tr>
        </thead>
        <tbody>
          {state.orders.map((o) => (
            <GlassTr key={o._id}>
              <GlassTd>
                <span className="font-mono text-sm font-semibold tracking-wider text-white">
                  #{o._id?.slice(-6)?.toUpperCase() || '-'}
                </span>
              </GlassTd>
              <GlassTd>
                <div className="text-slate-300 font-semibold">{o.userId?.name || '-'}</div>
                <div className="mt-1 text-[11px] text-slate-400">
                  {o.userId?.email || '—'}
                  {o.userId?._id ? ` · ${o.userId._id.slice(-6).toUpperCase()}` : ''}
                </div>
              </GlassTd>
              <GlassTd>
                <div className="flex max-w-[360px] flex-wrap gap-2 text-[11px] text-slate-300">
                  {(o.orderItems || []).slice(0, 3).map((it, idx) => (
                    <div
                      key={`${it.productId?._id || it.productId?.toString?.() || it.name || 'item'}-${idx}`}
                      className="rounded-lg bg-black/20 backdrop-blur-md px-2.5 py-1.5 border border-white/[0.05]"
                    >
                      <span className="font-bold text-white">{it.name || 'Product'}</span>
                      <span className="text-slate-400"> · x{it.quantity || 1}</span>
                    </div>
                  ))}
                  {(o.orderItems || []).length > 3 && (
                    <div className="rounded-lg bg-black/20 backdrop-blur-md px-2.5 py-1.5 text-slate-400 border border-white/[0.05]">
                      +{(o.orderItems || []).length - 3} more
                    </div>
                  )}
                </div>
              </GlassTd>
              <GlassTd>
                <span className="font-bold text-orange-400 text-sm tracking-tight">
                  ₹{Number(o.totalPrice || 0).toLocaleString()}
                </span>
              </GlassTd>
              <GlassTd>
                <div className="flex flex-col gap-1">
                  <span
                    className={`inline-flex w-fit rounded-full px-2 py-0.5 text-[11px] font-bold border shadow-inner ${
                      isOrderPaid(o) ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20' : 'bg-amber-500/15 text-amber-300 border-amber-500/20'
                    }`}
                  >
                    {isOrderPaid(o) ? 'Paid' : 'Pending'}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">{formatOrderPaymentMethodLabel(o.paymentMethod)}</span>
                </div>
              </GlassTd>
              <GlassTd>
                <div className="flex items-center gap-3">
                  <GlassSelect
                    value={o.orderStatus === 'processing' ? 'unshipped' : o.orderStatus}
                    disabled={savingId === o._id}
                    onChange={async (e) => {
                      const nextStatus = e.target.value;
                      const prev = o.orderStatus;
                      setState((s) => ({
                        ...s,
                        orders: s.orders.map((x) =>
                          x._id === o._id
                            ? { ...x, orderStatus: nextStatus === 'unshipped' ? 'processing' : nextStatus }
                            : x
                        ),
                      }));
                      setSavingId(o._id);
                      try {
                        await api.put(`/admin/orders/${o._id}/status`, { orderStatus: nextStatus });
                        toast.success('Order status updated');
                      } catch (err) {
                        setState((s) => ({
                          ...s,
                          orders: s.orders.map((x) =>
                            x._id === o._id ? { ...x, orderStatus: prev } : x
                          ),
                        }));
                        toast.error(err.response?.data?.message || 'Failed to update status');
                      } finally {
                        setSavingId(null);
                      }
                    }}
                  >
                    {statusOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </GlassSelect>
                  <span className="hidden text-xs font-semibold text-slate-400 sm:inline w-20">
                    {normalizeStatusLabel(o.orderStatus)}
                  </span>
                </div>
              </GlassTd>
            </GlassTr>
          ))}
        </tbody>
      </GlassTable>
      
      {state.orders.length === 0 && (
        <div className="py-12 border border-dashed border-white/[0.06] bg-white/[0.02] rounded-xl flex items-center justify-center mt-6">
          <p className="text-sm font-semibold text-slate-400">No orders yet.</p>
        </div>
      )}
    </GlassCard>
  );
}

export default AdminOrders;
