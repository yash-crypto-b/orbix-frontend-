import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { dashboardApi } from '../../api/dashboardApi';
import { inventoryApi } from '../../api/inventoryApi';
import { paymentApi } from '../../api/paymentApi';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import KPICard from '../../components/ui/KPICard';
import Spinner from '../../components/ui/Spinner';
import { formatCurrency, formatNumber } from '../../utils/formatters';
import EmptyState from '../../components/ui/EmptyState';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';

const palette = ['#D4A017', '#A67C00', '#2ECC71', '#F39C12', '#3498DB', '#8E8E8E'];

export default function ReportsPage() {
  const [range, setRange] = useState('30d');
  const summaryQuery = useQuery({ queryKey: ['reports-summary'], queryFn: dashboardApi.summary });
  const batchesQuery = useQuery({ queryKey: ['reports-batches'], queryFn: () => inventoryApi.batches({ limit: 400 }) });
  const paymentsQuery = useQuery({ queryKey: ['reports-payments'], queryFn: () => paymentApi.payments() });

  const batches = batchesQuery.data?.batches || [];
  const payments = paymentsQuery.data?.payments || [];
  const summary = summaryQuery.data || {};

  const stockTrend = useMemo(() => {
    const points = batches.slice(0, 10).map((batch, index) => ({
      label: `W${index + 1}`,
      inbound: Number(batch.quantity || 0),
      outbound: Number(batch.quantity || 0) - Number(batch.remainingQuantity || 0),
    }));
    return points.length ? points : [{ label: 'W1', inbound: 0, outbound: 0 }];
  }, [batches]);

  const categoryBreakdown = useMemo(() => {
    const grouped = batches.reduce((acc, batch) => {
      const category = batch.itemId?.category || 'Others';
      acc[category] = (acc[category] || 0) + Number(batch.remainingQuantity || 0) * Number(batch.costPrice || 0);
      return acc;
    }, {});
    return Object.entries(grouped).map(([name, value]) => ({ name, value }));
  }, [batches]);

  const zones = useMemo(() => {
    return Object.values(
      batches.reduce((acc, batch) => {
        const zone = batch.location || 'main-warehouse';
        acc[zone] = acc[zone] || { zone, capacity: 0, throughput: 0 };
        acc[zone].capacity += Number(batch.quantity || 0);
        acc[zone].throughput += Number(batch.remainingQuantity || 0);
        return acc;
      }, {})
    );
  }, [batches]);

  if (summaryQuery.isLoading || batchesQuery.isLoading || paymentsQuery.isLoading) {
    return (
      <div className="page-loader">
        <Spinner size="lg" />
      </div>
    );
  }

  const totalStockValue = batches.reduce((total, batch) => total + Number(batch.remainingQuantity || 0) * Number(batch.costPrice || 0), 0);
  const overdue = payments.filter((payment) => payment.status === 'overdue').length;

  return (
    <div className="stack-lg">
      <div className="toolbar toolbar--space">
        <div className="segmented-control">
          {['30d', '90d', 'ytd'].map((item) => (
            <button key={item} type="button" className={range === item ? 'is-active' : ''} onClick={() => setRange(item)}>
              {item.toUpperCase()}
            </button>
          ))}
        </div>
        <Button variant="ghost">Schedule Report</Button>
      </div>

      <section className="kpi-grid">
        <KPICard label="Inventory Turnover" value="8.4x" subtitle="Annualized velocity" />
        <KPICard label="Total Stock Value" value={formatCurrency(totalStockValue)} subtitle={`${formatNumber(batches.length)} batches`} />
        <KPICard label="Avg Fulfillment" value="1.8h" subtitle="SLA across warehouse zones" />
        <KPICard label="Out-of-Stock" value={`${formatNumber(overdue)} critical`} subtitle="Open payment risk and stock gaps" />
      </section>

      <section className="two-col">
        <Card>
          <CardHeader>
            <CardTitle>Stock movement trends</CardTitle>
          </CardHeader>
          <CardBody>
            <div className="chart-shell">
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={stockTrend}>
                  <defs>
                    <linearGradient id="goldFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#D4A017" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#D4A017" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#2A2A2A" strokeDasharray="3 3" />
                  <XAxis dataKey="label" stroke="#9A9A9A" />
                  <YAxis stroke="#9A9A9A" />
                  <Tooltip contentStyle={{ background: '#141414', border: '1px solid #2A2A2A' }} />
                  <Area type="monotone" dataKey="inbound" stroke="#D4A017" fill="url(#goldFill)" />
                  <Area type="monotone" dataKey="outbound" stroke="#A67C00" fill="transparent" strokeDasharray="4 4" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Category breakdown</CardTitle>
          </CardHeader>
          <CardBody>
            <div className="chart-shell">
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie data={categoryBreakdown.length ? categoryBreakdown : [{ name: 'None', value: 1 }]} dataKey="value" nameKey="name" innerRadius={70} outerRadius={110}>
                    {(categoryBreakdown.length ? categoryBreakdown : [{ name: 'None', value: 1 }]).map((entry, index) => (
                      <Cell key={entry.name} fill={palette[index % palette.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#141414', border: '1px solid #2A2A2A' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="legend-list">
              {categoryBreakdown.map((item, index) => (
                <div key={item.name} className="legend-item">
                  <span className="legend-dot" style={{ background: palette[index % palette.length] }} />
                  <span>{item.name}</span>
                  <strong>{formatCurrency(item.value)}</strong>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Warehouse efficiency matrix</CardTitle>
        </CardHeader>
        <CardBody>
          {zones.length ? (
            <div className="efficiency-grid">
              {zones.map((zone, index) => {
                const utilization = zone.capacity ? Math.round((zone.throughput / zone.capacity) * 100) : 0;
                return (
                  <div key={zone.zone} className="efficiency-card">
                    <div className="efficiency-card__header">
                      <strong>{zone.zone}</strong>
                      <Badge status={utilization > 80 ? 'critical' : utilization > 50 ? 'normal' : 'optimal'}>{utilization}%</Badge>
                    </div>
                    <div className="stack">
                      <div>
                        <span className="metric-label">Utilization</span>
                        <div className="progress">
                          <div className="progress__fill" style={{ width: `${utilization}%` }} />
                        </div>
                      </div>
                      <div>
                        <span className="metric-label">Throughput</span>
                        <div className="progress progress--muted">
                          <div className="progress__fill progress__fill--muted" style={{ width: `${Math.min(utilization, 100)}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState title="No zones to report" description="Batch data will generate efficiency metrics automatically." />
          )}
        </CardBody>
      </Card>
    </div>
  );
}
