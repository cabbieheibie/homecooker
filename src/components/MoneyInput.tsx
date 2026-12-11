/** 金額輸入：數字鍵盤（inputMode=numeric）、整數、前綴 NT$，空白＝未知 */
export interface MoneyInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  label?: string;
}

/** 框架：介面已定案，Phase 2 實作 */
export function MoneyInput(_props: MoneyInputProps): null {
  return null;
}
