import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Plus, Trash2, Edit2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { paymentApi } from '../../api/paymentApi';
import { warehouseApi } from '../../api/warehouseApi';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import Table from '../../components/ui/Table';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import EmptyState from '../../components/ui/EmptyState';
import { daysUntil, formatCurrency, formatDate } from '../../utils/formatters';
import { useAuthStore } from '../../store/authStore';
import { hasRole } from '../../utils/roleGuard';
import { queryKeys } from '../../lib/queryKeys';

export default function PaymentsPage() {
  const queryClient = useQueryClient();
  const role = useAuthStore((state) => state.role);
  const canManage = hasRole(role, ['admin', 'manager']);
  const canAdmin = hasRole(role, ['admin']);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({ supplierId: '', invoiceNumber: '', amount: '', dueDate: '', notes: '' });

  const paymentsQuery = useQuery({ queryKey: queryKeys.payments(), queryFn: () => paymentApi.payments() });
  const suppliersQuery = useQuery({
    queryKey: queryKeys.suppliers({ limit: 200 }),
    queryFn: () => warehouseApi.suppliers({ limit: 200 }),
  });

  const saveMutation = useMutation({
    mutationFn: async (payload) => (editing ? paymentApi.updatePayment(editing._id, payload) : paymentApi.createPayment(payload)),
    onSuccess: (savedPayment) => {
      queryClient.setQueryData(queryKeys.payments(), (current) => {
        if (!current?.payments) {
          return current;
        }

        if (editing) {
          return {
            ...current,
            payments: current.payments.map((payment) => (payment._id === editing._id ? { ...payment, ...savedPayment } : payment)),
          };
        }

        return {
          ...current,
          payments: [savedPayment, ...current.payments],
        };
      });
      toast.success(editing ? 'Payment updated' : 'Payment created');
      setModalOpen(false);
      setEditing(null);
      setForm({ supplierId: '', invoiceNumber: '', amount: '', dueDate: '', notes: '' });
    },
    onError: (error) => toast.error(error?.response?.data?.error?.message || 'Unable to save payment'),
  });

  const markPaidMutation = useMutation({
    mutationFn: ({ id, payload }) => paymentApi.updatePayment(id, payload),
    onSuccess: (updatedPayment) => {
      queryClient.setQueryData(queryKeys.payments(), (current) => {
        if (!current?.payments) {
          return current;
        }

        return {
          ...current,
          payments: current.payments.map((payment) => (payment._id === updatedPayment._id ? { ...payment, ...updatedPayment } : payment)),
        };
      });
      toast.success('Payment marked as paid');
    },
    onError: (error) => toast.error(error?.response?.data?.error?.message || 'Unable to update payment'),
  });

  const deleteMutation = useMutation({
    mutationFn: paymentApi.deletePayment,
    onSuccess: () => {
      queryClient.setQueryData(queryKeys.payments(), (current) => {
        if (!current?.payments) {
          return current;
        }

        return {
          ...current,
          payments: current.payments.filter((payment) => payment._id !== deleteTarget?._id),
        };
      });
      toast.success('Payment removed');
      setDeleteTarget(null);
    },
    onError: (error) => toast.error(error?.response?.data?.error?.message || 'Unable to remove payment'),
  });

  const payments = paymentsQuery.data?.payments || [];
  const kpis = {
    pending: payments.filter((payment) => payment.status === 'pending'),
    overdue: payments.filter((payment) => payment.status === 'overdue'),
    paid: payments.filter((payment) => payment.status === 'paid'),
    cancelled: payments.filter((payment) => payment.status === 'cancelled'),
  };

  if (paymentsQuery.isLoading || suppliersQuery.isLoading) {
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
          <CardTitle>Payments</CardTitle>
          {canManage ? (
            <Button
              onClick={() => {
                setEditing(null);
                setForm({ supplierId: '', invoiceNumber: '', amount: '', dueDate: '', notes: '' });
                setModalOpen(true);
              }}
            >
              <Plus size={16} />
              Add Payment
            </Button>
          ) : null}
        </CardHeader>
        <CardBody>
          <div className="kpi-strip kpi-strip--payments">
            <div><span>Pending</span><strong>{kpis.pending.length}</strong></div>
            <div><span>Overdue</span><strong className="text-danger">{kpis.overdue.length}</strong></div>
            <div><span>Paid</span><strong className="text-success">{kpis.paid.length}</strong></div>
            <div><span>Cancelled</span><strong>{kpis.cancelled.length}</strong></div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Payment reminders</CardTitle>
        </CardHeader>
        <CardBody>
          <Table
            rowKey="_id"
            columns={[
              { key: 'invoice', label: 'Invoice #', render: (row) => <span className="mono accent">{row.invoiceNumber}</span> },
              { key: 'supplier', label: 'Supplier', render: (row) => row.supplierId?.name || '-' },
              { key: 'amount', label: 'Amount', render: (row) => formatCurrency(row.amount) },
              { key: 'due', label: 'Due Date', render: (row) => formatDate(row.dueDate) },
              { key: 'status', label: 'Status', render: (row) => <Badge status={row.status}>{row.status}</Badge> },
              {
                key: 'days',
                label: 'Days Until Due',
                render: (row) => {
                  const days = daysUntil(row.dueDate);
                  return days == null ? '-' : `${days} day${Math.abs(days) === 1 ? '' : 's'}`;
                },
              },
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
                            supplierId: row.supplierId?._id || row.supplierId,
                            invoiceNumber: row.invoiceNumber,
                            amount: row.amount,
                            dueDate: row.dueDate?.slice(0, 10) || '',
                            notes: row.notes || '',
                          });
                          setModalOpen(true);
                        }}
                      >
                        <Edit2 size={16} />
                      </button>
                    ) : null}
                    {canManage && row.status !== 'paid' ? (
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => markPaidMutation.mutate({ id: row._id, payload: { status: 'paid' } })}
                        title="Mark paid"
                      >
                        <Check size={16} />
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
            rows={payments}
            empty={<EmptyState title="No payments" description="Track supplier dues and cash outflow here." />}
          />
        </CardBody>
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit payment' : 'Add payment'}>
        <div className="grid-form">
          <label className="field field--full">
            <span className="field__label">Supplier</span>
            <select className="input" value={form.supplierId} onChange={(event) => setForm((current) => ({ ...current, supplierId: event.target.value }))}>
              <option value="">Choose supplier</option>
              {suppliersQuery.data?.suppliers?.map((supplier) => (
                <option key={supplier._id} value={supplier._id}>
                  {supplier.name}
                </option>
              ))}
            </select>
          </label>
          <Input label="Invoice Number" value={form.invoiceNumber} onChange={(event) => setForm((current) => ({ ...current, invoiceNumber: event.target.value }))} />
          <Input label="Amount" type="number" value={form.amount} onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))} />
          <Input label="Due Date" type="date" value={form.dueDate} onChange={(event) => setForm((current) => ({ ...current, dueDate: event.target.value }))} />
          <label className="field field--full">
            <span className="field__label">Notes</span>
            <textarea className="input input--textarea" rows={4} value={form.notes} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} />
          </label>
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
        title="Delete payment reminder"
        description={`Delete invoice ${deleteTarget?.invoiceNumber || 'this reminder'}?`}
        confirmLabel="Delete"
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
