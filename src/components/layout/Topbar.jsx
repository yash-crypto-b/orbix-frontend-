import { isContractorRole } from '../../lib/loginFlow';
import { useProjectStore } from '../../store/projectStore';
import { createPortal } from 'react-dom';
import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Bell, MoonStar, Search, SunMedium, ArrowRight, CheckCheck, LogOut, Mail, Building2, ShieldCheck } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { restockApi } from '../../api/restockApi';
import { notificationApi } from '../../api/notificationApi';
import { authApi } from '../../api/authApi';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import Badge from '../../components/ui/Badge';
import UpdateIndicator from '../../components/ui/UpdateIndicator';
import RealtimeIndicator from '../../components/ui/RealtimeIndicator';
import { useThemeStore } from '../../store/themeStore';
import { queryKeys } from '../../lib/queryKeys';
import { formatDistanceToNow } from 'date-fns';

const titles = {
  dashboard: 'Dashboard',
  inventory: 'Inventory',
  warehouse: 'Warehouse',
  restock: 'Restock Alerts',
  payments: 'Payments',
  reports: 'Reports',
  suppliers: 'Suppliers',
  notifications: 'Notifications',
  'notification-preferences': 'Notification Preferences',
  admin: 'Administration',
};

const formatTime = (value) => {
  if (!value) {
    return 'just now';
  }

  try {
    return formatDistanceToNow(new Date(value), { addSuffix: true });
  } catch {
    return 'just now';
  }
};

