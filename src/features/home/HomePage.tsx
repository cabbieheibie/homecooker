import { Link } from 'react-router-dom';
import { currentMonthTW, formatMonthLabel } from '../../domain/date';
import { Bullets, FlowLink, PageHeader, Slot, Stack } from '../../components/ui';
import { routes } from '../../app/routes';
import { useLiveQuery } from 'dexie-react-hooks';
import { listPurchaseBundles } from '../../db/purchaseRepo';
import { PurchaseCard } from '../history/PurchaseCard';

function RecentPurchases() {
  const recent = useLiveQuery(async () => (await listPurchaseBundles()).slice(0, 3), []);
  if (!recent || recent.length === 0) return null;
  return (
    <section className="mx-4">
      <div className="mb-1.5 flex items-center justify-between px-1">
        <h2 className="text-sm font-semibold">最近採買</h2>
        <Link to={routes.history} className="text-xs text-leaf-dark">
          查看全部 ›
        </Link>
      </div>
      <div className="space-y-2">
        {recent.map((b) => (
          <PurchaseCard key={b.purchase.id} bundle={b} />
        ))}
      </div>
    </section>
  );
}

export function HomePage() {
  const month = currentMonthTW();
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
      <Stack>
        <Slot title="月份切換" phase="Phase 4">
          <Bullets items={['本月／上個月／自訂月份（MonthSwitcher）']} />
        </Slot>
        <Slot title="本月總支出（大數字）" phase="Phase 4">
          <Bullets items={['菜市場支出、好市多支出', '本月採買次數、平均每次採買金額', '與上個月相比：增減金額與比例（上月為 0 時不顯示比例）']} />
        </Slot>
        <Link
          to={routes.newPurchase}
          className="mx-4 flex h-12 items-center justify-center rounded-xl bg-leaf text-base font-medium text-white active:bg-leaf-dark"
        >
          ＋ 新增採買
        </Link>
        <RecentPurchases />
        <FlowLink to={routes.reports}>📊 月報／年報</FlowLink>
      </Stack>
    </>
  );
}
