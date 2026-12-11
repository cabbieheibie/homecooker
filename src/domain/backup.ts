import { notImplemented } from './notImplemented';
import type { Ingredient, Purchase, PurchaseItem, Setting, Stall } from './types';

/**
 * JSON 備份格式（規格十）
 *
 * - 草稿（drafts）不備份。
 * - 匯入前先完整驗證；任何錯誤都不寫入，現有資料不受影響。
 * - 版本比目前 App 新 → 拒絕（請先更新 App）；版本較舊 → 先升級格式再匯入。
 */
export const BACKUP_APP_ID = 'home-cooking-tracker';

export interface BackupFile {
  app: typeof BACKUP_APP_ID;
  schemaVersion: number;
  appVersion: string;
  exportedAt: string;
  counts: { purchases: number; stalls: number; purchaseItems: number; ingredients: number };
  data: {
    purchases: Purchase[];
    stalls: Stall[];
    purchaseItems: PurchaseItem[];
    ingredients: Ingredient[];
    settings: Setting[];
  };
}

export type ImportMode = 'replace' | 'merge';

export type BackupCheck =
  | { ok: true; file: BackupFile; summary: string }
  | { ok: false; reason: string };

/** 解析並驗證檔案內容：格式、版本、必要欄位、關聯（明細的 purchaseId 必須存在…） */
export function parseBackup(_text: string, _currentSchemaVersion: number): BackupCheck {
  return notImplemented('parseBackup', 'Phase 5');
}

export interface MergePlan {
  toInsert: BackupFile['data'];
  toUpdate: BackupFile['data'];
  skipped: number;
}

/**
 * 合併規則
 * - 同 id：保留 updatedAt 較新的那筆（stalls/items 跟著所屬 purchase 走）。
 * - 同分類同名的食材視為同一筆，明細的 ingredientId 改指到既有食材。
 * - settings：保留目前手機上的設定，只補缺少的 key。
 */
export function planMerge(_incoming: BackupFile, _current: BackupFile['data']): MergePlan {
  return notImplemented('planMerge', 'Phase 5');
}

/** 備份檔名：家庭煮婦備份_2026-12-12.json */
export function backupFileName(_today: string): string {
  return notImplemented('backupFileName', 'Phase 5');
}
