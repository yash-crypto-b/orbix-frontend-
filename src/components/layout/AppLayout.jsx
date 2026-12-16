import { useProjectStore } from '../../store/projectStore';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import useInventoryRealtime from '../../hooks/useInventoryRealtime';
import useRestockAlertsRealtime from '../../hooks/useRestockAlertsRealtime';

export default function AppLayout() {
  const location = useLocation();
  // Pushes items-table changes from Supabase Realtime into the TanStack Query
  // cache, so inventory sections update instantly for every signed-in user.
  useInventoryRealtime();
  // Same for restock alerts: the cron monitor flips isTriggered on its own
  // schedule, so realtime is what makes triggered alerts appear instantly.
  useRestockAlertsRealtime();

  const activeProject = useProjectStore((state) => state.activeProject);
  const hasHydrated = useProjectStore((state) => state.hasHydrated);
  if (!hasHydrated) return null;
  if (location.pathname !== '/projects' && (!activeProject || activeProject.status === 'archived')) return <Navigate to="/projects" replace />;

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="app-shell__main">
        <Topbar />
        <section className="app-content">
          <Outlet />
        </section>
      </main>
    </div>
  );
}
