const {
  app,
  BaseWindow,
  WebContentsView,
  Menu,
  ipcMain,
  shell,
  session,
  dialog,
} = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { URL } = require('node:url');

// ---------------------------------------------------------------------------
// Orca Browser — Windows host
//
// One Chromium WebContentsView renders the Orca UI. Each website tab gets its
// own WebContentsView in a persistent (or in-memory private) session. All
// privileged capability stays in this process; the renderer only talks to a
// context-isolated preload bridge.
// ---------------------------------------------------------------------------

const PERSISTENT_PARTITION = 'persist:orca-browser';
const PRIVATE_PARTITION = 'orca-private';

let mainWindow = null;
let uiView = null;
const browserViews = new Map(); // tabId -> WebContentsView
const browserBounds = new Map(); // tabId -> bounds
const tabPrivate = new Map(); // tabId -> boolean
const tabByWebContentsId = new Map(); // webContents.id -> tabId
const downloadPaths = new Map(); // id -> absolute path
let downloadSequence = 0;

let prefs = {
  shieldLevel: 'medium',
  httpsOnly: true,
  blockThirdPartyCookies: true,
  shieldDisabled: {},
  permissions: {},
  languages: ['en'],
};
const permissionPending = new Map(); // id -> { callback, webContents }
let permissionSequence = 0;
let installedExtensions = []; // { id, name, path, enabled, version, description, permissions }

const BLOCKED_HOSTS = new Set(
  (
    'doubleclick.net,googlesyndication.com,googleadservices.com,google-analytics.com,adservice.google.com,' +
    'ads.yahoo.com,advertising.com,adnxs.com,adsystem.com,advertising.amazon.com,ads.twitter.com,' +
    'facebook.com/tr,analytics.facebook.com,connect.facebook.net,scorecardresearch.com,quantserve.com,' +
    'criteo.com,criteo.net,rubiconproject.com,openx.net,pubmatic.com,indexww.com,sumologic.com,' +
    'taboola.com,outbrain.com,adsrvr.org,bluekai.com,exelator.com,mathtag.com,moatads.com,' +
    'doubleverify.com,iasds01.com,adsafeprotected.com,teads.tv,smartadserver.com,spotxchange.com,' +
    'yieldmo.com,stickyadstv.com,tremorhub.com,yieldoptimizer.com,33across.com,sharethrough.com,' +
    'triplelift.com,pubwise.io,contextweb.com,tynt.com,advertising.com,adform.net,bidswitch.net,' +
    'casalemedia.com,creativecdn.com,dotomi.com,emxdgt.com,gumgum.com,kochava.com,lijit.com,' +
    'lkqd.net,media.net,nativeads.com,newscgp.com,omtrdc.net,openx.com,pardot.com,pro-market.net,' +
    'quantcount.com,rhythmone.com,sail-horizon.com,sizmek.com,storygize.net,taboola.com,tapad.com,' +
    'treasuredata.com,tribalfusion.com,turn.com,vimeo.com/ads,w55c.net,weborama.fr,yahoo.com/ads,' +
    'zemanta.com,zedo.com,adroll.com,adenko.com,adcolony.com,chartbeat.com,segment.com,segment.io,' +
    'sentry.io,hotjar.com,crazyegg.com,fullstory.com,mixpanel.com,amplitude.com,heapanalytics.com,' +
    'mouseflow.com,optimizely.com,siteimprove.com,usabilla.com,iubenda.com,consentmanager.net,' +
    'onetrust.com,trustarc.com,disqus.com,livefyre.com,voicer.com,adblade.com,adsnative.com,' +
    'revcontent.com,mgid.com,adhoc2.net,aniview.com,atomex.net,bidtheatre.com,brightcom.com,' +
    'cyberrent.com,dianomi.com,digilant.com,digitru.st,drivenetwork.com,epom.com,flurry.com,' +
    'hitbox.com,inmobi.com,innovid.com,juiceadv.com,loopme.com,mojang.com,nexage.com,nexsen.com,' +
    'phluant.com,popin.cc,popunder.ru,propellerads.com,quantcast.com,rdtk.io,redintelligence.net,' +
    'rockabox.com,rupp.com,sail-personalize.com,schibsted.com,shareahead.com,silverpush.co,' +
    'skimresources.com,sspinc.net,streamrail.com,streamrail.net,stroeer.com,tagcdn.com,tagcommander.com,' +
    'tidaltv.com,tns-counter.ru,trafficjunky.net,tribalfusion.com,tubemogul.com,ucf.ru,unrulymedia.com,' +
    'velti.com,videologygroup.com,viglink.com,walkme.com,webtrends.com,webtrendslive.com,wisepops.com,' +
    'yandex.ru/metrika,zynga.com/ads,chartboost.com,unityads.unity3d.com,vungle.com,ironsrc.com,' +
    'applovin.com,adsbynimbus.com,amazon-adsystem.com,analytics.amazon.com,metrics.amazon.com'
  ).split(',')
);

