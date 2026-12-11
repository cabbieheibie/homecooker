import { useState } from 'react';
import { PACK_UNITS, PURCHASE_UNITS, unitLabel } from '../domain/units';
import type { PurchaseUnit } from '../domain/types';

/**
 * 單位選擇：iPhone 原生滾輪選單，最後一項「自訂…」可輸入任意單位（例如「串」）。
 * kind='pack' 只列包裝規格用的單位。
 */
export interface UnitSelectorProps {
  value: PurchaseUnit;
  onChange: (unit: PurchaseUnit) => void;
  kind?: 'purchase' | 'pack';
  className?: string;
  ariaLabel?: string;
}

const CUSTOM = '__custom__';

export function UnitSelector({ value, onChange, kind = 'purchase', className = '', ariaLabel = '單位' }: UnitSelectorProps) {
  const base = kind === 'pack' ? PACK_UNITS : PURCHASE_UNITS;
  const options = base.includes(value) ? base : [...base, value];
  const [custom, setCustom] = useState<string | null>(null);

  if (custom !== null) {
    return (
      <input
        autoFocus
        aria-label="自訂單位"
        className={`h-11 rounded-xl border border-leaf bg-white px-3 text-base outline-none ${className}`}
        value={custom}
        placeholder="例如 串"
        onChange={(e) => setCustom(e.target.value.slice(0, 4))}
        onBlur={() => {
          const v = custom.trim();
          if (v) onChange(v);
          setCustom(null);
        }}
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
      />
    );
  }

  return (
    <select
      aria-label={ariaLabel}
      className={`h-11 appearance-none rounded-xl border border-line bg-white bg-[length:10px] bg-[right_10px_center] bg-no-repeat pr-6 pl-3 text-base outline-none focus:border-leaf ${className}`}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%238a7f6c' fill='none' stroke-width='1.5'/%3E%3C/svg%3E\")",
      }}
      value={value}
      onChange={(e) => (e.target.value === CUSTOM ? setCustom('') : onChange(e.target.value))}
    >
      {options.map((u) => (
        <option key={u} value={u}>
          {unitLabel(u)}
        </option>
      ))}
      {kind === 'purchase' && <option value={CUSTOM}>自訂…</option>}
    </select>
  );
}
