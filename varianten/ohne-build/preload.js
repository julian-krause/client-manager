// Typed messaging bridge. Renderer never touches fs directly — every call
// goes through ipcRenderer.invoke and returns { ok, data } | { ok, error }.

const { contextBridge, ipcRenderer } = require('electron');

function call(channel, ...args) { return ipcRenderer.invoke(channel, ...args); }

contextBridge.exposeInMainWorld('api', {
  app: {
    getInitial: () => call('app:getInitial'),
  },
  vault: {
    choose: () => call('vault:choose'),
    reveal: () => call('vault:reveal'),
  },
  config: {
    get:  () => call('config:get'),
    save: (cfg) => call('config:save', cfg),
  },
  clients: {
    list:       () => call('clients:list'),
    create:     (name) => call('clients:create', name),
    get:        (slug) => call('clients:get', slug),
    save:       (slug, client) => call('clients:save', slug, client),
    rename:     (slug, newName) => call('clients:rename', slug, newName),
    delete:     (slug) => call('clients:delete', slug),
    openFolder: (slug) => call('clients:openFolder', slug),
  },
  notes: {
    get:  (slug) => call('notes:get', slug),
    save: (slug, text) => call('notes:save', slug, text),
  },
  participants: {
    get:  (slug) => call('participants:get', slug),
    save: (slug, list) => call('participants:save', slug, list),
  },
  account: {
    get:  (slug) => call('account:get', slug),
    save: (slug, data) => call('account:save', slug, data),
  },
  events: {
    get:    (slug) => call('events:get', slug),
    save:   (slug, list) => call('events:save', slug, list),
    getAll: () => call('events:getAll'),
  },
  registries: {
    get: () => call('registries:get'),
  },
  time: {
    list:   (slug) => call('time:list', slug),
    add:    (slug, entry) => call('time:add', slug, entry),
    update: (slug, id, patch) => call('time:update', slug, id, patch),
    delete: (slug, id) => call('time:delete', slug, id),
  },
});
