import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Box, Eye, QrCode } from 'lucide-react';
import { inventoryApi } from '../../api/inventoryApi';
import { warehouseApi } from '../../api/warehouseApi';
import SlotSelector from '../../components/slots/SlotSelector';
import QRLabel from '../../components/qr/QRLabel';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import Spinner from '../../components/ui/Spinner';
import InventoryStatusBadge from '../../components/inventory/InventoryStatusBadge';
import { useAuthStore } from '../../store/authStore';
import { hasRole } from '../../utils/roleGuard';
import { formatDate, formatNumber } from '../../utils/formatters';
import { invalidateEntity, queryKeys } from '../../lib/queryKeys';

const emptyForm = {
  itemId: '',
  supplierId: '',
  quantity: '',
  receivedAt: '',
  expiryDate: '',
  notes: '',
};

export default function InventoryReceivePage() {
  const queryClient = useQueryClient();
  const role = useAuthStore((state) => state.role);
  const canManage = hasRole(role, ['admin', 'manager']);
  const [form, setForm] = useState(emptyForm);
  const [slotId, setSlotId] = useState('');
  const [result, setResult] = useState(null);
  const [labelOpen, setLabelOpen] = useState(false);

  const itemsQuery = useQuery({
    queryKey: queryKeys.items({ limit: 100 }),
    queryFn: () => inventoryApi.items({ limit: 100 }),
  });
  const suppliersQuery = useQuery({
    queryKey: queryKeys.suppliers({ limit: 100 }),
    queryFn: () => warehouseApi.suppliers({ limit: 100 }),
    enabled: canManage,
  });

  const items = itemsQuery.data?.items || [];
  const suppliers = suppliersQuery.data?.suppliers || [];

  const receiveMutation = useMutation({
    mutationFn: (payload) => inventoryApi.receiveInventory(payload),
    onSuccess: async (data) => {
      toast.success(`Batch ${data.batch.batchCode} created`);
      setResult(data);
      setForm(emptyForm);
      setSlotId('');
      await Promise.all([
        invalidateEntity(queryClient, 'inventory-batches'),
        invalidateEntity(queryClient, 'fifo-queue'),
        invalidateEntity(queryClient, 'inventory-stats'),
        invalidateEntity(queryClient, 'items'),
        invalidateEntity(queryClient, 'restock-alerts'),
      ]);
    },
    onError: (error) => toast.error(error?.response?.data?.error?.message || 'Unable to receive inventory'),
  });

  const quantityNumber = Number(form.quantity);
  const canSubmit = useMemo(
    () => Boolean(form.itemId && form.supplierId && Number.isInteger(quantityNumber) && quantityNumber > 0),
    [form.itemId, form.supplierId, quantityNumber]
  );

  const submit = (event) => {
    event.preventDefault();
    if (!canSubmit) return;
    receiveMutation.mutate({
      itemId: form.itemId,
      supplierId: form.supplierId,
      quantity: quantityNumber,
      slotId: slotId || null,
      receivedAt: form.receivedAt || null,
      expiryDate: form.expiryDate || null,
      notes: form.notes,
    });
  };

  if (!canManage) {
    return (
      <Card>
        <CardBody>
          <p className="card__subtitle">Receiving inventory requires manager permissions.</p>
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="stack-lg">
      <Card>
        <CardHeader>
          <CardTitle>Receive inventory</CardTitle>
        </CardHeader>
        <CardBody>
          <form className="grid-form" onSubmit={submit}>
            <label className="field">
              <span className="field__label">Product</span>
              <select
                className="input"
                value={form.itemId}
                onChange={(event) => setForm((current) => ({ ...current, itemId: event.target.value }))}
                required
              >
                <option value="">Search product…</option>
                {items.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.sku} — {item.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span className="field__label">Supplier</span>
              <select
                className="input"
                value={form.supplierId}
                onChange={(event) => setForm((current) => ({ ...current, supplierId: event.target.value }))}
                required
              >
                <option value="">Select supplier…</option>
                {suppliers.map((supplier) => (
                  <option key={supplier._id} value={supplier._id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
            </label>

            <Input
              label="Received quantity"
              type="number"
              min="1"
              step="1"
              value={form.quantity}
              onChange={(event) => setForm((current) => ({ ...current, quantity: event.target.value }))}
              required
            />

            <Input
              label="Received date (optional)"
              type="date"
              value={form.receivedAt}
              onChange={(event) => setForm((current) => ({ ...current, receivedAt: event.target.value }))}
            />

            <SlotSelector value={slotId} onChange={setSlotId} />

            <Input
              label="Expiry date (optional)"
              type="date"
              value={form.expiryDate}
              onChange={(event) => setForm((current) => ({ ...current, expiryDate: event.target.value }))}
            />

            <label className="field field--full">
              <span className="field__label">Notes (optional)</span>
              <textarea
                className="input input--textarea"
                rows={2}
                value={form.notes}
                onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
              />
            </label>

            <div className="dialog__actions field--full">
              <Button type="submit" disabled={!canSubmit || receiveMutation.isPending}>
                {receiveMutation.isPending ? <Spinner size="sm" /> : <Box size={16} />}
                Receive inventory
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      {result ? (
        <Card className="receive-success">
          <CardHeader>
            <CardTitle>Inventory created</CardTitle>
          </CardHeader>
          <CardBody>
            <div className="detail-grid">
              <div><span>Batch</span><strong className="mono accent">{result.batch.batchCode}</strong></div>
              <div><span>Slot</span><strong>{result.batch.slotId?.slotCode || 'Unassigned'}</strong></div>
              <div><span>Received qty</span><strong>{formatNumber(result.batch.quantity)}</strong></div>
              <div><span>Status</span><InventoryStatusBadge status={result.batch.status} /></div>
            </div>
            <div className="dialog__actions">
              <Button variant="ghost" onClick={() => setLabelOpen(true)}>
                <QrCode size={16} /> QR label
              </Button>
              <Link className="icon-button icon-button--link" to={`/inventory/batch/${result.batch.batchCode}`}>
                <Eye size={16} /> View inventory
              </Link>
            </div>
          </CardBody>
        </Card>
      ) : null}

      <Modal open={labelOpen} onClose={() => setLabelOpen(false)} title="Batch QR label" width={420}>
        <QRLabel
          identifier={result?.batch?.batchCode}
          productName={result?.batch?.itemId?.name || 'Product'}
          onClose={() => setLabelOpen(false)}
        />
      </Modal>

      <p className="card__subtitle">
        Received {formatDate(new Date())} · batch codes and QR identifiers are generated server-side and never change.
      </p>
    </div>
  );
}
