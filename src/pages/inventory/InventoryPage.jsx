import { useMemo, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRightLeft, Clock3, Edit2, List, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { inventoryApi } from '../../api/inventoryApi';
import { restockApi } from '../../api/restockApi';
import {
  INVENTORY_STATUS_BADGE,
  INVENTORY_STATUS_LABELS,
  getInventoryStatus,
  groupInventoryByStatus,
} from '../../utils/inventoryStatus';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Table from '../../components/ui/Table';
import EmptyState from '../../components/ui/EmptyState';
import Spinner from '../../components/ui/Spinner';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { formatDateTime, formatNumber, timeFromNow } from '../../utils/formatters';
import { useAuthStore } from '../../store/authStore';
import { hasRole } from '../../utils/roleGuard';
import { Link } from 'react-router-dom';
import MovementDrawer from '../../components/inventory/MovementDrawer';
import { queryKeys } from '../../lib/queryKeys';
import { prefetchRoute } from '../../lib/navigationPrefetch';

const itemTemplate = {
  sku: '',
  name: '',
  description: '',
  category: '',
  unitOfMeasure: 'pcs',
};

const transitStatusOptions = [
  { value: '', label: 'All statuses' },
  { value: 'initiated', label: 'Initiated' },
  { value: 'in-transit', label: 'In transit' },
  { value: 'received', label: 'Received' },
  { value: 'completed', label: 'Completed' },
];

function getTransitActionLabel(status) {
  if (status === 'initiated') return 'Mark in transit';
  if (status === 'in-transit') return 'Mark received';
  if (status === 'received') return 'Complete shipment';
  return null;
}

// One stock-status section (In Stock / Out of Stock / Stock Discrepancy).
// Reuses the existing Table, Badge and EmptyState design-system components;
// communicates status via text + count, never color alone.
function StockStatusSection({ title, count, statusKey, rows, canManage, canAdmin, onAdjust, onEdit, onDelete, onHistory }) {
  const headingId = `stock-section-${statusKey.toLowerCase().replace('_', '-')}`;

  return (
    <section aria-labelledby={headingId} className="stock-section">
      <div className="stock-section__header">
        <h3 id={headingId} className="stock-section__title">{title}</h3>
        <Badge status={INVENTORY_STATUS_BADGE[statusKey]}>{count}</Badge>
      </div>
      <Table
        rowKey="_id"
        columns={[
          { key: 'sku', label: 'SKU', render: (row) => <span className="mono accent">{row.sku}</span> },
          { key: 'name', label: 'Item Name' },
          { key: 'category', label: 'Category', render: (row) => row.category || '-' },
          {
            key: 'stock',
            label: 'Stock Level',
            render: (row) => `${formatNumber(row.totalStock ?? 0)} units`,
          },
          {
            key: 'batches',
            label: 'Batches',
            render: (row) => formatNumber(row.related.length),
          },
          {
            key: 'status',
            label: 'Status',
            render: (row) => (
              <>
                <Badge status={INVENTORY_STATUS_BADGE[row.status]}>
                  {INVENTORY_STATUS_LABELS[row.status] || row.status}
                </Badge>
                {row.isLowStock ? <Badge status="low-stock">LOW STOCK</Badge> : null}
              </>
            ),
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
                {canManage ? (
                  <button
                    type="button"
                    className="icon-button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onAdjust(row);
                    }}
                    aria-label={`Adjust stock for ${row.name}`}
                  >
                    Adjust
                  </button>
                ) : null}
                <button
                  type="button"
                  className="icon-button icon-button--link"
                  onClick={(event) => {
                    event.stopPropagation();
                    onHistory(row);
                  }}
                  aria-label={`View movement history for ${row.name}`}
                >
                  History
                </button>
                {canManage ? (
                  <button
                    type="button"
                    className="icon-button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onEdit(row);
                    }}
                    aria-label={`Edit ${row.name}`}
                  >
                    <Edit2 size={16} />
                  </button>
                ) : null}
                {canAdmin ? (
                  <button
                    type="button"
                    className="icon-button danger"
                    onClick={() => onDelete(row)}
                    aria-label={`Deactivate ${row.name}`}
                  >
                    <Trash2 size={16} />
                  </button>
                ) : null}
              </div>
            ),
          },
        ]}
        rows={rows}
        empty={
          statusKey === 'IN_STOCK' ? (
            <EmptyState title="Nothing in stock" description="Restock an item or create the first SKU to bring stock online." />
          ) : (
            <EmptyState title={`No ${title.toLowerCase()} items`} description={`Every item currently has stock available, so this section is empty.`} />
          )
        }
      />
    </section>
  );
}