const STRICT_EXTRA = new Set(
  (
    'telemetry.mozilla.org,www.google-analytics.com,ssl.google-analytics.com,www.googletagmanager.com,' +
    'tag.manager.google,analytics.twitter.com,static.ads-twitter.com,ads.linkedin.com,analytics.linkedin.com,' +
    'px.ads.linkedin.com,bat.bing.com,analytics.yahoo.com,udc.yahoo.com,sp.yahoo.com,ads.yahoo.com,' +
    'extole.com,kissmetrics.com,nav.att.com,logx.optimizely.com,errors.hmheng.com,pstats.com,' +
    'sitestat.com,clustrmaps.com,statcounter.com,histats.com,amear.com,alexametrics.com,' +
    'crazyegg.com,hotjar.com,fullstory.com,sentry.io,bugsnag.com,logrocket.com,rudderstack.com,' +
    'tealiumiq.com,tiqcdn.com,ensighten.com,newrelic.com,bam.nr-data.net,js-agent.newrelic.com'
  ).split(',')
);

function isHttpUrl(value) {
  return typeof value === 'string' && /^https?:\/\//i.test(value);
}

function sendToUi(channel, payload) {
  if (uiView && !uiView.webContents.isDestroyed()) {
    uiView.webContents.send(channel, payload);
  }
}

function getSessionFor(isPrivate) {
  return session.fromPartition(isPrivate ? PRIVATE_PARTITION : PERSISTENT_PARTITION);
}

function normalizeBounds(bounds) {
  if (!bounds || typeof bounds !== 'object') return null;
  const width = Math.round(Number(bounds.width) || 0);
  const height = Math.round(Number(bounds.height) || 0);
  if (width < 1 || height < 1) return null;
  return {
    x: Math.max(0, Math.round(Number(bounds.x) || 0)),
    y: Math.max(0, Math.round(Number(bounds.y) || 0)),
    width,
    height,
    visible: bounds.visible !== false,
  };
}

function closeBrowserView(tabId) {
  const view = browserViews.get(tabId);
  if (!view) return;
  tabByWebContentsId.delete(view.webContents.id);
  browserViews.delete(tabId);
  browserBounds.delete(tabId);
  if (mainWindow && !mainWindow.isDestroyed()) {
    try {
      mainWindow.contentView.removeChildView(view);
    } catch {
      /* window closing */
    }
  }
  if (!view.webContents.isDestroyed()) {
    try {
      view.webContents.close();
    } catch {
      /* already destroyed */
    }
  }
}

