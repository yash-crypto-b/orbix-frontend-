import api from './axiosInstance';

// Contractor-wide financial reporting. The backend resolves "me" to the
// caller's verified database user id, so no client-supplied owner id is
// trusted (and no auth-token id leaks into the query).
export const financialDashboardApi = {
  get: async () => {
    const { data } = await api.get('/contractors/me/financial-dashboard');
    return data.data;
  },
};
