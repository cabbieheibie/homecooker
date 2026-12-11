import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { addMonths, currentMonthTW } from '../../domain/date';
import { formatMoney } from '../../domain/money';
import { buildMonthlyReport } from '../../domain/stats';
import { listPurchaseBundles } from '../../db/purchaseRepo';
import { FlowLink, PageHeader } from '../../components/ui';
import { MonthSwitcher } from '../../components/MonthSwitcher';
import { PurchaseCard } from '../history/PurchaseCard';
import { BackupReminder } from '../backup/BackupReminder';
import { routes } from '../../app/routes';

export function HomePage() {
  const [month, setMonth] = useState(currentMonthTW());
  const report = useLiveQuery(async () => {
    const bundles = await listPurchaseBundles({ from: `${addMonths(month, -1)}-01`, to: `${month}-31` });
    return buildMonthlyReport(month, bundles, bundles);
  }, [month]);
  const recent = useLiveQuery(async () => (await listPurchaseBundles()).slice(0, 3), []);

  return (
    <>
      <PageHeader
        title="家庭煮婦"
        right={<img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" className="h-12 w-12 rounded-[14px] shadow-sm" />}
      />
      <div className="space-y-3">
        <BackupReminder />
        <div className="mx-4">
          <MonthSwitcher month={month} onChange={setMonth} />
        </div>
        <MonthSummaryCard report={report} />
        <Link
          to={routes.newPurchase}
          className="mx-4 flex h-12 items-center justify-center rounded-xl bg-leaf text-base font-medium text-white active:bg-leaf-dark"
        >
          ＋ 新增採買
        </Link>
        {recent && recent.length > 0 && (
          <section className="mx-4">
            <div className="mb-1.5 flex items-center justify-between px-1">
              <h2 className="text-sm font-semibold">最近採買</h2>
              <Link to={routes.history} className="text-xs text-leaf-dark">
                查看全部 ›
              </Link>
            </div>
            <div className="space-y-2">
              {recent.map((b) => (
                <PurchaseCard key={b.purchase.id} bundle={b} />
              ))}
            </div>
          </section>
        )}
        {recent && recent.length === 0 && (
          <p className="mx-4 rounded-2xl border border-dashed border-line p-5 text-center text-sm text-muted">
            還沒有採買紀錄，買菜回來記一筆吧 🥬
          </p>
        )}
        <FlowLink to={routes.reports}>📊 月報／年報</FlowLink>
      </div>
    </>
  );
}

function MonthSummaryCard({ report }: { report: ReturnType<typeof buildMonthlyReport> | undefined }) {
  const s = report?.summary;
  const c = report?.comparison;
  return (
    <section className="mx-4 rounded-2xl border border-line bg-paper p-4" aria-label="本月伙食費">
      <p className="text-sm text-muted">伙食費</p>
      <p className="tabular mt-0.5 text-4xl font-bold" data-testid="month-total">
        {s ? formatMoney(s.total) : '—'}
      </p>
      {c && (c.previous.total > 0 || c.current.total > 0) && (
        <p className={`mt-1 text-sm ${c.diff > 0 ? 'text-tomato' : c.diff < 0 ? 'text-leaf-dark' : 'text-muted'}`} data-testid="month-compare">
          比上個月 {c.diff > 0 ? '▲ 多' : c.diff < 0 ? '▼ 少' : '持平'}
          {c.diff !== 0 && ` ${formatMoney(Math.abs(c.diff))}`}
          {c.diffRatio !== null && c.diff !== 0 && `（${Math.abs(Math.round(c.diffRatio * 100))}%）`}
          {c.previous.total === 0 && '（上個月沒有紀錄）'}
        </p>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
        <Stat dot="bg-[#38904f]" label="菜市場" value={s ? formatMoney(s.bySource.market) : '—'} />
        <Stat dot="bg-[#2f6db3]" label="好市多" value={s ? formatMoney(s.bySource.costco) : '—'} />
        <Stat label="採買次數" value={s ? `${s.purchaseCount} 次` : '—'} />
        <Stat label="平均每次" value={s?.averagePerPurchase != null ? formatMoney(Math.round(s.averagePerPurchase)) : '—'} />
      </div>
    </section>
  );
}

function Stat({ label, value, dot }: { label: string; value: string; dot?: string }) {
  return (
    <div className="rounded-xl bg-cream px-3 py-2">
      <p className="flex items-center gap-1.5 text-xs text-muted">
        {dot && <span className={`inline-block h-2 w-2 rounded-full ${dot}`} />}
        {label}
      </p>
      <p className="tabular font-semibold">{value}</p>
    </div>
  );
}
