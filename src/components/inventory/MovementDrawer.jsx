import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, History, RotateCcw, X } from 'lucide-react';
import { inventoryApi } from '../../api/inventoryApi';
import { queryKeys } from '../../lib/queryKeys';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import EmptyState from '../ui/EmptyState';
import Spinner from '../ui/Spinner';
import { formatDateTime, formatNumber, timeFromNow } from '../../utils/formatters';
import { INVENTORY_STATUS_BADGE, INVENTORY_STATUS_LABELS, getInventoryStatus } from '../../utils/inventoryStatus';

const MOVEMENT_LABELS = {
  INCREASE: 'Restocked',
  DECREASE: 'Consumed',
};

/**
 * Right-hand drawer showing the audit trail (stock_movements) for one item.
 *
 * Data flow: queries the movements endpoint eagerly while open and refetches
 * whenever the items list is invalidated — so after an adjust, the reopened
 * drawer always shows the committed audit trail, not a stale copy.
 */
export default function MovementDrawer({ item, onClose }) {
  const open = Boolean(item);

  const movementsQuery = useQuery({
    queryKey: queryKeys.itemMovements(item?._id),
    queryFn: () => inventoryApi.itemMovements(item._id, { limit: 50 }),
    enabled: open && Boolean(item?._id),
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });

  const movements = movementsQuery.data?.movements || [];

  // Render nothing when closed — an always-mounted styled <aside> would show
  // up as a blank fixed panel pinned to the right edge of the viewport.
  if (!open) {
    return null;
  }

  return (
    <>
      <div className="drawer-backdrop" role="presentation" onClick={onClose} />
      <aside
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-label={`Movement history for ${item.name}`}
      >
        <>
          <div className="drawer__header">
              <div>
                <h3 className="drawer__title">
                  <History size={16} style={{ verticalAlign: '-2px', marginRight: 6 }} />
                  Movement history
                </h3>
                <p className="drawer__subtitle">
                  {item.name} · <span className="mono accent">{item.sku}</span>
                </p>
              </div>
              <button type="button" className="icon-button" onClick={onClose} aria-label="Close movement history">
                <X size={18} />
              </button>
            </div>

            <div className="drawer__body">
              {movementsQuery.isPending ? (
                <div style={{ display: 'grid', placeItems: 'center', padding: '32px 0' }}>
                  <Spinner />
                </div>
              ) : movementsQuery.isError ? (
                <EmptyState
                  icon={<X size={22} />}
                  title="Could not load history"
                  description="The movement trail is temporarily unavailable. Please try again."
                  actionLabel="Retry"
                  onAction={() => movementsQuery.refetch()}
                />
              ) : !movements.length ? (
                <EmptyState
                  icon={<History size={22} />}
                  title="No movements yet"
                  description="Stock adjustments, batch receipts and FIFO consumption for this item will appear here."
                />
              ) : (
                <div className="movement-list">
                  {movements.map((movement) => {
                    const isIncrease = movement.quantityChange > 0;
                    const status = getInventoryStatus(movement.quantityAfter);

                    return (
                      <article className="movement" key={movement.id || `${movement.createdAt}-${movement.quantityChange}`}>
                        <span
                          className={`movement__quantity ${isIncrease ? 'movement__quantity--in' : 'movement__quantity--out'}`}
                          aria-hidden="true"
                        >
                          {isIncrease ? `+${formatNumber(movement.quantityChange)}` : formatNumber(movement.quantityChange)}
                        </span>
                        <div className="movement__body">
                          <div className="movement__meta">
                            <strong>{MOVEMENT_LABELS[movement.operation] || movement.operation}</strong>
                            <Badge status={INVENTORY_STATUS_BADGE[status]}>{INVENTORY_STATUS_LABELS[status]}</Badge>
                          </div>
                          <p className="movement__detail">
                            <RotateCcw size={12} style={{ verticalAlign: '-1px' }} />{' '}
                            {formatNumber(movement.quantityBefore)} → {formatNumber(movement.quantityAfter)} units
                            {movement.source ? ` · ${movement.source}` : ''}
                            {movement.initiatedBy ? ` · ${movement.initiatedBy}` : ''}
                          </p>
                          <span className="movement__time" title={formatDateTime(movement.createdAt)}>
                            {timeFromNow(movement.createdAt)}
                          </span>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

          <div style={{ padding: '14px 20px', borderTop: '1px solid var(--bg-border)' }}>
            <Button variant="ghost" onClick={onClose} style={{ width: '100%' }}>
              <CheckCircle2 size={16} />
              Close
            </Button>
          </div>
        </>
      </aside>
    </>
  );
}