function createBrowserView(tabId, isPrivate = false) {
  const existing = browserViews.get(tabId);
  if (existing && !existing.webContents.isDestroyed()) return existing;

  const view = new WebContentsView({
    webPreferences: {
      partition: isPrivate ? PRIVATE_PARTITION : PERSISTENT_PARTITION,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      autoplayPolicy: 'user-gesture-required',
    },
  });
  browserViews.set(tabId, view);
  tabPrivate.set(tabId, isPrivate);
  tabByWebContentsId.set(view.webContents.id, tabId);
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.contentView.addChildView(view);
  }
  const saved = browserBounds.get(tabId);
  view.setBounds(saved ? { x: saved.x, y: saved.y, width: saved.width, height: saved.height } : { x: 0, y: 0, width: 0, height: 0 });

  const contents = view.webContents;

  contents.setWindowOpenHandler(({ url }) => {
    if (isHttpUrl(url)) {
      sendToUi('orca:browser:new-tab', { url });
      return { action: 'deny' };
    }
    if (typeof url === 'string' && !url.startsWith('devtools:')) {
      void shell.openExternal(url).catch(() => false);
    }
    return { action: 'deny' };
  });

  contents.on('will-navigate', (event, url) => {
    if (isHttpUrl(url)) return;
    event.preventDefault();
    if (typeof url === 'string') void shell.openExternal(url).catch(() => false);
  });
  contents.on('will-redirect', (event, url) => {
    if (!isHttpUrl(url)) event.preventDefault();
  });
  contents.on('did-navigate', (_event, url) => {
    sendToUi('orca:browser:navigation', {
      tabId,
      url,
      title: contents.getTitle(),
      canGoBack: contents.navigationHistory.canGoBack(),
      canGoForward: contents.navigationHistory.canGoForward(),
    });
  });
  contents.on('did-navigate-in-page', (_event, url) => {
    sendToUi('orca:browser:navigation', {
      tabId,
      url,
      title: contents.getTitle(),
      canGoBack: contents.navigationHistory.canGoBack(),
      canGoForward: contents.navigationHistory.canGoForward(),
    });
  });
  contents.on('page-title-updated', (_event, title) => {
    sendToUi('orca:browser:title', { tabId, title, url: contents.getURL() });
  });
  contents.on('page-favicon-updated', (_event, favicons) => {
    const favicon = favicons && favicons[0];
    if (favicon) sendToUi('orca:browser:favicon', { tabId, favicon });
  });
  contents.on('did-start-loading', () => {
    sendToUi('orca:browser:loading', { tabId, loading: true, progress: 0.08 });
  });
  contents.on('did-stop-loading', () => {
    sendToUi('orca:browser:loading', { tabId, loading: false, progress: 1 });
  });
  contents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    if (!isMainFrame || errorCode === -3) return;
    sendToUi('orca:browser:error', {
      tabId,
      message: errorDescription || 'The page could not be loaded.',
      url: validatedURL,
      errorCode,
    });
  });
  contents.on('render-process-gone', (_event, details) => {
    sendToUi('orca:browser:error', {
      tabId,
      message: `The page crashed (${details?.reason || 'unknown'}). You can reload the tab.`,
      errorCode: -1,
    });
  });
  contents.on('unresponsive', () => {
    sendToUi('orca:browser:error', { tabId, message: 'The page stopped responding.', errorCode: -2 });
  });
  contents.on('found-in-page', (_event, result) => {
    sendToUi('orca:browser:find-result', {
      tabId,
      matchCount: result?.matches ?? 0,
      activeMatch: result?.activeMatchOrdinal ?? 0,
    });
  });
  contents.on('context-menu', (_event, params) => {
    buildPageContextMenu(contents, params);
  });
  contents.on('before-input-event', (event, input) => {
    forwardShortcut(event, input, contents);
  });

  return view;
}

