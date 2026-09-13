import api from './axiosInstance';

export const authApi = {
  register: async (payload) => {
    if (import.meta.env.DEV) {
      console.log('Sending signup:', payload);
    }
    const response = await api.post('/auth/register', payload);
    if (import.meta.env.DEV) {
      console.log(response);
    }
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
