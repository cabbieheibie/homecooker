import { addMonths, currentMonthTW, formatMonthLabel } from '../domain/date';

/** 月份切換：‹ 2026年12月 ›；點月份可用原生月份選單挑任意月份 */
export interface MonthSwitcherProps {
  month: string; // YYYY-MM
  onChange: (month: string) => void;
}

export function MonthSwitcher({ month, onChange }: MonthSwitcherProps) {
  const isCurrent = month === currentMonthTW();
  return (
    <div className="flex items-center justify-between gap-2">
      <button type="button" aria-label="上個月" className="h-10 w-10 rounded-full bg-paper text-lg text-muted active:bg-line" onClick={() => onChange(addMonths(month, -1))}>
        ‹
      </button>
      <label className="relative flex-1 text-center">
        <span className="text-base font-semibold">{formatMonthLabel(month)}</span>
        {!isCurrent && (
          <button type="button" className="relative z-10 ml-2 rounded-full bg-leaf-soft px-2 py-0.5 text-xs text-leaf-dark" onClick={() => onChange(currentMonthTW())}>
            回本月
          </button>
        )}
        <input
          type="month"
          aria-label="選擇月份"
          className="absolute inset-0 opacity-0"
          value={month}
          onChange={(e) => e.target.value && onChange(e.target.value)}
        />
      </label>
      <button type="button" aria-label="下個月" className="h-10 w-10 rounded-full bg-paper text-lg text-muted active:bg-line" onClick={() => onChange(addMonths(month, 1))}>
        ›
      </button>
    </div>
  );
}
