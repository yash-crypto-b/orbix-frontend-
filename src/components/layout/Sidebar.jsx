import { useMemo } from 'react';
import { NavLink } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Boxes, LayoutDashboard, RefreshCw, Receipt, Warehouse, BarChart3, LogOut, Users, Mail, BellRing, ShieldCheck, FileClock, PackagePlus, ScanLine, Layers, Archive, Tags, MapPinned } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { hasRole } from '../../utils/roleGuard';
import { prefetchRoute } from '../../lib/navigationPrefetch';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/inventory', label: 'Inventory', icon: Boxes },
  { to: '/inventory/batches', label: 'Batches', icon: Boxes },
  { to: '/inventory/receive', label: 'Receive Stock', icon: PackagePlus, roles: ['admin', 'manager'] },
  { to: '/inventory/scan', label: 'Scan QR', icon: ScanLine },
  { to: '/inventory/fifo', label: 'FIFO Queue', icon: Layers },
  { to: '/inventory/used', label: 'Used Items', icon: Archive },
  { to: '/inventory/labels', label: 'Label Sheets', icon: Tags, roles: ['admin', 'manager'] },
  { to: '/warehouse', label: 'Warehouse', icon: Warehouse },
  { to: '/warehouse/map', label: 'Slot Map', icon: MapPinned },
  { to: '/restock', label: 'Restock Alerts', icon: RefreshCw },
  { to: '/payments', label: 'Payments', icon: Receipt },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/warehouse/suppliers', label: 'Suppliers', icon: Users, roles: ['admin', 'manager'] },
  { to: '/notifications', label: 'Notifications', icon: BellRing },
  { to: '/notification-preferences', label: 'Preferences', icon: ShieldCheck },
  { to: '/admin/users', label: 'Users', icon: Users, roles: ['owner', 'admin', 'manager'] },
  { to: '/admin/email-logs', label: 'Email Logs', icon: Mail, roles: ['owner', 'admin', 'manager'] },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: FileClock, roles: ['owner', 'admin'] },
];

export default function Sidebar() {
  const queryClient = useQueryClient();
  const role = useAuthStore((state) => state.role);
  const logout = useAuthStore((state) => state.logout);
  const visibleItems = useMemo(
    () => navItems.filter((item) => hasRole(role, item.roles || [])),
    [role]
  );

  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <div className="sidebar__mark">Y</div>
        <div>
          <div className="sidebar__title">Orbix</div>
          <div className="sidebar__subtitle">Inventory Ops</div>
        </div>
      </div>

      <nav className="sidebar__nav">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `sidebar__link ${isActive ? 'is-active' : ''}`}
              onMouseEnter={() => prefetchRoute(queryClient, role, item.to)}
              onFocus={() => prefetchRoute(queryClient, role, item.to)}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <section className="sidebar__contact" aria-label="Contact us">
        <div className="sidebar__contact-copy">
          <span className="sidebar__eyebrow">Contact us</span>
          <strong>Need a hand?</strong>
          <p>Reach the support team for setup help, bugs, or account questions.</p>
        </div>
        <a className="sidebar__contact-link" href="mailto:orbixsupport@gmail.com">
          <Mail size={16} />
          <span>orbixsupport@gmail.com</span>
        </a>
      </section>

      <button type="button" className="sidebar__logout" onClick={logout}>
        <LogOut size={18} />
        <span>Log out</span>
      </button>
    </aside>
  );
}
