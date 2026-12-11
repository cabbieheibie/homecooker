import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { DB_SCHEMA_VERSION, db, getSetting, SETTING_KEYS } from '../../db/db';
import { Card, ComingSoon, PageHeader } from '../../components/ui';

const WEIGHT_LABEL: Record<string, string> = { jin: '台斤', kg: '公斤', g: '公克' };

export function SettingsPage() {
  const defaultUnit = useLiveQuery(() => getSetting(SETTING_KEYS.defaultWeightUnit, 'jin'));
  const counts = useLiveQuery(async () => ({
    purchases: await db.purchases.count(),
    ingredients: await db.ingredients.count(),
  }));
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [usage, setUsage] = useState<string>('');

  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null));
    navigator.storage
      ?.estimate?.()
      .then((e) => setUsage(e.usage !== undefined ? `${(e.usage / 1024).toFixed(0)} KB` : ''))
      .catch(() => undefined);
  }, []);

  return (
    <>
      <PageHeader title="設定" />
      <Card>
        <Row label="預設重量單位" value={defaultUnit ? WEIGHT_LABEL[defaultUnit] ?? defaultUnit : '—'} />
        <Row label="採買紀錄" value={counts ? `${counts.purchases} 筆` : '—'} />
        <Row label="食材資料" value={counts ? `${counts.ingredients} 筆` : '—'} />
        <Row
          label="持久儲存"
          value={persisted === null ? '不支援／未知' : persisted ? '已啟用' : '未啟用（建議加入主畫面）'}
        />
        {usage && <Row label="已使用空間" value={usage} />}
        <Row label="資料庫版本" value={`v${DB_SCHEMA_VERSION}`} />
        <Row label="App 版本" value={__APP_VERSION__} last />
      </Card>
      <div className="mt-4">
        <ComingSoon phase="Phase 5" items={['JSON 完整備份', 'JSON 匯入（覆蓋／合併）', '最後備份日期']} />
      </div>
      <p className="mt-4 px-5 text-xs leading-relaxed text-muted">
        所有資料只存在這支手機的瀏覽器裡，不會上傳到任何伺服器。清除 Safari 網站資料或換手機前，請先備份。
      </p>
    </>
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
