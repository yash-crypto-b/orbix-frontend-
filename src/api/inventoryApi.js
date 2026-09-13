import api from './axiosInstance';

export const inventoryApi = {
  items: async (params = {}) => {
    const { data } = await api.get('/warehouse/items', { params });
    return data.data;
  },
  adjustStock: async (id, payload) => {
    const { data } = await api.post(`/inventory/${id}/adjust`, payload);
    return data.data;
  },
  itemMovements: async (id, params = {}) => {
    const { data } = await api.get(`/inventory/${id}/movements`, { params });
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
  transitLogs: async (params = {}) => {
    const { data } = await api.get('/inventory/transit-logs', { params });
    return data.data;
  },
  advanceTransitLog: async (id, payload = {}) => {
    const { data } = await api.patch(`/inventory/transit-logs/${id}/advance`, payload);
    return data.data;
  },
  batchQR: async (batchId) => {
    const { data } = await api.get(`/inventory/qr/${batchId}`);
    return data.data;
  },
  // ── ORBIX smart inventory ─────────────────────────────────────────────
  receiveInventory: async (payload) => {
    const { data } = await api.post('/inventory/receive', payload);
    return data.data;
  },
  inventoryBatches: async (params = {}) => {
    const { data } = await api.get('/inventory', { params });
    return data.data;
  },
  inventoryStats: async () => {
    const { data } = await api.get('/inventory/stats');
    return data.data;
  },
  inventoryBatch: async (identifier) => {
    const { data } = await api.get(`/inventory/batch/${encodeURIComponent(identifier)}`);
    return data.data;
  },
  updateInventoryBatch: async (id, payload) => {
    const { data } = await api.patch(`/inventory/${id}`, payload);
    return data.data;
  },
  dispatchBatch: async (id, payload) => {
    const { data } = await api.post(`/inventory/${id}/dispatch`, payload);
    return data.data;
  },
  useBatch: async (id, payload = {}) => {
    const { data } = await api.post(`/inventory/${id}/use`, payload);
    return data.data;
  },
  completeBatch: async (id) => {
    const { data } = await api.post(`/inventory/${id}/complete`);
    return data.data;
  },
  fifoAllocate: async (payload) => {
    const { data } = await api.post('/inventory/fifo/allocate', payload);
    return data.data;
  },
  fifoConsume: async (payload) => {
    const { data } = await api.post('/inventory/fifo/consume', payload);
    return data.data;
  },
  fifoQueue: async (params = {}) => {
    const { data } = await api.get('/inventory/fifo', { params });
    return data.data;
  },
  usedItems: async (params = {}) => {
    const { data } = await api.get('/inventory/used', { params });
    return data.data;
  },
  batchTransactions: async (identifier, params = {}) => {
    const { data } = await api.get(`/inventory/${identifier}/transactions`, { params });
    return data.data;
  },
};
