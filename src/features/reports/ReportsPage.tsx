import { useState, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { addMonths, currentMonthTW, formatMonthLabel } from '../../domain/date';
import { formatMoney } from '../../domain/money';
import { buildMonthlyReport, buildYearlyReport, type TopItem } from '../../domain/stats';
import { listPurchaseBundles } from '../../db/purchaseRepo';
import { PageHeader } from '../../components/ui';
import { SegmentedControl } from '../../components/SegmentedControl';
import { MonthSwitcher } from '../../components/MonthSwitcher';
import { MonthlyTrendChart } from '../../components/charts/MonthlyTrendChart';
import { SourcePieChart } from '../../components/charts/SourcePieChart';
import { CategoryBarChart } from '../../components/charts/CategoryBarChart';

type Mode = 'month' | 'year';

export function ReportsPage() {
  const [mode, setMode] = useState<Mode>('month');
  const [month, setMonth] = useState(currentMonthTW());
  const [year, setYear] = useState(currentMonthTW().slice(0, 4));

  return (
    <>
      <PageHeader title="月報／年報" back="/" />
      <div className="mx-4 space-y-3">
        <SegmentedControl<Mode>
          ariaLabel="報表類型"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'month', label: '月報' },
            { value: 'year', label: '年報' },
          ]}
        />
        {mode === 'month' ? (
          <>
            <MonthSwitcher month={month} onChange={setMonth} />
            <MonthlyView month={month} />
          </>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <button type="button" aria-label="前一年" className="h-10 w-10 rounded-full bg-paper text-lg text-muted" onClick={() => setYear(String(Number(year) - 1))}>
                ‹
              </button>
              <span className="text-base font-semibold">{year} 年</span>
              <button type="button" aria-label="後一年" className="h-10 w-10 rounded-full bg-paper text-lg text-muted" onClick={() => setYear(String(Number(year) + 1))}>
                ›
              </button>
            </div>
            <YearlyView year={year} />
          </>
        )}
      </div>
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-paper p-4">
      <h2 className="mb-3 text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function KV({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-xl bg-cream px-3 py-2">
      <p className="text-xs text-muted">{label}</p>
      <p className={`tabular font-semibold ${tone ?? ''}`}>{value}</p>
    </div>
  );
}

function MonthlyView({ month }: { month: string }) {
  const r = useLiveQuery(async () => {
    const b = await listPurchaseBundles({ from: `${addMonths(month, -1)}-01`, to: `${month}-31` });
    return buildMonthlyReport(month, b, b);
  }, [month]);
  if (!r) return null;
  const { summary: s, comparison: c } = r;
  if (s.purchaseCount === 0) return <Empty text={`${formatMonthLabel(month)}沒有採買紀錄`} />;
  return (
    <>
      <Section title="摘要">
        <p className="tabular text-3xl font-bold" data-testid="report-total">
          {formatMoney(s.total)}
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
          <KV label="菜市場" value={formatMoney(s.bySource.market)} />
          <KV label="好市多" value={formatMoney(s.bySource.costco)} />
          <KV label="採買次數" value={`${s.purchaseCount} 次`} />
          <KV label="平均每次" value={formatMoney(Math.round(s.averagePerPurchase ?? 0))} />
          <KV
            label="比上個月"
            tone={c.diff > 0 ? 'text-tomato' : c.diff < 0 ? 'text-leaf-dark' : ''}
            value={`${c.diff > 0 ? '+' : c.diff < 0 ? '−' : ''}${formatMoney(Math.abs(c.diff))}`}
          />
          <KV label="增減比例" value={c.diffRatio === null ? '上月無紀錄' : `${c.diffRatio > 0 ? '+' : ''}${Math.round(c.diffRatio * 100)}%`} />
        </div>
      </Section>
      <Section title="通路比例">
        <SourcePieChart market={s.bySource.market} costco={s.bySource.costco} />
      </Section>
      <Section title="食材分類支出">
        <CategoryBarChart byCategory={r.categories.byCategory} unallocated={r.categories.unallocated} />
      </Section>
      <Section title="支出最高的食材">
        <TopList items={r.topItems} />
      </Section>
    </>
  );
}

function YearlyView({ year }: { year: string }) {
  const r = useLiveQuery(async () => buildYearlyReport(year, await listPurchaseBundles({ from: `${year}-01-01`, to: `${year}-12-31` })), [year]);
  if (!r) return null;
  if (r.summary.purchaseCount === 0) return <Empty text={`${year} 年沒有採買紀錄`} />;
  return (
    <>
      <Section title="全年伙食費">
        <p className="tabular text-3xl font-bold" data-testid="year-total">
          {formatMoney(r.summary.total)}
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
          <KV label="最高月份" value={r.highestMonth ? `${Number(r.highestMonth.month.slice(5))}月 ${formatMoney(r.highestMonth.total)}` : '—'} />
          <KV label="最低月份" value={r.lowestMonth ? `${Number(r.lowestMonth.month.slice(5))}月 ${formatMoney(r.lowestMonth.total)}` : '—'} />
          <KV label="採買次數" value={`${r.summary.purchaseCount} 次`} />
          <KV label="平均每次" value={formatMoney(Math.round(r.summary.averagePerPurchase ?? 0))} />
        </div>
      </Section>
      <Section title="每月支出趨勢">
        <MonthlyTrendChart data={r.months.map((m) => ({ month: m.month, total: m.total, market: m.bySource.market, costco: m.bySource.costco }))} />
        <details className="mt-2 text-xs">
          <summary className="cursor-pointer text-leaf-dark">查看每月數字</summary>
          <table className="mt-2 w-full">
            <thead>
              <tr className="text-left text-muted">
                <th className="py-1 font-normal">月份</th>
                <th className="py-1 text-right font-normal">菜市場</th>
                <th className="py-1 text-right font-normal">好市多</th>
                <th className="py-1 text-right font-normal">合計</th>
              </tr>
            </thead>
            <tbody className="tabular">
              {r.months.map((m) => (
                <tr key={m.month} className="border-t border-line">
                  <td className="py-1">{Number(m.month.slice(5))}月</td>
                  <td className="py-1 text-right">{formatMoney(m.bySource.market)}</td>
                  <td className="py-1 text-right">{formatMoney(m.bySource.costco)}</td>
                  <td className="py-1 text-right font-medium">{formatMoney(m.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </Section>
      <Section title="菜市場與好市多比例">
        <SourcePieChart market={r.summary.bySource.market} costco={r.summary.bySource.costco} />
      </Section>
      <Section title="食材分類支出">
        <CategoryBarChart byCategory={r.categories.byCategory} unallocated={r.categories.unallocated} />
      </Section>
      <Section title="年度食材支出排行">
        <TopList items={r.topItems} />
      </Section>
    </>
  );
}

function TopList({ items }: { items: TopItem[] }) {
  if (items.length === 0) return <p className="text-sm text-muted">沒有個別價格的紀錄</p>;
  return (
    <ol className="space-y-1.5 text-sm">
      {items.map((t, i) => (
        <li key={`${t.ingredientId}-${t.name}`} className="flex items-center gap-2">
          <span className="w-5 text-right text-xs text-muted">{i + 1}</span>
          <span className="flex-1">{t.name}</span>
          <span className="text-xs text-muted">{t.count} 次</span>
          <span className="tabular w-20 text-right font-medium">{formatMoney(t.amount)}</span>
        </li>
      ))}
    </ol>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted">{text}</p>;
}
