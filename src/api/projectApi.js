import api from './axiosInstance';

// Projects workspace API. Everything below /projects/:projectId is
// authorized server-side through the verified project-membership context;
// the client never needs to prove anything but its own identity.
export const projectApi = {
  list: async () => {
    const { data } = await api.get('/projects');
    return data.data;
  },
  get: async (id) => {
    const { data } = await api.get(`/projects/${id}`);
    return data.data;
  },
  create: async (payload) => {
    const { data } = await api.post('/projects', payload);
    return data.data;
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/projects/${id}`, payload);
    return data.data;
  },
  archive: async (id) => {
    const { data } = await api.delete(`/projects/${id}`);
    return data.data;
  },
  users: async (id) => {
    const { data } = await api.get(`/projects/${id}/users`);
    return data.data;
  },
  addUser: async (id, payload) => {
    const { data } = await api.post(`/projects/${id}/users`, payload);
    return data.data;
  },
  updateUser: async (id, memberId, payload) => {
    const { data } = await api.patch(`/projects/${id}/users/${memberId}`, payload);
    return data.data;
  },
  removeUser: async (id, memberId) => {
    const { data } = await api.delete(`/projects/${id}/users/${memberId}`);
    return data.data;
  },
};
