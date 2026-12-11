import { describe, expect, it } from 'vitest';
import { comparisonLabel, computeItemPrices, formatUnitPrice, pickComparisonPrice, priceSummary, suggestComparison } from './pricing';
import type { PurchaseItem } from './types';

type P = Pick<PurchaseItem, 'id' | 'quantity' | 'unit' | 'weightValue' | 'weightUnit' | 'subtotal'>;
const it_ = (quantity: number, unit: string, subtotal: number | null, weightValue: number | null = null, weightUnit: string | null = null): P => ({
  id: 'x',
  quantity,
  unit,
  subtotal,
  weightValue,
  weightUnit,
});

describe('好市多單價（驗收 #6）', () => {
  it('雞腿 2 公斤、小計 430 → 215 元/kg、21.5 元/100g、129 元/台斤', () => {
    const p = computeItemPrices(it_(2, 'kg', 430))!;
    expect(p.weight!.perKg).toBeCloseTo(215);
    expect(p.weight!.per100g).toBeCloseTo(21.5);
    expect(p.weight!.perJin).toBeCloseTo(129);
  });
  it('雞胸肉 399 元／2,000g → 199.5 元/kg、19.95 元/100g、119.7 元/台斤', () => {
    const p = computeItemPrices(it_(1, '包', 399, 2000, 'g'))!;
    expect(p.weight!.perKg).toBeCloseTo(199.5);
    expect(p.weight!.per100g).toBeCloseTo(19.95);
    expect(p.weight!.perJin).toBeCloseTo(119.7);
  });
  it('雞蛋 239 元／30 顆 → 7.97 元/顆，不產生重量單價', () => {
    const p = computeItemPrices(it_(1, '盒', 239, 30, '顆'))!;
    expect(pickComparisonPrice(p, 'per:顆')).toBeCloseTo(7.9667, 3);
    expect(p.weight).toBeUndefined();
  });
  it('無糖豆漿 2 × 129、每瓶 1,800ml → 71.67 元/L、7.17 元/100ml（以總量計算）', () => {
    const p = computeItemPrices(it_(2, '瓶', 258, 1800, 'ml'))!;
    expect(p.volume!.perL).toBeCloseTo(71.667, 2);
    expect(p.volume!.per100ml).toBeCloseTo(7.1667, 3);
    expect(pickComparisonPrice(p, 'per:瓶')).toBe(129);
  });
});

describe('菜市場單價', () => {
  it('豬肉 1 台斤 120 元 → 120 元/台斤、20 元/100g、200 元/kg', () => {
    const p = computeItemPrices(it_(1, 'jin', 120))!;
    expect(p.weight).toEqual({ perJin: 120, per100g: 20, perKg: 200 });
  });
  it('雞胸肉 500g 100 元 → 120 元/台斤', () => {
    expect(pickComparisonPrice(computeItemPrices(it_(500, 'g', 100))!, 'perJin')).toBeCloseTo(120);
  });
  it('高麗菜 1 顆 45 元（沒秤重）→ 只有 45 元/顆，沒有重量單價', () => {
    const p = computeItemPrices(it_(1, '顆', 45))!;
    expect(p.counts).toEqual([{ unit: '顆', price: 45 }]);
    expect(pickComparisonPrice(p, 'perJin')).toBeNull();
  });
  it('蔥 1 把 30 元、規格 0.25 台斤 → 同時有 30 元/把 與 120 元/台斤', () => {
    const p = computeItemPrices(it_(1, '把', 30, 0.25, 'jin'))!;
    expect(pickComparisonPrice(p, 'per:把')).toBe(30);
    expect(pickComparisonPrice(p, 'perJin')).toBeCloseTo(120);
  });
  it('金針菇 2 包 × 200 g、50 元 → 12.5 元/100g、25 元/包', () => {
    const p = computeItemPrices(it_(2, '包', 50, 200, 'g'))!;
    expect(p.weight!.per100g).toBeCloseTo(12.5);
    expect(pickComparisonPrice(p, 'per:包')).toBe(25);
  });
  it('鴻喜菇 1 包、沒填克數、35 元 → 只有 35 元/包，不進 元/100g 統計', () => {
    const p = computeItemPrices(it_(1, '包', 35))!;
    expect(pickComparisonPrice(p, 'per100g')).toBeNull();
  });
  it('沒有個別價格（subtotal null）→ 回傳 null，不產生價格（驗收 #11）', () => {
    expect(computeItemPrices(it_(1, 'jin', null))).toBeNull();
    expect(computeItemPrices(it_(0, 'jin', 30))).toBeNull();
  });
});

describe('比較基準', () => {
  it('食材基準 perJin，但紀錄只有「元/把」→ null（不混比）', () => {
    expect(pickComparisonPrice(computeItemPrices(it_(1, '把', 30))!, 'perJin')).toBeNull();
  });
  it("comparisonLabel('perJin') → 元／台斤；('per:顆') → 元／顆", () => {
    expect(comparisonLabel('perJin')).toBe('元／台斤');
    expect(comparisonLabel('per:顆')).toBe('元／顆');
  });
  it('formatUnitPrice：7.966 → 8.0、21.5 → 21.5、119.7 → 120', () => {
    expect(formatUnitPrice(7.966)).toBe('8.0');
    expect(formatUnitPrice(21.5)).toBe('21.5');
    expect(formatUnitPrice(119.7)).toBe('120');
  });
  it('suggestComparison', () => {
    expect(suggestComparison('jin')).toBe('perJin');
    expect(suggestComparison('包', 'g')).toBe('per100g');
    expect(suggestComparison('盒', '顆')).toBe('per:顆');
    expect(suggestComparison('把')).toBe('per:把');
  });
  it('priceSummary：雞腿 2 公斤 430 元', () => {
    expect(priceSummary(computeItemPrices(it_(2, 'kg', 430)))).toEqual(['129 元／台斤', '21.5 元／100g']);
    expect(priceSummary(computeItemPrices(it_(2, 'kg', 430)), 'costco')).toEqual(['215 元／公斤', '21.5 元／100g']);
  });
});
