import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { db } from '../../db/db';
import { currentMonthTW, formatMonthLabel } from '../../domain/date';
import { Card, ComingSoon, PageHeader } from '../../components/ui';

export function HomePage() {
  const month = currentMonthTW();
  // 直接從 IndexedDB 讀取實際資料（目前尚無採買功能，所以會是 0）
  const monthPurchases = useLiveQuery(
    () => db.purchases.where('date').between(`${month}-01`, `${month}-31`, true, true).toArray(),
    [month],
  );
  const total = monthPurchases?.reduce((s, p) => s + p.totalAmount, 0) ?? 0;

  return (
    <>
      <PageHeader
        title="家庭煮婦"
        subtitle={formatMonthLabel(month)}
        right={
          <img
            src={`${import.meta.env.BASE_URL}icons/icon-192.png`}
            alt=""
            className="h-12 w-12 rounded-[14px] shadow-sm"
          />
        }
      />
      <Card>
        <p className="text-sm text-muted">本月伙食費</p>
        <p className="tabular mt-1 text-4xl font-bold">
          <span className="mr-1 text-xl font-medium text-muted">NT$</span>
          {monthPurchases === undefined ? '—' : total.toLocaleString('zh-TW')}
        </p>
        <p className="mt-1 text-sm text-muted">
          {monthPurchases === undefined ? '讀取中…' : `本月採買 ${monthPurchases.length} 次`}
        </p>
        <Link
          to="/new"
          className="mt-4 flex h-12 items-center justify-center rounded-xl bg-leaf text-base font-medium text-white active:bg-leaf-dark"
        >
          ＋ 新增採買
        </Link>
      </Card>
      <div className="mt-4">
        <ComingSoon
          phase="Phase 4"
          items={['菜市場／好市多支出拆分', '平均每次採買金額', '與上個月比較', '切換月份']}
        />
      </div>
    </>
  );
}
