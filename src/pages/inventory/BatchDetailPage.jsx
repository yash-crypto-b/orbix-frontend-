import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Send, Pencil, QrCode, ArrowLeft, Clock, PackageOpen } from 'lucide-react';
import { inventoryApi } from '../../api/inventoryApi';
import { queryKeys } from '../../lib/queryKeys';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import QRLabel from '../../components/qr/QRLabel';
import DispatchModal from '../../components/inventory/DispatchModal';
import InventoryUpdateModal from '../../components/inventory/InventoryUpdateModal';
import InventoryStatusBadge from '../../components/inventory/InventoryStatusBadge';
import { isCompletedBatchStatus } from '../../utils/batchStatus';
import { formatDate, formatDateTime, formatNumber, timeFromNow } from '../../utils/formatters';

const TRANSACTION_LABELS = {
  RECEIVED: 'Inventory received',
  ADJUSTMENT: 'Quantity adjusted',
  DISPATCHED: 'Units dispatched',
  USED: 'Units used',
  RETURNED: 'Units returned',
  TRANSFERRED: 'Units transferred',
};

const TRANSACTION_LABEL_KEYS = new Set(Object.keys(TRANSACTION_LABELS));

const describeTransaction = (type) =>
  TRANSACTION_LABEL_KEYS.has(type) ? TRANSACTION_LABELS[type] : 'Inventory movement';

const TransactionRow = ({ transaction }) => {
  const delta = Number(transaction.quantity ?? 0);
  const deltaClass =
    transaction.type === 'DISPATCHED' || transaction.type === 'USED'
      ? 'delta delta--out'
      : transaction.type === 'RECEIVED' || transaction.type === 'RETURNED'
        ? 'delta delta--in'
        : 'delta';

  return (
    <article className="txn-row" key={transaction.id}>
      <span className="txn-row__dot" aria-hidden="true" />
      <div className="txn-row__body">
        <div className="txn-row__head">
          <strong>{describeTransaction(transaction.type)}</strong>
          <span className={deltaClass}>
            {transaction.type === 'DISPATCHED' || transaction.type === 'USED' ? '-' : '+'}
            {formatNumber(delta)}
          </span>
        </div>
        <p className="txn-row__meta">
          {formatNumber(transaction.previousQuantity ?? 0)} → {formatNumber(transaction.newQuantity ?? 0)} units
          {transaction.notes ? <span> · {transaction.notes}</span> : null}
        </p>
        <small className="txn-row__time">{formatDateTime(transaction.createdAt)}</small>
      </div>
    </article>
  );
};

