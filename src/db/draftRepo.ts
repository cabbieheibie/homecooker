import { db as defaultDb, type HomeCookingDB } from './db';
import { nowIso } from '../domain/date';
import type { Draft, PurchaseFormState, PurchaseSource } from '../domain/types';

/**
 * 草稿：表單每次變動後 0.5 秒自動存進 IndexedDB。
 * 新增採買頁面打開時，若有草稿就詢問「繼續上次未完成的紀錄？」
 */

export function draftId(source: PurchaseSource, purchaseId: string | null): string {
  return purchaseId ? `edit-${purchaseId}` : `new-${source}`;
}

export async function saveDraft(form: PurchaseFormState, purchaseId: string | null, database: HomeCookingDB = defaultDb): Promise<void> {
  await database.drafts.put({
    id: draftId(form.source, purchaseId),
    source: form.source,
    purchaseId,
    payload: form,
    updatedAt: nowIso(),
  });
}

export async function getDraft(id: string, database: HomeCookingDB = defaultDb): Promise<Draft | undefined> {
  return database.drafts.get(id);
}

export async function deleteDraft(id: string, database: HomeCookingDB = defaultDb): Promise<void> {
  await database.drafts.delete(id);
}