function buildPageContextMenu(contents, params) {
  const template = [];
  if (params.linkURL) {
    template.push({
      label: 'Open link in new tab',
      click: () => sendToUi('orca:browser:new-tab', { url: params.linkURL }),
    });
    template.push({
      label: 'Copy link address',
      click: () => {
        const { clipboard } = require('electron');
        clipboard.writeText(params.linkURL);
      },
    });
    template.push({ type: 'separator' });
  }
  if (params.mediaType === 'image' && params.srcURL) {
    template.push({
      label: 'Save image as…',
      click: () => {
        const ses = contents.session;
        ses.downloadURL(params.srcURL);
      },
    });
    template.push({ type: 'separator' });
  }
  if (params.isEditable) {
    template.push({ label: 'Undo', role: 'undo' });
    template.push({ label: 'Redo', role: 'redo' });
    template.push({ type: 'separator' });
    template.push({ label: 'Cut', role: 'cut' });
    template.push({ label: 'Copy', role: 'copy' });
    template.push({ label: 'Paste', role: 'paste' });
    template.push({ label: 'Select all', role: 'selectAll' });
    template.push({ type: 'separator' });
  }
  template.push({ label: 'Back', click: () => { if (contents.navigationHistory.canGoBack()) contents.navigationHistory.goBack(); } });
  template.push({ label: 'Forward', click: () => { if (contents.navigationHistory.canGoForward()) contents.navigationHistory.goForward(); } });
  template.push({ label: 'Reload', click: () => contents.reload() });
  template.push({ type: 'separator' });
  template.push({ label: 'Save page as…', click: () => contents.savePage() });
  template.push({ label: 'Inspect element', click: () => contents.inspectElement(params.x, params.y) });
  Menu.buildFromTemplate(template).popup({ window: mainWindow });
}

function forwardShortcut(event, input, contents) {
  if (input.type !== 'keyDown') return;
  const key = (input.key || '').toLowerCase();
  const ctrl = input.control || input.meta;
  const shift = input.shift;
  const alt = input.alt;
  let handled = true;
  if (ctrl && !shift && ['l', 't', 'w', 'r', 'f', 'g', 'j', 'h', 'b', 'd'].includes(key)) {
    handled = true;
  } else if (ctrl && shift && ['t', 'r', 'g', 'b', 'd'].includes(key)) {
    handled = true;
  } else if (ctrl && ['=', '-', '0'].includes(key)) {
    handled = true;
  } else if (alt && (key === 'arrowleft' || key === 'arrowright')) {
    handled = true;
  } else if (key === 'f3') {
    handled = true;
  } else if (key === 'f5') {
    handled = true;
  } else {
    handled = false;
  }
  if (!handled) return;
  event.preventDefault();
  sendToUi('orca:shortcut', {
    key: input.key,
    code: input.code,
    ctrlKey: Boolean(ctrl),
    shiftKey: Boolean(shift),
    altKey: Boolean(alt),
    metaKey: Boolean(input.meta),
  });
  // Reference contents so the closure is not flagged as unused.
  void contents;
}

// ---------------------------------------------------------------------------
// Sessions: shield, permissions, downloads, HTTPS-only
// ---------------------------------------------------------------------------

function hostOf(url) {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return '';
  }
}

function isBlockedRequest(url, tabUrl) {
  const host = hostOf(url);
  if (!host) return false;
  const siteHost = hostOf(tabUrl || '');
  if (siteHost && prefs.shieldDisabled[siteHost]) return false;
  if (prefs.shieldLevel === 'off') return false;
  if (BLOCKED_HOSTS.has(host)) return true;
  if (prefs.shieldLevel === 'strict' && STRICT_EXTRA.has(host)) return true;
  return false;
}

