import api from './axiosInstance';

export const dashboardApi = {
  summary: async () => {
    const { data } = await api.get('/dashboard/summary');
    return data.data;
  },
};
