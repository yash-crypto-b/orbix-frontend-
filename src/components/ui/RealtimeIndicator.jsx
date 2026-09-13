import { Wifi, WifiOff } from 'lucide-react';
import { useRealtimeStore } from '../../store/realtimeStore';

const STATUS_META = {
  connecting: { icon: Wifi, className: 'realtime-indicator--connecting', label: 'Syncing…' },
  live: { icon: Wifi, className: 'realtime-indicator--live', label: 'Live' },
  offline: { icon: WifiOff, className: 'realtime-indicator--offline', label: 'Reconnecting' },
};

/**
 * Topbar pill showing the Supabase Realtime connection state.
 *
 * Renders nothing when realtime is not configured (status 'disabled') so
 * browser/desktop builds without the env vars look exactly as before.
 * Status is communicated by icon + text label, never color alone.
 */
export default function RealtimeIndicator() {
  const status = useRealtimeStore((state) => state.status);
  const lastEventAt = useRealtimeStore((state) => state.lastEventAt);

  const meta = STATUS_META[status];
  if (!meta) {
    return null;
  }

  const Icon = meta.icon;
  const title = `Realtime inventory sync: ${meta.label}${
    status === 'live' && lastEventAt ? ' — receiving stock updates' : ''
  }`;

  return (
    <div className={`realtime-indicator ${meta.className}`} title={title} aria-live="polite">
      <Icon size={14} className={status === 'connecting' ? 'realtime-indicator__pulse' : undefined} />
      <span>{meta.label}</span>
      <span className={`realtime-indicator__dot ${status === 'live' ? 'is-live' : ''}`} aria-hidden="true" />
    </div>
  );
}