export default function Topbar() {
  const activeProjectId = useProjectStore((state) => state.activeProject?.id);
  const queryClient = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();
  const role = useAuthStore((state) => state.role);
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const notificationButtonRef = useRef(null);
  const notificationMenuRef = useRef(null);
  const [notificationMenuOpen, setNotificationMenuOpen] = useState(false);
  const profileButtonRef = useRef(null);
  const profileMenuRef = useRef(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const segments = location.pathname.split('/').filter(Boolean);
  const title = titles[segments[0]] || 'Operations';

  const alertsQuery = useQuery({
    queryKey: queryKeys.restockAlerts(),
    queryFn: () => restockApi.alerts(),
    enabled: Boolean(activeProjectId),
    refetchInterval: 60000,
    refetchIntervalInBackground: false,
  });
  const notificationsQuery = useQuery({
    queryKey: queryKeys.notifications({ limit: 5 }),
    queryFn: () => notificationApi.list({ limit: 5 }),
    enabled: Boolean(activeProjectId),
    refetchInterval: 60000,
    refetchIntervalInBackground: false,
  });

  const activeRestockAlerts = alertsQuery.data?.alerts?.reduce((count, alert) => count + (alert.isTriggered ? 1 : 0), 0) || 0;
  const notifications = notificationsQuery.data?.notifications || [];
  const unreadNotifications = notificationsQuery.data?.unreadCount || 0;

  const closeNotificationMenu = () => setNotificationMenuOpen(false);

  const toggleNotificationMenu = () => {
    if (notificationMenuOpen) {
      closeNotificationMenu();
      return;
    }

    openNotificationMenu();
  };

  const toggleProfileMenu = () => {
    setNotificationMenuOpen(false);

    if (profileMenuOpen) {
      setProfileMenuOpen(false);
      return;
    }

    const rect = profileButtonRef.current?.getBoundingClientRect();
    const width = 300;
    const left = rect
      ? Math.max(16, Math.min(rect.right - width, window.innerWidth - width - 16))
      : 16;
    const top = Math.max(16, Math.min((rect?.bottom || 64) + 8, window.innerHeight - 320));

    setProfileMenuOpen({ top, left, width });
  };

  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const logout = useAuthStore((state) => state.logout);
  const profileQuery = useQuery({
    queryKey: queryKeys.me,
    queryFn: () => authApi.me(),
    enabled: Boolean(profileMenuOpen),
    staleTime: 60_000,
  });

  const profileUser = profileQuery.data?.user || user || {};
  useEffect(() => {
    if (profileQuery.data?.user) {
      setUser(profileQuery.data.user);
    }
  }, [profileQuery.data, setUser]);

  const profileDisplayName = profileUser.fullName || profileUser.username || profileUser.email?.split('@')[0] || 'User';
  const profileRole = isContractorRole(profileUser.role || role) ? 'Contractor' : 'Customer';
  const profileInitial = profileDisplayName.slice(0, 1).toUpperCase();

  const openNotificationMenu = () => {
    if (!notificationButtonRef.current) {
      return;
    }

    const rect = notificationButtonRef.current.getBoundingClientRect();
    const width = 360;
    const left = Math.max(16, Math.min(rect.right - width, window.innerWidth - width - 16));
    const top = Math.max(16, Math.min(rect.bottom + 8, window.innerHeight - 420));

    setNotificationMenuOpen({ top, left, width });
  };


  const updateNotificationCaches = (updater) => {
    // The updater guard returns `current` untouched for any non-notification
    // cache (all project-scoped queries are matched by this prefix), so list/
    // detail caches for items, batches, payments etc. are never rewritten.
    queryClient.setQueriesData({ queryKey: ['projects'] }, (current) => {
      if (!current) {
        return current;
      }

      return updater(current);
    });
  };

  const markReadMutation = useMutation({
    mutationFn: notificationApi.markRead,
    onSuccess: (_, variables) => {
      updateNotificationCaches((current) => {
        if (!current?.notifications) {
          return current;
        }

        return {
          ...current,
          notifications: current.notifications.map((notification) =>
            notification._id === variables.notificationId
              ? { ...notification, isRead: true, readAt: new Date().toISOString() }
              : notification
          ),
          unreadCount: Math.max((current.unreadCount || 0) - 1, 0),
        };
      });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: notificationApi.markAllRead,
    onSuccess: () => {
      updateNotificationCaches((current) => {
        if (!current?.notifications) {
          return current;
        }

        return {
          ...current,
          notifications: current.notifications.map((notification) => ({
            ...notification,
            isRead: true,
            readAt: notification.readAt || new Date().toISOString(),
          })),
          unreadCount: 0,
        };
      });
    },
  });

  useEffect(() => {
    if (!profileMenuOpen) {
      return undefined;
    }

    const handlePointerDown = (event) => {
      if (
        profileMenuRef.current?.contains(event.target) ||
        profileButtonRef.current?.contains(event.target)
      ) {
        return;
      }

      setProfileMenuOpen(false);
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setProfileMenuOpen(false);
      }
    };

    const handleWindowChange = () => {
      setProfileMenuOpen(false);
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleWindowChange);

    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleWindowChange);
    };
  }, [profileMenuOpen]);

  useEffect(() => {
    if (!notificationMenuOpen) {
      return undefined;
    }

    const handlePointerDown = (event) => {
      const notificationMenuElement = notificationMenuRef.current;
      const notificationButtonElement = notificationButtonRef.current;

      if (
        notificationMenuElement?.contains(event.target) ||
        notificationButtonElement?.contains(event.target)
      ) {
        return;
      }

      closeNotificationMenu();
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        closeNotificationMenu();
      }
    };

    const handleWindowChange = () => {
      closeNotificationMenu();
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleWindowChange);
    window.addEventListener('scroll', handleWindowChange, true);

    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleWindowChange);
      window.removeEventListener('scroll', handleWindowChange, true);
    };
  }, [notificationMenuOpen]);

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
        <RealtimeIndicator />
        <UpdateIndicator />
        <button
          type="button"
          className="icon-button theme-toggle"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
        >
          {theme === 'dark' ? <SunMedium size={18} /> : <MoonStar size={18} />}
          <span className="theme-toggle__label">{theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>
        <button
          ref={notificationButtonRef}
          type="button"
          className="icon-button icon-button--notification"
          aria-label={`${unreadNotifications} unread notifications`}
          aria-haspopup="menu"
          aria-expanded={Boolean(notificationMenuOpen)}
          onClick={toggleNotificationMenu}
        >
          <Bell size={18} />
          {unreadNotifications ? <span className="icon-button__dot" /> : null}
        </button>
        <button type="button" className="icon-button icon-button--notification" aria-label={`${activeRestockAlerts} active restock alerts`} onClick={() => navigate('/restock')}>
          <AlertTriangle size={18} />
          {activeRestockAlerts ? <span className="icon-button__dot" /> : null}
        </button>
        <button
          ref={profileButtonRef}
          type="button"
          className={`avatar avatar--button ${profileMenuOpen ? 'is-active' : ''}`}
          aria-label="Open profile"
          aria-haspopup="menu"
          aria-expanded={Boolean(profileMenuOpen)}
          title="Your profile"
          onClick={toggleProfileMenu}
        >
          {profileInitial}
        </button>
      </div>

      {profileMenuOpen
        ? createPortal(
            <div
              ref={profileMenuRef}
              className="profile-menu"
              role="menu"
              aria-label="Profile"
              style={{
                position: 'fixed',
                top: `${profileMenuOpen.top}px`,
                left: `${profileMenuOpen.left}px`,
                width: `${profileMenuOpen.width}px`,
              }}
            >
              <div className="profile-menu__header">
                <div className="avatar avatar--lg">{profileInitial}</div>
                <div className="profile-menu__identity">
                  <strong>{profileDisplayName}</strong>
                  {profileUser.username && profileUser.username !== profileDisplayName ? (
                    <span>@{profileUser.username}</span>
                  ) : null}
                </div>
              </div>
              <div className="profile-menu__body">
                {profileUser.email ? (
                  <div className="profile-menu__row">
                    <Mail size={15} />
                    <div>
                      <span>Email</span>
                      <strong>{profileUser.email}</strong>
                    </div>
                  </div>
                ) : null}
                <div className="profile-menu__row">
                  <ShieldCheck size={15} />
                  <div>
                    <span>Role</span>
                    <strong>{profileRole}</strong>
                  </div>
                </div>
                {profileUser.organizationId ? (
                  <div className="profile-menu__row">
                    <Building2 size={15} />
                    <div>
                      <span>Organization</span>
                      <strong>{profileUser.organizationId}</strong>
                    </div>
                  </div>
                ) : null}
              </div>
              <div className="profile-menu__footer">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    logout();
                  }}
                >
                  <LogOut size={14} />
                  Log out
                </Button>
              </div>
            </div>,
            document.body
          )
        : null}

      {notificationMenuOpen
        ? createPortal(
            <div
              ref={notificationMenuRef}
              className="notification-menu"
              role="menu"
              aria-label="Notifications"
              style={{
                position: 'fixed',
                top: `${notificationMenuOpen.top}px`,
                left: `${notificationMenuOpen.left}px`,
                width: `${notificationMenuOpen.width}px`,
              }}
            >
              <div className="notification-menu__header">
                <div>
                  <strong>Notifications</strong>
                  <p>{unreadNotifications} unread</p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => markAllReadMutation.mutate()}
                  disabled={markAllReadMutation.isPending || unreadNotifications === 0}
                >
                  {markAllReadMutation.isPending ? <Spinner size="sm" /> : <><CheckCheck size={14} /> Mark all read</>}
                </Button>
              </div>
              <div className="notification-menu__list">
                {notifications.length === 0 ? (
                  <div className="notification-menu__empty">
                    <p>No notifications yet.</p>
                    <Link to="/notifications" className="btn btn--ghost">
                      <ArrowRight size={14} />
                      Open center
                    </Link>
                  </div>
                ) : (
                  notifications.map((notification) => (
                    <button
                      key={notification._id}
                      type="button"
                      className={`notification-menu__item ${notification.isRead ? 'is-read' : 'is-unread'}`}
                      onClick={() => {
                        if (!notification.isRead) {
                          markReadMutation.mutate({ notificationId: notification._id });
                        }
                        closeNotificationMenu();
                      }}
                    >
                      <div className="notification-menu__item-meta">
                        <Badge status={notification.isRead ? 'completed' : 'pending'}>
                          {notification.isRead ? 'Read' : 'Unread'}
                        </Badge>
                        <strong>{notification.title}</strong>
                        <p>{notification.message}</p>
                        <span>{formatTime(notification.createdAt)}</span>
                      </div>
                    </button>
                  ))
                )}
              </div>
              <div className="notification-menu__footer">
                <Link to="/notifications" className="btn btn--ghost" onClick={closeNotificationMenu}>
                  <ArrowRight size={14} />
                  View all notifications
                </Link>
                <Link to="/notification-preferences" className="btn btn--ghost" onClick={closeNotificationMenu}>
                  Preferences
                </Link>
              </div>
            </div>,
            document.body
          )
        : null}
    </header>
  );
}
