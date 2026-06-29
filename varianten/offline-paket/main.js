const { app, BrowserWindow, dialog, ipcMain } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { Document, Paragraph, TextRun: _TextRun, AlignmentType, Packer, ImageRun, HorizontalPositionRelativeFrom, VerticalPositionRelativeFrom, HorizontalPositionAlign, TextWrappingType, TextWrappingSide, TabStopType, PageOrientation } = require('docx');

const DOCX_FONT = 'Helvetica';

// Wrapper that injects the Helvetica font into every TextRun so we don't have
// to remember it at every call-site (Word ignores document defaults when a
// run sets its own size/bold/etc).
function TextRun(opts) {
  if (typeof opts === 'string') return new _TextRun({ text: opts, font: DOCX_FONT });
  return new _TextRun({ ...opts, font: opts && opts.font ? opts.font : DOCX_FONT });
}

const DOCX_STYLES = {
  default: {
    document: { run: { font: DOCX_FONT } },
  },
};

function parseDataUrlToBuffer(dataUrl) {
  const m = /^data:image\/(\w+);base64,(.+)$/.exec(dataUrl || '');
  if (!m) return null;
  try { return Buffer.from(m[2], 'base64'); } catch { return null; }
}

function makeFloatingSignature(dataUrl) {
  const buf = parseDataUrlToBuffer(dataUrl);
  if (!buf) return null;
  return new Paragraph({
    children: [
      new ImageRun({
        data: buf,
        transformation: { width: 220, height: 80 },
        floating: {
          horizontalPosition: { relative: HorizontalPositionRelativeFrom.MARGIN, align: HorizontalPositionAlign.LEFT },
          verticalPosition:   { relative: VerticalPositionRelativeFrom.PAGE,     offset: 8600000 },
          wrap: { type: TextWrappingType.NONE, side: TextWrappingSide.BOTH_SIDES },
          behindDocument: false,
          allowOverlap: true,
        },
      }),
    ],
  });
}

function makeLines(text, opts = {}) {
  const lines = (text || '').split('\n').map(s => s.replace(/\s+$/, ''));
  // strip trailing blank lines
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  return lines.map(line => new Paragraph({
    alignment: opts.alignment,
    children: [new TextRun({ text: line, size: opts.size || 22, bold: !!opts.bold })],
  }));
}

function blank() {
  return new Paragraph({ children: [new TextRun('')] });
}

function buildBriefDocx({ recipient, subject, body, ownAnschrift, signatur, signaturImage }) {
  const children = [];

  // Recipient — top left
  for (const p of makeLines(recipient)) children.push(p);

  // Own anschrift — right-aligned, just below
  if (ownAnschrift && ownAnschrift.trim()) {
    children.push(blank());
    for (const p of makeLines(ownAnschrift, { alignment: AlignmentType.RIGHT })) children.push(p);
  }

  children.push(blank());

  // Date right-aligned
  const today = new Date();
  const dateDE = String(today.getDate()).padStart(2, '0') + '.' + String(today.getMonth() + 1).padStart(2, '0') + '.' + today.getFullYear();
  children.push(new Paragraph({
    alignment: AlignmentType.RIGHT,
    children: [new TextRun({ text: dateDE, size: 22 })],
  }));
  children.push(blank());

  // Subject
  if (subject) {
    children.push(new Paragraph({ children: [new TextRun({ text: subject, bold: true, size: 24 })] }));
    children.push(blank());
  }

  // Body
  for (const p of makeLines(body)) children.push(p);

  // Inline text signature (closing salutation, printed name, etc.)
  if (signatur && signatur.trim()) {
    children.push(blank());
    children.push(blank());
    for (const p of makeLines(signatur)) children.push(p);
  }

  // Floating signature image (bottom-left of page, does not affect text flow)
  const sigImg = makeFloatingSignature(signaturImage);
  if (sigImg) children.push(sigImg);

  return new Document({ styles: DOCX_STYLES, sections: [{ children }] });
}

const CONFIG_FILE = path.join(app.getPath('userData'), 'config.json');
const CLIENTS_FILENAME = 'clients.json';

let vaultPath = null;

function readConfig() {
  try {
    return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
  } catch {
    return {};
  }
}

function writeConfig(cfg) {
  fs.mkdirSync(path.dirname(CONFIG_FILE), { recursive: true });
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2));
}

