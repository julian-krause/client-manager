import { app, BrowserWindow, ipcMain, dialog, shell } from 'electron'
import path from 'path'
import { existsSync } from 'fs'
import type { Api, Client, TimeEntry, FieldDef, AppConfig } from '../shared/types'
import {
  getVaultPath,
  setVaultPath,
  initVault,
  readConfig,
  writeConfig
} from './vault'
import * as clients from './clients'
import * as pdf from './pdf'
import * as time from './time'
import { aiExtract } from './ai'

let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 820,
    minHeight: 560,
    show: false,
    backgroundColor: '#1a1a1f',
    autoHideMenuBar: true,
    title: 'Client Manager',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => mainWindow?.show())

  // Open external links (e.g. mailto:) in the OS default app, not a new window.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (!url.startsWith('file://')) {
      void shell.openExternal(url)
      return { action: 'deny' }
    }
    return { action: 'allow' }
  })

  if (process.env['ELECTRON_RENDERER_URL']) {
    void mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    void mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }
}

/** Wrap a handler so thrown errors travel to the renderer as a clean message. */
function handle<T extends unknown[], R>(
  channel: string,
  fn: (...args: T) => Promise<R> | R
): void {
  ipcMain.handle(channel, async (_evt, ...args: unknown[]) => {
    try {
      return await fn(...(args as T))
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      throw new Error(message)
    }
  })
}

function registerIpc(): void {
  // vault + config
  handle('vault:get', () => getVaultPath())
  handle('vault:choose', async () => {
    const result = await dialog.showOpenDialog(mainWindow!, {
      title: 'Datenordner (Vault) wählen oder erstellen',
      properties: ['openDirectory', 'createDirectory']
    })
    if (result.canceled || result.filePaths.length === 0) return null
    const chosen = result.filePaths[0]
    if (!existsSync(chosen)) return null
    await setVaultPath(chosen)
    await initVault(chosen)
    return chosen
  })
  handle('config:read', () => readConfig())
  handle('config:write', (config: AppConfig) => writeConfig(config))

  // clients
  handle('client:list', () => clients.listClients())
  handle('client:create', (name: string) => clients.createClient(name))
  handle('client:read', (id: string) => clients.readClient(id))
  handle('client:write', (client: Client) => clients.writeClient(client))
  handle('client:rename', (id: string, name: string) => clients.renameClient(id, name))
  handle('client:delete', (id: string) => clients.deleteClient(id))
  handle('client:openFolder', (id: string) => clients.openClientFolder(id))

  // notes
  handle('notes:read', (id: string) => clients.readNotes(id))
  handle('notes:write', (id: string, md: string) => clients.writeNotes(id, md))

  // pdfs
  handle('pdf:list', (id: string) => pdf.listPdfs(id))
  handle('pdf:add', (id: string) => pdf.addPdf(id))
  handle('pdf:open', (id: string, filename: string) => pdf.openPdf(id, filename))
  handle('pdf:extractText', (id: string, filename: string) => pdf.extractPdfText(id, filename))

  // ai
  handle('ai:extract', (text: string, fields: FieldDef[]) => aiExtract(text, fields))

  // time
  handle('time:active', () => time.readActiveMonth())
  handle('time:archives', () => time.listArchives())
  handle('time:archive', (period: string) => time.readArchive(period))
  handle('time:add', (entry: Omit<TimeEntry, 'id' | 'timestamp'>) => time.addTimeEntry(entry))
  handle('time:update', (entry: TimeEntry) => time.updateTimeEntry(entry))
  handle('time:delete', (id: string) => time.deleteTimeEntry(id))
  handle('time:exportCsv', (period: string) => time.exportMonthCsv(period))
}

// Keep the Api type honest: this object's shape mirrors `Api`.
// (Compile-time check only; not used at runtime.)
const _apiShapeCheck: Record<keyof Api, true> = {
  getVaultPath: true,
  chooseVault: true,
  readConfig: true,
  writeConfig: true,
  listClients: true,
  createClient: true,
  readClient: true,
  writeClient: true,
  renameClient: true,
  deleteClient: true,
  openClientFolder: true,
  readNotes: true,
  writeNotes: true,
  listPdfs: true,
  addPdf: true,
  openPdf: true,
  extractPdfText: true,
  aiExtract: true,
  readActiveMonth: true,
  listArchives: true,
  readArchive: true,
  addTimeEntry: true,
  updateTimeEntry: true,
  deleteTimeEntry: true,
  exportMonthCsv: true
}
void _apiShapeCheck

app.whenReady().then(async () => {
  registerIpc()
  // Run the monthly rollover at launch if a vault is already configured.
  try {
    if (await getVaultPath()) await time.rolloverIfNeeded()
  } catch {
    // first run / no vault yet — handled by the UI
  }
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
