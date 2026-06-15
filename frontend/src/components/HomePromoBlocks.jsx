import { Link } from 'react-router-dom';
import ProductCard from './ProductCard';

function SectionEmpty({ children }) {
  return (
    <div className="rounded-2xl border border-dashed border-white/10 glass-panel px-4 py-8 text-center text-sm font-medium text-slate-400">
      {children}
    </div>
  );
}

/**
 * Amazon-style large promo tiles: admin Promotion Ads + inventory promotion products.
 */
export default function HomePromoBlocks({
  adminAds = [],
  inventoryPromotions = [],
  loading,
  error,
}) {
  if (loading) {
    return (
      <section aria-labelledby="promo-blocks-heading" className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-slate-700/70" />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="h-80 animate-pulse rounded-2xl glass-panel ring-1 ring-white/10" />
          <div className="h-80 animate-pulse rounded-2xl glass-panel ring-1 ring-white/10" />
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section aria-labelledby="promo-blocks-heading">
        <h2 id="promo-blocks-heading" className="mb-3 text-xl font-bold text-white">
          Promotional highlights
        </h2>
        <SectionEmpty>Could not load promotional products. Please try again later.</SectionEmpty>
      </section>
    );
  }

  const hasAdmin = adminAds.length > 0;
  const hasInv = inventoryPromotions.length > 0;

  if (!hasAdmin && !hasInv) {
    return (
      <section aria-labelledby="promo-blocks-heading">
        <h2 id="promo-blocks-heading" className="mb-3 text-xl font-bold text-white">
          Promotional highlights
        </h2>
        <SectionEmpty>
          No promotional products right now. Admins can mark homepage ads under Promotion Ads; sellers can run
          inventory promotions from the dashboard.
        </SectionEmpty>
      </section>
    );
  }

  return (
    <section aria-labelledby="promo-blocks-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="promo-blocks-heading" className="text-2xl font-black text-white tracking-tight drop-shadow-md">
          Promotional highlights
        </h2>
        <p className="max-w-xl text-xs text-slate-400">
          Curated promotion ads and active inventory deals — updated from your catalog automatically.
        </p>
      </div>

      <div
        className={`grid gap-4 ${
          hasAdmin && hasInv ? 'lg:grid-cols-2' : 'grid-cols-1'
        }`}
      >
        {hasAdmin && (
          <div className="relative flex flex-col overflow-hidden rounded-[24px] border border-white/[0.08] bg-[#0E1424]/70 backdrop-blur-3xl p-6 shadow-[0_16px_40px_rgba(0,0,0,0.5)]">
            <div className="bg-noise" />
            <div className="relative z-10 mb-4 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-extrabold text-white">Promotion Ads</h3>
                <p className="text-xs font-medium text-orange-400">Admin-featured products</p>
              </div>
              <Link
                to="/products"
                className="rounded-full bg-white/[0.05] border border-white/[0.08] px-4 py-1.5 text-sm font-bold text-white transition hover:bg-white/10 hover:border-white/20"
              >
                Shop all
              </Link>
            </div>
            <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-2">
              {adminAds.map((p) => (
                <ProductCard key={String(p._id ?? p.id)} product={p} variant="promo" />
              ))}
            </div>
          </div>
        )}

        {hasInv && (
          <div className="relative flex flex-col overflow-hidden rounded-[24px] border border-white/[0.08] bg-[#0E1424]/70 backdrop-blur-3xl p-6 shadow-[0_16px_40px_rgba(0,0,0,0.5)]">
            <div className="bg-noise" />
            <div className="relative z-10 mb-4 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-extrabold text-white">Inventory Deals</h3>
                <p className="text-xs font-medium text-emerald-400">In-stock active promotions</p>
              </div>
              <Link
                to="/products"
                className="rounded-full bg-white/[0.05] border border-white/[0.08] px-4 py-1.5 text-sm font-bold text-white transition hover:bg-white/10 hover:border-white/20"
              >
                See deals
              </Link>
            </div>
            <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-2">
              {inventoryPromotions.map((p) => (
                <ProductCard key={String(p._id ?? p.id)} product={p} variant="promo" />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
