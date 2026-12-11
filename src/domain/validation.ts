import { notImplemented } from './notImplemented';
import type { Ingredient, PurchaseFormState } from './types';

/**
 * 表單驗證：回傳所有錯誤（繁體中文），UI 依 path 標在對應欄位旁。
 *
 * 採買表單規則
 * - 日期必填且為合法日期。
 * - 菜市場：至少 1 個攤位；每個攤位至少要有「實付金額」或「1 項有價格的食材」才能存。
 *   食材名稱必填；數量 > 0；價格為 0 以上整數（空白＝未知）。
 * - 好市多：至少 1 項商品；名稱、數量、單件價格、包裝規格皆必填。
 * - 金額、數量不得為負數或非數字。
 *
 * 食材表單規則
 * - 名稱必填、同分類中不可重複（停用的也算）。
 */

export interface FieldError {
  /** 例如 'date'、'stalls.0.paidAmount'、'items.2.price' */
  path: string;
  message: string;
}

export interface ValidationResult {
  ok: boolean;
  errors: FieldError[];
}

export function validatePurchaseForm(_form: PurchaseFormState): ValidationResult {
  return notImplemented('validatePurchaseForm', 'Phase 2');
}

export function validateIngredient(
  _draft: Pick<Ingredient, 'name' | 'category'> & { id?: string },
  _existing: ReadonlyArray<Ingredient>,
): ValidationResult {
  return notImplemented('validateIngredient', 'Phase 3');
}
