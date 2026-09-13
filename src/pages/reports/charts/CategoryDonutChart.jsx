import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

// Extracted from ReportsPage so recharts lands in its own lazy chunk and is
// only downloaded when the reports page actually renders a chart.
export default function CategoryDonutChart({ data, palette }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={70} outerRadius={110} paddingAngle={2}>
          {data.map((entry, index) => (
            <Cell key={entry.name} fill={palette[index % palette.length]} />
          ))}
        </Pie>
        <Tooltip contentStyle={{ background: '#141414', border: '1px solid #2A2A2A' }} />
      </PieChart>
    </ResponsiveContainer>
  );
}
