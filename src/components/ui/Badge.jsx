import { cn } from '../../lib/cn';

const variants = {
  // Direct variant names (InventoryStatusBadge maps batch statuses to these).
  blue: 'badge--blue',
  amber: 'badge--amber',
  green: 'badge--green',
  red: 'badge--red',
  muted: 'badge--muted',
  gold: 'badge--gold',
  // Semantic status names.
  'in-stock': 'badge--green',
  'low-stock': 'badge--red',
  'negative-stock': 'badge--red',
  'out-of-stock': 'badge--red',
  pending: 'badge--blue',
  overdue: 'badge--red',
  paid: 'badge--green',
  active: 'badge--green',
  depleted: 'badge--muted',
  transferred: 'badge--blue',
  triggered: 'badge--red',
  safe: 'badge--green',
  cancelled: 'badge--muted',
  critical: 'badge--red',
  optimal: 'badge--green',
  normal: 'badge--amber',
  empty: 'badge--muted',
  initiated: 'badge--blue',
  'in-transit': 'badge--amber',
  received: 'badge--green',
  completed: 'badge--green',
};

export default function Badge({ status, children, className }) {
  const variant = variants[status] || 'badge--gold';
  return <span className={cn('badge', variant, className)}>{children || status}</span>;
}
