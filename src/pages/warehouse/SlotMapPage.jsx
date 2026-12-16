import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { MapPinned, RefreshCw, Layers, PackageOpen, Wrench } from 'lucide-react';
import { slotApi } from '../../api/slotApi';
import { inventoryApi } from '../../api/inventoryApi';
import { queryKeys } from '../../lib/queryKeys';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Input from '../../components/ui/Input';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import KPICard from '../../components/ui/KPICard';
import { formatNumber } from '../../utils/formatters';

/**
 * Live slot map (Warehouse > Zone > Rack > Slot, encoded in slot codes like
 * A-Z1-R03-S07). Occupancy comes from the backend — the available-slots view
 * marks a slot occupied when an active batch holds it — so this page renders
 * state, it never derives it. Selecting an occupied slot drills into its
 * occupant via the server-side batch search (matches slot codes).
 */
export default function SlotMapPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [selectedSlot, setSelectedSlot] = useState(null);

  const slotsQuery = useQuery({
    queryKey: queryKeys.slots({ view: 'map' }),
    queryFn: slotApi.available,
    refetchInterval: 30_000, // keep occupancy live on shared floor displays
  });

  const slots = useMemo(() => slotsQuery.data?.slots || [], [slotsQuery.data]);

  // Group by the leading warehouse-zone segment (e.g. A-Z1) and rack (R03).
  const structure = useMemo(() => {
    const parse = (slotCode) => {
      const parts = String(slotCode || '').split('-');
      const rackIndex = parts.findIndex((part) => /^R\d+$/i.test(part));
      if (rackIndex > 0) {
        return { group: parts.slice(0, rackIndex).join('-'), rack: parts[rackIndex] };
      }
      return { group: parts.slice(0, 2).join('-') || 'General', rack: parts[2] || 'R00' };
    };

    const groups = new Map();
    for (const slot of slots) {
      const { group, rack } = parse(slot.slotCode);
      if (!groups.has(group)) groups.set(group, new Map());
      const racks = groups.get(group);
      if (!racks.has(rack)) racks.set(rack, []);
      racks.get(rack).push(slot);
    }

    const sortSlots = (a, b) =>
      String(a.slotCode).localeCompare(String(b.slotCode), undefined, { numeric: true });
    return [...groups.entries()].map(([name, racks]) => ({
      name,
      racks: [...racks.entries()]
        .map(([rackName, rackSlots]) => ({ name: rackName, slots: rackSlots.sort(sortSlots) }))
        .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })),
    }));
  }, [slots]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return structure;
    return structure
      .map((group) => ({
        ...group,
        racks: group.racks
          .map((rack) => ({
            ...rack,
            slots: rack.slots.filter((slot) => slot.slotCode.toLowerCase().includes(needle)),
          }))
          .filter((rack) => rack.slots.length),
      }))
      .filter((group) => group.racks.length);
  }, [structure, search]);

  const stats = useMemo(() => {
    const active = slots.filter((slot) => slot.isActive && slot.status !== 'retired');
    const occupied = active.filter((slot) => slot.isOccupied);
    return {
      total: active.length,
      occupied: occupied.length,
      free: active.filter((slot) => slot.status === 'available' && !slot.isOccupied).length,
      maintenance: active.filter((slot) => slot.status === 'maintenance').length,
      utilization: active.length ? Math.round((occupied.length / active.length) * 100) : 0,
    };
  }, [slots]);

  // Occupant drill-down: the server-side batch search matches slot codes,
  // so the holding batch is one indexed query away.
  const occupantQuery = useQuery({
    queryKey: queryKeys.inventoryBatches({ search: selectedSlot?.slotCode || '', limit: 5 }),
    queryFn: () => inventoryApi.inventoryBatches({ search: selectedSlot.slotCode, limit: 5 }),
    enabled: Boolean(selectedSlot?.isOccupied),
  });
  const occupant = occupantQuery.data?.batches?.find(
    (batch) => batch.slotId?.id === selectedSlot?.id || batch.slotId?.slotCode === selectedSlot?.slotCode
  );

  if (slotsQuery.isPending) {
    return (
      <div className="page-loader">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!slots.length) {
    return (
      <EmptyState
        icon={<MapPinned size={28} />}
        title="No slots yet"
        description="Create warehouse slots and receive inventory — the live map builds itself from slot codes."
      />
    );
  }

  const cellClass = (slot) => {
    if (!slot.isActive || slot.status === 'retired') return 'slot-cell--retired';
    if (slot.status === 'maintenance') return 'slot-cell--maintenance';
    if (slot.isOccupied) return 'slot-cell--occupied';
    return 'slot-cell--free';
  };

  return (
    <div className="stack-lg">
      <div className="kpi-grid">
        <KPICard label="Active slots" value={formatNumber(stats.total)} icon={<MapPinned size={20} />} />
        <KPICard label="Occupied" value={formatNumber(stats.occupied)} icon={<Layers size={20} />} />
        <KPICard label="Free" value={formatNumber(stats.free)} icon={<PackageOpen size={20} />} />
        <KPICard label="Maintenance" value={formatNumber(stats.maintenance)} icon={<Wrench size={20} />} />
      </div>

      <Card>
        <CardHeader className="inventory-header">
          <CardTitle>Warehouse slot map — {stats.utilization}% utilized</CardTitle>
          <div className="toolbar">
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Filter slot codes…"
              aria-label="Filter slots"
            />
            <Button
              variant="ghost"
              onClick={() => slotsQuery.refetch()}
              disabled={slotsQuery.isFetching}
              type="button"
            >
              {slotsQuery.isFetching ? <Spinner size="sm" /> : <RefreshCw size={16} />} Refresh
            </Button>
          </div>
        </CardHeader>
        <CardBody>
          <div className="slot-legend" aria-hidden="true">
            <span><i className="slot-cell slot-cell--free" /> Free</span>
            <span><i className="slot-cell slot-cell--occupied" /> Occupied</span>
            <span><i className="slot-cell slot-cell--maintenance" /> Maintenance</span>
            <span><i className="slot-cell slot-cell--retired" /> Inactive</span>
          </div>

          <div className="slot-map">
            {filtered.map((group) => (
              <section className="slot-map__zone" key={group.name}>
                <h3 className="slot-map__zone-title">{group.name}</h3>
                {group.racks.map((rack) => (
                  <div className="slot-map__rack" key={rack.name}>
                    <span className="slot-map__rack-label">{rack.name}</span>
                    <div className="slot-map__cells">
                      {rack.slots.map((slot) => (
                        <button
                          key={slot.id}
                          type="button"
                          className={`slot-cell ${cellClass(slot)} ${selectedSlot?.id === slot.id ? 'is-selected' : ''}`}
                          onClick={() => setSelectedSlot(slot)}
                          aria-label={`${slot.slotCode} — ${slot.isOccupied ? 'occupied' : slot.status}`}
                          title={`${slot.slotCode} · ${slot.isOccupied ? 'Occupied' : slot.status}`}
                        >
                          {slot.slotCode.split('-').pop()}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </section>
            ))}
          </div>
          {!filtered.length ? (
            <EmptyState title="No slots match" description="Adjust the filter to see slots." />
          ) : null}
        </CardBody>
      </Card>

      {selectedSlot ? (
        <Card>
          <CardHeader>
            <CardTitle className="mono">{selectedSlot.slotCode}</CardTitle>
            <Badge status={selectedSlot.isOccupied ? 'amber' : selectedSlot.status === 'maintenance' ? 'blue' : 'green'}>
              {selectedSlot.isOccupied ? 'Occupied' : selectedSlot.status}
            </Badge>
          </CardHeader>
          <CardBody>
            {selectedSlot.isOccupied ? (
              occupantQuery.isPending ? (
                <div className="page-loader"><Spinner /></div>
              ) : occupant ? (
                <div className="detail-grid detail-grid--three">
                  <div>
                    <span>Batch</span>
                    <strong className="mono accent">
                      <Link to={`/inventory/batch/${occupant.batchCode}`}>{occupant.batchCode}</Link>
                    </strong>
                  </div>
                  <div><span>Product</span><strong>{occupant.itemId?.name || '—'}</strong></div>
                  <div><span>Quantity</span><strong>{formatNumber(occupant.remainingQuantity)}</strong></div>
                </div>
              ) : (
                <p className="adjust-hint">Occupancy flagged but the holding batch could not be resolved — refresh and retry.</p>
              )
            ) : (
              <p className="adjust-hint">
                This slot is {selectedSlot.status === 'maintenance' ? 'under maintenance' : 'free'}.
                {selectedSlot.capacity ? ` Capacity: ${formatNumber(selectedSlot.capacity)}.` : ''}
              </p>
            )}
            <div className="dialog__actions">
              <Button variant="ghost" onClick={() => setSelectedSlot(null)} type="button">Close</Button>
              {selectedSlot.isOccupied && occupant ? (
                <Button onClick={() => navigate(`/inventory/batch/${occupant.batchCode}`)} type="button">
                  Open batch
                </Button>
              ) : null}
            </div>
          </CardBody>
        </Card>
      ) : null}
    </div>
  );
}
