import { useState } from 'react';
import { inventoryApi } from '../../api/inventoryApi';
import useInventoryBatchMutations from '../../hooks/useInventoryBatchMutations';
import SlotSelector from '../slots/SlotSelector';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Spinner from '../ui/Spinner';

const STATUS_OPTIONS = [
  { value: '', label: 'Keep current (derived)' },
  { value: 'arrived', label: 'Arrived' },
  { value: 'active', label: 'Active' },
  { value: 'partially_dispatched', label: 'Partially dispatched' },
];

/**
 * UPDATE INVENTORY panel (spec §14/§31). Status choices are limited to
 * non-terminal values — the backend derives the lifecycle and rejects
 * contradictory overrides (e.g. COMPLETED while stock remains).
 */
export default function InventoryUpdateModal({ open, batch, onClose }) {
  const [status, setStatus] = useState('');
  const [quantity, setQuantity] = useState('');
  const [slotId, setSlotId] = useState('');
  const [notes, setNotes] = useState('');

  const { updateMutation } = useInventoryBatchMutations({
    onDone: () => {
      setStatus('');
      setQuantity('');
      setNotes('');
      onClose();
    },
  });

  if (!open || !batch) return null;

  const submit = (event) => {
    event.preventDefault();
    const payload = {};
    if (status) payload.status = status;
    if (quantity !== '') payload.quantity = Number(quantity);
    if (slotId) payload.slotId = slotId;
    if (notes) payload.notes = notes;
    if (!Object.keys(payload).length) return;
    updateMutation.mutate({ id: batch.id, ...payload });
  };

  return (
    <Modal open={open} onClose={onClose} title={`Update inventory — ${batch.batchCode}`}>
      <form className="stack" onSubmit={submit}>
        <div className="detail-grid detail-grid--three">
          <div><span>Received</span><strong>{batch.quantity}</strong></div>
          <div><span>Current</span><strong>{batch.remainingQuantity}</strong></div>
          <div><span>Used</span><strong>{batch.usedQuantity}</strong></div>
        </div>

        <div className="grid-form">
          <label className="field">
            <span className="field__label">Status</span>
            <select className="input" value={status} onChange={(event) => setStatus(event.target.value)}>
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value || 'keep'} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <Input
            label="Set quantity (records an adjustment)"
            type="number"
            min="0"
            step="1"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            placeholder={String(batch.remainingQuantity)}
          />
        </div>

        <SlotSelector value={slotId} onChange={setSlotId} allowEmpty />

        <Input
          label="Notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Reason for the update (audited)"
        />

        <p className="adjust-hint">
          Quantity changes and status changes are recorded as transactions; completed batches cannot be edited.
        </p>

        <div className="dialog__actions">
          <Button variant="ghost" type="button" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={updateMutation.isPending}>
            {updateMutation.isPending ? <Spinner size="sm" /> : null}
            Save update
          </Button>
        </div>
      </form>
    </Modal>
  );
}
