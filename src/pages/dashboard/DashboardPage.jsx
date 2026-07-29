import { useQuery } from '@tanstack/react-query';
import { AlertCircle, CreditCard, PackageCheck, TrendingUp, Warehouse } from 'lucide-react';
import { dashboardApi } from '../../api/dashboardApi';
import { paymentApi } from '../../api/paymentApi';
import { inventoryApi } from '../../api/inventoryApi';
import KPICard from '../../components/ui/KPICard';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Table from '../../components/ui/Table';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import { formatCurrency, formatDate, formatNumber } from '../../utils/formatters';

function deriveKpis(summary, batches, payments) {
  const totalStockValue = batches.reduce(
    (total, batch) => total + Number(batch.remainingQuantity || 0) * Number(batch.costPrice || 0),
    0
  );
  const turnover = batches.length ? (batches.filter((batch) => batch.status === 'depleted').length / batches.length) * 100 : 0;
  const triggered = summary?.restockAlerts?.triggered || 0;
  const pending = summary?.payments?.pending || 0;

  return [
    { label: 'Total Stock Value', value: formatCurrency(totalStockValue), subtitle: `${formatNumber(batches.length)} batches`, icon: <Warehouse size={18} /> },
    { label: 'Inventory Turnover', value: `${turnover.toFixed(1)}%`, subtitle: 'Based on depleted batches', icon: <TrendingUp size={18} /> },
    { label: 'Active Alerts', value: formatNumber(triggered), subtitle: 'Restock rules triggered', icon: <AlertCircle size={18} /> },
    { label: 'Pending Payments', value: formatNumber(pending), subtitle: `${formatNumber(payments.length)} tracked reminders`, icon: <CreditCard size={18} /> },
  ];
}

export default function DashboardPage() {
  const summaryQuery = useQuery({ queryKey: ['dashboard-summary'], queryFn: dashboardApi.summary });
  const batchesQuery = useQuery({ queryKey: ['dashboard-batches'], queryFn: () => inventoryApi.batches({ limit: 200 }) });
  const paymentsQuery = useQuery({ queryKey: ['dashboard-payments'], queryFn: () => paymentApi.payments() });

  const summary = summaryQuery.data || {};
  const batches = batchesQuery.data?.batches || [];
  const payments = paymentsQuery.data?.payments || [];
  const kpis = deriveKpis(summary, batches, payments);
  const lowStockItems = summary?.restockAlerts?.lowStockItems || [];
  const upcoming = (summary?.payments?.upcomingPayments || payments).slice(0, 6);
  const zones = Object.values(
    batches.reduce((acc, batch) => {
      const zone = batch.location || 'main-warehouse';
      acc[zone] = acc[zone] || { zone, total: 0, occupied: 0 };
      acc[zone].total += Number(batch.quantity || 0);
      acc[zone].occupied += Number(batch.remainingQuantity || 0);
      return acc;
    }, {})
  );

  if (summaryQuery.isLoading || batchesQuery.isLoading || paymentsQuery.isLoading) {
    return (
      <div className="page-loader">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="stack-xl">
      <section className="kpi-grid">
        {kpis.map((kpi) => (
          <KPICard key={kpi.label} {...kpi} />
        ))}
      </section>

      <section className="two-col">
        <Card>
          <CardHeader>
            <CardTitle>Restock alerts</CardTitle>
          </CardHeader>
          <CardBody>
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
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment reminders</CardTitle>
          </CardHeader>
          <CardBody>
            <div className="calendar-mini">
              {upcoming.length ? (
                upcoming.map((payment) => (
                  <div key={payment._id} className="calendar-mini__item">
                    <div>
                      <strong>{payment.invoiceNumber}</strong>
                      <p>{payment.supplierId?.name || 'Supplier'}</p>
                    </div>
                    <div className="calendar-mini__meta">
                      <span>{formatCurrency(payment.amount)}</span>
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
        </CardBody>
      </Card>
    </div>
  );
}
