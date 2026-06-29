// ─ Renderer for the Mandantenverwaltung. Vanilla DOM, no framework. ────────
// The whole UI is rebuilt from a single render() call. Inputs keep their
// focus / caret across rebuilds via a small focus-restore helper.

'use strict';

// ── i18n table ──────────────────────────────────────────────────────────────
const STRINGS = {
  de: {
    appTitle: 'Mandantenverwaltung',
    appSub: 'Lokal · privat',
    dashboard: 'Dashboard',
    clients: 'Mandanten',
    newClient: 'Neuer Mandant',
    settings: 'Einstellungen',
    dashOverview: 'Übersicht aller Mandate · alle Fristen',
    upcomingDeadlines: 'Anstehende Fristen',
    noDeadlines: 'Keine Fristen vorhanden.',
    daysLeft: 'Tage',
    today: 'heute',
    overdue: 'überfällig',
    create: 'Anlegen',
    cancel: 'Abbrechen',
    save: 'Speichern',
    delete: 'Löschen',
    remove: 'Entfernen',
    add: 'Hinzufügen',
    rename: 'Umbenennen',
    openFolder: 'Ordner öffnen',
    confirmDelete: 'Mandanten wirklich löschen? Dies entfernt den gesamten Ordner unwiderruflich.',
    clientName: 'Name des Mandanten',
    namePlaceholder: 'z. B. Erika Mustermann',
    searchClients: 'Mandanten durchsuchen…',
    noClients: 'Noch keine Mandanten.',
    tabOverview: 'Übersicht',
    tabData: 'Daten',
    tabTime: 'Zeiterfassung',
    tabAccount: 'Konto',
    deadlines: 'Fristen',
    addDeadline: '+ Neue Frist',
    notes: 'Notizen',
    notesPlaceholder: 'Notizen (Markdown)…',
    masterData: 'Stammdaten',
    addField: '+ Feld',
    courtNachlass: 'Nachlassgericht',
    courtBetreuung: 'Betreuungsgericht',
    addBetreuung: '+ Betreuungsgericht hinzufügen',
    removeBetreuung: 'Betreuungsgericht entfernen',
    courtName: 'Bezeichnung',
    courtAz: 'Aktenzeichen',
    courtAddress: 'Adresse',
    courtPhone: 'Telefon',
    courtEmail: 'E-Mail',
    courtNote: 'Notiz',
    participants: 'Beteiligte',
    pRole: 'Rolle',
    pName: 'Name',
    pAddress: 'Adresse',
    pPhone: 'Telefon',
    pEmail: 'E-Mail',
    pNote: 'Notiz',
    timeNew: 'Neuer Eintrag',
    kind: 'Art',
    kindWork: 'Tätigkeit',
    kindCost: 'Kosten',
    date: 'Datum',
    activity: 'Tätigkeit',
    minutes: 'Minuten',
    pages: 'Seiten',
    address: 'Adresse',
    addressee: 'Adressat',
    sender: 'Absender',
    note: 'Notiz',
    costType: 'Kostenart',
    amount: 'Betrag (€)',
    km: 'Kilometer',
    addEntry: 'Eintrag erfassen',
    totalTime: 'Erfasste Zeit',
    totalCost: 'Kostensumme',
    entries: 'Einträge',
    filterMonth: 'Monatsfilter',
    monthAll: 'Alle Monate',
    breakdown: 'Tätigkeiten',
    accountStub: 'Konto-Tab — folgt im nächsten Schritt.',
    settingsGeneral: 'Allgemein',
    language: 'Sprache',
    settingsVault: 'Vault',
    vaultPath: 'Vault-Pfad',
    revealVault: 'Im Finder zeigen',
    chooseVault: 'Vault wechseln…',
    settingsActivities: 'Tätigkeitskatalog',
    settingsRoles: 'Rollen',
    settingsCosts: 'Kostenarten & Sätze',
    kmRate: 'km-Satz (€/km)',
    letterFactor: 'Brief-Faktor (Min./Seite)',
    actName: 'Bezeichnung',
    actDefMin: 'Vorgabe (Min.)',
    actPerPage: 'pro Seite',
    actNeedsAddr: 'mit Adresse',
    welcomeTitle: 'Willkommen',
    welcomeBody: 'Bitte einen Vault-Ordner wählen. Darin werden alle Daten als JSON-Dateien gespeichert.',
    chooseVaultCta: 'Vault-Ordner wählen…',
    chooseSuggestion: 'Vorschläge',
    roleHeir: 'Erbe',
    saved: 'Gespeichert',
  },
  en: {
    appTitle: 'Client Manager',
    appSub: 'Local · private',
    dashboard: 'Dashboard',
    clients: 'Clients',
    newClient: 'New client',
    settings: 'Settings',
    dashOverview: 'Overview of all mandates · all deadlines',
    upcomingDeadlines: 'Upcoming deadlines',
    noDeadlines: 'No deadlines.',
    daysLeft: 'days',
    today: 'today',
    overdue: 'overdue',
    create: 'Create',
    cancel: 'Cancel',
    save: 'Save',
    delete: 'Delete',
    remove: 'Remove',
    add: 'Add',
    rename: 'Rename',
    openFolder: 'Open folder',
    confirmDelete: 'Really delete this client? The entire folder is removed irreversibly.',
    clientName: 'Client name',
    namePlaceholder: 'e.g. Jane Doe',
    searchClients: 'Search clients…',
    noClients: 'No clients yet.',
    tabOverview: 'Overview',
    tabData: 'Data',
    tabTime: 'Time tracking',
    tabAccount: 'Account',
    deadlines: 'Deadlines',
    addDeadline: '+ New deadline',
    notes: 'Notes',
    notesPlaceholder: 'Notes (Markdown)…',
    masterData: 'Master data',
    addField: '+ Field',
    courtNachlass: 'Probate court',
    courtBetreuung: 'Guardianship court',
    addBetreuung: '+ Add guardianship court',
    removeBetreuung: 'Remove guardianship court',
    courtName: 'Name',
    courtAz: 'Case number',
    courtAddress: 'Address',
    courtPhone: 'Phone',
    courtEmail: 'Email',
    courtNote: 'Note',
    participants: 'Participants',
    pRole: 'Role',
    pName: 'Name',
    pAddress: 'Address',
    pPhone: 'Phone',
    pEmail: 'Email',
    pNote: 'Note',
    timeNew: 'New entry',
    kind: 'Kind',
    kindWork: 'Work',
    kindCost: 'Cost',
    date: 'Date',
    activity: 'Activity',
    minutes: 'Minutes',
    pages: 'Pages',
    address: 'Address',
    addressee: 'Addressee',
    sender: 'Sender',
    note: 'Note',
    costType: 'Cost type',
    amount: 'Amount (€)',
    km: 'Kilometres',
    addEntry: 'Add entry',
    totalTime: 'Total tracked',
    totalCost: 'Cost total',
    entries: 'entries',
    filterMonth: 'Month filter',
    monthAll: 'All months',
    breakdown: 'Activities',
    accountStub: 'Account tab — coming next.',
    settingsGeneral: 'General',
    language: 'Language',
    settingsVault: 'Vault',
    vaultPath: 'Vault path',
    revealVault: 'Reveal in Finder',
    chooseVault: 'Switch vault…',
    settingsActivities: 'Activity catalog',
    settingsRoles: 'Roles',
    settingsCosts: 'Cost types & rates',
    kmRate: 'Mileage rate (€/km)',
    letterFactor: 'Letter factor (min/page)',
    actName: 'Name',
    actDefMin: 'Default minutes',
    actPerPage: 'per page',
    actNeedsAddr: 'needs address',
    welcomeTitle: 'Welcome',
    welcomeBody: 'Pick a vault folder. All data lives there as JSON files.',
    chooseVaultCta: 'Choose vault folder…',
    chooseSuggestion: 'Suggestions',
    roleHeir: 'Heir',
    saved: 'Saved',
  },
};
function t(k) { return (STRINGS[state.lang] || STRINGS.de)[k] || k; }

