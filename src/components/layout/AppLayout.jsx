import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';

export default function AppLayout() {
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
