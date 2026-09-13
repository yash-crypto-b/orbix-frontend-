import api from './axiosInstance';

export const adminApi = {
  users: async () => {
    const { data } = await api.get('/users');
    return data.data;
  },
  updateRole: async (id, payload) => {
    const { data } = await api.patch(`/users/${id}/role`, payload);
    return data.data;
  },
};
