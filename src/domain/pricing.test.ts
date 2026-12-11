import { describe, it } from 'vitest';

/** 規格 4.4、六 — Phase 3 實作 */
describe('好市多單價（驗收 #6）', () => {
  it.todo('雞胸肉 399 元／2,000g → 199.5 元/kg、19.95 元/100g、119.7 元/台斤');
  it.todo('雞蛋 239 元／30 顆 → 7.97 元/顆，不產生重量單價');
  it.todo('無糖豆漿 2 × 129 元、每瓶 1,800ml → 71.67 元/L、7.17 元/100ml');
  it.todo('數量 2 件時以總量計算（2 × 1,800ml＝3,600ml）');
});

describe('菜市場單價', () => {
  it.todo('豬肉 1 台斤 120 元 → 120 元/台斤、20 元/100g、200 元/kg');
  it.todo('雞胸肉 500g 100 元 → 120 元/台斤');
  it.todo('高麗菜 1 顆 45 元（沒秤重）→ 只有 45 元/顆，沒有重量單價');
  it.todo('蔥 1 把 30 元、秤重 0.25 台斤 → 同時有 30 元/把 與 120 元/台斤');
  it.todo('沒有個別價格（subtotal null）→ 回傳 null，不產生價格（驗收 #11）');
});

describe('比較基準', () => {
  it.todo('pickComparisonPrice：食材基準 perJin，但紀錄只有「元/把」→ null（不混比）');
  it.todo("comparisonLabel('perJin') → 元／台斤；('per:顆') → 元／顆");
  it.todo('formatUnitPrice(7.966) → 8.0；(119.7) → 120');
});
