import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { QueryErrorResetBoundary } from '@tanstack/react-query';
import { AlertTriangle } from 'lucide-react';
import { useAuthStore } from './store/authStore';
import { hasRole } from './utils/roleGuard';
import Spinner from './components/ui/Spinner';
import AppLayout from './components/layout/AppLayout';
import EmptyState from './components/ui/EmptyState';
import {
  loadAcceptInvitationPage,
  loadAuditLogsPage,
  loadBatchDetailPage,
  loadDashboardPage,
  loadEmailLogsPage,
  loadFifoQueuePage,
  loadFinancialDashboardPage,
  loadCustomerDashboardPage,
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
  loadSlotMapPage,
  loadSupplierDetailPage,
  loadSupplierPage,
  loadUsedItemsPage,
  loadWarehousePage,
  loadProjectsPage,
} from './lib/pageModules';

const LandingPage = lazy(loadLandingPage);
const DashboardPage = lazy(loadDashboardPage);
const InventoryPage = lazy(loadInventoryPage);
const InventoryBatchesPage = lazy(loadInventoryBatchesPage);
const InventoryReceivePage = lazy(loadInventoryReceivePage);
const QRScannerPage = lazy(loadQRScannerPage);
const FifoQueuePage = lazy(loadFifoQueuePage);
const UsedItemsPage = lazy(loadUsedItemsPage);
const LabelSheetPage = lazy(loadLabelSheetPage);
const BatchDetailPage = lazy(loadBatchDetailPage);
const WarehousePage = lazy(loadWarehousePage);
const SupplierPage = lazy(loadSupplierPage);
const SlotMapPage = lazy(loadSlotMapPage);
const SupplierDetailPage = lazy(loadSupplierDetailPage);
const RestockPage = lazy(loadRestockPage);
const PaymentsPage = lazy(loadPaymentsPage);
const ReportsPage = lazy(loadReportsPage);
const NotificationCenterPage = lazy(loadNotificationCenterPage);
const NotificationPreferencesPage = lazy(loadNotificationPreferencesPage);
const ManageUsersPage = lazy(loadManageUsersPage);
const EmailLogsPage = lazy(loadEmailLogsPage);
const AuditLogsPage = lazy(loadAuditLogsPage);
const ContractorFinancialDashboardPage = lazy(loadFinancialDashboardPage);
const CustomerDashboardPage = lazy(loadCustomerDashboardPage);
const AcceptInvitationPage = lazy(loadAcceptInvitationPage);
const InvitationPendingPage = lazy(loadInvitationPendingPage);
const InvitationAcceptedPage = lazy(loadInvitationAcceptedPage);
const ProjectsPage = lazy(loadProjectsPage);

function RequireAuth({ children }) {
  const token = useAuthStore((state) => state.accessToken);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const location = useLocation();

  if (!hasHydrated) {
    return <PageLoader />;
  }

  if (!token) {
    return <Navigate to="/" replace state={{ from: location.pathname }} />;
  }

  return children;
}

function RequireRole({ allowed, children }) {
  const role = useAuthStore((state) => state.role);
  if (hasRole(role, allowed)) {
    return children;
  }

  return (
    <div className="app-shell app-shell--plain">
      <EmptyState
        icon={<AlertTriangle size={28} />}
        title="Access restricted"
        description="Your current role cannot open this area."
      />
    </div>
  );
}

function PageLoader() {
  return (
    <div className="page-loader">
      <Spinner size="lg" />
    </div>
  );
}

function NotFound() {
  return (
    <div className="app-shell app-shell--plain">
      <EmptyState
        icon={<AlertTriangle size={28} />}
        title="Page not found"
        description="That route is not wired yet. Use the sidebar to continue."
      />
    </div>
  );
}

export default function App() {
  return (
    <QueryErrorResetBoundary>
      {() => (
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<Navigate to="/" replace />} />
            <Route
              element={
                <RequireAuth>
                  <AppLayout />
                </RequireAuth>
              }
            >
              <Route path="dashboard" element={<DashboardPage />} />
              {/* Contractor-wide money view: sums projects + payments + losses
                  for the signed-in contractor, not the active project. */}
              <Route
                path="financials"
                element={
                  <RequireRole allowed={['contractor']}>
                    <ContractorFinancialDashboardPage />
                  </RequireRole>
                }
              />
              {/* Customer portal. Project membership is enforced by the API; the
                  page only ever reads the active, verified project. */}
              <Route path="portal" element={<CustomerDashboardPage />} />
              <Route path="inventory" element={<InventoryPage />} />
              <Route path="inventory/batches" element={<InventoryBatchesPage />} />
              <Route path="inventory/receive" element={<InventoryReceivePage />} />
              <Route path="inventory/scan" element={<QRScannerPage />} />
              <Route path="inventory/fifo" element={<FifoQueuePage />} />
              <Route path="inventory/used" element={<UsedItemsPage />} />
              <Route path="inventory/labels" element={<LabelSheetPage />} />
              <Route path="inventory/batch/:id" element={<BatchDetailPage />} />
              <Route path="warehouse" element={<WarehousePage />} />
              <Route path="warehouse/map" element={<SlotMapPage />} />
              <Route
                path="warehouse/suppliers"
                element={
                  <RequireRole allowed={['admin', 'manager']}>
                    <SupplierPage />
                  </RequireRole>
                }
              />
              <Route
                path="warehouse/suppliers/:id"
                element={
                  <RequireRole allowed={['admin', 'manager']}>
                    <SupplierDetailPage />
                  </RequireRole>
                }
              />
              <Route path="restock" element={<RestockPage />} />
              <Route
                path="payments"
                element={
                  <RequireRole allowed={['admin', 'manager']}>
                    <PaymentsPage />
                  </RequireRole>
                }
              />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="notifications" element={<NotificationCenterPage />} />
              <Route path="notification-preferences" element={<NotificationPreferencesPage />} />
              <Route path="admin/users" element={<ManageUsersPage />} />
              <Route path="admin/email-logs" element={<EmailLogsPage />} />
              {/* Projects workspace: contractors create/switch; customers pick
                  their assigned site (or land here when unassigned). */}
              <Route path="projects" element={<ProjectsPage />} />
              <Route path="admin/audit-logs" element={<AuditLogsPage />} />
            </Route>
            <Route path="/invitation/accept" element={<AcceptInvitationPage />} />
            <Route path="/invitation/pending" element={<InvitationPendingPage />} />
            <Route path="/invitation/accepted" element={<InvitationAcceptedPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      )}
    </QueryErrorResetBoundary>
  );
}
