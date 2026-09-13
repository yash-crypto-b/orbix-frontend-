import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Check, CircleAlert, Mail, MessageCircleMore, Smartphone, BellRing, History, Send, Zap } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import Card, { CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import Badge from '../../components/ui/Badge';
import EmptyState from '../../components/ui/EmptyState';
import { notificationApi } from '../../api/notificationApi';
import { queryKeys } from '../../lib/queryKeys';

const defaultPreferences = {
  receiveEmail: true,
  receiveInApp: true,
  receiveSms: false,
  receiveWhatsApp: false,
  digestCadence: 'immediate',
  channels: ['email', 'in_app'],
};

const channels = [
  {
    key: 'email',
    label: 'Email',
    description: 'Deliver notifications to the inbox associated with the current account.',
    icon: Mail,
  },
  {
    key: 'in_app',
    label: 'In-app',
    description: 'Show notifications instantly inside the app and top bar dropdown.',
    icon: BellRing,
  },
  {
    key: 'sms',
    label: 'SMS',
    description: 'Reserved for text-message delivery once an SMS provider is configured.',
    icon: Smartphone,
  },
  {
    key: 'whatsapp',
    label: 'WhatsApp',
    description: 'Reserved for WhatsApp delivery once a provider is configured.',
    icon: MessageCircleMore,
  },
];

const cadenceOptions = [
  { value: 'immediate', label: 'Immediate' },
  { value: 'daily', label: 'Daily digest' },
  { value: 'weekly', label: 'Weekly digest' },
];

function Switch({ checked, onChange, disabled = false, label }) {
  return (
    <button
      type="button"
      className={`notification-switch ${checked ? 'is-on' : 'is-off'}`}
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => {
        if (!disabled) {
          onChange(!checked);
        }
      }}
      disabled={disabled}
    >
      <span className="notification-switch__thumb" />
    </button>
  );
}

const formatActivityTime = (value) => {
  if (!value) {
    return 'just now';
  }

  try {
    return formatDistanceToNow(new Date(value), { addSuffix: true });
  } catch {
    return 'just now';
  }
};

