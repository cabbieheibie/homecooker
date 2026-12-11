import { db as defaultDb, DB_SCHEMA_VERSION, type HomeCookingDB, SETTING_KEYS } from './db';
import { makeBackupFile, planMerge, type BackupData, type BackupFile, type ImportMode } from '../domain/backup';
import { nowIso } from '../domain/date';

/**
 * 備份匯出／匯入（實際讀寫 IndexedDB）
 *
 * - 匯出：讀取全部資料 → BackupFile。下載成功後由 UI 呼叫 markBackedUp 記錄最後備份日期。
 * - 匯入：先用 parseBackup 驗證 → 使用者確認 → 單一 transaction 寫入；
 *   replace 會先清空再寫入，transaction 失敗則整批還原，不會只寫一半。
 */

async function readAll(database: HomeCookingDB): Promise<BackupData> {
  const [purchases, stalls, purchaseItems, ingredients, settings] = await Promise.all([
    database.purchases.toArray(),
    database.stalls.toArray(),
    database.purchaseItems.toArray(),
    database.ingredients.toArray(),
    database.settings.toArray(),
  ]);
  return { purchases, stalls, purchaseItems, ingredients, settings };
}

export async function exportBackup(appVersion: string, database: HomeCookingDB = defaultDb): Promise<BackupFile> {
  const data = await database.transaction('r', [database.purchases, database.stalls, database.purchaseItems, database.ingredients, database.settings], () =>
    readAll(database),
  );
  // 「最後備份日期」是這支手機的狀態，不放進備份
  data.settings = data.settings.filter((s) => s.key !== SETTING_KEYS.lastBackupAt);
  return makeBackupFile(data, DB_SCHEMA_VERSION, appVersion, nowIso());
}

export async function markBackedUp(database: HomeCookingDB = defaultDb): Promise<void> {
  await database.settings.put({ key: SETTING_KEYS.lastBackupAt, value: nowIso() });
}

export async function getLastBackupAt(database: HomeCookingDB = defaultDb): Promise<string | null> {
  return ((await database.settings.get(SETTING_KEYS.lastBackupAt))?.value as string | undefined) ?? null;
}

export async function importBackup(
  file: BackupFile,
  mode: ImportMode,
  database: HomeCookingDB = defaultDb,
): Promise<{ inserted: number; updated: number; skipped: number }> {
  const tables = [database.purchases, database.stalls, database.purchaseItems, database.ingredients, database.settings, database.drafts];
  return database.transaction('rw', tables, async () => {
    if (mode === 'replace') {
      const lastBackup = await database.settings.get(SETTING_KEYS.lastBackupAt);
      await Promise.all(tables.map((t) => t.clear()));
      const d = file.data;
      await database.purchases.bulkAdd(d.purchases);
      await database.stalls.bulkAdd(d.stalls);
      await database.purchaseItems.bulkAdd(d.purchaseItems);
      await database.ingredients.bulkAdd(d.ingredients);
      await database.settings.bulkPut(d.settings.filter((s) => s.key !== SETTING_KEYS.lastBackupAt));
      if (lastBackup) await database.settings.put(lastBackup);
      return { inserted: d.purchases.length + d.ingredients.length, updated: 0, skipped: 0 };
    }
    const plan = planMerge(file, await readAll(database));
    for (const id of plan.replacePurchaseIds) {
      await database.stalls.where('purchaseId').equals(id).delete();
      await database.purchaseItems.where('purchaseId').equals(id).delete();
    }
    await database.ingredients.bulkPut(plan.put.ingredients);
    await database.purchases.bulkPut(plan.put.purchases);
    await database.stalls.bulkPut(plan.put.stalls);
    await database.purchaseItems.bulkPut(plan.put.purchaseItems);
    await database.settings.bulkPut(plan.put.settings);
    return { inserted: plan.inserted, updated: plan.updated, skipped: plan.skipped };
  });
}