// ── App state ───────────────────────────────────────────────────────────────
const state = {
  ready: false,
  vaultPath: null,
  config: null,
  lang: 'de',
  view: 'dashboard',         // dashboard | clients | newClient | client | settings
  clientList: [],
  selectedSlug: null,
  client: null,              // { name, slug, fields, courts }
  notes: '',
  participants: [],
  events: [],
  timeEntries: [],
  registries: { courts: [], participants: [] },
  activeTab: 'overview',
  newEntryDraft: null,
  modal: null,               // {type, ...}
  timeMonthFilter: 'all',
  sessionDate: new Date().toISOString().slice(0, 10),  // sticky-for-session
};

// ── DOM render orchestration ────────────────────────────────────────────────
function el(tag, props = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class')      e.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'html')  e.innerHTML = v;
    else if (k in e)        e[k] = v;
    else                    e.setAttribute(k, v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    e.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  }
  return e;
}

// Preserve focus / selection across full re-renders.
function captureFocus() {
  const a = document.activeElement;
  if (!a || !(a instanceof HTMLElement)) return null;
  const key = a.getAttribute('data-focus-key');
  if (!key) return null;
  const ss = (a.selectionStart != null) ? { start: a.selectionStart, end: a.selectionEnd } : null;
  return { key, sel: ss };
}
function restoreFocus(snap) {
  if (!snap) return;
  const el = document.querySelector('[data-focus-key="' + CSS.escape(snap.key) + '"]');
  if (!el) return;
  el.focus();
  if (snap.sel && el.setSelectionRange) {
    try { el.setSelectionRange(snap.sel.start, snap.sel.end); } catch {}
  }
}

let renderQueued = false;
function render() {
  if (renderQueued) return;
  renderQueued = true;
  queueMicrotask(() => {
    renderQueued = false;
    const snap = captureFocus();
    const root = document.getElementById('root');
    root.replaceChildren(renderApp());
    restoreFocus(snap);
  });
}

