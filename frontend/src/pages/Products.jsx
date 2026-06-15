import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, useParams } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { setSearchQuery, setFilters } from '../redux/slices/productSlice';
import api from '../services/api';
import ProductCard from '../components/ProductCard';

function Products() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { category } = useParams();
  const { searchQuery, filters } = useSelector((state) => state.product);
  const [searchParams, setSearchParams] = useSearchParams();
  const [state, setState] = useState({ loading: true, products: [], pagination: null });
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [promotedAds, setPromotedAds] = useState([]);

  const page = Number(searchParams.get('page') || 1);
  const urlQuery = (searchParams.get('q') || '').trim();
  const effectiveQuery = urlQuery || searchQuery;

  const fetchProducts = async (silent = false) => {
    if (!silent) setState((s) => ({ ...s, loading: true }));
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', '12');
    if (effectiveQuery) params.set('q', effectiveQuery);
    if (filters.sort) params.set('sort', filters.sort);
    if (filters.minPrice) params.set('minPrice', filters.minPrice);
    if (filters.maxPrice) params.set('maxPrice', filters.maxPrice);
    if (filters.rating) params.set('rating', filters.rating);
    // When searching inside a category route, pass category as a query filter too.
    if (effectiveQuery && category) params.set('category', category);
    const base = category ? `/products/category/${encodeURIComponent(category)}` : '/products';
    const { data } = effectiveQuery
      ? await api.get(`/products/search?${params.toString()}`)
      : await api.get(`${base}?${params.toString()}`);
    setState({ loading: false, products: data.data, pagination: data.pagination });
  };

  useEffect(() => {
    api
      .get('/categories')
      .then(({ data }) => {
        setCategories(data?.categories || data?.data || []);
        setCategoriesLoading(false);
      })
      .catch(() => {
        setCategories([]);
        setCategoriesLoading(false);
      });

    api
      .get('/promotions/active?limit=10')
      .then(({ data }) => setPromotedAds(data?.data || []))
      .catch(() => setPromotedAds([]));

    let timer;
    const onFocus = () => fetchProducts(true).catch(() => { });

    if (urlQuery && urlQuery !== searchQuery) {
      dispatch(setSearchQuery(urlQuery));
    }
    fetchProducts(false).catch(() => setState((s) => ({ ...s, loading: false })));

    timer = window.setInterval(() => {
      fetchProducts(true).catch(() => { });
    }, 15_000);

    window.addEventListener('focus', onFocus);
    return () => {
      if (timer) window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, page, effectiveQuery, JSON.stringify(filters)]);

  const onFilterChange = (next) => {
    dispatch(setFilters({ ...filters, ...next }));
    setSearchParams({ page: '1' });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl glass-panel p-4 shadow-lg ring-1 ring-white/10 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex-1">
          <label className="mb-1 block text-xs font-semibold text-slate-300">Search</label>
          <input
            className="w-full rounded-xl border border-slate-600 bg-slate-900/50 backdrop-blur-md px-3 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-[#ff8c00] focus:ring-1 focus:ring-[#ff8c00]"
            placeholder="Search for products"
            value={effectiveQuery}
            onChange={(e) => {
              const next = e.target.value;
              dispatch(setSearchQuery(next));
              const params = new URLSearchParams(searchParams);
              if (next.trim()) params.set('q', next.trim());
              else params.delete('q');
              params.set('page', '1');
              setSearchParams(params);
            }}
          />
        </div>
        <div className="flex flex-wrap gap-3 text-xs">
          <div>
            <span className="mb-1 block font-semibold text-slate-300">Category</span>
            <select
              className="rounded-xl border border-slate-600 bg-slate-900/50 backdrop-blur-md px-3 py-1.5 text-xs text-white"
              value={category || ''}
              onChange={(e) => {
                const v = e.target.value;
                if (!v) navigate('/products');
                else navigate(`/products/category/${encodeURIComponent(v)}`);
                setSearchParams({ page: '1' });
              }}
            >
              {categoriesLoading && <option value="">Loading categories...</option>}
              <option value="">All</option>
              {categories.map((c) => (
                <option key={c._id || c.slug || c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <span className="mb-1 block font-semibold text-slate-300">Sort</span>
            <select
              className="rounded-xl border border-slate-600 bg-slate-900/50 backdrop-blur-md px-2 py-1.5 text-xs text-white"
              value={filters.sort || '-createdAt'}
              onChange={(e) => onFilterChange({ sort: e.target.value })}
            >
              <option value="-createdAt">Newest</option>
              <option value="-ratingsAverage">Top rated</option>
              <option value="price">Price: Low to High</option>
              <option value="-price">Price: High to Low</option>
            </select>
          </div>
          <div>
            <span className="mb-1 block font-semibold text-slate-300">Price</span>
            <div className="flex items-center gap-1">
              <input
                type="number"
                min="0"
                className="w-20 rounded-xl border border-slate-600 bg-slate-900/50 backdrop-blur-md px-2 py-1.5 text-xs text-white"
                placeholder="Min"
                value={filters.minPrice || ''}
                onChange={(e) => onFilterChange({ minPrice: e.target.value || undefined })}
              />
              <span>-</span>
              <input
                type="number"
                min="0"
                className="w-20 rounded-xl border border-slate-600 bg-slate-900/50 backdrop-blur-md px-2 py-1.5 text-xs text-white"
                placeholder="Max"
                value={filters.maxPrice || ''}
                onChange={(e) => onFilterChange({ maxPrice: e.target.value || undefined })}
              />
            </div>
          </div>
          <div>
            <span className="mb-1 block font-semibold text-slate-300">Rating</span>
            <select
              className="rounded-xl border border-slate-600 bg-slate-900/50 backdrop-blur-md px-2 py-1.5 text-xs text-white"
              value={filters.rating || ''}
              onChange={(e) => onFilterChange({ rating: e.target.value || undefined })}
            >
              <option value="">All</option>
              <option value="4">4★ &amp; up</option>
              <option value="3">3★ &amp; up</option>
              <option value="2">2★ &amp; up</option>
            </select>
          </div>
        </div>
      </div>

      {promotedAds.length > 0 && (
        <section className="mb-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Promoted</h2>
          </div>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {promotedAds.map((p) => (
              <div key={p._id} className="min-w-[240px]">
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {state.loading &&
          Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-72 animate-pulse rounded-xl bg-slate-800/50 backdrop-blur-md" />
          ))}
        {!state.loading &&
          state.products.map((p) => (
            <ProductCard key={p._id} product={p} />
          ))}
        {!state.loading && !state.products.length && (
          <p className="col-span-full text-center text-sm text-slate-400">No products found.</p>
        )}
      </div>

      {state.pagination && state.pagination.pages > 1 && (
        <div className="mt-4 flex justify-center gap-2">
          <button
            disabled={page <= 1}
            onClick={() => setSearchParams({ page: String(page - 1) })}
            className="rounded-xl border border-slate-600 glass-panel px-3 py-1.5 text-xs text-white disabled:opacity-50 hover:bg-slate-700"
          >
            Prev
          </button>
          <span className="px-2 text-xs text-slate-400">
            Page {state.pagination.page} of {state.pagination.pages}
          </span>
          <button
            disabled={page >= state.pagination.pages}
            onClick={() => setSearchParams({ page: String(page + 1) })}
            className="rounded-xl border border-slate-600 glass-panel px-3 py-1.5 text-xs text-white disabled:opacity-50 hover:bg-slate-700"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

export default Products;

