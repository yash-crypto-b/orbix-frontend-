import Badge from '../ui/Badge';
import { batchStatusBadge, batchStatusLabel } from '../../utils/batchStatus';

/**
 * Single rendering point for batch lifecycle status (spec §42): semantic
 * colors come from one map, never per-component hard-coding. Completed
 * states render muted so active inventory stands out.
 */
export default function InventoryStatusBadge({ status }) {
  return <Badge status={batchStatusBadge(status)}>{batchStatusLabel(status)}</Badge>;
}
