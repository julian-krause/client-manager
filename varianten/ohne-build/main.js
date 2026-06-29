// Electron main process — privileged backend for the client manager.
// All filesystem mutations are atomic (write to .tmp + rename) and exposed
// to the renderer through ipcMain handlers that return { ok, data } | { ok, error }.

const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const os = require('os');

// ── Vault location bookkeeping ──────────────────────────────────────────────
const APP_STATE_PATH = path.join(app.getPath('userData'), 'app-state.json');

function readAppState() {
  try { return JSON.parse(fs.readFileSync(APP_STATE_PATH, 'utf8')); }
  catch { return {}; }
}
function writeAppState(s) {
  try { fs.mkdirSync(path.dirname(APP_STATE_PATH), { recursive: true }); } catch {}
  fs.writeFileSync(APP_STATE_PATH, JSON.stringify(s, null, 2));
}

let vaultPath = readAppState().vaultPath || null;

// ── Atomic JSON helpers ─────────────────────────────────────────────────────
async function readJson(p, fallback) {
  try {
    const txt = await fsp.readFile(p, 'utf8');
    return JSON.parse(txt);
  } catch (e) {
    if (e.code === 'ENOENT' && fallback !== undefined) return fallback;
    throw e;
  }
}
async function writeJsonAtomic(p, obj) {
  await fsp.mkdir(path.dirname(p), { recursive: true });
  const tmp = p + '.tmp-' + process.pid + '-' + Date.now();
  await fsp.writeFile(tmp, JSON.stringify(obj, null, 2));
  await fsp.rename(tmp, p);
}
async function writeTextAtomic(p, text) {
  await fsp.mkdir(path.dirname(p), { recursive: true });
  const tmp = p + '.tmp-' + process.pid + '-' + Date.now();
  await fsp.writeFile(tmp, text);
  await fsp.rename(tmp, p);
}