function attachSessionHandlers(ses, { allowExtensions = false } = {}) {
  ses.webRequest.onBeforeRequest({ urls: ['*://*/*'] }, (details, callback) => {
    const tabId = tabByWebContentsId.get(details.webContentsId);
    const view = tabId ? browserViews.get(tabId) : null;
    const tabUrl = view && !view.webContents.isDestroyed() ? view.webContents.getURL() : '';
    if (isHttpUrl(details.url) && prefs.httpsOnly && details.url.startsWith('http://')) {
      callback({ redirectURL: details.url.replace(/^http:\/\//i, 'https://') });
      return;
    }
    if (isBlockedRequest(details.url, tabUrl)) {
      sendToUi('orca:shield:blocked', { tabId, url: details.url, host: hostOf(details.url) });
      callback({ cancel: true });
      return;
    }
    callback({});
  });

  ses.setPermissionRequestHandler((webContents, permission, callback, details) => {
    const origin = details?.requestingOrigin || (webContents ? webContents.getURL() : 'default');
    const key = `${permission}:${origin}`;
    const stored = prefs.permissions[key] || prefs.permissions[`${permission}:default`] || 'ask';
    if (stored === 'allow') {
      callback(true);
      return;
    }
    if (stored === 'deny') {
      callback(false);
      return;
    }
    const id = ++permissionSequence;
    permissionPending.set(id, { callback, webContents });
    sendToUi('orca:permission-request', { id, permission, origin });
    // Safety timeout: deny after 2 minutes if the user does nothing.
    setTimeout(() => {
      const pending = permissionPending.get(id);
      if (!pending) return;
      permissionPending.delete(id);
      pending.callback(false);
    }, 120000).unref?.();
  });

  ses.setPermissionCheckHandler((webContents, permission, requestingOrigin) => {
    const key = `${permission}:${requestingOrigin}`;
    const stored = prefs.permissions[key] || prefs.permissions[`${permission}:default`] || 'ask';
    return stored === 'allow';
  });

  ses.on('will-download', (_event, item) => {
    const downloadsDir = app.getPath('downloads');
    const original = item.getFilename() || 'download';
    const safeName = path.basename(original);
    const extension = path.extname(safeName);
    const stem = extension ? safeName.slice(0, -extension.length) : safeName;
    let savePath = path.join(downloadsDir, safeName);
    let suffix = 1;
    while (fs.existsSync(savePath)) {
      savePath = path.join(downloadsDir, `${stem} (${suffix++})${extension}`);
    }
    const downloadId = `desktop-${Date.now()}-${++downloadSequence}`;
    item.setSavePath(savePath);
    downloadPaths.set(downloadId, savePath);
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
    sendProgress();
  });
}

// ---------------------------------------------------------------------------
// Window
// ---------------------------------------------------------------------------

function updateUiBounds() {
  if (!mainWindow || !uiView || mainWindow.isDestroyed()) return;
  const bounds = mainWindow.getContentBounds();
  uiView.setBounds({ x: 0, y: 0, width: bounds.width, height: bounds.height });
}

function createWindow() {
  mainWindow = new BaseWindow({
    width: 1360,
    height: 880,
    minWidth: 480,
    minHeight: 420,
    show: false,
    title: 'Orca Browser',
    backgroundColor: '#0b1e33',
    titleBarStyle: 'hiddenInset',
    autoHideMenuBar: true,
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

  const onBounds = () => updateUiBounds();
  mainWindow.on('resize', onBounds);
  mainWindow.on('maximize', onBounds);
  mainWindow.on('restore', onBounds);
  mainWindow.on('unmaximize', onBounds);
  mainWindow.on('enter-full-screen', onBounds);
  mainWindow.on('leave-full-screen', onBounds);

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

// ---------------------------------------------------------------------------
// IPC
// ---------------------------------------------------------------------------

function registerIpc() {
  ipcMain.on('orca:prefs', (_event, next) => {
    prefs = { ...prefs, ...(next || {}) };
    const persistent = getSessionFor(false);
    try {
      persistent.setSpellCheckerLanguages(prefs.languages || ['en']);
    } catch {
      /* older Electron */
    }
    for (const ses of [getSessionFor(false), getSessionFor(true)]) {
      try {
        ses.setUserAgent(ses.getUserAgent().replace(/ orca-browser\/[\d.]+/i, '')); // keep engine UA stable
      } catch {
        /* ignore */
      }
    }
  });

  ipcMain.handle('orca:open-external', async (event, url) => {
    if (!uiView || event.sender !== uiView.webContents || typeof url !== 'string') return false;
    if (!/^(https?|mailto|tel|sms|geo):/i.test(url)) return false;
    await shell.openExternal(url);
    return true;
  });

  ipcMain.handle('orca:browser:navigate', async (event, tabId, url) => {
    if (!uiView || event.sender !== uiView.webContents || typeof tabId !== 'string' || !isHttpUrl(url)) return false;
    const isPrivate = tabPrivate.get(tabId) === true;
    const view = createBrowserView(tabId, isPrivate);
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.contentView.addChildView(view);
    if (view.webContents.getURL() !== url) {
      await view.webContents.loadURL(url, { userAgent: view.webContents.session.getUserAgent() }).catch(() => false);
    }
    return true;
  });

  ipcMain.on('orca:browser:bounds', (event, tabId, bounds) => {
    if (!uiView || event.sender !== uiView.webContents || typeof tabId !== 'string') return;
    const normalized = normalizeBounds(bounds);
    if (!normalized) return;
    browserBounds.set(tabId, normalized);
    const view = browserViews.get(tabId);
    if (!view || view.webContents.isDestroyed()) return;
    if (!normalized.visible) {
      view.setBounds({ x: 0, y: 0, width: 0, height: 0 });
      return;
    }
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.contentView.addChildView(view);
    view.setBounds({ x: normalized.x, y: normalized.y, width: normalized.width, height: normalized.height });
  });

  ipcMain.on('orca:browser:history', (event, tabId, direction) => {
    if (!uiView || event.sender !== uiView.webContents) return;
    const view = browserViews.get(tabId);
    if (!view || view.webContents.isDestroyed()) return;
    if (direction === 'back' && view.webContents.navigationHistory.canGoBack()) {
      view.webContents.navigationHistory.goBack();
    } else if (direction === 'forward' && view.webContents.navigationHistory.canGoForward()) {
      view.webContents.navigationHistory.goForward();
    }
  });

  ipcMain.on('orca:browser:reload', (event, tabId) => {
    if (!uiView || event.sender !== uiView.webContents) return;
    const view = browserViews.get(tabId);
    if (view && !view.webContents.isDestroyed()) view.webContents.reload();
  });

  ipcMain.on('orca:browser:stop', (event, tabId) => {
    if (!uiView || event.sender !== uiView.webContents) return;
    const view = browserViews.get(tabId);
    if (view && !view.webContents.isDestroyed()) view.webContents.stop();
  });

  ipcMain.on('orca:browser:close-tab', (event, tabId) => {
    if (!uiView || event.sender !== uiView.webContents || typeof tabId !== 'string') return;
    closeBrowserView(tabId);
  });

  ipcMain.on('orca:browser:set-private', (event, tabId, isPrivate) => {
    if (!uiView || event.sender !== uiView.webContents || typeof tabId !== 'string') return;
    if (tabPrivate.get(tabId) === isPrivate) return;
    closeBrowserView(tabId);
    tabPrivate.set(tabId, isPrivate);
  });

  ipcMain.on('orca:find', (event, tabId, text, forward) => {
    if (!uiView || event.sender !== uiView.webContents) return;
    const view = browserViews.get(tabId);
    if (!view || view.webContents.isDestroyed() || !text) return;
    view.webContents.findInPage(text, { forward: forward !== false });
  });

  ipcMain.on('orca:find-stop', (event, tabId, action) => {
    if (!uiView || event.sender !== uiView.webContents) return;
    const view = browserViews.get(tabId);
    if (!view || view.webContents.isDestroyed()) return;
    view.webContents.stopFindInPage(action === 'clearSelection' ? 'clearSelection' : 'keepSelection');
  });

  ipcMain.on('orca:zoom', (event, tabId, factor) => {
    if (!uiView || event.sender !== uiView.webContents) return;
    const view = browserViews.get(tabId);
    if (!view || view.webContents.isDestroyed()) return;
    const safe = Math.max(0.25, Math.min(5, Number(factor) || 1));
    view.webContents.setZoomFactor(safe);
  });

  ipcMain.handle('orca:zoom-get', (event, tabId) => {
    if (!uiView || event.sender !== uiView.webContents) return 1;
    const view = browserViews.get(tabId);
    if (!view || view.webContents.isDestroyed()) return 1;
    return view.webContents.getZoomFactor();
  });

  ipcMain.on('orca:set-content-size', (event, width, height) => {
    if (!uiView || event.sender !== uiView.webContents) return;
    if (mainWindow && !mainWindow.isDestroyed() && width > 0 && height > 0) {
      mainWindow.setContentSize(Math.round(width), Math.round(height));
    }
  });

  ipcMain.on('orca:set-languages', (event, languages) => {
    if (!uiView || event.sender !== uiView.webContents) return;
    prefs.languages = Array.isArray(languages) && languages.length ? languages : ['en'];
    try {
      getSessionFor(false).setSpellCheckerLanguages(prefs.languages);
    } catch {
      /* older Electron */
    }
  });

  ipcMain.on('orca:download-open', async (event, id) => {
    if (!uiView || event.sender !== uiView.webContents) return;
    const savePath = downloadPaths.get(id);
    if (savePath) await shell.openPath(savePath).catch(() => false);
  });

  ipcMain.on('orca:download-show', async (event, id) => {
    if (!uiView || event.sender !== uiView.webContents) return;
    const savePath = downloadPaths.get(id);
    if (savePath) shell.showItemInFolder(savePath);
  });

  ipcMain.handle('orca:clear-data', async (event, options) => {
    if (!uiView || event.sender !== uiView.webContents) return;
    const ses = getSessionFor(false);
    const since = Number(options?.since) || 0;
    const dataTypes = Array.isArray(options?.dataTypes) ? options.dataTypes : undefined;
    await ses.clearData({ dataTypes, since });
  });

  ipcMain.handle('orca:get-cookies', async (event, domain) => {
    if (!uiView || event.sender !== uiView.webContents) return [];
    try {
      const cookies = await getSessionFor(false).cookies.get(domain ? { domain } : {});
      return cookies.map((cookie) => ({
        url: `http${cookie.secure ? 's' : ''}://${cookie.domain || ''}${cookie.path || '/'}`,
        name: cookie.name,
        value: cookie.value,
        domain: cookie.domain,
        path: cookie.path,
        secure: cookie.secure,
        httpOnly: cookie.httpOnly,
      }));
    } catch {
      return [];
    }
  });

  ipcMain.handle('orca:remove-cookie', async (event, url, name) => {
    if (!uiView || event.sender !== uiView.webContents || !url || !name) return false;
    try {
      await getSessionFor(false).cookies.remove(url, name);
      return true;
    } catch {
      return false;
    }
  });

  ipcMain.handle('orca:clear-cookies', async (event) => {
    if (!uiView || event.sender !== uiView.webContents) return;
    await getSessionFor(false).clearData({ dataTypes: ['cookies'] });
  });

  ipcMain.handle('orca:set-permission', async (event, permission, origin, status) => {
    if (!uiView || event.sender !== uiView.webContents) return;
    prefs.permissions = { ...prefs.permissions, [`${permission}:${origin}`]: status };
  });

  ipcMain.on('orca:permission-response', (event, id, status) => {
    if (!uiView || event.sender !== uiView.webContents) return;
    const pending = permissionPending.get(Number(id));
    if (!pending) return;
    permissionPending.delete(Number(id));
    pending.callback(status === 'allow');
  });

  // ---- Extensions --------------------------------------------------------
  ipcMain.handle('orca:extensions:list', async (event) => {
    if (!uiView || event.sender !== uiView.webContents) return installedExtensions;
    return installedExtensions;
  });

  ipcMain.handle('orca:extensions:load', async (event) => {
    if (!uiView || event.sender !== uiView.webContents || !mainWindow) throw new Error('Window unavailable');
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Load unpacked extension',
      properties: ['openDirectory'],
    });
    if (result.canceled || !result.filePaths[0]) throw new Error('cancelled');
    const extensionPath = result.filePaths[0];
    const ses = getSessionFor(false);
    const loaded = await ses.extensions.loadExtension(extensionPath);
    const info = {
      id: loaded.id,
      name: loaded.name,
      version: loaded.version,
      description: loaded.manifest?.description || '',
      author: loaded.manifest?.author || '',
      manifestVersion: loaded.manifest?.manifest_version,
      permissions: Array.isArray(loaded.manifest?.permissions) ? loaded.manifest.permissions : [],
      path: extensionPath,
      enabled: true,
    };
    installedExtensions = [
      ...installedExtensions.filter((extension) => extension.id !== info.id),
      info,
    ];
    persistExtensions();
    sendToUi('orca:extensions-changed', null);
    return info;
  });

  ipcMain.handle('orca:extensions:remove', async (event, id) => {
    if (!uiView || event.sender !== uiView.webContents) return false;
    const ses = getSessionFor(false);
    await ses.extensions.removeExtension(id);
    installedExtensions = installedExtensions.filter((extension) => extension.id !== id);
    persistExtensions();
    sendToUi('orca:extensions-changed', null);
    return true;
  });

  ipcMain.handle('orca:extensions:set-enabled', async (event, id, enabled) => {
    if (!uiView || event.sender !== uiView.webContents) return false;
    const ses = getSessionFor(false);
    const existing = installedExtensions.find((extension) => extension.id === id);
    if (enabled) {
      if (!existing) return false;
      await ses.extensions.loadExtension(existing.path);
      existing.enabled = true;
    } else {
      await ses.extensions.removeExtension(id);
      if (existing) existing.enabled = false;
    }
    persistExtensions();
    sendToUi('orca:extensions-changed', null);
    return true;
  });

  ipcMain.on('orca:extensions:persist', (_event, list) => {
    if (Array.isArray(list)) {
      installedExtensions = list;
      persistExtensions();
    }
  });
}

function extensionsFile() {
  return path.join(app.getPath('userData'), 'orca-extensions.json');
}

function persistExtensions() {
  try {
    fs.writeFileSync(extensionsFile(), JSON.stringify(installedExtensions, null, 2));
  } catch {
    // Best-effort persistence.
  }
}

async function loadPersistedExtensions() {
  try {
    const raw = fs.readFileSync(extensionsFile(), 'utf8');
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return;
    installedExtensions = list;
    const ses = getSessionFor(false);
    for (const extension of installedExtensions) {
      if (!extension.enabled || !extension.path) continue;
      try {
        await ses.extensions.loadExtension(extension.path);
      } catch (error) {
        // Leave the entry but mark it unavailable so the UI can show it.
        extension.enabled = false;
      }
    }
  } catch {
    // No persisted extensions yet.
  }
}

// ---------------------------------------------------------------------------
// Lifecycle
// ---------------------------------------------------------------------------

app.whenReady().then(async () => {
  const persistent = getSessionFor(false);
  const privateSession = getSessionFor(true);
  attachSessionHandlers(persistent);
  attachSessionHandlers(privateSession);

  // Chromium extension events inform the UI that its list changed.
  persistent.extensions.on('extension-loaded', () => sendToUi('orca:extensions-changed', null));
  persistent.extensions.on('extension-unloaded', () => sendToUi('orca:extensions-changed', null));

  // Remove the legacy File / Edit / View application menu entirely.
  Menu.setApplicationMenu(null);

  registerIpc();
  await loadPersistedExtensions();
  createWindow();

  app.on('activate', () => {
    if (!mainWindow || mainWindow.isDestroyed()) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('certificate-error', (_event, _webContents, _url, _error, _certificate, callback) => {
  // Never bypass certificate validation. The load fails and Orca shows its
  // real error page with the certificate error code.
  callback(false);
});
