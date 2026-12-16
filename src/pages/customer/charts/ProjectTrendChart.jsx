import {
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatINR } from '../../../utils/formatters';

const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 });
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// 'YYYY-MM' -> 'Jan 26'. Kept local: the chart is the only consumer and the
// server already sends a sortable period key.
const formatPeriod = (period) => {
  const [year, month] = String(period).split('-').map(Number);
  if (!year || !month) return period;
  return `${months[month - 1]} ${String(year).slice(2)}`;
};

export default function ProjectTrendChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={320}>
      <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid stroke="#2A2A2A" strokeDasharray="3 3" />
        <XAxis dataKey="period" stroke="#9A9A9A" tickFormatter={formatPeriod} minTickGap={16} />
        <YAxis
          yAxisId="pct"
          domain={[0, 100]}
          stroke="#9A9A9A"
          tickFormatter={(value) => `${value}%`}
        />
        <YAxis
          yAxisId="money"
          orientation="right"
          stroke="#9A9A9A"
          tickFormatter={(value) => compact.format(value)}
        />
        <Tooltip
          contentStyle={{ background: '#141414', border: '1px solid #2A2A2A' }}
          labelFormatter={formatPeriod}
          formatter={(value, name) => (
            name === 'Cumulative paid' ? [formatINR(value), name] : [`${value}%`, name]
          )}
        />
        <Legend />
        {/* Planned is dashed so the two progress series stay distinguishable
            without relying on colour alone. */}
        <Line
          yAxisId="pct"
          type="monotone"
          dataKey="planned_pct"
          name="Planned progress"
          stroke="#D4A017"
          strokeWidth={3}
          strokeDasharray="6 4"
          dot={false}
        />
        <Line
          yAxisId="pct"
          type="monotone"
          dataKey="actual_pct"
          name="Actual progress"
          stroke="#2ECC71"
          strokeWidth={3}
          dot={false}
        />
        <Line
          yAxisId="money"
          type="monotone"
          dataKey="cumulative_outlay"
          name="Cumulative paid"
          stroke="#3498DB"
          strokeWidth={2}
          dot={false}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
