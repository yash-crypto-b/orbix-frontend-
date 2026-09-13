import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { warehouseApi } from '../../api/warehouseApi';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import Table from '../../components/ui/Table';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import Spinner from '../../components/ui/Spinner';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import EmptyState from '../../components/ui/EmptyState';
import Badge from '../../components/ui/Badge';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { hasRole } from '../../utils/roleGuard';
import { queryKeys } from '../../lib/queryKeys';
import { prefetchRoute } from '../../lib/navigationPrefetch';

const supplierTemplate = {
  name: '',
  contactPerson: '',
  email: '',
  phone: '',
  address: { street: '', city: '', state: '', country: '', zipCode: '' },
};

export default function SupplierPage() {
  const queryClient = useQueryClient();
  const role = useAuthStore((state) => state.role);
  const canManage = hasRole(role, ['admin', 'manager']);
  const canAdmin = hasRole(role, ['admin']);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(supplierTemplate);

  const query = useQuery({
    queryKey: queryKeys.suppliers({ limit: 200, search }),
    queryFn: () => warehouseApi.suppliers({ limit: 200, search }),
    placeholderData: keepPreviousData,
  });

  const saveMutation = useMutation({
    mutationFn: async (payload) => (editing ? warehouseApi.updateSupplier(editing._id, payload) : warehouseApi.createSupplier(payload)),
    onSuccess: async () => {
      toast.success(editing ? 'Supplier updated' : 'Supplier created');
      setModalOpen(false);
      setEditing(null);
      setForm(supplierTemplate);
      await queryClient.invalidateQueries({ queryKey: ['suppliers'] });
    },
    onError: (error) => toast.error(error?.response?.data?.error?.message || 'Unable to save supplier'),
  });

  const deleteMutation = useMutation({
    mutationFn: warehouseApi.deleteSupplier,
    onSuccess: async () => {
      toast.success('Supplier deactivated');
      setDeleteTarget(null);
      await queryClient.invalidateQueries({ queryKey: ['suppliers'] });
    },
    onError: (error) => toast.error(error?.response?.data?.error?.message || 'Unable to deactivate supplier'),
  });

  const suppliers = query.data?.suppliers || [];

  if (query.isLoading) {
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
          <CardTitle>Suppliers</CardTitle>
          <div className="toolbar">
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search suppliers" />
            {canManage ? (
              <Button
                onClick={() => {
                  setEditing(null);
                  setForm(supplierTemplate);
                  setModalOpen(true);
                }}
              >
                <Plus size={16} />
                Add Supplier
              </Button>
            ) : null}
          </div>
        </CardHeader>
        <CardBody>
          <Table
            rowKey="_id"
            columns={[
              { key: 'name', label: 'Supplier Name' },
              { key: 'contactPerson', label: 'Contact Person', render: (row) => row.contactPerson || '-' },
              { key: 'email', label: 'Email', render: (row) => row.email || '-' },
              { key: 'phone', label: 'Phone', render: (row) => row.phone || '-' },
              { key: 'city', label: 'City', render: (row) => row.address?.city || '-' },
              { key: 'active', label: 'Status', render: () => <Badge status="active">ACTIVE</Badge> },
              {
                key: 'actions',
                label: 'Actions',
                render: (row) => (
                  <div className="row-actions">
                    <Link
                      className="icon-button icon-button--link"
                      to={`/warehouse/suppliers/${row._id}`}
                      onMouseEnter={() => prefetchRoute(queryClient, role, `/warehouse/suppliers/${row._id}`)}
                      onFocus={() => prefetchRoute(queryClient, role, `/warehouse/suppliers/${row._id}`)}
                    >
                      View
                    </Link>
                    {canManage ? (
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => {
                          setEditing(row);
                          setForm({
                            name: row.name || '',
                            contactPerson: row.contactPerson || '',
                            email: row.email || '',
                            phone: row.phone || '',
                            address: row.address || { street: '', city: '', state: '', country: '', zipCode: '' },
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
            rows={suppliers}
            empty={<EmptyState title="No suppliers" description="Start by adding a vendor profile." />}
          />
        </CardBody>
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit supplier' : 'Add supplier'}>
        <div className="grid-form">
          <Input label="Name" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
          <Input label="Contact Person" value={form.contactPerson} onChange={(event) => setForm((current) => ({ ...current, contactPerson: event.target.value }))} />
          <Input label="Email" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} />
          <Input label="Phone" value={form.phone} onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))} />
          <Input label="City" value={form.address.city} onChange={(event) => setForm((current) => ({ ...current, address: { ...current.address, city: event.target.value } }))} />
          <Input label="State" value={form.address.state} onChange={(event) => setForm((current) => ({ ...current, address: { ...current.address, state: event.target.value } }))} />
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
        title="Deactivate supplier"
        description={`This will deactivate ${deleteTarget?.name || 'the supplier'} without deleting its history.`}
        confirmLabel="Deactivate"
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
