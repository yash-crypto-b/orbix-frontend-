import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '../../api/dashboardApi';
import { inventoryApi } from '../../api/inventoryApi';
import { paymentApi } from '../../api/paymentApi';
import { queryKeys } from '../../lib/queryKeys';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import KPICard from '../../components/ui/KPICard';
import { SkeletonBlock, SkeletonCards } from '../../components/ui/Skeleton';
import { formatCurrency, formatINR, formatNumber } from '../../utils/formatters';
import EmptyState from '../../components/ui/EmptyState';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { calculateInventoryTurnoverPercentage } from '../../utils/inventoryMetrics';

// Recharts is ~90 KB gzipped and only needed once data arrives; loading it
// lazily keeps it out of the critical render path for this page.
const RechartsLineChart = lazy(() => import('./charts/StockUsageChart'));
const RechartsPieChart = lazy(() => import('./charts/CategoryDonutChart'));

const palette = ['#D4A017', '#A67C00', '#2ECC71', '#F39C12', '#3498DB', '#8E8E8E'];
const rangeToDays = {
  '30d': 30,
  '90d': 90,
  ytd: null,
};

export default function ReportsPage() {
  const [range, setRange] = useState('30d');
  const [clockTick, setClockTick] = useState(0);

  const summaryQuery = useQuery({
    queryKey: queryKeys.summary(),
    queryFn: dashboardApi.summary,
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
  });
  const batchesQuery = useQuery({
    queryKey: queryKeys.batches({ limit: 400 }),
    queryFn: () => inventoryApi.batches({ limit: 400 }),
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
  });
  const paymentsQuery = useQuery({
    queryKey: queryKeys.payments(),
    queryFn: () => paymentApi.payments(),
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
  });

  useEffect(() => {
    const intervalId = window.setInterval(() => setClockTick((tick) => tick + 1), 60000);
    return () => window.clearInterval(intervalId);
  }, []);

  const batches = batchesQuery.data?.batches || [];
  const payments = paymentsQuery.data?.payments || [];

  const liveBatches = useMemo(() => {
    const days = rangeToDays[range];
    if (!days) {
      const startOfYear = new Date(new Date().getFullYear(), 0, 1).getTime();
      return batches.filter((batch) => new Date(batch.createdAt || 0).getTime() >= startOfYear);
    }

    const windowStart = Date.now() - days * 24 * 60 * 60 * 1000;
    return batches.filter((batch) => new Date(batch.createdAt || 0).getTime() >= windowStart);
  }, [batches, range]);

  const chartBatches = liveBatches;

  const stockUsageComparison = useMemo(() => {
    const orderedBatches = [...chartBatches]
      .sort((left, right) => new Date(left.createdAt || 0) - new Date(right.createdAt || 0))
      .slice(-8);

    if (!orderedBatches.length) {
      return [{ label: 'No data', currentUsage: 0, predeterminedUsage: 0, optimalUsage: 0 }];
    }

    return orderedBatches.map((batch, index) => {
      const received = Number(batch.quantity || 0);
      const remaining = Number(batch.remainingQuantity || 0);
      const currentUsage = Math.max(received - remaining, 0);
      const predeterminedUsage = Math.round(received * 0.8);
      const optimalUsage = Math.round(received * 0.65);

      return {
        label: batch.batchCode || `B${index + 1}`,
        currentUsage,
        predeterminedUsage,
        optimalUsage,
      };
    });
  }, [chartBatches]);

  const categoryBreakdown = useMemo(() => {
    const grouped = chartBatches.reduce((acc, batch) => {
      const category = batch.itemId?.category || 'Others';
      acc[category] = (acc[category] || 0) + Number(batch.remainingQuantity || 0) * Number(batch.costPrice || 0);
      return acc;
    }, {});

    return Object.entries(grouped)
      .map(([name, value]) => ({ name, value }))
      .sort((left, right) => right.value - left.value);
  }, [chartBatches]);

  const zones = useMemo(() => {
    return Object.values(
      chartBatches.reduce((acc, batch) => {
        const zone = batch.location || 'main-warehouse';
        acc[zone] = acc[zone] || { zone, capacity: 0, throughput: 0 };
        acc[zone].capacity += Number(batch.quantity || 0);
        acc[zone].throughput += Number(batch.remainingQuantity || 0);
        return acc;
      }, {})
    );
  }, [chartBatches]);

  const averageFulfillmentHours = useMemo(() => {
    const activeBatches = chartBatches.filter((batch) => batch.status === 'active');
    if (!activeBatches.length) return 0;

    const now = Date.now();
    const totalHours = activeBatches.reduce((sum, batch) => {
      const createdAt = new Date(batch.createdAt || 0).getTime();
      if (Number.isNaN(createdAt)) return sum;
      return sum + Math.max((now - createdAt) / (1000 * 60 * 60), 0);
    }, 0);

    return totalHours / activeBatches.length;
  }, [chartBatches, clockTick]);

  if (summaryQuery.isLoading || batchesQuery.isLoading || paymentsQuery.isLoading) {
    return (
      <div className="stack-lg">
        <SkeletonCards count={4} />
        <div className="two-col">
          <Card><CardBody><SkeletonBlock className="skeleton-block--wide" /></CardBody></Card>
          <Card><CardBody><SkeletonBlock className="skeleton-block--wide" /></CardBody></Card>
        </div>
      </div>
    );
  }

  const totalStockValue = chartBatches.reduce((total, batch) => total + Number(batch.remainingQuantity || 0) * Number(batch.costPrice || 0), 0);
  const overdue = payments.filter((payment) => payment.status === 'overdue').length;
  const inventoryTurnover = calculateInventoryTurnoverPercentage(chartBatches);
  const lastSyncedAt = Math.max(summaryQuery.dataUpdatedAt || 0, batchesQuery.dataUpdatedAt || 0, paymentsQuery.dataUpdatedAt || 0);
  const liveUpdatedLabel = lastSyncedAt ? new Date(lastSyncedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : 'refreshing now';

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
        <Button variant="ghost" disabled title="Report scheduling is not available yet">Schedule Report</Button>
      </div>

      <section className="kpi-grid">
        <KPICard
          label="Inventory Turnover"
          value={`${inventoryTurnover.toFixed(1)}%`}
          subtitle={`Consumed stock vs received stock - ${range.toUpperCase()}`}
        />
        <KPICard label="Total Stock Value" value={formatINR(totalStockValue)} subtitle={`${formatNumber(chartBatches.length)} live batches`} />
        <KPICard label="Avg Fulfillment" value={`${averageFulfillmentHours.toFixed(1)}h`} subtitle="Average time stock has been active" />
        <KPICard label="Out-of-Stock" value={`${formatNumber(overdue)} critical`} subtitle="Open payment risk and stock gaps" />
      </section>

      <section className="two-col">
        <Card>
          <CardHeader>
            <CardTitle>Stock movement vs usage target</CardTitle>
          </CardHeader>
          <CardBody>
            <div className="chart-shell">
              <Suspense fallback={<SkeletonBlock className="skeleton-block--wide" />}>
                <RechartsLineChart data={stockUsageComparison} />
              </Suspense>
            </div>
            <div className="legend-list">
              <div className="legend-item">
                <span className="legend-dot" style={{ background: '#E74C3C' }} />
                <span>Current usage</span>
              </div>
              <div className="legend-item">
                <span className="legend-dot" style={{ background: '#D4A017' }} />
                <span>Predetermined usage</span>
              </div>
              <div className="legend-item">
                <span className="legend-dot" style={{ background: '#2ECC71' }} />
                <span>Optimal usage</span>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Category breakdown</CardTitle>
            <span className="chart-meta">Live sync {liveUpdatedLabel}</span>
          </CardHeader>
          <CardBody>
            {categoryBreakdown.length ? (
              <>
                <div className="chart-shell chart-shell--donut">
                  <Suspense fallback={<SkeletonBlock className="skeleton-block--wide" />}>
                    <RechartsPieChart data={categoryBreakdown} palette={palette} />
                  </Suspense>
                  <div className="chart-shell__center" aria-hidden="true">
                    <strong className="chart-shell__value">{formatINR(totalStockValue)}</strong>
                    <span className="chart-shell__label">Live stock value</span>
                    <small className="chart-shell__subtext">{formatNumber(chartBatches.length)} batches</small>
                  </div>
                </div>
                <div className="legend-list">
                  {categoryBreakdown.map((item, index) => (
                    <div key={item.name} className="legend-item">
                      <span className="legend-dot" style={{ background: palette[index % palette.length] }} />
                      <span>{item.name}</span>
                      <strong>{formatINR(item.value)}</strong>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <EmptyState title="No category data" description="As new batches arrive, the donut chart will update automatically." />
            )}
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
              {zones.map((zone) => {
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
