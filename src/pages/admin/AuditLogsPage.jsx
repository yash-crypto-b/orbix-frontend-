import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import Pagination from '../../components/ui/Pagination';
import { SkeletonTable } from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { notificationApi } from '../../api/notificationApi';
import { queryKeys } from '../../lib/queryKeys';

const PAGE_SIZE = 25;

export default function AuditLogsPage() {
  const [page, setPage] = useState(1);

  // keepPreviousData keeps the last page's rows visible while the next page
  // loads (stale-while-revalidate feel) instead of flashing a spinner.
  const logsQuery = useQuery({
    queryKey: queryKeys.auditLogs({ page, limit: PAGE_SIZE }),
    queryFn: () => notificationApi.auditLogs({ page, limit: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  const logs = logsQuery.data?.logs || [];
  const hasMore = Boolean(logsQuery.data?.hasMore);

  return (
    <div className="page-stack">
      <Card>
        <CardHeader>
          <CardTitle>Audit logs</CardTitle>
        </CardHeader>
        <CardBody>
          {logsQuery.isLoading ? (
            <SkeletonTable rows={6} cols={3} />
          ) : (
            <div className="stack">
              {logs.map((log) => (
                <div key={log._id} className="card card--soft">
                  <strong>{log.action}</strong>
                  <div>{log.userId || 'System'}</div>
                  <small>{new Date(log.createdAt).toLocaleString()}</small>
                </div>
              ))}
              {!logs.length && (
                <EmptyState title="No audit activity" description="Administrative actions will appear here." />
              )}
            </div>
          )}
          <Pagination
            page={page}
            hasMore={hasMore}
            onPageChange={setPage}
            disabled={logsQuery.isFetching}
          />
        </CardBody>
      </Card>
    </div>
  );
}