export default function InventoryPage() {
  const queryClient = useQueryClient();
  const role = useAuthStore((state) => state.role);
  const canManage = hasRole(role, ['admin', 'manager']);
  const canAdmin = hasRole(role, ['admin']);
  const [activeTab, setActiveTab] = useState('items');
  const [search, setSearch] = useState('');
  const [itemModal, setItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(itemTemplate);
  const [loggerItemId, setLoggerItemId] = useState('');
  const [loggerBatchId, setLoggerBatchId] = useState('');
  const [loggerStatus, setLoggerStatus] = useState('');
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustForm, setAdjustForm] = useState({ operation: 'INCREASE', amount: '1' });
  const [historyTarget, setHistoryTarget] = useState(null);

  const itemsQuery = useQuery({ queryKey: queryKeys.items({ limit: 20 }), queryFn: () => inventoryApi.items({ limit: 20 }) });
  const batchesQuery = useQuery({ queryKey: queryKeys.batches({ limit: 20 }), queryFn: () => inventoryApi.batches({ limit: 20 }) });
  // Per-item restock thresholds power the LOW STOCK badge. Fetched lazily on
  // the items tab and invalidated together with items after an adjust.
  const alertsQuery = useQuery({
    queryKey: queryKeys.restockAlerts,
    queryFn: () => restockApi.alerts(),
    enabled: activeTab === 'items',
  });
  const transitLogsQuery = useQuery({
    queryKey: queryKeys.transitLogs(loggerItemId, loggerBatchId, loggerStatus),
    queryFn: () =>
      inventoryApi.transitLogs({
        limit: 100,
        ...(loggerItemId ? { itemId: loggerItemId } : {}),
        ...(loggerBatchId ? { batchId: loggerBatchId } : {}),
        ...(loggerStatus ? { status: loggerStatus } : {}),
      }),
    refetchInterval: activeTab === 'logger' ? 10000 : false,
    enabled: activeTab === 'logger',
    placeholderData: keepPreviousData,
  });

  const items = itemsQuery.data?.items || [];
  const batches = batchesQuery.data?.batches || [];
  const transitLogs = transitLogsQuery.data?.logs || [];
  const itemOptions = useMemo(() => items.map((item) => ({ value: item._id, label: `${item.sku} - ${item.name}` })), [items]);
  const batchOptions = useMemo(
    () =>
      batches.map((batch) => ({
        value: batch._id,
        label: `${batch.batchCode}${batch.itemId?.sku ? ` · ${batch.itemId.sku}` : ''}`,
      })),
    [batches]
  );

  // itemId -> minimumThreshold from the existing restock-alert configuration.
  const thresholdLookup = useMemo(() => {
    const lookup = {};
    for (const alert of alertsQuery.data?.alerts || []) {
      const itemId = alert.itemId?._id || alert.itemId;
      const threshold = Number(alert.minimumThreshold);
      if (itemId && Number.isFinite(threshold)) {
        lookup[itemId] = threshold;
      }
    }
    return lookup;
  }, [alertsQuery.data]);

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
        const status = getInventoryStatus(item.totalStock);
        const minimumThreshold = thresholdLookup[item._id];
        // LOW STOCK is derived too: quantity is at/above zero but at or below
        // the item's configured restock threshold. Never stored.
        const isLowStock =
          status === 'IN_STOCK' &&
          Number.isFinite(minimumThreshold) &&
          item.totalStock <= minimumThreshold;
        return { ...item, related, status, minimumThreshold, isLowStock };
      });
  }, [batches, items, search, thresholdLookup]);

  // Sections are DERIVED from the authoritative quantity — no separate
  // in-stock/out-of-stock arrays are ever stored or synchronized.
  const inventoryGroups = useMemo(() => groupInventoryByStatus(rows), [rows]);

  const summary = useMemo(() => {
    const counts = itemsQuery.data?.statusCounts;
    return {
      total: counts?.total ?? rows.length,
      inStock: counts?.inStock ?? inventoryGroups.inStock.length,
      outOfStock: counts?.outOfStock ?? inventoryGroups.outOfStock.length,
      negativeStock: counts?.negativeStock ?? inventoryGroups.negativeStock.length,
    };
  }, [itemsQuery.data, inventoryGroups, rows]);

  const loggerStats = useMemo(() => {
    const totalQuantity = transitLogs.reduce((sum, log) => sum + Number(log.quantity || 0), 0);
    const inTransit = transitLogs.filter((log) => log.status === 'in-transit').length;
    const completed = transitLogs.filter((log) => ['received', 'completed'].includes(log.status)).length;
    return { totalQuantity, inTransit, completed };
  }, [transitLogs]);

  const advanceMutation = useMutation({
    mutationFn: ({ logId, note }) => inventoryApi.advanceTransitLog(logId, note ? { note } : {}),
    onSuccess: async () => {
      toast.success('Transit step updated');
      await queryClient.invalidateQueries({ queryKey: ['transit-logs'] });
      await queryClient.invalidateQueries({ queryKey: ['batch-transit-logs'] });
    },
    onError: (error) => toast.error(error?.response?.data?.error?.message || 'Unable to update transit status'),
  });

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

  // After the backend commits the new authoritative quantity, invalidating the
  // items query refetches it; status is then re-derived and the item's section
  // updates automatically — no manual move/reload required.
  const adjustMutation = useMutation({
    mutationFn: ({ id, ...payload }) => inventoryApi.adjustStock(id, payload),
    onSuccess: async (data, variables) => {
      toast.success(
        `${variables.operation === 'INCREASE' ? 'Added' : 'Removed'} ${variables.amount} units of ${data.item.name}`
      );
      setAdjustTarget(null);
      await queryClient.invalidateQueries({ queryKey: ['items'] });
      await queryClient.invalidateQueries({ queryKey: ['restock-alerts'] });
      // Keep any open movement-history drawer showing the committed audit trail.
      await queryClient.invalidateQueries({ queryKey: ['item-movements'] });
    },
    onError: (error) => toast.error(error?.response?.data?.error?.message || 'Unable to adjust stock'),
  });

  return (
    <div className="stack-lg">
      <Card>
        <CardHeader className="inventory-header">
          <div className="inventory-header__heading">
            <CardTitle>Inventory</CardTitle>
            <div className="inventory-tabs" role="tablist" aria-label="Inventory sections">
              <button
                type="button"
                className={`inventory-tab ${activeTab === 'items' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('items')}
                aria-pressed={activeTab === 'items'}
              >
                <List size={16} />
                Items
              </button>
              <button
                type="button"
                className={`inventory-tab ${activeTab === 'logger' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('logger')}
                aria-pressed={activeTab === 'logger'}
              >
                <Clock3 size={16} />
                Logger
              </button>
            </div>
          </div>
          {activeTab === 'items' ? (
            <div className="toolbar">
              <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search SKU, item, category" />
              {canManage ? (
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
          ) : (
            <div className="toolbar inventory-filters">
              <label className="field inventory-filter">
                <span className="field__label">Item</span>
                <select className="input" value={loggerItemId} onChange={(event) => setLoggerItemId(event.target.value)}>
                  <option value="">All items</option>
                  {itemOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field inventory-filter">
                <span className="field__label">Batch</span>
                <select className="input" value={loggerBatchId} onChange={(event) => setLoggerBatchId(event.target.value)}>
                  <option value="">All batches</option>
                  {batchOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field inventory-filter">
                <span className="field__label">Status</span>
                <select className="input" value={loggerStatus} onChange={(event) => setLoggerStatus(event.target.value)}>
                  {transitStatusOptions.map((option) => (
                    <option key={option.value || 'all'} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <div className="inventory-filter__actions">
                <Button variant="ghost" onClick={() => transitLogsQuery.refetch()}>
                  Refresh logger
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setLoggerItemId('');
                    setLoggerBatchId('');
                    setLoggerStatus('');
                  }}
                >
                  Clear
                </Button>
              </div>
            </div>
          )}
        </CardHeader>
        <CardBody>
          {activeTab === 'items' ? (
            <div className="stack-lg">
              <div className="detail-grid inventory-logger__summary" role="group" aria-label="Inventory summary">
                <div>
                  <span>Total SKUs</span>
                  <strong>{formatNumber(summary.total)}</strong>
                </div>
                <div>
                  <span>In Stock</span>
                  <strong>{formatNumber(summary.inStock)}</strong>
                </div>
                <div>
                  <span>Out of Stock</span>
                  <strong>{formatNumber(summary.outOfStock)}</strong>
                </div>
                <div>
                  <span>Stock Discrepancy</span>
                  <strong>{formatNumber(summary.negativeStock)}</strong>
                </div>
              </div>

              <StockStatusSection
                title={INVENTORY_STATUS_LABELS.IN_STOCK}
                count={inventoryGroups.inStock.length}
                statusKey="IN_STOCK"
                rows={inventoryGroups.inStock}
                canManage={canManage}
                canAdmin={canAdmin}
                onHistory={setHistoryTarget}
                onAdjust={(row) => {
                  setAdjustForm({ operation: 'INCREASE', amount: '1' });
                  setAdjustTarget(row);
                }}
                onEdit={(row) => {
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
                onDelete={setDeleteTarget}
              />
              <StockStatusSection
                title={INVENTORY_STATUS_LABELS.OUT_OF_STOCK}
                count={inventoryGroups.outOfStock.length}
                statusKey="OUT_OF_STOCK"
                rows={inventoryGroups.outOfStock}
                canManage={canManage}
                canAdmin={canAdmin}
                onHistory={setHistoryTarget}
                onAdjust={(row) => {
                  setAdjustForm({ operation: 'INCREASE', amount: '1' });
                  setAdjustTarget(row);
                }}
                onEdit={(row) => {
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
                onDelete={setDeleteTarget}
              />
              {inventoryGroups.negativeStock.length ? (
                <StockStatusSection
                  title={INVENTORY_STATUS_LABELS.NEGATIVE_STOCK}
                  count={inventoryGroups.negativeStock.length}
                  statusKey="NEGATIVE_STOCK"
                  rows={inventoryGroups.negativeStock}
                  canManage={canManage}
                  canAdmin={canAdmin}
                  onHistory={setHistoryTarget}
                  onAdjust={(row) => {
                    setAdjustForm({ operation: 'INCREASE', amount: '1' });
                    setAdjustTarget(row);
                  }}
                  onEdit={(row) => {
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
                  onDelete={setDeleteTarget}
                />
              ) : null}
            </div>
          ) : (
            <div className="inventory-logger stack-lg">
              <div className="detail-grid inventory-logger__summary">
                <div>
                  <span>Transit logs</span>
                  <strong>{formatNumber(transitLogs.length)}</strong>
                </div>
                <div>
                  <span>Active in transit</span>
                  <strong>{formatNumber(loggerStats.inTransit)}</strong>
                </div>
                <div>
                  <span>Units tracked</span>
                  <strong>{formatNumber(loggerStats.totalQuantity)}</strong>
                </div>
                <div>
                  <span>Completed</span>
                  <strong>{formatNumber(loggerStats.completed)}</strong>
                </div>
              </div>

              {transitLogs.length ? (
                <div className="inventory-logger__list">
                  {transitLogs.map((log) => {
                    const lastStep = log.timeline?.length ? log.timeline[log.timeline.length - 1] : null;
                    const progress = Math.max(0, Math.min(Number(log.progress || lastStep?.progress || 0), 100));
                    const sourceLabel = log.sourceBatchId?.batchCode || log.sourceLocation || 'Source pending';
                    const destinationLabel = log.destinationBatchId?.batchCode || log.destinationLocation || 'Destination pending';
                    const nextActionLabel = getTransitActionLabel(log.status);

                    return (
                      <article className="transit-log" key={log._id}>
                        <div className="transit-log__header">
                          <div className="transit-log__copy">
                            <div className="transit-log__title-row">
                              <h4>{log.itemId?.name || 'Material transit'}</h4>
                              <Badge status={log.status}>{log.status.replace('-', ' ').toUpperCase()}</Badge>
                            </div>
                            <p>{log.summary || `${sourceLabel} to ${destinationLabel}`}</p>
                          </div>
                          <div className="transit-log__meta">
                            <span className="mono accent">{log.itemId?.sku || 'SKU'}</span>
                            <span>{timeFromNow(log.createdAt)}</span>
                          </div>
                        </div>

                        <div className="transit-log__route">
                          <div>
                            <span>From</span>
                            <strong>{sourceLabel}</strong>
                          </div>
                          <ArrowRightLeft size={18} />
                          <div>
                            <span>To</span>
                            <strong>{destinationLabel}</strong>
                          </div>
                          <div>
                            <span>Qty</span>
                            <strong>{formatNumber(log.quantity)}</strong>
                          </div>
                        </div>

                        <div className="progress progress--muted transit-log__progress">
                          <div className="progress__fill" style={{ width: `${progress}%` }} />
                        </div>

                        <div className="transit-log__timeline">
                          {(log.timeline || []).map((step) => (
                            <div className="transit-log__step" key={`${log._id}-${step.label}-${step.progress}`}>
                              <div className="transit-log__step-dot" />
                              <div className="transit-log__step-copy">
                                <div className="transit-log__step-head">
                                  <strong>{step.label}</strong>
                                  <span>{step.progress}%</span>
                                </div>
                                <p>{step.note}</p>
                                <small>{formatDateTime(step.at)}</small>
                              </div>
                            </div>
                          ))}
                        </div>

                        {canManage && nextActionLabel ? (
                          <div className="transit-log__actions">
                            <Button
                              variant="ghost"
                              onClick={() =>
                                advanceMutation.mutate({
                                  logId: log._id,
                                  note: `${nextActionLabel} for ${log.itemId?.sku || log.batchId?.batchCode || 'shipment'}`,
                                })
                              }
                              disabled={advanceMutation.isPending}
                            >
                              {advanceMutation.isPending ? 'Updating...' : nextActionLabel}
                            </Button>
                          </div>
                        ) : null}
                      </article>
                    );
                  })}
                </div>
              ) : (
                <EmptyState title="No transit logs yet" description="Batch receipts and stock transfers will appear here as they move through the warehouse." />
              )}
            </div>
          )}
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

      <Modal
        open={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
        title={`Adjust stock — ${adjustTarget?.name || ''}`}
      >
        <div className="stack-lg">
          <p className="adjust-current">
            Current quantity: <strong>{formatNumber(adjustTarget?.totalStock ?? 0)} units</strong>
          </p>
          <div className="grid-form">
            <label className="field">
              <span className="field__label">Operation</span>
              <select
                className="input"
                value={adjustForm.operation}
                onChange={(event) => setAdjustForm((current) => ({ ...current, operation: event.target.value }))}
              >
                <option value="INCREASE">Increase (restock)</option>
                <option value="DECREASE">Decrease (consume)</option>
              </select>
            </label>
            <Input
              label="Amount (units)"
              type="number"
              min="1"
              step="1"
              value={adjustForm.amount}
              onChange={(event) => setAdjustForm((current) => ({ ...current, amount: event.target.value }))}
            />
          </div>
          <p className="adjust-hint">
            The backend validates the adjustment — decreases beyond available stock are rejected.
          </p>
        </div>
        <div className="dialog__actions">
          <Button variant="ghost" type="button" onClick={() => setAdjustTarget(null)}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() =>
              adjustMutation.mutate({
                id: adjustTarget._id,
                operation: adjustForm.operation,
                amount: Number(adjustForm.amount),
                source: 'manual-adjust',
              })
            }
            disabled={adjustMutation.isPending || !Number.isInteger(Number(adjustForm.amount)) || Number(adjustForm.amount) <= 0}
          >
            {adjustMutation.isPending ? <Spinner size="sm" /> : 'Apply adjustment'}
          </Button>
        </div>
      </Modal>

      <MovementDrawer item={historyTarget} onClose={() => setHistoryTarget(null)} />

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
