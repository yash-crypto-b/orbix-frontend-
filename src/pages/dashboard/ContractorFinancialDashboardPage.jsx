import { useQuery } from '@tanstack/react-query';
import { CircleDollarSign, Clock3, Star, Target, Wallet } from 'lucide-react';
import { financialDashboardApi } from '../../api/financialDashboardApi';
import { queryKeys } from '../../lib/queryKeys';
import KPICard from '../../components/ui/KPICard';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Table from '../../components/ui/Table';
import EmptyState from '../../components/ui/EmptyState';
import { SkeletonCards, SkeletonTable } from '../../components/ui/Skeleton';
import { formatINR } from '../../utils/formatters';

// Payment status comes from the server (pending > 0 => UNPAID/PARTIAL), so the
// UI only maps it to a badge variant.
const statusVariant = { PAID: 'paid', PARTIAL: 'normal', UNPAID: 'overdue' };

const signedMoney = (value) => formatINR(value || 0);

export default function ContractorFinancialDashboardPage() {
  const { data, isLoading, isError, error, refetch, dataUpdatedAt } = useQuery({
    queryKey: queryKeys.financialDashboard(),
    queryFn: financialDashboardApi.get,
    staleTime: 30 * 1000,
    refetchInterval: 60000,
    refetchIntervalInBackground: false,
  });

  if (isError) {
    return (
      <EmptyState
        title="Financial dashboard unavailable"
        description={
          error?.response?.data?.error?.message
          || error?.message
          || 'The contractor financial summary could not be loaded.'
        }
        actionLabel="Try again"
        onAction={() => refetch()}
      />
    );
  }

  const summary = data?.summary || {};
  const losses = data?.inventory_losses || [];
  const projects = data?.projects || [];
  const totalLoss = summary.total_inventory_loss || 0;

  const kpis = [
    {
      label: 'Total Project Value',
      value: formatINR(summary.total_project_value || 0),
      subtitle: `${summary.project_count || 0} projects`,
      icon: <Wallet size={18} />,
    },
    {
      label: 'Total Paid',
      value: formatINR(summary.total_amount_paid || 0),
      subtitle: 'Received across all projects',
      icon: <CircleDollarSign size={18} />,
    },
    {
      label: 'Total Pending',
      value: formatINR(summary.total_amount_pending || 0),
      subtitle: 'Outstanding across all projects',
      icon: <Clock3 size={18} />,
    },
    {
      label: 'Acquisition Cost (CAC)',
      value: formatINR(summary.customer_acquisition_cost || 0),
      subtitle: 'Average per customer',
      icon: <Target size={18} />,
    },
    {
      label: 'Satisfaction Score',
      value: `${Number(summary.customer_satisfaction_score || 0).toFixed(1)} / 5.0`,
      subtitle: 'Average customer rating',
      icon: <Star size={18} />,
    },
  ];

  return (
    <div className="stack-xl">
      <div className="toolbar toolbar--space">
        <div>
          <h2 className="card__title">Contractor Financial Dashboard</h2>
          <p className="metric-label">Project value, payments and inventory losses across your projects.</p>
        </div>
        <span className="chart-meta">
          {isLoading
            ? 'Loading…'
            : `Updated ${dataUpdatedAt ? new Date(dataUpdatedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : 'just now'}`}
        </span>
      </div>

      <section className="kpi-grid kpi-grid--five">
        {isLoading ? <SkeletonCards count={5} /> : kpis.map((kpi) => <KPICard key={kpi.label} {...kpi} />)}
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Inventory Losses</CardTitle>
          <span className="chart-meta">
            {formatINR(totalLoss)} total
            {data?.inventory_losses_truncated ? ` · top ${losses.length} of ${data.inventory_losses_total}` : ''}
          </span>
        </CardHeader>
        <CardBody>
          {isLoading ? (
            <SkeletonTable rows={4} cols={2} />
          ) : losses.length ? (
            <div className="finance-losses">
              {losses.map((loss, index) => (
                <div key={`${loss.inventory_name}-${index}`} className="finance-losses__row">
                  <span className="finance-losses__name">{loss.inventory_name}</span>
                  <span className="finance-losses__amount">-{signedMoney(loss.loss_amount)}</span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No inventory losses"
              description="Losses recorded against your projects will be listed here."
            />
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Project Breakdown</CardTitle>
          <span className="chart-meta">{projects.length} shown</span>
        </CardHeader>
        <CardBody>
          {isLoading ? (
            <SkeletonTable rows={5} cols={7} />
          ) : (
            <Table
              rowKey="project_id"
              columns={[
                { key: 'project_name', label: 'Project', render: (row) => row.project_name },
                { key: 'revenue', label: 'Revenue', render: (row) => formatINR(row.revenue) },
                { key: 'cost', label: 'Cost', render: (row) => formatINR(row.cost) },
                {
                  key: 'profit',
                  label: 'Profit',
                  render: (row) => (
                    <span className={row.profit >= 0 ? 'value--positive' : 'value--negative'}>
                      {formatINR(row.profit)}
                    </span>
                  ),
                },
                {
                  key: 'paid',
                  label: 'Amount Paid',
                  render: (row) => <span className="value--positive">{formatINR(row.paid)}</span>,
                },
                {
                  key: 'pending',
                  label: 'Amount Pending',
                  render: (row) => (
                    <span className={row.pending > 0 ? 'value--negative' : ''}>{formatINR(row.pending)}</span>
                  ),
                },
                {
                  key: 'payment_status',
                  label: 'Status',
                  render: (row) => (
                    <Badge status={statusVariant[row.payment_status] || 'muted'}>
                      {row.payment_status}
                    </Badge>
                  ),
                },
              ]}
              rows={projects}
              empty={(
                <EmptyState
                  title="No projects yet"
                  description="Create a project and its financial breakdown will appear here."
                />
              )}
            />
          )}
        </CardBody>
      </Card>
    </div>
  );
}
