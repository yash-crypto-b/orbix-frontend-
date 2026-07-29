import { cn } from '../../lib/cn';

const variants = {
  'in-stock': 'badge--green',
  'low-stock': 'badge--amber',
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
};

export default function Badge({ status, children, className }) {
  const variant = variants[status] || 'badge--gold';
  return <span className={cn('badge', variant, className)}>{children || status}</span>;
}
