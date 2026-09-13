// Supabase Realtime client factory for the browser.
//
// Realtime only needs the project URL + a public anon key: the subscription
// listens to Postgres changes on public tables through the realtime
// publication, and every authenticated data operation still goes through the
// Express API (service-role key never reaches the client). If configuration
// is missing, or the network refuses the websocket, the app silently falls
// back to its existing refetch-on-focus behavior.
//
// Environment variables (Client/.env):
//   VITE_SUPABASE_URL     — https://<project-ref>.supabase.co
//   VITE_SUPABASE_ANON_KEY — public anon key (safe to expose with RLS on)
import { createClient } from '@supabase/supabase-js';

let realtimeClient = null;

const resolveConfig = () => {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    return null;
  }
  return { url, anonKey };
};

export const isRealtimeConfigured = () => resolveConfig() !== null;

export const getRealtimeClient = () => {
  if (realtimeClient) {
    return realtimeClient;
  }

  const config = resolveConfig();
  if (!config) {
    return null;
  }

  realtimeClient = createClient(config.url, config.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    realtime: { params: { eventsPerSecond: 5 } },
  });
  return realtimeClient;
};

export const disconnectRealtime = () => {
  if (realtimeClient) {
    realtimeClient.removeAllChannels();
    realtimeClient = null;
  }
};
