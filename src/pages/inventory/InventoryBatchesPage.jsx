import { useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { QrCode, ScanLine, Send, Settings2 } from 'lucide-react';
import { inventoryApi } from '../../api/inventoryApi';
import useDebouncedValue from '../../hooks/useDebouncedValue';
import useInventoryBatchMutations from '../../hooks/useInventoryBatchMutations';
import DispatchModal from '../../components/inventory/DispatchModal';
import InventoryUpdateModal from '../../components/inventory/InventoryUpdateModal';
import InventoryStatusBadge from '../../components/inventory/InventoryStatusBadge';
import QRLabel from '../../components/qr/QRLabel';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/ui/Pagination';
import Table from '../../components/ui/Table';
import EmptyState from '../../components/ui/EmptyState';
import { formatDate, formatNumber } from '../../utils/formatters';
import { useAuthStore } from '../../store/authStore';
import { hasRole } from '../../utils/roleGuard';
import { queryKeys } from '../../lib/queryKeys';

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'arrived', label: 'Arrived' },
  { value: 'active', label: 'Active' },
  { value: 'partially_dispatched', label: 'Partially dispatched' },
  { value: 'completed', label: 'Completed' },
];

export default function InventoryBatchesPage() {
  const navigate = useNavigate();
  const role = useAuthStore((state) => state.role);
  const canManage = hasRole(role, ['admin', 'manager']);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [dispatchTarget, setDispatchTarget] = useState(null);
  const [updateTarget, setUpdateTarget] = useState(null);
  const [labelTarget, setLabelTarget] = useState(null);

  const debouncedSearch = useDebouncedValue(search, 300);
  const { dispatchMutation } = useInventoryBatchMutations();

  const batchesQuery = useQuery({
    queryKey: queryKeys.inventoryBatches({ search: debouncedSearch, status, page, limit: 10 }),
    queryFn: () =>
      inventoryApi.inventoryBatches({
        search: debouncedSearch,
        status,
        page,
        limit: 10,
      }),
    placeholderData: keepPreviousData,
  });

  // A new search may return fewer pages than the current page index — clamp
  // instead of flashing "No batches found" for an out-of-range page.
  const total = batchesQuery.data?.total || 0;
  const maxPage = Math.max(Math.ceil(total / 10), 1);
  if (page > maxPage && !batchesQuery.isPending) {
    setPage(maxPage);
  }

  const batches = batchesQuery.data?.batches || [];
  const hasMore = Boolean(batchesQuery.data?.hasMore);

  const onDispatched = useMemo(() => () => setDispatchTarget(null), []);

  return (
    <div className="stack-lg">
      <Card>
        <CardHeader className="inventory-header">
          <CardTitle>Inventory batches</CardTitle>
          <div className="toolbar">
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search batch, product, SKU, slot…"
              aria-label="Search batches"
            />
            <label className="field inventory-filter">
              <span className="field__label">Status</span>
              <select
                className="input"
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setPage(1);
                }}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value || 'all'} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </CardHeader>
        <CardBody>
          <Table
            rowKey="id"
            columns={[
              {
                key: 'batchCode',
                label: 'Batch',
                render: (row) => (
                  <Link className="mono accent" to={`/inventory/batch/${row.batchCode}`}>
                    {row.batchCode}
                  </Link>
                ),
              },
              { key: 'product', label: 'Product', render: (row) => row.itemId?.name || '—' },
              { key: 'sku', label: 'SKU', render: (row) => row.itemId?.sku || '—' },
              { key: 'slot', label: 'Slot', render: (row) => row.slotId?.slotCode || row.location || '—' },
              { key: 'quantity', label: 'Received', render: (row) => formatNumber(row.quantity) },
              { key: 'remaining', label: 'Current', render: (row) => formatNumber(row.remainingQuantity) },
              { key: 'used', label: 'Used', render: (row) => formatNumber(row.usedQuantity) },
              { key: 'status', label: 'Status', render: (row) => <InventoryStatusBadge status={row.status} /> },
              { key: 'receivedAt', label: 'Received', render: (row) => formatDate(row.receivedAt || row.createdAt) },
              {
                key: 'actions',
                label: 'Actions',
                render: (row) => (
                  <div className="row-actions">
                    <Link
                      className="icon-button icon-button--link"
                      to={`/inventory/batch/${row.batchCode}`}
                      aria-label={`View ${row.batchCode}`}
                    >
                      View
                    </Link>
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => setLabelTarget(row)}
                      aria-label={`QR label for ${row.batchCode}`}
                    >
                      <QrCode size={15} />
                    </button>
                    <button
                      type="button"
                      className="icon-button icon-button--link"
                      onClick={() => navigate(`/scan?code=${encodeURIComponent(row.batchCode)}`)}
                      aria-label={`Scan check for ${row.batchCode}`}
                    >
                      <ScanLine size={15} />
                    </button>
                    {canManage && Number(row.remainingQuantity) > 0 ? (
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => setDispatchTarget(row)}
                        aria-label={`Dispatch from ${row.batchCode}`}
                      >
                        <Send size={15} />
                      </button>
                    ) : null}
                    {canManage ? (
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => setUpdateTarget(row)}
                        aria-label={`Update ${row.batchCode}`}
                      >
                        <Settings2 size={15} />
                      </button>
                    ) : null}
                  </div>
                ),
              },
            ]}
            rows={batches}
            empty={
              batchesQuery.isPending ? (
                <EmptyState title="Loading batches…" description="Fetching inventory." />
              ) : (
                <EmptyState
                  title="No batches found"
                  description="Adjust the search or receive new inventory to create the first batch."
                />
              )
            }
          />
          <Pagination page={page} hasMore={hasMore} onPageChange={setPage} disabled={batchesQuery.isPending} />
          <p className="pagination__status">{formatNumber(total)} batches</p>
        </CardBody>
      </Card>

      <DispatchModal
        open={Boolean(dispatchTarget)}
        batch={dispatchTarget}
        onClose={() => setDispatchTarget(null)}
        onDispatched={onDispatched}
      />
      <InventoryUpdateModal
        open={Boolean(updateTarget)}
        batch={updateTarget}
        onClose={() => setUpdateTarget(null)}
      />
      <Modal open={Boolean(labelTarget)} onClose={() => setLabelTarget(null)} title={`QR label — ${labelTarget?.batchCode || ''}`} width={420}>
        <QRLabel
          identifier={labelTarget?.batchCode}
          productName={labelTarget?.itemId?.name}
          onClose={() => setLabelTarget(null)}
        />
      </Modal>
    </div>
  );
}
