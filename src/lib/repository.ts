import { AppDatabase, FishItem, StockLog } from '../types';

const STORAGE_KEY = 'fisherman_seafoods_stock_v2';

export function getLocalDateStr(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createEmptyData(): AppDatabase {
  return { pin: '1234', fishes: [], logs: [] };
}

/**
 * Clean storage adapter backed by localStorage now.
 * Replace load/save/reset implementations with Firebase Firestore calls to sync across devices.
 */
export const DataRepository = {
  load(): AppDatabase {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const empty = createEmptyData();
        this.save(empty);
        return empty;
      }
      const parsed = JSON.parse(raw) as Partial<AppDatabase>;
      if (!Array.isArray(parsed.fishes) || !Array.isArray(parsed.logs) || typeof parsed.pin !== 'string') {
        const empty = createEmptyData();
        this.save(empty);
        return empty;
      }
      return { pin: parsed.pin, fishes: parsed.fishes, logs: parsed.logs };
    } catch {
      const empty = createEmptyData();
      this.save(empty);
      return empty;
    }
  },
  save(data: AppDatabase): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  },
  reset(): AppDatabase {
    const empty = createEmptyData();
    this.save(empty);
    return empty;
  },
};

export function fmtKg(val: number): string {
  const n = Number(val) || 0;
  return Number.isInteger(n) ? n.toString() : n.toFixed(1);
}

export function fmtINR(val: number): string {
  return '₹' + Math.round(Number(val) || 0).toLocaleString('en-IN');
}

export function getStockStatus(fish: FishItem): {
  label: 'In Stock' | 'Low Stock' | 'Out of Stock';
  tone: 'in' | 'low' | 'out';
  textClass: string;
} {
  if (fish.stock <= 0) {
    return { label: 'Out of Stock', tone: 'out', textClass: 'text-red-700' };
  }
  if (fish.stock <= fish.threshold) {
    return { label: 'Low Stock', tone: 'low', textClass: 'text-amber-700' };
  }
  return { label: 'In Stock', tone: 'in', textClass: 'text-emerald-700' };
}

export function exportLogsToCSV(logs: StockLog[], fishes: FishItem[]): void {
  const fishMap = new Map(fishes.map((f) => [f.id, f]));
  const headers = [
    'Date',
    'Type',
    'English Name',
    'Malayalam Name',
    'Category',
    'Quantity (kg)',
    'Rate (INR/kg)',
    'Total Value (INR)',
    'Branch/Source',
    'Notes',
  ];

  const rows = logs.map((l) => {
    const fish = fishMap.get(l.fishId);
    return [
      l.date,
      l.type === 'in' ? 'Keriyathu (Stock In)' : 'Irangiyathu (Stock Out)',
      fish ? fish.nameEn : 'Archived',
      fish ? fish.nameMl : '',
      fish ? fish.category : '',
      l.qty,
      l.rate,
      Math.round(l.qty * l.rate),
      l.source,
      l.notes || '',
    ]
      .map((val) => `"${String(val).replace(/"/g, '""')}"`)
      .join(',');
  });

  // UTF-8 BOM ensures Malayalam text opens accurately in Excel
  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `fisherman-seafoods-stock-report-${getLocalDateStr()}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
