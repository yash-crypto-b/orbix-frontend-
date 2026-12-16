import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuthStore } from '../store/authStore';
import { useProjectStore, getActiveProjectId } from '../store/projectStore';
import { isElectron, navigateAppPath } from '../lib/runtime';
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


let refreshPromise = null;

const isAuthEndpoint = (url = '') => /\/auth\/(login|register|refresh-token)(\?|$)/.test(url);

// The current route in either router mode: pathname under BrowserRouter,
// hash route under the desktop HashRouter build.
const routerIsActive = (path) => {
  if (typeof window === 'undefined') return false;
  if (window.location.protocol === 'file:') {
    return (window.location.hash || '').replace(/^#/, '') === path;
  }
  return window.location.pathname === path;
};

function applyAuth(config) {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }

  // Active project context: every operational request carries the verified
  // project id (§38). The backend resolves it through a validated project
  // membership — spoofing this header cannot reveal another project's data.
  const activeProjectId = getActiveProjectId();
  if (activeProjectId) {
    config.headers = config.headers || {};
    config.headers['X-Project-Id'] = activeProjectId;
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

    // Direct-URL / cross-project attacks are caught SERVER-side (spec TEST 9):
    // a 403 PROJECT_ACCESS_DENIED from the project-access middleware
    // invalidates the active project locally and returns the user to the
    // workspace picker. Ordinary role denials stay untouched.
    const deniedProjectCode = error?.response?.data?.error?.code || error?.response?.data?.code;
    if (status === 403 && deniedProjectCode === 'PROJECT_ACCESS_DENIED' && getActiveProjectId()) {
      toast.error("You don't have access to this project.", { id: 'project-access-denied' });
      useProjectStore.getState().clearProjectState();
      if (!routerIsActive('/projects')) {
        navigateAppPath('/projects');
      }
      return Promise.reject(error);
    }

    if (status !== 401 || originalRequest?._retry || isAuthEndpoint(requestUrl)) {
      return Promise.reject(error);
    }

    const refreshToken = useAuthStore.getState().refreshToken;
    if (!refreshToken) {
      useAuthStore.getState().logout();
      useProjectStore.getState().clearProjectState();
      navigateAppPath('/');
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
      useProjectStore.getState().clearProjectState();
      toast.error('Your session expired. Please sign in again.');
      navigateAppPath('/');
      return Promise.reject(refreshError);
    }
  }
);

export default api;
