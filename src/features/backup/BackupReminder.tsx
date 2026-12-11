import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { getLastBackupAt } from '../../db/backupRepo';
import { daysSince } from './backupIO';
import { routes } from '../../app/routes';

/** 首頁提醒：有採買紀錄且超過 7 天沒備份 */
export function BackupReminder() {
  const state = useLiveQuery(async () => ({ count: await db.purchases.count(), last: await getLastBackupAt() }), []);
  if (!state || state.count === 0) return null;
  const days = daysSince(state.last);
  if (days !== null && days < 7) return null;
  return (
    <Link to={routes.backup} className="mx-4 flex items-center gap-3 rounded-2xl border border-tomato/30 bg-tomato-soft px-4 py-3 text-sm" data-testid="backup-reminder">
      <span className="text-xl">💾</span>
      <span className="flex-1">
        {days === null ? '還沒有備份過資料' : `已經 ${days} 天沒有備份`}
        <span className="block text-xs text-muted">資料只存在這支手機，建議定期備份</span>
      </span>
      <span className="text-muted">›</span>
    </Link>
  );
}
