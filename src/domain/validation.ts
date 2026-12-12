import { isValidDateString } from './date';
import { parseDecimal, parseMoney } from './money';
import { isBlankRow, isBlankStall, rowSubtotal } from './formMapping';
import { unitKind } from './units';
import type { Ingredient, ItemFormRow, PurchaseFormState } from './types';

/**
 * 表單驗證：回傳所有錯誤（繁體中文），UI 依 path 標在對應欄位旁。
 *
 * 採買表單規則
 * - 日期必填且為合法日期。
 * - 完全空白的攤位、食材列自動忽略（不算錯）。
 * - 菜市場：至少 1 個攤位；每個攤位至少要有「實付金額」或「1 項有價格的食材」。
 *   食材名稱必填；數量 > 0；價格為 0 以上整數（空白＝未知）；單價可有小數。
 * - 好市多：至少 1 項商品；名稱、單價必填；數量與總價至少填一個（重量＝總價 ÷ 單價）。包裝規格一律選填。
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

export class FormValidationError extends Error {
  constructor(public readonly errors: FieldError[]) {
    super(errors[0]?.message ?? '資料有誤');
    this.name = 'FormValidationError';
  }
}

const MSG = {
  number: '請輸入正確的數字',
  money: '請輸入正確的金額（整數）',
};

function checkRow(row: ItemFormRow, path: string, source: PurchaseFormState['source'], errors: FieldError[]) {
  if (row.name.trim() === '') errors.push({ path: `${path}.name`, message: '請輸入食材名稱' });

  const q = parseDecimal(row.quantity);
  const total = parseMoney(row.total ?? '');
  if (total === 'invalid') errors.push({ path: `${path}.total`, message: MSG.money });
  // 菜市場「每台斤單價」可以不填重量（攤位只買一樣時由實付回推；否則列入未拆分）
  // 好市多填了總價也可以不填重量（重量＝總價 ÷ 單價）
  const qtyOptional = row.priceMode === 'perUnit' && (source === 'market' || typeof total === 'number');
  if (q === 'invalid' || (q !== null && q <= 0) || (q === null && !qtyOptional)) {
    const msg = q === 'invalid' ? MSG.number : source === 'costco' && row.priceMode === 'perUnit' && unitKind(row.unit) !== 'count' ? '請輸入重量或總價' : '請輸入數量';
    errors.push({ path: `${path}.quantity`, message: msg });
  }

  if (row.priceMode === 'lineTotal') {
    if (parseMoney(row.price) === 'invalid') errors.push({ path: `${path}.price`, message: MSG.money });
  } else {
    const p = parseDecimal(row.price);
    if (p === 'invalid') errors.push({ path: `${path}.price`, message: MSG.number });
    else if (p === null && source === 'costco') errors.push({ path: `${path}.price`, message: '請輸入價格' });
  }

  const w = parseDecimal(row.weightValue);
  if (w === 'invalid') errors.push({ path: `${path}.weightValue`, message: MSG.number });
}

export function validatePurchaseForm(form: PurchaseFormState): ValidationResult {
  const errors: FieldError[] = [];
  if (!isValidDateString(form.date)) errors.push({ path: 'date', message: '請選擇日期' });

  if (form.source === 'market') {
    const stalls = form.stalls.map((s, i) => [s, i] as const).filter(([s]) => !isBlankStall(s));
    if (stalls.length === 0) errors.push({ path: 'stalls', message: '請至少輸入一個攤位的金額或食材' });
    for (const [s, si] of stalls) {
      const paid = parseMoney(s.paidAmount);
      if (paid === 'invalid') errors.push({ path: `stalls.${si}.paidAmount`, message: MSG.money });
      const rows = s.items.map((r, i) => [r, i] as const).filter(([r]) => !isBlankRow(r));
      rows.forEach(([r, ri]) => checkRow(r, `stalls.${si}.items.${ri}`, 'market', errors));
      const anyPriced = rows.some(([r]) => rowSubtotal(r) !== null);
      if (paid === null && !anyPriced) {
        errors.push({ path: `stalls.${si}.paidAmount`, message: '請輸入這攤的實付金額，或至少一項價格' });
      }
    }
  } else {
    const rows = form.items.map((r, i) => [r, i] as const).filter(([r]) => !isBlankRow(r));
    if (rows.length === 0) errors.push({ path: 'items', message: '請至少新增一項商品' });
    rows.forEach(([r, ri]) => checkRow(r, `items.${ri}`, 'costco', errors));
  }
  return { ok: errors.length === 0, errors };
}

export function validateIngredient(
  draft: Pick<Ingredient, 'name' | 'category'> & { id?: string },
  existing: ReadonlyArray<Ingredient>,
): ValidationResult {
  const errors: FieldError[] = [];
  const name = draft.name.trim();
  if (name === '') errors.push({ path: 'name', message: '請輸入食材名稱' });
  else if (existing.some((e) => e.id !== draft.id && e.category === draft.category && e.name === name)) {
    errors.push({ path: 'name', message: '同分類已有相同名稱的食材' });
  }
  return { ok: errors.length === 0, errors };
}
