import { useMemo, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Boxes, LayoutDashboard, RefreshCw, Receipt, Warehouse, BarChart3, LogOut, Users, Mail, BellRing, ShieldCheck, FileClock, PackagePlus, ScanLine, Layers, Archive, Tags, MapPinned, ChevronDown, FolderKanban, Plus, FolderOpen, Building2, Wallet } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useProjectStore } from '../../store/projectStore';
import { isContractorRole } from '../../lib/loginFlow';
import { hasRole } from '../../utils/roleGuard';
import { prefetchRoute } from '../../lib/navigationPrefetch';
import { projectApi } from '../../api/projectApi';
import { queryKeys } from '../../lib/queryKeys';

// Groups preserve every existing Orbix destination; the project switcher sits
// between the brand and the nav, scoped by the VERIFIED project membership
// (GET /projects) — never a client-trusted id.
const navGroups = [
  [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/financials', label: 'Financials', icon: Wallet, roles: ['contractor'] },
    { to: '/portal', label: 'My Project', icon: LayoutDashboard, exactRoles: ['customer'] },
  ],
  [
    { to: '/inventory', label: 'Inventory', icon: Boxes },
    { to: '/inventory/batches', label: 'Batches', icon: Boxes },
    { to: '/inventory/receive', label: 'Receive Stock', icon: PackagePlus, roles: ['admin', 'manager'] },
    { to: '/inventory/scan', label: 'Scan QR', icon: ScanLine },
    { to: '/inventory/fifo', label: 'FIFO Queue', icon: Layers },
    { to: '/inventory/used', label: 'Used Items', icon: Archive },
    { to: '/inventory/labels', label: 'Label Sheets', icon: Tags, roles: ['admin', 'manager'] },
  ],
  [
    { to: '/warehouse', label: 'Warehouse', icon: Warehouse },
    { to: '/warehouse/map', label: 'Slot Map', icon: MapPinned },
    { to: '/restock', label: 'Restock Alerts', icon: RefreshCw },
  ],
  [
    { to: '/payments', label: 'Payments', icon: Receipt, roles: ['admin', 'manager'] },
    { to: '/reports', label: 'Reports', icon: BarChart3 },
    { to: '/warehouse/suppliers', label: 'Suppliers', icon: Users, roles: ['admin', 'manager'] },
  ],
  [
    { to: '/notifications', label: 'Notifications', icon: BellRing },
    { to: '/notification-preferences', label: 'Preferences', icon: ShieldCheck },
    { to: '/admin/users', label: 'Users', icon: Users, roles: ['admin', 'manager'] },
    { to: '/admin/email-logs', label: 'Email Logs', icon: Mail, roles: ['admin', 'manager'] },
    { to: '/admin/audit-logs', label: 'Audit Logs', icon: FileClock, roles: ['admin'] },
  ],
];

function ProjectSwitcher({ contractor }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const activeProject = useProjectStore((state) => state.activeProject);
  const projects = useProjectStore((state) => state.projects);
  const setActiveProject = useProjectStore((state) => state.setActiveProject);
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  const switchTo = async (project) => {
    setOpen(false);
    if (project.id === activeProject?.id) {
      navigate('/dashboard');
      return;
    }
    // The header is re-verified server-side for every request; the store only
    // drives which payload the UI asks for.
    setActiveProject(project);
    queryClient.invalidateQueries({ queryKey: ['projects'] });
    navigate('/dashboard');
  };

  const openWorkspace = async (withCreate = false) => {
    setOpen(false);
    try {
      const payload = await projectApi.list();
      useProjectStore.getState().setProjects(payload?.projects ?? []);
    } catch {
      // navigation still proceeds; the workspace page shows its own error state
    }
    navigate(withCreate ? '/projects?create=1' : '/projects');
  };

  const createButton = contractor ? (
    <button type="button" className="btn btn--primary sidebar__create-project" onClick={() => void openWorkspace(true)}>
      <Plus size={16} /> Create New Project
    </button>
  ) : null;

  if (!activeProject) {
    return (
      <section className="sidebar__switcher sidebar__switcher--empty" aria-label="Current project">
        <span className="sidebar__eyebrow">Current Project</span>
        <button type="button" className="switcher__trigger" onClick={() => void openWorkspace(false)}>
          <FolderOpen size={16} />
          <span>No project selected</span>
        </button>
        {createButton}
      </section>
    );
  }

  return (
    <section className="sidebar__switcher" aria-label="Current project" ref={menuRef}>
      <span className="sidebar__eyebrow">Current Project</span>
      {contractor ? (
        <div className="switcher">
          <button
            type="button"
            className={`switcher__trigger ${open ? 'is-active' : ''}`}
            onClick={() => setOpen((value) => !value)}
            aria-haspopup="listbox"
            aria-expanded={open}
          >
            <Building2 size={16} />
            <span className="switcher__name">{activeProject.name}</span>
            <ChevronDown size={14} />
          </button>
          {open ? (
            <div className="switcher__menu" role="listbox" aria-label="Your projects">
              <span className="switcher__label">Your Projects</span>
              {projects.length === 0 ? (
                <span className="switcher__empty">Loading projects…</span>
              ) : (
                projects.map((project) => (
                  <button
                    key={project.id}
                    type="button"
                    role="option"
                    aria-selected={project.id === activeProject.id}
                    className={`switcher__option ${project.id === activeProject.id ? 'is-active' : ''}`}
                    disabled={project.status === 'archived'}
                    onClick={() => switchTo(project)}
                  >
                    {project.id === activeProject.id ? '✓ ' : ''}
                    <span>{project.name}</span>
                  </button>
                ))
              )}
              <button type="button" className="switcher__option switcher__option--create" onClick={() => void openWorkspace(false)}>
                <FolderKanban size={14} />
                <span>Manage projects</span>
              </button>

            </div>
          ) : null}
        </div>
      ) : (
        <div className="switcher__trigger switcher__trigger--static">
          <Building2 size={16} />
          <span className="switcher__name">{activeProject.name}</span>
        </div>
      )}
      {createButton}
    </section>
  );
}

export default function Sidebar() {
  const queryClient = useQueryClient();
  const role = useAuthStore((state) => state.role);
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const visibleGroups = useMemo(
    () => navGroups
      .map((group) => group.filter((item) => (
        // `exactRoles` is used where the role hierarchy would otherwise leak a
        // customer-only destination to every higher-ranked role.
        item.exactRoles ? item.exactRoles.includes(role) : hasRole(role, item.roles || [])
      )))
      .filter((group) => group.length > 0),
    [role, user]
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

      <ProjectSwitcher contractor={isContractorRole(role || user?.role)} />

      <nav className="sidebar__nav">
        {visibleGroups.map((group, groupIndex) => (
          <div
            key={groupIndex}
            className={`sidebar__group ${groupIndex > 0 ? 'sidebar__group--spaced' : ''}`}
          >
            {group.map((item) => {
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
          </div>
        ))}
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
