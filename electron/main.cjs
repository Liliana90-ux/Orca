const { app, BaseWindow, WebContentsView, Menu, ipcMain, shell, session } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

let mainWindow = null;
let uiView = null;
const browserViews = new Map();
const browserBounds = new Map();

function isHttpUrl(value) {
  return typeof value === 'string' && /^https?:\/\//i.test(value);
}

function sendToUi(channel, payload) {
  if (uiView && !uiView.webContents.isDestroyed()) {
    uiView.webContents.send(channel, payload);
  }
}

function closeBrowserView(tabId) {
  const view = browserViews.get(tabId);
  if (!view) return;
  browserViews.delete(tabId);
  browserBounds.delete(tabId);
  if (mainWindow && !mainWindow.isDestroyed()) {
    try { mainWindow.contentView.removeChildView(view); } catch { /* window is closing */ }
  }
  if (!view.webContents.isDestroyed()) view.webContents.close();
}

function createBrowserView(tabId) {
  const existing = browserViews.get(tabId);
  if (existing && !existing.webContents.isDestroyed()) return existing;

  const view = new WebContentsView({
    webPreferences: {
      partition: 'persist:orca-browser',
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
    },
  });
  browserViews.set(tabId, view);
  mainWindow.contentView.addChildView(view);
  const savedBounds = browserBounds.get(tabId);
  view.setBounds(savedBounds && savedBounds.visible
    ? { x: savedBounds.x, y: savedBounds.y, width: savedBounds.width, height: savedBounds.height }
    : { x: 0, y: 0, width: 0, height: 0 });

  const contents = view.webContents;
  contents.setWindowOpenHandler(({ url }) => {
    // Keep pop-up navigation in the current Orca tab and reject non-web schemes.
    if (isHttpUrl(url)) contents.loadURL(url).catch(() => {});
    return { action: 'deny' };
  });
  contents.on('will-navigate', (event, url) => {
    if (!isHttpUrl(url)) event.preventDefault();
  });
  contents.on('will-redirect', (event, url) => {
    if (!isHttpUrl(url)) event.preventDefault();
  });
  contents.on('did-navigate', (_event, url) => {
    sendToUi('orca:browser:navigation', { tabId, url, title: contents.getTitle(), canGoBack: contents.navigationHistory.canGoBack() });
  });
  contents.on('did-navigate-in-page', (_event, url) => {
    sendToUi('orca:browser:navigation', { tabId, url, title: contents.getTitle(), canGoBack: contents.navigationHistory.canGoBack() });
  });
  contents.on('page-title-updated', (_event, title) => {
    sendToUi('orca:browser:title', { tabId, title, url: contents.getURL() });
  });
  contents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    if (!isMainFrame || errorCode === -3) return;
    sendToUi('orca:browser:error', { tabId, message: errorDescription, url: validatedURL, errorCode });
  });
  contents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    const key = input.key.toLowerCase();
    const ctrl = input.control || input.meta;
    if (ctrl && key === 'r' && !input.shift) {
      event.preventDefault();
      contents.reload();
      return;
    }
    if (input.alt && key === 'arrowleft') {
      event.preventDefault();
      if (contents.navigationHistory.canGoBack()) contents.navigationHistory.goBack();
      else sendToUi('orca:browser:history-fallback', { tabId, direction: 'back' });
      return;
    }
    if (input.alt && key === 'arrowright') {
      event.preventDefault();
      if (contents.navigationHistory.canGoForward()) contents.navigationHistory.goForward();
      else sendToUi('orca:browser:history-fallback', { tabId, direction: 'forward' });
      return;
    }
    if (ctrl && input.shift && key === 't') {
      event.preventDefault();
      sendToUi('orca:shortcut', { key: 't', ctrlKey: true, shiftKey: true });
    } else if (ctrl && !input.shift && ['l', 't', 'w'].includes(key)) {
      event.preventDefault();
      sendToUi('orca:shortcut', { key, ctrlKey: true });
    }
  });

  return view;
}

function updateUiBounds() {
  if (!mainWindow || !uiView || mainWindow.isDestroyed()) return;
  const { width, height } = mainWindow.getContentBounds();
  uiView.setBounds({ x: 0, y: 0, width, height });
}

