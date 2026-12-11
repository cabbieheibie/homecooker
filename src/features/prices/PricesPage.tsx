import { Bullets, PageHeader, Slot, Stack } from '../../components/ui';

export function PricesPage() {
  return (
    <>
      <PageHeader title="價格追蹤" subtitle="同一食材的價格變化" />
      <Stack>
        <Slot title="搜尋＋分類標籤" phase="Phase 4" />
        <Slot title="食材清單（只列有價格紀錄的）" phase="Phase 4">
          <Bullets items={['食材名稱、最近一次單價（主要比較基準）、最近購買日期', '與平均相比：偏貴／偏便宜', '點選 → 價格詳細頁']} />
        </Slot>
      </Stack>
    </>
  );
}