// ── Slug + id helpers ───────────────────────────────────────────────────────
function slugify(name) {
  return String(name)
    .toLowerCase()
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/ß/g, 'ss').replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || 'mandant';
}
function uid(prefix = 'id') {
  return prefix + '_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}
function todayIso() { return new Date().toISOString().slice(0, 10); }

// ── Default config + example client ─────────────────────────────────────────
function defaultConfig() {
  return {
    version: 1,
    language: 'de',
    theme: 'light',
    fieldDefs: [
      { key: 'email',        label: 'E-Mail' },
      { key: 'caseNumber',   label: 'Aktenzeichen' },
      { key: 'phone',        label: 'Telefon' },
      { key: 'address',      label: 'Adresse' },
      { key: 'dateOfBirth',  label: 'Geburtsdatum' },
    ],
    activities: [
      { id: uid('act'), name: 'Brief lesen',       defaultMinutes: 15, perPage: true,  needsAddress: false },
      { id: uid('act'), name: 'Brief schreiben',   defaultMinutes: 15, perPage: true,  needsAddress: false },
      { id: uid('act'), name: 'Dokument schreiben',defaultMinutes: 30, perPage: false, needsAddress: false },
      { id: uid('act'), name: 'Telefonat',         defaultMinutes: 10, perPage: false, needsAddress: false },
      { id: uid('act'), name: 'Besprechung',       defaultMinutes: 60, perPage: false, needsAddress: false },
      { id: uid('act'), name: 'Außentermin',       defaultMinutes: 60, perPage: false, needsAddress: true  },
      { id: uid('act'), name: 'Besichtigung',      defaultMinutes: 45, perPage: false, needsAddress: true  },
    ],
    roles: ['Erbe', 'Miterbe', 'Gläubiger', 'Bank', 'Notar', 'Anwalt', 'Betreuer'],
    costTypes: [
      { id: uid('cst'), kind: 'porto',   name: 'Porto' },
      { id: uid('cst'), kind: 'telefon', name: 'Telefonkosten' },
      { id: uid('cst'), kind: 'fahrt',   name: 'Fahrtkosten' },
    ],
    kmRate: 0.42,
    briefMinutesPerPage: 3,
    briefkopf: { sender: '', address: '', logo: '', footer: '' },
    emailTemplates: [
      { id: uid('tpl'), name: 'Standard', subject: 'Mandat {name} — {caseNumber}',
        body: 'Sehr geehrte Damen und Herren,\n\nin der Sache {name} (Aktenzeichen {caseNumber}) ...\n\nMit freundlichen Grüßen' },
    ],
    ai: { mode: 'off', hostedApiKey: '', hostedModel: 'claude-sonnet-4-6', localUrl: 'http://localhost:11434', localModel: 'llama3.1' },
  };
}

function exampleClient() {
  const slug = 'max-mustermann';
  const inFiveDays = new Date(Date.now() + 5 * 86400 * 1000).toISOString().slice(0, 10);
  return {
    slug,
    client: {
      name: 'Max Mustermann',
      slug,
      fields: {
        email: 'max@mustermann.de',
        caseNumber: 'AZ-2025-001',
        phone: '+49 89 123 456 78',
        address: 'Musterstraße 12, 80331 München',
        dateOfBirth: '1942-04-12',
      },
      courts: {
        nachlassgericht: {
          name: 'Amtsgericht München',
          aktenzeichen: 'VI 1234/25',
          adresse: 'Maxburgstraße 4, 80333 München',
          telefon: '+49 89 5597-1',
          email: 'poststelle@ag-m.bayern.de',
          note: '',
        },
      },
    },
    notes: '# Notizen\n\nErste Eindrücke zum Mandat.\n',
    beteiligte: [
      { id: uid('p'), rolle: 'Erbe',      name: 'Klaus Mustermann',  adresse: 'Beispielweg 3, 80331 München', telefon: '', email: 'k.mustermann@mail.de', note: '' },
      { id: uid('p'), rolle: 'Notar',     name: 'Dr. A. Schmitt',    adresse: '',                              telefon: '', email: 'kanzlei@schmitt.de',  note: '' },
    ],
    konto: { konten: [], versicherungen: [], zahlungen: [], transaktionen: [], schulden: [] },
    events: [
      { id: uid('ev'), name: 'Erbschaftsannahme-Frist', datum: inFiveDays },
    ],
    timeEntries: [
      { id: uid('te'), kind: 'time', date: todayIso(), activity: 'Brief lesen',    minutes: 15, minutesOverridden: false, pages: 5, note: 'Sichtung erste Post',     timestamp: Date.now() },
      { id: uid('te'), kind: 'cost', date: todayIso(), costType: 'fahrt',          amount: 8.40, km: 20, note: 'Fahrt zum Amtsgericht', timestamp: Date.now() },
    ],
  };
}

// ── Vault layout ────────────────────────────────────────────────────────────
function vp(...segs) { return path.join(vaultPath, ...segs); }
function clientDir(slug) { return vp('clients', slug); }

async function ensureVaultInitialised() {
  if (!vaultPath) throw new Error('No vault selected');
  await fsp.mkdir(vp('clients'), { recursive: true });

  const cfgPath = vp('config.json');
  let isFresh = false;
  try { await fsp.access(cfgPath); }
  catch { isFresh = true; await writeJsonAtomic(cfgPath, defaultConfig()); }

  const regPath = vp('registries.json');
  try { await fsp.access(regPath); }
  catch { await writeJsonAtomic(regPath, { courts: [], participants: [] }); }

  if (isFresh) {
    const ex = exampleClient();
    const dir = clientDir(ex.slug);
    await fsp.mkdir(path.join(dir, 'pdfs'), { recursive: true });
    await writeJsonAtomic(path.join(dir, 'client.json'), ex.client);
    await writeTextAtomic(path.join(dir, 'notes.md'), ex.notes);
    await writeJsonAtomic(path.join(dir, 'beteiligte.json'), ex.beteiligte);
    await writeJsonAtomic(path.join(dir, 'konto.json'), ex.konto);
    await writeJsonAtomic(path.join(dir, 'events.json'), ex.events);
    await writeJsonAtomic(path.join(dir, 'time-entries.json'), ex.timeEntries);
    // Upsert registry
    const reg = { courts: [], participants: [] };
    if (ex.client.courts.nachlassgericht) reg.courts.push(ex.client.courts.nachlassgericht);
    ex.beteiligte.forEach(b => { const { id, ...rest } = b; reg.participants.push(rest); });
    await writeJsonAtomic(regPath, reg);
  }
}

// ── Wrapper for envelope returns ────────────────────────────────────────────
function ok(data) { return { ok: true, data }; }
function fail(err) {
  const message = err && err.message ? err.message : String(err);
  return { ok: false, error: message };
}
function handle(channel, fn) {
  ipcMain.handle(channel, async (_e, ...args) => {
    try { return ok(await fn(...args)); }
    catch (e) { console.error('[handler ' + channel + ']', e); return fail(e); }
  });
}

// ── IPC handlers ────────────────────────────────────────────────────────────
handle('app:getInitial', async () => {
  if (!vaultPath) return { vaultPath: null, ready: false };
  try {
    await ensureVaultInitialised();
    const config = await readJson(vp('config.json'));
    return { vaultPath, ready: true, config };
  } catch (e) {
    return { vaultPath, ready: false, error: e.message };
  }
});

handle('vault:choose', async () => {
  const r = await dialog.showOpenDialog({
    title: 'Vault-Ordner wählen',
    properties: ['openDirectory', 'createDirectory'],
  });
  if (r.canceled || !r.filePaths[0]) return { changed: false };
  vaultPath = r.filePaths[0];
  writeAppState({ vaultPath });
  await ensureVaultInitialised();
  return { changed: true, vaultPath };
});

handle('vault:reveal', async () => {
  if (!vaultPath) throw new Error('No vault');
  shell.openPath(vaultPath);
});

handle('config:get', async () => readJson(vp('config.json'), defaultConfig()));
handle('config:save', async (cfg) => { await writeJsonAtomic(vp('config.json'), cfg); });

handle('clients:list', async () => {
  const entries = await fsp.readdir(vp('clients'), { withFileTypes: true }).catch(() => []);
  const out = [];
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    try {
      const cl = await readJson(path.join(vp('clients'), e.name, 'client.json'));
      out.push({ slug: e.name, name: cl.name, fields: cl.fields || {} });
    } catch {}
  }
  out.sort((a, b) => a.name.localeCompare(b.name, 'de'));
  return out;
});

