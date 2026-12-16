import { useNavigate } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MapPinned, QrCode, Truck } from 'lucide-react';
import { inventoryApi } from '../../api/inventoryApi';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import Button from '../../components/ui/Button';
import { queryKeys } from '../../lib/queryKeys';

export default function WarehousePage() {
  const navigate = useNavigate();
  const [activeZone, setActiveZone] = useState(null);
  const batchesQuery = useQuery({
    queryKey: queryKeys.batches({ limit: 400 }),
    queryFn: () => inventoryApi.batches({ limit: 400 }),
  });
  const batches = batchesQuery.data?.batches || [];

  const zones = useMemo(() => {
    return Object.values(
      batches.reduce((acc, batch) => {
        const zone = batch.location || 'main-warehouse';
        acc[zone] = acc[zone] || { zone, batches: [], total: 0, occupied: 0 };
        acc[zone].batches.push(batch);
        acc[zone].total += Number(batch.quantity || 0);
        acc[zone].occupied += Number(batch.remainingQuantity || 0);
        return acc;
      }, {})
    );
  }, [batches]);

  const zone = activeZone || zones[0];
  const bins = useMemo(() => {
    if (!zone) return [];
    return zone.batches.map((batch, index) => ({
      id: `${zone.zone}-${index + 1}`,
      sku: batch.itemId?.sku,
      name: batch.itemId?.name,
      qty: batch.remainingQuantity,
      status: batch.remainingQuantity === 0 ? 'empty' : batch.remainingQuantity < 10 ? 'critical' : 'optimal',
    }));
  }, [zone]);

  if (batchesQuery.isLoading) {
    return (
      <div className="page-loader">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!zones.length) {
    return <EmptyState title="No warehouse data" description="Create a few batches and the map will populate." />;
  }

  return (
    <div className="warehouse-layout">
      <div className="warehouse-layout__zones">
        <div className="section-heading">
          <MapPinned size={16} />
          <span>Zones</span>
        </div>
        {zones.map((zoneItem) => {
          const pct = zoneItem.total ? Math.round((zoneItem.occupied / zoneItem.total) * 100) : 0;
          return (
            <button
              key={zoneItem.zone}
              type="button"
              className={`zone-card ${zoneItem.zone === zone?.zone ? 'is-active' : ''}`}
              onClick={() => setActiveZone(zoneItem)}
            >
              <div className="zone-card__top">
                <strong>{zoneItem.zone}</strong>
                <Badge status={pct > 85 ? 'critical' : pct > 55 ? 'normal' : 'optimal'}>{pct > 85 ? 'Critical' : pct > 55 ? 'Normal' : 'Optimal'}</Badge>
              </div>
              <div className="progress">
                <div className="progress__fill" style={{ width: `${pct}%` }} />
              </div>
            </button>
          );
        })}
      </div>

      <div className="warehouse-layout__bins">
        <Card>
          <CardHeader>
            <CardTitle>{zone.zone}</CardTitle>
            <div className="toolbar">
              <Button variant="ghost" onClick={() => navigate('/inventory/batches')}>
                <Truck size={16} />
                Transfer
              </Button>
              <Button variant="ghost" onClick={() => navigate('/inventory/labels')}>
                <QrCode size={16} />
                Print QR
              </Button>
            </div>
          </CardHeader>
          <CardBody>
            <div className="bin-grid">
              {bins.map((bin) => (
                <div key={bin.id} className="bin-card">
                  <div className="bin-card__top">
                    <strong>{bin.id}</strong>
                    <span className={`status-dot status-dot--${bin.status}`} />
                  </div>
                  <div className="bin-card__sku">{bin.sku || '-'}</div>
                  <div className="bin-card__name">{bin.name || 'Empty bin'}</div>
                  <div className="bin-card__qty">{bin.qty} units</div>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