export default function NotificationPreferencesPage() {
  const queryClient = useQueryClient();
  const preferencesQuery = useQuery({
    queryKey: queryKeys.notificationPreferences(),
    queryFn: notificationApi.preferences,
  });
  const activityQuery = useQuery({
    queryKey: queryKeys.notificationActivity({ limit: 10 }),
    queryFn: () => notificationApi.activity({ limit: 10 }),
  });

  const [form, setForm] = useState(defaultPreferences);

  const preference = preferencesQuery.data?.preferences?.[0] || null;
  const providerStatus = preferencesQuery.data?.providerStatus || {};
  const configuredChannels = useMemo(
    () => new Set((form.channels || []).map((channel) => String(channel).toLowerCase())),
    [form.channels]
  );

  useEffect(() => {
    if (preference) {
      setForm({
        receiveEmail: preference.receiveEmail ?? true,
        receiveInApp: preference.receiveInApp ?? true,
        receiveSms: preference.receiveSms ?? false,
        receiveWhatsApp: preference.receiveWhatsApp ?? false,
        digestCadence: preference.digestCadence || 'immediate',
        channels: preference.channels?.length
          ? preference.channels
          : [
              ...(preference.receiveEmail ?? true ? ['email'] : []),
              ...(preference.receiveInApp ?? true ? ['in_app'] : []),
              ...(preference.receiveSms ?? false ? ['sms'] : []),
              ...(preference.receiveWhatsApp ?? false ? ['whatsapp'] : []),
            ],
      });
      return;
    }

    setForm(defaultPreferences);
  }, [preference]);

  const syncChannels = (nextValues) => {
    const nextChannels = [
      ...(nextValues.receiveEmail ? ['email'] : []),
      ...(nextValues.receiveInApp ? ['in_app'] : []),
      ...(nextValues.receiveSms ? ['sms'] : []),
      ...(nextValues.receiveWhatsApp ? ['whatsapp'] : []),
    ];

    return {
      ...nextValues,
      channels: nextChannels,
    };
  };

  const saveMutation = useMutation({
    mutationFn: notificationApi.savePreferences,
    onSuccess: (savedPreferences) => {
      queryClient.setQueryData(queryKeys.notificationPreferences(), (current) => ({
        ...current,
        preferences: [savedPreferences],
      }));
      queryClient.invalidateQueries({ queryKey: queryKeys.notificationActivity({ limit: 10 }) });
      toast.success('Preferences saved.');
    },
    onError: (error) => {
      toast.error(error?.response?.data?.error?.message || 'Unable to save preferences.');
    },
  });

  const testEmailMutation = useMutation({
    mutationFn: notificationApi.testEmail,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notificationActivity({ limit: 10 }) });
      toast.success('Test email sent.');
    },
    onError: (error) => {
      toast.error(error?.response?.data?.error?.message || 'Unable to send test email.');
    },
  });

  const testInAppMutation = useMutation({
    mutationFn: notificationApi.testInApp,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications({ limit: 100 }) });
      queryClient.invalidateQueries({ queryKey: queryKeys.notificationActivity({ limit: 10 }) });
      toast.success('Test notification created.');
    },
    onError: (error) => {
      toast.error(error?.response?.data?.error?.message || 'Unable to create test notification.');
    },
  });

  const testAllMutation = useMutation({
    mutationFn: notificationApi.testAll,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications({ limit: 100 }) });
      queryClient.invalidateQueries({ queryKey: queryKeys.notificationActivity({ limit: 10 }) });
      toast.success('Test notifications sent.');
    },
    onError: (error) => {
      toast.error(error?.response?.data?.error?.message || 'Unable to send test notifications.');
    },
  });

  const activity = activityQuery.data?.activity || [];

  return (
    <div className="page-stack">
      <div className="stack-lg">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Notification preferences</CardTitle>
              <p className="card__subtitle">Control how alerts reach you, then use the test tools to verify delivery immediately.</p>
            </div>
            <div className="notification-preferences__status">
              {providerStatus.configured ? (
                <Badge status="active">Provider: {providerStatus.provider || 'configured'}</Badge>
              ) : providerStatus.testMode ? (
                <Badge status="pending">Email test mode — sends are captured, not delivered</Badge>
              ) : (
                <Badge status="depleted">Email provider not configured</Badge>
              )}
            </div>
          </CardHeader>
          <CardBody>
            {preferencesQuery.isLoading ? (
              <Spinner size="lg" />
            ) : (
              <form
                className="stack-lg"
                onSubmit={(event) => {
                  event.preventDefault();
                  saveMutation.mutate(syncChannels(form));
                }}
              >
                <div className="notification-settings">
                  {channels.map((channel) => {
                    const enabled = configuredChannels.has(channel.key);
                    const Icon = channel.icon;
                    return (
                      <div key={channel.key} className={`notification-setting ${enabled ? 'is-enabled' : ''}`}>
                        <div className="notification-setting__icon">
                          <Icon size={18} />
                        </div>
                        <div className="notification-setting__content">
                          <div className="notification-setting__header">
                            <strong>{channel.label}</strong>
                            <Badge status={enabled ? 'completed' : 'empty'}>
                              {enabled ? 'Enabled' : 'Disabled'}
                            </Badge>
                          </div>
                          <p>{channel.description}</p>
                          {channel.key === 'sms' || channel.key === 'whatsapp' ? (
                            <span className="notification-setting__hint">
                              Delivery will be logged, but live sending still depends on an external provider.
                            </span>
                          ) : null}
                        </div>
                        <Switch
                          checked={enabled}
                          label={`${channel.label} notifications`}
                          onChange={(nextValue) => {
                            setForm((current) =>
                              syncChannels({
                                ...current,
                                [channel.key === 'email' ? 'receiveEmail' : channel.key === 'in_app' ? 'receiveInApp' : channel.key === 'sms' ? 'receiveSms' : 'receiveWhatsApp']: nextValue,
                              })
                            );
                          }}
                          disabled={false}
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="notification-digest">
                  <div>
                    <strong>Digest cadence</strong>
                    <p>Choose how often grouped notifications should arrive for channels that support digests.</p>
                  </div>
                  <label className="field field--compact">
                    <span className="field__label">Cadence</span>
                    <select
                      className="input"
                      value={form.digestCadence}
                      onChange={(event) => setForm((current) => ({ ...current, digestCadence: event.target.value }))}
                    >
                      {cadenceOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="notification-actions">
                  <Button type="submit" disabled={saveMutation.isPending}>
                    {saveMutation.isPending ? <Spinner size="sm" /> : <><Check size={16} /> Save preferences</>}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => testEmailMutation.mutate({})}
                    disabled={testEmailMutation.isPending}
                  >
                    {testEmailMutation.isPending ? <Spinner size="sm" /> : <><Send size={16} /> Send test email</>}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => testInAppMutation.mutate({})}
                    disabled={testInAppMutation.isPending}
                  >
                    {testInAppMutation.isPending ? <Spinner size="sm" /> : <><Zap size={16} /> Create test in-app notification</>}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => testAllMutation.mutate({})}
                    disabled={testAllMutation.isPending}
                  >
                    {testAllMutation.isPending ? <Spinner size="sm" /> : <><CircleAlert size={16} /> Test all enabled channels</>}
                  </Button>
                </div>
              </form>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
            <Badge status="active">{activity.length} recent events</Badge>
          </CardHeader>
          <CardBody>
            {activityQuery.isLoading ? (
              <Spinner size="lg" />
            ) : activity.length === 0 ? (
              <EmptyState
                icon={<History size={24} />}
                title="No activity yet"
                description="Send a test notification or wait for an alert to appear here."
              />
            ) : (
              <div className="stack">
                {activity.map((entry) => (
                  <div key={entry.id} className="notification-item">
                    <div className="notification-item__meta">
                      <div className="notification-item__header">
                        <Badge status={entry.status || 'pending'}>{entry.channel || entry.kind}</Badge>
                        <span className="notification-item__time">{formatActivityTime(entry.createdAt)}</span>
                      </div>
                      <strong>{entry.title}</strong>
                      <p>{entry.message || entry.errorMessage || 'Activity recorded.'}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
