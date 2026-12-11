import { CATEGORIES, UNALLOCATED_LABEL } from '../../domain/categories';
import { formatMoney } from '../../domain/money';
import { CHART } from './theme';
import type { CategoryId } from '../../domain/types';

/**
 * 食材分類支出長條圖（橫向，數值直接標在旁邊，同時就是表格）。
 * 用 HTML 繪製：分類名稱很長、手機寬度窄，比 SVG 圖表好讀。
 */
export interface CategoryBarChartProps {
  byCategory: Partial<Record<CategoryId, number>>;
  unallocated: number;
}

export function CategoryBarChart({ byCategory, unallocated }: CategoryBarChartProps) {
  const rows = CATEGORIES.filter((c) => (byCategory[c.id] ?? 0) > 0)
    .map((c) => ({ key: c.id, label: `${c.emoji} ${c.label}`, value: byCategory[c.id]!, color: CHART.market as string }))
    .sort((a, b) => b.value - a.value);
  if (unallocated > 0) rows.push({ key: 'other' as CategoryId, label: `🧾 ${UNALLOCATED_LABEL}`, value: unallocated, color: CHART.unallocated });
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (rows.length === 0) return <p className="py-6 text-center text-sm text-muted">沒有資料</p>;
  return (
    <div>
      <ul className="space-y-2" aria-label="食材分類支出">
        {rows.map((r) => (
          <li key={r.label} className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-2 text-xs">
            <span className="truncate">{r.label}</span>
            <span className="h-3.5 rounded-r-[4px] rounded-l-[1px]" style={{ width: `${Math.max(2, (r.value / max) * 100)}%`, background: r.color }} />
            <span className="tabular w-16 text-right font-medium">{formatMoney(r.value)}</span>
          </li>
        ))}
      </ul>
      {unallocated < 0 && <p className="mt-2 text-xs text-muted">攤商抹零／折扣共 {formatMoney(-unallocated)}（實付比明細少）</p>}
      {unallocated > 0 && <p className="mt-2 text-xs text-muted">「{UNALLOCATED_LABEL}」是只記整攤總價、沒有個別價格的部分，只列入總額。</p>}
    </div>
  );
}