handle('clients:create', async (name) => {
  if (!name || !name.trim()) throw new Error('Name fehlt');
  let slug = slugify(name);
  let suffix = 1;
  while (true) {
    const dir = clientDir(slug);
    try { await fsp.access(dir); slug = slugify(name) + '-' + (++suffix); }
    catch { break; }
  }
  const dir = clientDir(slug);
  await fsp.mkdir(path.join(dir, 'pdfs'), { recursive: true });
  const config = await readJson(vp('config.json'));
  const fields = {};
  (config.fieldDefs || []).forEach(f => { fields[f.key] = ''; });
  const client = { name: name.trim(), slug, fields, courts: {} };
  await writeJsonAtomic(path.join(dir, 'client.json'), client);
  await writeTextAtomic(path.join(dir, 'notes.md'), '');
  await writeJsonAtomic(path.join(dir, 'beteiligte.json'), []);
  await writeJsonAtomic(path.join(dir, 'konto.json'), { konten: [], versicherungen: [], zahlungen: [], transaktionen: [], schulden: [] });
  await writeJsonAtomic(path.join(dir, 'events.json'), []);
  await writeJsonAtomic(path.join(dir, 'time-entries.json'), []);
  return { slug, name: client.name };
});

handle('clients:get', async (slug) => {
  const dir = clientDir(slug);
  return readJson(path.join(dir, 'client.json'));
});

handle('clients:save', async (slug, client) => {
  const dir = clientDir(slug);
  await writeJsonAtomic(path.join(dir, 'client.json'), client);
  // Upsert courts into registry
  try {
    const reg = await readJson(vp('registries.json'), { courts: [], participants: [] });
    const norm = s => (s || '').trim().toLowerCase();
    for (const k of ['nachlassgericht', 'betreuungsgericht']) {
      const court = client.courts && client.courts[k];
      if (court && court.name && norm(court.name)) {
        const idx = reg.courts.findIndex(c => norm(c.name) === norm(court.name));
        if (idx >= 0) reg.courts[idx] = court; else reg.courts.push(court);
      }
    }
    await writeJsonAtomic(vp('registries.json'), reg);
  } catch (e) { console.warn('registry upsert (courts) skipped:', e.message); }
});

handle('clients:rename', async (slug, newName) => {
  const dir = clientDir(slug);
  const client = await readJson(path.join(dir, 'client.json'));
  client.name = newName.trim();
  await writeJsonAtomic(path.join(dir, 'client.json'), client);
});

