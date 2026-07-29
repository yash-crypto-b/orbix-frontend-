import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { QueryErrorResetBoundary } from '@tanstack/react-query';
import { AlertTriangle } from 'lucide-react';
import { useAuthStore } from './store/authStore';
import Spinner from './components/ui/Spinner';
import AppLayout from './components/layout/AppLayout';
import EmptyState from './components/ui/EmptyState';
import LandingPage from './pages/marketing/LandingPage';

const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'));
const DashboardPage = lazy(() => import('./pages/dashboard/DashboardPage'));
const InventoryPage = lazy(() => import('./pages/inventory/InventoryPage'));
const BatchDetailPage = lazy(() => import('./pages/inventory/BatchDetailPage'));
const WarehousePage = lazy(() => import('./pages/warehouse/WarehousePage'));
const SupplierPage = lazy(() => import('./pages/warehouse/SupplierPage'));
const SupplierDetailPage = lazy(() => import('./pages/warehouse/SupplierDetailPage'));
const RestockPage = lazy(() => import('./pages/restock/RestockPage'));
const PaymentsPage = lazy(() => import('./pages/payments/PaymentsPage'));
const ReportsPage = lazy(() => import('./pages/reports/ReportsPage'));

function RequireAuth({ children }) {
  const token = useAuthStore((state) => state.accessToken);
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return children;
}

function RequireRole({ allowed, children }) {
  const role = useAuthStore((state) => state.role);
  if (allowed.includes(role)) {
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
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              element={
                <RequireAuth>
                  <AppLayout />
                </RequireAuth>
              }
            >
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="inventory" element={<InventoryPage />} />
              <Route path="inventory/batch/:id" element={<BatchDetailPage />} />
              <Route path="warehouse" element={<WarehousePage />} />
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
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      )}
    </QueryErrorResetBoundary>
  );
}
