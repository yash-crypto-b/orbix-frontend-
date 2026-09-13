import api from './axiosInstance';

export const organizationApi = {
  create: async (payload) => {
    const { data } = await api.post('/organizations', payload);
    return data.data;
  },
  get: async (id) => {
    const { data } = await api.get(`/organizations/${id}`);
    return data.data;
  },
  update: async (id, payload) => {
    const { data } = await api.patch(`/organizations/${id}`, payload);
    return data.data;
  },
  invite: async (payload) => {
    const { data } = await api.post('/users/invite', payload);
    return data.data;
  },
  acceptInvite: async (payload) => {
    const { data } = await api.post('/users/accept-invite', payload);
    return data.data;
  },
  users: async (organizationId) => {
    const { data } = await api.get(`/organizations/${organizationId}/users`);
    return data.data;
  },
  roles: async () => {
    const { data } = await api.get('/roles');
    return data.data;
  },
};
