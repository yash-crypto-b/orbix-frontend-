import { createPortal } from 'react-dom';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Check, ChevronDown } from 'lucide-react';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import Spinner from '../../components/ui/Spinner';
import Badge from '../../components/ui/Badge';
import { adminApi } from '../../api/adminApi';
import { useAuthStore } from '../../store/authStore';
import { cn } from '../../lib/cn';
import { queryKeys } from '../../lib/queryKeys';

const ROLE_LABELS = {
  owner: 'Owner',
  admin: 'Admin',
  manager: 'Manager',
  staff: 'Staff',
};

const ROLE_MENU_ORDER = ['staff', 'manager', 'admin'];

const roleLabel = (role) => ROLE_LABELS[role] || role;

const getAssignableRoles = (actorRole, targetRole) => {
  const normalizedActorRole = String(actorRole || '').toLowerCase();
  const normalizedTargetRole = String(targetRole || '').toLowerCase();

  if (normalizedTargetRole === 'owner') {
    return [];
  }

  if (normalizedActorRole === 'owner') {
    return ROLE_MENU_ORDER;
  }

  if (normalizedActorRole === 'admin' && ['staff', 'manager'].includes(normalizedTargetRole)) {
    return ['staff', 'manager'];
  }

  return [];
};

export default function ManageUsersPage() {
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((state) => state.user);
  const currentUserRole = useAuthStore((state) => state.role);
  const currentUserId = currentUser?.id || null;
  const buttonRefs = useRef(new Map());
  const menuRef = useRef(null);
  const [activeMenu, setActiveMenu] = useState(null);
  const [pendingUserId, setPendingUserId] = useState(null);

  const usersQuery = useQuery({
    queryKey: queryKeys.adminUsers(),
    queryFn: adminApi.users,
  });

  const users = usersQuery.data?.users || [];

  const closeMenu = () => setActiveMenu(null);

  const roleMutation = useMutation({
    mutationFn: ({ id, role }) => adminApi.updateRole(id, { role }),
    onMutate: ({ id }) => {
      setPendingUserId(id);
    },
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(queryKeys.adminUsers(), (current) => {
        if (!current?.users) {
          return current;
        }

        return {
          ...current,
          users: current.users.map((user) => (user.id === updatedUser.id ? updatedUser : user)),
        };
      });
      toast.success('Role updated.');
      closeMenu();
    },
    onError: (error) => {
      const message =
        error?.response?.data?.error?.message ||
        error?.response?.data?.message ||
        'Unable to update the user\'s role.';
      toast.error(message);
      closeMenu();
    },
    onSettled: () => {
      setPendingUserId(null);
    },
  });

  const openMenu = (user, event) => {
    if (pendingUserId) {
      return;
    }

    const allowedRoles = getAssignableRoles(currentUserRole, user.role);
    if (!allowedRoles.length || String(user.id) === String(currentUserId)) {
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const width = 192;
    const left = Math.max(16, Math.min(rect.right - width, window.innerWidth - width - 16));
    const top = Math.max(16, Math.min(rect.bottom + 8, window.innerHeight - 180));

    setActiveMenu({
      userId: user.id,
      top,
      left,
      width,
    });
  };

  const handleChooseRole = (user, nextRole) => {
    if (pendingUserId || String(user.id) === String(currentUserId) || user.role === nextRole) {
      closeMenu();
      return;
    }

    roleMutation.mutate({ id: user.id, role: nextRole });
  };

  useEffect(() => {
    if (!activeMenu) {
      return undefined;
    }

    const handlePointerDown = (event) => {
      const menuElement = menuRef.current;
      const buttonElement = buttonRefs.current.get(activeMenu.userId);

      if (menuElement?.contains(event.target) || buttonElement?.contains(event.target)) {
        return;
      }

      closeMenu();
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        closeMenu();
      }
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', closeMenu);
    window.addEventListener('scroll', closeMenu, true);

    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', closeMenu);
      window.removeEventListener('scroll', closeMenu, true);
    };
  }, [activeMenu]);

  const activeUser = useMemo(
    () => users.find((user) => user.id === activeMenu?.userId) || null,
    [users, activeMenu]
  );

  const activeUserAssignableRoles = useMemo(
    () => (activeUser ? getAssignableRoles(currentUserRole, activeUser.role) : []),
    [activeUser, currentUserRole]
  );

  return (
    <div className="page-stack">
      <Card>
        <CardHeader>
          <CardTitle>Manage users</CardTitle>
        </CardHeader>
        <CardBody>
          {usersQuery.isLoading ? (
            <Spinner size="lg" />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Organization</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => {
                    const assignableRoles = getAssignableRoles(currentUserRole, user.role);
                    const canEditRole = assignableRoles.length > 0 && String(user.id) !== String(currentUserId);
                    const isPending = pendingUserId === user.id;

                    return (
                      <tr key={user.id}>
                        <td>{user.fullName || user.username}</td>
                        <td>{user.email}</td>
                        <td>
                          {canEditRole ? (
                            <button
                              type="button"
                              className="role-chip"
                              aria-haspopup="menu"
                              aria-expanded={activeMenu?.userId === user.id}
                              aria-controls={activeMenu?.userId === user.id ? `role-menu-${user.id}` : undefined}
                              ref={(node) => {
                                if (!node) {
                                  buttonRefs.current.delete(user.id);
                                  return;
                                }

                                buttonRefs.current.set(user.id, node);
                              }}
                              onClick={(event) => {
                                if (activeMenu?.userId === user.id) {
                                  closeMenu();
                                  return;
                                }

                                openMenu(user, event);
                              }}
                              disabled={isPending}
                            >
                              <Badge status={user.role === 'owner' ? 'active' : user.role}>{roleLabel(user.role)}</Badge>
                              {isPending ? <Spinner size="sm" /> : <ChevronDown size={14} />}
                            </button>
                          ) : (
                            <Badge status={user.role === 'owner' ? 'active' : user.role}>{roleLabel(user.role)}</Badge>
                          )}
                        </td>
                        <td>{user.organizationId || 'None'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>

      {activeMenu && activeUser && activeUserAssignableRoles.length > 0
        ? createPortal(
            <div
              ref={menuRef}
              id={`role-menu-${activeUser.id}`}
              className="role-menu"
              role="menu"
              aria-label={`Change role for ${activeUser.fullName || activeUser.username || activeUser.email}`}
              style={{
                position: 'fixed',
                top: `${activeMenu.top}px`,
                left: `${activeMenu.left}px`,
                width: `${activeMenu.width}px`,
              }}
            >
              {activeUserAssignableRoles.map((role) => {
                const selected = activeUser.role === role;
                return (
                  <button
                    key={role}
                    type="button"
                    className={cn('role-menu__item', selected && 'is-selected')}
                    role="menuitemradio"
                    aria-checked={selected}
                    onClick={() => handleChooseRole(activeUser, role)}
                    disabled={pendingUserId === activeUser.id}
                  >
                    <span>{selected ? <Check size={14} /> : null}</span>
                    <span>{roleLabel(role)}</span>
                  </button>
                );
              })}
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
