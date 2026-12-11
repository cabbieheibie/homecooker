import { unitKind } from './units';
import type { PackSize, PurchaseUnit } from './types';

/**
 * 金額計算（規格 2.1、2.2）
 *
 * 核心原則
 * 1. 實際伙食費以「攤位有效金額」為準：有手動輸入實付金額就用實付，沒有就用已知明細加總。
 * 2. 差額（實付 − 已知明細）只列入總額，不分攤給任何食材或分類，不產生虛構價格。
 * 3. 攤位總額與明細金額不重複計算：採買總額只加「攤位有效金額」，不再加明細。
 * 4. 所有金額為新台幣整數。
 * 5. 每一列可選「直接填金額」或「填單價，自動算小計」（見 types.ts PriceMode）。
 */

/** 菜市場記帳模式（依資料自動判斷，不需使用者切換） */
export type StallMode =
  | 'itemized' // A. 每項都有個別價格
  | 'totalOnly' // B. 沒有任何個別價格，只有整攤實付
  | 'mixed' // C. 部分有個別價格
  | 'empty'; // 什麼都還沒填

export interface StallTotals {
  mode: StallMode;
  /** 已知個別價格的加總 */
  knownSum: number;
  /** 有個別價格的項數 / 總項數 */
  pricedCount: number;
  itemCount: number;
  /** 有效金額＝paidAmount ?? knownSum */
  effectiveTotal: number;
  /**
   * 差額＝paidAmount − knownSum；沒輸入實付時為 0。
   * 正數：有未記錄價格的食材（列入總額，不拆分）
   * 負數：明細加總超過實付（可能是攤商折扣或輸入錯誤，提醒使用者確認）
   */
  difference: number;
}

/** 計算單一攤位的金額 */
export function computeStallTotals(
  itemSubtotals: ReadonlyArray<number | null>,
  paidAmount: number | null,
): StallTotals {
  const priced = itemSubtotals.filter((v): v is number => v !== null);
  const knownSum = priced.reduce((s, v) => s + v, 0);
  const itemCount = itemSubtotals.length;
  const pricedCount = priced.length;

  let mode: StallMode;
  if (pricedCount === 0) mode = paidAmount === null ? 'empty' : 'totalOnly';
  else if (pricedCount === itemCount) mode = 'itemized';
  else mode = 'mixed';

  return {
    mode,
    knownSum,
    pricedCount,
    itemCount,
    effectiveTotal: paidAmount ?? knownSum,
    difference: paidAmount === null ? 0 : paidAmount - knownSum,
  };
}

/** 菜市場一次採買的總額＝各攤位有效金額加總 */
export function computeMarketTotal(stalls: ReadonlyArray<StallTotals>): number {
  return stalls.reduce((s, t) => s + t.effectiveTotal, 0);
}

/**
 * 「單價 × 數量」計價的小計（菜市場、好市多共用），四捨五入到整數元。
 * 例：1.5 台斤 × 120 元/台斤 ＝ 180；2 公斤 × 215 元/公斤 ＝ 430；2 瓶 × 129 ＝ 258
 */
export function computeLineSubtotal(quantity: number, unitPrice: number): number {
  // 先修正浮點誤差（1.83 × 215 = 393.44999…），再四捨五入
  return Math.round(Number((quantity * unitPrice).toFixed(6)));
}

/**
 * 包裝規格自動帶入：食材有預設規格（金針菇 200 g）且購買單位不是重量/容量時，回傳預設規格。
 * 使用者手動改過規格（weightFromDefault=false）就不再覆蓋（由表單處理）。
 */
export function defaultPackFor(unit: PurchaseUnit, ingredientPack: PackSize | null): PackSize | null {
  if (!ingredientPack) return null;
  return unitKind(unit) === 'count' ? ingredientPack : null;
}

/** 好市多購物總額＝所有商品小計加總 */
export function computeCostcoTotal(subtotals: ReadonlyArray<number>): number {
  return subtotals.reduce((s, v) => s + v, 0);
}

function clean(input: string): string {
  return input.trim().replace(/,/g, '').replace(/^NT\$/i, '');
}

/** 把輸入字串轉成金額整數；空白回傳 null；非數字、小數或負數回傳 'invalid' */
export function parseMoney(input: string): number | null | 'invalid' {
  const s = clean(input);
  if (s === '') return null;
  if (!/^\d+$/.test(s)) return 'invalid';
  return Number(s);
}

/** 數量、重量、單價：可有小數；空白 null；負數或非數字 'invalid' */
export function parseDecimal(input: string): number | null | 'invalid' {
  const s = clean(input);
  if (s === '') return null;
  if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return 'invalid';
  return Number(s);
}

/** 顯示用：NT$1,234 */
export function formatMoney(amount: number): string {
  const sign = amount < 0 ? '−' : '';
  return `${sign}NT$${Math.abs(amount).toLocaleString('en-US')}`;
}
