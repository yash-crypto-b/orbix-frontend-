import { lazy, Suspense, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CalendarClock, CircleDollarSign, Clock3, RefreshCw, Star, Wallet } from 'lucide-react';
import { customerDashboardApi } from '../../api/customerDashboardApi';
import { queryKeys } from '../../lib/queryKeys';
import KPICard from '../../components/ui/KPICard';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Table from '../../components/ui/Table';
import EmptyState from '../../components/ui/EmptyState';
import ProgressGallery from '../../components/customer/ProgressGallery';
import { SkeletonBlock, SkeletonCards, SkeletonTable } from '../../components/ui/Skeleton';
import { formatDate, formatDateTime, formatINR, formatNumber } from '../../utils/formatters';

// Recharts is ~90 KB gzipped; keep it out of the page's critical chunk.
const ProjectTrendChart = lazy(() => import('./charts/ProjectTrendChart'));

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const milestoneVariant = {
  COMPLETED: 'completed',
  ON_TRACK: 'active',
  AT_RISK: 'normal',
  DELAYED: 'overdue',
};

const parseDay = (value) => {
  if (!value) return 0;
  // 'YYYY-MM-DD' -> local midnight, so "today" is not shifted a day in
  // negative UTC offsets.
  const date = new Date(String(value).length === 10 ? `${value}T00:00:00` : value);
  return Number.isNaN(date.getTime()) ? 0 : date.getTime();
};

const groupByDay = (logs) => logs.reduce((groups, log) => {
  const last = groups[groups.length - 1];
  if (last && last.date === log.log_date) last.items.push(log);
  else groups.push({ date: log.log_date, items: [log] });
  return groups;
}, []);

