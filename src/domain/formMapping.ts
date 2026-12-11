import { notImplemented } from './notImplemented';
import type { PurchaseBundle, PurchaseFormState, PurchaseSource } from './types';

/**
 * 表單狀態 ⇄ 資料庫資料 的轉換（純函式，可單元測試）。
 * 存檔時由此重新計算 stall.totalAmount、item.subtotal、purchase.totalAmount。
 */

/** 新的空白表單：日期預設今天、菜市場預設 1 個攤位、重量預設台斤 */
export function emptyForm(_source: PurchaseSource, _today: string): PurchaseFormState {
  return notImplemented('emptyForm', 'Phase 2');
}

/** 表單 → 要寫入資料庫的資料（保留既有 id 以便編輯） */
export function formToBundle(
  _form: PurchaseFormState,
  _existing: { purchaseId: string; createdAt: string } | null,
  _now: string,
): PurchaseBundle {
  return notImplemented('formToBundle', 'Phase 2');
}

/** 資料庫資料 → 表單（編輯既有紀錄） */
export function bundleToForm(_bundle: PurchaseBundle): PurchaseFormState {
  return notImplemented('bundleToForm', 'Phase 2');
}
