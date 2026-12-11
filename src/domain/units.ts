import { notImplemented } from './notImplemented';
import type { MeasureUnit, PurchaseUnit, VolumeUnit, WeightUnit } from './types';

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

export type UnitKind = 'weight' | 'volume' | 'count';

/** 判斷單位類型；自訂文字一律視為數量單位 */
export function unitKind(_unit: PurchaseUnit): UnitKind {
  return notImplemented('unitKind', 'Phase 3');
}

/** 任一重量單位 → 公克（保留小數，不四捨五入） */
export function toGrams(_value: number, _unit: WeightUnit): number {
  return notImplemented('toGrams', 'Phase 3');
}

/** 任一容量單位 → ml */
export function toMl(_value: number, _unit: VolumeUnit): number {
  return notImplemented('toMl', 'Phase 3');
}

/** 重量單位互換，例如 1 台斤 → 0.6 公斤 */
export function convertWeight(_value: number, _from: WeightUnit, _to: WeightUnit): number {
  return notImplemented('convertWeight', 'Phase 3');
}

/** 顯示用：「1.5 台斤」「500 公克」「3 把」，保留原始輸入單位 */
export function formatQuantity(_value: number, _unit: PurchaseUnit): string {
  return notImplemented('formatQuantity', 'Phase 3');
}
