import { getActiveProjectId } from '../store/projectStore';
import { dashboardApi } from '../api/dashboardApi';
import { inventoryApi } from '../api/inventoryApi';
import { paymentApi } from '../api/paymentApi';
import { restockApi } from '../api/restockApi';
import { warehouseApi } from '../api/warehouseApi';
import { queryKeys } from './queryKeys';
import {
  loadAcceptInvitationPage,
  loadAuditLogsPage,
  loadBatchDetailPage,
  loadDashboardPage,
  loadEmailLogsPage,
  loadFifoQueuePage,
  loadInventoryBatchesPage,
  loadInventoryPage,
  loadInventoryReceivePage,
  loadInvitationAcceptedPage,
  loadInvitationPendingPage,
  loadLandingPage,
  loadLabelSheetPage,
  loadManageUsersPage,
  loadNotificationCenterPage,
  loadNotificationPreferencesPage,
  loadPaymentsPage,
  loadQRScannerPage,
  loadReportsPage,
  loadRestockPage,
  loadSupplierDetailPage,
  loadSupplierPage,
  loadSlotMapPage,
  loadUsedItemsPage,
  loadWarehousePage,
} from './pageModules';

const INITIAL_RECORD_LIMIT = 20;

const commonQueryTasks = [
  (queryClient) => prefetchQueryOnce(queryClient, {
    queryKey: queryKeys.summary(),
    queryFn: dashboardApi.summary,
  }),
  (queryClient) => prefetchQueryOnce(queryClient, {
    queryKey: queryKeys.batches({ limit: INITIAL_RECORD_LIMIT }),
    queryFn: () => inventoryApi.batches({ limit: INITIAL_RECORD_LIMIT }),
  }),
  (queryClient) => prefetchQueryOnce(queryClient, {
    queryKey: queryKeys.payments(),
    queryFn: () => paymentApi.payments(),
  }),
  (queryClient) => prefetchQueryOnce(queryClient, {
    queryKey: queryKeys.restockAlerts(),
    queryFn: () => restockApi.alerts(),
  }),
  (queryClient) => prefetchQueryOnce(queryClient, {
    queryKey: queryKeys.items({ limit: INITIAL_RECORD_LIMIT }),
    queryFn: () => inventoryApi.items({ limit: INITIAL_RECORD_LIMIT }),
  }),
];

const elevatedQueryTasks = [
  (queryClient) => prefetchQueryOnce(queryClient, {
    queryKey: queryKeys.suppliers({ limit: INITIAL_RECORD_LIMIT }),
    queryFn: () => warehouseApi.suppliers({ limit: INITIAL_RECORD_LIMIT }),
  }),
];

const elevatedModuleLoaders = [loadPaymentsPage, loadSupplierPage, loadSupplierDetailPage, loadBatchDetailPage];
const ownerModuleLoaders = [
  loadNotificationCenterPage,
  loadNotificationPreferencesPage,
  loadManageUsersPage,
  loadEmailLogsPage,
  loadAuditLogsPage,
  loadAcceptInvitationPage,
  loadInvitationPendingPage,
  loadInvitationAcceptedPage,
];

const publicModuleLoaders = [loadLandingPage];
const authenticatedModuleLoaders = [
  loadDashboardPage,
  loadInventoryPage,
  loadInventoryBatchesPage,
  loadInventoryReceivePage,
  loadQRScannerPage,
  loadFifoQueuePage,
  loadUsedItemsPage,
  loadLabelSheetPage,
  loadSlotMapPage,
  loadWarehousePage,
  loadRestockPage,
  loadReportsPage,
];

function getConnection() {
  if (typeof navigator === 'undefined') {
    return null;
  }

  return navigator.connection || navigator.mozConnection || navigator.webkitConnection || null;
}

function shouldPrefetch() {
  const connection = getConnection();
  return !connection?.saveData && connection?.effectiveType !== 'slow-2g' && connection?.effectiveType !== '2g';
}

function prefetchQueryOnce(queryClient, options) {
  if (!getActiveProjectId()) return Promise.resolve();
  const current = queryClient.getQueryState(options.queryKey);
  if (current?.dataUpdatedAt) {
    return Promise.resolve(current.data);
  }

  return queryClient.prefetchQuery(options);
}

const prefetchedRoutes = new Set();

function prefetchModuleOnce(loadModule) {
  if (prefetchedRoutes.has(loadModule)) {
    return;
  }

  prefetchedRoutes.add(loadModule);
  void loadModule();
}

function resolveRouteKey(path) {
  if (!path) {
    return null;
  }

  if (path.startsWith('/inventory/batch/')) {
    return '/inventory/batch/:id';
  }

  if (path.startsWith('/warehouse/suppliers/')) {
    return '/warehouse/suppliers/:id';
  }

  return path;
}

export function prefetchPublicShellAssets() {
  if (!shouldPrefetch()) {
    return;
  }

  for (const loadModule of publicModuleLoaders) {
    prefetchModuleOnce(loadModule);
  }
}

export function prefetchAuthenticatedShellAssets(role) {
  if (!shouldPrefetch()) {
    return;
  }

  for (const loadModule of authenticatedModuleLoaders) {
    prefetchModuleOnce(loadModule);
  }

  if (role === 'owner' || role === 'admin' || role === 'manager') {
    for (const loadModule of elevatedModuleLoaders) {
      prefetchModuleOnce(loadModule);
    }
  }

  if (role === 'owner' || role === 'admin') {
    for (const loadModule of ownerModuleLoaders) {
      prefetchModuleOnce(loadModule);
    }
  }
}

