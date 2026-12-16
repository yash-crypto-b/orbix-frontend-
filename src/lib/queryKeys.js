import { getActiveProjectId } from '../store/projectStore';

// Every operational query key is namespaced under ['projects', projectId, ...]
// so switching the active project produces fresh keys — no stale cross-project
// data can ever be served (spec TEST 3). The projectId is embedded at
// query-creation time from the active project store; the BACKEND still
// verifies access per request, these keys only control the cache.
const projectKey = (...parts) => {
  const projectId = getActiveProjectId();
  return projectId ? ['projects', projectId, ...parts] : parts;
};

// Realtime/cache helpers must recognise the project-namespaced shape produced
// by projectKey(): ['projects', projectId, <entity>, ...]. Checking key[0]
// alone silently matches NOTHING once an active project exists, which is how
// live inventory updates stopped reaching the cache.
export const isEntityQuery = (entity) => (query) => {
  const key = query?.queryKey;
  if (!Array.isArray(key)) return false;
  return key[0] === entity || (key[0] === 'projects' && key[2] === entity);
};

export const queryKeys = {
  summary: () => projectKey('summary'),
  // Contractor-wide financial reporting spans projects, so it is intentionally
  // NOT namespaced by the active project.
  financialDashboard: () => ['contractor-financial-dashboard'],
  // Customer portal: always scoped to the ACTIVE project.
  customerDashboard: () => projectKey('customer-dashboard'),
  items: (params = {}) => projectKey('items', params),
  batches: (params = {}) => projectKey('batches', params),
  payments: () => projectKey('payments'),
  restockAlerts: () => projectKey('restock-alerts'),
  me: ['me'],
  suppliers: (params = {}) => projectKey('suppliers', params),
  notifications: (params = {}) => projectKey('notifications', params),
  notificationPreferences: (params = {}) => ['notification-preferences', params],
  notificationActivity: (params = {}) => projectKey('notification-activity', params),
  adminUsers: (params = {}) => projectKey('admin-users', params),
  auditLogs: (params = {}) => projectKey('audit-logs', params),
  emailLogs: (params = {}) => projectKey('email-logs', params),
  roles: ['roles'],
  batch: (id) => projectKey('batch', id),
  supplier: (id) => projectKey('supplier', id),
  batchTransitLogs: (id) => projectKey('batch-transit-logs', id),
  itemBatches: (id) => projectKey('item-batches', id),
  itemMovements: (id) => projectKey('item-movements', id),
  supplierBatches: (id) => projectKey('supplier-batches', id),
  supplierPayments: (id) => projectKey('supplier-payments', id),
  transitLogs: (itemId, batchId, status) => projectKey('transit-logs', itemId || '', batchId || '', status || ''),
  // ORBIX smart inventory module
  inventoryBatches: (params = {}) => projectKey('inventory-batches', params),
  inventoryBatch: (identifier) => projectKey('inventory-batch', identifier),
  inventoryStats: () => projectKey('inventory-stats'),
  fifoQueue: (itemId = '') => projectKey('fifo-queue', itemId),
  usedItems: (params = {}) => projectKey('used-items', params),
  batchTransactions: (identifier) => projectKey('batch-transactions', identifier),
  batchQR: (identifier) => projectKey('batch-qr', identifier),
  slots: (params = {}) => projectKey('slots', params),
  fifoPreview: (itemId, quantity) => projectKey('fifo-preview', itemId || '', quantity),
  // Projects workspace
  projects: ['projects-list'],
  project: (id) => ['projects-list', id],
  projectUsers: (id) => projectKey('project-users', id),
};

// Invalidate every cached variant of an entity regardless of project
// namespacing. Mutations must use this instead of a bare ['entity'] prefix:
// once a project is active the real key is ['projects', id, entity, params],
// so the bare prefix matches nothing and the UI keeps stale data.
export const invalidateEntity = (queryClient, entity) =>
  queryClient.invalidateQueries({ predicate: isEntityQuery(entity) });
