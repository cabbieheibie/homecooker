import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatUnitPrice } from '../../domain/pricing';
import type { PricePoint } from '../../domain/stats';
import { axisProps, CHART } from './theme';
import { TooltipBox } from './ChartTooltip';

/** 個別食材價格歷史折線圖：一條線連起所有紀錄，點的顏色表示通路 */
export interface PriceHistoryChartProps {
  points: PricePoint[];
  unitLabel: string;
}

export function PriceHistoryChart({ points, unitLabel }: PriceHistoryChartProps) {
  const rows = points.map((p, i) => ({ ...p, i, label: `${Number(p.date.slice(5, 7))}/${Number(p.date.slice(8))}` }));
  const hasBoth = new Set(points.map((p) => p.source)).size > 1;
  return (
    <div>
      <div className="h-52 w-full" role="img" aria-label="價格變化折線圖">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 10, right: 12, bottom: 0, left: -8 }}>
            <CartesianGrid stroke={CHART.grid} vertical={false} />
            <XAxis dataKey="i" {...axisProps} tickFormatter={(i: number) => rows[i]?.label ?? ''} minTickGap={16} />
            <YAxis {...axisProps} width={44} domain={['auto', 'auto']} tickFormatter={(v: number) => formatUnitPrice(v)} />
            <Tooltip
              cursor={{ stroke: CHART.axis, strokeDasharray: '3 3' }}
              content={({ active, payload }) => {
                const p = payload?.[0]?.payload as (typeof rows)[number] | undefined;
                if (!active || !p) return null;
                return (
                  <TooltipBox
                    title={p.date}
                    rows={[
                      { color: p.source === 'market' ? CHART.market : CHART.costco, label: p.source === 'market' ? '菜市場' : '好市多', value: `${formatUnitPrice(p.price)} ${unitLabel}` },
                      { label: '紀錄', value: p.rawText },
                    ]}
                  />
                );
              }}
            />
            <Line
              type="linear"
              dataKey="price"
              stroke={CHART.axis}
              strokeWidth={1.5}
              isAnimationActive={false}
              dot={(props: { cx?: number; cy?: number; payload?: (typeof rows)[number]; index?: number }) => (
                <circle
                  key={props.index}
                  cx={props.cx}
                  cy={props.cy}
                  r={4.5}
                  fill={props.payload?.source === 'costco' ? CHART.costco : CHART.market}
                  stroke={CHART.surface}
                  strokeWidth={2}
                />
              )}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      {hasBoth && (
        <div className="mt-1 flex justify-center gap-4 text-xs text-muted">
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: CHART.market }} />
            菜市場
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: CHART.costco }} />
            好市多
          </span>
        </div>
      )}
    </div>
  );
}
