import { backupFileName, type BackupFile } from '../../domain/backup';
import { todayTW } from '../../domain/date';

/**
 * 把備份檔交給使用者保存。
 * iPhone（含主畫面 PWA）優先使用分享選單 →「儲存到檔案」；不支援時改用下載。
 * 回傳 false 表示使用者取消。
 */
export async function deliverBackupFile(backup: BackupFile): Promise<boolean> {
  const name = backupFileName(todayTW());
  const json = JSON.stringify(backup, null, 2);
  const file = new File([json], name, { type: 'application/json' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] }) && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) {
    try {
      await nav.share({ files: [file], title: name });
      return true;
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return false;
      // 分享失敗就改用下載
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return true;
}

export function readFileText(f: File): Promise<string> {
  return f.text();
}

/** 距離最後備份幾天；從沒備份過回傳 null */
export function daysSince(iso: string | null, now = new Date()): number | null {
  if (!iso) return null;
  return Math.floor((now.getTime() - new Date(iso).getTime()) / 86_400_000);
}
