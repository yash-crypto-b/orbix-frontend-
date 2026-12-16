import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, CreditCard, TrendingUp, Warehouse } from 'lucide-react';
import { dashboardApi } from '../../api/dashboardApi';
import { queryKeys } from '../../lib/queryKeys';
import KPICard from '../../components/ui/KPICard';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Table from '../../components/ui/Table';
import EmptyState from '../../components/ui/EmptyState';
import { SkeletonBlock, SkeletonTable } from '../../components/ui/Skeleton';
import { formatDate, formatINR, formatNumber } from '../../utils/formatters';

// Single-request dashboard: the backend aggregates stock value, turnover,
// capacity and zone breakdowns into one payload, so first paint no longer
// waits on three sequential API round-trips.
function useDashboardSummary() {
  return useQuery({
    queryKey: queryKeys.summary(),
    queryFn: dashboardApi.summary,
    // Data is served instantly from cache while a fresh copy refetches in the
    // background (stale-while-revalidate); 30s polling keeps it live.
    staleTime: 30 * 1000,
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
  });
}

function deriveKpis(summary) {
  const inventory = summary?.inventory || {};
  const triggered = summary?.restockAlerts?.triggered || 0;
  const pending = summary?.payments?.pending || 0;

  return [
    { label: 'Total Stock Value', value: formatINR(inventory.totalStockValue || 0), subtitle: `${formatNumber(inventory.totalActiveBatches || 0)} batches`, icon: <Warehouse size={18} /> },
    {
      label: 'Inventory Turnover',
      value: `${(inventory.inventoryTurnover || 0).toFixed(1)}%`,
      subtitle: 'Consumed stock vs received stock',
      icon: <TrendingUp size={18} />,
    },
    { label: 'Active Alerts', value: formatNumber(triggered), subtitle: 'Restock rules triggered', icon: <AlertCircle size={18} /> },
    { label: 'Pending Payments', value: formatNumber(pending), subtitle: 'Tracked reminders', icon: <CreditCard size={18} /> },
  ];
}

export default function DashboardPage() {
  const summaryQuery = useDashboardSummary();
  const summary = summaryQuery.data || {};
  const kpis = useMemo(() => deriveKpis(summary), [summary]);

  const inventory = summary.inventory || {};
  const lowStockItems = summary?.restockAlerts?.lowStockItems || [];
  const upcoming = (summary?.payments?.upcomingPayments || []).slice(0, 6);
  const zones = inventory.zones || [];
  const isLoading = summaryQuery.isLoading;

  return (
    <div className="stack-xl">
      <section className="kpi-grid">
        {isLoading
          ? Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="card kpi" aria-hidden="true">
                <div className="kpi__body">
                  <SkeletonBlock className="skeleton-block--label" />
                  <SkeletonBlock className="skeleton-block--value" />
                  <SkeletonBlock className="skeleton-block--sub" />
                </div>
              </div>
            ))
          : kpis.map((kpi) => <KPICard key={kpi.label} {...kpi} />)}
      </section>

      <section className="two-col">
        <Card>
          <CardHeader>
            <CardTitle>Restock alerts</CardTitle>
          </CardHeader>
          <CardBody>
            {isLoading ? (
              <SkeletonTable rows={4} cols={5} />
            ) : (
              <Table
                rowKey="_id"
                columns={[
                  { key: 'sku', label: 'SKU', render: (row) => row.itemId?.sku || row.item?.sku || '-' },
                  { key: 'name', label: 'Item', render: (row) => row.itemId?.name || row.item?.name || '-' },
                  { key: 'current', label: 'Stock', render: (row) => Number(row.itemId?.totalStock ?? row.currentStock ?? 0) },
                  { key: 'threshold', label: 'Threshold', render: (row) => row.minimumThreshold },
                  {
                    key: 'status',
                    label: 'Status',
                    render: (row) => <Badge status={row.isTriggered ? 'triggered' : 'safe'}>{row.isTriggered ? 'LOW' : 'SAFE'}</Badge>,
                  },
                ]}
                rows={lowStockItems}
                empty={<EmptyState title="No alerts" description="Restock rules are all calm right now." />}
              />
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment reminders</CardTitle>
          </CardHeader>
          <CardBody>
            <div className="calendar-mini">
              {isLoading ? (
                <SkeletonBlock className="skeleton-block--wide" />
              ) : upcoming.length ? (
                upcoming.map((payment) => (
                  <div key={payment._id} className="calendar-mini__item">
                    <div>
                      <strong>{payment.invoiceNumber}</strong>
                      <p>{payment.supplierId?.name || 'Supplier'}</p>
                    </div>
                    <div className="calendar-mini__meta">
                      <span>{formatINR(payment.amount)}</span>
                      <Badge status={payment.status}>{payment.status}</Badge>
                      <small>{formatDate(payment.dueDate)}</small>
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState title="No payments due" description="Your upcoming cash obligations are clear." />
              )}
            </div>
          </CardBody>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Warehouse capacity</CardTitle>
        </CardHeader>
        <CardBody>
          {isLoading ? (
            <SkeletonBlock className="skeleton-block--wide" />
          ) : zones.length ? (
            <>
              <div className="capacity-summary">
                <div>
                  <span className="metric-label">Live occupancy</span>
                  <strong>{inventory.warehouseCapacity || 0}%</strong>
                </div>
                <p>
                  {formatNumber(inventory.remainingUnits || 0)} units in storage from {formatNumber(inventory.receivedUnits || 0)} received
                </p>
              </div>
              <div className="capacity-grid">
                {zones.map((zone) => {
                  const pct = zone.total ? Math.round((zone.occupied / zone.total) * 100) : 0;
                  return (
                    <div key={zone.zone} className="capacity-card">
                      <div className="capacity-card__top">
                        <strong>{zone.zone}</strong>
                        <span>{pct}% full</span>
                      </div>
                      <div className="progress">
                        <div className="progress__fill" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <EmptyState title="No warehouse data" description="Create a few batches and the capacity meter will update automatically." />
          )}
        </CardBody>
      </Card>
    </div>
  );
}
