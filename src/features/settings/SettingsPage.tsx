import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { DB_SCHEMA_VERSION, db, getSetting, setSetting, SETTING_KEYS } from '../../db/db';
import { SegmentedControl } from '../../components/SegmentedControl';
import { checkForUpdate, installUpdate, type UpdateCheckResult } from '../../app/pwaUpdate';
import { getLastBackupAt } from '../../db/backupRepo';
import { toTaiwanDate } from '../../domain/date';
import { Card, FlowLink, PageHeader, Stack } from '../../components/ui';
import { routes } from '../../app/routes';

const WEIGHT_LABEL: Record<string, string> = { jin: '台斤', kg: '公斤', g: '公克' };

export function SettingsPage() {
  const defaultUnit = useLiveQuery(() => getSetting(SETTING_KEYS.defaultWeightUnit, 'jin'));
  const counts = useLiveQuery(async () => ({
    purchases: await db.purchases.count(),
    ingredients: await db.ingredients.count(),
  }));
  const lastBackup = useLiveQuery(() => getLastBackupAt(), []);
  const [persisted, setPersisted] = useState<boolean | null>(null);

  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null));
  }, []);

  return (
    <>
      <PageHeader title="設定" />
      <Stack>
        <FlowLink to={routes.ingredients}>🥕 食材管理</FlowLink>
        <FlowLink to={routes.backup}>💾 備份與還原{lastBackup !== undefined && <span className="ml-2 text-xs text-muted">{lastBackup ? `上次 ${toTaiwanDate(new Date(lastBackup))}` : '尚未備份'}</span>}</FlowLink>
        <Card>
          <p className="mb-2 text-sm">預設重量單位（新食材、自由輸入時使用）</p>
          <SegmentedControl
            ariaLabel="預設重量單位"
            value={(defaultUnit ?? 'jin') as 'jin' | 'g' | 'kg'}
            onChange={(v) => void setSetting(SETTING_KEYS.defaultWeightUnit, v)}
            options={[
              { value: 'jin', label: '台斤' },
              { value: 'g', label: '公克' },
              { value: 'kg', label: '公斤' },
            ]}
          />
        </Card>
        <Card>
          <Row label="預設重量單位" value={defaultUnit ? (WEIGHT_LABEL[defaultUnit] ?? defaultUnit) : '—'} />
          <Row label="採買紀錄" value={counts ? `${counts.purchases} 筆` : '—'} />
          <Row label="食材資料" value={counts ? `${counts.ingredients} 筆` : '—'} />
          <Row label="持久儲存" value={persisted === null ? '不支援／未知' : persisted ? '已啟用' : '未啟用（建議加入主畫面）'} />
          <Row label="資料庫版本" value={`v${DB_SCHEMA_VERSION}`} />
          <VersionRow />
        </Card>
        <p className="px-5 text-xs leading-relaxed text-muted">
          所有資料只存在這支手機的瀏覽器裡，不會上傳到任何伺服器。清除 Safari 網站資料或換手機前，請先備份。
        </p>
      </Stack>
    </>
  );
}

const RESULT_TEXT: Record<UpdateCheckResult, string> = {
  'update-ready': '發現新版本，可以更新了',
  latest: '已經是最新版本',
  offline: '目前沒有網路，連上網路後再檢查',
  unsupported: '這個瀏覽器不支援自動更新，請重新整理頁面',
  error: '檢查失敗，請稍後再試',
};

/** App 版本＋檢查更新 */
function VersionRow() {
  const [state, setState] = useState<'idle' | 'checking' | UpdateCheckResult>('idle');
  const [installing, setInstalling] = useState(false);
  return (
    <div className="py-2.5 text-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="text-muted">App 版本</span>
        <div className="flex items-center gap-2">
          <span className="tabular" data-testid="app-version">
            {__APP_VERSION__}
          </span>
          <button
            type="button"
            disabled={state === 'checking' || installing}
            className="rounded-full bg-leaf-soft px-3 py-1 text-xs font-medium text-leaf-dark active:bg-leaf/20 disabled:opacity-50"
            onClick={async () => {
              setState('checking');
              setState(await checkForUpdate());
            }}
          >
            {state === 'checking' ? '檢查中…' : '檢查更新'}
          </button>
        </div>
      </div>
      {state !== 'idle' && state !== 'checking' && (
        <div
          className={`mt-2 rounded-xl px-3 py-2 text-xs ${state === 'update-ready' ? 'bg-leaf-soft text-leaf-dark' : state === 'latest' ? 'bg-cream text-muted' : 'bg-tomato-soft text-tomato'}`}
          role="status"
          data-testid="update-status"
        >
          <p>{RESULT_TEXT[state]}</p>
          {state === 'update-ready' && (
            <>
              <p className="mt-0.5 text-muted">更新只會換掉 App 程式，記帳資料都存在手機裡，不受影響。</p>
              <button
                type="button"
                disabled={installing}
                className="mt-2 h-9 w-full rounded-lg bg-leaf text-sm font-medium text-white disabled:opacity-60"
                onClick={async () => {
                  setInstalling(true);
                  await installUpdate();
                }}
              >
                {installing ? '更新中…' : '立即更新'}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Row({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <div className={`flex items-center justify-between py-2.5 text-sm ${last ? '' : 'border-b border-line'}`}>
      <span className="text-muted">{label}</span>
      <span className="tabular">{value}</span>
    </div>
  );
}
