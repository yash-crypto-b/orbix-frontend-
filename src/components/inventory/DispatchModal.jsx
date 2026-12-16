import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Send } from 'lucide-react';
import { inventoryApi } from '../../api/inventoryApi';
import useInventoryBatchMutations from '../../hooks/useInventoryBatchMutations';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Spinner from '../ui/Spinner';
import { formatNumber } from '../../utils/formatters';
import { queryKeys } from '../../lib/queryKeys';

/**
 * Dispatch (or record usage) for one batch. Quantity is validated client-side
 * for fast feedback and enforced server-side against the authoritative
 * quantity — never trusted from the frontend.
 */
export default function DispatchModal({ open, batch, onClose, onDispatched, defaultType = 'DISPATCHED' }) {
  const [quantity, setQuantity] = useState('');
  const [type, setType] = useState(defaultType);
  const [notes, setNotes] = useState('');

  const { dispatchMutation, useMutation: useRecordMutation } = useInventoryBatchMutations({
    onDone: () => {
      setQuantity('');
      setNotes('');
      onDispatched?.();
    },
  });

  const mutation = type === 'USED' ? useRecordMutation : dispatchMutation;
  const currentQty = Number(batch?.remainingQuantity ?? 0);
  const requested = Number(quantity);

  const isValid = Number.isInteger(requested) && requested > 0 && requested <= currentQty;

  // Live FIFO preview: what a USE FIFO request of this size would consume.
  const previewQuery = useQuery({
    queryKey: queryKeys.fifoPreview(batch?.itemId?._id || batch?.itemId, requested),
    queryFn: () => inventoryApi.fifoAllocate({ itemId: batch.itemId?._id || batch.itemId, quantity: requested }),
    enabled: open && type === 'USED' && Number.isInteger(requested) && requested > 0,
  });

  const preview = useMemo(() => previewQuery.data?.allocations || [], [previewQuery.data]);

  if (!open) return null;

  const submit = (event) => {
    event.preventDefault();
    if (!isValid) return;
    mutation.mutate({ id: batch.id, quantity: requested, notes });
  };

  return (
    <Modal open={open} onClose={onClose} title={`Dispatch — ${batch?.batchCode || ''}`}>
      <form className="stack" onSubmit={submit}>
        <p className="adjust-current">
          Current quantity: <strong>{formatNumber(currentQty)} units</strong>
        </p>

        <div className="grid-form">
          <Input
            label="Quantity"
            type="number"
            min="1"
            max={currentQty}
            step="1"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            error={quantity && !isValid ? `Must be 1–${currentQty}` : ''}
            required
          />
          <label className="field">
            <span className="field__label">Type</span>
            <select className="input" value={type} onChange={(event) => setType(event.target.value)}>
              <option value="DISPATCHED">Dispatch</option>
              <option value="USED">Use / consume</option>
            </select>
          </label>
        </div>

        {type === 'USED' && requested > 0 ? (
          <div className="preview-box">
            {previewQuery.isPending ? (
              <Spinner size="sm" />
            ) : preview.length ? (
              <>
                <strong>FIFO allocation preview</strong>
                {preview.map((leg) => (
                  <div key={leg.batchCode}>
                    {leg.batchCode}: {formatNumber(leg.quantity)} units
                  </div>
                ))}
                <span className="card__subtitle">
                  Confirm to commit this allocation across {preview.length} batch{preview.length > 1 ? 'es' : ''}.
                </span>
              </>
            ) : (
              <span>FIFO preview will appear here.</span>
            )}
          </div>
        ) : null}

        <Input
          label="Notes (optional)"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Reason, destination, reference…"
        />

        <div className="dialog__actions">
          <Button variant="ghost" type="button" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={!isValid || mutation.isPending}>
            {mutation.isPending ? <Spinner size="sm" /> : <Send size={16} />}
            Confirm
          </Button>
        </div>
      </form>
    </Modal>
  );
}
