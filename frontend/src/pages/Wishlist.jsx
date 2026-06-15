import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { loadWishlist } from '../redux/slices/wishlistSlice';
import ProductCard from '../components/ProductCard';

function Wishlist() {
  const dispatch = useDispatch();
  const { products, productIds, loading } = useSelector((s) => s.wishlist || {});

  useEffect(() => {
    dispatch(loadWishlist());
  }, [dispatch]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-slate-900">Your Wishlist</h1>
        <div className="text-sm text-slate-600">{products?.length || 0} items</div>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-72 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : products?.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p._id} product={p} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
          <p className="text-sm text-slate-600">Your wishlist is empty.</p>
          <p className="mt-1 text-xs text-slate-500">Add items from the product listings.</p>
        </div>
      )}
    </div>
  );
}

export default Wishlist;

