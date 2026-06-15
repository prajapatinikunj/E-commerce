import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { fetchCart, updateCartItem, removeFromCart } from '../redux/slices/cartSlice';
import { PRODUCT_PLACEHOLDER } from '../constants/images';

function Cart() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { cart } = useSelector((state) => state.cart);
  const cartCount = useSelector((s) => s.cart?.cart?.items?.reduce((acc, item) => acc + (item.quantity || 1), 0) || 0);

  useEffect(() => {
    dispatch(fetchCart());
  }, [dispatch]);

  const handleQtyChange = (itemId, quantity) => {
    if (quantity < 1) return;
    dispatch(updateCartItem({ itemId, quantity }));
  };

  const handleRemove = (itemId) => {
    dispatch(removeFromCart(itemId));
  };

  const items = cart?.items || [];
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
      <div className="space-y-4">
        <h1 className="text-xl font-semibold text-white">Shopping Cart</h1>

        {!items.length ? (
          <div className="rounded-2xl glass-panel p-6 text-sm text-slate-300 shadow-lg ring-1 ring-slate-700/60">
            Your cart is empty.
          </div>
        ) : (
          <div className="rounded-2xl glass-panel p-4 shadow-lg ring-1 ring-slate-700/60 space-y-4">
            {items.map((item) => (
              <div
                key={item._id}
                className="flex items-center gap-4 rounded-xl bg-slate-900/50 backdrop-blur-md p-3"
              >
                <img
                  src={item.image || PRODUCT_PLACEHOLDER}
                  alt={item.name}
                  className="h-20 w-20 rounded-xl object-contain"
                  loading="lazy"
                  onError={(e) => {
                    e.target.src = PRODUCT_PLACEHOLDER;
                    e.target.onerror = null;
                  }}
                />
                <div className="flex-1">
                  <p className="line-clamp-2 text-sm font-semibold text-slate-50">
                    {item.name}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-orange-500">
                    ₹{item.price.toLocaleString()}
                  </p>
                  <div className="mt-3 flex items-center gap-4">
                    <div className="inline-flex items-center gap-2 rounded-full border border-yellow-400 px-3 py-1">
                      <button
                        type="button"
                        className="text-xs font-bold text-yellow-400 disabled:opacity-40"
                        disabled={item.quantity <= 1}
                        onClick={() => handleQtyChange(item._id, item.quantity - 1)}
                      >
                        −
                      </button>
                      <span className="w-6 text-center text-sm font-semibold text-white">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        className="text-xs font-bold text-yellow-400"
                        onClick={() => handleQtyChange(item._id, item.quantity + 1)}
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemove(item._id)}
                      className="text-xs font-semibold text-rose-400 hover:text-rose-300"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <aside className="h-fit rounded-2xl glass-panel p-5 shadow-lg ring-1 ring-slate-700/60">
        <div className="flex items-center justify-between text-sm text-slate-200">
          <span className="font-medium">Subtotal ({cartCount} items)</span>
          <span className="text-lg font-bold text-orange-500">
            ₹{subtotal.toLocaleString()}
          </span>
        </div>
        <button
          type="button"
          onClick={() => navigate('/checkout')}
          disabled={!items.length}
          className="mt-4 w-full rounded-xl bg-gradient-to-r from-orange-500 to-orange-400 px-4 py-2.5 text-sm font-bold text-black shadow-lg shadow-[#ff8c00]/20 hover:from-orange-400 hover:to-orange-300 shadow-[0_0_15px_rgba(249,115,22,0.3)] disabled:opacity-50"
        >
          Proceed to checkout
        </button>
      </aside>
    </div>
  );
}

export default Cart;

