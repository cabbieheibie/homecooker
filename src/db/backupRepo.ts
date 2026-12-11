import { notImplemented } from '../domain/notImplemented';
import type { BackupFile, ImportMode } from '../domain/backup';

/**
 * 備份匯出／匯入（實際讀寫 IndexedDB）
 *
 * - 匯出：讀取全部資料 → BackupFile → 下載 .json（iPhone 會跳出「儲存到檔案」）→ 記錄最後備份日期。
 * - 匯入：parseBackup 驗證通過 → 使用者確認 → 單一 transaction 寫入；
 *   replace 模式會先清空再寫入，transaction 失敗則整批還原，不會只寫一半。
 */

export async function exportBackup(): Promise<BackupFile> {
  return notImplemented('exportBackup', 'Phase 5');
}

export async function importBackup(_file: BackupFile, _mode: ImportMode): Promise<{ inserted: number; updated: number }> {
  return notImplemented('importBackup', 'Phase 5');
}

export async function getLastBackupAt(): Promise<string | null> {
  return notImplemented('getLastBackupAt', 'Phase 5');
}
