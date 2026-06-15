import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { FiFolderPlus, FiEdit2, FiTrash2, FiImage, FiFolder, FiGrid } from 'react-icons/fi';

/* ── Animation Variants ── */
const tableVariants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.05 } } };
const rowVariants = { hidden: { opacity: 0, x: -10 }, visible: { opacity: 1, x: 0 } };

function AdminCategories() {
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState('');
  const [image, setImage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const load = async () => {
    const { data } = await api.get('/admin/categories');
    setCategories(data?.data || []);
    setLoading(false);
  };

  useEffect(() => {
    load().catch(() => {
      setLoading(false);
      setCategories([]);
    });
  }, []);

  const add = async () => {
    if (!name.trim()) { toast.error('Category Name is required'); return; }
    try {
      setIsSubmitting(true);
      await api.post('/admin/categories', { name: name.trim(), image: image.trim() });
      toast.success('New Category Created');
      setName('');
      setImage('');
      await load();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to add category'); }
    finally { setIsSubmitting(false); }
  };

  const edit = async (c) => {
    const nextName = window.prompt('Rename category:', c.name);
    if (nextName == null) return;
    const v = nextName.trim();
    if (!v) { toast.error('Name cannot be empty'); return; }
    const nextImage = window.prompt('Update category image URL:', c.image || '');
    try {
      await api.put(`/admin/categories/${c._id}`, { name: v, image: (nextImage ?? '').trim() });
      toast.success('Category properties updated');
      await load();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to update category'); }
  };

  const remove = async (c) => {
    if (!window.confirm(`Permanently delete the "${c.name}" category?`)) return;
    try {
      await api.delete(`/admin/categories/${c._id}`);
      toast.success('Category entirely removed');
      await load();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to delete category'); }
  };

  if (loading) {
    return (
      <div className="space-y-4 p-2">
        <div className="h-40 animate-pulse rounded-3xl bg-white/[0.02]" />
        <div className="h-96 animate-pulse rounded-3xl bg-white/[0.02]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* ── Add Category Widget ── */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl border border-white/[0.05] bg-[#0E1424]/60 backdrop-blur-2xl p-6 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 blur-[80px] rounded-full pointer-events-none" />
        
        <div className="relative z-10 flex items-center gap-3 mb-5">
          <div className="h-10 w-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
             <FiFolderPlus className="text-xl" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight">Category Constructor</h2>
            <p className="text-xs text-slate-400">Initialize new top-level collections for sellers to map to.</p>
          </div>
        </div>

        <div className="relative z-10 grid gap-4 md:grid-cols-12 items-end">
           <div className="space-y-1.5 md:col-span-5">
             <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Category Name</label>
             <div className="relative group">
                <FiFolder className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-amber-400 transition-colors" />
                <input
                  value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Smart Electronics" disabled={isSubmitting}
                  className="w-full rounded-xl border border-white/[0.06] bg-[#0B0F19] py-2.5 pl-9 pr-4 text-sm text-white placeholder-slate-600 outline-none transition-all focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/30 disabled:opacity-50"
                />
             </div>
           </div>

           <div className="space-y-1.5 md:col-span-4">
             <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Header Image URL (Optional)</label>
             <div className="relative group">
                <FiImage className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-amber-400 transition-colors" />
                <input
                  value={image} onChange={(e) => setImage(e.target.value)} placeholder="https://..." disabled={isSubmitting}
                  className="w-full rounded-xl border border-white/[0.06] bg-[#0B0F19] py-2.5 pl-9 pr-4 text-sm text-white placeholder-slate-600 outline-none transition-all focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/30 disabled:opacity-50"
                />
             </div>
           </div>

           <div className="md:col-span-3">
             <motion.button
                whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={add} disabled={isSubmitting}
                className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-400 py-3 text-xs font-bold text-black shadow-lg shadow-amber-500/20 hover:shadow-[0_0_20px_rgba(245,158,11,0.4)] transition-all disabled:opacity-50"
             >
                {isSubmitting ? 'Provisioning...' : 'Build Category'}
             </motion.button>
           </div>
        </div>
      </motion.div>

      {/* ── Category Glass Table ── */}
      <div className="rounded-3xl border border-white/[0.05] bg-[#0E1424]/40 backdrop-blur-xl overflow-hidden shadow-2xl">
         <div className="p-6 flex items-center justify-between border-b border-white/[0.05]">
          <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
            <FiGrid className="text-amber-400" /> Active Categories
          </h1>
          <div className="text-xs font-medium text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-full">{categories.length} Total</div>
        </div>

        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-left text-sm text-white min-w-[700px]">
             <thead className="bg-[#0b0f19] text-slate-400 text-[10px] font-bold uppercase tracking-widest">
              <tr>
                <th className="px-6 py-4 rounded-tl-xl w-1/4">Identifier</th>
                <th className="px-6 py-4 w-1/2">URL Slug</th>
                <th className="px-6 py-4 rounded-tr-xl text-right">Actions</th>
              </tr>
            </thead>
            <motion.tbody variants={tableVariants} initial="hidden" animate="visible" className="divide-y divide-white/[0.03]">
              <AnimatePresence>
                {categories.length === 0 && (
                  <motion.tr initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                     <td colSpan="3" className="px-6 py-10 text-center text-slate-500 text-sm font-semibold">
                       The taxonomy matrix is completely empty. Start adding above.
                     </td>
                  </motion.tr>
                )}
                {categories.map((c) => (
                  <motion.tr variants={rowVariants} key={c._id} exit={{ opacity: 0, x: -20, transition:{duration:0.2} }} className="group hover:bg-white/[0.02] transition-colors">
                    <td className="px-6 py-4">
                       <div className="font-bold text-slate-200 text-base">{c.name}</div>
                    </td>
                    <td className="px-6 py-4">
                       <span className="font-mono text-[11px] text-slate-500 bg-[#0B0F19] px-2 py-1 rounded border border-white/[0.05]">
                         /{c.slug}
                       </span>
                    </td>
                    <td className="px-6 py-4">
                       <div className="flex items-center justify-end gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                         <button onClick={() => edit(c)} className="rounded-lg bg-white/[0.05] text-slate-400 hover:bg-amber-500/20 hover:text-amber-400 p-2.5 transition-all" title="Modify Category">
                           <FiEdit2 />
                         </button>
                         <button onClick={() => remove(c)} className="rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white p-2.5 transition-all" title="Wipe Category">
                           <FiTrash2 />
                         </button>
                       </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </motion.tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default AdminCategories;
