export const isElectron = () => {
  if (typeof window === 'undefined') return false;

  return window.location.protocol === 'file:'
    || window.navigator.userAgent.includes('Electron')
    || Boolean(window.electron);
};
