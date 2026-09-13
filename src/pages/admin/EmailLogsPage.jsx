import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import Pagination from '../../components/ui/Pagination';
import { SkeletonTable } from '../../components/ui/Skeleton';
import Badge from '../../components/ui/Badge';
import EmptyState from '../../components/ui/EmptyState';
import { notificationApi } from '../../api/notificationApi';
import { queryKeys } from '../../lib/queryKeys';

const PAGE_SIZE = 25;

export default function EmailLogsPage() {
  const [page, setPage] = useState(1);

  const logsQuery = useQuery({
    queryKey: queryKeys.emailLogs({ page, limit: PAGE_SIZE }),
    queryFn: () => notificationApi.emailLogs({ page, limit: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  const logs = logsQuery.data?.logs || [];
  const hasMore = Boolean(logsQuery.data?.hasMore);

  return (
    <div className="page-stack">
      <Card>
        <CardHeader>
          <CardTitle>Email logs</CardTitle>
        </CardHeader>
        <CardBody>
          {logsQuery.isLoading ? (
            <SkeletonTable rows={6} cols={4} />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>To</th>
                    <th>Subject</th>
                    <th>Template</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log._id}>
                      <td>{log.to}</td>
                      <td>{log.subject}</td>
                      <td>{log.template}</td>
                      <td><Badge status={log.status === 'sent' ? 'paid' : log.status}>{log.status}</Badge></td>
                    </tr>
                  ))}
                  {!logs.length && (
                    <tr>
                      <td colSpan={4}>
                        <EmptyState title="No emails sent" description="Outbound notification history will appear here." />
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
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
