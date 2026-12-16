import api from './axiosInstance';

export const authApi = {
  register: async (payload) => {
    const response = await api.post('/auth/register', payload);
    const { data } = response;
    return data.data;
  },
  login: async (payload) => {
    const { data } = await api.post('/auth/login', payload);
    return data.data;
  },
  refreshToken: async (payload) => {
    const { data } = await api.post('/auth/refresh-token', payload);
    return data.data;
  },
  me: async () => {
    const { data } = await api.get('/auth/me');
    return data.data;
  },
};