async function pickVaultFolder() {
  const cfg = readConfig();
  const result = await dialog.showOpenDialog({
    title: 'Vault-Ordner wählen',
    message: 'Ordner für die Mandantendaten auswählen',
    buttonLabel: 'Vault verwenden',
    properties: ['openDirectory', 'createDirectory'],
    defaultPath: cfg.lastVault && fs.existsSync(cfg.lastVault) ? cfg.lastVault : app.getPath('documents'),
  });
  if (result.canceled || !result.filePaths.length) return null;
  const chosen = result.filePaths[0];
  writeConfig({ ...cfg, lastVault: chosen });
  return chosen;
}

function clientsFile() {
  return path.join(vaultPath, CLIENTS_FILENAME);
}

ipcMain.handle('vault:getPath', () => vaultPath);

ipcMain.handle('vault:loadClients', (_e, defaults) => {
  try {
    const file = clientsFile();
    if (!fs.existsSync(file)) {
      fs.writeFileSync(file, JSON.stringify(defaults ?? [], null, 2));
      return defaults ?? [];
    }
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    console.error('loadClients failed:', err);
    return defaults ?? [];
  }
});

ipcMain.handle('vault:saveClients', (_e, clients) => {
  try {
    fs.mkdirSync(vaultPath, { recursive: true });
    fs.writeFileSync(clientsFile(), JSON.stringify(clients, null, 2));
    return true;
  } catch (err) {
    console.error('saveClients failed:', err);
    return false;
  }
});

const SETTINGS_FILENAME = 'settings.json';
const BETEILIGTE_FILENAME = 'beteiligte.json';

function settingsFile() {
  return path.join(vaultPath, SETTINGS_FILENAME);
}

function beteiligteFile() {
  return path.join(vaultPath, BETEILIGTE_FILENAME);
}

