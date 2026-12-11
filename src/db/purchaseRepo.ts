import { notImplemented } from '../domain/notImplemented';
import type { CategoryId, PurchaseBundle, PurchaseFormState, PurchaseSource } from '../domain/types';

/**
 * 採買資料存取
 *
 * 規則
 * - 存檔、刪除都在單一 Dexie transaction 內完成（purchases + stalls + purchaseItems），
 *   不會出現「採買存了、明細沒存」的半套資料。
 * - 存檔前先跑 validatePurchaseForm，失敗則丟出錯誤、不寫入。
 * - 編輯：先刪除該採買原有的 stalls / items，再寫入新的（id 盡量沿用）。
 * - 存檔成功後刪除對應草稿。
 */

export interface PurchaseFilter {
  /** YYYY-MM-DD，含頭尾 */
  from?: string;
  to?: string;
  source?: PurchaseSource;
  /** 食材名稱關鍵字（比對 itemNameSnapshot） */
  keyword?: string;
  category?: CategoryId;
}

/** 新增或更新；回傳 purchaseId */
export async function savePurchase(_form: PurchaseFormState, _purchaseId: string | null): Promise<string> {
  return notImplemented('savePurchase', 'Phase 2');
}

export async function getPurchaseBundle(_purchaseId: string): Promise<PurchaseBundle | undefined> {
  return notImplemented('getPurchaseBundle', 'Phase 2');
}

/** 依條件查詢，新到舊排序 */
export async function listPurchaseBundles(_filter: PurchaseFilter): Promise<PurchaseBundle[]> {
  return notImplemented('listPurchaseBundles', 'Phase 2');
}

/** 刪除採買與其所有攤位、明細（UI 需先確認） */
export async function deletePurchase(_purchaseId: string): Promise<void> {
  return notImplemented('deletePurchase', 'Phase 2');
}

/** 最近購買過的食材（新增採買時的「最近」清單） */
export async function recentIngredientIds(_limit: number): Promise<string[]> {
  return notImplemented('recentIngredientIds', 'Phase 2');
}