handle('clients:delete', async (slug) => {
  const dir = clientDir(slug);
  await fsp.rm(dir, { recursive: true, force: true });
});

handle('clients:openFolder', async (slug) => {
  shell.openPath(clientDir(slug));
});

handle('notes:get',  async (slug) => fsp.readFile(path.join(clientDir(slug), 'notes.md'), 'utf8').catch(() => ''));
handle('notes:save', async (slug, text) => writeTextAtomic(path.join(clientDir(slug), 'notes.md'), text));

handle('participants:get', async (slug) =>
  readJson(path.join(clientDir(slug), 'beteiligte.json'), []));

handle('participants:save', async (slug, list) => {
  await writeJsonAtomic(path.join(clientDir(slug), 'beteiligte.json'), list);
  // Upsert registry
  try {
    const reg = await readJson(vp('registries.json'), { courts: [], participants: [] });
    const norm = s => (s || '').trim().toLowerCase();
    for (const p of list) {
      if (!p.name || !norm(p.name)) continue;
      const { id, ...rest } = p;
      const idx = reg.participants.findIndex(x => norm(x.name) === norm(p.name));
      if (idx >= 0) reg.participants[idx] = rest; else reg.participants.push(rest);
    }
    await writeJsonAtomic(vp('registries.json'), reg);
  } catch (e) { console.warn('registry upsert (participants) skipped:', e.message); }
});

handle('account:get',  async (slug) =>
  readJson(path.join(clientDir(slug), 'konto.json'), { konten: [], versicherungen: [], zahlungen: [], transaktionen: [], schulden: [] }));
handle('account:save', async (slug, data) =>
  writeJsonAtomic(path.join(clientDir(slug), 'konto.json'), data));

handle('events:get',  async (slug) => readJson(path.join(clientDir(slug), 'events.json'), []));
handle('events:save', async (slug, list) => writeJsonAtomic(path.join(clientDir(slug), 'events.json'), list));

handle('events:getAll', async () => {
  const entries = await fsp.readdir(vp('clients'), { withFileTypes: true }).catch(() => []);
  const out = [];
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    try {
      const cl = await readJson(path.join(vp('clients'), e.name, 'client.json'));
      const evs = await readJson(path.join(vp('clients'), e.name, 'events.json'), []);
      for (const ev of evs) out.push({ ...ev, clientSlug: e.name, clientName: cl.name });
    } catch {}
  }
  return out;
});

handle('registries:get', async () => readJson(vp('registries.json'), { courts: [], participants: [] }));

// ── Time entries ────────────────────────────────────────────────────────────
async function readTimeEntries(slug) {
  const list = await readJson(path.join(clientDir(slug), 'time-entries.json'), []);
  // Normalize legacy entries: no kind / no date → treat as work, backfill date.
  let mutated = false;
  for (const e of list) {
    if (!e.kind) { e.kind = 'time'; mutated = true; }
    if (!e.date) { e.date = todayIso(); mutated = true; }
  }
  if (mutated) await writeJsonAtomic(path.join(clientDir(slug), 'time-entries.json'), list);
  return list;
}
handle('time:list',   async (slug) => readTimeEntries(slug));
handle('time:add',    async (slug, entry) => {
  const list = await readTimeEntries(slug);
  const e = { ...entry, id: entry.id || uid(entry.kind === 'cost' ? 'co' : 'te'), timestamp: Date.now() };
  list.push(e);
  await writeJsonAtomic(path.join(clientDir(slug), 'time-entries.json'), list);
  return e;
});
handle('time:update', async (slug, id, patch) => {
  const list = await readTimeEntries(slug);
  const idx = list.findIndex(e => e.id === id);
  if (idx < 0) throw new Error('Eintrag nicht gefunden');
  list[idx] = { ...list[idx], ...patch };
  await writeJsonAtomic(path.join(clientDir(slug), 'time-entries.json'), list);
  return list[idx];
});
handle('time:delete', async (slug, id) => {
  const list = await readTimeEntries(slug);
  const next = list.filter(e => e.id !== id);
  await writeJsonAtomic(path.join(clientDir(slug), 'time-entries.json'), next);
});

// ── Window ──────────────────────────────────────────────────────────────────
async function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    backgroundColor: '#f0efed',
    title: 'Mandantenverwaltung',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  await win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
