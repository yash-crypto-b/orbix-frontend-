import { NavLink } from 'react-router-dom';
import { Boxes, LayoutDashboard, Package, RefreshCw, Receipt, Warehouse, BarChart3, LogOut, Users } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { hasRole } from '../../utils/roleGuard';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/inventory', label: 'Inventory', icon: Boxes },
  { to: '/warehouse', label: 'Warehouse', icon: Warehouse },
  { to: '/restock', label: 'Restock Alerts', icon: RefreshCw },
  { to: '/payments', label: 'Payments', icon: Receipt },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/warehouse/suppliers', label: 'Suppliers', icon: Users, roles: ['admin', 'manager'] },
];

export default function Sidebar() {
  const role = useAuthStore((state) => state.role);
  const logout = useAuthStore((state) => state.logout);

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
        {navItems.filter((item) => hasRole(role, item.roles || [])).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => `sidebar__link ${isActive ? 'is-active' : ''}`}>
              <Icon size={18} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <button type="button" className="sidebar__logout" onClick={logout}>
        <LogOut size={18} />
        <span>Log out</span>
      </button>
    </aside>
  );
}
