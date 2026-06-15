import { useEffect, useState } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { isOrderPaid, formatOrderPaymentMethodLabel } from '../../utils/orderPayment';
import { GlassCard, GlassTable, GlassTh, GlassTd, GlassTr, GlassSelect, GlassButton } from '../../components/GlassUI';

function SellerOrders() {
  const [state, setState] = useState({ loading: true, orders: [] });
  const [filter, setFilter] = useState('all');

  const load = async () => {
    const { data } = await api.get('/seller/orders');
    setState({ loading: false, orders: data.data || [] });
  };

  useEffect(() => {
    load().catch(() => setState({ loading: false, orders: [] }));
  }, []);

  const updateStatus = async (id, orderStatus) => {
    try {
      await api.put(`/seller/orders/${id}/status`, { orderStatus });
      toast.success('Order updated');
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update');
    }
  };

  const fulfillmentClass = (status) => {
    const s = (status || '').toLowerCase();
    if (s === 'delivered') return 'bg-emerald-500/20 text-emerald-300';
    if (s === 'cancelled') return 'bg-red-500/20 text-red-300';
    if (s === 'shipped') return 'bg-sky-500/20 text-sky-300';
    return 'bg-slate-600/40 text-slate-300';
  };

  if (state.loading) {
    return <div className="h-40 animate-pulse rounded-2xl bg-white/[0.02] border border-white/[0.05]" />;
  }

  const visible = state.orders.filter((o) => {
    if (filter === 'all') return true;
    if (filter === 'pending') return o.orderStatus === 'pending';
    if (filter === 'unshipped') return ['pending', 'processing'].includes(o.orderStatus);
    if (filter === 'shipped') return o.orderStatus === 'shipped';
    if (filter === 'delivered') return o.orderStatus === 'delivered';
    if (filter === 'cancelled') return o.orderStatus === 'cancelled';
    return true;
  });

  const filterBtn = (active) =>
    `rounded-xl px-4 py-2 text-sm font-semibold transition-all duration-300 ${
      active 
        ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-black shadow-[0_0_15px_rgba(249,115,22,0.3)] border border-orange-400/50' 
        : 'border border-white/[0.1] bg-white/[0.02] text-white hover:bg-white/[0.08] hover:border-white/[0.2] backdrop-blur-md'
    }`;

  return (
    <div className="space-y-4">
      <GlassCard className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <h1 className="text-2xl font-black text-white tracking-tight">Seller Orders</h1>
          <div className="flex flex-wrap gap-2">
            {[
              ['all', 'All'],
              ['pending', 'Pending'],
              ['unshipped', 'Unshipped'],
              ['shipped', 'Shipped'],
              ['delivered', 'Delivered'],
              ['cancelled', 'Cancelled'],
            ].map(([key, label]) => (
              <button key={key} type="button" onClick={() => setFilter(key)} className={filterBtn(filter === key)}>
                {label}
              </button>
            ))}
          </div>
        </div>

        <GlassTable>
          <thead>
            <tr>
              <GlassTh>Order</GlassTh>
              <GlassTh>Customer</GlassTh>
              <GlassTh>Products</GlassTh>
              <GlassTh>Method</GlassTh>
              <GlassTh>Payment</GlassTh>
              <GlassTh>Fulfillment</GlassTh>
              <GlassTh>Action</GlassTh>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 ? (
              <tr>
                <GlassTd colSpan={7}>
                  <div className="text-center text-slate-400 py-8 text-sm font-semibold">No orders match the current filter.</div>
                </GlassTd>
              </tr>
            ) : (
              visible.map((o) => (
                <GlassTr key={o._id}>
                  <GlassTd>
                    <span className="font-mono text-sm font-semibold tracking-wider text-white">
                      #{o._id.slice(-6).toUpperCase()}
                    </span>
                  </GlassTd>
                  <GlassTd>
                    <span className="text-slate-300 font-semibold">{o.userId?.name || '–'}</span>
                  </GlassTd>
                  <GlassTd>
                    <div className="max-w-[200px] text-xs text-slate-400 truncate">
                      {(o.orderItems || []).map((i) => i.name).join(', ') || '–'}
                    </div>
                  </GlassTd>
                  <GlassTd>
                    <span className="font-semibold text-slate-300">{formatOrderPaymentMethodLabel(o.paymentMethod)}</span>
                  </GlassTd>
                  <GlassTd>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold border shadow-inner ${
                        isOrderPaid(o) ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20' : 'bg-amber-500/15 text-amber-300 border-amber-500/20'
                      }`}
                    >
                      {isOrderPaid(o) ? 'Paid' : 'Pending'}
                    </span>
                  </GlassTd>
                  <GlassTd>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold capitalize border shadow-inner border-white/[0.04] ${fulfillmentClass(o.orderStatus)}`}
                    >
                      {o.orderStatus || '–'}
                    </span>
                  </GlassTd>
                  <GlassTd>
                    <div className="flex flex-wrap items-center gap-2">
                      <GlassSelect
                        value={o.orderStatus}
                        onChange={(e) => updateStatus(o._id, e.target.value)}
                        className="py-1.5 min-w-[120px]"
                      >
                        <option value="pending">Pending</option>
                        <option value="processing">Processing</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </GlassSelect>
                      {['shipped', 'processing'].includes(o.orderStatus) && (
                        <GlassButton
                          variant="solid"
                          className="py-1.5 px-3 whitespace-nowrap text-xs"
                          onClick={() => updateStatus(o._id, 'delivered')}
                        >
                          Mark delivered
                        </GlassButton>
                      )}
                    </div>
                  </GlassTd>
                </GlassTr>
              ))
            )}
          </tbody>
        </GlassTable>
      </GlassCard>
    </div>
  );
}

export default SellerOrders;
