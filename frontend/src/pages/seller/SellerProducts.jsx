import { useEffect, useMemo, useState } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { restrictPositiveInt, restrictPrice, LIMITS } from '../../utils/validation';
import { FiChevronDown, FiPlus, FiEdit2, FiTrash2, FiBox } from 'react-icons/fi';
import { GlassCard, GlassTable, GlassTh, GlassTd, GlassTr, GlassButton } from '../../components/GlassUI';

function SellerProducts() {
  const [state, setState] = useState({ loading: true, products: [] });
  const [categories, setCategories] = useState([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [customCategory, setCustomCategory] = useState('');
  const [form, setForm] = useState({
    title: '',
    description: '',
    price: 0,
    discountPrice: 0,
    category: '',
    brand: '',
    stock: 0,
    imageUrl: '',
  });

  const isEdit = !!editId;
  const formTitle = useMemo(() => (isEdit ? 'Edit product' : 'Add a product'), [isEdit]);

  const load = async () => {
    try {
      const { data } = await api.get('/seller/products');
      setState({ loading: false, products: data?.data || [] });
    } catch (err) {
      setState({ loading: false, products: [] });
      toast.error('Failed to load products');
    }
  };

  const loadCategories = async () => {
    try {
      const { data } = await api.get('/categories');
      const cats = data?.categories || data?.data || [];
      setCategories(cats);
    } catch (err) {
      // fallback to empty - seller can use "Other" option
      setCategories([]);
    }
  };

  useEffect(() => {
    load();
    loadCategories();
  }, []);

  const resetForm = () => {
    setForm({
      title: '',
      description: '',
      price: 0,
      discountPrice: 0,
      category: '',
      brand: '',
      stock: 0,
      imageUrl: '',
    });
    setCustomCategory('');
    setFormOpen(false);
    setEditId(null);
  };

  const handleSubmit = async () => {
    if (!form.title?.trim()) {
      toast.error('Product name is required');
      return;
    }
    if (!form.description?.trim()) {
      toast.error('Product description is required');
      return;
    }
    const priceNum = Number(form.price);
    if (isNaN(priceNum) || priceNum <= 0) {
      toast.error('Please enter a valid price (greater than 0)');
      return;
    }
    const chosenCategory = form.category === '__other__' ? customCategory : form.category;
    if (!chosenCategory?.trim()) {
      toast.error(form.category === '__other__' ? 'Enter a custom category' : 'Please select a category');
      return;
    }
    if (form.discountPrice > 0 && form.discountPrice >= form.price) {
      toast.error('Discount price must be less than actual price');
      return;
    }

    const fd = new FormData();
    fd.append('title', form.title.trim());
    fd.append('description', form.description.trim());
    fd.append('price', String(form.price));
    fd.append('discountPrice', form.discountPrice > 0 ? String(form.discountPrice) : '');
    fd.append('category', chosenCategory.trim());
    fd.append('brand', form.brand?.trim() || '');
    fd.append('stock', String(form.stock || 0));
    fd.append('imageUrl', form.imageUrl?.trim() || 'https://dummyimage.com/300x300/cccccc/000000.png?text=Product');

    try {
      if (isEdit) {
        await api.put(`/seller/products/${editId}`, fd);
        toast.success('Product updated successfully');
      } else {
        await api.post('/seller/products', fd);
        toast.success('Product created (pending approval)');
      }
      resetForm();
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save product');
    }
  };

  const inputClass =
    'w-full rounded-xl border border-white/[0.08] bg-black/20 px-4 py-2.5 text-sm text-white placeholder-slate-600 backdrop-blur-md outline-none transition-all focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 focus:bg-black/40';
  const labelClass = 'mb-1.5 block text-[10px] font-bold text-slate-400 uppercase tracking-widest';

  if (state.loading) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-48 skeleton rounded-xl" />
        <div className="h-64 skeleton rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black text-white tracking-tight">Manage Inventory</h1>
        <GlassButton
          variant="solid"
          onClick={() => { resetForm(); setFormOpen(true); }}
          className="gap-1.5"
        >
          <FiPlus /> Add Product
        </GlassButton>
      </div>

      {formOpen && (
        <GlassCard className="p-6">
          <h2 className="mb-6 text-lg font-bold text-white tracking-tight">{formTitle}</h2>
          <div className="grid gap-6 md:grid-cols-2">
            {/* Left column */}
            <div className="space-y-5">
              <div>
                <label className={labelClass}>Product name</label>
                <input type="text" value={form.title} onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))} placeholder="Enter product name" className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Brand name <span className="font-normal text-slate-500">(optional)</span></label>
                <input type="text" value={form.brand} onChange={(e) => setForm((s) => ({ ...s, brand: e.target.value }))} placeholder="Enter brand name" className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Product category</label>
                <div className="relative">
                  <select value={form.category} onChange={(e) => setForm((s) => ({ ...s, category: e.target.value }))} className={`${inputClass} appearance-none pr-10 [&>option]:bg-[#0E1424] [&>option]:text-white`} style={{ backgroundImage: 'none', colorScheme: 'dark' }}>
                    <option value="">Select category</option>
                    {categories.length === 0 && (
                      <option value="" disabled>Loading categories...</option>
                    )}
                    {categories.map((c) => (
                      <option key={c._id || c.name} value={c.name}>{c.name}</option>
                    ))}
                    <option value="__other__">Other</option>
                  </select>
                  <FiChevronDown className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
                </div>
                {form.category === '__other__' && (
                  <input type="text" value={customCategory} onChange={(e) => setCustomCategory(e.target.value)} placeholder="Enter custom category" className={`${inputClass} mt-3`} />
                )}
              </div>
              <div>
                <label className={labelClass}>Product description</label>
                <textarea value={form.description} onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))} placeholder="Enter product description" rows={5} className={`${inputClass} resize-y`} />
              </div>
            </div>

            {/* Right column */}
            <div className="space-y-5">
              <div>
                <label className={labelClass}>Product price</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-400">₹</span>
                  <input type="text" inputMode="decimal" value={form.price === 0 ? '' : form.price} onChange={(e) => { const v = restrictPrice(e.target.value); setForm((s) => ({ ...s, price: v === '' ? 0 : parseFloat(v) || 0 })); }} placeholder="0.00" maxLength={LIMITS.price + 3} className={`${inputClass} pl-8`} />
                </div>
              </div>
              <div>
                <label className={labelClass}>Discount price <span className="font-normal text-slate-500">(optional)</span></label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-400">₹</span>
                  <input type="text" inputMode="decimal" value={form.discountPrice === 0 ? '' : form.discountPrice} onChange={(e) => { const v = restrictPrice(e.target.value); setForm((s) => ({ ...s, discountPrice: v === '' ? 0 : parseFloat(v) || 0 })); }} placeholder="0.00" maxLength={LIMITS.price + 3} className={`${inputClass} pl-8`} />
                </div>
              </div>
              <div>
                <label className={labelClass}>Stock quantity</label>
                <input type="text" inputMode="numeric" value={form.stock === 0 ? '' : form.stock} onChange={(e) => { const v = restrictPositiveInt(e.target.value, 999999); setForm((s) => ({ ...s, stock: v === '' ? 0 : parseInt(v, 10) })); }} placeholder="Enter available stock" className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Image URL</label>
                <input type="url" value={form.imageUrl} onChange={(e) => setForm((s) => ({ ...s, imageUrl: e.target.value }))} placeholder="https://example.com/image.jpg" className={inputClass} />
                <p className="mt-1.5 text-xs text-slate-500">Image URL for product display</p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3 border-t border-white/[0.06] pt-6">
            <GlassButton variant="outline" onClick={resetForm} type="button">Cancel</GlassButton>
            <GlassButton variant="solid" onClick={handleSubmit} type="button">{isEdit ? 'Save product' : 'Create product'}</GlassButton>
          </div>
        </GlassCard>
      )}

      {/* Product list table */}
      <GlassCard className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <FiBox className="text-orange-400" /> Your Products
          </h2>
          <span className="rounded-full bg-white/[0.04] border border-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-slate-400">
            {state.products.length} listed
          </span>
        </div>
        <GlassTable>
          <thead>
            <tr>
              <GlassTh>Title</GlassTh>
              <GlassTh>Price</GlassTh>
              <GlassTh>Stock</GlassTh>
              <GlassTh>Status</GlassTh>
              <GlassTh>Actions</GlassTh>
            </tr>
          </thead>
          <tbody>
            {state.products?.length > 0 ? (
              state.products.map((p) => (
                <GlassTr key={p._id}>
                  <GlassTd><span className="font-semibold text-slate-200">{p.title || '-'}</span></GlassTd>
                  <GlassTd>
                    <span className="font-bold text-orange-400">₹{Number(p.discountPrice || p.price || 0).toLocaleString()}</span>
                    {p.discountPrice > 0 && p.price > p.discountPrice && (
                      <span className="block text-[11px] text-slate-500 line-through">₹{Number(p.price).toLocaleString()}</span>
                    )}
                  </GlassTd>
                  <GlassTd><span className="text-slate-300 font-semibold">{p.stock ?? 0}</span></GlassTd>
                  <GlassTd>
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold border shadow-inner ${
                      p.isApproved ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20' : 'bg-amber-500/15 text-amber-300 border-amber-500/20'
                    }`}>
                      {p.isApproved ? 'Approved' : 'Pending'}
                    </span>
                  </GlassTd>
                  <GlassTd>
                    <div className="flex items-center gap-2">
                      <GlassButton variant="outline" className="py-1 px-2.5 text-xs gap-1" onClick={() => {
                        setForm({ title: p.title || '', description: p.description || '', price: p.price || 0, discountPrice: p.discountPrice || 0, category: (typeof p.category === 'object' ? p.category?.name : p.category) || '', brand: p.brand || '', stock: p.stock ?? 0, imageUrl: p.images?.[0]?.url || '' });
                        setEditId(p._id); setFormOpen(true);
                      }}><FiEdit2 /> Edit</GlassButton>
                      <GlassButton variant="danger" className="py-1 px-2.5 text-xs gap-1" onClick={async () => {
                        if (!window.confirm('Delete this product?')) return;
                        try { await api.delete(`/seller/products/${p._id}`); toast.success('Product deleted'); await load(); }
                        catch (err) { toast.error(err.response?.data?.message || 'Failed to delete'); }
                      }}><FiTrash2 /> Delete</GlassButton>
                    </div>
                  </GlassTd>
                </GlassTr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="px-4 py-16 text-center">
                  <FiBox className="mx-auto mb-3 h-10 w-10 text-slate-600" />
                  <p className="text-sm font-semibold text-slate-400">No products yet.</p>
                  <p className="mt-1 text-xs text-slate-500">Click &ldquo;Add Product&rdquo; to create your first listing.</p>
                </td>
              </tr>
            )}
          </tbody>
        </GlassTable>
      </GlassCard>
    </div>
  );
}

export default SellerProducts;
