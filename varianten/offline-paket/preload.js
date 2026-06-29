const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('vaultAPI', {
  getVaultPath: () => ipcRenderer.invoke('vault:getPath'),
  loadClients: (defaults) => ipcRenderer.invoke('vault:loadClients', defaults),
  saveClients: (clients) => ipcRenderer.invoke('vault:saveClients', clients),
  exportZeitDocx: (payload) => ipcRenderer.invoke('vault:exportZeitDocx', payload),
  exportBrief: (payload) => ipcRenderer.invoke('vault:exportBrief', payload),
  pickSignatureImage: () => ipcRenderer.invoke('vault:pickSignatureImage'),
  loadSettings: (defaults) => ipcRenderer.invoke('vault:loadSettings', defaults),
  saveSettings: (settings) => ipcRenderer.invoke('vault:saveSettings', settings),
  loadBeteiligte: () => ipcRenderer.invoke('vault:loadBeteiligte'),
  saveBeteiligte: (list) => ipcRenderer.invoke('vault:saveBeteiligte', list),
  loadTemplates: (defaults) => ipcRenderer.invoke('vault:loadTemplates', defaults),
  saveTemplates: (list) => ipcRenderer.invoke('vault:saveTemplates', list),
});