export default function BatchDetailPage() {
  const { id: identifier } = useParams();
  const navigate = useNavigate();
  const [qrOpen, setQrOpen] = useState(false);
  const [dispatchOpen, setDispatchOpen] = useState(false);
  const [updateOpen, setUpdateOpen] = useState(false);

  const batchQuery = useQuery({
    queryKey: queryKeys.inventoryBatch(identifier),
    queryFn: () => inventoryApi.inventoryBatch(identifier),
    enabled: Boolean(identifier),
    placeholderData: keepPreviousData,
    retry: false,
  });

  const batchId = batchQuery.data?.id;
  const transactionsQuery = useQuery({
    queryKey: queryKeys.batchTransactions(batchId),
    queryFn: () => inventoryApi.batchTransactions(batchId, { limit: 100 }),
    enabled: Boolean(batchId),
    placeholderData: keepPreviousData,
  });

  if (batchQuery.isPending) {
    return (
      <div className="page-loader">
        <Spinner size="lg" />
      </div>
    );
  }

  if (batchQuery.isError || !batchQuery.data) {
    return (
      <EmptyState
        icon={<PackageOpen size={28} />}
        title="Batch not found"
        description="The scanned code or URL does not match a batch. Verify the code and try again."
        actionLabel="Back to batches"
        onAction={() => navigate('/inventory/batches')}
      />
    );
  }

  const batch = batchQuery.data;
  const completed = isCompletedBatchStatus(batch.status);
  const received = Number(batch.quantity ?? 0);
  const current = Number(batch.remainingQuantity ?? 0);
  const used = Number(batch.usedQuantity ?? received - current);
  const transactions = transactionsQuery.data?.transactions || [];

  return (
    <div className="stack-lg">
      <div className="toolbar toolbar--spread">
        <Link className="icon-button icon-button--link" to="/inventory/batches">
          <ArrowLeft size={16} /> All batches
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            <span className="mono accent">{batch.batchCode}</span>{' '}
            <InventoryStatusBadge status={batch.status} />
          </CardTitle>
          <div className="toolbar">
            <Button variant="ghost" onClick={() => setQrOpen(true)} type="button">
              <QrCode size={16} /> QR label
            </Button>
            <Button variant="ghost" onClick={() => setUpdateOpen(true)} type="button" disabled={completed}>
              <Pencil size={16} /> Update
            </Button>
            <Button onClick={() => setDispatchOpen(true)} type="button" disabled={completed}>
              <Send size={16} /> Dispatch
            </Button>
          </div>
        </CardHeader>
        <CardBody>
          <div className="detail-grid detail-grid--three">
            <div><span>Product</span><strong>{batch.itemId?.name || '—'}</strong></div>
            <div><span>SKU</span><strong className="mono accent">{batch.itemId?.sku || '—'}</strong></div>
            <div><span>Supplier</span><strong>{batch.supplierId?.name || '—'}</strong></div>
            <div><span>Slot</span><strong className="mono">{batch.slotId?.slotCode || 'Unassigned'}</strong></div>
            <div><span>Received</span><strong>{formatDate(batch.receivedAt || batch.createdAt)}</strong></div>
            <div><span>Last updated</span><strong title={formatDateTime(batch.updatedAt)}>{timeFromNow(batch.updatedAt)}</strong></div>
            <div><span>QR identifier</span><strong className="mono">ORBIX-BATCH:{batch.batchCode}</strong></div>
            {batch.expiryDate ? <div><span>Expiry</span><strong>{formatDate(batch.expiryDate)}</strong></div> : null}
            {completed && batch.completedAt ? <div><span>Completed</span><strong>{formatDate(batch.completedAt)}</strong></div> : null}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Current state</CardTitle>
        </CardHeader>
        <CardBody>
          <div className="detail-grid detail-grid--three">
            <div><span>Received quantity</span><strong>{formatNumber(received)}</strong></div>
            <div><span>Used quantity</span><strong>{formatNumber(used)}</strong></div>
            <div>
              <span>Remaining</span>
              <strong className={current === 0 ? 'text-danger' : 'text-success'}>{formatNumber(current)}</strong>
            </div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Activity timeline</CardTitle>
          <Badge status="muted">{transactions.length} events</Badge>
        </CardHeader>
        <CardBody>
          {transactionsQuery.isPending ? (
            <div className="page-loader"><Spinner /></div>
          ) : transactions.length ? (
            <div className="txn-timeline">
              {transactions.map((transaction) => (
                <TransactionRow key={transaction.id} transaction={transaction} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Clock size={24} />}
              title="No transactions yet"
              description="Every receipt, dispatch and adjustment for this batch is recorded here."
            />
          )}
        </CardBody>
      </Card>

      <Modal open={qrOpen} onClose={() => setQrOpen(false)} title={`QR label — ${batch.batchCode}`}>
        <QRLabel
          identifier={batch.batchCode}
          productName={batch.itemId?.name}
          slotCode={batch.slotId?.slotCode}
          onClose={() => setQrOpen(false)}
        />
      </Modal>

      <DispatchModal
        open={dispatchOpen}
        batch={batch}
        onClose={() => setDispatchOpen(false)}
        onDispatched={() => setDispatchOpen(false)}
      />
      <InventoryUpdateModal
        open={updateOpen}
        batch={batch}
        onClose={() => setUpdateOpen(false)}
      />
    </div>
  );
}
