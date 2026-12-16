export const isElectron = () => {
  if (typeof window === 'undefined') return false;

  return window.location.protocol === 'file:'
    || window.navigator.userAgent.includes('Electron')
    || Boolean(window.electron);
};

// Router-mode-aware programmatic navigation for code OUTSIDE the React
// component tree (axios interceptors). The browser build uses BrowserRouter
// (path navigation); the desktop build runs under HashRouter on a file://
// origin, where `location.assign('/x')` would hit the filesystem root —
// always drive the route through the location hash instead.
export const navigateAppPath = (path) => {
  if (typeof window === 'undefined') return;

  const cleanPath = String(path || '/').startsWith('/') ? String(path) : `/${String(path)}`;

  if (window.location.protocol === 'file:') {
    window.location.hash = `#${cleanPath}`;
    return;
  }

  window.location.assign(cleanPath);
};
