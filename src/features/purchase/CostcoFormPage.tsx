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
              '數量＋單位＋單價（必填），小計＝數量 × 單價 自動計算',
              '肉類預設：公斤計價，例：雞腿 2 公斤 × 215 元/公斤 → 自動顯示 430 元',
              '包／盒／瓶計價：填單件價格＋包裝規格（g / kg / ml / L / 顆…，必填）',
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
