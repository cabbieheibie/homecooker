/**
 * 圖表配色（已用 dataviz 驗證工具檢查：亮度、彩度、色盲可辨識度、對比皆通過）
 * 文字一律用文字色，顏色只用在圖形上。
 */
export const CHART = {
  market: '#38904f',
  costco: '#2f6db3',
  total: '#38904f',
  unallocated: '#b8ae9c',
  grid: '#ece3d2',
  axis: '#8a7f6c',
  text: '#3b3428',
  surface: '#fffdf8',
} as const;

export const axisProps = {
  stroke: CHART.axis,
  tick: { fill: CHART.axis, fontSize: 11 },
  tickLine: false,
  axisLine: false,
} as const;

/** 大數字縮寫：12,345 → 1.2萬 */
export function shortMoney(v: number): string {
  if (Math.abs(v) >= 10000) return `${(v / 10000).toFixed(v % 10000 === 0 ? 0 : 1)}萬`;
  return v.toLocaleString('en-US');
}
