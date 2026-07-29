import { Bell, Search } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

const titles = {
  dashboard: 'Dashboard',
  inventory: 'Inventory',
  warehouse: 'Warehouse',
  restock: 'Restock Alerts',
  payments: 'Payments',
  reports: 'Reports',
  suppliers: 'Suppliers',
};

export default function Topbar() {
  const location = useLocation();
  const role = useAuthStore((state) => state.role);
  const setRole = useAuthStore((state) => state.setRole);
  const segments = location.pathname.split('/').filter(Boolean);
  const title = titles[segments[0]] || 'Operations';

  return (
    <header className="topbar">
      <div>
        <div className="topbar__crumbs">Operations / {title}</div>
        <h1 className="topbar__title">{title}</h1>
      </div>

      <div className="topbar__search">
        <Search size={16} />
        <input placeholder="Search by SKU, invoice, batch, supplier" />
      </div>

      <div className="topbar__actions">
        <label className="role-switch">
          <span>Role</span>
          <select value={role} onChange={(event) => setRole(event.target.value)}>
            <option value="staff">Staff</option>
            <option value="manager">Manager</option>
            <option value="admin">Admin</option>
          </select>
        </label>
        <button type="button" className="icon-button">
          <Bell size={18} />
        </button>
        <div className="avatar">{role.slice(0, 1).toUpperCase()}</div>
      </div>
    </header>
  );
}
