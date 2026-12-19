/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useState } from 'react';
import {
  Eye,
  FileSpreadsheet,
  Fish,
  LayoutDashboard,
  Lock,
  LogOut,
  Plus,
} from 'lucide-react';
import {
  AdminTab,
  AppDatabase,
  AppMode,
  FishCategory,
  MovementType,
  ToastMessage,
} from './types';
import { DataRepository, fmtKg, getLocalDateStr } from './lib/repository';
import { BrandLogo } from './components/BrandLogo';
import { PinModal } from './components/PinModal';
import { PublicView } from './components/PublicView';
import { AdminDashboard } from './components/AdminDashboard';
import { StockEntryTab } from './components/StockEntryTab';
import { FishManageTab } from './components/FishManageTab';
import { LogsSettingsTab } from './components/LogsSettingsTab';

export default function App() {
  const [db, setDb] = useState<AppDatabase>(() => DataRepository.load());
  const [mode, setMode] = useState<AppMode>('public');
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [adminTab, setAdminTab] = useState<AdminTab>('dashboard');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'amber') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2700);
  }, []);

  const persistDb = useCallback((updater: (prev: AppDatabase) => AppDatabase) => {
    setDb((prev) => {
      const next = updater(prev);
      DataRepository.save(next);
      return next;
    });
  }, []);

  const switchMode = (target: AppMode) => {
    if (target === 'admin' && !adminUnlocked) {
      setPinModalOpen(true);
      return;
    }
    setMode(target);
  };

  const handleUnlock = () => {
    setAdminUnlocked(true);
    setPinModalOpen(false);
    setMode('admin');
    notify('Admin unlocked', 'green');
  };

  const handleLock = () => {
    setAdminUnlocked(false);
    setMode('public');
    notify('Admin Panel locked', 'amber');
  };

  const applyStockMovement = (payload: {
    fishId: string;
    date?: string;
    type: MovementType;
    qty: number;
    rate?: number;
    source: string;
    notes: string;
  }): boolean => {
    const fish = db.fishes.find((f) => f.id === payload.fishId);
    if (!fish || !(payload.qty > 0)) return false;

    if (payload.type === 'out' && payload.qty > fish.stock) {
      notify(`Insufficient stock. ${fish.nameEn} has ${fmtKg(fish.stock)} kg available.`, 'red');
      return false;
    }

    const appliedRate = payload.rate ?? fish.rate;
    const appliedDate = payload.date || getLocalDateStr();

    persistDb((prev) => {
      const updatedFishes = prev.fishes.map((f) =>
        f.id === payload.fishId
          ? {
              ...f,
              stock: Math.round((f.stock + (payload.type === 'in' ? payload.qty : -payload.qty)) * 100) / 100,
            }
          : f,
      );
      const newLog = {
        id: 'l_' + Date.now(),
        date: appliedDate,
        type: payload.type,
        fishId: payload.fishId,
        qty: payload.qty,
        rate: appliedRate,
        source: payload.source,
        notes: payload.notes,
      };
      return {
        ...prev,
        fishes: updatedFishes,
        logs: [newLog, ...prev.logs],
      };
    });

    notify(
      `${payload.type === 'in' ? 'Keriyathu' : 'Irangiyathu'} saved (${fmtKg(payload.qty)} kg of ${fish.nameEn})`,
      'green',
    );
    return true;
  };

  const handleSaveFish = (payload: {
    id?: string;
    nameEn: string;
    nameMl: string;
    category: FishCategory;
    rate: number;
    threshold: number;
    stock: number;
  }) => {
    if (payload.id) {
      persistDb((prev) => ({
        ...prev,
        fishes: prev.fishes.map((f) =>
          f.id === payload.id
            ? {
                ...f,
                nameEn: payload.nameEn,
                nameMl: payload.nameMl,
                category: payload.category,
                rate: payload.rate,
                threshold: payload.threshold,
                stock: payload.stock,
              }
            : f,
        ),
      }));
      notify(`Updated ${payload.nameEn}`, 'green');
    } else {
      const newId = 'f_' + Date.now();
      persistDb((prev) => {
        const nextFishes = [
          ...prev.fishes,
          {
            id: newId,
            nameEn: payload.nameEn,
            nameMl: payload.nameMl,
            category: payload.category,
            rate: payload.rate,
            threshold: payload.threshold,
            stock: payload.stock,
          },
        ];
        const nextLogs =
          payload.stock > 0
            ? [
                {
                  id: 'l_' + Date.now(),
                  date: getLocalDateStr(),
                  type: 'in' as MovementType,
                  fishId: newId,
                  qty: payload.stock,
                  rate: payload.rate,
                  source: 'Main Godown',
                  notes: 'Opening stock on creation',
                },
                ...prev.logs,
              ]
            : prev.logs;
        return { ...prev, fishes: nextFishes, logs: nextLogs };
      });
      notify(`Added ${payload.nameEn}`, 'green');
    }
  };

  const handleDeleteFish = (fishId: string) => {
    const target = db.fishes.find((f) => f.id === fishId);
    persistDb((prev) => ({
      ...prev,
      fishes: prev.fishes.filter((f) => f.id !== fishId),
    }));
    notify(`Deleted ${target ? target.nameEn : 'variety'}`, 'amber');
  };

  const handleDeleteLog = (logId: string) => {
    const targetLog = db.logs.find((l) => l.id === logId);
    if (!targetLog) return;

    persistDb((prev) => {
      const delta = targetLog.type === 'in' ? -Number(targetLog.qty) : Number(targetLog.qty);
      return {
        ...prev,
        fishes: prev.fishes.map((f) =>
          f.id === targetLog.fishId
            ? { ...f, stock: Math.max(0, Math.round((f.stock + delta) * 100) / 100) }
            : f,
        ),
        logs: prev.logs.filter((l) => l.id !== logId),
      };
    });
    notify('Log deleted and stock balance reversed', 'green');
  };

  const handleChangePin = (newPin: string) => {
    persistDb((prev) => ({ ...prev, pin: newPin }));
    notify('Admin PIN updated successfully', 'green');
  };

  const handleResetAllData = () => {
    const fresh = DataRepository.reset();
    setDb(fresh);
    notify('All data cleared and PIN reset to 1234', 'amber');
  };

  const adminTabs: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'entry', label: 'Stock Entry', icon: Plus },
    { id: 'fish', label: 'Fish & Categories', icon: Fish },
    { id: 'logs', label: 'Logs & Settings', icon: FileSpreadsheet },
  ];

  return (
    <div className="min-h-screen relative">
      {/* Ambient Liquid Glass Mesh Background */}
      <div className="ambient-mesh" aria-hidden="true">
        <div className="ambient-blob blob-top-right" />
        <div className="ambient-blob blob-bottom-left" />
        <div className="ambient-blob blob-center" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3.5 pb-16">
        {/* Sticky Top Navigation Bar (Compact single-row Liquid Glass) */}
        <header className="sticky top-3 z-40 liquid-glass-strong rounded-2xl sm:rounded-3xl px-3.5 sm:px-5 py-2.5 flex items-center justify-between gap-3 sm:gap-6 mb-5 sm:mb-6">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo size="sm" />
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold text-neutral-900 tracking-tight truncate">
                FISHERMAN SEA FOODS
              </h1>
              <p className="text-[0.68rem] sm:text-xs font-semibold text-amber-600 truncate">
                Daily Stock Control
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className="inline-flex items-center bg-white/75 border border-amber-500/25 rounded-full p-1"
              role="tablist"
              aria-label="Application mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'public'}
                onClick={() => switchMode('public')}
                className={`min-h-[36px] px-3 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                  mode === 'public'
                    ? 'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-[0_3px_10px_rgba(245,158,11,0.32)]'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span className="hidden sm:inline">Public View</span>
                <span className="sm:hidden">Public</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={mode === 'admin'}
                onClick={() => switchMode('admin')}
                className={`min-h-[36px] px-3 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                  mode === 'admin'
                    ? 'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-[0_3px_10px_rgba(245,158,11,0.32)]'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span className="hidden sm:inline">Admin Panel</span>
                <span className="sm:hidden">Admin</span>
              </button>
            </div>

            {adminUnlocked && mode === 'admin' && (
              <button
                type="button"
                onClick={handleLock}
                title="Lock Admin Panel"
                aria-label="Lock Admin Panel"
                className="min-h-[38px] px-3 py-1.5 rounded-full border border-red-500/25 bg-white/85 hover:bg-red-50 text-red-600 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Lock</span>
              </button>
            )}
          </div>
        </header>

        {/* Active View */}
        <main>
          {mode === 'public' ? (
            <PublicView fishes={db.fishes} />
          ) : (
            <div className="space-y-5">
              {/* Admin Tab Navigation */}
              <nav
                className="liquid-glass rounded-2xl p-1.5 flex items-center gap-1 overflow-x-auto no-scrollbar"
                role="tablist"
                aria-label="Admin sections"
              >
                {adminTabs.map(({ id, label, icon: Icon }) => {
                  const active = adminTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setAdminTab(id)}
                      className={`min-h-[40px] px-4 py-2 rounded-full text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                        active
                          ? 'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-[0_4px_14px_rgba(245,158,11,0.3)]'
                          : 'text-neutral-600 hover:text-neutral-900 hover:bg-amber-500/8'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {label}
                    </button>
                  );
                })}
              </nav>

              {adminTab === 'dashboard' && (
                <AdminDashboard
                  fishes={db.fishes}
                  logs={db.logs}
                  onQuickAdjust={applyStockMovement}
                  onGoToAddFish={() => setAdminTab('fish')}
                />
              )}

              {adminTab === 'entry' && (
                <StockEntryTab
                  fishes={db.fishes}
                  onSubmitEntry={applyStockMovement}
                  onGoToAddFish={() => setAdminTab('fish')}
                />
              )}

              {adminTab === 'fish' && (
                <FishManageTab
                  fishes={db.fishes}
                  onSaveFish={handleSaveFish}
                  onDeleteFish={handleDeleteFish}
                />
              )}

              {adminTab === 'logs' && (
                <LogsSettingsTab
                  fishes={db.fishes}
                  logs={db.logs}
                  currentPin={db.pin}
                  onDeleteLog={handleDeleteLog}
                  onChangePin={handleChangePin}
                  onResetAllData={handleResetAllData}
                  onNotify={notify}
                />
              )}
            </div>
          )}
        </main>
      </div>

      {/* Admin PIN Lock Modal */}
      <PinModal
        open={pinModalOpen}
        expectedPin={db.pin}
        onClose={() => setPinModalOpen(false)}
        onUnlock={handleUnlock}
      />

      {/* Toast Notifications */}
      <div
        className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 pointer-events-none"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="animate-toast bg-neutral-900/94 backdrop-blur-md text-white px-4 py-2.5 rounded-full text-sm font-medium shadow-[0_10px_28px_rgba(0,0,0,0.22)] whitespace-nowrap"
          >
            <span
              className={
                t.tone === 'green'
                  ? 'text-emerald-400 mr-2 font-bold'
                  : t.tone === 'red'
                    ? 'text-red-400 mr-2 font-bold'
                    : 'text-amber-400 mr-2 font-bold'
              }
            >
              {t.tone === 'green' ? '✓' : t.tone === 'red' ? '!' : '•'}
            </span>
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}
