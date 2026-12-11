import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { listPurchaseBundles } from '../../db/purchaseRepo';
import { currentMonthTW, formatMonthLabel } from '../../domain/date';
import { formatMoney } from '../../domain/money';
import { CATEGORIES } from '../../domain/categories';
import { PageHeader } from '../../components/ui';
import { SegmentedControl } from '../../components/SegmentedControl';
import { inputBase } from '../../components/inputs';
import { PurchaseCard } from './PurchaseCard';
import { routes } from '../../app/routes';
import type { CategoryId, PurchaseSource } from '../../domain/types';

type SourceFilter = 'all' | PurchaseSource;

export function HistoryPage() {
  const [month, setMonth] = useState(currentMonthTW()); // '' = 全部月份
  const [source, setSource] = useState<SourceFilter>('all');
  const [category, setCategory] = useState<CategoryId | ''>('');
  const [keyword, setKeyword] = useState('');

  const bundles = useLiveQuery(
    () =>
      listPurchaseBundles({
        from: month ? `${month}-01` : undefined,
        to: month ? `${month}-31` : undefined,
        source: source === 'all' ? undefined : source,
        category: category || undefined,
        keyword: keyword || undefined,
      }),
    [month, source, category, keyword],
  );
  const total = bundles?.reduce((s, b) => s + b.purchase.totalAmount, 0) ?? 0;

  return (
    <>
      <PageHeader title="採買紀錄" />
      <section className="mx-4 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <input
            type="month"
            aria-label="月份"
            className={`${inputBase} border-line`}
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
          <select
            aria-label="食材分類"
            className={`${inputBase} border-line`}
            value={category}
            onChange={(e) => setCategory(e.target.value as CategoryId | '')}
          >
            <option value="">全部分類</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.emoji} {c.label}
              </option>
            ))}
          </select>
        </div>
        <SegmentedControl<SourceFilter>
          ariaLabel="通路"
          value={source}
          onChange={setSource}
          options={[
            { value: 'all', label: '全部' },
            { value: 'market', label: '菜市場' },
            { value: 'costco', label: '好市多' },
          ]}
        />
        <input
          type="search"
          aria-label="食材名稱"
          placeholder="🔍 搜尋食材名稱"
          className={`${inputBase} border-line`}
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <div className="flex items-center justify-between px-1 pt-1 text-sm">
          <span className="text-muted">
            {month ? formatMonthLabel(month) : '全部月份'}・{bundles?.length ?? 0} 筆
            {!month && (
              <button type="button" className="ml-2 text-leaf-dark" onClick={() => setMonth(currentMonthTW())}>
                回本月
              </button>
            )}
            {month && (
              <button type="button" className="ml-2 text-leaf-dark" onClick={() => setMonth('')}>
                看全部
              </button>
            )}
          </span>
          <span className="tabular font-semibold" data-testid="history-total">
            合計 {formatMoney(total)}
          </span>
        </div>
      </section>

      <div className="mx-4 mt-2 space-y-2">
        {bundles?.map((b) => <PurchaseCard key={b.purchase.id} bundle={b} />)}
        {bundles && bundles.length === 0 && (
          <div className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted">
            <p>沒有符合條件的採買紀錄</p>
            <Link to={routes.newPurchase} className="mt-3 inline-block rounded-full bg-leaf px-4 py-2 text-white">
              ＋ 新增採買
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
