import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../services/api';
import toast from 'react-hot-toast';
import { FiDownload, FiPrinter } from 'react-icons/fi';
import { PRODUCT_PLACEHOLDER } from '../constants/images';

function Receipt() {
  const { orderId } = useParams();
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    api
      .get(`/receipts/order/${orderId}`)
      .then(({ data }) => {
        if (isMounted) setReceipt(data.data);
      })
      .catch((err) => {
        if (isMounted) {
          setReceipt(null);
          toast.error(err.response?.data?.message || 'Receipt not found');
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => { isMounted = false; };
  }, [orderId]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    const content = document.getElementById('receipt-content');
    if (!content) return;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head><title>Receipt #${orderId}</title>
        <style>
          body{font-family:sans-serif;padding:24px;max-width:600px;margin:0 auto}
          table{width:100%;border-collapse:collapse;margin:16px 0}
          th,td{padding:8px;text-align:left;border-bottom:1px solid #e2e8f0}
          .header{text-align:center;margin-bottom:24px}
          .total{font-weight:bold;font-size:1.2em}
        </style>
        </head>
        <body>${content.innerHTML}</body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
    printWindow.close();
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl animate-pulse rounded-xl glass-panel p-8">
        <div className="h-8 w-48 rounded bg-slate-700" />
        <div className="mt-6 h-32 rounded bg-slate-700" />
      </div>
    );
  }

  if (!receipt) {
    return (
      <div className="mx-auto max-w-2xl rounded-xl glass-panel p-8 text-center">
        <p className="text-slate-400">Receipt not found.</p>
        <Link to="/user/receipt-history" className="mt-4 inline-block text-orange-500 hover:underline">
          View receipt history
        </Link>
      </div>
    );
  }

  const date = receipt.createdAt ? new Date(receipt.createdAt).toLocaleString() : '–';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-2xl print:max-w-none"
    >
      <div id="receipt-content" className="rounded-2xl glass-panel p-8 shadow-xl ring-1 ring-white/10 print:ring-0 print:shadow-none">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 print:block">
          <h1 className="text-2xl font-bold text-white">Payment Receipt</h1>
          <div className="flex gap-2 no-print">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 rounded-xl bg-slate-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-600"
            >
              <FiPrinter /> Print
            </button>
            <button
              onClick={handleDownload}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-400 px-4 py-2.5 text-sm font-medium text-black hover:bg-[#e67e00]"
            >
              <FiDownload /> Download
            </button>
          </div>
        </div>

        <div className="space-y-4 rounded-xl bg-slate-900/50 backdrop-blur-md p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs text-slate-500">Order ID</p>
              <p className="font-mono font-semibold text-orange-500">
                #{String(receipt.orderId).slice(-8).toUpperCase()}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Payment ID</p>
              <p className="font-mono text-white">{receipt.paymentId || '–'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Date</p>
              <p className="text-white">{date}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Status</p>
              <p className="font-semibold text-emerald-400">{receipt.status}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Payment Method</p>
              <p className="text-white">{receipt.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Online'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Amount</p>
              <p className="text-xl font-bold text-orange-500">₹{Number(receipt.amount).toLocaleString()}</p>
            </div>
          </div>

          <div className="border-t border-white/10 pt-4">
            <p className="mb-3 text-sm font-semibold text-slate-300">Products</p>
            <div className="space-y-3">
              {(receipt.products || []).map((p, i) => (
                <div key={i} className="flex items-center gap-4 rounded-xl border border-white/10 bg-slate-800/40 backdrop-blur-lg backdrop-blur-lg/30 p-3">
                  <img
                    src={p.image || PRODUCT_PLACEHOLDER}
                    alt={p.name}
                    className="h-12 w-12 shrink-0 rounded object-contain bg-slate-700"
                    onError={(e) => {
                      e.target.src = PRODUCT_PLACEHOLDER;
                      e.target.onerror = null;
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-white">{p.name}</p>
                    <p className="text-xs text-slate-400">₹{Number(p.price).toLocaleString()} × {p.quantity}</p>
                  </div>
                  <p className="shrink-0 font-semibold text-orange-500">₹{Number(p.total || p.price * p.quantity).toLocaleString()}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-4 no-print">
          <Link
            to="/user/receipt-history"
            className="rounded-xl border border-slate-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-700"
          >
            Receipt History
          </Link>
          <Link
            to={`/order/${receipt.orderId}`}
            className="rounded-xl bg-gradient-to-r from-orange-500 to-orange-400 px-4 py-2.5 text-sm font-medium text-black hover:bg-[#e67e00]"
          >
            View Order
          </Link>
        </div>
      </div>

      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: white; }
        }
      `}</style>
    </motion.div>
  );
}

export default Receipt;
