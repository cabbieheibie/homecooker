import type { MeasureUnit, PriceMode, PurchaseUnit, VolumeUnit, WeightUnit } from './types';
import { COUNT_UNITS } from './types';

/** 換算常數（規格 4.1） */
export const GRAMS_PER = { g: 1, kg: 1000, jin: 600 } as const satisfies Record<WeightUnit, number>;
export const ML_PER = { ml: 1, L: 1000 } as const satisfies Record<VolumeUnit, number>;

export const WEIGHT_UNITS: readonly WeightUnit[] = ['jin', 'g', 'kg']; // 台斤排第一（預設）
export const VOLUME_UNITS: readonly VolumeUnit[] = ['ml', 'L'];

/** 畫面顯示名稱 */
export const UNIT_LABEL: Record<MeasureUnit, string> = {
  jin: '台斤',
  g: '公克',
  kg: '公斤',
  ml: 'ml',
  L: 'L',
};

/** 包裝規格可用的單位 */
export const PACK_UNITS: readonly PurchaseUnit[] = ['g', 'kg', 'jin', 'ml', 'L', '顆', '個', '片', '條'];

/** 購買單位選單（重量 → 數量 → 容量） */
export const PURCHASE_UNITS: readonly PurchaseUnit[] = [...WEIGHT_UNITS, ...COUNT_UNITS, ...VOLUME_UNITS];

export type UnitKind = 'weight' | 'volume' | 'count';

export function isWeightUnit(u: PurchaseUnit): u is WeightUnit {
  return u === 'g' || u === 'kg' || u === 'jin';
}
export function isVolumeUnit(u: PurchaseUnit): u is VolumeUnit {
  return u === 'ml' || u === 'L';
}

/** 判斷單位類型；自訂文字一律視為數量單位 */
export function unitKind(unit: PurchaseUnit): UnitKind {
  if (isWeightUnit(unit)) return 'weight';
  if (isVolumeUnit(unit)) return 'volume';
  return 'count';
}

/**
 * 菜市場的預設價格填法（使用者決定 2026-12-12）：
 * 以重量購買（台斤、公斤、公克）→ 一律「每台斤（每單位）單價」；以顆、把、包購買 → 「這項金額」。
 */
export function defaultMarketPriceMode(unit: PurchaseUnit): PriceMode {
  return unitKind(unit) === 'weight' ? 'perUnit' : 'lineTotal';
}

/** 任一重量單位 → 公克（保留小數，不四捨五入） */
export function toGrams(value: number, unit: WeightUnit): number {
  return value * GRAMS_PER[unit];
}

/** 任一容量單位 → ml */
export function toMl(value: number, unit: VolumeUnit): number {
  return value * ML_PER[unit];
}

/** 重量單位互換，例如 1 台斤 → 0.6 公斤 */
export function convertWeight(value: number, from: WeightUnit, to: WeightUnit): number {
  return (value * GRAMS_PER[from]) / GRAMS_PER[to];
}

export function unitLabel(unit: PurchaseUnit): string {
  return UNIT_LABEL[unit as MeasureUnit] ?? unit;
}

/** 數字顯示：最多 3 位小數、去掉多餘的 0 */
export function formatNumber(n: number): string {
  return Number(n.toFixed(3)).toLocaleString('en-US', { maximumFractionDigits: 3 });
}

/** 顯示用：「1.5 台斤」「500 公克」「3 把」，保留原始輸入單位 */
export function formatQuantity(value: number, unit: PurchaseUnit): string {
  return `${formatNumber(value)} ${unitLabel(unit)}`;
}
