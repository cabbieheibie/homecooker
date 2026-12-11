import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { formatMoney } from '../../domain/money';
import { CHART } from './theme';

/** 通路支出圓餅圖（甜甜圈＋旁邊的圖例數值） */
export interface SourcePieChartProps {
  market: number;
  costco: number;
}

export function SourcePieChart({ market, costco }: SourcePieChartProps) {
  const total = market + costco;
  const data = [
    { name: '菜市場', value: market, color: CHART.market },
    { name: '好市多', value: costco, color: CHART.costco },
  ];
  if (total === 0) return <p className="py-6 text-center text-sm text-muted">沒有資料</p>;
  return (
    <div className="flex items-center gap-4">
      <div className="h-32 w-32 shrink-0" role="img" aria-label={`菜市場 ${Math.round((market / total) * 100)}%，好市多 ${Math.round((costco / total) * 100)}%`}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" innerRadius="58%" outerRadius="100%" startAngle={90} endAngle={-270} stroke={CHART.surface} strokeWidth={2} isAnimationActive={false}>
              {data.map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="flex-1 space-y-2 text-sm">
        {data.map((d) => (
          <li key={d.name}>
            <div className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
              <span>{d.name}</span>
              <span className="tabular ml-auto font-semibold">{Math.round((d.value / total) * 100)}%</span>
            </div>
            <p className="tabular pl-4 text-xs text-muted">{formatMoney(d.value)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
