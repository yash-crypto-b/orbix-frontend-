const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electron', {
  isElectron: true,
  updates: {
    getState: () => ipcRenderer.invoke('orbix:get-update-state'),
    installUpdate: () => ipcRenderer.invoke('orbix:install-update'),
    onStateChange: (listener) => {
      const wrapped = (_event, state) => listener(state);
      ipcRenderer.on('orbix:update-state', wrapped);
      return () => ipcRenderer.removeListener('orbix:update-state', wrapped);
    },
  },
});
