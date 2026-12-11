import { Link } from 'react-router-dom';
import { Bullets, PageHeader, Slot } from '../../components/ui';
import { routes } from '../../app/routes';

export function NewPurchasePage() {
  return (
    <>
      <PageHeader title="新增採買" subtitle="選擇這次去哪裡買" />
      <div className="grid grid-cols-2 gap-3 px-4">
        <SourceButton to={routes.newMarket} emoji="🥬" label="菜市場" hint="攤位式記帳" tone="leaf" />
        <SourceButton to={routes.newCostco} emoji="🛒" label="好市多" hint="商品清單式記帳" tone="costco" />
      </div>
      <Slot title="未完成的草稿提示" phase="Phase 2" className="mt-4">
        <Bullets items={['有草稿時顯示「繼續上次未完成的紀錄（日期、金額）」或「捨棄」']} />
      </Slot>
    </>
  );
}

function SourceButton({
  to,
  emoji,
  label,
  hint,
  tone,
}: {
  to: string;
  emoji: string;
  label: string;
  hint: string;
  tone: 'leaf' | 'costco';
}) {
  const color = tone === 'leaf' ? 'bg-leaf-soft text-leaf-dark' : 'bg-costco-soft text-costco';
  return (
    <Link to={to} className={`flex aspect-square flex-col items-center justify-center rounded-2xl ${color} active:opacity-80`}>
      <span className="text-5xl">{emoji}</span>
      <span className="mt-2 text-lg font-bold">{label}</span>
      <span className="text-xs">{hint}</span>
    </Link>
  );
}