ipcMain.handle('vault:loadBeteiligte', () => {
  try {
    const f = beteiligteFile();
    if (!fs.existsSync(f)) return [];
    return JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch (err) {
    console.error('loadBeteiligte failed:', err);
    return [];
  }
});

const TEMPLATES_FILENAME = 'templates.json';

function templatesFile() {
  return path.join(vaultPath, TEMPLATES_FILENAME);
}

ipcMain.handle('vault:loadTemplates', (_e, defaults) => {
  try {
    const f = templatesFile();
    if (!fs.existsSync(f)) {
      fs.writeFileSync(f, JSON.stringify(defaults ?? [], null, 2));
      return defaults ?? [];
    }
    return JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch (err) {
    console.error('loadTemplates failed:', err);
    return defaults ?? [];
  }
});

ipcMain.handle('vault:saveTemplates', (_e, list) => {
  try {
    fs.mkdirSync(vaultPath, { recursive: true });
    fs.writeFileSync(templatesFile(), JSON.stringify(list, null, 2));
    return true;
  } catch (err) {
    console.error('saveTemplates failed:', err);
    return false;
  }
});

ipcMain.handle('vault:saveBeteiligte', (_e, list) => {
  try {
    fs.mkdirSync(vaultPath, { recursive: true });
    fs.writeFileSync(beteiligteFile(), JSON.stringify(list, null, 2));
    return true;
  } catch (err) {
    console.error('saveBeteiligte failed:', err);
    return false;
  }
});

ipcMain.handle('vault:loadSettings', (_e, defaults) => {
  try {
    const f = settingsFile();
    if (!fs.existsSync(f)) {
      fs.writeFileSync(f, JSON.stringify(defaults ?? {}, null, 2));
      return defaults ?? {};
    }
    return JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch (err) {
    console.error('loadSettings failed:', err);
    return defaults ?? {};
  }
});

ipcMain.handle('vault:saveSettings', (_e, settings) => {
  try {
    fs.mkdirSync(vaultPath, { recursive: true });
    fs.writeFileSync(settingsFile(), JSON.stringify(settings, null, 2));
    return true;
  } catch (err) {
    console.error('saveSettings failed:', err);
    return false;
  }
});

ipcMain.handle('vault:exportBrief', async (_e, payload) => {
  const { recipient, subject, body, ownAnschrift, signatur, signaturImage, suggestedName } = payload || {};
  const result = await dialog.showSaveDialog({
    title: 'Brief speichern',
    defaultPath: path.join(vaultPath, suggestedName || 'Brief.docx'),
    filters: [{ name: 'Word-Dokument', extensions: ['docx'] }],
  });
  if (result.canceled || !result.filePath) return null;
  const doc = buildBriefDocx({ recipient, subject, body, ownAnschrift, signatur, signaturImage });
  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(result.filePath, buffer);
  return result.filePath;
});

ipcMain.handle('vault:pickSignatureImage', async () => {
  const result = await dialog.showOpenDialog({
    title: 'Signatur-Bild wählen',
    properties: ['openFile'],
    filters: [{ name: 'PNG-Bild', extensions: ['png'] }],
  });
  if (result.canceled || !result.filePaths.length) return null;
  try {
    const buf = fs.readFileSync(result.filePaths[0]);
    return 'data:image/png;base64,' + buf.toString('base64');
  } catch (err) {
    console.error('pickSignatureImage failed:', err);
    return null;
  }
});

function buildZeitDocx({ clientName, entries }) {
  const sorted = (entries || []).slice().sort((a, b) => {
    const p = s => { const [d, mo, y] = (s || '').split('.'); return new Date(+y, +mo - 1, +d).getTime() || 0; };
    return p(a.datum) - p(b.datum);
  });

  // DXA units (1/1440 inch). A4 portrait: 11906 × 16838 dxa.
  // With default 1" left+right margins (1440 each), content width = 9026 dxa.
  const PAGE_W       = 11906;
  const PAGE_H       = 16838;
  const MARGIN       = 1440;
  const DATE_MID_TAB = 1100;
  const ACTIVITY_TAB = 2200;
  const VALUE_TAB    = 7500;                 // left-aligned column for min / €

  const tabStops = [
    { type: TabStopType.LEFT, position: DATE_MID_TAB },
    { type: TabStopType.LEFT, position: ACTIVITY_TAB },
    { type: TabStopType.LEFT, position: VALUE_TAB },
  ];

  const children = [];
  children.push(new Paragraph({
    alignment: AlignmentType.CENTER,
    children: [new TextRun({ text: 'Zeiterfassung ' + (clientName || ''), bold: true, size: 40 })],
  }));
  // Blank paragraph (Enter) after the heading.
  children.push(new Paragraph({ children: [new TextRun('')] }));

  const fmtEuroDE = (n) => {
    const v = +n || 0;
    const [int, dec] = v.toFixed(2).split('.');
    return int.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + dec + ' €';
  };

  let prevDate = null;
  for (const z of sorted) {
    const isNewGroup = z.datum !== prevDate;
    const activity = (z.beschreibung || '') + (z.beteiligter ? ' — ' + z.beteiligter : '');
    const value = (z.type === 'kosten' || z.type === 'fahrt')
      ? fmtEuroDE(z.kosten)
      : ((z.minuten || 0) + ' min');

    const runs = isNewGroup
      ? [
          new TextRun({ text: z.datum || '', size: 22 }),
          new TextRun({ text: '\t',           size: 22 }),
          new TextRun({ text: activity,       size: 22 }),
          new TextRun({ text: '\t',           size: 22 }),
          new TextRun({ text: value,          size: 22 }),
        ]
      : [
          new TextRun({ text: '\t\t',         size: 22 }),
          new TextRun({ text: activity,       size: 22 }),
          new TextRun({ text: '\t',           size: 22 }),
          new TextRun({ text: value,          size: 22 }),
        ];

    children.push(new Paragraph({
      tabStops,
      indent: { left: ACTIVITY_TAB, hanging: ACTIVITY_TAB },
      children: runs,
    }));

    // Optional notizen line under the entry (italic, indented to activity column).
    if (z.notizen && z.notizen.trim()) {
      children.push(new Paragraph({
        tabStops,
        indent: { left: ACTIVITY_TAB, hanging: ACTIVITY_TAB },
        children: [
          new TextRun({ text: '\t\t', size: 22 }),
          new TextRun({ text: z.notizen, italics: true, size: 20, color: '6B6863' }),
        ],
      }));
    }

    // Blank paragraph after every entry (Enter).
    children.push(new Paragraph({ children: [new TextRun('')] }));

    prevDate = z.datum;
  }

  return new Document({
    styles: DOCX_STYLES,
    sections: [{
      properties: {
        page: {
          size: { orientation: PageOrientation.PORTRAIT, width: PAGE_W, height: PAGE_H },
          margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN },
        },
      },
      children,
    }],
  });
}

ipcMain.handle('vault:exportZeitDocx', async (_e, payload) => {
  const { clientName, entries, suggestedName } = payload || {};
  const result = await dialog.showSaveDialog({
    title: 'Zeiterfassung exportieren',
    defaultPath: path.join(vaultPath, suggestedName || 'Zeiterfassung.docx'),
    filters: [{ name: 'Word-Dokument', extensions: ['docx'] }],
  });
  if (result.canceled || !result.filePath) return null;
  const doc = buildZeitDocx({ clientName, entries });
  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(result.filePath, buffer);
  return result.filePath;
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    title: 'Mandantenverwaltung',
    backgroundColor: '#f0efed',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

app.whenReady().then(async () => {
  vaultPath = await pickVaultFolder();
  if (!vaultPath) {
    app.quit();
    return;
  }
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
