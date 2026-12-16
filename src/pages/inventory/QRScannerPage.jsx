import { useCallback, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { inventoryApi } from '../../api/inventoryApi';
import QRScanner from '../../components/qr/QRScanner';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import InventoryStatusBadge from '../../components/inventory/InventoryStatusBadge';
import { parseScanPayload } from '../../utils/scanPayload';
import { formatNumber } from '../../utils/formatters';
import { queryKeys } from '../../lib/queryKeys';

/**
 * Scan → decode → API lookup → batch details (spec §45). One page, no
 * intermediate steps: a valid scan or code navigates straight to the batch.
 */
export default function QRScannerPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [identifier, setIdentifier] = useState(searchParams.get('code') || null);
  const [lookupError, setLookupError] = useState('');

  // ?code= deep links land directly on the resolved batch.
  useEffect(() => {
    const linkedCode = searchParams.get('code');
    if (!linkedCode) return;
    setIdentifier(linkedCode);
    setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);

  const batchQuery = useQuery({
    queryKey: queryKeys.inventoryBatch(identifier),
    queryFn: () => inventoryApi.inventoryBatch(identifier),
    enabled: Boolean(identifier),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const handleDetected = useCallback((rawValue) => {
    setLookupError('');
    const code = parseScanPayload(rawValue);
    if (!code) {
      setLookupError('Invalid QR — this code is not an ORBIX batch identifier.');
      return;
    }
    setIdentifier(code);
  }, []);

  const batch = batchQuery.data;
  const notFound = batchQuery.isError;

  return (
    <div className="stack-lg">
      <Card>
        <CardHeader>
          <CardTitle>Scan inventory</CardTitle>
        </CardHeader>
        <CardBody>
          <QRScanner onDetected={handleDetected} busy={Boolean(identifier) && batchQuery.isPending} />
          {lookupError ? <p className="qr-scanner__error" role="alert">{lookupError}</p> : null}
          {notFound ? (
            <p className="qr-scanner__error" role="alert">
              Batch not found — check the code and try again.
            </p>
          ) : null}
        </CardBody>
      </Card>

      {batch ? (
        <Card>
          <CardHeader>
            <CardTitle className="mono">{batch.batchCode}</CardTitle>
            <InventoryStatusBadge status={batch.status} />
          </CardHeader>
          <CardBody>
            <div className="detail-grid">
              <div><span>Product</span><strong>{batch.itemId?.name}</strong></div>
              <div><span>Slot</span><strong>{batch.slotId?.slotCode || batch.location || '—'}</strong></div>
              <div><span>Current qty</span><strong>{formatNumber(batch.remainingQuantity)}</strong></div>
              <div><span>Received</span><strong>{formatNumber(batch.quantity)}</strong></div>
            </div>
            <div className="dialog__actions">
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => navigate(`/inventory/batch/${batch.batchCode}`)}
              >
                Open batch details
              </button>
            </div>
          </CardBody>
        </Card>
      ) : null}
    </div>
  );
}
