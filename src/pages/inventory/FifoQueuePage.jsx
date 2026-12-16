import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Boxes, Layers, PackageCheck, TrendingDown } from 'lucide-react';
import { inventoryApi } from '../../api/inventoryApi';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import KPICard from '../../components/ui/KPICard';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import InventoryStatusBadge from '../../components/inventory/InventoryStatusBadge';
import { formatNumber, timeFromNow } from '../../utils/formatters';
import { useAuthStore } from '../../store/authStore';
import { hasRole } from '../../utils/roleGuard';
import { queryKeys } from '../../lib/queryKeys';

/**
 * FIFO box (spec §11/§20): the backend owns the order (receivedAt ASC) — this
 * page renders the queue and delegates allocation to POST /fifo/consume.
 */
export default function FifoQueuePage() {
  const role = useAuthStore((state) => state.role);
  const canManage = hasRole(role, ['admin', 'manager']);

  const [quantity, setQuantity] = useState('');
  const [itemId, setItemId] = useState('');

  const queueQuery = useQuery({
    queryKey: queryKeys.fifoQueue(itemId),
    queryFn: () => inventoryApi.fifoQueue(itemId ? { itemId, limit: 100 } : { limit: 100 }),
  });
  const statsQuery = useQuery({
    queryKey: queryKeys.inventoryStats(),
    queryFn: inventoryApi.inventoryStats,
  });

  const queue = queueQuery.data?.batches || [];
  const stats = statsQuery.data || { activeBatches: 0, totalQuantity: 0, usedQuantity: 0, lowStock: 0 };

  const itemOptions = useMemo(() => {
    const seen = new Map();
    for (const batch of queue) {
      const id = batch.itemId?._id || batch.itemId;
      if (id && !seen.has(id)) {
        seen.set(id, batch.itemId?.name || 'Product');
      }
    }
    return [...seen.entries()].map(([value, label]) => ({ value, label }));
  }, [queue]);

  const consumeMutation = useMutation({
    mutationFn: (payload) => inventoryApi.fifoConsume(payload),
    onSuccess: (data) => {
      const legs = data.allocations || [];
      toast.success(
        `Allocated ${formatNumber(data.allocated)} units across ${legs.length} batch${legs.length > 1 ? 'es' : ''}`
      );
      setQuantity('');
    },
    onError: (error) => toast.error(error?.response?.data?.error?.message || 'FIFO allocation failed'),
  });

  const requested = Number(quantity);
  const canConsume = canManage && itemOptions.length && Number.isInteger(requested) && requested > 0;

  const consume = () => {
    if (!canConsume) return;
    consumeMutation.mutate({ itemId, quantity: requested, type: 'DISPATCHED', notes: 'FIFO allocation' });
  };

  return (
    <div className="stack-lg">
      <div className="kpi-grid">
        <KPICard label="FIFO batches" value={formatNumber(queue.length)} icon={<Layers size={20} />} />
        <KPICard label="Active batches" value={formatNumber(stats.activeBatches)} icon={<Boxes size={20} />} />
        <KPICard label="Total quantity" value={formatNumber(stats.totalQuantity)} icon={<PackageCheck size={20} />} />
        <KPICard label="Consumed to date" value={formatNumber(stats.usedQuantity)} icon={<TrendingDown size={20} />} />
      </div>

      {canManage ? (
        <Card>
          <CardHeader>
            <CardTitle>USE FIFO — allocate by age</CardTitle>
          </CardHeader>
          <CardBody>
            <div className="toolbar">
              <label className="field inventory-filter">
                <span className="field__label">Product</span>
                <select className="input" value={itemId} onChange={(event) => setItemId(event.target.value)}>
                  <option value="">Select product…</option>
                  {itemOptions.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </label>
              <Input
                label="Quantity needed"
                type="number"
                min="1"
                step="1"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                className="inventory-filter"
              />
              <div className="inventory-filter__actions">
                <Button onClick={consume} disabled={!canConsume || consumeMutation.isPending}>
                  {consumeMutation.isPending ? <Spinner size="sm" /> : null}
                  Allocate oldest first
                </Button>
              </div>
            </div>
            <p className="adjust-hint">
              The backend picks the oldest eligible batches, splits the request across them and records one
              transaction per batch. Partial availability is rejected unless explicitly allowed.
            </p>
          </CardBody>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>FIFO queue — oldest first</CardTitle>
        </CardHeader>
        <CardBody>
          {queueQuery.isPending ? (
            <div className="page-loader"><Spinner size="lg" /></div>
          ) : queue.length ? (
            <div className="fifo-queue">
              {queue.map((batch, index) => (
                <article className="fifo-card" key={batch.id}>
                  <div className="fifo-card__rank" aria-label={`FIFO position ${index + 1}`}>#{index + 1}</div>
                  <div className="fifo-card__body">
                    <div className="fifo-card__head">
                      <Link className="mono accent" to={`/inventory/batch/${batch.batchCode}`}>
                        {batch.batchCode}
                      </Link>
                      <InventoryStatusBadge status={batch.status} />
                    </div>
                    <div className="detail-grid detail-grid--three">
                      <div><span>Product</span><strong>{batch.itemId?.name || '—'}</strong></div>
                      <div><span>Quantity</span><strong>{formatNumber(batch.remainingQuantity)}</strong></div>
                      <div><span>Slot</span><strong>{batch.slotId?.slotCode || batch.location || '—'}</strong></div>
                    </div>
                    <span className="fifo-card__meta">
                      Received {timeFromNow(batch.receivedAt || batch.createdAt)}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              title="FIFO queue is empty"
              description="Receive inventory to populate the queue — oldest receipts are consumed first."
            />
          )}
        </CardBody>
      </Card>
    </div>
  );
}
