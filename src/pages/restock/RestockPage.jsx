import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, Edit2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { restockApi } from '../../api/restockApi';
import { inventoryApi } from '../../api/inventoryApi';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import Table from '../../components/ui/Table';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import Spinner from '../../components/ui/Spinner';
import Badge from '../../components/ui/Badge';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import EmptyState from '../../components/ui/EmptyState';
import { formatDate, formatNumber } from '../../utils/formatters';
import { useAuthStore } from '../../store/authStore';
import { hasRole } from '../../utils/roleGuard';
import { queryKeys } from '../../lib/queryKeys';

export default function RestockPage() {
  const queryClient = useQueryClient();
  const role = useAuthStore((state) => state.role);
  const canManage = hasRole(role, ['admin', 'manager']);
  const canAdmin = hasRole(role, ['admin']);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({ itemId: '', minimumThreshold: '', optimalRestockQuantity: '' });

  const alertsQuery = useQuery({ queryKey: queryKeys.restockAlerts(), queryFn: () => restockApi.alerts() });
  const itemsQuery = useQuery({ queryKey: queryKeys.items({ limit: 500 }), queryFn: () => inventoryApi.items({ limit: 500 }) });

  const saveMutation = useMutation({
    mutationFn: async (payload) => (editing ? restockApi.updateAlert(editing._id, payload) : restockApi.createAlert(payload)),
    onSuccess: (savedAlert) => {
      queryClient.setQueryData(queryKeys.restockAlerts(), (current) => {
        if (!current?.alerts) {
          return current;
        }

        if (editing) {
          return {
            ...current,
            alerts: current.alerts.map((alert) => (alert._id === editing._id ? { ...alert, ...savedAlert } : alert)),
          };
        }

        return {
          ...current,
          alerts: [savedAlert, ...current.alerts],
        };
      });
      toast.success(editing ? 'Alert updated' : 'Alert created');
      setModalOpen(false);
      setEditing(null);
      setForm({ itemId: '', minimumThreshold: '', optimalRestockQuantity: '' });
    },
    onError: (error) => toast.error(error?.response?.data?.error?.message || 'Unable to save alert'),
  });

  const deleteMutation = useMutation({
    mutationFn: restockApi.deleteAlert,
    onSuccess: () => {
      queryClient.setQueryData(queryKeys.restockAlerts(), (current) => {
        if (!current?.alerts) {
          return current;
        }

        return {
          ...current,
          alerts: current.alerts.filter((alert) => alert._id !== deleteTarget?._id),
        };
      });
      toast.success('Alert removed');
      setDeleteTarget(null);
    },
    onError: (error) => toast.error(error?.response?.data?.error?.message || 'Unable to remove alert'),
  });

  const alerts = alertsQuery.data?.alerts || [];
  const triggered = alerts.filter((alert) => alert.isTriggered).length;
  const safe = alerts.length - triggered;

  if (alertsQuery.isLoading || itemsQuery.isLoading) {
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
          <CardTitle>Restock alerts</CardTitle>
          {canManage ? (
            <Button onClick={() => setModalOpen(true)}>
              <Plus size={16} />
              Add Alert
            </Button>
          ) : null}
        </CardHeader>
        <CardBody>
          <div className="kpi-strip">
            <div><span>Total</span><strong>{formatNumber(alerts.length)}</strong></div>
            <div><span>Triggered</span><strong className="text-danger">{formatNumber(triggered)}</strong></div>
            <div><span>Safe</span><strong className="text-success">{formatNumber(safe)}</strong></div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>All alerts</CardTitle>
        </CardHeader>
        <CardBody>
          <Table
            rowKey="_id"
            columns={[
              { key: 'sku', label: 'SKU', render: (row) => row.itemId?.sku || '-' },
              { key: 'item', label: 'Item', render: (row) => row.itemId?.name || '-' },
              { key: 'current', label: 'Current Stock', render: (row) => row.itemId?.totalStock ?? 0 },
              { key: 'min', label: 'Min Threshold', render: (row) => row.minimumThreshold },
              { key: 'optimal', label: 'Optimal Qty', render: (row) => row.optimalRestockQuantity },
              { key: 'last', label: 'Last Triggered', render: (row) => formatDate(row.lastTriggeredAt) },
              { key: 'status', label: 'Status', render: (row) => <Badge status={row.isTriggered ? 'triggered' : 'safe'}>{row.isTriggered ? 'TRIGGERED' : 'SAFE'}</Badge> },
              {
                key: 'actions',
                label: 'Actions',
                render: (row) => (
                  <div className="row-actions">
                    {canManage ? (
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => {
                          setEditing(row);
                          setForm({
                            itemId: row.itemId?._id || row.itemId,
                            minimumThreshold: row.minimumThreshold,
                            optimalRestockQuantity: row.optimalRestockQuantity,
                          });
                          setModalOpen(true);
                        }}
                      >
                        <Edit2 size={16} />
                      </button>
                    ) : null}
                    {canAdmin ? (
                      <button type="button" className="icon-button danger" onClick={() => setDeleteTarget(row)}>
                        <Trash2 size={16} />
                      </button>
                    ) : null}
                  </div>
                ),
              },
            ]}
            rows={alerts}
            empty={<EmptyState title="No restock alerts" description="Create a threshold to track items before they run dry." />}
          />
        </CardBody>
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit alert' : 'Add alert'}>
        <div className="grid-form">
          <label className="field field--full">
            <span className="field__label">Item</span>
            <select className="input" value={form.itemId} onChange={(event) => setForm((current) => ({ ...current, itemId: event.target.value }))}>
              <option value="">Choose item</option>
              {itemsQuery.data?.items?.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.sku} - {item.name}
                </option>
              ))}
            </select>
          </label>
          <Input label="Minimum Threshold" type="number" value={form.minimumThreshold} onChange={(event) => setForm((current) => ({ ...current, minimumThreshold: event.target.value }))} />
          <Input label="Optimal Restock Quantity" type="number" value={form.optimalRestockQuantity} onChange={(event) => setForm((current) => ({ ...current, optimalRestockQuantity: event.target.value }))} />
        </div>
        <div className="dialog__actions">
          <Button variant="ghost" type="button" onClick={() => setModalOpen(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={() => saveMutation.mutate(form)} disabled={saveMutation.isPending}>
            {saveMutation.isPending ? <Spinner size="sm" /> : 'Save'}
          </Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete alert"
        description={`Remove the alert for ${deleteTarget?.itemId?.name || 'this item'}?`}
        confirmLabel="Delete"
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
