const { contextBridge, ipcRenderer } = require('electron');

function subscribe(channel, callback) {
  if (typeof callback !== 'function') return () => {};
  const listener = (_event, payload) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('orcaDesktop', {
  platform: 'electron',
  setBrowserBounds: (tabId, bounds) => ipcRenderer.send('orca:browser:bounds', tabId, bounds),
  navigate: (tabId, url) => ipcRenderer.invoke('orca:browser:navigate', tabId, url),
  back: (tabId) => ipcRenderer.send('orca:browser:history', tabId, 'back'),
  forward: (tabId) => ipcRenderer.send('orca:browser:history', tabId, 'forward'),
  reload: (tabId) => ipcRenderer.send('orca:browser:reload', tabId),
  closeTab: (tabId) => ipcRenderer.send('orca:browser:close-tab', tabId),
  openExternal: (url) => ipcRenderer.invoke('orca:open-external', url),
  onNavigation: (callback) => subscribe('orca:browser:navigation', callback),
  onTitle: (callback) => subscribe('orca:browser:title', callback),
  onError: (callback) => subscribe('orca:browser:error', callback),
  onDownloadProgress: (callback) => subscribe('orca:download-progress', callback),
});

// Browser shortcuts are intercepted in the native website WebContents and
// forwarded as ordinary key events so the shared React app handles them.
ipcRenderer.on('orca:shortcut', (_event, shortcut) => {
  window.dispatchEvent(new KeyboardEvent('keydown', {
    key: shortcut.key,
    ctrlKey: Boolean(shortcut.ctrlKey),
    shiftKey: Boolean(shortcut.shiftKey),
    altKey: Boolean(shortcut.altKey),
    metaKey: Boolean(shortcut.metaKey),
    bubbles: true,
    cancelable: true,
  }));
});

// Native Chromium reports when its history stack cannot satisfy a request.
ipcRenderer.on('orca:browser:history-fallback', (_event, detail) => {
  window.dispatchEvent(new CustomEvent('orca:history-fallback', { detail }));
});