function createWindow() {
  mainWindow = new BaseWindow({
    width: 1440,
    height: 920,
    minWidth: 640,
    minHeight: 520,
    show: false,
    title: 'Orca Browser',
    backgroundColor: '#0b1e33',
  });

  uiView = new WebContentsView({
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  mainWindow.contentView.addChildView(uiView);
  updateUiBounds();
  mainWindow.on('resize', updateUiBounds);
  mainWindow.on('closed', () => {
    for (const tabId of [...browserViews.keys()]) closeBrowserView(tabId);
    if (uiView && !uiView.webContents.isDestroyed()) uiView.webContents.close();
    uiView = null;
    mainWindow = null;
  });

  uiView.webContents.once('did-finish-load', () => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.show();
  });

  if (process.env.ORCA_START_URL) {
    uiView.webContents.loadURL(process.env.ORCA_START_URL);
  } else {
    uiView.webContents.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

app.whenReady().then(() => {
  const browserSession = session.fromPartition('persist:orca-browser');
  let downloadSequence = 0;
  browserSession.on('will-download', (_event, item) => {
    const downloadsDir = app.getPath('downloads');
    const safeName = path.basename(item.getFilename() || 'download');
    const extension = path.extname(safeName);
    const stem = extension ? safeName.slice(0, -extension.length) : safeName;
    let savePath = path.join(downloadsDir, safeName);
    let suffix = 1;
    while (fs.existsSync(savePath)) {
      savePath = path.join(downloadsDir, `${stem} (${suffix++})${extension}`);
    }
    const downloadId = `desktop-${Date.now()}-${++downloadSequence}`;
    item.setSavePath(savePath);
    const sendProgress = () => {
      const total = item.getTotalBytes();
      const received = item.getReceivedBytes();
      sendToUi('orca:download-progress', {
        id: downloadId,
        filename: path.basename(savePath),
        received,
        total,
        percent: total > 0 ? Math.round((received / total) * 100) : 0,
        state: item.getState(),
        path: savePath,
      });
    };
    item.on('updated', sendProgress);
    item.once('done', sendProgress);
  });

  ipcMain.handle('orca:open-external', async (event, url) => {
    if (!uiView || event.sender !== uiView.webContents || !isHttpUrl(url)) return false;
    await shell.openExternal(url);
    return true;
  });

  ipcMain.handle('orca:browser:navigate', async (event, tabId, url) => {
    if (!uiView || event.sender !== uiView.webContents || typeof tabId !== 'string' || !isHttpUrl(url)) return false;
    const view = createBrowserView(tabId);
    mainWindow.contentView.addChildView(view);
    if (view.webContents.getURL() !== url) await view.webContents.loadURL(url);
    return true;
  });

  ipcMain.on('orca:browser:bounds', (event, tabId, bounds) => {
    if (!uiView || event.sender !== uiView.webContents || typeof tabId !== 'string') return;
    if (!bounds || typeof bounds !== 'object') return;
    const normalized = {
      x: Math.max(0, Math.round(Number(bounds.x) || 0)),
      y: Math.max(0, Math.round(Number(bounds.y) || 0)),
      width: Math.max(0, Math.round(Number(bounds.width) || 0)),
      height: Math.max(0, Math.round(Number(bounds.height) || 0)),
      visible: bounds.visible === true,
    };
    browserBounds.set(tabId, normalized);
    const view = browserViews.get(tabId);
    if (!view || view.webContents.isDestroyed()) return;
    if (!normalized.visible || normalized.width < 2 || normalized.height < 2) {
      view.setBounds({ x: 0, y: 0, width: 0, height: 0 });
      return;
    }
    mainWindow.contentView.addChildView(view);
    view.setBounds({
      x: normalized.x,
      y: normalized.y,
      width: Math.max(1, normalized.width),
      height: Math.max(1, normalized.height),
    });
  });

  ipcMain.on('orca:browser:history', (event, tabId, direction) => {
    if (!uiView || event.sender !== uiView.webContents) return;
    const view = browserViews.get(tabId);
    if (!view || view.webContents.isDestroyed()) return;
    if (direction === 'back') {
      if (view.webContents.navigationHistory.canGoBack()) view.webContents.navigationHistory.goBack();
      else sendToUi('orca:browser:history-fallback', { tabId, direction });
    } else if (direction === 'forward') {
      if (view.webContents.navigationHistory.canGoForward()) view.webContents.navigationHistory.goForward();
      else sendToUi('orca:browser:history-fallback', { tabId, direction });
    }
  });

  ipcMain.on('orca:browser:reload', (event, tabId) => {
    if (!uiView || event.sender !== uiView.webContents) return;
    const view = browserViews.get(tabId);
    if (view && !view.webContents.isDestroyed()) view.webContents.reload();
  });

  ipcMain.on('orca:browser:close-tab', (event, tabId) => {
    if (!uiView || event.sender !== uiView.webContents || typeof tabId !== 'string') return;
    closeBrowserView(tabId);
  });

  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'File', submenu: [{ role: 'close' }] },
    { label: 'Edit', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    { label: 'View', submenu: [{ role: 'reload' }, { role: 'toggleDevTools' }, { type: 'separator' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }] },
  ]));

  createWindow();
  app.on('activate', () => {
    if (!mainWindow || mainWindow.isDestroyed()) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
