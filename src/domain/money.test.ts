import { describe, expect, it } from 'vitest';
import {
  computeCostcoTotal,
  computeLineSubtotal,
  computeMarketTotal,
  computeStallTotals,
  defaultPackFor,
  formatMoney,
  parseDecimal,
  parseMoney,
} from './money';

describe('菜市場攤位金額 computeStallTotals', () => {
  it('A 個別價格：高麗菜 45＋蔥 20，沒填實付 → 有效金額 65、模式 itemized、差額 0', () => {
    const t = computeStallTotals([45, 20], null);
    expect(t).toMatchObject({ mode: 'itemized', knownSum: 65, effectiveTotal: 65, difference: 0 });
  });
  it('A 個別價格＋手動改實付 60（攤商抹零）→ 有效金額 60、差額 −5', () => {
    expect(computeStallTotals([45, 20], 60)).toMatchObject({ effectiveTotal: 60, difference: -5 });
  });
  it('B 只有總價：3 項都沒價格、實付 300 → 有效金額 300、模式 totalOnly、knownSum 0', () => {
    expect(computeStallTotals([null, null, null], 300)).toMatchObject({
      mode: 'totalOnly',
      knownSum: 0,
      effectiveTotal: 300,
    });
  });
  it('C 混合：高麗菜 45、其餘未知、實付 300 → 有效金額 300、差額 255、模式 mixed', () => {
    expect(computeStallTotals([45, null, null], 300)).toMatchObject({
      mode: 'mixed',
      effectiveTotal: 300,
      difference: 255,
      pricedCount: 1,
      itemCount: 3,
    });
  });
  it('C 混合：差額不會分配給未知價格的食材（knownSum 只含已知價格）', () => {
    const subtotals = [45, null, null];
    computeStallTotals(subtotals, 300);
    expect(subtotals).toEqual([45, null, null]);
    expect(computeStallTotals(subtotals, 300).knownSum).toBe(45);
  });
  it('沒有任何價格也沒有實付 → 模式 empty、有效金額 0', () => {
    expect(computeStallTotals([null], null)).toMatchObject({ mode: 'empty', effectiveTotal: 0 });
  });
  it('實付 0 元（攤商送的）→ 有效金額 0，不是用明細', () => {
    expect(computeStallTotals([30], 0)).toMatchObject({ effectiveTotal: 0, difference: -30 });
  });
});

describe('菜市場採買總額 computeMarketTotal（驗收 #4 不重複計算）', () => {
  it('兩攤：A 攤實付 300（明細 45）、B 攤無實付（明細 120）→ 總額 420，不是 465', () => {
    const a = computeStallTotals([45, null], 300);
    const b = computeStallTotals([120], null);
    expect(computeMarketTotal([a, b])).toBe(420);
  });
});

describe('單價 × 數量自動計算 computeLineSubtotal', () => {
  it('菜市場豬肉 1.5 台斤 × 120 元/台斤 → 180', () => expect(computeLineSubtotal(1.5, 120)).toBe(180));
  it('菜市場雞胸 0.8 台斤 × 135 元/台斤 → 108', () => expect(computeLineSubtotal(0.8, 135)).toBe(108));
  it('好市多雞腿 2 公斤 × 215 元/公斤 → 430', () => expect(computeLineSubtotal(2, 215)).toBe(430));
  it('好市多雞腿 1.83 公斤 × 215 元/公斤 → 393（393.45 四捨五入，不受浮點誤差影響）', () => {
    expect(computeLineSubtotal(1.83, 215)).toBe(393);
    expect(computeLineSubtotal(1.5, 0.3)).toBe(0);
    expect(computeLineSubtotal(0.35, 10)).toBe(4); // 3.5 → 4
  });
  it('菜市場肉攤：豬肉 180（自動）＋ 絞肉 100（直接填）→ 攤位明細加總 280', () => {
    expect(computeStallTotals([computeLineSubtotal(1.5, 120), 100], null).effectiveTotal).toBe(280);
  });
});

describe('好市多總額 computeCostcoTotal（驗收 #5）', () => {
  it('雞胸 1×399＋雞蛋 1×239＋豆漿 2×129＋雞腿 2kg×215 → 1,326', () => {
    const subs = [computeLineSubtotal(1, 399), computeLineSubtotal(1, 239), computeLineSubtotal(2, 129), computeLineSubtotal(2, 215)];
    expect(subs).toEqual([399, 239, 258, 430]);
    expect(computeCostcoTotal(subs)).toBe(1326);
  });
});

describe('包裝規格自動帶入 defaultPackFor', () => {
  const enoki = { value: 200, unit: 'g' };
  it('金針菇 單位「包」→ 帶入 200 g', () => expect(defaultPackFor('包', enoki)).toEqual(enoki));
  it('金針菇 單位改成「台斤」→ 不帶入（數量就是重量）', () => expect(defaultPackFor('jin', enoki)).toBeNull());
  it('鴻喜菇沒有預設規格 → null', () => expect(defaultPackFor('包', null)).toBeNull());
});

describe('parseMoney / parseDecimal / formatMoney', () => {
  it("'' → null（未知）", () => expect(parseMoney('  ')).toBeNull());
  it("'45' → 45；'1,200' → 1200", () => {
    expect(parseMoney('45')).toBe(45);
    expect(parseMoney('1,200')).toBe(1200);
  });
  it("'-5'、'abc'、'4.5' → 'invalid'", () => {
    for (const s of ['-5', 'abc', '4.5']) expect(parseMoney(s)).toBe('invalid');
  });
  it("parseDecimal：'1.5'→1.5、'.5'→0.5、'1.'→1、'-1'→invalid", () => {
    expect(parseDecimal('1.5')).toBe(1.5);
    expect(parseDecimal('.5')).toBe(0.5);
    expect(parseDecimal('1.')).toBe(1);
    expect(parseDecimal('-1')).toBe('invalid');
  });
  it('formatMoney(12345) → NT$12,345', () => {
    expect(formatMoney(12345)).toBe('NT$12,345');
    expect(formatMoney(-5)).toBe('−NT$5');
  });
});
