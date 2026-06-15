import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { FiShield, FiTruck, FiAward, FiTarget, FiZap } from 'react-icons/fi';

const features = [
  {
    icon: FiTarget,
    title: 'Our Mission',
    desc: 'To provide a seamless shopping experience with quality products from trusted sellers across India.',
  },
  {
    icon: FiShield,
    title: 'Secure Payments',
    desc: '100% secure payment processing with UPI, cards, net banking and cash on delivery. Your data is protected.',
  },
  {
    icon: FiTruck,
    title: 'Fast Delivery',
    desc: 'Quick shipping across India. Most orders delivered within 2-5 business days with real-time tracking.',
  },
  {
    icon: FiAward,
    title: 'Customer Satisfaction',
    desc: 'Easy returns, dedicated support and hassle-free shopping. Your satisfaction is our priority.',
  },
];

const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.08 } } };
const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } };

function About() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="mx-auto max-w-4xl space-y-8"
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl glass-panel p-8 shadow-xl ring-1 ring-white/10"
      >
        <h1 className="text-3xl font-bold text-white">About eCOM Marketplace</h1>
        <p className="mt-2 text-sm uppercase tracking-wide text-slate-400">
          Modern Indian e-commerce experience
        </p>
        <p className="mt-4 text-slate-300">
          eCOM Marketplace is an Amazon/Flipkart-inspired multi-seller platform. Customers can explore
          products, place orders with secure payments, track deliveries and manage returns. Sellers get
          dashboards for inventory and performance. Admins manage the full marketplace.
        </p>
      </motion.div>

      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="grid gap-4 sm:grid-cols-2"
      >
        {features.map((f) => (
          <motion.div
            key={f.title}
            variants={item}
            whileHover={{ y: -4, boxShadow: '0 20px 40px rgba(255,140,0,0.15)' }}
            className="flex gap-4 rounded-xl glass-panel p-5 shadow-lg ring-1 ring-white/10"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-orange-500/15 text-orange-400">
              <f.icon className="text-xl" />
            </div>
            <div>
              <h2 className="font-semibold text-white">{f.title}</h2>
              <p className="mt-1 text-sm text-slate-400">{f.desc}</p>
            </div>
          </motion.div>
        ))}
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="flex flex-wrap items-center gap-3"
      >
        <span className="text-sm text-slate-400">Ready to explore?</span>
        <Link
          to="/products"
          className="rounded-xl bg-gradient-to-r from-orange-500 to-orange-400 px-4 py-2.5 text-sm font-bold text-black shadow-lg shadow-[#ff8c00]/20 hover:from-orange-400 hover:to-orange-300 shadow-[0_0_15px_rgba(249,115,22,0.3)]"
        >
          Browse products
        </Link>
      </motion.div>
    </motion.div>
  );
}

export default About;
