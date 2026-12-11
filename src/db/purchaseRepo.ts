import { db as defaultDb, type HomeCookingDB } from './db';
import { draftId } from './draftRepo';
import { formToBundle } from '../domain/formMapping';
import { FormValidationError, validatePurchaseForm } from '../domain/validation';
import { nowIso } from '../domain/date';
import type { CategoryId, PurchaseBundle, PurchaseFormState, PurchaseSource } from '../domain/types';

/**
 * 採買資料存取
 *
 * 規則
 * - 存檔、刪除都在單一 Dexie transaction 內完成（purchases + stalls + purchaseItems + drafts），
 *   不會出現「採買存了、明細沒存」的半套資料。
 * - 存檔前先跑 validatePurchaseForm，失敗則丟出 FormValidationError、不寫入。
 * - 編輯：刪除該採買原有的 stalls / items 後寫入新的（表單列的 key 就是 id，所以 id 沿用）。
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
export async function savePurchase(
  form: PurchaseFormState,
  purchaseId: string | null,
  database: HomeCookingDB = defaultDb,
): Promise<string> {
  const v = validatePurchaseForm(form);
  if (!v.ok) throw new FormValidationError(v.errors);

  return database.transaction('rw', [database.purchases, database.stalls, database.purchaseItems, database.drafts], async () => {
    let existing: { purchaseId: string; createdAt: string } | null = null;
    if (purchaseId) {
      const old = await database.purchases.get(purchaseId);
      if (!old) throw new Error('這筆紀錄已被刪除，無法儲存修改');
      existing = { purchaseId, createdAt: old.createdAt };
      await database.stalls.where('purchaseId').equals(purchaseId).delete();
      await database.purchaseItems.where('purchaseId').equals(purchaseId).delete();
    }
    const bundle = formToBundle(form, existing, nowIso());
    await database.purchases.put(bundle.purchase);
    if (bundle.stalls.length) await database.stalls.bulkPut(bundle.stalls);
    if (bundle.items.length) await database.purchaseItems.bulkPut(bundle.items);
    await database.drafts.delete(draftId(form.source, purchaseId));
    return bundle.purchase.id;
  });
}

export async function getPurchaseBundle(purchaseId: string, database: HomeCookingDB = defaultDb): Promise<PurchaseBundle | undefined> {
  return database.transaction('r', [database.purchases, database.stalls, database.purchaseItems], async () => {
    const purchase = await database.purchases.get(purchaseId);
    if (!purchase) return undefined;
    const [stalls, items] = await Promise.all([
      database.stalls.where('purchaseId').equals(purchaseId).sortBy('sortOrder'),
      database.purchaseItems.where('purchaseId').equals(purchaseId).sortBy('sortOrder'),
    ]);
    return { purchase, stalls, items };
  });
}

/** 依條件查詢，新到舊排序 */
export async function listPurchaseBundles(filter: PurchaseFilter = {}, database: HomeCookingDB = defaultDb): Promise<PurchaseBundle[]> {
  return database.transaction('r', [database.purchases, database.stalls, database.purchaseItems], async () => {
    const from = filter.from ?? '0000-01-01';
    const to = filter.to ?? '9999-12-31';
    let purchases = await database.purchases.where('date').between(from, to, true, true).toArray();
    if (filter.source) purchases = purchases.filter((p) => p.source === filter.source);
    const ids = purchases.map((p) => p.id);
    const [stalls, items] = await Promise.all([
      database.stalls.where('purchaseId').anyOf(ids).toArray(),
      database.purchaseItems.where('purchaseId').anyOf(ids).toArray(),
    ]);
    const keyword = filter.keyword?.trim();
    const bundles = purchases
      .map((purchase) => ({
        purchase,
        stalls: stalls.filter((s) => s.purchaseId === purchase.id).sort((a, b) => a.sortOrder - b.sortOrder),
        items: items.filter((i) => i.purchaseId === purchase.id).sort((a, b) => a.sortOrder - b.sortOrder),
      }))
      .filter(
        (b) =>
          (!keyword || b.items.some((i) => i.itemNameSnapshot.includes(keyword))) &&
          (!filter.category || b.items.some((i) => i.categorySnapshot === filter.category)),
      );
    return bundles.sort(
      (a, b) => b.purchase.date.localeCompare(a.purchase.date) || b.purchase.createdAt.localeCompare(a.purchase.createdAt),
    );
  });
}

/** 刪除採買與其所有攤位、明細、編輯草稿（UI 需先確認） */
export async function deletePurchase(purchaseId: string, database: HomeCookingDB = defaultDb): Promise<void> {
  await database.transaction('rw', [database.purchases, database.stalls, database.purchaseItems, database.drafts], async () => {
    const p = await database.purchases.get(purchaseId);
    await database.stalls.where('purchaseId').equals(purchaseId).delete();
    await database.purchaseItems.where('purchaseId').equals(purchaseId).delete();
    await database.purchases.delete(purchaseId);
    if (p) await database.drafts.delete(draftId(p.source, purchaseId));
  });
}

/** 最近購買過的食材（新增採買時的「最近」清單），新到舊、不重複 */
export async function recentIngredientIds(limit: number, database: HomeCookingDB = defaultDb): Promise<string[]> {
  const recent = await database.purchases.orderBy('date').reverse().limit(30).toArray();
  const items = await database.purchaseItems.where('purchaseId').anyOf(recent.map((p) => p.id)).toArray();
  const order = new Map(recent.map((p, i) => [p.id, i]));
  items.sort((a, b) => order.get(a.purchaseId)! - order.get(b.purchaseId)! || a.sortOrder - b.sortOrder);
  const out: string[] = [];
  for (const it of items) {
    if (it.ingredientId && !out.includes(it.ingredientId)) out.push(it.ingredientId);
    if (out.length >= limit) break;
  }
  return out;
}
