import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

// Extracted from ReportsPage so recharts lands in its own lazy chunk and is
// only downloaded when the reports page actually renders a chart.
export default function StockUsageChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data}>
        <CartesianGrid stroke="#2A2A2A" strokeDasharray="3 3" />
        <XAxis dataKey="label" stroke="#9A9A9A" />
        <YAxis stroke="#9A9A9A" />
        <Tooltip contentStyle={{ background: '#141414', border: '1px solid #2A2A2A' }} />
        <Legend />
        <Line type="monotone" dataKey="currentUsage" name="Current usage" stroke="#E74C3C" strokeWidth={3} dot={false} />
        <Line type="monotone" dataKey="predeterminedUsage" name="Predetermined usage" stroke="#D4A017" strokeWidth={3} dot={false} />
        <Line type="monotone" dataKey="optimalUsage" name="Optimal usage" stroke="#2ECC71" strokeWidth={3} strokeDasharray="6 4" dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
