import { notImplemented } from './notImplemented';
import type { CategoryId, ComparisonUnit, PurchaseBundle, PurchaseSource } from './types';

/**
 * 統計與報表（規格五、六、七）
 *
 * 全部從實際採買資料即時計算，不存快取、不使用模擬資料，
 * 所以修改或刪除採買後，所有報表自動同步（驗收 #12）。
 */

export interface PeriodSummary {
  total: number;
  bySource: Record<PurchaseSource, number>;
  purchaseCount: number;
  /** 平均每次採買金額（沒有採買時為 null，不顯示 0） */
  averagePerPurchase: number | null;
}

export interface MonthComparison {
  current: PeriodSummary;
  previous: PeriodSummary;
  /** 增減金額 */
  diff: number;
  /** 增減比例；上個月為 0 時為 null（避免除以 0） */
  diffRatio: number | null;
}

export interface CategoryBreakdown {
  /** 有明確價格的明細，依分類加總 */
  byCategory: Partial<Record<CategoryId, number>>;
  /** 整攤差額＋只有總價的攤位：只列入總額，不分類 */
  unallocated: number;
  /** byCategory 加總 + unallocated ＝ 期間總伙食費（測試會檢查） */
  total: number;
}

export interface TopItem {
  name: string;
  ingredientId: string | null;
  amount: number;
  count: number;
}

export interface MonthlyReport {
  month: string; // YYYY-MM
  summary: PeriodSummary;
  comparison: MonthComparison;
  categories: CategoryBreakdown;
  topItems: TopItem[];
}

export interface YearlyReport {
  year: string; // YYYY
  summary: PeriodSummary;
  /** 1–12 月，每月一筆（沒有採買的月份為 0） */
  months: { month: string; total: number; bySource: Record<PurchaseSource, number> }[];
  highestMonth: { month: string; total: number } | null;
  lowestMonth: { month: string; total: number } | null;
  sourceShare: Record<PurchaseSource, number>;
  topItems: TopItem[];
}

export interface PricePoint {
  date: string;
  source: PurchaseSource;
  purchaseId: string;
  itemId: string;
  /** 依比較基準換算後的單價 */
  price: number;
  /** 原始紀錄文字，例如「1 台斤 120 元」 */
  rawText: string;
}

export interface PriceHistory {
  ingredientId: string;
  basis: ComparisonUnit;
  points: PricePoint[]; // 依日期排序
  latest: PricePoint | null;
  min: PricePoint | null;
  max: PricePoint | null;
  average: number | null;
  bySource: Partial<Record<PurchaseSource, { average: number; count: number; latest: PricePoint }>>;
  /** 有採買紀錄但沒有個別價格（未納入統計）的次數，讓使用者知道為什麼少了點 */
  excludedCount: number;
}

export type PriceRange = '3m' | '6m' | '12m' | 'all';

export function summarizePeriod(_bundles: ReadonlyArray<PurchaseBundle>): PeriodSummary {
  return notImplemented('summarizePeriod', 'Phase 4');
}

export function compareMonths(_current: PeriodSummary, _previous: PeriodSummary): MonthComparison {
  return notImplemented('compareMonths', 'Phase 4');
}

export function breakdownByCategory(_bundles: ReadonlyArray<PurchaseBundle>): CategoryBreakdown {
  return notImplemented('breakdownByCategory', 'Phase 4');
}

export function topItems(_bundles: ReadonlyArray<PurchaseBundle>, _limit: number): TopItem[] {
  return notImplemented('topItems', 'Phase 4');
}

export function buildMonthlyReport(
  _month: string,
  _bundles: ReadonlyArray<PurchaseBundle>,
  _previousBundles: ReadonlyArray<PurchaseBundle>,
): MonthlyReport {
  return notImplemented('buildMonthlyReport', 'Phase 4');
}

export function buildYearlyReport(_year: string, _bundles: ReadonlyArray<PurchaseBundle>): YearlyReport {
  return notImplemented('buildYearlyReport', 'Phase 4');
}

export function buildPriceHistory(
  _ingredientId: string,
  _basis: ComparisonUnit,
  _bundles: ReadonlyArray<PurchaseBundle>,
  _range: PriceRange,
  _today: string,
): PriceHistory {
  return notImplemented('buildPriceHistory', 'Phase 4');
}
