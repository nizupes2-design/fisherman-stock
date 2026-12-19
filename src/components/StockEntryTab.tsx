import { FormEvent, useEffect, useState } from 'react';
import { FishItem, MovementType, STOCK_SOURCES } from '../types';
import { fmtINR, fmtKg, getLocalDateStr } from '../lib/repository';

interface StockEntryTabProps {
  fishes: FishItem[];
  onSubmitEntry: (payload: {
    fishId: string;
    date: string;
    type: MovementType;
    qty: number;
    rate: number;
    source: string;
    notes: string;
  }) => boolean;
  onGoToAddFish: () => void;
}

export function StockEntryTab({ fishes, onSubmitEntry, onGoToAddFish }: StockEntryTabProps) {
  const [type, setType] = useState<MovementType>('in');
  const [fishId, setFishId] = useState<string>(fishes[0]?.id ?? '');
  const [date, setDate] = useState<string>(getLocalDateStr());
  const [qty, setQty] = useState<string>('');
  const [rate, setRate] = useState<string>(fishes[0] ? String(fishes[0].rate) : '');
  const [source, setSource] = useState<string>(STOCK_SOURCES[0]);
  const [notes, setNotes] = useState<string>('');

  const selectedFish = fishes.find((f) => f.id === fishId) ?? fishes[0];

  useEffect(() => {
    if (!selectedFish) return;
    if (fishId !== selectedFish.id) {
      setFishId(selectedFish.id);
    }
    setRate(String(selectedFish.rate));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fishId, fishes.length]);

  const handleFishSelect = (nextId: string) => {
    setFishId(nextId);
    const f = fishes.find((item) => item.id === nextId);
    if (f) {
      setRate(String(f.rate));
    }
  };

  const estimatedTotal = (parseFloat(qty) || 0) * (parseFloat(rate) || 0);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedFish) return;
    const numericQty = parseFloat(qty);
    if (!(numericQty > 0)) return;
    const ok = onSubmitEntry({
      fishId: selectedFish.id,
      date,
      type,
      qty: numericQty,
      rate: parseFloat(rate) || 0,
      source,
      notes: notes.trim(),
    });
    if (ok) {
      setQty('');
      setNotes('');
    }
  };

  if (fishes.length === 0) {
    return (
      <section className="liquid-glass rounded-3xl p-10 text-center max-w-2xl mx-auto">
        <h3 className="text-base font-bold text-neutral-900">No fish varieties added yet</h3>
        <p className="text-sm text-neutral-500 mt-1">
          Add your first fish variety in Fish &amp; Categories before logging stock movements.
        </p>
        <button
          type="button"
          onClick={onGoToAddFish}
          className="mt-4 min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 hover:brightness-105 text-white text-sm font-semibold shadow-[0_4px_12px_rgba(245,158,11,0.3)] cursor-pointer"
        >
          Add First Fish Variety
        </button>
      </section>
    );
  }

  return (
    <section className="liquid-glass rounded-3xl p-5 sm:p-7 max-w-3xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <h3 className="text-lg font-bold text-neutral-900">New Stock Movement Entry</h3>
        {selectedFish && (
          <div className="text-xs font-medium text-neutral-600">
            Current balance:{' '}
            <span className="font-mono-num font-bold text-amber-700">
              {fmtKg(selectedFish.stock)} kg
            </span>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Keriyathu vs Irangiyathu Toggle */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="group" aria-label="Movement type">
          <button
            type="button"
            onClick={() => setType('in')}
            className={`rounded-2xl p-4 text-left border-2 transition-all cursor-pointer ${
              type === 'in'
                ? 'border-amber-500 bg-amber-500/12 shadow-[0_4px_16px_rgba(245,158,11,0.16)]'
                : 'border-neutral-900/10 bg-white/75 hover:border-amber-500/40'
            }`}
          >
            <div className="text-sm font-bold text-neutral-900">Keriyathu (Stock In)</div>
            <div className="text-xs text-neutral-500 mt-0.5">Purchase, harbour load, opening add</div>
          </button>

          <button
            type="button"
            onClick={() => setType('out')}
            className={`rounded-2xl p-4 text-left border-2 transition-all cursor-pointer ${
              type === 'out'
                ? 'border-neutral-900 bg-neutral-900/8 shadow-[0_4px_16px_rgba(17,24,39,0.1)]'
                : 'border-neutral-900/10 bg-white/75 hover:border-neutral-900/35'
            }`}
          >
            <div className="text-sm font-bold text-neutral-900">Irangiyathu (Stock Out)</div>
            <div className="text-xs text-neutral-500 mt-0.5">Sales, branch dispatch, wastage</div>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="entry-fish" className="block text-xs font-semibold text-neutral-600 mb-1.5">
              Fish Variety *
            </label>
            <select
              id="entry-fish"
              value={selectedFish?.id ?? ''}
              onChange={(e) => handleFishSelect(e.target.value)}
              required
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white/85 border border-neutral-900/12 focus:border-amber-500 focus:ring-3 focus:ring-amber-500/15 outline-none text-sm"
            >
              {fishes.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.nameEn} — {f.nameMl} ({fmtKg(f.stock)} kg)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="entry-date" className="block text-xs font-semibold text-neutral-600 mb-1.5">
              Date *
            </label>
            <input
              id="entry-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white/85 border border-neutral-900/12 focus:border-amber-500 focus:ring-3 focus:ring-amber-500/15 outline-none text-sm font-mono-num"
            />
          </div>

          <div>
            <label htmlFor="entry-qty" className="block text-xs font-semibold text-neutral-600 mb-1.5">
              Quantity (kg) *
            </label>
            <input
              id="entry-qty"
              type="number"
              step="0.1"
              min="0.1"
              required
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              placeholder="e.g. 25.5"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white/85 border border-neutral-900/12 focus:border-amber-500 focus:ring-3 focus:ring-amber-500/15 outline-none text-sm font-mono-num"
            />
          </div>

          <div>
            <label htmlFor="entry-rate" className="block text-xs font-semibold text-neutral-600 mb-1.5">
              Rate (₹ / kg) *
            </label>
            <input
              id="entry-rate"
              type="number"
              step="1"
              min="0"
              required
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              placeholder="₹"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white/85 border border-neutral-900/12 focus:border-amber-500 focus:ring-3 focus:ring-amber-500/15 outline-none text-sm font-mono-num"
            />
          </div>

          <div>
            <label htmlFor="entry-source" className="block text-xs font-semibold text-neutral-600 mb-1.5">
              Branch / Source *
            </label>
            <select
              id="entry-source"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              required
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white/85 border border-neutral-900/12 focus:border-amber-500 focus:ring-3 focus:ring-amber-500/15 outline-none text-sm"
            >
              {STOCK_SOURCES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="entry-notes" className="block text-xs font-semibold text-neutral-600 mb-1.5">
              Notes (Optional)
            </label>
            <input
              id="entry-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Lot info, boat name, customer..."
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white/85 border border-neutral-900/12 focus:border-amber-500 focus:ring-3 focus:ring-amber-500/15 outline-none text-sm"
            />
          </div>
        </div>

        {/* Live Calculation Summary */}
        <div className="rounded-2xl border border-amber-500/25 bg-amber-50/70 px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-neutral-600">Estimated Value</div>
            <div className="font-mono-num text-2xl font-bold text-neutral-900 mt-0.5">
              {fmtINR(estimatedTotal)}
            </div>
          </div>

          <button
            type="submit"
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 hover:brightness-105 text-white text-sm font-bold shadow-[0_4px_14px_rgba(245,158,11,0.32)] transition-all cursor-pointer whitespace-nowrap"
          >
            Save Stock Entry
          </button>
        </div>
      </form>
    </section>
  );
}
