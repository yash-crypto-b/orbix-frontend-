import api from './axiosInstance';

export const inventoryApi = {
  items: async (params = {}) => {
    const { data } = await api.get('/warehouse/items', { params });
    return data.data;
  },
  createItem: async (payload) => {
    const { data } = await api.post('/warehouse/item', payload);
    return data.data;
  },
  updateItem: async (id, payload) => {
    const { data } = await api.put(`/warehouse/item/${id}`, payload);
    return data.data;
  },
  deleteItem: async (id) => {
    const { data } = await api.delete(`/warehouse/item/${id}`);
    return data.data;
  },
  batches: async (params = {}) => {
    const { data } = await api.get('/inventory/batches', { params });
    return data.data;
  },
  batch: async (id) => {
    const { data } = await api.get(`/inventory/batch/${id}`);
    return data.data;
  },
  createBatch: async (payload) => {
    const { data } = await api.post('/inventory/batch', payload);
    return data.data;
  },
  transferStock: async (payload) => {
    const { data } = await api.post('/inventory/transfer', payload);
    return data.data;
  },
  consumeStock: async (payload) => {
    const { data } = await api.post('/inventory/consume', payload);
    return data.data;
  },
  batchQR: async (batchId) => {
    const { data } = await api.get(`/inventory/qr/${batchId}`);
    return data.data;
  },
};
