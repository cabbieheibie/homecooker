import { Link } from 'react-router-dom';
import { currentMonthTW, formatMonthLabel } from '../../domain/date';
import { Bullets, FlowLink, PageHeader, Slot, Stack } from '../../components/ui';
import { routes } from '../../app/routes';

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
        <Slot title="最近 3 筆採買" phase="Phase 2">
          <Bullets items={['日期、通路、金額；點選進入明細', '「查看全部」→ 採買紀錄']} />
        </Slot>
        <FlowLink to={routes.reports}>📊 月報／年報</FlowLink>
      </Stack>
    </>
  );
}
