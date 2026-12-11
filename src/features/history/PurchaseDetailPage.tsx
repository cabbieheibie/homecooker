import { useParams } from 'react-router-dom';
import { Bullets, PageHeader, Slot, Stack } from '../../components/ui';

export function PurchaseDetailPage() {
  const { id } = useParams();
  return (
    <>
      <PageHeader title="採買明細" back="/history" />
      <Stack>
        <Slot title="標頭" phase="Phase 2">
          <Bullets items={['日期、通路、總金額、備註']} />
        </Slot>
        <Slot title="菜市場：各攤位" phase="Phase 2">
          <Bullets items={['攤位名稱、實付金額', '食材：數量、單位、重量、個別價格（未知顯示「—」）', '差額：「未拆分 N 元」']} />
        </Slot>
        <Slot title="好市多：商品表" phase="Phase 2">
          <Bullets items={['名稱、數量、單件價格、包裝規格、小計、單價']} />
        </Slot>
        <Slot title="操作" phase="Phase 2">
          <Bullets items={['編輯 → /purchases/' + (id ?? ':id') + '/edit', '刪除 → 確認對話框「確定刪除這筆採買？刪除後無法復原」']} />
        </Slot>
      </Stack>
    </>
  );
}
