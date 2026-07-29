import api from './axiosInstance';

export const warehouseApi = {
  suppliers: async (params = {}) => {
    const { data } = await api.get('/warehouse/suppliers', { params });
    return data.data;
  },
  supplier: async (id) => {
    const { data } = await api.get(`/warehouse/supplier/${id}`);
    return data.data;
  },
  createSupplier: async (payload) => {
    const { data } = await api.post('/warehouse/supplier', payload);
    return data.data;
  },
  updateSupplier: async (id, payload) => {
    const { data } = await api.put(`/warehouse/supplier/${id}`, payload);
    return data.data;
  },
  deleteSupplier: async (id) => {
    const { data } = await api.delete(`/warehouse/supplier/${id}`);
    return data.data;
  },
};
