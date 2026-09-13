// Batch lifecycle status presentation rules. The backend derives and stores
// status; the client only maps it to labels and badge variants — it never
// computes lifecycle transitions itself (no duplicated business logic).

export const BATCH_STATUS = {
  ARRIVED: 'arrived',
  ACTIVE: 'active',
  PARTIALLY_DISPATCHED: 'partially_dispatched',
  DISPATCHED: 'dispatched',
  USED: 'used',
  COMPLETED: 'completed',
};

export const BATCH_STATUS_LABELS = {
  arrived: 'ARRIVED',
  active: 'ACTIVE',
  partially_dispatched: 'PARTIAL',
  dispatched: 'DISPATCHED',
  used: 'USED',
  completed: 'COMPLETED',
};

export const BATCH_STATUS_BADGES = {
  arrived: 'blue',
  active: 'green',
  partially_dispatched: 'amber',
  dispatched: 'muted',
  used: 'muted',
  completed: 'muted',
};

export const COMPLETED_BATCH_STATUSES = new Set(['completed', 'depleted', 'dispatched', 'used']);

export const isCompletedBatchStatus = (status) => COMPLETED_BATCH_STATUSES.has(status);

export const batchStatusBadge = (status) =>
  isCompletedBatchStatus(status) ? 'muted' : BATCH_STATUS_BADGES[status] || 'gold';

export const batchStatusLabel = (status) =>
  BATCH_STATUS_LABELS[status] || String(status || '').toUpperCase();
