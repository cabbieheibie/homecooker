import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

export function PageHeader({
  title,
  subtitle,
  right,
  back,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  /** 返回上一層的路徑 */
  back?: string;
}) {
  return (
    <header className="px-5 pt-4 pb-3">
      {back && (
        <Link to={back} className="mb-1 inline-block text-sm text-leaf-dark">
          ‹ 返回
        </Link>
      )}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
        </div>
        {right}
      </div>
    </header>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`mx-4 rounded-2xl border border-line bg-paper p-4 ${className}`}>{children}</section>;
}

/**
 * 框架區塊：標示這個位置未來會放什麼、在哪個 Phase 實作。
 * 只描述結構，不顯示任何假數字。實作時逐一替換成真正的元件。
 */
export function Slot({
  title,
  phase,
  children,
  className = '',
}: {
  title: string;
  phase: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section className={`mx-4 rounded-2xl border border-dashed border-muted/40 bg-paper/60 p-3.5 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        <span className="shrink-0 rounded-full bg-line px-2 py-0.5 text-[10px] text-muted">{phase}</span>
      </div>
      {children && <div className="mt-1.5 text-xs leading-relaxed text-muted">{children}</div>}
    </section>
  );
}

/** Slot 內的條列 */
export function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-0.5 pl-4">
      {items.map((i) => (
        <li key={i}>{i}</li>
      ))}
    </ul>
  );
}

/** 框架中的頁面連結（讓流程可以點著走） */
export function FlowLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="mx-4 flex items-center justify-between rounded-xl border border-line bg-paper px-4 py-3 text-sm active:bg-line"
    >
      <span>{children}</span>
      <span className="text-muted">›</span>
    </Link>
  );
}

export function Stack({ children }: { children: ReactNode }) {
  return <div className="space-y-3">{children}</div>;
}
