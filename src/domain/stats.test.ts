import { describe, expect, it } from 'vitest';
import { formToBundle, emptyForm, emptyRow } from './formMapping';
import {
  breakdownByCategory,
  buildMonthlyReport,
  buildPriceHistory,
  buildYearlyReport,
  compareMonths,
  rangeStart,
  summarizePeriod,
} from './stats';
import type { ItemFormRow, PurchaseBundle } from './types';

const NOW = '2026-12-12T00:00:00Z';
const row = (r: Partial<ItemFormRow>): ItemFormRow => ({ ...emptyRow('market'), priceMode: 'lineTotal', quantity: '1', ...r });

function market(date: string, paid: string, items: Partial<ItemFormRow>[]): PurchaseBundle {
  const f = emptyForm('market', date);
  f.stalls[0] = { ...f.stalls[0]!, paidAmount: paid, items: items.map(row) };
  return formToBundle(f, null, NOW);
}
function costco(date: string, items: Partial<ItemFormRow>[]): PurchaseBundle {
  const f = emptyForm('costco', date);
  f.items = items.map((i) => row({ priceMode: 'perUnit', ...i }));
  return formToBundle(f, null, NOW);
}

const CAB = { ingredientId: 'cab', name: '高麗菜', category: 'vegetable' as const };
const LEG = { ingredientId: 'leg', name: '雞腿肉', category: 'meat' as const };

describe('期間統計（驗收 #9）', () => {
  const data = [
    market('2026-11-30', '100', []),
    market('2026-12-01', '200', []),
    costco('2026-12-31', [{ name: 'x', unit: 'kg', quantity: '1', price: '300' }]),
    market('2027-01-01', '400', []),
  ];
  it('11/30、12/01、12/31、1/01 → 12 月只算中間兩筆', () => {
    const r = buildMonthlyReport('2026-12', data, data);
    expect(r.summary).toMatchObject({ total: 500, purchaseCount: 2, averagePerPurchase: 250 });
  });
  it('菜市場、好市多分開加總，合計＝總額', () => {
    const s = buildMonthlyReport('2026-12', data, data).summary;
    expect(s.bySource).toEqual({ market: 200, costco: 300 });
  });
  it('沒有採買 → 總額 0、平均 null', () => {
    expect(summarizePeriod([])).toEqual({ total: 0, bySource: { market: 0, costco: 0 }, purchaseCount: 0, averagePerPurchase: null });
  });
});

describe('與上個月比較', () => {
  const s = (total: number) => ({ total, bySource: { market: total, costco: 0 }, purchaseCount: 1, averagePerPurchase: total });
  it('本月 8,000、上月 10,000 → −2,000、−20%', () => {
    expect(compareMonths(s(8000), s(10000))).toMatchObject({ diff: -2000, diffRatio: -0.2 });
  });
  it('上月 0 → 比例 null', () => expect(compareMonths(s(500), s(0)).diffRatio).toBeNull());
  it('月報自動帶入上個月', () => {
    const data = [market('2026-11-10', '1000', []), market('2026-12-10', '800', [])];
    expect(buildMonthlyReport('2026-12', data, data).comparison).toMatchObject({ diff: -200, diffRatio: -0.2 });
  });
});

describe('分類支出', () => {
  it('混合攤：高麗菜 45、實付 300 → 蔬菜 45、未拆分 255', () => {
    const b = breakdownByCategory([market('2026-12-01', '300', [{ ...CAB, price: '45' }, { name: '青江菜', category: 'vegetable' }])]);
    expect(b).toEqual({ byCategory: { vegetable: 45 }, unallocated: 255, total: 300 });
  });
  it('只有總價的攤位 → 全額列入未拆分', () => {
    expect(breakdownByCategory([market('2026-12-01', '300', [{ name: '青江菜' }])]).unallocated).toBe(300);
  });
  it('攤商抹零（實付比明細少）→ 未拆分為負數，總和仍正確', () => {
    const b = breakdownByCategory([market('2026-12-01', '60', [{ ...CAB, price: '65' }])]);
    expect(b).toEqual({ byCategory: { vegetable: 65 }, unallocated: -5, total: 60 });
  });
  it('各分類＋未拆分＝期間總伙食費（混合資料）', () => {
    const data = [
      market('2026-12-01', '300', [{ ...CAB, price: '45' }, { name: '青江菜' }]),
      market('2026-12-02', '', [{ name: '豬', category: 'meat', quantity: '1.5', priceMode: 'perUnit', price: '120' }]),
      costco('2026-12-03', [{ ...LEG, unit: 'kg', quantity: '2', price: '215' }]),
    ];
    const b = breakdownByCategory(data);
    const sum = Object.values(b.byCategory).reduce((s, v) => s + v, 0) + b.unallocated;
    expect(sum).toBe(b.total);
    expect(b.total).toBe(910);
  });
});

