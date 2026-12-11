import Dexie, { type EntityTable } from 'dexie';
import type { Draft, Ingredient, Purchase, PurchaseItem, Setting, Stall } from '../domain/types';

/** 資料庫結構版本；JSON 備份也會記錄此版本，匯入時檢查相容性 */
export const DB_SCHEMA_VERSION = 1;
export const DB_NAME = 'home-cooking-tracker';

export class HomeCookingDB extends Dexie {
  purchases!: EntityTable<Purchase, 'id'>;
  stalls!: EntityTable<Stall, 'id'>;
  purchaseItems!: EntityTable<PurchaseItem, 'id'>;
  ingredients!: EntityTable<Ingredient, 'id'>;
  settings!: EntityTable<Setting, 'key'>;
  drafts!: EntityTable<Draft, 'id'>;

  constructor(name = DB_NAME) {
    super(name);
    // 注意：布林值無法當 IndexedDB 索引，isActive / isFavorite 在記憶體中篩選。
    this.version(DB_SCHEMA_VERSION).stores({
      purchases: 'id, date, source, [source+date], updatedAt',
      stalls: 'id, purchaseId',
      purchaseItems: 'id, purchaseId, stallId, ingredientId',
      ingredients: 'id, name, category',
      settings: 'key',
      drafts: 'id, source, updatedAt',
    });
  }
}

export const db = new HomeCookingDB();

/** 設定值的 key */
export const SETTING_KEYS = {
  defaultWeightUnit: 'defaultWeightUnit',
  lastBackupAt: 'lastBackupAt',
  seedVersion: 'seedVersion',
} as const;

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const row = await db.settings.get(key);
  return row === undefined ? fallback : (row.value as T);
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  await db.settings.put({ key, value });
}

/** 初始化：寫入預設設定（只寫入不存在的值，不覆蓋使用者設定） */
export async function initDatabase(database: HomeCookingDB = db): Promise<void> {
  await database.transaction('rw', database.settings, async () => {
    const unit = await database.settings.get(SETTING_KEYS.defaultWeightUnit);
    if (!unit) await database.settings.put({ key: SETTING_KEYS.defaultWeightUnit, value: 'jin' });
  });
}

/**
 * 請求「持久儲存」，降低 Safari 在空間不足時清除 IndexedDB 的機率。
 * iOS 上安裝至主畫面的 PWA 通常會被授予；瀏覽器分頁則不一定。
 */
export async function requestPersistentStorage(): Promise<boolean | null> {
  if (!navigator.storage?.persist) return null;
  try {
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return null;
  }
}
