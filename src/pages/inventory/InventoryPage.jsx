import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { inventoryApi } from '../../api/inventoryApi';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Table from '../../components/ui/Table';
import EmptyState from '../../components/ui/EmptyState';
import Spinner from '../../components/ui/Spinner';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { formatNumber } from '../../utils/formatters';
import { useAuthStore } from '../../store/authStore';
import { hasRole } from '../../utils/roleGuard';
import { Link } from 'react-router-dom';

const itemTemplate = {
  sku: '',
  name: '',
  description: '',
  category: '',
  unitOfMeasure: 'pcs',
};

export default function InventoryPage() {
  const queryClient = useQueryClient();
  const role = useAuthStore((state) => state.role);
  const [search, setSearch] = useState('');
  const [itemModal, setItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(itemTemplate);

  const itemsQuery = useQuery({ queryKey: ['items'], queryFn: () => inventoryApi.items({ limit: 200 }) });
  const batchesQuery = useQuery({ queryKey: ['batches'], queryFn: () => inventoryApi.batches({ limit: 200 }) });

  const items = itemsQuery.data?.items || [];
  const batches = batchesQuery.data?.batches || [];

  const rows = useMemo(() => {
    const batchLookup = batches.reduce((acc, batch) => {
      const itemId = batch.itemId?._id || batch.itemId;
      acc[itemId] = acc[itemId] || [];
      acc[itemId].push(batch);
      return acc;
    }, {});

    return items
      .filter((item) => {
        const text = `${item.sku} ${item.name} ${item.category || ''}`.toLowerCase();
        return text.includes(search.toLowerCase());
      })
      .map((item) => {
        const related = batchLookup[item._id] || [];
        const totalStock = Number(item.totalStock || 0);
        const status = totalStock > 0 ? (totalStock < 25 ? 'low-stock' : 'in-stock') : 'out-of-stock';
        return { ...item, related, status };
      });
  }, [batches, items, search]);

  const saveMutation = useMutation({
    mutationFn: async (payload) => (editingItem ? inventoryApi.updateItem(editingItem._id, payload) : inventoryApi.createItem(payload)),
    onSuccess: async () => {
      toast.success(editingItem ? 'Item updated' : 'Item created');
      setItemModal(false);
      setEditingItem(null);
      setForm(itemTemplate);
      await queryClient.invalidateQueries({ queryKey: ['items'] });
    },
    onError: (error) => toast.error(error?.response?.data?.error?.message || 'Unable to save item'),
  });

  const deleteMutation = useMutation({
    mutationFn: inventoryApi.deleteItem,
    onSuccess: async () => {
      toast.success('Item deactivated');
      setDeleteTarget(null);
      await queryClient.invalidateQueries({ queryKey: ['items'] });
    },
    onError: (error) => toast.error(error?.response?.data?.error?.message || 'Unable to delete item'),
  });

  if (itemsQuery.isLoading || batchesQuery.isLoading) {
    return (
      <div className="page-loader">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="stack-lg">
      <Card>
        <CardHeader>
          <CardTitle>Inventory</CardTitle>
          <div className="toolbar">
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search SKU, item, category" />
            {hasRole(role, ['admin', 'manager']) ? (
              <Button
                onClick={() => {
                  setEditingItem(null);
                  setForm(itemTemplate);
                  setItemModal(true);
                }}
              >
                <Plus size={16} />
                New SKU
              </Button>
            ) : null}
          </div>
        </CardHeader>
        <CardBody>
          <Table
            rowKey="_id"
            columns={[
              { key: 'sku', label: 'SKU', render: (row) => <span className="mono accent">{row.sku}</span> },
              { key: 'name', label: 'Item Name' },
              { key: 'category', label: 'Category', render: (row) => row.category || '-' },
              { key: 'stock', label: 'Stock Level', render: (row) => `${row.totalStock || 0} units` },
              {
                key: 'batches',
                label: 'Batches',
                render: (row) => formatNumber(row.related.length),
              },
              {
                key: 'status',
                label: 'Status',
                render: (row) => <Badge status={row.status}>{row.status.replace('-', ' ').toUpperCase()}</Badge>,
              },
              {
                key: 'actions',
                label: 'Actions',
                render: (row) => (
                  <div className="row-actions">
                    {row.related[0]?._id ? (
                      <Link className="icon-button icon-button--link" to={`/inventory/batch/${row.related[0]._id}`}>
                        View
                      </Link>
                    ) : (
                      <button type="button" className="icon-button icon-button--link" disabled>
                        View
                      </button>
                    )}
                    {hasRole(role, ['admin', 'manager']) ? (
                      <button
                        type="button"
                        className="icon-button"
                        onClick={(event) => {
                          event.stopPropagation();
                          setEditingItem(row);
                          setForm({
                            sku: row.sku,
                            name: row.name,
                            description: row.description || '',
                            category: row.category || '',
                            unitOfMeasure: row.unitOfMeasure || 'pcs',
                          });
                          setItemModal(true);
                        }}
                      >
                        <Edit2 size={16} />
                      </button>
                    ) : null}
                    {hasRole(role, ['admin']) ? (
                      <button type="button" className="icon-button danger" onClick={() => setDeleteTarget(row)}>
                        <Trash2 size={16} />
                      </button>
                    ) : null}
                  </div>
                ),
              },
            ]}
            rows={rows}
            empty={<EmptyState title="No items yet" description="Create the first SKU to bring stock online." />}
          />
        </CardBody>
      </Card>

      <Modal
        open={itemModal}
        onClose={() => setItemModal(false)}
        title={editingItem ? 'Edit SKU' : 'Register new SKU'}
      >
        <div className="grid-form">
          <Input label="SKU" value={form.sku} onChange={(event) => setForm((current) => ({ ...current, sku: event.target.value }))} />
          <Input label="Item Name" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
          <Input label="Category" value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))} />
          <Input label="Unit of Measure" value={form.unitOfMeasure} onChange={(event) => setForm((current) => ({ ...current, unitOfMeasure: event.target.value }))} />
          <label className="field field--full">
            <span className="field__label">Description</span>
            <textarea
              className="input input--textarea"
              rows={4}
              value={form.description}
              onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
            />
          </label>
        </div>
        <div className="dialog__actions">
          <Button variant="ghost" type="button" onClick={() => setItemModal(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => saveMutation.mutate(form)}
            disabled={saveMutation.isPending}
          >
            {saveMutation.isPending ? <Spinner size="sm" /> : 'Save'}
          </Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Deactivate item"
        description={`This will deactivate ${deleteTarget?.name || 'the item'} without permanently removing its history.`}
        confirmLabel="Deactivate"
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
