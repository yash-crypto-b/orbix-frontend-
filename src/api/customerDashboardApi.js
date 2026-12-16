import api from './axiosInstance';

// The active project is supplied by the axios interceptor (X-Project-Id) and
// re-verified server-side; no project id is passed from the page.
export const customerDashboardApi = {
  get: async () => {
    const { data } = await api.get('/customer/dashboard');
    return data.data;
  },
};
