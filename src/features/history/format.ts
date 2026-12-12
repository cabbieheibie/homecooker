import { formatMoney } from '../../domain/money';
import { formatNumber, formatQuantity, unitKind, unitLabel } from '../../domain/units';
import { SOURCE_LABEL, type PurchaseBundle, type PurchaseItem } from '../../domain/types';

const WEEK = ['日', '一', '二', '三', '四', '五', '六'];

/** 「12/12（六）」 */
export function formatDateShort(date: string): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  const w = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${m}/${d}（${WEEK[w]}）`;
}

/** 明細說明：「1.5 台斤 × 120 元／台斤」「2 包（每包 200 公克）」 */
export function describeQuantity(it: PurchaseItem): string {
  const missing = unitKind(it.unit) === 'count' ? '數量未填' : '重量未填';
  let s = it.quantityEstimated
    ? `約 ${it.quantity.toFixed(2)} ${unitLabel(it.unit)}（由${it.stallId === null ? '總價' : '實付'}回推）`
    : it.quantity > 0
      ? formatQuantity(it.quantity, it.unit)
      : missing;
  if (it.weightValue !== null && it.weightUnit) s += `（每${unitLabel(it.unit)} ${formatQuantity(it.weightValue, it.weightUnit)}）`;
  if (it.priceMode === 'perUnit' && it.unitPrice !== null) s += ` × ${formatNumber(it.unitPrice)} 元／${unitLabel(it.unit)}`;
  return s;
}

export function itemAmount(it: PurchaseItem): string {
  return it.subtotal === null ? '—' : formatMoney(it.subtotal);
}

/** 清單摘要：「3 攤・7 項：高麗菜、豬里肌…」 */
export function bundleSummary(b: PurchaseBundle): string {
  const names = b.items.map((i) => i.itemNameSnapshot);
  const head = b.purchase.source === 'market' ? `${b.stalls.length} 攤・${b.items.length} 項` : `${b.items.length} 項`;
  const list = names.slice(0, 4).join('、') + (names.length > 4 ? '…' : '');
  return list ? `${head}：${list}` : head;
}

export function sourceLabel(b: PurchaseBundle): string {
  return SOURCE_LABEL[b.purchase.source];
}
