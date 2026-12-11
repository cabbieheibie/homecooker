import type { PurchaseUnit } from '../domain/types';

/** 單位快速切換：常用單位一排按鈕（台斤 公克 公斤 顆 把 包…）＋「更多／自訂」 */
export interface UnitSelectorProps {
  value: PurchaseUnit;
  onChange: (unit: PurchaseUnit) => void;
  /** weight：只給重量；measure：重量＋容量；any：全部（含數量與自訂） */
  allow: 'weight' | 'measure' | 'any';
}

/** 框架：介面已定案，Phase 2 實作 */
export function UnitSelector(_props: UnitSelectorProps): null {
  return null;
}
