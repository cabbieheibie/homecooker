import { addMonths } from './date';
import { computeItemPrices, pickComparisonPrice } from './pricing';
import { formatQuantity, unitLabel } from './units';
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
  /**
   * 整攤差額＋只有總價的攤位：只列入總額，不分類。
   * 攤商抹零、折扣（實付比明細少）時可能是負數。
   */
  unallocated: number;
  /** byCategory 加總 + unallocated ＝ 期間總伙食費 */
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
  /** 有採買的月份中最低的（0 元月份不算） */
  lowestMonth: { month: string; total: number } | null;
  sourceShare: Record<PurchaseSource, number>;
  categories: CategoryBreakdown;
  topItems: TopItem[];
}

export interface PricePoint {
  date: string;
  source: PurchaseSource;
  purchaseId: string;
  itemId: string;
  /** 依比較基準換算後的單價 */
  price: number;
  /** 原始紀錄文字，例如「1.5 台斤・NT$180」 */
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
  /** 有採買紀錄但無法換算成此基準（沒個別價格、沒秤重…）的次數 */
  excludedCount: number;
}

export type PriceRange = '3m' | '6m' | '12m' | 'all';

const zeroSources = (): Record<PurchaseSource, number> => ({ market: 0, costco: 0 });

export function summarizePeriod(bundles: ReadonlyArray<PurchaseBundle>): PeriodSummary {
  const bySource = zeroSources();
  let total = 0;
  for (const { purchase } of bundles) {
    total += purchase.totalAmount;
    bySource[purchase.source] += purchase.totalAmount;
  }
  return {
    total,
    bySource,
    purchaseCount: bundles.length,
    averagePerPurchase: bundles.length ? total / bundles.length : null,
  };
}

export function compareMonths(current: PeriodSummary, previous: PeriodSummary): MonthComparison {
  const diff = current.total - previous.total;
  return { current, previous, diff, diffRatio: previous.total === 0 ? null : diff / previous.total };
}

export function breakdownByCategory(bundles: ReadonlyArray<PurchaseBundle>): CategoryBreakdown {
  const byCategory: Partial<Record<CategoryId, number>> = {};
  let unallocated = 0;
  let total = 0;
  for (const { purchase, items } of bundles) {
    total += purchase.totalAmount;
    let known = 0;
    for (const it of items) {
      if (it.subtotal === null) continue;
      byCategory[it.categorySnapshot] = (byCategory[it.categorySnapshot] ?? 0) + it.subtotal;
      known += it.subtotal;
    }
    // 採買總額 − 已分類金額 ＝ 未拆分（菜市場整攤差額；好市多為 0）
    unallocated += purchase.totalAmount - known;
  }
  return { byCategory, unallocated, total };
}

export function topItems(bundles: ReadonlyArray<PurchaseBundle>, limit: number): TopItem[] {
  const map = new Map<string, TopItem>();
  for (const { items } of bundles) {
    for (const it of items) {
      if (it.subtotal === null) continue;
      const key = it.ingredientId ?? `name:${it.itemNameSnapshot}`;
      const cur = map.get(key) ?? { name: it.itemNameSnapshot, ingredientId: it.ingredientId, amount: 0, count: 0 };
      cur.amount += it.subtotal;
      cur.count += 1;
      map.set(key, cur);
    }
  }
  return [...map.values()].sort((a, b) => b.amount - a.amount || b.count - a.count).slice(0, limit);
}

const inMonth = (month: string) => (b: PurchaseBundle) => b.purchase.date.startsWith(month);

export function buildMonthlyReport(
  month: string,
  bundles: ReadonlyArray<PurchaseBundle>,
  previousBundles: ReadonlyArray<PurchaseBundle>,
): MonthlyReport {
  const cur = bundles.filter(inMonth(month));
  const prev = previousBundles.filter(inMonth(addMonths(month, -1)));
  const summary = summarizePeriod(cur);
  return {
    month,
    summary,
    comparison: compareMonths(summary, summarizePeriod(prev)),
    categories: breakdownByCategory(cur),
    topItems: topItems(cur, 10),
  };
}

