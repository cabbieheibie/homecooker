import { PurchaseForm } from './PurchaseForm';

/** 好市多：商品清單式記帳 */
export function CostcoFormPage({ purchaseId }: { purchaseId: string | null }) {
  return <PurchaseForm source="costco" purchaseId={purchaseId} />;
}
