import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuthStore } from '../store/authStore';
import { isElectron } from '../lib/runtime';
import getDeviceId from '../utils/deviceId';

const resolveBaseURL = () => {
  const configuredBaseUrl = import.meta.env.VITE_API_URL;
  if (configuredBaseUrl) {
    return configuredBaseUrl;
  }

  if (isElectron() || typeof window === 'undefined' || !window.location || window.location.origin === 'null') {
    return 'http://localhost:5000/api/v1';
  }

  return '/api/v1';
};

const api = axios.create({
  baseURL: resolveBaseURL(),
  timeout: 10000,
});

// Scan telemetry: lets the backend rate-limit and audit batch lookups per
// scanning device instead of per IP (whole warehouse LANs share one IP).
api.defaults.headers.common['X-Device-Id'] = getDeviceId();

console.info('[Orbix] API base URL:', api.defaults.baseURL);

let refreshPromise = null;

const isAuthEndpoint = (url = '') => /\/auth\/(login|register|refresh-token)(\?|$)/.test(url);

function applyAuth(config) {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}

api.interceptors.request.use(applyAuth);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (!error.response) {
      const target = `${originalRequest?.baseURL || api.defaults.baseURL || ''}${originalRequest?.url || ''}`;
      console.error('[Orbix] API request failed:', {
        target,
        message: error.message,
        code: error.code,
      });
    }
    const status = error?.response?.status;
    const requestUrl = originalRequest?.url || '';

    if (status !== 401 || originalRequest?._retry || isAuthEndpoint(requestUrl)) {
      return Promise.reject(error);
    }

    const refreshToken = useAuthStore.getState().refreshToken;
    if (!refreshToken) {
      useAuthStore.getState().logout();
      window.location.assign('/');
      return Promise.reject(error);
    }

    try {
      originalRequest._retry = true;

      if (!refreshPromise) {
        refreshPromise = axios
          .post(`${api.defaults.baseURL}/auth/refresh-token`, { refreshToken })
          .then((response) => response.data?.data)
          .finally(() => {
            refreshPromise = null;
          });
      }

      const refreshed = await refreshPromise;
      useAuthStore.getState().setTokens(refreshed);

      originalRequest.headers = originalRequest.headers || {};
      originalRequest.headers.Authorization = `Bearer ${refreshed.accessToken}`;

      return api(originalRequest);
    } catch (refreshError) {
      useAuthStore.getState().logout();
      toast.error('Your session expired. Please sign in again.');
      window.location.assign('/');
      return Promise.reject(refreshError);
    }
  }
);

export default api;
