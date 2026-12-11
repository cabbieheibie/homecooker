import { PurchaseForm } from './PurchaseForm';

/** 菜市場：一次採買 → 多個攤位 → 每攤多項食材 */
export function MarketFormPage({ purchaseId }: { purchaseId: string | null }) {
  return <PurchaseForm source="market" purchaseId={purchaseId} />;
}
