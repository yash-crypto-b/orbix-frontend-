import api from './axiosInstance';

export const notificationApi = {
  list: async (params = {}) => {
    const { data } = await api.get('/notifications', { params });
    return data.data;
  },
  markRead: async (payload) => {
    const { data } = await api.patch('/notifications/read', payload);
    return data.data;
  },
  markAllRead: async () => {
    const { data } = await api.patch('/notifications/read-all');
    return data.data;
  },
  send: async (payload) => {
    const { data } = await api.post('/notifications/send', payload);
    return data.data;
  },
  preferences: async () => {
    const { data } = await api.get('/notification-preferences');
    return data.data;
  },
  savePreferences: async (payload) => {
    const { data } = await api.post('/notification-preferences', payload);
    return data.data;
  },
  testEmail: async (payload = {}) => {
    const { data } = await api.post('/notification-preferences/test-email', payload);
    return data.data;
  },
  testInApp: async (payload = {}) => {
    const { data } = await api.post('/notification-preferences/test-in-app', payload);
    return data.data;
  },
  testAll: async (payload = {}) => {
    const { data } = await api.post('/notification-preferences/test-all', payload);
    return data.data;
  },
  activity: async (params = {}) => {
    const { data } = await api.get('/notification-activity', { params });
    return data.data;
  },
  emailLogs: async (params = {}) => {
    const { data } = await api.get('/email-logs', { params });
    return data.data;
  },
  auditLogs: async (params = {}) => {
    const { data } = await api.get('/audit-logs', { params });
    return data.data;
  },
};
