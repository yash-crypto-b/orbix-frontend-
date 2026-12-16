import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getRealtimeClient, isRealtimeConfigured } from '../lib/realtime';
import { isEntityQuery } from '../lib/queryKeys';
import { useRealtimeStore } from '../store/realtimeStore';

// Maps an authoritative quantity to the summary bucket names used by
// items.statusCounts (mirrors Server listItems counting rules).
const bucketFor = (totalStock) => {
  const value = Number(totalStock ?? 0);
  if (value > 0) return 'inStock';
  if (value === 0) return 'outOfStock';
  return 'negativeStock';
};

const sameItem = (item, id) => item && (item._id === id || item.id === id);

/**
 * Patch every cached items list (any ['items', params] query) with a single
 * authoritative row change, keeping the page shape and the global
 * statusCounts consistent. Quantity stays the single source of truth — the
 * cache is patched with the DATABASE row, and section grouping re-derives
 * from totalStock exactly as it does after a refetch.
 */
const applyItemChange = (queryClient, row, { removed = false } = {}) => {
  // Keys are ['projects', projectId, 'items', params] when a project is
  // active, so match structurally instead of by key[0].
  const queries = queryClient.getQueryCache().findAll({ predicate: isEntityQuery('items') });
  if (!queries.length) return;

  const itemId = row?.id ?? row?._id;

  for (const query of queries) {
    queryClient.setQueryData(query.queryKey, (current) => {
      if (!current?.items) return current;

      const previous = current.items.find((item) => sameItem(item, itemId)) || null;
      // Replace in place so a quantity change never reorders the table; a
      // genuinely new row is newest-first (the list is createdAt-desc).
      let items = previous
        ? current.items.map((item) => (sameItem(item, itemId) ? row : item))
        : removed
          ? current.items.filter((item) => !sameItem(item, itemId))
          : [row, ...current.items];

      // Respect the page limit encoded in the query key. The params object is
      // the last key segment (['projects', projectId, 'items', params]), not
      // key[1] — that is the project id.
      const params = query.queryKey?.find(
        (part) => part && typeof part === 'object' && !Array.isArray(part)
      );
      const limit = Number(params?.limit);
      if (Number.isFinite(limit) && limit > 0) {
        items = items.slice(0, limit);
      }

      // Adjust the global statusCounts relatively: the cached page is a
      // subset of all items, so counts can't be recomputed from it — but the
      // delta of this one row is always known exactly.
      const counts = { ...(current.statusCounts || { total: 0, inStock: 0, outOfStock: 0, negativeStock: 0 }) };
      if (previous) {
        counts[bucketFor(previous.totalStock)] -= 1;
        counts.total -= 1;
      }
      if (!removed) {
        counts[bucketFor(row.totalStock)] += 1;
        counts.total += 1;
      }

      return { ...current, items, statusCounts: counts };
    });
  }
};

/**
 * Subscribe to Postgres changes on public.items via Supabase Realtime.
 *
 * Strategy (belt and braces):
 *   1. Row changes are patched straight into the TanStack Query cache, so
 *      items move between In Stock / Out of Stock sections instantly, with no
 *      refetch and no flicker.
 *   2. A debounced invalidation of the same keys runs afterwards as a
 *      safety net, reconciling any drift (e.g. missed events while the
 *      websocket reconnects) with the authoritative API.
 *
 * When VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are not configured the hook
 * is a no-op and the app keeps its existing refetch-on-focus behavior.
 */
export function useInventoryRealtime({ enabled = true } = {}) {
  const queryClient = useQueryClient();

  useEffect(() => {
    const { setStatus, reset, markEvent } = useRealtimeStore.getState();

    if (!enabled || !isRealtimeConfigured()) {
      reset();
      return undefined;
    }

    const supabase = getRealtimeClient();
    let reconcileTimer = null;
    let subscribed = false;
    setStatus('connecting');

    const scheduleReconcile = () => {
      clearTimeout(reconcileTimer);
      // Debounce bursts (e.g. FIFO consumption across many items) into a
      // single background refetch.
      reconcileTimer = setTimeout(() => {
        queryClient.invalidateQueries({ predicate: isEntityQuery('items') });
      }, 2000);
    };

    const channel = supabase
      .channel('inventory-items')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'items' }, (payload) => {
        if (payload.eventType === 'DELETE') {
          applyItemChange(queryClient, payload.old, { removed: true });
        } else if (payload.new) {
          applyItemChange(queryClient, payload.new);
        }
        useRealtimeStore.getState().markEvent();
        scheduleReconcile();
      })
      .subscribe((status) => {
        subscribed = status === 'SUBSCRIBED';
        setStatus(
          status === 'SUBSCRIBED'
            ? 'live'
            : status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED'
              ? 'offline'
              : 'connecting'
        );
        console.info(`[Orbix] inventory realtime: ${status}`);
      });

    return () => {
      clearTimeout(reconcileTimer);
      if (subscribed) {
        supabase.removeChannel(channel);
      }
      reset();
    };
  }, [queryClient, enabled]);
}

export default useInventoryRealtime;
