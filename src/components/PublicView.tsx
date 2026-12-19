import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { FishCategory, FishItem, FISH_CATEGORIES } from '../types';
import { fmtINR, fmtKg, getStockStatus } from '../lib/repository';

interface PublicViewProps {
  fishes: FishItem[];
}

export function PublicView({ fishes }: PublicViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | FishCategory>('All');
  const [query, setQuery] = useState('');

  const metrics = useMemo(() => {
    const availableCount = fishes.filter((f) => f.stock > 0).length;
    const totalKg = fishes.reduce((s, f) => s + f.stock, 0);
    const meatKg = fishes.filter((f) => f.category === 'Meat Fish').reduce((s, f) => s + f.stock, 0);
    const normalKg = fishes.filter((f) => f.category === 'Normal Fish').reduce((s, f) => s + f.stock, 0);
    return { availableCount, totalKg, meatKg, normalKg };
  }, [fishes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return fishes.filter((fish) => {
      const matchCat = selectedCategory === 'All' || fish.category === selectedCategory;
      const matchSearch =
        !q ||
        fish.nameEn.toLowerCase().includes(q) ||
        fish.nameMl.toLowerCase().includes(q) ||
        fish.category.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [fishes, selectedCategory, query]);

  const filterTabs: Array<'All' | FishCategory> = ['All', ...FISH_CATEGORIES];

  return (
    <div className="space-y-5">
      {/* Live Summary KPIs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4" aria-label="Live inventory summary">
        <div className="liquid-glass-card rounded-2xl p-4 sm:p-5">
          <div className="text-xs font-medium text-neutral-500">Available varieties</div>
          <div className="font-mono-num text-2xl sm:text-[1.75rem] font-bold text-amber-600 mt-1.5 leading-tight">
            {metrics.availableCount}
            <span className="text-sm font-medium text-neutral-400 ml-1">/ {fishes.length}</span>
          </div>
          <div className="text-xs text-neutral-500 mt-1">Active stock items today</div>
        </div>

        <div className="liquid-glass-card rounded-2xl p-4 sm:p-5">
          <div className="text-xs font-medium text-neutral-500">Total stock</div>
          <div className="font-mono-num text-2xl sm:text-[1.75rem] font-bold text-neutral-900 mt-1.5 leading-tight">
            {fmtKg(metrics.totalKg)}
            <span className="text-sm font-medium text-neutral-400 ml-1">kg</span>
          </div>
          <div className="text-xs text-neutral-500 mt-1">Combined live balance</div>
        </div>

        <div className="liquid-glass-card rounded-2xl p-4 sm:p-5">
          <div className="text-xs font-medium text-neutral-500">Meat fish</div>
          <div className="font-mono-num text-2xl sm:text-[1.75rem] font-bold text-amber-600 mt-1.5 leading-tight">
            {fmtKg(metrics.meatKg)}
            <span className="text-sm font-medium text-neutral-400 ml-1">kg</span>
          </div>
          <div className="text-xs text-neutral-500 mt-1">Premium steak varieties</div>
        </div>

        <div className="liquid-glass-card rounded-2xl p-4 sm:p-5">
          <div className="text-xs font-medium text-neutral-500">Normal fish</div>
          <div className="font-mono-num text-2xl sm:text-[1.75rem] font-bold text-neutral-900 mt-1.5 leading-tight">
            {fmtKg(metrics.normalKg)}
            <span className="text-sm font-medium text-neutral-400 ml-1">kg</span>
          </div>
          <div className="text-xs text-neutral-500 mt-1">Daily catch varieties</div>
        </div>
      </section>

      {/* Interactive Category Tabs + Live Bilingual Search */}
      <section className="liquid-glass rounded-2xl p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 md:pb-0" role="tablist" aria-label="Filter by fish category">
          {filterTabs.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[38px] px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-[0_4px_12px_rgba(245,158,11,0.32)]'
                    : 'bg-white/70 border border-amber-500/20 text-neutral-700 hover:border-amber-500/50 hover:text-neutral-900'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-80 lg:w-96 shrink-0">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search English or Malayalam (നെയ്മീൻ, Mathi...)"
            aria-label="Search fish by English or Malayalam name"
            className="w-full min-h-[42px] pl-10 pr-9 py-2 rounded-full bg-white/85 border border-neutral-900/10 focus:border-amber-500 focus:ring-3 focus:ring-amber-500/15 outline-none text-sm text-neutral-900 placeholder:text-neutral-400 transition-all"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full hover:bg-neutral-900/5 text-neutral-500 flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </section>

      {/* Responsive Read-Only Stock Grid */}
      {fishes.length === 0 ? (
        <div className="liquid-glass rounded-3xl px-6 py-16 text-center">
          <p className="text-base font-bold text-neutral-900">No fish varieties added yet.</p>
          <p className="text-sm text-neutral-500 mt-1.5">
            Admin can add fish from the Admin Panel.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="liquid-glass rounded-3xl px-6 py-14 text-center">
          <p className="text-base font-semibold text-neutral-800">No fish varieties match your search</p>
          <p className="text-sm text-neutral-500 mt-1">Try clearing the search query or selecting All categories.</p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setQuery('');
            }}
            className="mt-4 min-h-[40px] px-4 py-2 rounded-xl bg-neutral-900 text-white text-sm font-semibold hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4" aria-label="Fish stock list">
          {filtered.map((fish) => {
            const st = getStockStatus(fish);
            return (
              <article key={fish.id} className="liquid-glass-card rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-neutral-500 mb-1.5">
                    <span>{fish.category}</span>
                    <span className={`font-semibold whitespace-nowrap ${st.textClass}`}>
                      {st.label}
                    </span>
                  </div>
                  <h3 className="text-[1.06rem] font-bold text-neutral-900 leading-snug tracking-tight">
                    {fish.nameEn}
                  </h3>
                  <p className="text-[0.95rem] font-semibold text-amber-600 mt-0.5 leading-snug">
                    {fish.nameMl}
                  </p>
                </div>

                <div className="pt-3.5 border-t border-dashed border-neutral-900/10 flex items-end justify-between gap-3">
                  <div>
                    <div className="text-[0.72rem] font-medium text-neutral-500">Current balance</div>
                    <div className="font-mono-num text-[1.45rem] font-bold text-neutral-900 leading-tight mt-0.5">
                      {fmtKg(fish.stock)}
                      <span className="text-xs font-medium text-neutral-400 ml-1">kg</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[0.72rem] font-medium text-neutral-500">Rate</div>
                    <div className="font-mono-num text-base font-bold text-neutral-900 leading-tight mt-1">
                      {fmtINR(fish.rate)}
                      <span className="text-xs font-medium text-neutral-400">/kg</span>
                    </div>
                  </div>
                </div>

                <div className="text-xs text-neutral-500 flex items-center justify-between">
                  <span>Min alert level</span>
                  <span className="font-mono-num font-medium text-neutral-700">{fmtKg(fish.threshold)} kg</span>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