export async function prefetchShellData(queryClient, role) {
  const tasks = [...commonQueryTasks, ...(role === 'owner' || role === 'admin' || role === 'manager' ? elevatedQueryTasks : [])];
  await Promise.allSettled(tasks.map((task) => task(queryClient)));
}

const routeDataTasks = {
  '/dashboard': [
    (queryClient) => prefetchQueryOnce(queryClient, {
      queryKey: queryKeys.summary(),
      queryFn: dashboardApi.summary,
    }),
    (queryClient) => prefetchQueryOnce(queryClient, {
      queryKey: queryKeys.batches({ limit: INITIAL_RECORD_LIMIT }),
      queryFn: () => inventoryApi.batches({ limit: INITIAL_RECORD_LIMIT }),
    }),
    (queryClient) => prefetchQueryOnce(queryClient, {
      queryKey: queryKeys.payments(),
      queryFn: () => paymentApi.payments(),
    }),
  ],
  '/inventory': [
    (queryClient) => prefetchQueryOnce(queryClient, {
      queryKey: queryKeys.items({ limit: INITIAL_RECORD_LIMIT }),
      queryFn: () => inventoryApi.items({ limit: INITIAL_RECORD_LIMIT }),
    }),
    (queryClient) => prefetchQueryOnce(queryClient, {
      queryKey: queryKeys.batches({ limit: INITIAL_RECORD_LIMIT }),
      queryFn: () => inventoryApi.batches({ limit: INITIAL_RECORD_LIMIT }),
    }),
  ],
  '/warehouse': [
    (queryClient) => prefetchQueryOnce(queryClient, {
      queryKey: queryKeys.batches({ limit: INITIAL_RECORD_LIMIT }),
      queryFn: () => inventoryApi.batches({ limit: INITIAL_RECORD_LIMIT }),
    }),
  ],
  '/restock': [
    (queryClient) => prefetchQueryOnce(queryClient, {
      queryKey: queryKeys.restockAlerts(),
      queryFn: () => restockApi.alerts(),
    }),
    (queryClient) => prefetchQueryOnce(queryClient, {
      queryKey: queryKeys.items({ limit: INITIAL_RECORD_LIMIT }),
      queryFn: () => inventoryApi.items({ limit: INITIAL_RECORD_LIMIT }),
    }),
  ],
  '/payments': [
    (queryClient) => prefetchQueryOnce(queryClient, {
      queryKey: queryKeys.payments(),
      queryFn: () => paymentApi.payments(),
    }),
    (queryClient) => prefetchQueryOnce(queryClient, {
      queryKey: queryKeys.suppliers({ limit: INITIAL_RECORD_LIMIT }),
      queryFn: () => warehouseApi.suppliers({ limit: INITIAL_RECORD_LIMIT }),
    }),
  ],
  '/reports': [
    (queryClient) => prefetchQueryOnce(queryClient, {
      queryKey: queryKeys.summary(),
      queryFn: dashboardApi.summary,
    }),
    (queryClient) => prefetchQueryOnce(queryClient, {
      queryKey: queryKeys.batches({ limit: INITIAL_RECORD_LIMIT }),
      queryFn: () => inventoryApi.batches({ limit: INITIAL_RECORD_LIMIT }),
    }),
    (queryClient) => prefetchQueryOnce(queryClient, {
      queryKey: queryKeys.payments(),
      queryFn: () => paymentApi.payments(),
    }),
  ],
  '/warehouse/suppliers': [
    (queryClient) => prefetchQueryOnce(queryClient, {
      queryKey: queryKeys.suppliers({ limit: INITIAL_RECORD_LIMIT }),
      queryFn: () => warehouseApi.suppliers({ limit: INITIAL_RECORD_LIMIT }),
    }),
  ],
};

const routeModuleLoaders = {
  '/dashboard': loadDashboardPage,
  '/inventory': loadInventoryPage,
  '/inventory/batches': loadInventoryBatchesPage,
  '/inventory/receive': loadInventoryReceivePage,
  '/inventory/scan': loadQRScannerPage,
  '/inventory/fifo': loadFifoQueuePage,
  '/inventory/used': loadUsedItemsPage,
  '/inventory/labels': loadLabelSheetPage,
  '/warehouse/map': loadSlotMapPage,
  '/warehouse': loadWarehousePage,
  '/restock': loadRestockPage,
  '/payments': loadPaymentsPage,
  '/reports': loadReportsPage,
  '/warehouse/suppliers': loadSupplierPage,
  '/warehouse/suppliers/:id': loadSupplierDetailPage,
  '/inventory/batch/:id': loadBatchDetailPage,
  '/notifications': loadNotificationCenterPage,
  '/notification-preferences': loadNotificationPreferencesPage,
  '/admin/users': loadManageUsersPage,
  '/admin/email-logs': loadEmailLogsPage,
  '/admin/audit-logs': loadAuditLogsPage,
  '/invitation/accept': loadAcceptInvitationPage,
  '/invitation/pending': loadInvitationPendingPage,
  '/invitation/accepted': loadInvitationAcceptedPage,
};

export function prefetchRouteAssets(role, path) {
  if (!shouldPrefetch()) {
    return;
  }

  const loadModule = routeModuleLoaders[resolveRouteKey(path)];
  if (loadModule) {
    prefetchModuleOnce(loadModule);
  }

  void role;
}

export function prefetchRouteData(queryClient, role, path) {
  const tasks = routeDataTasks[resolveRouteKey(path)];
  if (!tasks) {
    return Promise.resolve();
  }

  return Promise.allSettled(tasks.map((task) => task(queryClient)));
}

export function prefetchRoute(queryClient, role, path) {
  prefetchRouteAssets(role, path);
  return prefetchRouteData(queryClient, role, path);
}
