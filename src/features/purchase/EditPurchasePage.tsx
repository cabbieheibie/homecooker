import { useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { PageHeader } from '../../components/ui';
import { PurchaseForm } from './PurchaseForm';
import { routes } from '../../app/routes';

/** 編輯既有採買：依通路顯示對應表單（帶入資料） */
export function EditPurchasePage() {
  const { id = '' } = useParams();
  const purchase = useLiveQuery(async () => (await db.purchases.get(id)) ?? null, [id]);
  if (purchase === undefined) return <PageHeader title="編輯採買" back={routes.history} />;
  if (purchase === null) {
    return (
      <>
        <PageHeader title="找不到紀錄" back={routes.history} />
        <p className="px-5 text-sm text-muted">這筆採買紀錄已被刪除。</p>
      </>
    );
  }
  return <PurchaseForm key={id} source={purchase.source} purchaseId={id} />;
}