export function buildYearlyReport(year: string, bundles: ReadonlyArray<PurchaseBundle>): YearlyReport {
  const yb = bundles.filter((b) => b.purchase.date.startsWith(`${year}-`));
  const months = Array.from({ length: 12 }, (_, i) => {
    const month = `${year}-${String(i + 1).padStart(2, '0')}`;
    const s = summarizePeriod(yb.filter(inMonth(month)));
    return { month, total: s.total, bySource: s.bySource };
  });
  const withData = months.filter((m) => m.total > 0);
  const summary = summarizePeriod(yb);
  const highestMonth = withData.reduce<YearlyReport['highestMonth']>((a, m) => (!a || m.total > a.total ? { month: m.month, total: m.total } : a), null);
  const lowestMonth = withData.reduce<YearlyReport['lowestMonth']>((a, m) => (!a || m.total < a.total ? { month: m.month, total: m.total } : a), null);
  return {
    year,
    summary,
    months,
    highestMonth,
    lowestMonth,
    sourceShare: {
      market: summary.total ? summary.bySource.market / summary.total : 0,
      costco: summary.total ? summary.bySource.costco / summary.total : 0,
    },
    categories: breakdownByCategory(yb),
    topItems: topItems(yb, 10),
  };
}

/** 期間起點（含）；all 回傳 null */
export function rangeStart(range: PriceRange, today: string): string | null {
  if (range === 'all') return null;
  const months = range === '3m' ? 3 : range === '6m' ? 6 : 12;
  const [y, m, d] = today.split('-');
  const ym = addMonths(`${y}-${m}`, -months);
  // 月底日期處理：3/31 往前 1 個月 → 2/28 以後（字串比較即可，用當月 d 但不超過 28 以免無效日期）
  return `${ym}-${String(Math.min(Number(d), 28)).padStart(2, '0')}`;
}

export function buildPriceHistory(
  ingredientId: string,
  basis: ComparisonUnit,
  bundles: ReadonlyArray<PurchaseBundle>,
  range: PriceRange,
  today: string,
): PriceHistory {
  const from = rangeStart(range, today);
  const points: PricePoint[] = [];
  let excludedCount = 0;
  for (const { purchase, items } of bundles) {
    if (from && purchase.date < from) continue;
    if (purchase.date > today) continue;
    for (const it of items) {
      if (it.ingredientId !== ingredientId) continue;
      const prices = computeItemPrices(it);
      const price = prices ? pickComparisonPrice(prices, basis) : null;
      if (price === null) {
        excludedCount += 1;
        continue;
      }
      points.push({
        date: purchase.date,
        source: purchase.source,
        purchaseId: purchase.id,
        itemId: it.id,
        price,
        rawText: `${it.quantityEstimated ? `約 ${it.quantity.toFixed(2)} ${unitLabel(it.unit)}（回推）` : formatQuantity(it.quantity, it.unit)}・NT$${it.subtotal!.toLocaleString('en-US')}`,
      });
    }
  }
  points.sort((a, b) => a.date.localeCompare(b.date) || a.itemId.localeCompare(b.itemId));

  const bySource: PriceHistory['bySource'] = {};
  for (const src of ['market', 'costco'] as const) {
    const ps = points.filter((p) => p.source === src);
    if (ps.length) bySource[src] = { average: ps.reduce((s, p) => s + p.price, 0) / ps.length, count: ps.length, latest: ps[ps.length - 1]! };
  }
  const min = points.reduce<PricePoint | null>((a, p) => (!a || p.price < a.price ? p : a), null);
  const max = points.reduce<PricePoint | null>((a, p) => (!a || p.price > a.price ? p : a), null);
  return {
    ingredientId,
    basis,
    points,
    latest: points[points.length - 1] ?? null,
    min,
    max,
    average: points.length ? points.reduce((s, p) => s + p.price, 0) / points.length : null,
    bySource,
    excludedCount,
  };
}
