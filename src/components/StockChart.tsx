import { useEffect, useRef, useState } from 'react';
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { BarChart3 } from 'lucide-react';
import { ChartRange, FishCategory, FISH_CATEGORIES, FishItem, StockLog } from '../types';
import { fmtKg, getLocalDateStr } from '../lib/repository';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

interface StockChartProps {
  fishes: FishItem[];
  logs: StockLog[];
}

function sumLogs(logs: StockLog[], predicate: (l: StockLog) => boolean): number {
  return Math.round(logs.filter(predicate).reduce((s, l) => s + Number(l.qty), 0) * 10) / 10;
}

export function StockChart({ fishes, logs }: StockChartProps) {
  const [range, setRange] = useState<ChartRange>('daily');
  const [categoryFilter, setCategoryFilter] = useState<'All' | FishCategory>('All');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const validFishIds = new Set(
      fishes.filter((f) => categoryFilter === 'All' || f.category === categoryFilter).map((f) => f.id),
    );
    const filteredLogs = logs.filter((l) => validFishIds.has(l.fishId));

    const labels: string[] = [];
    const inSeries: number[] = [];
    const outSeries: number[] = [];
    const now = new Date();

    if (range === 'daily') {
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const dateStr = getLocalDateStr(d);
        labels.push(d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }));
        inSeries.push(sumLogs(filteredLogs, (l) => l.date === dateStr && l.type === 'in'));
        outSeries.push(sumLogs(filteredLogs, (l) => l.date === dateStr && l.type === 'out'));
      }
    } else if (range === 'weekly') {
      for (let w = 3; w >= 0; w--) {
        const end = new Date(now);
        end.setDate(end.getDate() - w * 7);
        const start = new Date(end);
        start.setDate(start.getDate() - 6);
        const startStr = getLocalDateStr(start);
        const endStr = getLocalDateStr(end);
        labels.push(
          w === 0
            ? 'This Week'
            : `${start.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}`,
        );
        inSeries.push(
          sumLogs(filteredLogs, (l) => l.date >= startStr && l.date <= endStr && l.type === 'in'),
        );
        outSeries.push(
          sumLogs(filteredLogs, (l) => l.date >= startStr && l.date <= endStr && l.type === 'out'),
        );
      }
    } else if (range === 'monthly') {
      for (let m = 5; m >= 0; m--) {
        const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
        const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        labels.push(d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }));
        inSeries.push(sumLogs(filteredLogs, (l) => l.date.startsWith(prefix) && l.type === 'in'));
        outSeries.push(sumLogs(filteredLogs, (l) => l.date.startsWith(prefix) && l.type === 'out'));
      }
    } else {
      for (let y = 2; y >= 0; y--) {
        const yearStr = String(now.getFullYear() - y);
        labels.push(yearStr);
        inSeries.push(sumLogs(filteredLogs, (l) => l.date.startsWith(yearStr) && l.type === 'in'));
        outSeries.push(sumLogs(filteredLogs, (l) => l.date.startsWith(yearStr) && l.type === 'out'));
      }
    }

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    chartRef.current = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Keriyathu (Stock In kg)',
            data: inSeries,
            backgroundColor: 'rgba(245, 158, 11, 0.9)',
            borderColor: '#D97706',
            borderWidth: 1,
            borderRadius: 8,
            barPercentage: 0.72,
          },
          {
            label: 'Irangiyathu (Stock Out kg)',
            data: outSeries,
            backgroundColor: 'rgba(17, 24, 39, 0.85)',
            borderColor: '#111827',
            borderWidth: 1,
            borderRadius: 8,
            barPercentage: 0.72,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: {
              usePointStyle: true,
              pointStyle: 'circle',
              boxWidth: 8,
              boxHeight: 8,
              padding: 16,
              font: { family: 'Plus Jakarta Sans, sans-serif', size: 12, weight: 'bold' },
              color: '#111827',
            },
          },
          tooltip: {
            backgroundColor: 'rgba(17, 24, 39, 0.94)',
            padding: 11,
            cornerRadius: 10,
            titleFont: { family: 'Plus Jakarta Sans, sans-serif', size: 12, weight: 'bold' },
            bodyFont: { family: 'JetBrains Mono, monospace', size: 12 },
            callbacks: {
              label: (context) => ` ${context.dataset.label}: ${fmtKg(Number(context.parsed.y))} kg`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: '#4B5563',
              font: { family: 'Plus Jakarta Sans, sans-serif', size: 11, weight: 'bold' },
            },
          },
          y: {
            beginAtZero: true,
            suggestedMax: inSeries.every((v) => v === 0) && outSeries.every((v) => v === 0) ? 10 : undefined,
            grid: { color: 'rgba(17, 24, 39, 0.06)' },
            border: { display: false },
            ticks: {
              color: '#6B7280',
              font: { family: 'JetBrains Mono, monospace', size: 11 },
              callback: (v) => `${v} kg`,
            },
          },
        },
      },
    });

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [fishes, logs, range, categoryFilter]);

  const timeTabs: Array<{ id: ChartRange; label: string }> = [
    { id: 'daily', label: 'Daily (7D)' },
    { id: 'weekly', label: 'Weekly (4W)' },
    { id: 'monthly', label: 'Monthly (6M)' },
    { id: 'yearly', label: 'Yearly (3Y)' },
  ];

  return (
    <section className="liquid-glass rounded-3xl p-5 sm:p-6">
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 mb-5">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="w-5 h-5 text-amber-500 shrink-0" />
          <h3 className="text-base font-bold text-neutral-900">
            Stock Flow Analytics (Keriyathu vs Irangiyathu)
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar" role="tablist" aria-label="Chart timeframe">
            {timeTabs.map((t) => {
              const active = range === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setRange(t.id)}
                  className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    active
                      ? 'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-[0_3px_10px_rgba(245,158,11,0.3)]'
                      : 'bg-white/75 border border-amber-500/20 text-neutral-700 hover:border-amber-500/50'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'All' | FishCategory)}
            aria-label="Filter analytics by category"
            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white/85 border border-neutral-900/12 text-xs font-semibold text-neutral-800 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/15 cursor-pointer"
          >
            <option value="All">All Categories</option>
            {FISH_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="relative h-[300px] sm:h-[320px] w-full">
        <canvas ref={canvasRef} aria-label="Stock In versus Stock Out bar chart" />
      </div>
    </section>
  );
}
