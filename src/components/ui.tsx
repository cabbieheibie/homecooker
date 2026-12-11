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

/** 前往子頁面的連結列 */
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
