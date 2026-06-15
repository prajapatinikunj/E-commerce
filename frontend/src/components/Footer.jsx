import { Link, useNavigate } from 'react-router-dom';

function Footer() {
  const year = new Date().getFullYear();
  const navigate = useNavigate();

  return (
    <footer className="mt-12 border-t border-white/[0.06] bg-[#080b14]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          {/* Brand */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-orange-500 to-orange-400 text-[10px] font-black text-white">
                e
              </span>
              <span className="text-sm font-bold text-white tracking-tight">eCOM Marketplace</span>
            </div>
            <p className="max-w-xs text-xs leading-relaxed text-slate-500">
              A modern marketplace built with React, Node.js and MongoDB. Shop electronics, fashion, home & more.
            </p>
          </div>

          {/* Links */}
          <div className="flex flex-wrap gap-x-8 gap-y-2 text-xs">
            <Link to="/about" className="text-slate-500 transition-colors hover:text-slate-300">About</Link>
            <Link to="/contact" className="text-slate-500 transition-colors hover:text-slate-300">Contact</Link>
            <Link to="/policies" className="text-slate-500 transition-colors hover:text-slate-300">Policies</Link>
            <button
              type="button"
              onClick={() => navigate('/seller')}
              className="text-slate-500 transition-colors hover:text-orange-400"
            >
              Sell on eCOM
            </button>
          </div>
        </div>

        <div className="mt-6 border-t border-white/[0.04] pt-4">
          <p className="text-[11px] text-slate-600">
            &copy; {year} eCOM Marketplace. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
