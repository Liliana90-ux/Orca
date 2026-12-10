const { contextBridge, ipcRenderer } = require('electron');

function subscribe(channel, callback) {
  if (typeof callback !== 'function') return () => {};
  const listener = (_event, payload) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

function invoke(channel, ...args) {
  return ipcRenderer.invoke(channel, ...args);
}

contextBridge.exposeInMainWorld('orcaDesktop', {
  platform: 'electron',

  // Tab / navigation surface
  setBrowserBounds: (tabId, bounds) => ipcRenderer.send('orca:browser:bounds', tabId, bounds),
  navigate: (tabId, url) => invoke('orca:browser:navigate', tabId, url),
  back: (tabId) => ipcRenderer.send('orca:browser:history', tabId, 'back'),
  forward: (tabId) => ipcRenderer.send('orca:browser:history', tabId, 'forward'),
  reload: (tabId) => ipcRenderer.send('orca:browser:reload', tabId),
  stop: (tabId) => ipcRenderer.send('orca:browser:stop', tabId),
  closeTab: (tabId) => ipcRenderer.send('orca:browser:close-tab', tabId),
  setPrivate: (tabId, isPrivate) => ipcRenderer.send('orca:browser:set-private', tabId, isPrivate),

  // Page features
  findInPage: (tabId, text, forward) => ipcRenderer.send('orca:find', tabId, text, forward),
  stopFindInPage: (tabId, clearSelection) => ipcRenderer.send('orca:find-stop', tabId, clearSelection),
  setZoom: (tabId, factor) => ipcRenderer.send('orca:zoom', tabId, factor),
  getZoom: (tabId) => invoke('orca:zoom-get', tabId),
  openExternal: (url) => invoke('orca:open-external', url),
  setContentSize: (width, height) => ipcRenderer.send('orca:set-content-size', width, height),
  setLanguages: (languages) => ipcRenderer.send('orca:set-languages', languages),

  // Site data
  clearData: (options) => invoke('orca:clear-data', options),
  getCookies: (domain) => invoke('orca:get-cookies', domain),
  removeCookie: (url, name) => invoke('orca:remove-cookie', url, name),
  clearCookies: () => invoke('orca:clear-cookies'),
  setPermission: (permission, origin, status) => invoke('orca:set-permission', permission, origin, status),
  respondPermission: (id, status) => ipcRenderer.send('orca:permission-response', id, status),

  // Host preferences (shield, https-only, cookies, permissions)
  sendPrefs: (prefs) => ipcRenderer.send('orca:prefs', prefs),

  // Extensions
  loadExtension: () => invoke('orca:extensions:load'),
  listExtensions: () => invoke('orca:extensions:list'),
  removeExtension: (id) => invoke('orca:extensions:remove', id),
  setExtensionEnabled: (id, enabled) => invoke('orca:extensions:set-enabled', id, enabled),
  persistExtensions: (list) => ipcRenderer.send('orca:extensions:persist', list),

  // Downloads
  openDownload: (id) => invoke('orca:download-open', id),
  showDownloadInFolder: (id) => invoke('orca:download-show', id),

  // Events
  onNavigation: (callback) => subscribe('orca:browser:navigation', callback),
  onTitle: (callback) => subscribe('orca:browser:title', callback),
  onFavicon: (callback) => subscribe('orca:browser:favicon', callback),
  onError: (callback) => subscribe('orca:browser:error', callback),
  onLoading: (callback) => subscribe('orca:browser:loading', callback),
  onFindResult: (callback) => subscribe('orca:browser:find-result', callback),
  onDownloadProgress: (callback) => subscribe('orca:download-progress', callback),
  onExtensionChanged: (callback) => subscribe('orca:extensions-changed', callback),
  onShieldBlocked: (callback) => subscribe('orca:shield:blocked', callback),
  onFindResult: (callback) => subscribe('orca:browser:find-result', callback),
  onNewTabRequest: (callback) => subscribe('orca:browser:new-tab', callback),
});

// Shortcuts captured in the website webContents are replayed in the UI window.
ipcRenderer.on('orca:shortcut', (_event, shortcut) => {
  window.dispatchEvent(
    new KeyboardEvent('keydown', {
      key: shortcut.key,
      code: shortcut.code,
      ctrlKey: Boolean(shortcut.ctrlKey),
      shiftKey: Boolean(shortcut.shiftKey),
      altKey: Boolean(shortcut.altKey),
      metaKey: Boolean(shortcut.metaKey),
      bubbles: true,
      cancelable: true,
    })
  );
});

// Permission prompts originating from a website.
ipcRenderer.on('orca:permission-request', (_event, payload) => {
  window.dispatchEvent(new CustomEvent('orca:permission-request', { detail: payload }));
});

// Requests blocked by Orca Shield.
ipcRenderer.on('orca:shield:blocked', (_event, payload) => {
  window.dispatchEvent(new CustomEvent('orca:shield-blocked', { detail: payload }));
});

// "Open link in new tab" / window.open from a page.
ipcRenderer.on('orca:browser:new-tab', (_event, payload) => {
  window.dispatchEvent(new CustomEvent('orca:new-tab-request', { detail: payload }));
});
