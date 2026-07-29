import api from './axiosInstance';

export const paymentApi = {
  payments: async (params = {}) => {
    const { data } = await api.get('/reminders/payments', { params });
    return data.data;
  },
  payment: async (id) => {
    const { data } = await api.get(`/reminders/payment/${id}`);
    return data.data;
  },
  createPayment: async (payload) => {
    const { data } = await api.post('/reminders/payment', payload);
    return data.data;
  },
  updatePayment: async (id, payload) => {
    const { data } = await api.put(`/reminders/payment/${id}`, payload);
    return data.data;
  },
  deletePayment: async (id) => {
    const { data } = await api.delete(`/reminders/payment/${id}`);
    return data.data;
  },
};
