import { describe, it } from 'vitest';

/** 規格 2.1 / 2.2 金額計算 — 實作 Phase 2 時把 it.todo 改成 it 並補上斷言 */
describe('菜市場攤位金額 computeStallTotals', () => {
  it.todo('A 個別價格：高麗菜 45＋蔥 20，沒填實付 → 有效金額 65、模式 itemized、差額 0');
  it.todo('A 個別價格＋手動改實付 60（攤商抹零）→ 有效金額 60、差額 −5');
  it.todo('B 只有總價：3 項都沒價格、實付 300 → 有效金額 300、模式 totalOnly、knownSum 0');
  it.todo('C 混合：高麗菜 45、其餘未知、實付 300 → 有效金額 300、差額 255、模式 mixed');
  it.todo('C 混合：差額不會分配給未知價格的食材（未知項目 subtotal 仍為 null）');
  it.todo('沒有任何價格也沒有實付 → 模式 empty、有效金額 0');
  it.todo('實付 0 元（攤商送的）→ 有效金額 0，不是 null');
});

describe('菜市場採買總額 computeMarketTotal（驗收 #4 不重複計算）', () => {
  it.todo('兩攤：A 攤實付 300（明細 45）、B 攤無實付（明細 120）→ 總額 420，不是 465');
  it.todo('總額只加攤位有效金額，不再加明細');
});

describe('好市多 computeCostcoSubtotal / computeCostcoTotal（驗收 #5）', () => {
  it.todo('雞胸肉 1 × 399 ＋ 雞蛋 1 × 239 ＋ 無糖豆漿 2 × 129 → 小計 399、239、258，總額 896');
  it.todo('數量為小數（1.5）時小計四捨五入到整數元');
});

describe('parseMoney / formatMoney', () => {
  it.todo("'' → null（未知）");
  it.todo("'45' → 45；'1,200' → 1200");
  it.todo("'-5'、'abc'、'4.5' → 'invalid'");
  it.todo('formatMoney(12345) → NT$12,345');
});
