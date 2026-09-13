import { useQuery } from '@tanstack/react-query';
import { Download, Printer } from 'lucide-react';
import api from '../../api/axiosInstance';
import { queryKeys } from '../../lib/queryKeys';
import Button from '../ui/Button';
import Spinner from '../ui/Spinner';
import EmptyState from '../ui/EmptyState';

/**
 * Printable QR label for one batch. The SVG comes from the server (lightweight,
 * scales cleanly) and encodes only the immutable identifier — quantity, status
 * and FIFO position always come from the database at scan time.
 */
export default function QRLabel({ identifier, productName, onClose }) {
  const labelQuery = useQuery({
    queryKey: queryKeys.batchQR(identifier),
    queryFn: async () => {
      // Through the authed axios instance: raw fetch sent no Authorization
      // header, so `protect` rejected every label request with 401.
      const response = await api.get(`/inventory/qr/${encodeURIComponent(identifier)}`, {
        responseType: 'text',
        headers: { Accept: 'image/svg+xml' },
        timeout: 20000,
      });
      const svg = response.data;
      return {
        svg,
        url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
      };
    },
    enabled: Boolean(identifier),
    staleTime: 5 * 60 * 1000,
  });

  const download = () => {
    if (!labelQuery.data) return;
    const link = document.createElement('a');
    link.href = labelQuery.data.url;
    link.download = `orbix-label-${identifier}.svg`;
    link.click();
  };

  const print = () => {
    if (!labelQuery.data) return;
    const win = window.open('', '_blank', 'width=420,height=560');
    if (!win) return;
    win.document.write(
      `<html><head><title>ORBIX label ${identifier}</title></head><body style="display:grid;place-items:center;margin:0">${labelQuery.data.svg}</body></html>`
    );
    win.document.close();
    win.focus();
    win.print();
  };

  if (!identifier) return null;

  return (
    <div className="stack qr-label">
      {labelQuery.isPending ? (
        <div className="qr-label__loading"><Spinner size="lg" /></div>
      ) : labelQuery.isError || !labelQuery.data ? (
        <EmptyState title="Label unavailable" description="The QR label could not be generated. Please retry." />
      ) : (
        <div className="qr-label__image" role="img" aria-label={`QR label for ${productName || identifier}`}>
          {labelQuery.data.svg.replace('<svg', '<svg style="max-width:100%;height:auto"')}
        </div>
      )}
      <p className="qr-label__hint">
        The QR stores only the batch identifier <span className="mono accent">ORBIX-BATCH:{identifier}</span>.
        Scanning it always shows live inventory data.
      </p>
      <div className="dialog__actions">
        <Button variant="ghost" onClick={onClose} type="button">Close</Button>
        <Button variant="ghost" onClick={download} disabled={!labelQuery.data} type="button">
          <Download size={16} /> Download
        </Button>
        <Button onClick={print} disabled={!labelQuery.data} type="button">
          <Printer size={16} /> Print label
        </Button>
      </div>
    </div>
  );
}
