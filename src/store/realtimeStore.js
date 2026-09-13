import { create } from 'zustand';

// Connection status of the Supabase Realtime inventory subscription.
// Published by useInventoryRealtime, consumed by the Topbar's
// RealtimeIndicator. Statuses:
//   'disabled'     — realtime not configured (env vars missing): indicator hidden
//   'connecting'   — channel created, waiting for SUBSCRIBED
//   'live'         — subscribed; stock changes propagate instantly
//   'offline'      — websocket lost / failed; app falls back to refetch-on-focus
export const useRealtimeStore = create((set) => ({
  status: 'disabled',
  lastEventAt: null,
  setStatus: (status) => set((state) => (state.status === status ? state : { status })),
  markEvent: () => set({ lastEventAt: Date.now() }),
  reset: () => set({ status: 'disabled', lastEventAt: null }),
}));

export default useRealtimeStore;
