import { FormEvent, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { FishCategory, FishItem, FISH_CATEGORIES } from '../types';
import { fmtINR, fmtKg, getStockStatus } from '../lib/repository';
import { ConfirmModal } from './ConfirmModal';

interface FishManageTabProps {
  fishes: FishItem[];
  onSaveFish: (payload: {
    id?: string;
    nameEn: string;
    nameMl: string;
    category: FishCategory;
    rate: number;
    threshold: number;
    stock: number;
  }) => void;
  onDeleteFish: (fishId: string) => void;
}

export function FishManageTab({ fishes, onSaveFish, onDeleteFish }: FishManageTabProps) {
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState<string | undefined>(undefined);
  const [nameEn, setNameEn] = useState('');
  const [nameMl, setNameMl] = useState('');
  const [category, setCategory] = useState<FishCategory>('Meat Fish');
  const [rate, setRate] = useState('');
  const [threshold, setThreshold] = useState('10');
  const [stock, setStock] = useState('0');
  const [pendingDelete, setPendingDelete] = useState<FishItem | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return fishes.filter(
      (f) =>
        !q ||
        f.nameEn.toLowerCase().includes(q) ||
        f.nameMl.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q),
    );
  }, [fishes, query]);

  const openAdd = () => {
    setEditId(undefined);
    setNameEn('');
    setNameMl('');
    setCategory('Meat Fish');
    setRate('');
    setThreshold('10');
    setStock('0');
    setModalOpen(true);
  };

  const openEdit = (fish: FishItem) => {
    setEditId(fish.id);
    setNameEn(fish.nameEn);
    setNameMl(fish.nameMl);
    setCategory(fish.category);
    setRate(String(fish.rate));
    setThreshold(String(fish.threshold));
    setStock(String(fish.stock));
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim() || !nameMl.trim()) return;
    onSaveFish({
      id: editId,
      nameEn: nameEn.trim(),
      nameMl: nameMl.trim(),
      category,
      rate: parseFloat(rate) || 0,
      threshold: parseFloat(threshold) || 0,
      stock: Math.round((parseFloat(stock) || 0) * 100) / 100,
    });
    setModalOpen(false);
  };

  return (
    <section className="liquid-glass rounded-3xl p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
        <h3 className="text-base font-bold text-neutral-900">Manage Fish Varieties &amp; Categories</h3>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:flex-none sm:w-60">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search fish..."
              aria-label="Search fish catalog"
              className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-full bg-white/85 border border-neutral-900/10 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/15 outline-none text-sm"
            />
          </div>
          <button
            type="button"
            onClick={openAdd}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 hover:brightness-105 text-white text-sm font-semibold inline-flex items-center gap-1.5 shadow-[0_4px_12px_rgba(245,158,11,0.3)] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Fish Variety
          </button>
        </div>
      </div>

      <div className="overflow-x-auto -mx-2 px-2">
        <table className="w-full min-w-[680px] border-collapse">
          <thead>
            <tr className="border-b border-neutral-900/10 text-left text-xs font-semibold text-neutral-500">
              <th className="py-3 px-3">English &amp; Malayalam Name</th>
              <th className="py-3 px-3">Category</th>
              <th className="py-3 px-3 text-right">Default Rate</th>
              <th className="py-3 px-3 text-right">Low Threshold</th>
              <th className="py-3 px-3 text-right">Current Stock</th>
              <th className="py-3 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-900/6 text-sm">
            {fishes.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-14 text-center">
                  <p className="text-sm font-bold text-neutral-900">No fish varieties added yet.</p>
                  <p className="text-xs text-neutral-500 mt-1">
                    Click below to add your first variety with English &amp; Malayalam names.
                  </p>
                  <button
                    type="button"
                    onClick={openAdd}
                    className="mt-4 min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 hover:brightness-105 text-white text-sm font-semibold inline-flex items-center gap-1.5 shadow-[0_4px_12px_rgba(245,158,11,0.3)] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Add First Fish Variety
                  </button>
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-neutral-500">
                  No fish varieties match your search.
                </td>
              </tr>
            ) : (
              filtered.map((f) => {
                const st = getStockStatus(f);
                return (
                  <tr key={f.id} className="hover:bg-amber-500/4 transition-colors">
                    <td className="py-3 px-3">
                      <div className="font-bold text-neutral-900">{f.nameEn}</div>
                      <div className="text-xs font-semibold text-amber-600 mt-0.5">{f.nameMl}</div>
                    </td>
                    <td className="py-3 px-3 text-neutral-700 font-medium">{f.category}</td>
                    <td className="py-3 px-3 text-right font-mono-num font-semibold text-neutral-900">
                      {fmtINR(f.rate)}
                      <span className="text-xs font-normal text-neutral-400">/kg</span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num text-neutral-600">
                      {fmtKg(f.threshold)} kg
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="font-mono-num font-bold text-neutral-900">{fmtKg(f.stock)} kg</div>
                      <div className={`text-xs font-semibold ${st.textClass}`}>{st.label}</div>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(f)}
                          aria-label={`Edit ${f.nameEn}`}
                          className="min-h-[34px] px-3 py-1 rounded-lg border border-amber-500/25 bg-white/85 hover:bg-white text-xs font-semibold text-neutral-800 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(f)}
                          aria-label={`Delete ${f.nameEn}`}
                          className="min-h-[34px] px-3 py-1 rounded-lg border border-red-500/20 bg-red-500/8 hover:bg-red-600 text-xs font-semibold text-red-700 hover:text-white inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/35 backdrop-blur-md p-4 animate-overlay"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="liquid-glass-strong animate-modal relative w-full max-w-[490px] rounded-3xl p-6 max-h-[92vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label="Close fish variety modal"
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-neutral-900/5 hover:bg-neutral-900/10 text-neutral-700 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-base font-bold text-neutral-900 mb-4 pr-8">
              {editId ? 'Edit Fish Variety' : 'Add Fish Variety'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label htmlFor="fish-name-en" className="block text-xs font-semibold text-neutral-600 mb-1">
                  English Name *
                </label>
                <input
                  id="fish-name-en"
                  type="text"
                  required
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder="e.g. Seer Fish (King Fish)"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white/90 border border-neutral-900/12 focus:border-amber-500 focus:ring-3 focus:ring-amber-500/15 outline-none text-sm"
                />
              </div>

              <div>
                <label htmlFor="fish-name-ml" className="block text-xs font-semibold text-neutral-600 mb-1">
                  Malayalam Name *
                </label>
                <input
                  id="fish-name-ml"
                  type="text"
                  required
                  value={nameMl}
                  onChange={(e) => setNameMl(e.target.value)}
                  placeholder="e.g. നെയ്മീൻ"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white/90 border border-neutral-900/12 focus:border-amber-500 focus:ring-3 focus:ring-amber-500/15 outline-none text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="fish-cat" className="block text-xs font-semibold text-neutral-600 mb-1">
                    Category *
                  </label>
                  <select
                    id="fish-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as FishCategory)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white/90 border border-neutral-900/12 focus:border-amber-500 focus:ring-3 focus:ring-amber-500/15 outline-none text-sm"
                  >
                    {FISH_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="fish-rate" className="block text-xs font-semibold text-neutral-600 mb-1">
                    Default Rate (₹/kg) *
                  </label>
                  <input
                    id="fish-rate"
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={rate}
                    onChange={(e) => setRate(e.target.value)}
                    placeholder="e.g. 680"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white/90 border border-neutral-900/12 focus:border-amber-500 focus:ring-3 focus:ring-amber-500/15 outline-none text-sm font-mono-num"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="fish-threshold" className="block text-xs font-semibold text-neutral-600 mb-1">
                    Low-Stock Threshold (kg) *
                  </label>
                  <input
                    id="fish-threshold"
                    type="number"
                    min="0"
                    step="0.5"
                    required
                    value={threshold}
                    onChange={(e) => setThreshold(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white/90 border border-neutral-900/12 focus:border-amber-500 focus:ring-3 focus:ring-amber-500/15 outline-none text-sm font-mono-num"
                  />
                </div>

                <div>
                  <label htmlFor="fish-stock" className="block text-xs font-semibold text-neutral-600 mb-1">
                    {editId ? 'Current Stock (kg) *' : 'Opening Stock (kg) *'}
                  </label>
                  <input
                    id="fish-stock"
                    type="number"
                    min="0"
                    step="0.1"
                    required
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white/90 border border-neutral-900/12 focus:border-amber-500 focus:ring-3 focus:ring-amber-500/15 outline-none text-sm font-mono-num"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-amber-500/25 bg-white/85 hover:bg-white text-sm font-semibold text-neutral-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-5 py-2 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 hover:brightness-105 text-white text-sm font-semibold shadow-[0_4px_12px_rgba(245,158,11,0.3)] cursor-pointer"
                >
                  Save Variety
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="Delete Fish Variety"
        message={
          pendingDelete
            ? `Are you sure you want to delete "${pendingDelete.nameEn} (${pendingDelete.nameMl})"? Existing logs referencing it will show as Archived.`
            : ''
        }
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            onDeleteFish(pendingDelete.id);
            setPendingDelete(null);
          }
        }}
      />
    </section>
  );
}
