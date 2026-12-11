import { notImplemented } from './notImplemented';
import type { ComparisonUnit, PurchaseItem, PurchaseSource } from './types';

/**
 * 單價計算（規格 4.4、六）
 *
 * 規則
 * 1. 只有「個別價格明確」的明細才能算單價（菜市場 subtotal 為 null → 不納入）。
 * 2. 重量類可互換：元/100g、元/kg、元/台斤。容量類：元/100ml、元/L。數量類：元/顆、元/把…
 * 3. 不同類型不互比：「每把」不會和「每公斤」放在一起比較。
 * 4. 購買單位是重量/容量（1.5 台斤、2 公斤）→ 總量＝數量，直接算。
 * 5. 購買單位是包/把/顆… → 有包裝規格時總量＝數量 × 規格，同時得到重量單價與數量單價；
 *    沒有規格 → 只有數量單價（元/把）。
 *    例：金針菇 2 包 × 200 g、50 元 → 12.5 元/100g、25 元/包；雞蛋 1 盒 × 30 顆、239 元 → 7.97 元/顆。
 * 6. 單價一律用小計（實際花費）÷ 總量，perUnit 與 lineTotal 算法相同。
 */

export type PriceBasisKind = 'weight' | 'volume' | 'count';

export interface UnitPrices {
  kind: PriceBasisKind;
  /** 重量類 */
  per100g?: number;
  perKg?: number;
  perJin?: number;
  /** 容量類 */
  per100ml?: number;
  perL?: number;
  /** 數量類：{ unit: '顆', price: 7.97 } */
  perCount?: { unit: string; price: number };
}

/** 一筆明細可能同時有重量單價與數量單價（例如「1 把、0.5 台斤、30 元」） */
export interface ItemPriceResult {
  itemId: string;
  weight?: UnitPrices;
  volume?: UnitPrices;
  count?: UnitPrices;
}

/**
 * 計算一筆明細的單價；無法計算（無個別價格、數量為 0…）回傳 null。
 * 單價保留完整小數精度，顯示時才四捨五入。
 */
export function computeItemPrices(_item: PurchaseItem, _source: PurchaseSource): ItemPriceResult | null {
  return notImplemented('computeItemPrices', 'Phase 3');
}

/** 依食材的主要比較基準取出數值（取不到回傳 null，不硬湊） */
export function pickComparisonPrice(_prices: ItemPriceResult, _basis: ComparisonUnit): number | null {
  return notImplemented('pickComparisonPrice', 'Phase 3');
}

/** 比較基準的顯示名稱：「元／台斤」「元／顆」 */
export function comparisonLabel(_basis: ComparisonUnit): string {
  return notImplemented('comparisonLabel', 'Phase 3');
}

/** 顯示用單價：小於 10 元顯示 1 位小數，其餘整數 */
export function formatUnitPrice(_value: number): string {
  return notImplemented('formatUnitPrice', 'Phase 3');
}
