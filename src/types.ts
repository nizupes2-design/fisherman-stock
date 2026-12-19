export type FishCategory = 'Meat Fish' | 'Normal Fish' | 'Shellfish';

export type MovementType = 'in' | 'out';

export type AppMode = 'public' | 'admin';

export type AdminTab = 'dashboard' | 'entry' | 'fish' | 'logs';

export type ChartRange = 'daily' | 'weekly' | 'monthly' | 'yearly';

export const FISH_CATEGORIES: FishCategory[] = ['Meat Fish', 'Normal Fish', 'Shellfish'];

export const STOCK_SOURCES = [
  'Main Godown',
  'Harbour Purchase',
  'Ashok Leyland DOST Load',
  'Branch 1',
  'Branch 2',
] as const;

export type StockSource = (typeof STOCK_SOURCES)[number] | string;

export interface FishItem {
  id: string;
  nameEn: string;
  nameMl: string;
  category: FishCategory;
  rate: number;
  threshold: number;
  stock: number;
}

export interface StockLog {
  id: string;
  date: string; // YYYY-MM-DD (local timezone)
  type: MovementType;
  fishId: string;
  qty: number;
  rate: number;
  source: string;
  notes: string;
}

export interface AppDatabase {
  pin: string;
  fishes: FishItem[];
  logs: StockLog[];
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'amber' | 'green' | 'red';
}

export const BRAND_LOGO_URL = '/assets/aistudio/WhatsApp_Image_2026-12-14_at_8.18.07_PM_e555688f.jpeg';
