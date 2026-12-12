import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { deletePurchase, getPurchaseBundle } from '../../db/purchaseRepo';
import { computeStallTotals, formatMoney } from '../../domain/money';
import { computeItemPrices, priceSummary } from '../../domain/pricing';
import { unitKind } from '../../domain/units';
import { PageHeader } from '../../components/ui';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { showToast } from '../../components/Toast';
import { routes } from '../../app/routes';
import { describeQuantity, formatDateShort, itemAmount } from './format';
import { SourceBadge } from './PurchaseCard';
import type { PurchaseItem } from '../../domain/types';

export function PurchaseDetailPage() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const bundle = useLiveQuery(async () => (await getPurchaseBundle(id)) ?? null, [id]);
  const [confirm, setConfirm] = useState(false);

  if (bundle === undefined) return <PageHeader title="採買明細" back={routes.history} />;
  if (bundle === null) {
    return (
      <>
        <PageHeader title="找不到紀錄" back={routes.history} />
        <p className="px-5 text-sm text-muted">這筆採買紀錄已被刪除。</p>
      </>
    );
  }
  const { purchase, stalls, items } = bundle;

  return (
    <>
      <PageHeader title="採買明細" back={routes.history} />
      <section className="mx-4 rounded-2xl border border-line bg-paper p-4">
        <div className="flex items-center gap-2">
          <span className="text-lg font-semibold">{formatDateShort(purchase.date)}</span>
          <SourceBadge source={purchase.source} />
        </div>
        <p className="tabular mt-1 text-3xl font-bold" data-testid="detail-total">
          {formatMoney(purchase.totalAmount)}
        </p>
        {purchase.note && <p className="mt-1 text-sm text-muted">📝 {purchase.note}</p>}
      </section>

      <div className="mx-4 mt-3 space-y-3">
        {purchase.source === 'market' ? (
          stalls.map((s, si) => {
            const list = items.filter((i) => i.stallId === s.id);
            const t = computeStallTotals(list.map((i) => i.subtotal), s.paidAmount);
            return (
              <section key={s.id} className="rounded-2xl border border-line bg-paper p-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold">{s.name || `攤位 ${si + 1}`}</h2>
                  <span className="tabular font-semibold">{formatMoney(s.totalAmount)}</span>
                </div>
                <ItemList items={list} source="market" />
                <div className="mt-2 space-y-0.5 border-t border-line pt-2 text-xs text-muted">
                  {s.paidAmount !== null && (
                    <p className="flex justify-between">
                      <span>實付金額</span>
                      <span className="tabular">{formatMoney(s.paidAmount)}</span>
                    </p>
                  )}
                  {t.difference > 0 && (
                    <p className="flex justify-between text-leaf-dark">
                      <span>未拆分（只列入總額）</span>
                      <span className="tabular">{formatMoney(t.difference)}</span>
                    </p>
                  )}
                  {t.difference < 0 && (
                    <p className="flex justify-between text-tomato">
                      <span>明細比實付多</span>
                      <span className="tabular">{formatMoney(-t.difference)}</span>
                    </p>
                  )}
                </div>
              </section>
            );
          })
        ) : (
          <section className="rounded-2xl border border-line bg-paper p-3.5">
            <ItemList items={items} source="costco" />
          </section>
        )}
      </div>

      <div className="mx-4 mt-4 grid grid-cols-2 gap-2">
        <Link to={routes.editPurchase(purchase.id)} className="flex h-11 items-center justify-center rounded-xl bg-leaf text-sm font-medium text-white">
          編輯
        </Link>
        <button type="button" className="h-11 rounded-xl bg-tomato-soft text-sm font-medium text-tomato" onClick={() => setConfirm(true)}>
          刪除
        </button>
      </div>

      <ConfirmDialog
        open={confirm}
        title="確定刪除這筆採買？"
        message={`${purchase.date}　${formatMoney(purchase.totalAmount)}\n刪除後無法復原，報表也會同步更新。`}
        confirmText="刪除"
        danger
        onCancel={() => setConfirm(false)}
        onConfirm={async () => {
          setConfirm(false);
          await deletePurchase(purchase.id);
          showToast('已刪除');
          nav(routes.history, { replace: true });
        }}
      />
    </>
  );
}

/** 菜市場填「每台斤單價」的項目，單價就是自己填的，不重複顯示 */
function showPriceHint(it: PurchaseItem, source: 'market' | 'costco') {
  if (source === 'market' && it.priceMode === 'perUnit' && unitKind(it.unit) !== 'count') return false;
  // 「6 盒 × 23 元／盒」沒有規格時，單價就是自己填的，不重複顯示
  if (it.priceMode === 'perUnit' && unitKind(it.unit) === 'count' && it.weightValue === null) return false;
  return priceSummary(computeItemPrices(it), source).length > 0;
}

function ItemList({ items, source }: { items: PurchaseItem[]; source: 'market' | 'costco' }) {
  if (items.length === 0) return <p className="mt-2 text-xs text-muted">（沒有記錄食材明細）</p>;
  return (
    <ul className="mt-2 divide-y divide-line">
      {items.map((it) => (
        <li key={it.id} className="flex items-start justify-between gap-3 py-2">
          <div className="min-w-0">
            <p className="text-sm">{it.itemNameSnapshot}</p>
            <p className="text-xs text-muted">{describeQuantity(it)}</p>
            {showPriceHint(it, source) && <p className="text-[11px] text-leaf-dark">{priceSummary(computeItemPrices(it), source).join('・')}</p>}
            {it.note && <p className="text-xs text-muted">📝 {it.note}</p>}
          </div>
          <span className={`tabular shrink-0 text-sm ${it.subtotal === null ? 'text-muted' : ''}`}>{itemAmount(it)}</span>
        </li>
      ))}
    </ul>
  );
}
