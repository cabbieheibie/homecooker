import { PageHeader } from '../../components/ui';

export function NewPurchasePage() {
  return (
    <>
      <PageHeader title="新增採買" subtitle="選擇這次去哪裡買" />
      <div className="grid grid-cols-2 gap-3 px-4">
        <SourceButton emoji="🥬" label="菜市場" hint="攤位式記帳" tone="leaf" />
        <SourceButton emoji="🛒" label="好市多" hint="商品清單式記帳" tone="costco" />
      </div>
      <p className="mt-4 px-5 text-sm text-muted">記帳功能會在 Phase 2 完成。</p>
    </>
  );
}

function SourceButton({ emoji, label, hint, tone }: { emoji: string; label: string; hint: string; tone: 'leaf' | 'costco' }) {
  const color = tone === 'leaf' ? 'bg-leaf-soft text-leaf-dark' : 'bg-costco-soft text-costco';
  return (
    <button disabled className={`flex aspect-square flex-col items-center justify-center rounded-2xl ${color} opacity-70`}>
      <span className="text-5xl">{emoji}</span>
      <span className="mt-2 text-lg font-bold">{label}</span>
      <span className="text-xs">{hint}</span>
    </button>
  );
}
