import { Bullets, PageHeader, Slot, Stack } from '../../components/ui';

export function ReportsPage() {
  return (
    <>
      <PageHeader title="月報／年報" back="/" />
      <Stack>
        <Slot title="切換：月報｜年報 ＋ 期間選擇" phase="Phase 4" />
        <p className="px-5 pt-1 text-xs font-semibold text-muted">月報</p>
        <Slot title="月份摘要" phase="Phase 4">
          <Bullets items={['總伙食費、菜市場、好市多', '採買次數、平均每次金額', '與上個月比較']} />
        </Slot>
        <Slot title="食材分類支出（長條圖）" phase="Phase 4">
          <Bullets
            items={[
              '只計算有個別價格的明細',
              '整攤差額與只有總價的攤位 → 另列「未拆分金額」',
              '各分類＋未拆分金額＝當月總伙食費',
            ]}
          />
        </Slot>
        <Slot title="支出最高的食材 Top 10" phase="Phase 4" />

        <p className="px-5 pt-1 text-xs font-semibold text-muted">年報</p>
        <Slot title="全年伙食費＋每月支出趨勢（折線圖）" phase="Phase 4" />
        <Slot title="菜市場與好市多比例（圓餅圖）" phase="Phase 4" />
        <Slot title="每月最高與最低支出" phase="Phase 4" />
        <Slot title="年度食材支出排行" phase="Phase 4" />
      </Stack>
    </>
  );
}
