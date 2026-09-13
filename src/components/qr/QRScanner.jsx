import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, Keyboard, RefreshCw } from 'lucide-react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Spinner from '../ui/Spinner';
import EmptyState from '../ui/EmptyState';

/**
 * Browser-based QR scanner (spec §12/§32). Uses the native BarcodeDetector
 * API where available — no heavy scanning library is added. Manually typing
 * the batch code is the always-available fallback and reaches the same
 * backend lookup.
 */
export default function QRScanner({ onDetected, manualPlaceholder = 'ORBIX-20260913-0001', busy = false }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [scanState, setScanState] = useState('idle'); // idle | starting | scanning | error
  const [error, setError] = useState('');
  const [manualCode, setManualCode] = useState('');

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setScanState('idle');
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  const startCamera = async () => {
    if (!('BarcodeDetector' in window)) {
      setError('This browser cannot scan QR codes. Enter the batch code manually instead.');
      setScanState('error');
      return;
    }
    try {
      setScanState('starting');
      setError('');
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setScanState('scanning');
    } catch (err) {
      setError(
        err?.name === 'NotAllowedError'
          ? 'Camera permission denied. Allow camera access or enter the batch code manually.'
          : 'Camera unavailable. Enter the batch code manually.'
      );
      setScanState('error');
    }
  };

  useEffect(() => {
    if (scanState !== 'scanning') return undefined;
    let cancelled = false;
    let timer;

    const tick = async () => {
      try {
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        if (videoRef.current?.readyState >= 2) {
          const codes = await detector.detect(videoRef.current);
          const hit = codes?.[0]?.rawValue;
          if (hit && !cancelled) {
            stopCamera();
            onDetected?.(hit);
            return;
          }
        }
      } catch {
        // transient frame errors are expected; keep polling
      }
      if (!cancelled) timer = setTimeout(tick, 350);
    };

    timer = setTimeout(tick, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [scanState, onDetected, stopCamera]);

  return (
    <div className="stack">
      <div className="qr-scanner" aria-live="polite">
        <video ref={videoRef} className="qr-scanner__video" muted playsInline />
        {scanState === 'idle' || scanState === 'error' ? (
          <div className="qr-scanner__overlay">
            <EmptyState
              icon={<Camera size={26} />}
              title="Scan inventory"
              description="Point the camera at a batch QR label to load its live inventory details."
              actionLabel="Start camera"
              onAction={startCamera}
            />
          </div>
        ) : null}
        {scanState === 'starting' ? (
          <div className="qr-scanner__overlay"><Spinner size="lg" /></div>
        ) : null}
        {scanState === 'scanning' ? (
          <>
            <div className="qr-scanner__frame" aria-hidden="true" />
            <span className="qr-scanner__status">Scanning…</span>
          </>
        ) : null}
      </div>

      {error ? (
        <p className="qr-scanner__error" role="alert">
          <CameraOff size={14} /> {error}
        </p>
      ) : null}

      <div className="toolbar">
        {scanState === 'scanning' ? (
          <Button variant="ghost" onClick={stopCamera} type="button">
            <RefreshCw size={16} /> Stop camera
          </Button>
        ) : null}
      </div>

      <form
        className="qr-scanner__manual"
        onSubmit={(event) => {
          event.preventDefault();
          const code = manualCode.trim();
          if (code && !busy) onDetected?.(code);
        }}
      >
        <Input
          label="Or enter batch code"
          value={manualCode}
          onChange={(event) => setManualCode(event.target.value)}
          placeholder={manualPlaceholder}
          autoComplete="off"
        />
        <Button type="submit" disabled={!manualCode.trim() || busy}>
          <Keyboard size={16} /> Search
        </Button>
      </form>
      {busy ? <div className="qr-scanner__busy"><Spinner size="sm" /> Resolving batch…</div> : null}
    </div>
  );
}
