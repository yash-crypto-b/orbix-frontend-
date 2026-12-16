import { useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Download, Printer, Layers, BookOpen } from 'lucide-react';
import { inventoryApi } from '../../api/inventoryApi';
import { labelApi } from '../../api/labelApi';
import useDebouncedValue from '../../hooks/useDebouncedValue';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Table from '../../components/ui/Table';
import Pagination from '../../components/ui/Pagination';
import EmptyState from '../../components/ui/EmptyState';
import QRLabel from '../../components/qr/QRLabel';
import InventoryStatusBadge from '../../components/inventory/InventoryStatusBadge';
import { formatDate, formatNumber } from '../../utils/formatters';
import { queryKeys } from '../../lib/queryKeys';

const PAGE_SIZE = 10;

/**
 * Printable PDF label sheets (spec §8): pick batches, choose how many copies
 * per label, then download or print an A4 sheet of 24-up QR labels. The QR
 * encodes the same immutable ORBIX-BATCH identifier as every other format.
 */
export default function LabelSheetPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(new Map());
  const [copies, setCopies] = useState(1);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [labelTarget, setLabelTarget] = useState(null);

  const debouncedSearch = useDebouncedValue(search, 300);

  const batchesQuery = useQuery({
    queryKey: queryKeys.inventoryBatches({ search: debouncedSearch, page, limit: PAGE_SIZE }),
    queryFn: () => inventoryApi.inventoryBatches({ search: debouncedSearch, page, limit: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  const batches = batchesQuery.data?.batches || [];
  const hasMore = Boolean(batchesQuery.data?.hasMore);
  const selectedCount = selected.size;
  const totalLabels = useMemo(
    () => [...selected.values()].reduce((sum, qty) => sum + qty, 0) * Number(copies),
    [selected, copies]
  );

  const toggle = (batch) => {
    setSelected((current) => {
      const next = new Map(current);
      if (next.has(batch.id)) {
        next.delete(batch.id);
      } else {
        next.set(batch.id, 1);
      }
      return next;
    });
  };

  const setQty = (batchId, qty) => {
    const safe = Math.min(Math.max(Number(qty) || 0, 1), 50);
    setSelected((current) => {
      const next = new Map(current);
      if (safe <= 0) {
        next.delete(batchId);
      } else {
        next.set(batchId, safe);
      }
      return next;
    });
  };

  const identifiers = () => {
    const byCode = new Map(batches.map((batch) => [batch.id, batch.batchCode]));
    return [...selected.entries()].flatMap(([id, qty]) =>
      Array.from({ length: qty }, () => byCode.get(id) || id)
    );
  };

  const run = async (action) => {
    if (!selectedCount || pending) return;
    const requested = identifiers();
    if (requested.length > 200) {
      setError('A sheet can contain at most 200 labels. Remove a few and retry.');
      return;
    }
    setPending(true);
    setError('');
    try {
      await action(requested, Number(copies));
    } catch (err) {
      setError(err?.response?.data?.error?.message || 'Could not generate the label sheet.');
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="stack-lg">
      <Card>
        <CardHeader className="inventory-header">
          <CardTitle>Print label sheets</CardTitle>
          <div className="toolbar">
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search batch, product, SKU, slot…"
              aria-label="Search batches for labels"
            />
            <label className="field inventory-filter">
              <span className="field__label">Copies per label</span>
              <input
                className="input"
                type="number"
                min="1"
                max="5"
                value={copies}
                onChange={(event) => setCopies(Math.min(Math.max(Number(event.target.value) || 1, 1), 5))}
              />
            </label>
          </div>
        </CardHeader>
        <CardBody>
          <Table
            rowKey="id"
            columns={[
              {
                key: 'pick',
                label: '',
                render: (row) => (
                  <input
                    type="checkbox"
                    checked={selected.has(row.id)}
                    onChange={() => toggle(row)}
                    aria-label={`Select ${row.batchCode} for labeling`}
                  />
                ),
              },
              {
                key: 'batchCode',
                label: 'Batch',
                render: (row) => (
                  <button type="button" className="mono accent link-button" onClick={() => setLabelTarget(row)}>
                    {row.batchCode}
                  </button>
                ),
              },
              { key: 'product', label: 'Product', render: (row) => row.itemId?.name || '—' },
              { key: 'slot', label: 'Slot', render: (row) => row.slotId?.slotCode || row.location || '—' },
              { key: 'qty', label: 'Current qty', render: (row) => formatNumber(row.remainingQuantity) },
              { key: 'status', label: 'Status', render: (row) => <InventoryStatusBadge status={row.status} /> },
              {
                key: 'labelCopies',
                label: 'Label qty',
                render: (row) =>
                  selected.has(row.id) ? (
                    <input
                      className="input qty-input"
                      type="number"
                      min="1"
                      max="50"
                      value={selected.get(row.id)}
                      onChange={(event) => setQty(row.id, event.target.value)}
                      aria-label={`Label quantity for ${row.batchCode}`}
                    />
                  ) : (
                    <span className="mono">—</span>
                  ),
              },
            ]}
            rows={batches}
            empty={
              batchesQuery.isPending ? (
                <EmptyState title="Loading batches…" description="Fetching inventory." />
              ) : (
                <EmptyState
                  title="No batches found"
                  description="Receive inventory first — labels are generated from batch codes."
                />
              )
            }
          />
          <Pagination page={page} hasMore={hasMore} onPageChange={setPage} disabled={batchesQuery.isPending} />
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <Layers size={18} /> {selectedCount} batch{selectedCount === 1 ? '' : 'es'} · {formatNumber(totalLabels)}{' '}
            label{totalLabels === 1 ? '' : 's'}
          </CardTitle>
          <div className="toolbar">
            <Button variant="ghost" onClick={() => labelApi.wallReference()} type="button">
              <BookOpen size={16} /> Wall reference
            </Button>
            <Button variant="ghost" onClick={() => setSelected(new Map())} disabled={!selectedCount || pending}>
              Clear selection
            </Button>
            <Button onClick={() => run(labelApi.download)} disabled={!selectedCount || pending}>
              {pending ? null : <Download size={16} />} Download PDF
            </Button>
            <Button onClick={() => run(labelApi.print)} disabled={!selectedCount || pending}>
              {pending ? null : <Printer size={16} />} Print sheet
            </Button>
          </div>
        </CardHeader>
        <CardBody>
          {error ? (
            <p className="qr-scanner__error" role="alert">{error}</p>
          ) : (
            <p className="adjust-hint">
              Sheets print 24 labels per A4 page (3 × 8) with dashed cut guides. Each label carries the QR plus
              product, batch code and slot. Scanning any label resolves live inventory state — the QR never
              embeds quantities.
            </p>
          )}
        </CardBody>
      </Card>

      <Modal open={Boolean(labelTarget)} onClose={() => setLabelTarget(null)} title={`QR label — ${labelTarget?.batchCode || ''}`} width={420}>
        <QRLabel
          identifier={labelTarget?.batchCode}
          productName={labelTarget?.itemId?.name}
          onClose={() => setLabelTarget(null)}
        />
      </Modal>
    </div>
  );
}
