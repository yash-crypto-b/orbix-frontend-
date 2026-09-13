import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { warehouseApi } from '../../api/warehouseApi';
import { inventoryApi } from '../../api/inventoryApi';
import { paymentApi } from '../../api/paymentApi';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import Table from '../../components/ui/Table';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { queryKeys } from '../../lib/queryKeys';

export default function SupplierDetailPage() {
  const { id } = useParams();
  const supplierQuery = useQuery({ queryKey: queryKeys.supplier(id), queryFn: () => warehouseApi.supplier(id), enabled: Boolean(id) });
  const batchesQuery = useQuery({
    queryKey: queryKeys.supplierBatches(id),
    queryFn: () => inventoryApi.batches({ supplierId: id, limit: 200 }),
    enabled: Boolean(id),
  });
  const paymentsQuery = useQuery({
    queryKey: queryKeys.supplierPayments(id),
    queryFn: () => paymentApi.payments({ supplierId: id }),
    enabled: Boolean(id),
  });

  const supplier = supplierQuery.data;
  const batches = batchesQuery.data?.batches || [];
  const payments = paymentsQuery.data?.payments || [];

  const priceComparison = useMemo(() => {
    const grouped = batches.reduce((acc, batch) => {
      const itemKey = batch.itemId?._id || batch.itemId;
      acc[itemKey] = acc[itemKey] || { item: batch.itemId, suppliers: [] };
      acc[itemKey].suppliers.push(batch.costPrice);
      return acc;
    }, {});
    return Object.values(grouped).map((entry) => ({
      item: entry.item,
      thisSupplierAvg: entry.suppliers.reduce((sum, value) => sum + Number(value || 0), 0) / entry.suppliers.length,
    }));
  }, [batches]);

  if (supplierQuery.isLoading || batchesQuery.isLoading || paymentsQuery.isLoading) {
    return (
      <div className="page-loader">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!supplier) {
    return <EmptyState title="Supplier not found" description="That supplier may have been deactivated." />;
  }

  return (
    <div className="stack-lg">
      <Card>
        <CardHeader>
          <CardTitle>{supplier.name}</CardTitle>
          <Badge status={supplier.isActive ? 'active' : 'depleted'}>{supplier.isActive ? 'ACTIVE' : 'INACTIVE'}</Badge>
        </CardHeader>
        <CardBody>
          <div className="detail-grid detail-grid--three">
            <div><span>Contact</span><strong>{supplier.contactPerson || '-'}</strong></div>
            <div><span>Email</span><strong>{supplier.email || '-'}</strong></div>
            <div><span>Phone</span><strong>{supplier.phone || '-'}</strong></div>
            <div><span>City</span><strong>{supplier.address?.city || '-'}</strong></div>
            <div><span>State</span><strong>{supplier.address?.state || '-'}</strong></div>
            <div><span>Address</span><strong>{supplier.address?.street || '-'}</strong></div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Batch history</CardTitle>
        </CardHeader>
        <CardBody>
          <Table
            rowKey="_id"
            columns={[
              { key: 'batchCode', label: 'Batch Code', render: (row) => <span className="mono accent">{row.batchCode}</span> },
              { key: 'item', label: 'Item', render: (row) => row.itemId?.name || '-' },
              { key: 'qty', label: 'Qty', render: (row) => row.quantity },
              { key: 'remaining', label: 'Remaining', render: (row) => row.remainingQuantity },
              { key: 'cost', label: 'Cost', render: (row) => formatCurrency(row.costPrice) },
              { key: 'date', label: 'Received', render: (row) => formatDate(row.createdAt) },
              { key: 'status', label: 'Status', render: (row) => <Badge status={row.status}>{row.status}</Badge> },
            ]}
            rows={batches}
            empty={<EmptyState title="No batches from this supplier" description="Batches linked to this vendor will appear here." />}
          />
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Payment history</CardTitle>
        </CardHeader>
        <CardBody>
          <Table
            rowKey="_id"
            columns={[
              { key: 'invoice', label: 'Invoice #', render: (row) => <span className="mono accent">{row.invoiceNumber}</span> },
              { key: 'amount', label: 'Amount', render: (row) => formatCurrency(row.amount) },
              { key: 'due', label: 'Due Date', render: (row) => formatDate(row.dueDate) },
              { key: 'status', label: 'Status', render: (row) => <Badge status={row.status}>{row.status}</Badge> },
            ]}
            rows={payments}
            empty={<EmptyState title="No payment reminders" description="This supplier has no tracked dues." />}
          />
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Price comparison</CardTitle>
        </CardHeader>
        <CardBody>
          <div className="comparison-grid">
            {priceComparison.length ? (
              priceComparison.map((row) => (
                <div key={row.item?._id || row.item?.sku} className="comparison-card">
                  <strong>{row.item?.name || 'Item'}</strong>
                  <span className="mono accent">{formatCurrency(row.thisSupplierAvg)}</span>
                </div>
              ))
            ) : (
              <EmptyState title="No comparison data" description="Add more batches for shared SKUs to compare supplier pricing." />
            )}
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
