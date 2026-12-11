import type { InputHTMLAttributes, ReactNode } from 'react';

export const inputBase =
  'h-11 w-full rounded-xl border bg-white px-3 text-base outline-none transition focus:border-leaf focus:ring-2 focus:ring-leaf/20 focus-within:border-leaf focus-within:ring-2 focus-within:ring-leaf/20';

function border(error?: string) {
  return error ? 'border-tomato' : 'border-line';
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs text-tomato">{message}</p>;
}

export function Label({ children }: { children: ReactNode }) {
  return <span className="mb-1 block text-xs text-muted">{children}</span>;
}

type BaseProps = {
  value: string;
  onChange: (v: string) => void;
  error?: string;
  label?: string;
  placeholder?: string;
  suffix?: string;
  className?: string;
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>;

/** 金額輸入：數字鍵盤、整數、前綴 NT$，空白＝未知 */
export function MoneyInput({ value, onChange, error, label, placeholder, suffix, className = '', ...rest }: BaseProps) {
  return (
    <label className={`block min-w-0 ${className}`}>
      {label && <Label>{label}</Label>}
      <div className={`flex items-center ${inputBase} ${border(error)} !px-0`}>
        <span className="pl-3 text-sm text-muted">$</span>
        <input
          {...rest}
          inputMode="numeric"
          pattern="[0-9]*"
          className="tabular h-full min-w-0 flex-1 bg-transparent px-1.5 outline-none"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ''))}
        />
        {suffix && <span className="shrink-0 pr-3 text-xs text-muted">{suffix}</span>}
      </div>
      <FieldError message={error} />
    </label>
  );
}

/** 數量／重量／單價輸入：小數鍵盤 */
export function NumberInput({ value, onChange, error, label, placeholder, suffix, className = '', ...rest }: BaseProps) {
  return (
    <label className={`block min-w-0 ${className}`}>
      {label && <Label>{label}</Label>}
      <div className={`flex items-center ${inputBase} ${border(error)} !px-0`}>
        <input
          {...rest}
          inputMode="decimal"
          className="tabular h-full min-w-0 flex-1 bg-transparent px-3 outline-none"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ''))}
        />
        {suffix && <span className="shrink-0 pr-3 text-xs text-muted">{suffix}</span>}
      </div>
      <FieldError message={error} />
    </label>
  );
}

export function TextInput({ value, onChange, error, label, placeholder, className = '', ...rest }: BaseProps) {
  return (
    <label className={`block min-w-0 ${className}`}>
      {label && <Label>{label}</Label>}
      <input
        {...rest}
        className={`${inputBase} ${border(error)}`}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      <FieldError message={error} />
    </label>
  );
}