describe('價格歷史（驗收 #10、#11）', () => {
  const data = [
    market('2026-08-01', '', [{ ...CAB, unit: 'jin', price: '40' }]),
    market('2026-10-01', '', [{ ...CAB, unit: 'jin', quantity: '2', price: '100' }]),
    market('2026-11-01', '300', [{ ...CAB }]), // 只有整攤總價
    market('2026-12-01', '', [{ ...CAB, unit: '顆', price: '45' }]), // 沒秤重，無法換算成台斤
    costco('2026-12-05', [{ ...CAB, unit: '包', quantity: '1', price: '99', weightValue: '1200', weightUnit: 'g' }]),
  ];
  const h = buildPriceHistory('cab', 'perJin', data, 'all', '2026-12-12');
  it('有價格且可換算的紀錄 → 3 個點，依日期排序', () => {
    expect(h.points.map((p) => [p.date, Math.round(p.price * 10) / 10])).toEqual([
      ['2026-08-01', 40],
      ['2026-10-01', 50],
      ['2026-12-05', 49.5],
    ]);
  });
  it('最近、最低、最高、平均正確', () => {
    expect(h.latest?.date).toBe('2026-12-05');
    expect(h.min?.price).toBe(40);
    expect(h.max?.price).toBe(50);
    expect(h.average).toBeCloseTo(46.5);
  });
  it('只有整攤總價、無法換算 → 不產生點，excludedCount = 2', () => expect(h.excludedCount).toBe(2));
  it('近 3 個月範圍以今天往前推', () => {
    expect(rangeStart('3m', '2026-12-12')).toBe('2026-09-12');
    expect(buildPriceHistory('cab', 'perJin', data, '3m', '2026-12-12').points).toHaveLength(2);
  });
  it('菜市場與好市多分別統計平均', () => {
    expect(h.bySource.market).toMatchObject({ average: 45, count: 2 });
    expect(h.bySource.costco?.count).toBe(1);
  });
  it('改用 元／顆 基準 → 只剩 12/01 那筆', () => {
    expect(buildPriceHistory('cab', 'per:顆', data, 'all', '2026-12-12').points.map((p) => p.price)).toEqual([45]);
  });
});

describe('年報', () => {
  const data = [market('2026-02-01', '500', []), market('2026-05-01', '300', []), costco('2026-05-09', [{ name: 'x', unit: 'kg', quantity: '1', price: '700' }])];
  const y = buildYearlyReport('2026', data);
  it('12 個月都有資料列，沒有採買的月份為 0', () => {
    expect(y.months).toHaveLength(12);
    expect(y.months[0]?.total).toBe(0);
    expect(y.months[4]?.total).toBe(1000);
  });
  it('最高、最低月份；最低不計 0 元月份', () => {
    expect(y.highestMonth).toEqual({ month: '2026-05', total: 1000 });
    expect(y.lowestMonth).toEqual({ month: '2026-02', total: 500 });
  });
  it('通路比例', () => {
    expect(y.sourceShare.costco).toBeCloseTo(700 / 1500);
  });
});

describe('同步（驗收 #12）', () => {
  it('修改一筆採買金額後重新計算 → 統計跟著變（不存快取）', () => {
    const a = market('2026-12-01', '300', []);
    expect(summarizePeriod([a]).total).toBe(300);
    const edited = { ...a, purchase: { ...a.purchase, totalAmount: 250 } };
    expect(summarizePeriod([edited]).total).toBe(250);
  });
  it('刪除一筆採買 → 從所有統計消失', () => {
    const data = [market('2026-12-01', '300', [{ ...CAB, unit: 'jin', price: '40' }])];
    expect(buildPriceHistory('cab', 'perJin', data.slice(1), 'all', '2026-12-12').points).toHaveLength(0);
  });
});
