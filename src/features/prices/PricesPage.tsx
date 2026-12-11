import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { listPurchaseBundles } from '../../db/purchaseRepo';
import { listIngredients } from '../../db/ingredientRepo';
import { buildPriceHistory } from '../../domain/stats';
import { comparisonLabel, formatUnitPrice } from '../../domain/pricing';
import { todayTW } from '../../domain/date';
import { CATEGORIES } from '../../domain/categories';
import { PageHeader } from '../../components/ui';
import { inputBase } from '../../components/inputs';
import { routes } from '../../app/routes';
import type { CategoryId } from '../../domain/types';

export function PricesPage() {
  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState<CategoryId | ''>('');
  const rows = useLiveQuery(async () => {
    const [bundles, ings] = await Promise.all([listPurchaseBundles(), listIngredients({ includeInactive: true })]);
    const today = todayTW();
    return ings
      .map((ing) => ({ ing, h: buildPriceHistory(ing.id, ing.comparisonUnit, bundles, 'all', today) }))
      .filter((r) => r.h.points.length > 0 || r.h.excludedCount > 0);
  }, []);

  const k = keyword.trim();
  const list = (rows ?? []).filter((r) => (!k || r.ing.name.includes(k)) && (!category || r.ing.category === category));
  const usedCats = new Set((rows ?? []).map((r) => r.ing.category));

  return (
    <>
      <PageHeader title="價格追蹤" subtitle="同一食材的價格變化" />
      <section className="mx-4 space-y-2">
        <input type="search" placeholder="🔍 搜尋食材" aria-label="搜尋食材" className={`${inputBase} border-line`} value={keyword} onChange={(e) => setKeyword(e.target.value)} />
        <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1">
          <button type="button" onClick={() => setCategory('')} className={`shrink-0 rounded-full border px-3 py-1.5 text-sm ${category === '' ? 'border-leaf bg-leaf text-white' : 'border-line bg-paper'}`}>
            全部
          </button>
          {CATEGORIES.filter((c) => usedCats.has(c.id)).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-sm whitespace-nowrap ${category === c.id ? 'border-leaf bg-leaf text-white' : 'border-line bg-paper'}`}
            >
              {c.emoji} {c.label}
            </button>
          ))}
        </div>
      </section>

      <ul className="mx-4 mt-2 overflow-hidden rounded-2xl border border-line bg-paper">
        {list.map(({ ing, h }) => {
          const trend = h.latest && h.average !== null && h.points.length > 1 ? (h.latest.price - h.average) / h.average : null;
          return (
            <li key={ing.id} className="border-b border-line last:border-0">
              <Link to={routes.priceDetail(ing.id)} className="flex items-center justify-between px-4 py-3 active:bg-line/60">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{ing.name}</p>
                  <p className="text-xs text-muted">
                    {h.latest ? `最近 ${h.latest.date.slice(5).replace('-', '/')}・${h.points.length} 筆紀錄` : `${h.excludedCount} 次採買沒有可比較的價格`}
                  </p>
                </div>
                <div className="text-right">
                  {h.latest && (
                    <p className="tabular text-sm font-semibold">
                      {formatUnitPrice(h.latest.price)} <span className="text-xs font-normal text-muted">{comparisonLabel(ing.comparisonUnit)}</span>
                    </p>
                  )}
                  {trend !== null && Math.abs(trend) >= 0.05 && (
                    <p className={`text-xs ${trend > 0 ? 'text-tomato' : 'text-leaf-dark'}`}>
                      比平均{trend > 0 ? '貴' : '便宜'} {Math.round(Math.abs(trend) * 100)}%
                    </p>
                  )}
                </div>
              </Link>
            </li>
          );
        })}
        {rows && list.length === 0 && (
          <li className="p-6 text-center text-sm text-muted">{rows.length === 0 ? '記帳時從食材清單選取並填上價格，這裡就會出現價格紀錄。' : '沒有符合的食材'}</li>
        )}
      </ul>
    </>
  );
}
