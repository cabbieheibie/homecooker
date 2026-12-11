import { Link } from 'react-router-dom';
import { formatMoney } from '../../domain/money';
import { routes } from '../../app/routes';
import type { PurchaseBundle } from '../../domain/types';
import { bundleSummary, formatDateShort, sourceLabel } from './format';

export function SourceBadge({ source }: { source: 'market' | 'costco' }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
        source === 'market' ? 'bg-leaf-soft text-leaf-dark' : 'bg-costco-soft text-costco'
      }`}
    >
      {source === 'market' ? '菜市場' : '好市多'}
    </span>
  );
}

/** 採買紀錄卡片（首頁最近採買、採買紀錄清單共用） */
export function PurchaseCard({ bundle }: { bundle: PurchaseBundle }) {
  const { purchase } = bundle;
  return (
    <Link
      to={routes.purchase(purchase.id)}
      aria-label={`${purchase.date} ${sourceLabel(bundle)} ${formatMoney(purchase.totalAmount)}`}
      className="block rounded-2xl border border-line bg-paper p-3.5 active:bg-line/60"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-medium">{formatDateShort(purchase.date)}</span>
          <SourceBadge source={purchase.source} />
        </div>
        <span className="tabular text-lg font-bold">{formatMoney(purchase.totalAmount)}</span>
      </div>
      <p className="mt-1 truncate text-xs text-muted">{bundleSummary(bundle)}</p>
      {purchase.note && <p className="mt-0.5 truncate text-xs text-muted">📝 {purchase.note}</p>}
    </Link>
  );
}
