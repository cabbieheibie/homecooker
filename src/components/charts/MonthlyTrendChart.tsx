import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatMoney } from '../../domain/money';
import { axisProps, CHART, shortMoney } from './theme';
import { TooltipBox } from './ChartTooltip';

/** 每月支出折線圖（單一系列：每月總伙食費） */
export interface MonthlyTrendChartProps {
  data: { month: string; total: number; market: number; costco: number }[];
}

export function MonthlyTrendChart({ data }: MonthlyTrendChartProps) {
  const rows = data.map((d) => ({ ...d, label: `${Number(d.month.slice(5))}月` }));
  return (
    <div className="h-52 w-full" role="img" aria-label="每月支出折線圖">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows} margin={{ top: 10, right: 12, bottom: 0, left: -8 }}>
          <CartesianGrid stroke={CHART.grid} vertical={false} />
          <XAxis dataKey="label" {...axisProps} interval={0} fontSize={10} />
          <YAxis {...axisProps} width={44} tickFormatter={shortMoney} />
          <Tooltip
            cursor={{ stroke: CHART.axis, strokeDasharray: '3 3' }}
            content={({ active, payload }) => {
              const p = payload?.[0]?.payload as (typeof rows)[number] | undefined;
              if (!active || !p) return null;
              return (
                <TooltipBox
                  title={p.label}
                  rows={[
                    { label: '總計', value: formatMoney(p.total) },
                    { color: CHART.market, label: '菜市場', value: formatMoney(p.market) },
                    { color: CHART.costco, label: '好市多', value: formatMoney(p.costco) },
                  ]}
                />
              );
            }}
          />
          <Line type="monotone" dataKey="total" stroke={CHART.total} strokeWidth={2} dot={{ r: 3.5, fill: CHART.total, stroke: CHART.surface, strokeWidth: 2 }} activeDot={{ r: 5 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
