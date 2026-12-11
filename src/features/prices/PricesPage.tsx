import { ComingSoon, PageHeader } from '../../components/ui';

export function PricesPage() {
  return (
    <>
      <PageHeader title="價格追蹤" subtitle="同一食材的價格變化" />
      <ComingSoon
        phase="Phase 4"
        items={['最近一次、最低、最高、平均單價', '價格變化折線圖', '菜市場 vs 好市多比價', '近 3／6／12 個月切換']}
      />
    </>
  );
}
