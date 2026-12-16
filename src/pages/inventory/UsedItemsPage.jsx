import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { inventoryApi } from '../../api/inventoryApi';
import useDebouncedValue from '../../hooks/useDebouncedValue';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Pagination from '../../components/ui/Pagination';
import Table from '../../components/ui/Table';
import EmptyState from '../../components/ui/EmptyState';
import InventoryStatusBadge from '../../components/inventory/InventoryStatusBadge';
import { formatDate, formatNumber } from '../../utils/formatters';
import { queryKeys } from '../../lib/queryKeys';

/**
 * Used / completed inventory (spec §33): historical records never disappear.
 * Completed batches remain fully queryable with their original quantities.
 */
export default function UsedItemsPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search, 300);

  const usedQuery = useQuery({
    queryKey: queryKeys.usedItems({ search: debouncedSearch, page, limit: 10 }),
    queryFn: () => inventoryApi.usedItems({ search: debouncedSearch, page, limit: 10 }),
    placeholderData: keepPreviousData,
  });

  const batches = usedQuery.data?.batches || [];

  return (
    <div className="stack-lg">
      <Card>
        <CardHeader className="inventory-header">
          <CardTitle>Used items</CardTitle>
          <Input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search batch, product, supplier…"
            aria-label="Search used items"
          />
        </CardHeader>
        <CardBody>
          <Table
            rowKey="id"
            columns={[
              {
                key: 'batchCode',
                label: 'Batch',
                render: (row) => (
                  <Link className="mono accent" to={`/inventory/batch/${row.batchCode}`}>{row.batchCode}</Link>
                ),
              },
              { key: 'product', label: 'Product', render: (row) => row.itemId?.name || '—' },
              { key: 'sku', label: 'SKU', render: (row) => row.itemId?.sku || '—' },
              { key: 'original', label: 'Original qty', render: (row) => formatNumber(row.quantity) },
              { key: 'used', label: 'Used qty', render: (row) => formatNumber(row.usedQuantity) },
              { key: 'received', label: 'Received', render: (row) => formatDate(row.receivedAt || row.createdAt) },
              { key: 'completed', label: 'Completed', render: (row) => formatDate(row.completedAt) },
              { key: 'slot', label: 'Slot', render: (row) => row.slotId?.slotCode || row.location || '—' },
              { key: 'supplier', label: 'Supplier', render: (row) => row.supplierId?.name || '—' },
              { key: 'status', label: 'Status', render: (row) => <InventoryStatusBadge status={row.status} /> },
            ]}
            rows={batches}
            empty={
              usedQuery.isPending ? (
                <EmptyState title="Loading…" description="Fetching used items." />
              ) : (
                <EmptyState
                  title="No completed batches"
                  description="Batches appear here when their quantity reaches zero — records are kept permanently."
                />
              )
            }
          />
          <Pagination
            page={page}
            hasMore={batches.length === Number(usedQuery.data?.limit || 10)}
            onPageChange={setPage}
            disabled={usedQuery.isPending}
          />
        </CardBody>
      </Card>
    </div>
  );
}
