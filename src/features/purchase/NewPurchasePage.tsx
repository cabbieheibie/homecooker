import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { PageHeader } from '../../components/ui';
import { formTotal } from '../../domain/formMapping';
import { formatMoney } from '../../domain/money';
import { routes } from '../../app/routes';

export function NewPurchasePage() {
  const drafts = useLiveQuery(() => db.drafts.where('id').anyOf(['new-market', 'new-costco']).toArray(), []);
  return (
    <>
      <PageHeader title="新增採買" subtitle="選擇這次去哪裡買" />
      <div className="grid grid-cols-2 gap-3 px-4">
        <SourceButton to={routes.newMarket} emoji="🥬" label="菜市場" hint="攤位式記帳" tone="leaf" />
        <SourceButton to={routes.newCostco} emoji="🛒" label="好市多" hint="商品清單式記帳" tone="costco" />
      </div>
      {drafts && drafts.length > 0 && (
        <section className="mx-4 mt-4 space-y-2">
          <h2 className="px-1 text-sm font-semibold">未完成的草稿</h2>
          {drafts.map((d) => (
            <Link
              key={d.id}
              to={d.source === 'market' ? routes.newMarket : routes.newCostco}
              className="flex items-center justify-between rounded-xl border border-line bg-paper px-4 py-3 text-sm"
            >
              <span>
                {d.source === 'market' ? '🥬 菜市場' : '🛒 好市多'}・{d.payload.date}
              </span>
              <span className="tabular text-muted">{formatMoney(formTotal(d.payload))} ›</span>
            </Link>
          ))}
        </section>
      )}
    </>
  );
}

function SourceButton({ to, emoji, label, hint, tone }: { to: string; emoji: string; label: string; hint: string; tone: 'leaf' | 'costco' }) {
  const color = tone === 'leaf' ? 'bg-leaf-soft text-leaf-dark' : 'bg-costco-soft text-costco';
  return (
    <Link to={to} className={`flex aspect-square flex-col items-center justify-center rounded-2xl ${color} active:opacity-80`}>
      <span className="text-5xl">{emoji}</span>
      <span className="mt-2 text-lg font-bold">{label}</span>
      <span className="text-xs">{hint}</span>
    </Link>
  );
}
