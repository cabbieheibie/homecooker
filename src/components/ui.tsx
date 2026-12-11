import type { ReactNode } from 'react';

export function PageHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <header className="flex items-end justify-between px-5 pt-5 pb-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
      </div>
      {right}
    </header>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`mx-4 rounded-2xl border border-line bg-paper p-4 ${className}`}>{children}</section>;
}

/** 尚未開發的區塊：明確標示，不放假資料 */
export function ComingSoon({ phase, items }: { phase: string; items: string[] }) {
  return (
    <Card className="border-dashed">
      <p className="text-sm font-medium text-muted">{phase} 開發中</p>
      <ul className="mt-2 list-disc pl-5 text-sm text-muted">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </Card>
  );
}
