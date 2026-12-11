import { Bullets, PageHeader, Slot, Stack } from '../../components/ui';

export function PriceDetailPage() {
  return (
    <>
      <PageHeader title="食材價格" back="/prices" />
      <Stack>
        <Slot title="期間：近 3／6／12 個月／全部；基準：台斤／100g／kg" phase="Phase 4" />
        <Slot title="統計卡" phase="Phase 4">
          <Bullets items={['最近一次價格、歷史最低、最高、平均單價', '最近購買日期']} />
        </Slot>
        <Slot title="價格變化折線圖" phase="Phase 4">
          <Bullets items={['菜市場、好市多分色']} />
        </Slot>
        <Slot title="通路價格比較" phase="Phase 4">
          <Bullets items={['菜市場平均 vs 好市多平均（同一基準才比）']} />
        </Slot>
        <Slot title="價格紀錄清單" phase="Phase 4">
          <Bullets items={['日期、通路、原始紀錄（例如 1 台斤 120 元）、換算單價', '「另有 N 次採買沒有個別價格，未納入統計」']} />
        </Slot>
      </Stack>
    </>
  );
}
