import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { listPurchaseBundles } from '../../db/purchaseRepo';
import { buildPriceHistory, type PriceRange } from '../../domain/stats';
import { comparisonLabel, formatUnitPrice, siblingBases } from '../../domain/pricing';
import { todayTW } from '../../domain/date';
import { PageHeader } from '../../components/ui';
import { SegmentedControl } from '../../components/SegmentedControl';
import { PriceHistoryChart } from '../../components/charts/PriceHistoryChart';
import { routes } from '../../app/routes';
import type { ComparisonUnit } from '../../domain/types';

export function PriceDetailPage() {
  const { ingredientId = '' } = useParams();
  const [range, setRange] = useState<PriceRange>('all');
  const [basisOverride, setBasis] = useState<ComparisonUnit | null>(null);

  const data = useLiveQuery(async () => {
    const ing = await db.ingredients.get(ingredientId);
    if (!ing) return null;
    const basis = basisOverride ?? ing.comparisonUnit;
    const h = buildPriceHistory(ing.id, basis, await listPurchaseBundles(), range, todayTW());
    return { ing, basis, h };
  }, [ingredientId, range, basisOverride]);

  if (data === undefined) return <PageHeader title="食材價格" back={routes.prices} />;
  if (data === null) {
    return (
      <>
        <PageHeader title="找不到食材" back={routes.prices} />
      </>
    );
  }
  const { ing, basis, h } = data;
  const unit = comparisonLabel(basis);
  const bases = siblingBases(ing.comparisonUnit);
  const f = (v: number | null | undefined) => (v === null || v === undefined ? '—' : formatUnitPrice(v));

  return (
    <>
      <PageHeader title={ing.name} subtitle={`單位：${unit}`} back={routes.prices} />
      <div className="mx-4 space-y-3">
        <SegmentedControl<PriceRange>
          ariaLabel="期間"
          value={range}
          onChange={setRange}
          options={[
            { value: '3m', label: '近3個月' },
            { value: '6m', label: '近6個月' },
            { value: '12m', label: '近12個月' },
            { value: 'all', label: '全部' },
          ]}
        />
        {bases.length > 1 && (
          <SegmentedControl<ComparisonUnit>
            size="sm"
            ariaLabel="比較基準"
            value={basis}
            onChange={setBasis}
            options={bases.map((b) => ({ value: b, label: comparisonLabel(b) }))}
          />
        )}

        <section className="grid grid-cols-2 gap-2 text-sm" aria-label="價格統計">
          <Box label="最近一次" value={f(h.latest?.price)} sub={h.latest?.date} />
          <Box label="平均" value={f(h.average)} sub={`${h.points.length} 筆`} />
          <Box label="最低" value={f(h.min?.price)} sub={h.min?.date} tone="text-leaf-dark" />
          <Box label="最高" value={f(h.max?.price)} sub={h.max?.date} tone="text-tomato" />
        </section>

        {h.points.length > 0 ? (
          <section className="rounded-2xl border border-line bg-paper p-3">
            <h2 className="mb-1 text-sm font-semibold">價格變化（{unit}）</h2>
            <PriceHistoryChart points={h.points} unitLabel={unit} />
          </section>
        ) : (
          <p className="rounded-2xl border border-dashed border-line p-5 text-center text-sm text-muted">這段期間沒有可比較的價格紀錄</p>
        )}

        {(h.bySource.market || h.bySource.costco) && (
          <section className="rounded-2xl border border-line bg-paper p-4">
            <h2 className="mb-2 text-sm font-semibold">通路比較（平均）</h2>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <Box label="🥬 菜市場" value={f(h.bySource.market?.average)} sub={h.bySource.market ? `${h.bySource.market.count} 筆` : '沒有紀錄'} />
              <Box label="🛒 好市多" value={f(h.bySource.costco?.average)} sub={h.bySource.costco ? `${h.bySource.costco.count} 筆` : '沒有紀錄'} />
            </div>
          </section>
        )}

        <section className="rounded-2xl border border-line bg-paper p-4">
          <h2 className="mb-2 text-sm font-semibold">價格紀錄</h2>
          <ul className="divide-y divide-line">
            {[...h.points].reverse().map((p) => (
              <li key={p.itemId}>
                <Link to={routes.purchase(p.purchaseId)} className="flex items-center justify-between py-2 text-sm">
                  <div>
                    <p>
                      {p.date} <span className="text-xs text-muted">{p.source === 'market' ? '菜市場' : '好市多'}</span>
                    </p>
                    <p className="text-xs text-muted">{p.rawText}</p>
                  </div>
                  <span className="tabular font-medium">
                    {formatUnitPrice(p.price)} <span className="text-xs font-normal text-muted">{unit}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {h.excludedCount > 0 && (
            <p className="mt-2 text-xs text-muted" data-testid="excluded-note">
              另有 {h.excludedCount} 次採買沒有個別價格，或無法換算成{unit}，未納入統計。
            </p>
          )}
        </section>
      </div>
    </>
  );
}

function Box({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: string }) {
  return (
    <div className="rounded-xl bg-paper px-3 py-2 ring-1 ring-line">
      <p className="text-xs text-muted">{label}</p>
      <p className={`tabular text-lg font-semibold ${tone ?? ''}`}>{value}</p>
      {sub && <p className="text-[11px] text-muted">{sub}</p>}
    </div>
  );
}
