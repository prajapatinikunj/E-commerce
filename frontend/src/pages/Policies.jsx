import { motion } from 'framer-motion';

const sections = [
  {
    title: 'Ordering & returns',
    items: [
      'Orders can be cancelled until they are packed or shipped.',
      'Delivered items are eligible for return within 7 days in this demo.',
      'Refunds for prepaid orders are simulated in this demo environment.',
    ],
  },
  {
    title: 'Payments & security',
    items: [
      'Payments use a local demo flow (UPI, card, COD) — no live gateway.',
      'We never store full card details on our servers.',
      'All API traffic is protected with JWT authentication and role‑based access.',
    ],
  },
  {
    title: 'Seller & product quality',
    items: [
      'Sellers must complete KYC and be approved by an admin before listing products.',
      'Low stock, return rate and seller performance are monitored on the admin dashboard.',
      'Products may be removed if they violate quality guidelines.',
    ],
  },
];

function Policies() {
  return (
    <div className="mx-auto max-w-3xl space-y-5 rounded-md bg-white p-6 text-sm text-gray-800 shadow-sm">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <h1 className="text-2xl font-semibold text-gray-900">Policies</h1>
        <p className="mt-1 text-xs text-gray-500">
          This is a demo marketplace. The policies below describe how orders, payments, returns and seller operations
          behave inside this project.
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.05 }}
        className="space-y-4"
      >
        {sections.map((section) => (
          <div key={section.title} className="rounded-md bg-gray-50 p-4">
            <p className="text-sm font-semibold text-gray-900">{section.title}</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-gray-700">
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </motion.div>

      <p className="text-[11px] text-gray-500">
        Note: This project is for educational purposes only. Do not use it with real customer data or real payments in
        production without hardening, audits and compliance checks.
      </p>
    </div>
  );
}

export default Policies;

