// Stable per-device fingerprint for scan telemetry and rate limiting.
// Sent as X-Device-Id on API calls so the backend can key scan limits per
// scanner (phone, tablet, desktop) rather than per IP — one warehouse LAN
// must never starve itself out.
const STORAGE_KEY = 'orbix.deviceId';

const randomId = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `dev-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;

const getDeviceId = () => {
  if (typeof window === 'undefined' || !window.localStorage) {
    return 'ssr';
  }
  try {
    const existing = window.localStorage.getItem(STORAGE_KEY);
    if (existing) {
      return existing;
    }
    const created = randomId();
    window.localStorage.setItem(STORAGE_KEY, created);
    return created;
  } catch {
    // Storage blocked (private mode): fall back to a per-session id.
    return randomId();
  }
};

export default getDeviceId;
