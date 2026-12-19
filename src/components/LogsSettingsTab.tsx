import { FormEvent, useMemo, useState } from 'react';
import { Download, Search, Trash2 } from 'lucide-react';
import { FishItem, STOCK_SOURCES, StockLog } from '../types';
import { exportLogsToCSV, fmtINR, fmtKg } from '../lib/repository';
import { ConfirmModal } from './ConfirmModal';

interface LogsSettingsTabProps {
  fishes: FishItem[];
  logs: StockLog[];
  currentPin: string;
  onDeleteLog: (logId: string) => void;
  onChangePin: (newPin: string) => void;
  onResetAllData: () => void;
  onNotify: (text: string, tone?: 'amber' | 'green' | 'red') => void;
}

export function LogsSettingsTab({
  fishes,
  logs,
  currentPin,
  onDeleteLog,
  onChangePin,
  onResetAllData,
  onNotify,
}: LogsSettingsTabProps) {
  const [filterDate, setFilterDate] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'in' | 'out'>('all');
  const [filterSource, setFilterSource] = useState('all');
  const [filterQuery, setFilterQuery] = useState('');

  const [pinCurrent, setPinCurrent] = useState('');
  const [pinNew, setPinNew] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');

  const [pendingDeleteLog, setPendingDeleteLog] = useState<StockLog | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const fishMap = useMemo(() => new Map(fishes.map((f) => [f.id, f])), [fishes]);

  const filteredLogs = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    return [...logs]
      .filter((l) => {
        if (filterDate && l.date !== filterDate) return false;
        if (filterType !== 'all' && l.type !== filterType) return false;
        if (filterSource !== 'all' && l.source !== filterSource) return false;
        if (q) {
          const fish = fishMap.get(l.fishId);
          const fishText = fish ? `${fish.nameEn} ${fish.nameMl}`.toLowerCase() : '';
          const noteText = (l.notes || '').toLowerCase();
          if (!fishText.includes(q) && !noteText.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [logs, filterDate, filterType, filterSource, filterQuery, fishMap]);

  const clearFilters = () => {
    setFilterDate('');
    setFilterType('all');
    setFilterSource('all');
    setFilterQuery('');
  };

  const handleExport = () => {
    if (filteredLogs.length === 0) {
      onNotify('No logs to export', 'red');
      return;
    }
    exportLogsToCSV(filteredLogs, fishes);
    onNotify('CSV report downloaded', 'green');
  };

  const handlePinSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (pinCurrent.trim() !== currentPin) {
      onNotify('Current PIN is incorrect', 'red');
      return;
    }
    if (!/^\d{4}$/.test(pinNew.trim())) {
      onNotify('New PIN must be 4 digits', 'red');
      return;
    }
    if (pinNew.trim() !== pinConfirm.trim()) {
      onNotify('New PINs do not match', 'red');
      return;
    }
    onChangePin(pinNew.trim());
    setPinCurrent('');
    setPinNew('');
    setPinConfirm('');
  };

  const deleteLogFish = pendingDeleteLog ? fishMap.get(pendingDeleteLog.fishId) : undefined;

  return (
    <div className="space-y-5">
      {/* Logs Panel */}
      <section className="liquid-glass rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <h3 className="text-base font-bold text-neutral-900">Daily Stock History Log</h3>
          <button
            type="button"
            onClick={handleExport}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Download CSV
          </button>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
          <div>
            <label htmlFor="log-date" className="block text-xs font-semibold text-neutral-600 mb-1">
              Filter Date
            </label>
            <input
              id="log-date"
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-white/85 border border-neutral-900/12 focus:border-amber-500 outline-none text-sm font-mono-num"
            />
          </div>

          <div>
            <label htmlFor="log-type" className="block text-xs font-semibold text-neutral-600 mb-1">
              Movement Type
            </label>
            <select
              id="log-type"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as 'all' | 'in' | 'out')}
              className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-white/85 border border-neutral-900/12 focus:border-amber-500 outline-none text-sm"
            >
              <option value="all">All (Keriyathu &amp; Irangiyathu)</option>
              <option value="in">Keriyathu (Stock In)</option>
              <option value="out">Irangiyathu (Stock Out)</option>
            </select>
          </div>

          <div>
            <label htmlFor="log-source" className="block text-xs font-semibold text-neutral-600 mb-1">
              Branch / Source
            </label>
            <select
              id="log-source"
              value={filterSource}
              onChange={(e) => setFilterSource(e.target.value)}
              className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-white/85 border border-neutral-900/12 focus:border-amber-500 outline-none text-sm"
            >
              <option value="all">All Sources</option>
              {STOCK_SOURCES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 mb-4">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Search fish or notes..."
              aria-label="Search stock logs"
              className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-full bg-white/85 border border-neutral-900/10 focus:border-amber-500 outline-none text-sm"
            />
          </div>

          <button
            type="button"
            onClick={clearFilters}
            className="min-h-[36px] px-3.5 py-1.5 rounded-lg border border-amber-500/25 bg-white/80 hover:bg-white text-xs font-semibold text-neutral-700 cursor-pointer whitespace-nowrap"
          >
            Clear Filters
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto -mx-2 px-2">
          <table className="w-full min-w-[780px] border-collapse">
            <thead>
              <tr className="border-b border-neutral-900/10 text-left text-xs font-semibold text-neutral-500">
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3">Fish</th>
                <th className="py-3 px-3 text-right">Qty (kg)</th>
                <th className="py-3 px-3 text-right">Rate / Value</th>
                <th className="py-3 px-3">Branch / Source</th>
                <th className="py-3 px-3">Notes</th>
                <th className="py-3 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-900/6 text-sm">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-neutral-500">
                    No stock logs recorded yet. Entries will appear here as you add or reduce stock.
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-neutral-500">
                    No stock logs match the current filters.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((l) => {
                  const fish = fishMap.get(l.fishId);
                  const isIn = l.type === 'in';
                  return (
                    <tr key={l.id} className="hover:bg-amber-500/4 transition-colors">
                      <td className="py-3 px-3 font-mono-num text-xs font-semibold text-neutral-700 whitespace-nowrap">
                        {l.date}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`text-xs font-bold ${
                            isIn ? 'text-amber-700' : 'text-neutral-800'
                          }`}
                        >
                          {isIn ? 'Keriyathu (IN)' : 'Irangiyathu (OUT)'}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        {fish ? (
                          <div>
                            <div className="font-bold text-neutral-900">{fish.nameEn}</div>
                            <div className="text-xs font-semibold text-amber-600">{fish.nameMl}</div>
                          </div>
                        ) : (
                          <span className="text-xs text-neutral-400">Archived Fish</span>
                        )}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-mono-num font-bold whitespace-nowrap ${
                          isIn ? 'text-amber-700' : 'text-neutral-900'
                        }`}
                      >
                        {isIn ? '+' : '-'}
                        {fmtKg(l.qty)} kg
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="font-mono-num text-xs font-semibold text-neutral-800">
                          {fmtINR(l.rate)}/kg
                        </div>
                        <div className="font-mono-num text-xs text-neutral-500">
                          {fmtINR(l.qty * l.rate)}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-neutral-700 text-xs font-medium">{l.source}</td>
                      <td className="py-3 px-3 text-neutral-500 text-xs max-w-[180px] truncate" title={l.notes}>
                        {l.notes || '—'}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => setPendingDeleteLog(l)}
                          aria-label="Delete stock log entry"
                          className="min-h-[34px] px-3 py-1 rounded-lg border border-red-500/20 bg-red-500/8 hover:bg-red-600 text-xs font-semibold text-red-700 hover:text-white inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Settings Panel */}
      <section className="liquid-glass rounded-3xl p-5 sm:p-6">
        <h3 className="text-base font-bold text-neutral-900 mb-4">Security &amp; Data Settings</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 divide-y md:divide-y-0 md:divide-x divide-neutral-900/10">
          {/* Change Admin PIN */}
          <form onSubmit={handlePinSubmit} className="space-y-3 md:pr-6">
            <h4 className="text-sm font-bold text-neutral-800">Change Admin PIN</h4>
            <div>
              <label htmlFor="pin-current" className="block text-xs font-semibold text-neutral-600 mb-1">
                Current PIN
              </label>
              <input
                id="pin-current"
                type="password"
                inputMode="numeric"
                maxLength={4}
                pattern="\d{4}"
                required
                value={pinCurrent}
                onChange={(e) => setPinCurrent(e.target.value)}
                placeholder="••••"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white/85 border border-neutral-900/12 focus:border-amber-500 outline-none text-sm font-mono-num"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="pin-new" className="block text-xs font-semibold text-neutral-600 mb-1">
                  New 4-Digit PIN
                </label>
                <input
                  id="pin-new"
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  pattern="\d{4}"
                  required
                  value={pinNew}
                  onChange={(e) => setPinNew(e.target.value)}
                  placeholder="••••"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white/85 border border-neutral-900/12 focus:border-amber-500 outline-none text-sm font-mono-num"
                />
              </div>
              <div>
                <label htmlFor="pin-confirm" className="block text-xs font-semibold text-neutral-600 mb-1">
                  Confirm New PIN
                </label>
                <input
                  id="pin-confirm"
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  pattern="\d{4}"
                  required
                  value={pinConfirm}
                  onChange={(e) => setPinConfirm(e.target.value)}
                  placeholder="••••"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white/85 border border-neutral-900/12 focus:border-amber-500 outline-none text-sm font-mono-num"
                />
              </div>
            </div>
            <button
              type="submit"
              className="min-h-[42px] px-5 py-2 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 hover:brightness-105 text-white text-sm font-semibold shadow-[0_4px_12px_rgba(245,158,11,0.3)] cursor-pointer"
            >
              Update Admin PIN
            </button>
          </form>

          {/* Local Storage Info & Reset */}
          <div className="pt-6 md:pt-0 md:pl-6 flex flex-col justify-between gap-4">
            <div>
              <h4 className="text-sm font-bold text-neutral-800">Local Storage &amp; Cloud Sync</h4>
              <p className="text-sm text-neutral-600 mt-1.5 leading-relaxed">
                All fish varieties, daily Keriyathu and Irangiyathu logs, and your Admin PIN are saved locally in your browser so everything works immediately offline. The storage repository is structured cleanly for connecting Firebase Firestore later.
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-red-500/25 bg-red-500/8 hover:bg-red-600 text-xs font-semibold text-red-700 hover:text-white transition-colors cursor-pointer"
              >
                Reset All Data
              </button>
            </div>
          </div>
        </div>
      </section>

      <ConfirmModal
        open={Boolean(pendingDeleteLog)}
        title="Delete Stock Log"
        message={
          pendingDeleteLog
            ? `Delete this ${
                pendingDeleteLog.type === 'in' ? 'Keriyathu' : 'Irangiyathu'
              } entry (${fmtKg(pendingDeleteLog.qty)} kg of ${
                deleteLogFish ? deleteLogFish.nameEn : 'this item'
              } on ${pendingDeleteLog.date})? Its effect on current stock balance will be reversed automatically.`
            : ''
        }
        onCancel={() => setPendingDeleteLog(null)}
        onConfirm={() => {
          if (pendingDeleteLog) {
            onDeleteLog(pendingDeleteLog.id);
            setPendingDeleteLog(null);
          }
        }}
      />

      <ConfirmModal
        open={confirmResetOpen}
        title="Reset All Data"
        message="This will permanently clear all fish varieties, clear all stock logs, and reset the Admin PIN to default (1234). Continue?"
        confirmLabel="Reset All Data"
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          onResetAllData();
          setConfirmResetOpen(false);
        }}
      />
    </div>
  );
}