// ── Helpers ─────────────────────────────────────────────────────────────────
function todayIso() { return new Date().toISOString().slice(0, 10); }
function parseIso(s) { if (!s) return null; const d = new Date(s + 'T00:00:00'); return isNaN(d) ? null : d; }
function daysUntil(iso) {
  const d = parseIso(iso); if (!d) return null;
  const today = new Date(); today.setHours(0,0,0,0);
  return Math.round((d - today) / 86400000);
}
function isUrgent(iso) { const n = daysUntil(iso); return n != null && n <= 7; }
function fmtDate(iso, lang) {
  const d = parseIso(iso); if (!d) return '';
  return d.toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-GB', { year: 'numeric', month: '2-digit', day: '2-digit' });
}
function fmtEuro(n, lang) {
  if (!isFinite(n)) n = 0;
  return new Intl.NumberFormat(lang === 'de' ? 'de-DE' : 'en-GB', { style: 'currency', currency: 'EUR' }).format(n);
}
function fmtMinutes(min, lang) {
  if (!isFinite(min)) min = 0;
  const h = Math.floor(min / 60), m = min % 60;
  return lang === 'de' ? `${h}h ${String(m).padStart(2,'0')}m` : `${h}h ${String(m).padStart(2,'0')}m`;
}
function initialsOf(name) {
  const parts = (name || '').trim().split(/\s+/);
  return ((parts[0]?.[0] || '?') + (parts[1]?.[0] || '')).toUpperCase();
}
function uid(prefix) {
  return prefix + '_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

// Lightweight Markdown → HTML (headings, bold, italic, code, lists, line breaks).
function mdToHtml(md) {
  if (!md) return '';
  const esc = s => s.replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
  let html = esc(md);
  html = html.replace(/^### (.*)$/gm, '<h3>$1</h3>')
             .replace(/^## (.*)$/gm,  '<h2>$1</h2>')
             .replace(/^# (.*)$/gm,   '<h1>$1</h1>');
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
             .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
             .replace(/`([^`]+)`/g, '<code>$1</code>');
  // simple unordered lists
  html = html.replace(/(^|\n)((?:[-*] .+\n?)+)/g, (m, pre, blk) => {
    const items = blk.trim().split('\n').map(l => '<li>' + l.replace(/^[-*] /, '') + '</li>').join('');
    return pre + '<ul>' + items + '</ul>';
  });
  return html;
}

// Async wrapper: unwraps the {ok, data} envelope, throws on error.
async function call(path, ...args) {
  const segs = path.split('.');
  let fn = window.api;
  for (const s of segs) fn = fn[s];
  const res = await fn(...args);
  if (!res || !res.ok) throw new Error(res && res.error || 'IPC failed');
  return res.data;
}

// Debounced autosaver (keyed; latest wins).
const savers = new Map();
function debouncedSave(key, fn, delay = 400) {
  if (savers.has(key)) clearTimeout(savers.get(key));
  savers.set(key, setTimeout(async () => {
    savers.delete(key);
    try { await fn(); } catch (e) { console.error('save ' + key, e); }
  }, delay));
}

// ── Boot ────────────────────────────────────────────────────────────────────
async function boot() {
  const initial = await call('app.getInitial');
  state.vaultPath = initial.vaultPath;
  if (initial.ready) {
    state.config = initial.config;
    state.lang = initial.config.language || 'de';
    state.ready = true;
    await refreshClientList();
    state.registries = await call('registries.get');
  }
  render();
}

async function chooseVault() {
  const r = await call('vault.choose');
  if (!r.changed) return;
  const initial = await call('app.getInitial');
  state.vaultPath = initial.vaultPath;
  state.config    = initial.config;
  state.lang      = initial.config.language || 'de';
  state.ready     = true;
  await refreshClientList();
  state.registries = await call('registries.get');
  state.view = 'dashboard';
  render();
}

async function refreshClientList() {
  state.clientList = await call('clients.list');
}

async function saveConfig() {
  await call('config.save', state.config);
}

// ── View routing helpers ───────────────────────────────────────────────────
async function openClient(slug) {
  state.selectedSlug = slug;
  state.activeTab = 'overview';
  state.view = 'client';
  state.client       = await call('clients.get', slug);
  state.notes        = await call('notes.get', slug);
  state.participants = await call('participants.get', slug);
  state.events       = await call('events.get', slug);
  state.timeEntries  = await call('time.list', slug);
  state.registries   = await call('registries.get');
  state.newEntryDraft = makeEmptyEntryDraft();
  state.timeMonthFilter = 'all';
  render();
}

function makeEmptyEntryDraft() {
  return {
    kind: 'time',
    date: state.sessionDate,
    activity: state.config?.activities?.[0]?.name || '',
    minutes: state.config?.activities?.[0]?.defaultMinutes || 0,
    minutesOverridden: false,
    pages: '',
    address: '',
    addressee: '',
    absender: (state.config?.briefkopf?.sender || '').split('\n')[0] || '',
    note: '',
    costType: state.config?.costTypes?.[0]?.kind || 'porto',
    amount: '',
    km: '',
  };
}

// Save the entire client.json (fields + courts together) atomically.
function scheduleSaveClient() {
  debouncedSave('client', () => call('clients.save', state.selectedSlug, state.client));
}
function scheduleSaveNotes()        { debouncedSave('notes',  () => call('notes.save', state.selectedSlug, state.notes)); }
function scheduleSaveParticipants() {
  debouncedSave('participants', async () => {
    await call('participants.save', state.selectedSlug, state.participants);
    state.registries = await call('registries.get');
  });
}
function scheduleSaveEvents()       { debouncedSave('events', () => call('events.save', state.selectedSlug, state.events)); }

// ── Top-level render ────────────────────────────────────────────────────────
function renderApp() {
  if (!state.ready) return renderWelcome();
  return el('div', { class: 'app' }, renderSidebar(), renderMain());
}

function renderWelcome() {
  return el('div', { class: 'welcome' },
    el('div', { class: 'welcome-card' },
      el('h1', {}, t('welcomeTitle')),
      el('p', {}, t('welcomeBody')),
      el('button', { class: 'btn btn-primary', onClick: chooseVault }, t('chooseVaultCta')),
    ),
  );
}

// ── Sidebar ─────────────────────────────────────────────────────────────────
function renderSidebar() {
  const clients = state.clientList;
  const activeNav = state.view === 'client'   ? 'clients'
                  : state.view === 'newClient'? 'newClient'
                  : state.view;
  return el('aside', { class: 'sidebar' },
    el('div', { class: 'sidebar-head' },
      el('div', { class: 'brand' },
        el('div', { class: 'brand-mark' }, 'MV'),
        el('div', {},
          el('div', { class: 'brand-title' }, t('appTitle')),
          el('div', { class: 'brand-sub'   }, t('appSub')),
        ),
      ),
    ),
    el('nav', { class: 'nav' },
      navBtn('dashboard', t('dashboard'), iconGrid(), activeNav === 'dashboard', () => { state.view = 'dashboard'; render(); }),
      el('div', { class: 'nav-group' }, t('clients')),
      navBtn('newClient', t('newClient'), iconPlus(), activeNav === 'newClient',
             () => { state.modal = { type: 'newClient', name: '' }; render(); }),
      ...(clients.length === 0
        ? [el('div', { class: 'nav-list-empty' }, t('noClients'))]
        : [el('div', { class: 'nav-list' }, ...clients.map(c =>
            el('button', {
              class: 'nav-btn' + (state.view === 'client' && state.selectedSlug === c.slug ? ' active' : ''),
              onClick: () => openClient(c.slug),
            }, c.name),
          ))]
      ),
      el('div', { class: 'nav-group' }, t('settings')),
      navBtn('settings', t('settings'), iconGear(), activeNav === 'settings',
             () => { state.view = 'settings'; render(); }),
    ),
    el('div', { class: 'sidebar-foot' },
      el('button', {
        class: 'lang-btn',
        onClick: () => {
          state.lang = state.lang === 'de' ? 'en' : 'de';
          if (state.config) { state.config.language = state.lang; saveConfig(); }
          render();
        },
      }, state.lang.toUpperCase()),
    ),
  );
}
function navBtn(id, label, icon, active, onClick) {
  return el('button', { class: 'nav-btn' + (active ? ' active' : ''), onClick },
    el('span', { class: 'ico' }, icon), label);
}

// ── Tiny inline SVG icons ───────────────────────────────────────────────────
function svg(d, size = 16) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  e.setAttribute('viewBox', '0 0 20 20'); e.setAttribute('width', size); e.setAttribute('height', size); e.setAttribute('fill', 'none');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', d); p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', '1.5');
  p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round');
  e.appendChild(p); return e;
}
function iconGrid()  { return svg('M3 4.5h6v6H3zM11 4.5h6v6h-6zM3 12.5h6v6H3zM11 12.5h6v6h-6z'); }
function iconPlus()  { return svg('M10 4v12M4 10h12'); }
function iconGear()  { return svg('M10 6.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM3 10l1.6.5.2 1.6-1.1 1.2 1 1.7 1.6-.5 1.2 1.1 1.7-1L9 13l1.6.5'); }
function iconClock() { return svg('M10 4a6 6 0 100 12 6 6 0 000-12zM10 7v3.5l2.5 1.5'); }
function iconFolder(){ return svg('M3 6.5h5l1.5 1.5h7.5v8.5H3z'); }

// ── Main pane ───────────────────────────────────────────────────────────────
function renderMain() {
  let content;
  if      (state.view === 'dashboard') content = renderDashboard();
  else if (state.view === 'clients')   content = renderClientsList();
  else if (state.view === 'client')    content = renderClient();
  else if (state.view === 'settings')  content = renderSettings();
  else content = el('div', {}, '…');

  return el('main', { class: 'main' },
    renderTopbar(),
    state.view === 'client' ? renderClientHead() : null,
    state.view === 'client' ? renderTabs() : null,
    el('div', { class: 'scroll' }, content),
    state.modal ? renderModal() : null,
  );
}

function renderTopbar() {
  const crumbs = el('div', { class: 'crumb' });
  if (state.view === 'dashboard') crumbs.appendChild(el('span', { class: 'crumb-active' }, t('dashboard')));
  if (state.view === 'settings')  crumbs.appendChild(el('span', { class: 'crumb-active' }, t('settings')));
  if (state.view === 'client' && state.client) {
    crumbs.appendChild(el('button', { class: 'crumb', onClick: () => { state.view = 'dashboard'; render(); } }, t('dashboard')));
    crumbs.appendChild(el('span', { class: 'crumb-sep' }, ' / '));
    crumbs.appendChild(el('span', { class: 'crumb-active' }, state.client.name));
  }
  return el('div', { class: 'topbar' }, crumbs);
}

// ── Dashboard ───────────────────────────────────────────────────────────────
async function loadDashboardEvents() {
  const all = await call('events.getAll');
  state.dashboardEvents = all.sort((a, b) => (a.datum || '').localeCompare(b.datum || ''));
  render();
}
let dashboardLoaded = false;

function renderDashboard() {
  if (!dashboardLoaded) {
    dashboardLoaded = true;
    loadDashboardEvents();
    return el('div', { class: 'page' }, el('div', { class: 'spinner' }, '…'));
  }
  const events = state.dashboardEvents || [];
  return el('div', { class: 'page' },
    el('h1', {}, t('dashboard')),
    el('p',  { class: 'lead' }, t('dashOverview')),
    el('div', { class: 'card', style: { padding: '6px 14px' } },
      el('div', { style: { padding: '12px 4px', fontWeight: 600 } }, t('upcomingDeadlines')),
      events.length === 0
        ? el('div', { class: 'empty' }, t('noDeadlines'))
        : el('div', {},
            el('div', { class: 'row head', style: { gridTemplateColumns: '1fr 1fr 110px 120px' } },
              el('span', {}, t('clients').slice(0, 1).toUpperCase() + t('clients').slice(1, 8)),
              el('span', {}, t('deadlines')),
              el('span', {}, t('date')),
              el('span', {}, t('daysLeft')),
            ),
            ...events.map(ev => {
              const dleft = daysUntil(ev.datum);
              const urgent = dleft != null && dleft <= 7;
              const label = dleft == null ? '—'
                          : dleft <  0  ? `${t('overdue')} (${-dleft})`
                          : dleft === 0 ? t('today')
                          : `${dleft} ${t('daysLeft')}`;
              return el('div', {
                class: 'row',
                style: { gridTemplateColumns: '1fr 1fr 110px 120px', cursor: 'pointer' },
                onClick: () => openClient(ev.clientSlug),
              },
                el('span', { style: { fontWeight: 500 } }, ev.clientName),
                el('span', {}, ev.name),
                el('span', {}, fmtDate(ev.datum, state.lang)),
                el('span', {}, el('span', { class: 'tag ' + (urgent ? 'urgent' : 'ok') }, label)),
              );
            }),
          ),
    ),
  );
}

// Invalidate dashboard cache whenever events change.
function invalidateDashboard() { dashboardLoaded = false; }

// ── Client list (not used as a main view since the sidebar shows the list,
//    but kept here for future Settings → "all clients" entry). ───────────────
function renderClientsList() { return el('div', { class: 'page' }, el('p', { class: 'lead' }, t('clients'))); }

// ── Client workspace ────────────────────────────────────────────────────────
function renderClientHead() {
  if (!state.client) return null;
  const c = state.client;
  const headerFields = (state.config.fieldDefs || []).slice(0, 3)
    .map(f => c.fields?.[f.key])
    .filter(Boolean);
  return el('div', { class: 'client-head' },
    el('div', { class: 'title-row' },
      el('div', { class: 'client-mark' }, initialsOf(c.name)),
      el('div', { style: { flex: '1', minWidth: 0 } },
        el('h1', {}, c.name),
        el('div', { class: 'client-meta' }, ...interleave(headerFields, ' · ')),
      ),
      el('div', { style: { display: 'flex', gap: '6px' } },
        el('button', { class: 'btn btn-sm', onClick: () => state.modal = { type: 'renameClient', name: c.name } }, t('rename')),
        el('button', { class: 'btn btn-sm', onClick: () => call('clients.openFolder', c.slug) }, t('openFolder')),
        el('button', { class: 'btn btn-sm btn-danger', onClick: async () => {
          if (!confirm(t('confirmDelete'))) return;
          await call('clients.delete', c.slug);
          await refreshClientList();
          invalidateDashboard();
          state.view = 'dashboard'; state.selectedSlug = null; state.client = null;
          render();
        } }, t('delete')),
      ),
    ),
  );
}
function interleave(arr, sep) {
  const out = [];
  arr.forEach((x, i) => { if (i > 0) out.push(sep); out.push(x); });
  return out;
}

function renderTabs() {
  const tabs = [
    ['overview', t('tabOverview')],
    ['data',     t('tabData')],
    ['time',     t('tabTime')],
    ['account',  t('tabAccount')],
  ];
  return el('div', { class: 'tabs' },
    ...tabs.map(([id, label]) =>
      el('button', {
        class: 'tab' + (state.activeTab === id ? ' active' : ''),
        onClick: () => { state.activeTab = id; render(); },
      }, label),
    ),
  );
}

function renderClient() {
  if (!state.client) return el('div', { class: 'spinner' }, '…');
  if (state.activeTab === 'overview') return renderOverview();
  if (state.activeTab === 'data')     return renderDataTab();
  if (state.activeTab === 'time')     return renderTimeTab();
  if (state.activeTab === 'account')  return renderAccountTab();
  return null;
}

// ── Overview tab ────────────────────────────────────────────────────────────
function renderOverview() {
  const events = state.events.slice().sort((a, b) => (a.datum || '').localeCompare(b.datum || ''));
  return el('div', { class: 'page' },
    el('h3', { class: 'section-head' }, t('deadlines')),
    el('div', { class: 'card', style: { padding: '6px 10px', marginBottom: '24px' } },
      el('div', { class: 'row head', style: { gridTemplateColumns: '1fr 160px 120px 36px' } },
        el('span', {}, t('pName')), el('span', {}, t('date')), el('span', {}, t('daysLeft')), el('span', {}),
      ),
      ...events.map(ev => renderEventRow(ev)),
      el('div', { style: { padding: '8px' } },
        el('button', { class: 'btn btn-sm', onClick: () => {
          state.events.push({ id: uid('ev'), name: '', datum: todayIso() });
          scheduleSaveEvents(); invalidateDashboard(); render();
        } }, t('addDeadline')),
      ),
    ),

    el('h3', { class: 'section-head' }, t('notes')),
    el('div', { class: 'notes-grid' },
      el('textarea', {
        'data-focus-key': 'notes',
        placeholder: t('notesPlaceholder'),
        value: state.notes,
        oninput: (e) => { state.notes = e.target.value; scheduleSaveNotes(); render(); },
      }),
      el('div', { class: 'notes-preview', html: mdToHtml(state.notes) }),
    ),
  );
}

function renderEventRow(ev) {
  const dleft = daysUntil(ev.datum);
  const tag = dleft == null
    ? null
    : dleft < 0  ? el('span', { class: 'tag urgent' }, `${t('overdue')} (${-dleft})`)
    : dleft === 0 ? el('span', { class: 'tag urgent' }, t('today'))
    : el('span', { class: 'tag ' + (isUrgent(ev.datum) ? 'urgent' : 'ok') }, `${dleft} ${t('daysLeft')}`);
  return el('div', { class: 'row', style: { gridTemplateColumns: '1fr 160px 120px 36px' } },
    el('input', {
      'data-focus-key': 'ev.' + ev.id + '.name',
      value: ev.name || '',
      placeholder: t('pName'),
      oninput: (e) => { ev.name = e.target.value; scheduleSaveEvents(); invalidateDashboard(); },
    }),
    el('input', {
      type: 'date',
      'data-focus-key': 'ev.' + ev.id + '.date',
      value: ev.datum || '',
      oninput: (e) => { ev.datum = e.target.value; scheduleSaveEvents(); invalidateDashboard(); render(); },
    }),
    el('div', {}, tag),
    el('div', { class: 'row-actions' },
      el('button', { class: 'btn btn-ghost btn-sm', onClick: () => {
        state.events = state.events.filter(x => x.id !== ev.id);
        scheduleSaveEvents(); invalidateDashboard(); render();
      } }, '×'),
    ),
  );
}

// ── Data tab ────────────────────────────────────────────────────────────────
function renderDataTab() {
  const c = state.client;
  if (!c.courts) c.courts = {};
  return el('div', { class: 'page' }, renderMasterData(c), renderCourts(c), renderParticipants());
}

function renderMasterData(c) {
  const defs = state.config.fieldDefs || [];
  if (!c.fields) c.fields = {};
  return el('div', { style: { marginBottom: '32px' } },
    el('h3', { class: 'section-head' }, t('masterData')),
    el('div', { class: 'stack' },
      ...defs.map(f => el('div', { class: 'field' },
        el('span', { class: 'field-key' }, f.label),
        el('span', { class: 'field-val' },
          el('input', {
            'data-focus-key': 'fld.' + f.key,
            value: c.fields[f.key] || '',
            oninput: (e) => { c.fields[f.key] = e.target.value; scheduleSaveClient(); },
          }),
        ),
        el('button', { class: 'btn btn-ghost btn-sm', onClick: () => {
          state.config.fieldDefs = defs.filter(x => x.key !== f.key);
          saveConfig(); render();
        } }, '×'),
      )),
    ),
    el('div', { style: { marginTop: '8px' } },
      el('button', { class: 'btn btn-sm', onClick: () => {
        const label = prompt(t('addField') + ' — ' + t('pName') + ':'); if (!label) return;
        const key = label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
        if (!key || defs.some(f => f.key === key)) return;
        defs.push({ key, label }); saveConfig(); render();
      } }, t('addField')),
    ),
  );
}

function renderCourts(c) {
  const has = c.courts.betreuungsgericht !== undefined && c.courts.betreuungsgericht !== null;
  return el('div', { style: { marginBottom: '32px' } },
    courtBlock('nachlassgericht', t('courtNachlass'), c.courts.nachlassgericht || {}, false),
    has
      ? courtBlock('betreuungsgericht', t('courtBetreuung'), c.courts.betreuungsgericht || {}, true)
      : el('button', { class: 'btn btn-sm', onClick: () => {
          c.courts.betreuungsgericht = { name: '', aktenzeichen: '', adresse: '', telefon: '', email: '', note: '' };
          scheduleSaveClient(); render();
        } }, t('addBetreuung')),
  );
}

function courtBlock(key, title, court, removable) {
  const c = state.client;
  if (!c.courts[key]) c.courts[key] = court;
  const set = (k, v) => { c.courts[key][k] = v; scheduleSaveClient(); };
  const suggestions = state.registries.courts.filter(x => x.name && x.name.toLowerCase().includes((court.name || '').toLowerCase()))
                       .filter(x => x.name !== court.name).slice(0, 8);
  const showSug = (state.acFocus === 'court.' + key) && (court.name || '').length > 0 && suggestions.length > 0;
  return el('div', { style: { marginBottom: '22px' } },
    el('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' } },
      el('h3', { class: 'section-head', style: { flex: 1, margin: 0 } }, title),
      removable ? el('button', { class: 'btn btn-ghost btn-sm', onClick: () => {
        delete c.courts[key]; scheduleSaveClient(); render();
      } }, t('removeBetreuung')) : null,
    ),
    el('div', { class: 'stack', style: { marginTop: '8px' } },
      el('div', { class: 'field' },
        el('span', { class: 'field-key' }, t('courtName')),
        el('span', { class: 'field-val ac-wrap' },
          el('input', {
            'data-focus-key': 'court.' + key + '.name',
            value: court.name || '',
            oninput: (e) => set('name', e.target.value),
            onfocus: () => { state.acFocus = 'court.' + key; render(); },
            onblur:  () => setTimeout(() => { state.acFocus = null; render(); }, 150),
          }),
          showSug ? el('div', { class: 'ac-list' },
            ...suggestions.map(s => el('div', { class: 'ac-item', onMousedown: (e) => {
              e.preventDefault();
              c.courts[key] = { ...s };
              scheduleSaveClient(); state.acFocus = null; render();
            } }, s.name)),
          ) : null,
        ),
      ),
      simpleField(t('courtAz'),     'court.' + key + '.az',    court.aktenzeichen, v => set('aktenzeichen', v)),
      simpleField(t('courtAddress'),'court.' + key + '.addr',  court.adresse,      v => set('adresse', v)),
      simpleField(t('courtPhone'),  'court.' + key + '.phone', court.telefon,      v => set('telefon', v)),
      simpleField(t('courtEmail'),  'court.' + key + '.email', court.email,        v => set('email', v)),
      simpleField(t('courtNote'),   'court.' + key + '.note',  court.note,         v => set('note', v)),
    ),
  );
}

function simpleField(label, focusKey, value, oninput) {
  return el('div', { class: 'field' },
    el('span', { class: 'field-key' }, label),
    el('span', { class: 'field-val' },
      el('input', { 'data-focus-key': focusKey, value: value || '', oninput: (e) => oninput(e.target.value) }),
    ),
  );
}

function renderParticipants() {
  const roles = state.config.roles || [];
  return el('div', {},
    el('div', { style: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: '8px' } },
      el('h3', { class: 'section-head', style: { margin: 0 } }, t('participants')),
      el('button', { class: 'btn btn-sm', onClick: () => {
        state.participants.push({ id: uid('p'), rolle: roles[0] || '', name: '', adresse: '', telefon: '', email: '', note: '' });
        scheduleSaveParticipants(); render();
      } }, t('add')),
    ),
    el('div', { class: 'card', style: { padding: '6px 10px' } },
      el('div', { class: 'row head', style: { gridTemplateColumns: '140px 1fr 1fr 140px 1fr 36px' } },
        el('span', {}, t('pRole')), el('span', {}, t('pName')), el('span', {}, t('pAddress')),
        el('span', {}, t('pPhone')), el('span', {}, t('pEmail')), el('span', {}),
      ),
      ...state.participants.map(renderParticipantRow),
    ),
  );
}

function renderParticipantRow(p) {
  const roles = state.config.roles || [];
  const rolesOpts = roles.includes(p.rolle) ? roles : [p.rolle, ...roles];
  const acKey = 'part.' + p.id + '.name';
  const suggestions = state.registries.participants.filter(x => x.name && x.name.toLowerCase().includes((p.name || '').toLowerCase()))
                       .filter(x => x.name !== p.name).slice(0, 8);
  const showSug = state.acFocus === acKey && (p.name || '').length > 0 && suggestions.length > 0;
  return el('div', { class: 'row', style: { gridTemplateColumns: '140px 1fr 1fr 140px 1fr 36px' } },
    el('select', {
      'data-focus-key': 'part.' + p.id + '.role',
      value: p.rolle || '',
      onchange: (e) => { p.rolle = e.target.value; scheduleSaveParticipants(); },
    }, ...rolesOpts.filter(Boolean).map(r => el('option', { value: r }, r))),
    el('span', { class: 'ac-wrap' },
      el('input', {
        'data-focus-key': acKey,
        value: p.name || '',
        oninput: (e) => { p.name = e.target.value; scheduleSaveParticipants(); },
        onfocus: () => { state.acFocus = acKey; render(); },
        onblur:  () => setTimeout(() => { state.acFocus = null; render(); }, 150),
      }),
      showSug ? el('div', { class: 'ac-list' },
        ...suggestions.map(s => el('div', { class: 'ac-item', onMousedown: (e) => {
          e.preventDefault();
          Object.assign(p, s, { id: p.id });
          scheduleSaveParticipants(); state.acFocus = null; render();
        } }, s.name)),
      ) : null,
    ),
    el('input', {
      'data-focus-key': 'part.' + p.id + '.addr',
      value: p.adresse || '',
      oninput: (e) => { p.adresse = e.target.value; scheduleSaveParticipants(); },
    }),
    el('input', {
      'data-focus-key': 'part.' + p.id + '.phone',
      value: p.telefon || '',
      oninput: (e) => { p.telefon = e.target.value; scheduleSaveParticipants(); },
    }),
    el('input', {
      'data-focus-key': 'part.' + p.id + '.email',
      value: p.email || '',
      oninput: (e) => { p.email = e.target.value; scheduleSaveParticipants(); },
    }),
    el('div', { class: 'row-actions' },
      el('button', { class: 'btn btn-ghost btn-sm', onClick: () => {
        state.participants = state.participants.filter(x => x.id !== p.id);
        scheduleSaveParticipants(); render();
      } }, '×'),
    ),
  );
}

// ── Time tracking tab ───────────────────────────────────────────────────────
function renderTimeTab() {
  const activities = state.config.activities || [];
  const costTypes  = state.config.costTypes  || [];
  const d = state.newEntryDraft;
  if (!d) state.newEntryDraft = makeEmptyEntryDraft();

  // Filter entries by month
  const filter = state.timeMonthFilter;
  const filterEntry = e => filter === 'all' || (e.date || '').slice(0, 7) === filter;
  const entries = state.timeEntries.filter(filterEntry)
                    .slice()
                    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const works = entries.filter(e => e.kind !== 'cost');
  const costs = entries.filter(e => e.kind === 'cost');

  const totalMin = works.reduce((s, e) => s + (parseInt(e.minutes, 10) || 0), 0);
  const totalCost = costs.reduce((s, e) => s + (parseFloat(e.amount) || 0), 0);
  const perActivity = {};
  works.forEach(e => {
    const k = e.activity || '—';
    perActivity[k] = perActivity[k] || { count: 0, minutes: 0 };
    perActivity[k].count++;
    perActivity[k].minutes += parseInt(e.minutes, 10) || 0;
  });

  // Available months for filter
  const months = Array.from(new Set(state.timeEntries.map(e => (e.date || '').slice(0, 7)).filter(Boolean))).sort().reverse();

  return el('div', { class: 'page' },
    renderTimeDraft(d, activities, costTypes),

    el('div', { style: { display: 'flex', alignItems: 'center', gap: '12px', margin: '20px 0 8px' } },
      el('h3', { class: 'section-head', style: { margin: 0, flex: 1 } }, t('entries')),
      el('span', { style: { color: 'var(--muted)' } }, t('filterMonth')),
      el('select', {
        style: { width: 'auto' },
        value: state.timeMonthFilter,
        onchange: (e) => { state.timeMonthFilter = e.target.value; render(); },
      },
        el('option', { value: 'all' }, t('monthAll')),
        ...months.map(m => el('option', { value: m }, m)),
      ),
    ),

    el('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', marginBottom: '14px' } },
      summaryTile(t('totalTime'), fmtMinutes(totalMin, state.lang)),
      summaryTile(t('totalCost'), fmtEuro(totalCost, state.lang)),
      summaryTile(t('entries'),   String(works.length)),
    ),

    el('div', { class: 'card', style: { padding: '6px 10px' } },
      el('div', { class: 'row head', style: { gridTemplateColumns: '110px 1fr 90px 1fr 36px' } },
        el('span', {}, t('date')), el('span', {}, t('activity')), el('span', {}, t('minutes')),
        el('span', {}, t('note')), el('span', {}),
      ),
      works.length === 0 ? el('div', { class: 'empty' }, '—') : works.map(renderWorkRow),
    ),

    costs.length > 0 ? el('div', { style: { marginTop: '20px' } },
      el('h3', { class: 'section-head' }, t('kindCost')),
      el('div', { class: 'card', style: { padding: '6px 10px' } },
        el('div', { class: 'row head', style: { gridTemplateColumns: '110px 1fr 110px 1fr 36px' } },
          el('span', {}, t('date')), el('span', {}, t('costType')), el('span', {}, t('amount')),
          el('span', {}, t('note')), el('span', {}),
        ),
        ...costs.map(renderCostRow),
      ),
    ) : null,

    Object.keys(perActivity).length > 0 ? el('div', { style: { marginTop: '20px' } },
      el('h3', { class: 'section-head' }, t('breakdown')),
      el('div', { class: 'card', style: { padding: '6px 10px' } },
        el('div', { class: 'row head', style: { gridTemplateColumns: '1fr 100px 120px' } },
          el('span', {}, t('activity')), el('span', {}, t('entries')), el('span', {}, t('minutes')),
        ),
        ...Object.entries(perActivity).map(([k, v]) =>
          el('div', { class: 'row', style: { gridTemplateColumns: '1fr 100px 120px' } },
            el('span', {}, k), el('span', {}, String(v.count)), el('span', {}, fmtMinutes(v.minutes, state.lang)),
          ),
        ),
      ),
    ) : null,
  );
}

function summaryTile(label, value) {
  return el('div', { class: 'card', style: { padding: '14px 16px' } },
    el('div', { style: { fontSize: '10.5px', fontWeight: 600, color: 'var(--muted-2)', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: '4px' } }, label),
    el('div', { style: { fontSize: '20px', fontWeight: 600 } }, value),
  );
}

function renderTimeDraft(d, activities, costTypes) {
  const act = activities.find(a => a.name === d.activity) || activities[0];
  const isWork = d.kind !== 'cost';
  const isMileage = d.kind === 'cost' && d.costType === 'fahrt';
  const computedMileageAmount = isMileage ? (parseFloat(d.km) || 0) * (state.config.kmRate || 0) : null;

  return el('div', { class: 'card', style: { padding: '14px 16px' } },
    el('h3', { class: 'section-head', style: { margin: '0 0 10px' } }, t('timeNew')),
    el('div', { style: { display: 'grid', gridTemplateColumns: '110px 110px 1fr 1fr 1fr', gap: '8px', alignItems: 'end' } },
      labeled(t('kind'),
        el('select', {
          value: d.kind,
          onchange: (e) => { d.kind = e.target.value; state.sessionDate = d.date; render(); },
        },
          el('option', { value: 'time' }, t('kindWork')),
          el('option', { value: 'cost' }, t('kindCost')),
        ),
      ),
      labeled(t('date'),
        el('input', {
          type: 'date', value: d.date,
          onchange: (e) => { d.date = e.target.value; state.sessionDate = d.date; },
        }),
      ),

      isWork
        ? labeled(t('activity'),
            el('select', {
              value: d.activity,
              onchange: (e) => {
                d.activity = e.target.value;
                const a = activities.find(x => x.name === d.activity);
                if (a) { d.minutes = a.defaultMinutes; d.minutesOverridden = false; }
                render();
              },
            }, ...activities.map(a => el('option', { value: a.name }, a.name))),
          )
        : labeled(t('costType'),
            el('select', {
              value: d.costType,
              onchange: (e) => { d.costType = e.target.value; render(); },
            }, ...costTypes.map(c => el('option', { value: c.kind }, c.name))),
          ),

      isWork
        ? labeled(t('minutes'),
            el('input', { type: 'number', value: d.minutes,
              oninput: (e) => { d.minutes = parseInt(e.target.value, 10) || 0; d.minutesOverridden = true; },
            }),
          )
        : (isMileage
            ? labeled(t('km'),
                el('input', { type: 'number', step: '0.1', value: d.km,
                  oninput: (e) => { d.km = e.target.value; render(); },
                }),
              )
            : labeled(t('amount'),
                el('input', { type: 'number', step: '0.01', value: d.amount,
                  oninput: (e) => { d.amount = e.target.value; },
                }),
              )
          ),

      isWork && act && act.perPage
        ? labeled(t('pages'),
            el('input', { type: 'number', value: d.pages,
              oninput: (e) => {
                d.pages = e.target.value;
                if (!d.minutesOverridden) {
                  d.minutes = (parseInt(d.pages, 10) || 0) * (state.config.briefMinutesPerPage || 3);
                  render();
                }
              },
            }),
          )
        : isMileage
          ? labeled(t('amount'),
              el('input', { value: fmtEuro(computedMileageAmount, state.lang), readonly: 'readonly' }),
            )
          : el('div'),
    ),
    isWork && act && act.needsAddress
      ? el('div', { style: { marginTop: '8px' } }, labeled(t('address'),
          el('input', { value: d.address, oninput: (e) => { d.address = e.target.value; } }),
        ))
      : null,
    el('div', { style: { marginTop: '8px' } },
      labeled(t('note'),
        el('input', { value: d.note, oninput: (e) => { d.note = e.target.value; } }),
      ),
    ),
    el('div', { style: { marginTop: '10px', display: 'flex', justifyContent: 'flex-end' } },
      el('button', { class: 'btn btn-primary', onClick: async () => {
        const entry = { ...d };
        if (isMileage) entry.amount = computedMileageAmount;
        if (entry.kind === 'time') entry.minutes = parseInt(entry.minutes, 10) || 0;
        if (entry.kind === 'cost') entry.amount  = parseFloat(entry.amount) || 0;
        await call('time.add', state.selectedSlug, entry);
        state.timeEntries = await call('time.list', state.selectedSlug);
        const keepDate = d.date;
        state.newEntryDraft = makeEmptyEntryDraft();
        state.newEntryDraft.date = keepDate;
        state.sessionDate = keepDate;
        render();
      } }, t('addEntry')),
    ),
  );
}

function labeled(label, input) {
  return el('div', {},
    el('div', { style: { fontSize: '11px', color: 'var(--muted)', marginBottom: '4px' } }, label),
    input,
  );
}

function renderWorkRow(e) {
  return el('div', { class: 'row', style: { gridTemplateColumns: '110px 1fr 90px 1fr 36px' } },
    el('span', { style: { color: 'var(--muted)' } }, fmtDate(e.date, state.lang)),
    el('span', {}, e.activity || '—'),
    el('span', {}, fmtMinutes(parseInt(e.minutes, 10) || 0, state.lang)),
    el('span', { style: { color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, e.note || ''),
    el('div', { class: 'row-actions' },
      el('button', { class: 'btn btn-ghost btn-sm', onClick: async () => {
        await call('time.delete', state.selectedSlug, e.id);
        state.timeEntries = await call('time.list', state.selectedSlug);
        render();
      } }, '×'),
    ),
  );
}

function renderCostRow(e) {
  return el('div', { class: 'row', style: { gridTemplateColumns: '110px 1fr 110px 1fr 36px' } },
    el('span', { style: { color: 'var(--muted)' } }, fmtDate(e.date, state.lang)),
    el('span', {}, (state.config.costTypes || []).find(c => c.kind === e.costType)?.name || e.costType),
    el('span', {}, fmtEuro(parseFloat(e.amount) || 0, state.lang)),
    el('span', { style: { color: 'var(--muted)' } }, e.note || ''),
    el('div', { class: 'row-actions' },
      el('button', { class: 'btn btn-ghost btn-sm', onClick: async () => {
        await call('time.delete', state.selectedSlug, e.id);
        state.timeEntries = await call('time.list', state.selectedSlug);
        render();
      } }, '×'),
    ),
  );
}

// ── Account tab (stub for MVP) ──────────────────────────────────────────────
function renderAccountTab() {
  return el('div', { class: 'page' }, el('p', { class: 'lead' }, t('accountStub')));
}

// ── Settings ────────────────────────────────────────────────────────────────
function renderSettings() {
  const cfg = state.config;
  return el('div', { class: 'page' },
    el('h1', {}, t('settings')),

    el('div', { style: { marginTop: '20px' } },
      el('h3', { class: 'section-head' }, t('settingsGeneral')),
      el('div', { class: 'field' },
        el('span', { class: 'field-key' }, t('language')),
        el('span', { class: 'field-val' },
          el('select', { value: cfg.language || 'de', onchange: (e) => {
            cfg.language = e.target.value; state.lang = cfg.language; saveConfig(); render();
          } },
            el('option', { value: 'de' }, 'Deutsch'),
            el('option', { value: 'en' }, 'English'),
          ),
        ),
      ),
    ),

    el('div', { style: { marginTop: '24px' } },
      el('h3', { class: 'section-head' }, t('settingsVault')),
      el('div', { class: 'field' },
        el('span', { class: 'field-key' }, t('vaultPath')),
        el('span', { class: 'field-val', style: { color: 'var(--muted)' } }, state.vaultPath || '—'),
      ),
      el('div', { style: { display: 'flex', gap: '6px', marginTop: '4px' } },
        el('button', { class: 'btn btn-sm', onClick: () => call('vault.reveal') }, t('revealVault')),
        el('button', { class: 'btn btn-sm', onClick: chooseVault }, t('chooseVault')),
      ),
    ),

    el('div', { style: { marginTop: '24px' } },
      el('h3', { class: 'section-head' }, t('settingsActivities')),
      el('div', { class: 'card', style: { padding: '6px 10px' } },
        el('div', { class: 'row head', style: { gridTemplateColumns: '1fr 110px 100px 110px 36px' } },
          el('span', {}, t('actName')), el('span', {}, t('actDefMin')),
          el('span', {}, t('actPerPage')), el('span', {}, t('actNeedsAddr')), el('span', {}),
        ),
        ...(cfg.activities || []).map((a, idx) =>
          el('div', { class: 'row', style: { gridTemplateColumns: '1fr 110px 100px 110px 36px' } },
            el('input', { value: a.name, oninput: (e) => { a.name = e.target.value; saveConfig(); } }),
            el('input', { type: 'number', value: a.defaultMinutes, oninput: (e) => { a.defaultMinutes = parseInt(e.target.value, 10) || 0; saveConfig(); } }),
            el('input', { type: 'checkbox', checked: !!a.perPage, onchange: (e) => { a.perPage = e.target.checked; saveConfig(); } }),
            el('input', { type: 'checkbox', checked: !!a.needsAddress, onchange: (e) => { a.needsAddress = e.target.checked; saveConfig(); } }),
            el('button', { class: 'btn btn-ghost btn-sm', onClick: () => { cfg.activities.splice(idx, 1); saveConfig(); render(); } }, '×'),
          ),
        ),
        el('div', { style: { padding: '8px 4px' } },
          el('button', { class: 'btn btn-sm', onClick: () => {
            cfg.activities.push({ id: uid('act'), name: 'Neue Tätigkeit', defaultMinutes: 30, perPage: false, needsAddress: false });
            saveConfig(); render();
          } }, t('add')),
        ),
      ),
    ),

    el('div', { style: { marginTop: '24px' } },
      el('h3', { class: 'section-head' }, t('settingsRoles')),
      el('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
        ...(cfg.roles || []).map((r, idx) =>
          el('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 10px', background: 'var(--panel-alt)', borderRadius: '20px' } },
            r,
            el('button', { class: 'btn btn-ghost btn-sm', style: { padding: '0 4px' }, onClick: () => { cfg.roles.splice(idx, 1); saveConfig(); render(); } }, '×'),
          ),
        ),
        el('button', { class: 'btn btn-sm', onClick: () => {
          const v = prompt('Rolle:'); if (!v) return;
          cfg.roles.push(v); saveConfig(); render();
        } }, t('add')),
      ),
    ),

    el('div', { style: { marginTop: '24px' } },
      el('h3', { class: 'section-head' }, t('settingsCosts')),
      el('div', { class: 'field' },
        el('span', { class: 'field-key' }, t('kmRate')),
        el('span', { class: 'field-val' },
          el('input', { type: 'number', step: '0.01', value: cfg.kmRate,
            oninput: (e) => { cfg.kmRate = parseFloat(e.target.value) || 0; saveConfig(); } }),
        ),
      ),
      el('div', { class: 'field' },
        el('span', { class: 'field-key' }, t('letterFactor')),
        el('span', { class: 'field-val' },
          el('input', { type: 'number', value: cfg.briefMinutesPerPage,
            oninput: (e) => { cfg.briefMinutesPerPage = parseInt(e.target.value, 10) || 0; saveConfig(); } }),
        ),
      ),
    ),
  );
}

// ── Modals ──────────────────────────────────────────────────────────────────
function renderModal() {
  const m = state.modal;
  if (m.type === 'newClient') {
    return modalShell(t('newClient'),
      el('input', {
        autofocus: true,
        placeholder: t('namePlaceholder'),
        value: m.name,
        oninput: (e) => { m.name = e.target.value; },
        onkeydown: (e) => { if (e.key === 'Enter') doCreate(); if (e.key === 'Escape') closeModal(); },
      }),
      [
        el('button', { class: 'btn', onClick: closeModal }, t('cancel')),
        el('button', { class: 'btn btn-primary', onClick: doCreate }, t('create')),
      ],
    );
    function doCreate() {
      const name = (m.name || '').trim(); if (!name) return;
      call('clients.create', name).then(async ({ slug }) => {
        await refreshClientList();
        closeModal();
        openClient(slug);
      });
    }
  }
  if (m.type === 'renameClient') {
    return modalShell(t('rename'),
      el('input', {
        autofocus: true,
        value: m.name,
        oninput: (e) => { m.name = e.target.value; },
        onkeydown: (e) => { if (e.key === 'Enter') doRename(); if (e.key === 'Escape') closeModal(); },
      }),
      [
        el('button', { class: 'btn', onClick: closeModal }, t('cancel')),
        el('button', { class: 'btn btn-primary', onClick: doRename }, t('save')),
      ],
    );
    async function doRename() {
      const name = (m.name || '').trim(); if (!name) return;
      await call('clients.rename', state.selectedSlug, name);
      state.client.name = name;
      await refreshClientList();
      closeModal();
    }
  }
  return null;
}
function modalShell(title, body, actions) {
  return el('div', { class: 'modal-back', onClick: (e) => { if (e.target.classList.contains('modal-back')) closeModal(); } },
    el('div', { class: 'modal' },
      el('h2', {}, title),
      body,
      el('div', { class: 'modal-actions' }, ...actions),
    ),
  );
}
function closeModal() { state.modal = null; render(); }

// ── Go ──────────────────────────────────────────────────────────────────────
boot();
