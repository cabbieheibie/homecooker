import { useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { DB_SCHEMA_VERSION } from '../../db/db';
import { exportBackup, getLastBackupAt, importBackup, markBackedUp } from '../../db/backupRepo';
import { parseBackup, type BackupFile, type ImportMode } from '../../domain/backup';
import { PageHeader } from '../../components/ui';
import { SegmentedControl } from '../../components/SegmentedControl';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { showToast } from '../../components/Toast';
import { routes } from '../../app/routes';
import { daysSince, deliverBackupFile } from './backupIO';

function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso));
}

export function BackupPage() {
  const last = useLiveQuery(() => getLastBackupAt(), []);
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<{ file: BackupFile; summary: string; name: string } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [mode, setMode] = useState<ImportMode>('merge');
  const [confirm, setConfirm] = useState(false);

  const onExport = async () => {
    setBusy(true);
    try {
      const ok = await deliverBackupFile(await exportBackup(__APP_VERSION__));
      if (ok) {
        await markBackedUp();
        showToast('備份完成');
      }
    } catch (e) {
      showToast(`備份失敗：${e instanceof Error ? e.message : '未知錯誤'}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  const onPickFile = async (f: File | undefined) => {
    setImportError(null);
    setPending(null);
    if (!f) return;
    const r = parseBackup(await f.text(), DB_SCHEMA_VERSION);
    if (!r.ok) {
      setImportError(r.reason);
      return;
    }
    setPending({ file: r.file, summary: r.summary, name: f.name });
  };

  const doImport = async () => {
    if (!pending) return;
    setConfirm(false);
    setBusy(true);
    try {
      const r = await importBackup(pending.file, mode);
      showToast(mode === 'replace' ? '已還原備份' : `已合併：新增 ${r.inserted}、更新 ${r.updated} 筆`);
      setPending(null);
    } catch (e) {
      setImportError(`匯入失敗，現有資料沒有變動。（${e instanceof Error ? e.message : '未知錯誤'}）`);
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const days = daysSince(last ?? null);

  return (
    <>
      <PageHeader title="備份與還原" back={routes.settings} />
      <div className="mx-4 space-y-3">
        <section className="rounded-2xl border border-line bg-paper p-4">
          <p className="text-xs text-muted">最後備份</p>
          <p className="mt-0.5 text-lg font-semibold" data-testid="last-backup">
            {last ? formatDateTime(last) : '還沒有備份過'}
          </p>
          {days !== null && days >= 7 && <p className="text-xs text-tomato">已經 {days} 天沒有備份</p>}
          <button type="button" disabled={busy} className="mt-3 h-12 w-full rounded-xl bg-leaf font-medium text-white disabled:opacity-50" onClick={() => void onExport()}>
            💾 匯出完整備份
          </button>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            包含所有採買紀錄、攤位、明細、食材資料與設定。iPhone 會開啟分享選單，選「儲存到檔案」存到 iCloud Drive 最安全。
          </p>
        </section>

        <section className="rounded-2xl border border-line bg-paper p-4">
          <h2 className="font-semibold">匯入備份</h2>
          <label className="mt-3 flex h-12 w-full cursor-pointer items-center justify-center rounded-xl border border-dashed border-leaf/60 text-sm text-leaf-dark active:bg-leaf-soft">
            📂 選擇備份檔（.json）
            <input
              ref={fileInput}
              type="file"
              accept="application/json,.json"
              aria-label="選擇備份檔"
              className="sr-only"
              onChange={(e) => void onPickFile(e.target.files?.[0])}
            />
          </label>
          {importError && (
            <p className="mt-3 rounded-xl bg-tomato-soft px-3 py-2 text-sm text-tomato" role="alert">
              {importError}
            </p>
          )}
          {pending && (
            <div className="mt-3 space-y-3">
              <div className="rounded-xl bg-leaf-soft px-3 py-2 text-sm">
                <p className="font-medium">✅ 檔案檢查通過</p>
                <p className="text-xs text-muted">{pending.name}</p>
                <p className="mt-1" data-testid="import-summary">
                  {pending.summary}
                </p>
              </div>
              <SegmentedControl<ImportMode>
                ariaLabel="匯入方式"
                value={mode}
                onChange={setMode}
                options={[
                  { value: 'merge', label: '合併' },
                  { value: 'replace', label: '完整覆蓋' },
                ]}
              />
              <p className="text-xs leading-relaxed text-muted">
                {mode === 'merge'
                  ? '合併：保留手機上現有的資料，加入備份裡沒有的紀錄；同一筆紀錄以較新的版本為準。'
                  : '完整覆蓋：先清空手機上的所有資料，再換成備份檔的內容。手機上較新的紀錄會消失。'}
              </p>
              <button
                type="button"
                disabled={busy}
                className={`h-12 w-full rounded-xl font-medium text-white disabled:opacity-50 ${mode === 'replace' ? 'bg-tomato' : 'bg-leaf'}`}
                onClick={() => setConfirm(true)}
              >
                {mode === 'replace' ? '完整覆蓋匯入' : '合併匯入'}
              </button>
            </div>
          )}
        </section>
        <p className="px-1 text-xs leading-relaxed text-muted">
          換手機時：舊手機「匯出完整備份」→ 新手機安裝 App →「匯入備份」選「完整覆蓋」。
        </p>
      </div>

      <ConfirmDialog
        open={confirm}
        title={mode === 'replace' ? '確定完整覆蓋？' : '確定合併匯入？'}
        message={mode === 'replace' ? `手機上現有的資料會全部被取代成：\n${pending?.summary ?? ''}\n此動作無法復原，建議先匯出目前的備份。` : `將把備份內容（${pending?.summary ?? ''}）合併到手機上。`}
        confirmText={mode === 'replace' ? '覆蓋' : '合併'}
        danger={mode === 'replace'}
        onCancel={() => setConfirm(false)}
        onConfirm={() => void doImport()}
      />
    </>
  );
}
