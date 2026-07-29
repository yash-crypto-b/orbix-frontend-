import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { inventoryApi } from '../../api/inventoryApi';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import Table from '../../components/ui/Table';
import Badge from '../../components/ui/Badge';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import { formatCurrency, formatDate, formatNumber } from '../../utils/formatters';

export default function BatchDetailPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [consumeQty, setConsumeQty] = useState('');
  const [transferQty, setTransferQty] = useState('');
  const [destination, setDestination] = useState('');
  const [qrOpen, setQrOpen] = useState(false);

  const batchQuery = useQuery({ queryKey: ['batch', id], queryFn: () => inventoryApi.batch(id), enabled: Boolean(id) });

  const itemId = batchQuery.data?.itemId?._id || batchQuery.data?.itemId;
  const relatedBatchesQuery = useQuery({
    queryKey: ['item-batches', itemId],
    queryFn: () => inventoryApi.batches({ itemId }),
    enabled: Boolean(itemId),
  });

  const qrQuery = useQuery({
    queryKey: ['batch-qr', id],
    queryFn: () => inventoryApi.batchQR(id),
    enabled: Boolean(id) && qrOpen,
  });

  const consumeMutation = useMutation({
    mutationFn: inventoryApi.consumeStock,
    onSuccess: async () => {
      toast.success('First in first out consume recorded');
      setConsumeQty('');
      await queryClient.invalidateQueries({ queryKey: ['batch', id] });
      await queryClient.invalidateQueries({ queryKey: ['item-batches', itemId] });
    },
    onError: (error) => toast.error(error?.response?.data?.error?.message || 'Unable to consume stock'),
  });

  const transferMutation = useMutation({
    mutationFn: inventoryApi.transferStock,
    onSuccess: async () => {
      toast.success('Stock transferred');
      setTransferQty('');
      setDestination('');
      await queryClient.invalidateQueries({ queryKey: ['batch', id] });
      await queryClient.invalidateQueries({ queryKey: ['item-batches', itemId] });
    },
    onError: (error) => toast.error(error?.response?.data?.error?.message || 'Unable to transfer stock'),
  });

  const batch = batchQuery.data;
  const relatedBatches = relatedBatchesQuery.data?.batches || [];
  const oldestBatchId = relatedBatches[0]?._id;

  const fifoPreview = useMemo(() => {
    const count = Number(consumeQty);
    if (!count || !relatedBatches.length) return [];
    let remaining = count;
    return relatedBatches.map((batchItem) => {
      if (remaining <= 0) return null;
      const consumed = Math.min(Number(batchItem.remainingQuantity || 0), remaining);
      remaining -= consumed;
      return consumed > 0 ? { batchCode: batchItem.batchCode, consumed } : null;
    }).filter(Boolean);
  }, [consumeQty, relatedBatches]);

  if (batchQuery.isLoading || relatedBatchesQuery.isLoading) {
    return (
      <div className="page-loader">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!batch) {
    return <EmptyState title="Batch not found" description="Pick another batch from inventory." />;
  }

  return (
    <div className="stack-lg">
      <Card>
        <CardHeader>
          <CardTitle>
            Batch {batch.batchCode} {batch._id === oldestBatchId ? <Badge status="low-stock">SELL FIRST</Badge> : null}
          </CardTitle>
          <div className="toolbar">
            <Button variant="ghost" onClick={() => setQrOpen(true)}>
              View QR
            </Button>
          </div>
        </CardHeader>
        <CardBody>
          <div className="detail-grid">
            <div><span>Item</span><strong>{batch.itemId?.name}</strong></div>
            <div><span>SKU</span><strong className="mono accent">{batch.itemId?.sku}</strong></div>
            <div><span>Supplier</span><strong>{batch.supplierId?.name}</strong></div>
            <div><span>Location</span><strong>{batch.location}</strong></div>
            <div><span>Remaining</span><strong>{formatNumber(batch.remainingQuantity)}</strong></div>
            <div><span>Cost Price</span><strong>{formatCurrency(batch.costPrice)}</strong></div>
            <div><span>Received</span><strong>{formatDate(batch.createdAt)}</strong></div>
            <div><span>Status</span><Badge status={batch.status}>{batch.status}</Badge></div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>First in first out batches</CardTitle>
        </CardHeader>
        <CardBody>
          <Table
            rowKey="_id"
            columns={[
              { key: 'batchCode', label: 'Batch Code', render: (row) => <span className="mono accent">{row.batchCode}</span> },
              { key: 'supplier', label: 'Supplier', render: (row) => row.supplierId?.name || '-' },
              { key: 'received', label: 'Received', render: (row) => formatDate(row.createdAt) },
              { key: 'qty', label: 'Qty Remaining', render: (row) => row.remainingQuantity },
              { key: 'cost', label: 'Cost Price', render: (row) => formatCurrency(row.costPrice) },
              { key: 'location', label: 'Location', render: (row) => row.location },
              { key: 'status', label: 'Status', render: (row) => <Badge status={row.status}>{row.status}</Badge> },
            ]}
            rows={relatedBatches}
            empty={<EmptyState title="No batches" description="This item has no additional batches yet." />}
          />
        </CardBody>
      </Card>

      <div className="two-col">
        <Card>
          <CardHeader>
            <CardTitle>Consume stock</CardTitle>
          </CardHeader>
          <CardBody>
            <div className="stack">
              <Input label="Quantity to consume" type="number" value={consumeQty} onChange={(event) => setConsumeQty(event.target.value)} />
              <div className="preview-box">
                {fifoPreview.length ? fifoPreview.map((row) => <div key={row.batchCode}>{row.batchCode}: {row.consumed}</div>) : <span>First in first out preview will appear here.</span>}
              </div>
              <Button
                onClick={() => consumeMutation.mutate({ itemId, quantity: Number(consumeQty) })}
                disabled={!consumeQty || consumeMutation.isPending}
              >
                {consumeMutation.isPending ? <Spinner size="sm" /> : 'Confirm consume'}
              </Button>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Transfer stock</CardTitle>
          </CardHeader>
          <CardBody>
            <div className="stack">
              <Input label="Destination location" value={destination} onChange={(event) => setDestination(event.target.value)} />
              <Input label="Quantity" type="number" value={transferQty} onChange={(event) => setTransferQty(event.target.value)} />
              <Button
                onClick={() =>
                  transferMutation.mutate({
                    sourceBatchId: id,
                    destinationLocation: destination,
                    quantityToTransfer: Number(transferQty),
                  })
                }
                disabled={!destination || !transferQty || transferMutation.isPending}
              >
                {transferMutation.isPending ? <Spinner size="sm" /> : 'Transfer'}
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>

      <Modal open={qrOpen} onClose={() => setQrOpen(false)} title={`QR for ${batch.batchCode}`}>
        {qrQuery.isLoading ? (
          <Spinner size="lg" />
        ) : (
          <div className="qr-view">
            <img src={qrQuery.data?.qrCode} alt={batch.batchCode} />
            <div className="mono">{qrQuery.data?.batchCode}</div>
          </div>
        )}
      </Modal>
    </div>
  );
}
