import { Bullets, PageHeader, Slot, Stack } from '../../components/ui';
import { SaveBar } from './SaveBar';

/** 好市多：商品清單式記帳 */
export function CostcoFormPage({ purchaseId }: { purchaseId: string | null }) {
  return (
    <>
      <PageHeader title={purchaseId ? '編輯好市多採買' : '🛒 好市多'} back={purchaseId ? `/purchases/${purchaseId}` : '/new'} />
      <Stack>
        <Slot title="日期＋備註" phase="Phase 2" />
        <Slot title="商品列（可新增多項）" phase="Phase 2">
          <Bullets
            items={[
              '商品名稱（食材選擇器）',
              '購買數量、單件價格（必填）',
              '包裝規格：數值＋單位（g / kg / 台斤 / ml / L / 顆…，必填）',
              '即時顯示：小計＝數量 × 單件價格',
              '即時顯示單價：元/kg、元/100g（重量）；元/L、元/100ml（容量）；元/顆（數量）',
              '「＋ 新增商品」',
            ]}
          />
        </Slot>
        <Slot title="草稿自動儲存" phase="Phase 2" />
      </Stack>
      <SaveBar />
    </>
  );
}
