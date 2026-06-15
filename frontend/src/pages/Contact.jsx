import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import api from '../services/api';

function Contact() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { name: '', email: '', message: '' },
  });

  const onSubmit = async (values) => {
    try {
      await api.post('/contact', values);
      reset();
      toast.success('Message sent. We will get back to you soon.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit message');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-xl rounded-2xl glass-panel p-6 shadow-xl ring-1 ring-white/10"
    >
      <h1 className="text-2xl font-bold text-white">Contact us</h1>
      <p className="mt-1 text-sm text-slate-400">
        Have a question? Drop a message and we&apos;ll get back to you.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">Name</label>
          <input
            className="w-full rounded-xl border border-slate-600 bg-slate-900/50 backdrop-blur-md px-3 py-2.5 text-white placeholder-slate-500 outline-none focus:border-[#ff8c00] focus:ring-1 focus:ring-[#ff8c00]"
            placeholder="Your name"
            {...register('name', { required: 'Name is required' })}
          />
          {errors.name && <p className="mt-1 text-xs text-red-400">{errors.name.message}</p>}
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">Email</label>
          <input
            type="email"
            className="w-full rounded-xl border border-slate-600 bg-slate-900/50 backdrop-blur-md px-3 py-2.5 text-white placeholder-slate-500 outline-none focus:border-[#ff8c00] focus:ring-1 focus:ring-[#ff8c00]"
            placeholder="your@email.com"
            {...register('email', { required: 'Email is required' })}
          />
          {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>}
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">Message</label>
          <textarea
            rows={4}
            className="w-full rounded-xl border border-slate-600 bg-slate-900/50 backdrop-blur-md px-3 py-2.5 text-white placeholder-slate-500 outline-none focus:border-[#ff8c00] focus:ring-1 focus:ring-[#ff8c00]"
            placeholder="Your message"
            {...register('message', { required: 'Message is required' })}
          />
          {errors.message && <p className="mt-1 text-xs text-red-400">{errors.message.message}</p>}
        </div>
        <motion.button
          type="submit"
          disabled={isSubmitting}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="w-full rounded-xl bg-gradient-to-r from-orange-500 to-orange-400 px-4 py-3 font-bold text-black shadow-lg shadow-[#ff8c00]/20 hover:from-orange-400 hover:to-orange-300 shadow-[0_0_15px_rgba(249,115,22,0.3)] disabled:opacity-60"
        >
          {isSubmitting ? 'Sending…' : 'Submit'}
        </motion.button>
      </form>

      <div className="mt-6 grid gap-3 text-xs text-slate-400 md:grid-cols-3">
        <div>
          <p className="font-semibold text-slate-300">Support</p>
          <p>Mon–Sat · 9 AM – 8 PM IST</p>
        </div>
        <div>
          <p className="font-semibold text-slate-300">Email</p>
          <p>support@ecom-marketplace.demo</p>
        </div>
        <div>
          <p className="font-semibold text-slate-300">Address</p>
          <p>Tech Park, Bengaluru, India</p>
        </div>
      </div>
    </motion.div>
  );
}

export default Contact;