export default function CustomerDashboardPage() {
  const navigate = useNavigate();
  const [selectedMilestoneId, setSelectedMilestoneId] = useState(null);
  const [range, setRange] = useState('week');

  const { data, isLoading, isFetching, isError, error, refetch, dataUpdatedAt } = useQuery({
    queryKey: queryKeys.customerDashboard(),
    queryFn: customerDashboardApi.get,
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
    refetchIntervalInBackground: false,
  });

  const errorCode = error?.response?.data?.error?.code;

  const filteredLogs = useMemo(() => {
    const logs = data?.work_logs || [];
    if (selectedMilestoneId) return logs.filter((log) => log.milestone_id === selectedMilestoneId);
    if (range === 'week') {
      const cutoff = Date.now() - WEEK_MS;
      return logs.filter((log) => parseDay(log.log_date) >= cutoff);
    }
    return logs;
  }, [data, selectedMilestoneId, range]);

  const filteredMedia = useMemo(() => {
    const media = data?.media || [];
    if (selectedMilestoneId) return media.filter((item) => item.milestone_id === selectedMilestoneId);
    if (range === 'week') {
      const cutoff = Date.now() - WEEK_MS;
      return media.filter((item) => new Date(item.captured_at).getTime() >= cutoff);
    }
    return media;
  }, [data, selectedMilestoneId, range]);

  const groupedLogs = useMemo(() => groupByDay(filteredLogs), [filteredLogs]);

  if (isError) {
    if (errorCode === 'PROJECT_REQUIRED') {
      return (
        <EmptyState
          title="No project selected"
          description="Choose a project to open its dashboard."
          actionLabel="Open projects"
          onAction={() => navigate('/projects')}
        />
      );
    }

    return (
      <EmptyState
        title="Dashboard unavailable"
        description={error?.response?.data?.error?.message || error?.message || 'The project dashboard could not be loaded.'}
        actionLabel="Try again"
        onAction={() => refetch()}
      />
    );
  }

  const project = data?.project;
  const financial = data?.financial || {};
  const progress = data?.progress || {};
  const inventory = data?.inventory || {};
  const satisfaction = data?.satisfaction || {};
  const milestones = progress.milestones || [];
  const items = inventory.items || [];
  const trend = data?.trend || [];
  const selectedMilestone = milestones.find((m) => m.id === selectedMilestoneId) || null;

  const kpis = [
    {
      label: 'Total Project Value',
      value: formatINR(financial.total_value || 0),
      subtitle: project?.name || 'Project',
      icon: <Wallet size={18} />,
    },
    {
      label: 'Total Paid',
      value: formatINR(financial.total_paid || 0),
      subtitle: `${(financial.collected_pct || 0).toFixed(1)}% of value collected`,
      icon: <CircleDollarSign size={18} />,
    },
    {
      label: 'Total Due',
      value: formatINR(financial.total_due || 0),
      subtitle: financial.total_due > 0 ? 'Outstanding balance' : 'Nothing outstanding',
      icon: <Clock3 size={18} />,
    },
    {
      label: 'Completion',
      value: `${(progress.completion_pct || 0).toFixed(0)}%`,
      subtitle: `Planned ${(progress.planned_pct || 0).toFixed(0)}% to date`,
      icon: <CalendarClock size={18} />,
    },
    {
      label: 'Satisfaction',
      value: `${Number(satisfaction.score || 0).toFixed(1)} / 5.0`,
      subtitle: 'Recorded project rating',
      icon: <Star size={18} />,
    },
  ];

  return (
    <div className="stack-xl">
      <div className="toolbar toolbar--space">
        <div>
          <h2 className="card__title">{project?.name || 'Customer Dashboard'}</h2>
          <p className="metric-label">
            {project?.location ? `${project.location} · ` : ''}
            {isLoading
              ? 'Loading…'
              : `Updated ${dataUpdatedAt ? new Date(dataUpdatedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : 'just now'}`}
          </p>
        </div>
        <Button variant="ghost" onClick={() => refetch()} disabled={isFetching} type="button">
          <RefreshCw size={16} /> {isFetching ? 'Refreshing…' : 'Refresh'}
        </Button>
      </div>

      <section className="kpi-grid kpi-grid--five">
        {isLoading ? <SkeletonCards count={5} /> : kpis.map((kpi) => <KPICard key={kpi.label} {...kpi} />)}
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Spend and progress over time</CardTitle>
          <span className="chart-meta">Planned vs actual · cumulative payments</span>
        </CardHeader>
        <CardBody>
          {isLoading ? (
            <SkeletonBlock className="skeleton-block--wide" />
          ) : trend.length ? (
            <div className="chart-shell">
              <Suspense fallback={<SkeletonBlock className="skeleton-block--wide" />}>
                <ProjectTrendChart data={trend} />
              </Suspense>
            </div>
          ) : (
            <EmptyState
              title="No trend data yet"
              description="Milestones and recorded payments will build this chart."
            />
          )}
        </CardBody>
      </Card>

      <section className="two-col">
        <Card>
          <CardHeader>
            <CardTitle>Inventory on site</CardTitle>
            <span className="chart-meta">
              {formatINR(inventory.allocated_total || 0)} allocated
            </span>
          </CardHeader>
          <CardBody>
            {isLoading ? (
              <SkeletonTable rows={4} cols={5} />
            ) : (
              <Table
                rowKey="id"
                columns={[
                  { key: 'name', label: 'Item', render: (row) => row.name },
                  { key: 'sku', label: 'SKU', render: (row) => row.sku || '—' },
                  { key: 'on_hand', label: 'On hand', render: (row) => `${formatNumber(row.on_hand || 0)} ${row.unit || ''}`.trim() },
                  { key: 'allocated_value', label: 'Allocated', render: (row) => formatINR(row.allocated_value) },
                  { key: 'loss_value', label: 'Loss', render: (row) => (row.loss_value ? <span className="value--negative">{formatINR(row.loss_value)}</span> : '—') },
                  {
                    key: 'status',
                    label: 'Status',
                    render: (row) => {
                      if (row.low_stock) return <Badge status="low-stock">LOW</Badge>;
                      if (!row.on_hand) return <Badge status="out-of-stock">OUT</Badge>;
                      return <Badge status="in-stock">OK</Badge>;
                    },
                  },
                ]}
                rows={items}
                empty={(
                  <EmptyState
                    title="No materials recorded"
                    description="Inventory allocated to this project will appear here."
                  />
                )}
              />
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Timeline</CardTitle>
            {selectedMilestone ? (
              <Button variant="ghost" type="button" onClick={() => setSelectedMilestoneId(null)}>
                Show all
              </Button>
            ) : (
              <span className="chart-meta">{milestones.length} milestones</span>
            )}
          </CardHeader>
          <CardBody>
            {isLoading ? (
              <SkeletonTable rows={4} cols={2} />
            ) : milestones.length ? (
              <div className="timeline-list">
                {milestones.map((milestone) => {
                  const isSelected = milestone.id === selectedMilestoneId;
                  return (
                    <button
                      key={milestone.id}
                      type="button"
                      className={`timeline-item ${isSelected ? 'is-selected' : ''}`}
                      onClick={() => setSelectedMilestoneId(isSelected ? null : milestone.id)}
                      aria-pressed={isSelected}
                    >
                      <span className="timeline-item__marker" aria-hidden="true" />
                      <span className="timeline-item__body">
                        <strong>{milestone.name}</strong>
                        <span className="timeline-item__meta">
                          Planned {formatDate(milestone.planned_date)}
                          {milestone.actual_date ? ` · Done ${formatDate(milestone.actual_date)}` : ''}
                        </span>
                      </span>
                      <Badge status={milestoneVariant[milestone.state] || 'muted'}>
                        {milestone.state.replace('_', ' ')}
                      </Badge>
                    </button>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                title="No milestones"
                description="The project schedule has not been published yet."
              />
            )}
          </CardBody>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Daily work logs</CardTitle>
          <div className="chip-row">
            {selectedMilestone ? (
              <span className="chip is-active">{selectedMilestone.name}</span>
            ) : (
              <>
                <button
                  type="button"
                  className={`chip ${range === 'week' ? 'is-active' : ''}`}
                  onClick={() => setRange('week')}
                >
                  This week
                </button>
                <button
                  type="button"
                  className={`chip ${range === 'all' ? 'is-active' : ''}`}
                  onClick={() => setRange('all')}
                >
                  All time
                </button>
              </>
            )}
          </div>
        </CardHeader>
        <CardBody>
          {isLoading ? (
            <SkeletonTable rows={3} cols={2} />
          ) : groupedLogs.length ? (
            <div className="log-feed">
              {groupedLogs.map((group) => (
                <section key={group.date} className="log-group">
                  <h4 className="log-group__date">{formatDate(group.date)}</h4>
                  {group.items.map((log) => (
                    <div key={log.id} className="log-item">
                      <p>{log.summary}</p>
                      <span className="log-item__meta">
                        {log.author_role || 'Site team'} · {formatDateTime(`${log.log_date}T00:00:00`)}
                      </span>
                    </div>
                  ))}
                </section>
              ))}
            </div>
          ) : (
            <EmptyState
              title={selectedMilestone ? 'No logs for this milestone' : 'No work logs in this range'}
              description={
                selectedMilestone
                  ? 'Daily activity recorded against this milestone will appear here.'
                  : 'Choose “All time” to see older activity.'
              }
            />
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Progress pictures</CardTitle>
          <span className="chart-meta">
            {filteredMedia.length} of {data?.media?.length || 0} shown
          </span>
        </CardHeader>
        <CardBody>
          {isLoading ? (
            <SkeletonBlock className="skeleton-block--wide" />
          ) : filteredMedia.length ? (
            <ProgressGallery media={filteredMedia} />
          ) : (
            <EmptyState
              title="No pictures in this range"
              description="Site photos uploaded for this period will appear here."
            />
          )}
        </CardBody>
      </Card>

      <p className="metric-label">
        Figures reflect recorded transactions for this project only. Need something corrected?{' '}
        <Link to="/projects">Switch project</Link>
        {' '}or contact your account manager.
      </p>
    </div>
  );
}
