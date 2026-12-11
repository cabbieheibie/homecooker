import type { PricePoint } from '../../domain/stats';

/** 個別食材價格歷史折線圖（菜市場、好市多分色） */
export interface PriceHistoryChartProps {
  points: PricePoint[];
  unitLabel: string;
}

/** 框架：介面已定案，Phase 4 實作 */
export function PriceHistoryChart(_props: PriceHistoryChartProps): null {
  return null;
}
