import Modal from './Modal';
import Button from './Button';

export default function ConfirmDialog({ open, title, description, confirmLabel = 'Confirm', onConfirm, onClose }) {
  return (
    <Modal open={open} title={title} onClose={onClose} width={520}>
      <p className="dialog__text">{description}</p>
      <div className="dialog__actions">
        <Button variant="ghost" onClick={onClose} type="button">
          Cancel
        </Button>
        <Button onClick={onConfirm} type="button">
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
