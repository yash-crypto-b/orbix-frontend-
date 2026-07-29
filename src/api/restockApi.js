import api from './axiosInstance';

export const restockApi = {
  alerts: async (params = {}) => {
    const { data } = await api.get('/restock/alerts', { params });
    return data.data;
  },
  alert: async (id) => {
    const { data } = await api.get(`/restock/alert/${id}`);
    return data.data;
  },
  createAlert: async (payload) => {
    const { data } = await api.post('/restock/alert', payload);
    return data.data;
  },
  updateAlert: async (id, payload) => {
    const { data } = await api.put(`/restock/alert/${id}`, payload);
    return data.data;
  },
  deleteAlert: async (id) => {
    const { data } = await api.delete(`/restock/alert/${id}`);
    return data.data;
  },
};
