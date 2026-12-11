import { notImplemented } from '../domain/notImplemented';
import type { Draft, PurchaseFormState, PurchaseSource } from '../domain/types';

/**
 * 草稿：表單每次變動後 0.5 秒自動存進 IndexedDB。
 * 新增採買頁面打開時，若有草稿就詢問「繼續上次未完成的紀錄？」
 */

export function draftId(_source: PurchaseSource, _purchaseId: string | null): string {
  return notImplemented('draftId', 'Phase 2');
}

export async function saveDraft(_form: PurchaseFormState, _purchaseId: string | null): Promise<void> {
  return notImplemented('saveDraft', 'Phase 2');
}

export async function getDraft(_id: string): Promise<Draft | undefined> {
  return notImplemented('getDraft', 'Phase 2');
}

export async function deleteDraft(_id: string): Promise<void> {
  return notImplemented('deleteDraft', 'Phase 2');
}
