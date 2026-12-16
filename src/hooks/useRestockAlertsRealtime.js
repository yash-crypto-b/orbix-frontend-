import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getRealtimeClient, isRealtimeConfigured } from '../lib/realtime';
import { isEntityQuery } from '../lib/queryKeys';
import { useRealtimeStore } from '../store/realtimeStore';

/**
 * Subscribe to Postgres changes on public.restock_alerts.
 *
 * Why patch vs. invalidate:
 * - Cached alert rows carry a populated itemId relation (name/sku) that raw
 *   realtime payloads don't contain. For UPDATE events (threshold edits, and
 *   crucially the cron job flipping isTriggered) we patch the changed fields
 *   onto the existing cached row in place, preserving the relation so the UI
 *   can react without losing its display data.
 * - INSERT/DELETE change list membership and can't be patched reliably
 *   (a new alert has no populated relation), so those invalidate the
 *   restock-alerts queries for a refetch.
 *
 * Shares the same connection status store as the items subscription, so the
 * Topbar pill reflects both.
 */
export function useRestockAlertsRealtime({ enabled = true } = {}) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!enabled || !isRealtimeConfigured()) {
      return undefined;
    }

    const supabase = getRealtimeClient();
    let subscribed = false;

    const patchAlert = (row) => {
      const alertId = row?.id;
      if (!alertId) return;

      // Project-namespaced keys: ['projects', projectId, 'restock-alerts'].
      queryClient.setQueriesData({ predicate: isEntityQuery('restock-alerts') }, (current) => {
        if (!current?.alerts) return current;

        const index = current.alerts.findIndex((alert) => alert.id === alertId || alert._id === alertId);
        if (index === -1) return current;

        const alerts = [...current.alerts];
        // Merge raw columns onto the populated cached row — itemId relation
        // and any display fields are preserved.
        alerts[index] = { ...alerts[index], ...row };
        return { ...current, alerts };
      });
    };

    const channel = supabase
      .channel('restock-alerts')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'restock_alerts' }, (payload) => {
        if (payload.eventType === 'UPDATE') {
          patchAlert(payload.new);
        } else {
          // INSERT or DELETE: list membership changed — refetch is the
          // correct (and simplest) reconciliation.
          queryClient.invalidateQueries({ predicate: isEntityQuery('restock-alerts') });
        }
        useRealtimeStore.getState().markEvent();
      })
      .subscribe((status) => {
        subscribed = status === 'SUBSCRIBED';
        console.info(`[Orbix] restock-alerts realtime: ${status}`);
      });

    return () => {
      if (subscribed) {
        supabase.removeChannel(channel);
      }
    };
  }, [queryClient, enabled]);
}

export default useRestockAlertsRealtime;
