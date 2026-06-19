import { contextBridge, ipcRenderer } from 'electron'
import type { Api } from '../shared/types'

const api: Api = {
  getVaultPath: () => ipcRenderer.invoke('vault:get'),
  chooseVault: () => ipcRenderer.invoke('vault:choose'),
  readConfig: () => ipcRenderer.invoke('config:read'),
  writeConfig: (config) => ipcRenderer.invoke('config:write', config),

  listClients: () => ipcRenderer.invoke('client:list'),
  createClient: (name) => ipcRenderer.invoke('client:create', name),
  readClient: (id) => ipcRenderer.invoke('client:read', id),
  writeClient: (client) => ipcRenderer.invoke('client:write', client),
  renameClient: (id, name) => ipcRenderer.invoke('client:rename', id, name),
  deleteClient: (id) => ipcRenderer.invoke('client:delete', id),
  openClientFolder: (id) => ipcRenderer.invoke('client:openFolder', id),

  readNotes: (id) => ipcRenderer.invoke('notes:read', id),
  writeNotes: (id, md) => ipcRenderer.invoke('notes:write', id, md),

  listPdfs: (id) => ipcRenderer.invoke('pdf:list', id),
  addPdf: (id) => ipcRenderer.invoke('pdf:add', id),
  openPdf: (id, filename) => ipcRenderer.invoke('pdf:open', id, filename),
  extractPdfText: (id, filename) => ipcRenderer.invoke('pdf:extractText', id, filename),

  aiExtract: (text, fields) => ipcRenderer.invoke('ai:extract', text, fields),

  readActiveMonth: () => ipcRenderer.invoke('time:active'),
  listArchives: () => ipcRenderer.invoke('time:archives'),
  readArchive: (period) => ipcRenderer.invoke('time:archive', period),
  addTimeEntry: (entry) => ipcRenderer.invoke('time:add', entry),
  updateTimeEntry: (entry) => ipcRenderer.invoke('time:update', entry),
  deleteTimeEntry: (id) => ipcRenderer.invoke('time:delete', id),
  exportMonthCsv: (period) => ipcRenderer.invoke('time:exportCsv', period)
}

contextBridge.exposeInMainWorld('api', api)
