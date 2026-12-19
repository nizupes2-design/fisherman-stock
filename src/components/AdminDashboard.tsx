import { FormEvent, useMemo, useState } from 'react';
import { AlertTriangle, Minus, Plus, Search, X } from 'lucide-react';
import { FishItem, MovementType, STOCK_SOURCES, StockLog } from '../types';
import { fmtKg, getLocalDateStr, getStockStatus } from '../lib/repository';
import { StockChart } from './StockChart';

interface AdminDashboardProps {
  fishes: FishItem[];
  logs: StockLog[];
  onQuickAdjust: (payload: {
    fishId: string;
    type: MovementType;
    qty: number;
    source: string;
    notes: string;
  }) => boolean;
  onGoToAddFish: () => void;
}

const PRESET_KGS = [2, 5, 10, 25];

export function AdminDashboard({ fishes, logs, onQuickAdjust, onGoToAddFish }: AdminDashboardProps) {
  const [quickQuery, setQuickQuery] = useState('');
  const [adjustModal, setAdjustModal] = useState<{ fish: FishItem; type: MovementType } | null>(null);
  const [qaQty, setQaQty] = useState('');
  const [qaSource, setQaSource] = useState<string>(STOCK_SOURCES[0]);
  const [qaNotes, setQaNotes] = useState('');

  const today = getLocalDateStr();

  const stats = useMemo(() => {
    const todayIn = logs
      .filter((l) => l.date === today && l.type === 'in')
      .reduce((s, l) => s + Number(l.qty), 0);
    const todayOut = logs
      .filter((l) => l.date === today && l.type === 'out')
      .reduce((s, l) => s + Number(l.qty), 0);
    const meatKg = fishes.filter((f) => f.category === 'Meat Fish').reduce((s, f) => s + f.stock, 0);
    const normalKg = fishes.filter((f) => f.category === 'Normal Fish').reduce((s, f) => s + f.stock, 0);
    const alerts = fishes.filter((f) => f.stock <= f.threshold);
    return { todayIn, todayOut, meatKg, normalKg, alerts };
  }, [fishes, logs, today]);

  const filteredFishes = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    return fishes.filter(
      (f) => !q || f.nameEn.toLowerCase().includes(q) || f.nameMl.toLowerCase().includes(q),
    );
  }, [fishes, quickQuery]);

  const openAdjust = (fish: FishItem, type: MovementType) => {
    setAdjustModal({ fish, type });
    setQaQty('');
    setQaSource(STOCK_SOURCES[0]);
    setQaNotes('');
  };

  const handleAdjustSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!adjustModal) return;
    const qty = parseFloat(qaQty);
    if (!(qty > 0)) return;
    const ok = onQuickAdjust({
      fishId: adjustModal.fish.id,
      type: adjustModal.type,
      qty,
      source: qaSource,
      notes: qaNotes.trim() || 'Quick dashboard adjustment',
    });
    if (ok) {
      setAdjustModal(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Admin KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4" aria-label="Today's admin metrics">
        <div className="liquid-glass-card rounded-2xl p-4 sm:p-5">
          <div className="text-xs font-medium text-neutral-500">Today Stock In (Keriyathu)</div>
          <div className="font-mono-num text-2xl sm:text-[1.7rem] font-bold text-amber-600 mt-1.5 leading-tight">
            +{fmtKg(stats.todayIn)}
            <span className="text-sm font-medium text-neutral-400 ml-1">kg</span>
          </div>
          <div className="text-xs text-neutral-500 mt-1 font-mono-num">{today}</div>
        </div>

        <div className="liquid-glass-card rounded-2xl p-4 sm:p-5">
          <div className="text-xs font-medium text-neutral-500">Today Stock Out (Irangiyathu)</div>
          <div className="font-mono-num text-2xl sm:text-[1.7rem] font-bold text-neutral-900 mt-1.5 leading-tight">
            -{fmtKg(stats.todayOut)}
            <span className="text-sm font-medium text-neutral-400 ml-1">kg</span>
          </div>
          <div className="text-xs text-neutral-500 mt-1">Dispatched / sold today</div>
        </div>

        <div className="liquid-glass-card rounded-2xl p-4 sm:p-5">
          <div className="text-xs font-medium text-neutral-500">Meat vs Normal Fish</div>
          <div className="font-mono-num text-xl sm:text-[1.45rem] font-bold text-neutral-900 mt-2 leading-tight">
            {fmtKg(stats.meatKg)}
            <span className="text-xs font-normal text-neutral-400 mx-1.5">vs</span>
            {fmtKg(stats.normalKg)}
            <span className="text-xs font-medium text-neutral-400 ml-1">kg</span>
          </div>
          <div className="text-xs text-neutral-500 mt-1">Current godown balance</div>
        </div>

        <div className="liquid-glass-card rounded-2xl p-4 sm:p-5">
          <div className="text-xs font-medium text-neutral-500">Low / Out Alerts</div>
          <div
            className={`font-mono-num text-2xl sm:text-[1.7rem] font-bold mt-1.5 leading-tight ${
              stats.alerts.length > 0 ? 'text-red-600' : 'text-emerald-600'
            }`}
          >
            {stats.alerts.length}
          </div>
          <div className="text-xs text-neutral-500 mt-1">
            {stats.alerts.length > 0 ? 'Varieties need restocking' : 'All stocks healthy'}
          </div>
        </div>
      </section>

      {/* Low & Out-of-Stock Alerts Strip */}
      <section className="liquid-glass rounded-2xl px-5 py-4">
        <div className="flex items-center gap-2 mb-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <h3 className="text-sm font-bold text-neutral-900">Low &amp; Out-of-Stock Alerts</h3>
        </div>
        {fishes.length === 0 ? (
          <p className="text-sm text-neutral-500">
            No fish varieties added yet. Alerts will appear here once stock items are added.
          </p>
        ) : stats.alerts.length === 0 ? (
          <p className="text-sm text-emerald-700 font-medium">
            All fish varieties are currently above their minimum threshold levels.
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            {stats.alerts.map((f) => {
              const isOut = f.stock <= 0;
              return (
                <div key={f.id} className="inline-flex items-baseline gap-1.5">
                  <span className="font-semibold text-neutral-900">{f.nameEn}</span>
                  <span className="text-xs text-neutral-500">({f.nameMl})</span>
                  <span
                    className={`font-mono-num text-xs font-bold ${
                      isOut ? 'text-red-600' : 'text-amber-700'
                    }`}
                  >
                    {isOut ? 'Out of Stock' : `${fmtKg(f.stock)} kg left`}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Interactive Chart.js Analytics */}
      <StockChart fishes={fishes} logs={logs} />

      {/* Quick Stock Adjust Grid */}
      <section className="liquid-glass rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <h3 className="text-base font-bold text-neutral-900">Quick Stock Adjust</h3>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="Filter fish..."
              aria-label="Filter fish for quick adjustment"
              className="w-full min-h-[38px] pl-9 pr-3 py-1.5 rounded-full bg-white/85 border border-neutral-900/10 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/15 outline-none text-sm"
            />
          </div>
        </div>

        {fishes.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm font-semibold text-neutral-800">No fish varieties added yet.</p>
            <p className="text-xs text-neutral-500 mt-1">
              Add your first fish variety to start tracking daily stock movements.
            </p>
            <button
              type="button"
              onClick={onGoToAddFish}
              className="mt-4 min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 hover:brightness-105 text-white text-sm font-semibold inline-flex items-center gap-1.5 shadow-[0_4px_12px_rgba(245,158,11,0.3)] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add First Fish Variety
            </button>
          </div>
        ) : filteredFishes.length === 0 ? (
          <div className="py-10 text-center text-sm text-neutral-500">No matching fish varieties found.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {filteredFishes.map((f) => {
              const st = getStockStatus(f);
              return (
                <div
                  key={f.id}
                  className="rounded-2xl bg-white/75 border border-neutral-900/8 px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-neutral-900 truncate">{f.nameEn}</div>
                    <div className="flex items-center gap-1.5 text-xs mt-0.5 flex-wrap">
                      <span className="font-semibold text-amber-600">{f.nameMl}</span>
                      <span className="text-neutral-300" aria-hidden="true">·</span>
                      <span className="font-mono-num font-bold text-neutral-900">{fmtKg(f.stock)} kg</span>
                      <span className="text-neutral-300" aria-hidden="true">·</span>
                      <span className={`font-medium ${st.textClass}`}>{st.label}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openAdjust(f, 'in')}
                      className="min-h-[36px] px-2.5 py-1 rounded-xl bg-amber-500/15 hover:bg-amber-500 text-amber-800 hover:text-white text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add
                    </button>
                    <button
                      type="button"
                      onClick={() => openAdjust(f, 'out')}
                      className="min-h-[36px] px-2.5 py-1 rounded-xl bg-neutral-900/8 hover:bg-neutral-900 text-neutral-900 hover:text-white text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Minus className="w-3.5 h-3.5" />
                      Reduce
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Quick Adjust Modal */}
      {adjustModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/35 backdrop-blur-md p-4 animate-overlay"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAdjustModal(null);
          }}
        >
          <div className="liquid-glass-strong animate-modal relative w-full max-w-[430px] rounded-3xl p-6">
            <button
              type="button"
              onClick={() => setAdjustModal(null)}
              aria-label="Close quick adjust modal"
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-neutral-900/5 hover:bg-neutral-900/10 text-neutral-700 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-base font-bold text-neutral-900 pr-8">
              {adjustModal.type === 'in'
                ? 'Quick Add Stock (Keriyathu)'
                : 'Quick Reduce Stock (Irangiyathu)'}
            </h3>
            <p className="text-xs text-neutral-500 mt-1">
              {adjustModal.fish.nameEn} ({adjustModal.fish.nameMl}) · Current:{' '}
              <span className="font-mono-num font-semibold text-neutral-800">
                {fmtKg(adjustModal.fish.stock)} kg
              </span>
            </p>

            <form onSubmit={handleAdjustSubmit} className="mt-4 space-y-3.5">
              <div className="flex flex-wrap gap-2">
                {PRESET_KGS.map((kg) => (
                  <button
                    key={kg}
                    type="button"
                    onClick={() => setQaQty(String(kg))}
                    className={`min-h-[36px] px-3.5 py-1 rounded-full text-xs font-semibold font-mono-num border transition-colors cursor-pointer ${
                      Number(qaQty) === kg
                        ? 'bg-neutral-900 text-white border-neutral-900'
                        : 'bg-white/80 text-neutral-700 border-amber-500/25 hover:border-amber-500'
                    }`}
                  >
                    {kg} kg
                  </button>
                ))}
              </div>

              <div>
                <label htmlFor="qa-qty" className="block text-xs font-semibold text-neutral-600 mb-1.5">
                  Quantity (kg) *
                </label>
                <input
                  id="qa-qty"
                  type="number"
                  step="0.1"
                  min="0.1"
                  required
                  value={qaQty}
                  onChange={(e) => setQaQty(e.target.value)}
                  placeholder="Enter kg"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white/90 border border-neutral-900/12 focus:border-amber-500 focus:ring-3 focus:ring-amber-500/15 outline-none text-sm font-mono-num"
                />
              </div>

              <div>
                <label htmlFor="qa-source" className="block text-xs font-semibold text-neutral-600 mb-1.5">
                  Branch / Source
                </label>
                <select
                  id="qa-source"
                  value={qaSource}
                  onChange={(e) => setQaSource(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white/90 border border-neutral-900/12 focus:border-amber-500 focus:ring-3 focus:ring-amber-500/15 outline-none text-sm"
                >
                  {STOCK_SOURCES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="qa-notes" className="block text-xs font-semibold text-neutral-600 mb-1.5">
                  Note (Optional)
                </label>
                <input
                  id="qa-notes"
                  type="text"
                  value={qaNotes}
                  onChange={(e) => setQaNotes(e.target.value)}
                  placeholder="Quick dashboard adjustment"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white/90 border border-neutral-900/12 focus:border-amber-500 focus:ring-3 focus:ring-amber-500/15 outline-none text-sm"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustModal(null)}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-amber-500/25 bg-white/85 hover:bg-white text-sm font-semibold text-neutral-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`min-h-[40px] px-5 py-2 rounded-xl text-sm font-semibold text-white cursor-pointer transition-all ${
                    adjustModal.type === 'in'
                      ? 'bg-gradient-to-br from-amber-500 to-orange-500 shadow-[0_4px_12px_rgba(245,158,11,0.3)] hover:brightness-105'
                      : 'bg-neutral-900 hover:bg-neutral-800'
                  }`}
                >
                  {adjustModal.type === 'in' ? 'Add Stock' : 'Reduce Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
