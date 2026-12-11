import { useParams } from 'react-router-dom';
import { Bullets, PageHeader, Slot } from '../../components/ui';

/**
 * 編輯既有採買：讀取 PurchaseBundle → 依 source 顯示 MarketFormPage 或 CostcoFormPage（帶入資料）。
 * 框架階段尚無資料可讀。
 */
export function EditPurchasePage() {
  const { id } = useParams();
  return (
    <>
      <PageHeader title="編輯採買" back={id ? `/purchases/${id}` : '/history'} />
      <Slot title="載入採買資料 → 對應表單" phase="Phase 2">
        <Bullets items={['菜市場 → 攤位式表單', '好市多 → 商品式表單', '找不到資料 → 「這筆紀錄已被刪除」']} />
      </Slot>
    </>
  );
}
