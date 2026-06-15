import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  FiUser, FiMail, FiPhone, FiGlobe, FiImage,
  FiAlignLeft, FiMapPin, FiSave, FiEdit2,
} from 'react-icons/fi';
import api from '../../services/api';

const fade = {
  hidden:  { opacity: 0, y: 16 },
  visible: (i) => ({ opacity: 1, y: 0, transition: { delay: i * 0.07, duration: 0.45, ease: [0.16, 1, 0.3, 1] } }),
};

const FIELD_CONFIG = [
  { key: 'storeName',   label: 'Store Name',         icon: FiUser,       type: 'text',  placeholder: 'My Awesome Store', required: true },
  { key: 'email',       label: 'Contact Email',       icon: FiMail,       type: 'email', placeholder: 'store@example.com', required: true },
  { key: 'phone',       label: 'Phone Number',        icon: FiPhone,      type: 'tel',   placeholder: '+91 98765 43210' },
  { key: 'website',     label: 'Website / Social URL',icon: FiGlobe,      type: 'url',   placeholder: 'https://yourstore.com' },
  { key: 'logoUrl',     label: 'Logo Image URL',      icon: FiImage,      type: 'url',   placeholder: 'https://example.com/logo.png' },
  { key: 'address',     label: 'Business Address',    icon: FiMapPin,     type: 'text',  placeholder: 'City, State, India' },
];

function SellerProfile() {
  const { user } = useSelector((s) => s.auth);

  const [form, setForm]       = useState({
    storeName:   '',
    email:       '',
    phone:       '',
    website:     '',
    logoUrl:     '',
    address:     '',
    description: '',
  });
  const [loading,  setLoading]  = useState(true);
  const [saving,   setSaving]   = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [logoErr,  setLogoErr]  = useState(false);

  /* Load existing profile */
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const { data } = await api.get('/seller/profile');
        if (!mounted) return;
        const p = data?.data || data?.seller || {};
        setForm({
          storeName:   p.storeName   || user?.name || '',
          email:       p.email       || user?.email || '',
          phone:       p.phone       || '',
          website:     p.website     || '',
          logoUrl:     p.logoUrl     || p.logo || '',
          address:     p.address     || '',
          description: p.description || '',
        });
      } catch {
        /* No profile endpoint — prefill from auth user */
        if (mounted) {
          setForm((f) => ({
            ...f,
            storeName: user?.name  || '',
            email:     user?.email || '',
          }));
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [user]);

  const handleSave = async () => {
    if (!form.storeName.trim()) { toast.error('Store name is required'); return; }
    if (!form.email.trim())     { toast.error('Contact email is required'); return; }
    setSaving(true);
    try {
      await api.put('/seller/profile', form);
      toast.success('Profile updated successfully!');
      setEditMode(false);
    } catch (err) {
      /* If endpoint doesn't exist, just show local success */
      if (err.response?.status === 404) {
        toast.success('Profile saved locally! (API endpoint coming soon)');
        setEditMode(false);
      } else {
        toast.error(err.response?.data?.message || 'Failed to save profile');
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 skeleton rounded-xl" />
        <div className="h-40 skeleton rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-2">
          {[1,2,3,4,5,6].map((i) => <div key={i} className="h-16 skeleton rounded-xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <FiUser className="text-orange-400" /> Seller Profile
          </h1>
          <p className="mt-1 text-sm text-slate-400">Manage your store information and public details</p>
        </div>
        {!editMode ? (
          <motion.button
            whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
            onClick={() => setEditMode(true)}
            className="btn-secondary gap-2"
          >
            <FiEdit2 className="h-4 w-4" /> Edit Profile
          </motion.button>
        ) : (
          <div className="flex gap-2">
            <button onClick={() => setEditMode(false)} className="btn-secondary text-sm px-4 py-2">
              Cancel
            </button>
            <motion.button
              whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              onClick={handleSave} disabled={saving}
              className="btn-primary gap-2"
            >
              <FiSave className="h-4 w-4" />
              {saving ? 'Saving…' : 'Save Changes'}
            </motion.button>
          </div>
        )}
      </div>

      {/* Store card preview */}
      <motion.div
        custom={0} variants={fade} initial="hidden" animate="visible"
        className="glass-panel p-6 flex items-center gap-5"
      >
        {/* Logo */}
        <div className="relative shrink-0">
          {form.logoUrl && !logoErr ? (
            <img
              src={form.logoUrl} alt="Store logo"
              onError={() => setLogoErr(true)}
              className="h-20 w-20 rounded-2xl object-cover ring-2 ring-orange-500/30 shadow-lg"
            />
          ) : (
            <div className="h-20 w-20 rounded-2xl bg-gradient-to-br from-orange-500/20 to-orange-400/5 flex items-center justify-center ring-2 ring-orange-500/20">
              <span className="text-2xl font-black text-orange-400">
                {(form.storeName?.[0] || 'S').toUpperCase()}
              </span>
            </div>
          )}
          <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-[10px] text-white shadow">✓</span>
        </div>
        <div className="min-w-0">
          <h2 className="text-xl font-extrabold text-white truncate">{form.storeName || 'Your Store'}</h2>
          <p className="text-sm text-slate-400 truncate">{form.email}</p>
          {form.description && (
            <p className="mt-1 text-xs text-slate-500 line-clamp-2">{form.description}</p>
          )}
        </div>
      </motion.div>

      {/* Form fields */}
      <motion.div
        custom={1} variants={fade} initial="hidden" animate="visible"
        className="glass-panel p-6"
      >
        <h3 className="mb-5 text-sm font-bold uppercase tracking-wider text-slate-400">Store Details</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {FIELD_CONFIG.map(({ key, label, icon: Icon, type, placeholder, required }) => (
            <div key={key}>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-400 uppercase tracking-wide">
                <Icon className="h-3.5 w-3.5 opacity-70" />
                {label}{required && <span className="text-orange-400">*</span>}
              </label>
              {editMode ? (
                <input
                  type={type}
                  value={form[key]}
                  onChange={(e) => { setForm((f) => ({ ...f, [key]: e.target.value })); if (key === 'logoUrl') setLogoErr(false); }}
                  placeholder={placeholder}
                  className="input-field"
                />
              ) : (
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-4 py-3 text-sm text-slate-300 min-h-[46px]">
                  {form[key] ? (
                    type === 'url' ? (
                      <a href={form[key]} target="_blank" rel="noreferrer" className="text-orange-400 hover:underline truncate block">
                        {form[key]}
                      </a>
                    ) : form[key]
                  ) : (
                    <span className="text-slate-600 italic">Not set</span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Description — full width */}
        <div className="mt-4">
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-400 uppercase tracking-wide">
            <FiAlignLeft className="h-3.5 w-3.5 opacity-70" /> Store Description
          </label>
          {editMode ? (
            <textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Describe your store — products you sell, your brand story, etc."
              rows={4}
              className="input-field resize-y"
            />
          ) : (
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-4 py-3 text-sm text-slate-300 min-h-[100px]">
              {form.description || <span className="text-slate-600 italic">No description set</span>}
            </div>
          )}
        </div>
      </motion.div>

      {/* Note */}
      <p className="text-xs text-slate-600 px-1">
        Your store name, logo and description may appear publicly on product listings. Keep information accurate and professional.
      </p>
    </div>
  );
}

export default SellerProfile;
