import api from './axiosInstance';

export const slotApi = {
  slots: async (params = {}) => {
    const { data } = await api.get('/slots', { params });
    return data.data;
  },
  available: async () => {
    const { data } = await api.get('/slots/available');
    return data.data;
  },
  create: async (payload) => {
    const { data } = await api.post('/slots', payload);
    return data.data;
  },
  update: async (id, payload) => {
    const { data } = await api.patch(`/slots/${id}`, payload);
    return data.data;
  },
};
