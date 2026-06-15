import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../services/api';
import { addToCart } from '../redux/slices/cartSlice';
import toast from 'react-hot-toast';
import { PRODUCT_PLACEHOLDER } from '../constants/images';

function ProductDetail() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { accessToken, user } = useSelector((s) => s.auth || {});
  const [state, setState] = useState({ loading: true, product: null, reviews: [] });

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const [{ data: prodRes }, { data: revRes }] = await Promise.all([
          api.get(`/products/${id}`),
          api.get(`/reviews/product/${id}`),
        ]);
        if (!isMounted) return;
        setState({
          loading: false,
          product: prodRes.data,
          reviews: revRes.data,
        });
      } catch {
        if (!isMounted) return;
        setState({ loading: false, product: null, reviews: [] });
      }
    })();
    return () => {
      isMounted = false;
    };
  }, [id]);

  const handleAddToCart = async () => {
    if (!accessToken || !user) {
      toast.error('Please login to add items to your cart');
      navigate('/login', { replace: true });
      return;
    }
    try {
      await dispatch(addToCart({ productId: id, quantity: 1 })).unwrap();
      toast.success('Added to cart');
    } catch (err) {
      toast.error(err || 'Failed to add to cart');
    }
  };

  if (state.loading) {
    return <div className="h-64 animate-pulse rounded-xl bg-slate-800/50 backdrop-blur-md" />;
  }

  if (!state.product) {
    return (
      <p className="rounded-xl glass-panel p-4 text-sm text-slate-400">Product not found.</p>
    );
  }

  const p = state.product;
  const price = p.discountPrice || p.price;
  const original = p.discountPrice ? p.price : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="grid gap-6 md:grid-cols-[2fr,1fr]"
    >
      <div className="rounded-2xl glass-panel p-4 shadow-xl ring-1 ring-white/10">
        <div className="flex flex-col gap-4 md:flex-row">
          <div className="flex flex-1 items-center justify-center rounded-xl bg-slate-900/50 backdrop-blur-md p-4">
            <img
              src={p.images?.[0]?.url || PRODUCT_PLACEHOLDER}
              alt={p.title}
              className="max-h-80 max-w-full object-contain"
              loading="lazy"
              onError={(e) => {
                e.target.src = PRODUCT_PLACEHOLDER;
                e.target.onerror = null;
              }}
            />
          </div>
          <div className="flex-1 space-y-2">
            <h1 className="text-lg font-semibold text-white">{p.title}</h1>
            <p className="text-xs text-slate-400">
              Brand: <span className="font-medium text-slate-300">{p.brand || 'N/A'}</span>
            </p>
            <p className="text-xs text-slate-400">
              Category: <span className="font-medium text-slate-300">{p.category}</span>
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-orange-500">₹{price.toLocaleString()}</span>
              {original && (
                <span className="text-xs text-slate-500 line-through">
                  ₹{original.toLocaleString()}
                </span>
              )}
            </div>
            <p className="mt-2 text-sm text-slate-400">{p.description}</p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-2xl glass-panel p-4 shadow-xl ring-1 ring-white/10">
          <div className="mb-2 text-sm text-slate-300">
            <span className="font-semibold">In stock:</span> {p.stock}
          </div>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleAddToCart}
            className="mb-2 flex w-full items-center justify-center rounded-xl bg-gradient-to-r from-orange-500 to-orange-400 px-4 py-2.5 text-sm font-bold text-black shadow-lg shadow-[#ff8c00]/20 hover:from-orange-400 hover:to-orange-300 shadow-[0_0_15px_rgba(249,115,22,0.3)]"
          >
            Add to cart
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="flex w-full items-center justify-center rounded-xl border-2 border-[#ff8c00] px-4 py-2.5 text-sm font-semibold text-orange-500 hover:bg-gradient-to-r from-orange-500 to-orange-400/10"
          >
            Add to wishlist
          </motion.button>
        </div>

        <div className="rounded-2xl glass-panel p-4 shadow-xl ring-1 ring-white/10">
          <h2 className="mb-2 text-sm font-semibold text-white">Customer reviews</h2>
          {state.reviews.length === 0 && (
            <p className="text-xs text-slate-500">No reviews yet.</p>
          )}
          <ul className="space-y-3">
            {state.reviews.map((r) => (
              <li
                key={r._id}
                className="border-b border-white/10 pb-2 text-xs last:border-none"
              >
                <p className="font-semibold text-slate-200">
                  {r.userId?.name || 'Anonymous'}{' '}
                  <span className="ml-1 text-[10px] text-orange-500">
                    {'★'.repeat(Math.round(r.rating))}
                  </span>
                </p>
                {r.comment && <p className="text-slate-400">{r.comment}</p>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </motion.div>
  );
}

export default ProductDetail;
