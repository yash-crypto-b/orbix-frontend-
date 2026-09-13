import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Bell, CheckCheck, Check, Clock3, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import Badge from '../../components/ui/Badge';
import EmptyState from '../../components/ui/EmptyState';
import { notificationApi } from '../../api/notificationApi';
import { queryKeys } from '../../lib/queryKeys';
import { formatDistanceToNow } from 'date-fns';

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

export default function NotificationCenterPage() {
  const queryClient = useQueryClient();
  const notificationsQuery = useQuery({
    queryKey: queryKeys.notifications({ limit: 100 }),
    queryFn: () => notificationApi.list({ limit: 100 }),
  });

  const updateNotificationCaches = (updater) => {
    queryClient.setQueriesData({ queryKey: ['notifications'] }, (current) => {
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
      toast.success('All notifications marked as read.');
    },
  });

  const notifications = notificationsQuery.data?.notifications || [];
  const unreadCount = notificationsQuery.data?.unreadCount || 0;

  return (
    <div className="page-stack">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Notification center</CardTitle>
            <p className="card__subtitle">Your latest in-app alerts stay here, already cached for quick reopening.</p>
          </div>
          <div className="notification-center__actions">
            <Badge status={unreadCount ? 'pending' : 'active'}>{unreadCount} unread</Badge>
            <Button onClick={() => markAllReadMutation.mutate()} disabled={markAllReadMutation.isPending || unreadCount === 0}>
              {markAllReadMutation.isPending ? <Spinner size="sm" /> : <><CheckCheck size={16} /> Mark all read</>}
            </Button>
          </div>
        </CardHeader>
        <CardBody>
          {notificationsQuery.isLoading ? (
            <Spinner size="lg" />
          ) : notifications.length === 0 ? (
            <EmptyState
              icon={<Bell size={24} />}
              title="No notifications yet"
              description="When tasks, approvals, or alerts arrive they will show up here."
            />
          ) : (
            <div className="stack">
              {notifications.map((notification) => (
                <div key={notification._id} className={`notification-item ${notification.isRead ? 'is-read' : 'is-unread'}`}>
                  <div className="notification-item__meta">
                    <div className="notification-item__header">
                      <Badge status={notification.isRead ? 'completed' : 'pending'}>
                        {notification.isRead ? 'Read' : 'Unread'}
                      </Badge>
                      <span className="notification-item__time">
                        <Clock3 size={14} />
                        {formatTime(notification.createdAt)}
                      </span>
                    </div>
                    <strong>{notification.title}</strong>
                    <p>{notification.message}</p>
                  </div>
                  <div className="notification-item__actions">
                    {!notification.isRead ? (
                      <Button
                        variant="ghost"
                        onClick={() => markReadMutation.mutate({ notificationId: notification._id })}
                        disabled={markReadMutation.isPending}
                      >
                        <Check size={16} /> Mark read
                      </Button>
                    ) : null}
                    <Link className="btn btn--ghost" to="/notification-preferences">
                      <ArrowRight size={16} /> Preferences
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
