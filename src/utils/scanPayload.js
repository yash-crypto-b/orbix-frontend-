// Mirror of the server's QR identifier rules (utils/qrGenerator.js): accept
// the opaque ORBIX-BATCH payload or a lookup URL, reject everything else so
// scanned garbage never reaches the API.
export const QR_PREFIX = 'ORBIX-BATCH:';
// Sequence width is at least 4; high-volume days widen past 9999.
const CODE_PATTERN = /^ORBIX-\d{8}-\d{4,}$/;

export const parseScanPayload = (rawValue) => {
  if (typeof rawValue !== 'string') return null;

  const value = rawValue.trim();
  if (!value) return null;

  const candidate = value.startsWith(QR_PREFIX)
    ? value.slice(QR_PREFIX.length)
    : value.split('/').pop() || '';

  if (!candidate || candidate.length > 64 || !CODE_PATTERN.test(candidate)) {
    return null;
  }

  return candidate.toUpperCase();
};
