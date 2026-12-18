const {
  app, BrowserWindow, WebContentsView, ipcMain, session, protocol, net,
  shell, safeStorage, Menu, clipboard, powerMonitor, dialog
} = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { pathToFileURL } = require('url');

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }
]);


if (!app.requestSingleInstanceLock()) { app.quit(); }

const UD = () => app.getPath('userData');
const P = (n) => path.join(UD(), n);
const NEWTAB = 'app://newtab/';
const BRAND = Object.assign({ name: 'Sorrel', accent: '#8FB996', search: 'duckduckgo', footer: '' },
  (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'brand.json'), 'utf8')); } catch { return {}; } })());
app.setAppUserModelId('org.' + (BRAND.id || 'sorrel') + '.browser');
const Palette = require('./ui/palette.js');
const QR = require('qrcode-generator');
const I18N = require('./ui/i18n.js');
const T = (...a) => I18N.t(...a);
const ENGINES = {
  google: { name: 'Google', url: 'https://www.google.com/search?q=' },
  duckduckgo: { name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=' },
  startpage: { name: 'Startpage', url: 'https://www.startpage.com/do/search?q=' },
  bing: { name: 'Bing', url: 'https://www.bing.com/search?q=' },
  ecosia: { name: 'Ecosia', url: 'https://www.ecosia.org/search?q=' },
  brave: { name: 'Brave Search', url: 'https://search.brave.com/search?q=' }
};
const engine = () => ENGINES[settings.search] || ENGINES.duckduckgo;
const winBg = () => Palette.palette(settings.accent, settings.theme, settings.tint).bg;
const pageBg = () => Palette.palette(settings.accent, settings.theme, settings.tint).page;
const pubSettings = () => ({ homepage: settings.homepage, startup: settings.startup, theme: settings.theme, adblock: settings.adblock, accent: settings.accent, tint: settings.tint, search: settings.search, lang: settings.lang, reduceMotion: settings.reduceMotion, tabSleep: settings.tabSleep,
  httpsFirst: settings.httpsFirst, gpc: settings.gpc, keepLogin: settings.keepLogin, clearHistoryOnExit: settings.clearHistoryOnExit, clearCookiesOnExit: settings.clearCookiesOnExit,
  autostart: settings.autostart, startMinimized: settings.startMinimized, vaultLock: settings.vaultLock, lockOnSleep: settings.lockOnSleep, perms: settings.perms,
  archiveDays: settings.archiveDays, cookieBanners: settings.cookieBanners, cleanUrls: settings.cleanUrls, sidebar: settings.sidebar, sidebarApps: settings.sidebarApps, focus: settings.focus, checkUpdates: settings.checkUpdates, dupWarn: settings.dupWarn, tabPreview: settings.tabPreview, sortDownloads: settings.sortDownloads, popupBlock: settings.popupBlock, strictBlock: settings.strictBlock, liquidScroll: settings.liquidScroll,
  workspaces: settings.workspaces.map(w => ({ id: w.id, name: w.name, color: w.color })), currentWs: settings.currentWs, installed: isInstalled(), version: app.getVersion(), engines: Object.fromEntries(Object.entries(ENGINES).map(([k, v]) => [k, v.name])) });
const TOP = 88;          // titlebar + toolbar height in the UI
const M = 8;             // margin around the page card
const RADIUS = 12;

/* ---------- encrypted local storage (Windows DPAPI via safeStorage) ---------- */
function appProtocol(req) {
  const pagesDir = path.join(__dirname, 'pages');
  const u = new URL(req.url);
  const rel = decodeURIComponent(u.pathname).replace(/^\/+/, '') || 'newtab.html';
  if (u.host === 'library') return libraryResponse(decodeURIComponent(u.pathname).replace(/^\/+/, ''));
  if (u.host !== 'newtab') return new Response('not found', { status: 404 });
  const file = path.normalize(path.join(pagesDir, rel));
  if (!file.startsWith(pagesDir + path.sep)) return new Response('no', { status: 403 });
  return net.fetch(pathToFileURL(file).toString());
}
// With the browser lock on, every store is additionally sealed (AES-256-GCM) with a data key
// that only exists in RAM after the browser password was entered. DPAPI stays as the outer layer.
let dataKey = null;     // Buffer(32) while unlocked and the lock is set up
let dataReady = true;   // false while the browser starts locked: nothing may be written then
function readStore(name) {
  const buf = fs.readFileSync(P(name + '.dat'));
  const txt = safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(buf) : buf.toString('utf8');
  let obj = JSON.parse(txt);
  if (obj && obj.__sealed) obj = JSON.parse(open(dataKey, obj.box).toString('utf8'));
  return obj;
}
function load(name, def) {
  try { return Object.assign(Array.isArray(def) ? [] : {}, def, readStore(name)); } catch { return def; }
}
function save(name, obj) {
  if (!dataReady && name !== 'boot') return;
  try {
    let txt = JSON.stringify(obj);
    if (dataKey && name !== 'boot') txt = JSON.stringify({ __sealed: 1, box: seal(dataKey, Buffer.from(txt, 'utf8')) });
    if (name === 'settings') saveBoot(obj);
    const data = safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(txt) : Buffer.from(txt, 'utf8');
    fs.writeFileSync(P(name + '.dat'), data);
  } catch (e) { console.error('save', name, e); }
}
const timers = {};
function saveSoon(name, getter, ms = 800) {
  clearTimeout(timers[name]);
  timers[name] = setTimeout(() => save(name, getter()), ms);
}

let settings, bookmarks, history, stats, downloadsList;
// the few settings the locked start screen needs (colours, language, window size); everything else stays sealed
const BOOT_KEYS = ['theme', 'accent', 'tint', 'lang', 'reduceMotion', 'bounds', 'autostart', 'startMinimized'];
function saveBoot(st) { const b = {}; for (const k of BOOT_KEYS) b[k] = st[k]; save('boot', b); }
function loadAll(bootOnly) {
  if (bootOnly) {
    settings = Object.assign(defaultSettings(), load('boot', {}));
    bookmarks = []; history = []; stats = { blocked: 0 }; downloadsList = []; notes = {};
    return;
  }
  settings = load('settings', defaultSettings());
  bookmarks = load('bookmarks', []);
  history = load('history', []);
  stats = load('stats', { blocked: 0 });
  downloadsList = load('downloads', []);
  notes = load('notes', {});
  if (!Array.isArray(bookmarks)) bookmarks = [];
  if (!Array.isArray(history)) history = [];
  if (!Array.isArray(downloadsList)) downloadsList = [];
}
function defaultSettings() {
  return ({
    homepage: NEWTAB, startup: 'home', theme: 'dark', adblock: true,
    accent: BRAND.accent, tint: true, search: BRAND.search, lang: 'en', reduceMotion: false, tabSleep: true,
    httpsFirst: true, gpc: true, keepLogin: true, clearHistoryOnExit: false, clearCookiesOnExit: false,
    autostart: false, startMinimized: false, vaultLock: 15, lockOnSleep: true, perms: {},
    cookieBanners: true, cleanUrls: true, zoom: {}, groups: {}, lastGroups: [], workspaces: [], currentWs: null,
    sidebar: true, sidebarApps: null, focus: { sites: ['youtube.com', 'instagram.com', 'tiktok.com', 'twitch.tv', 'reddit.com', 'x.com'], until: 0 },
    checkUpdates: true, forceDark: {}, archive: [], archiveDays: 7, watches: [], lastActive: [],
    dupWarn: true, tabPreview: true, sortDownloads: true, pwGen: { len: 20, digits: true, symbols: true }, colors: [],
    bounds: { width: 1320, height: 840 }, lastTabs: [], library: [], popupBlock: true, popupAllow: [], strictBlock: false, strictOff: [], liquidScroll: true, adblockPaused: []
  });
}
const persistHistory = () => saveSoon('history', () => history.slice(0, 5000));
const persistBookmarks = () => saveSoon('bookmarks', () => bookmarks, 200);
const persistSettings = () => saveSoon('settings', () => settings, 300);
const persistStats = () => saveSoon('stats', () => stats, 3000);
const persistDownloads = () => saveSoon('downloads', () => downloadsList.slice(0, 300), 500);
const uid = () => crypto.randomBytes(8).toString('hex');

/* ---------- window ---------- */
let win = null;
const tabs = new Map(); // id -> { view, blocked }
let activeId = null;
let layout = { panel: 0, infobar: 0 };
let curPanel = 0;
let htmlFullscreen = false;

function send(ch, data) { if (win && !win.isDestroyed()) win.webContents.send(ch, data); }

function createWindow() {
  const b = settings.bounds || {};
  win = new BrowserWindow({
    width: b.width || 1320, height: b.height || 840, x: b.x, y: b.y,
    minWidth: 860, minHeight: 540,
    frame: false, show: false,
    backgroundColor: winBg(),
    icon: path.join(__dirname, 'build', 'icon.png'),
    title: BRAND.name,
    webPreferences: {
      preload: path.join(__dirname, 'preload-ui.js'),
      contextIsolation: true, sandbox: true, spellcheck: false
    }
  });
  win.loadFile(path.join(__dirname, 'ui', 'index.html'));
  win.once('ready-to-show', () => {
    if (process.argv.includes('--minimized')) { win.showInactive(); win.minimize(); } else win.show();
    if (b.maximized) win.maximize();
  });
  win.on('resize', () => { hidePop(); applyLayout(true); });
  const sendState = () => send('win:state', { maximized: win.isMaximized(), fullscreen: win.isFullScreen() });
  win.on('maximize', sendState); win.on('unmaximize', sendState);
  win.on('enter-full-screen', () => { sendState(); applyLayout(true); });
  win.on('leave-full-screen', () => { sendState(); applyLayout(true); });
  win.on('close', () => {
    settings.bounds = Object.assign({}, win.getNormalBounds(), { maximized: win.isMaximized() });
    if (coldLocked) { saveBoot(settings); return; }
    settings.lastGroups = orderedTabs().filter(id => !tabs.get(id).priv).map(id => tabs.get(id).group || null);
    settings.lastActive = orderedTabs().filter(id => !tabs.get(id).priv).map(id => tabs.get(id).lastActive || Date.now());
    settings.lastTabs = orderedTabs().filter(id => !tabs.get(id).priv).map(id => tabs.get(id).sleeping?.url || tabs.get(id).view.webContents.getURL()).filter(u => u && !u.includes('error.html'));
    saveWorkspace(); saveStats(); save('notes', notes);
    save('settings', settings); save('history', history.slice(0, 5000)); save('bookmarks', bookmarks);
    save('stats', stats); save('downloads', downloadsList.slice(0, 300));
    if (settings.clearHistoryOnExit) { history = []; save('history', []); }
    lockVault();
  });
  win.on('closed', () => { win = null; });
}

/* ---------- security helpers ---------- */
const httpOkHosts = new Set();
function navigate(wc, url, id) {
  url = cleanUrl(url);
  if (focusBlocked(url)) return wc.loadURL(focusPage(url));
  if (settings.httpsFirst && /^http:\/\//i.test(url)) {
    const host = hostOf(url);
    if (host && !httpOkHosts.has(host) && !/^(localhost|127\.|10\.|192\.168\.)/.test(host)) {
      const https = url.replace(/^http:/i, 'https:');
      const t = tabs.get(id); if (t) t.upgraded = { https, http: url };
      return wc.loadURL(https);
    }
  }
  wc.loadURL(url);
}
const PRIVATE_PARTITION = 'private-tabs'; // no "persist:" prefix -> lives only in memory
let privateSes = null;
function ensurePrivateSession() {
  if (privateSes) return privateSes;
  privateSes = session.fromPartition(PRIVATE_PARTITION, { cache: false });
  privateSes.protocol.handle('app', appProtocol);
  setupSession(privateSes);
  initDownloads(privateSes);
  if (blocker && settings.adblock) try { blocker.enableBlockingInSession(privateSes); } catch {}
  return privateSes;
}
function clearPrivate() { if (privateSes) { privateSes.clearStorageData(); privateSes.clearCache(); } }

// website permissions (camera, microphone, location, notifications ...) are asked for, never granted silently
const ASK = new Set(['media', 'geolocation', 'notifications', 'midi', 'midiSysex', 'clipboard-read', 'display-capture', 'idle-detection', 'window-management', 'storage-access', 'top-level-storage-access', 'speaker-selection', 'keyboardLock']);
const ALWAYS = new Set(['fullscreen', 'clipboard-sanitized-write', 'pointerLock']);
const permQueue = [];
function permKey(permission, details) {
  if (permission === 'media') { const t = details?.mediaTypes || []; return t.includes('video') && t.includes('audio') ? 'camera+mic' : t.includes('video') ? 'camera' : 'mic'; }
  return permission;
}
function setupSession(ses) {
  try { ses.setSpellCheckerEnabled(false); } catch {}
  ses.setPermissionRequestHandler((wc, permission, callback, details) => {
    if (ALWAYS.has(permission)) return callback(true);
    const origin = (() => { try { return new URL(details.requestingUrl || wc.getURL()).origin; } catch { return ''; } })();
    if (!ASK.has(permission) || !/^https:/.test(origin)) return callback(false);
    const key = permKey(permission, details);
    const saved = settings.perms?.[origin]?.[key];
    if (saved === 'allow') return callback(true);
    if (saved === 'deny') return callback(false);
    permQueue.push({ id: uid(), origin, key, callback, priv: ses !== session.defaultSession });
    if (permQueue.length === 1) send('perm-request', { id: permQueue[0].id, origin, key });
  });
  ses.setPermissionCheckHandler((wc, permission, origin) => {
    if (ALWAYS.has(permission)) return true;
    try { origin = new URL(origin).origin; } catch { return false; }
    return Object.values(settings.perms?.[origin] || {}).includes('allow') && ASK.has(permission) && Object.entries(settings.perms[origin]).some(([k, v]) => v === 'allow' && (k === permission || (permission === 'media' && /camera|mic/.test(k))));
  });
  // Global Privacy Control / Do Not Track (the ad blocker uses the other webRequest hooks)
  ses.webRequest.onBeforeSendHeaders((details, cb) => {
    if (settings.gpc) { details.requestHeaders['Sec-GPC'] = '1'; details.requestHeaders['DNT'] = '1'; }
    cb({ requestHeaders: details.requestHeaders });
  });
}
function answerPerm(id, allow, remember) {
  const i = permQueue.findIndex(p => p.id === id); if (i < 0) return;
  const p = permQueue.splice(i, 1)[0];
  p.callback(!!allow);
  if (remember && !p.priv) { settings.perms[p.origin] = Object.assign(settings.perms[p.origin] || {}, { [p.key]: allow ? 'allow' : 'deny' }); persistSettings(); }
  if (permQueue.length) send('perm-request', { id: permQueue[0].id, origin: permQueue[0].origin, key: permQueue[0].key });
}

// keep session cookies (logins without "remember me") across restarts, encrypted with DPAPI
async function saveSessionCookies() {
  try {
    if (!settings.keepLogin || settings.clearCookiesOnExit) { try { fs.unlinkSync(P('session-cookies.dat')); } catch {} return; }
    const all = await session.defaultSession.cookies.get({});
    save('session-cookies', all.filter(c => c.session).slice(0, 3000));
  } catch (e) { console.error(e); }
}
async function restoreSessionCookies() {
  if (!settings.keepLogin) return;
  const list = load('session-cookies', []);
  for (const c of Array.isArray(list) ? list : []) {
    try {
      const host = c.domain.replace(/^\./, '');
      await session.defaultSession.cookies.set({ url: (c.secure ? 'https://' : 'http://') + host + (c.path || '/'), name: c.name, value: c.value, domain: c.hostOnly ? undefined : c.domain, path: c.path, secure: c.secure, httpOnly: c.httpOnly, sameSite: c.sameSite });
    } catch {}
  }
}
function applyAutostart() {
  if (process.platform !== 'win32' && process.platform !== 'darwin') return;
  const exe = process.env.PORTABLE_EXECUTABLE_FILE || process.execPath;
  try { app.setLoginItemSettings({ openAtLogin: !!settings.autostart, path: exe, args: settings.startMinimized ? ['--minimized'] : [] }); } catch (e) { console.error(e); }
}

let tabOrder = [];
function orderedTabs() { return tabOrder.filter(id => tabs.has(id)); }

/* ---------- layout: page card(s), split view and sidebar web app ---------- */
let anim = null;
let split = null;            // [leftTabId, rightTabId] or null
let sideOpen = null;         // id of the open sidebar web app
const sideViews = new Map(); // sidebar app id -> WebContentsView
const SIDEW = 420;
let shown = new Set();       // views currently attached to the window
function leftOffset() { return (layout.strip || 0) + (sideOpen && !htmlFullscreen ? SIDEW + M : 0); }
function targetBounds() {
  const [w, h] = win.getContentSize();
  if (htmlFullscreen) return { x: 0, y: 0, width: w, height: h };
  const top = TOP + layout.infobar;
  const left = leftOffset();
  return { x: M + left, y: top, width: Math.max(100, w - M * 2 - curPanel - left), height: Math.max(100, h - top - M) };
}
function inSplit(id) { return split && split.includes(id) && tabs.has(split[0]) && tabs.has(split[1]); }
function visibleViews() {
  const out = [];
  if (appLocked) return out;
  const area = targetBounds();
  if (!htmlFullscreen && inSplit(activeId)) {
    const half = Math.floor((area.width - M) / 2);
    out.push([tabs.get(split[0]).view, { x: area.x, y: area.y, width: half, height: area.height }]);
    out.push([tabs.get(split[1]).view, { x: area.x + half + M, y: area.y, width: area.width - half - M, height: area.height }]);
  } else if (tabs.get(activeId) && !internalOf(tabs.get(activeId).view.webContents.getURL())) out.push([tabs.get(activeId).view, area]);
  if (peek && !htmlFullscreen) {
    // the preview floats above everything, the page behind it is hidden and the UI draws a dimmed backdrop
    const pw = Math.round(area.width * 0.86), ph = Math.round(area.height - 70);
    return [[peek.view, { x: area.x + Math.round((area.width - pw) / 2), y: area.y + 52, width: pw, height: ph }]];
  }
  if (sideOpen && sideViews.get(sideOpen) && !htmlFullscreen) {
    const [, h] = win.getContentSize(); const top = TOP + layout.infobar;
    out.push([sideViews.get(sideOpen), { x: M + (layout.strip || 0), y: top, width: SIDEW, height: Math.max(100, h - top - M) }]);
  }
  return out;
}
function placeViews() {
  if (!win) return;
  const list = visibleViews();
  const want = new Set(list.map(([v]) => v));
  for (const v of shown) if (!want.has(v)) { try { win.contentView.removeChildView(v); } catch {} }
  let added = false;
  for (const [v, b] of list) {
    if (!shown.has(v)) { win.contentView.addChildView(v); added = true; }
    v.setBounds(b); v.setBorderRadius(htmlFullscreen ? 0 : RADIUS);
  }
  shown = want;
  if (added) raisePop();
}
function applyLayout(instant) {
  if (!win) return;
  send('layout:left', leftOffset());
  const target = layout.panel;
  clearInterval(anim);
  if (instant || curPanel === target) { curPanel = target; placeViews(); return; }
  const from = curPanel, start = Date.now(), dur = 240;
  anim = setInterval(() => {
    const k = Math.min(1, (Date.now() - start) / dur);
    curPanel = Math.round(from + (target - from) * (1 - Math.pow(1 - k, 3)));
    placeViews();
    if (k >= 1) clearInterval(anim);
  }, 16);
}

/* ---------- url helpers ---------- */
function toUrl(input) {
  let s = String(input || '').trim();
  if (!s) return null;
  { const m = /^([a-z]+):\/\/([a-z]+)\/?$/i.exec(s); if (m && !/^(https?|app|file)$/i.test(m[1]) && PANEL_TABS[m[2].toLowerCase()]) return panelUrl(m[2].toLowerCase()); }
  if (/^(https?|app|file|view-source):/i.test(s)) return s;
  if (/^(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(s)) return 'http://' + s;
  if (!/\s/.test(s) && /^[^\s/]+\.[a-z]{2,}(:\d+)?([/?#].*)?$/i.test(s)) return 'https://' + s;
  return engine().url + encodeURIComponent(s);
}
function hostOf(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } }

/* ---------- tabs ---------- */
function tabInfo(id) {
  const t = tabs.get(id); if (!t) return null;
  const wc = t.view.webContents;
  if (t.sleeping) return Object.assign({ id, loading: false, canBack: false, canForward: false, blocked: 0, bookmarked: bookmarks.some(b => b.url === t.sleeping.url), vaultMatches: 0, sleeping: true }, t.sleeping);
  const url = wc.getURL();
  const internal = internalOf(url);
  return {
    id, url, title: internal ? T(PANEL_TABS[internal]) : (wc.getTitle() || url), internal, loading: wc.isLoading(),
    canBack: wc.navigationHistory.canGoBack(), canForward: wc.navigationHistory.canGoForward(),
    favicon: t.favicon || null, blocked: t.blocked || 0,
    bookmarked: bookmarks.some(b => b.url === url),
    vaultMatches: vaultMatchCount(url), priv: !!t.priv,
    audible: wc.isCurrentlyAudible(), muted: wc.isAudioMuted(), volume: t.volume ?? 1, speed: t.speed ?? 1, dark: !!settings.forceDark[hostOf(url)], zoom: Math.round(wc.getZoomFactor() * 100), group: t.group || null, container: t.container || null
  };
}
function pushTab(id, extra) { const i = tabInfo(id); if (i && i.sleeping) delete (extra || {}).progress; if (i) send('tab:update', Object.assign(i, extra || {})); }

function createTab(url, activate = true, afterId = null, priv = false, opts = {}) {
  if (priv) ensurePrivateSession();
  if (opts.container) ensureContainerSession(opts.container);
  const view = new WebContentsView({
    webPreferences: {
      preload: path.join(__dirname, 'preload-tab.js'),
      partition: priv ? PRIVATE_PARTITION : opts.container ? 'persist:container-' + opts.container : undefined, navigateOnDragDrop: false,
      contextIsolation: true, sandbox: true, spellcheck: false, backgroundThrottling: true,
      nodeIntegrationInSubFrames: true // only lets the sandboxed preloads run in iframes too (ad block fixes for embedded players), no Node.js
    }
  });
  view.setBackgroundColor(pageBg());
  view.setBorderRadius(RADIUS);
  const wc = view.webContents;
  const id = wc.id;
  tabs.set(id, { view, blocked: 0, favicon: null, lastActive: Date.now(), sleeping: null, priv: !!priv, upgraded: null, group: opts.group || null, container: opts.container || null });
  const pos = afterId != null ? tabOrder.indexOf(afterId) : -1;
  if (pos >= 0) tabOrder.splice(pos + 1, 0, id); else tabOrder.push(id);

  wc.setWindowOpenHandler(({ url: u, disposition }) => {
    if (u && u !== 'about:blank' && /^(https?|app):/i.test(u)) {
      if (allowPopup(id, u)) createTab(u, disposition !== 'background-tab', id, !!tabs.get(id)?.priv, { container: tabs.get(id)?.container, group: tabs.get(id)?.group });
      else popupBlocked(id, u);
    }
    return { action: 'deny' };
  });
  wc.on('did-start-loading', () => { tabs.get(id) && (tabs.get(id).blocked = 0); pushTab(id, { progress: 0.12 }); });
  wc.on('did-start-navigation', (e) => { if (e.isMainFrame && !e.isSameDocument) pushTab(id, { progress: 0.25 }); });
  wc.on('did-navigate', (e, u) => { const t0 = tabs.get(id); if (t0 && t0.upgraded && u.startsWith('https:')) t0.upgraded = null; recordHistory(id, u); pushTab(id, { progress: 0.55 }); setTimeout(() => checkDuplicate(id), 400); });
  wc.on('did-navigate-in-page', (e, u, isMain) => { if (isMain) { recordHistory(id, u); pushTab(id); } });
  wc.on('dom-ready', () => pushTab(id, { progress: 0.82 }));
  wc.on('did-stop-loading', () => { pushTab(id, { progress: 1 }); setTimeout(() => captureThumb(id), 900); });
  wc.on('page-title-updated', (e, title) => { updateHistoryTitle(wc.getURL(), title); pushTab(id); });
  wc.on('page-favicon-updated', (e, favs) => {
    const t = tabs.get(id); if (!t) return;
    t.favicon = favs[0] || null; pushTab(id);
    const h0 = history.find(x => x.url === wc.getURL()); if (h0 && t.favicon && /^https:/.test(t.favicon)) { h0.favicon = t.favicon; persistHistory(); }
  });
  // HTTPS first: upgrade plain http navigations, fall back to http if the https version does not work
  const upgrade = (e, u, isMain) => {
    if (!isMain) return;
    const cleaned = cleanUrl(u);
    if (focusBlocked(cleaned)) { e.preventDefault(); wc.loadURL(focusPage(cleaned)); return; }
    if (cleaned !== u && !/^http:\/\//i.test(cleaned)) { e.preventDefault(); wc.loadURL(cleaned); return; }
    u = cleaned;
    if (!settings.httpsFirst || !/^http:\/\//i.test(u)) return;
    const host = hostOf(u); if (!host || httpOkHosts.has(host) || /^(localhost|127\.|10\.|192\.168\.|\[?::1)/.test(host)) return;
    e.preventDefault();
    const https = u.replace(/^http:/i, 'https:');
    tabs.get(id).upgraded = { https, http: u };
    wc.loadURL(https);
  };
  wc.on('will-navigate', (e) => upgrade(e, e.url, e.isMainFrame !== false));
  wc.on('will-redirect', (e) => upgrade(e, e.url, e.isMainFrame));
  wc.on('did-fail-load', (e, code, desc, vurl, isMain) => {
    if (!isMain || code === -3) return;
    const up = tabs.get(id)?.upgraded;
    if (up && (vurl === up.https || vurl.startsWith(up.https))) { httpOkHosts.add(hostOf(up.http)); tabs.get(id).upgraded = null; wc.loadURL(up.http); return; }
    wc.loadURL('app://newtab/error.html?u=' + encodeURIComponent(vurl) + '&c=' + encodeURIComponent(desc));
  });
  wc.on('enter-html-full-screen', () => { htmlFullscreen = true; send('fullscreen', true); applyLayout(true); });
  wc.on('leave-html-full-screen', () => { htmlFullscreen = false; send('fullscreen', false); applyLayout(true); });
  wc.on('before-input-event', (e, input) => handleKeys(e, input));
  wc.on('context-menu', (e, p) => pageMenu(id, p));
  wc.on('render-process-gone', () => pushTab(id, { crashed: true }));
  wc.on('audio-state-changed', () => pushTab(id));
  wc.on('found-in-page', (e, r) => { if (id === activeId || inSplit(id)) send('find:result', { id, active: r.activeMatchOrdinal, total: r.matches, final: r.finalUpdate }); });
  wc.on('zoom-changed', (e, dir) => setZoom(id, dir === 'in' ? 1 : -1));
  wc.on('did-start-navigation', (e) => { if (e.isMainFrame && !e.isSameDocument) view.setBackgroundColor(/^app:\/\/newtab/.test(e.url) ? pageBg() : '#ffffff'); });
  wc.on('did-navigate', (e, u, code) => { applySiteZoom(id); checkFocus(id, u); if ((code === 404 || code === 410) && /^https?:/.test(u)) send('page404', { id, url: u }); });
  wc.on('dom-ready', () => { const t0 = tabs.get(id); if (!t0) return; applyLiquid(wc); if ((t0.volume ?? 1) !== 1 || (t0.speed ?? 1) !== 1) sendMedia(id); applyForceDark(id); });
  wc.on('focus', () => { if (inSplit(id) && activeId !== id) { activeId = id; send('tab:active', id); pushTab(id); } });

  send('tab:created', Object.assign(tabInfo(id) || { id }, { url, index: tabOrder.indexOf(id) }));
  if (opts.group) sendGroups();
  navigate(wc, toUrl(url) || NEWTAB, id);
  if (activate || activeId == null) activateTab(id);
  return id;
}

function activateTab(id) {
  const t = tabs.get(id); if (!t || !win) return;
  t.lastActive = Date.now();
  if (t.sleeping) { const sl = t.sleeping; t.sleeping = null; t.view.webContents.loadURL(sl.url); }
  const prevT = tabs.get(activeId); if (prevT) { prevT.lastActive = Date.now(); if (activeId !== id) captureThumb(activeId); }
  hidePop();
  activeId = id;
  if (split && !inSplit(id)) { /* leaving the split pair keeps it for later */ }
  applyLayout(true);
  send('split', inSplit(id) ? split : null);
  send('tab:active', id);
  pushTab(id);
  const cu = t.view.webContents.getURL();
  if (!cu || cu === NEWTAB || cu === NEWTAB + 'newtab.html') send('focus-address');
  else t.view.webContents.focus();
}

function closeTab(id) {
  const t = tabs.get(id); if (!t) return;
  const order = orderedTabs();
  const idx = order.indexOf(id);
  if (activeId === id) {
    const next = order[idx + 1] ?? order[idx - 1];
    if (next != null) activateTab(next);
    else activeId = null;
  }
  hidePop('tip');
  rememberClosed(t);
  if (shown.has(t.view)) { try { win.contentView.removeChildView(t.view); } catch {} shown.delete(t.view); }
  // really stop the page: no sound, no network, then destroy it without waiting for beforeunload
  try { t.view.webContents.setAudioMuted(true); t.view.webContents.stop(); } catch {}
  if (t.view.webContents.isDevToolsOpened()) try { t.view.webContents.closeDevTools(); } catch {}
  t.thumb = null;
  if (split && split.includes(id)) { split = null; send('split', null); }
  try { t.view.webContents.close({ waitForBeforeUnload: false }); } catch {}
  tabs.delete(id);
  tabOrder = tabOrder.filter(x => x !== id);
  if (t.group) { cleanupGroups(); sendGroups(); }
  if (t.priv && ![...tabs.values()].some(x => x.priv)) clearPrivate();
  send('tab:closed', id);
  if (tabs.size === 0) createTab(settings.homepage || NEWTAB);
}

/* ---------- keyboard shortcuts while a page has focus ---------- */
function handleKeys(e, input) {
  if (input.type !== 'keyDown') return;
  const xk = extraKey(input); if (xk) { e.preventDefault(); runAct(xk); return; }
  const c = input.control || input.meta, k = input.key.toLowerCase();
  let act = null;
  if (c && input.shift && k === 'n') act = 'newprivate';
  else if (c && k === 't') act = 'newtab';
  else if (c && k === 'w') act = 'closetab';
  else if (c && (k === 'l' || k === 'e')) act = 'address';
  else if (c && k === 'r' || k === 'f5') act = 'reload';
  else if (c && k === 'd') act = 'bookmark';
  else if (c && k === 'f') act = 'find';
  else if (c && (k === '+' || k === '=' || k === 'add')) act = 'zoomin';
  else if (c && (k === '-' || k === 'subtract')) act = 'zoomout';
  else if (c && k === '0') act = 'zoomreset';
  else if (input.alt && k === 'r') act = 'reader';
  else if (c && input.shift && (k === '>' || k === '.')) { e.preventDefault(); setSpeed(activeId, Math.round(((tabs.get(activeId)?.speed ?? 1) + 0.25) * 100) / 100); return; }
  else if (c && input.shift && (k === '<' || k === ',')) { e.preventDefault(); setSpeed(activeId, Math.round(((tabs.get(activeId)?.speed ?? 1) - 0.25) * 100) / 100); return; }
  else if (c && input.shift && k === 'f') act = 'searchtabs';
  else if (k === 'escape' && peek) { e.preventDefault(); closePeek(); return; }
  else if (k === 'escape' && findOpen) act = 'findclose';
  else if (c && k === 'h') act = 'history';
  else if (c && k === 'j') act = 'downloads';
  else if (c && k === 'tab') act = input.shift ? 'prevtab' : 'nexttab';
  else if (input.alt && k === 'arrowleft') act = 'back';
  else if (input.alt && k === 'arrowright') act = 'forward';
  else if (k === 'f11') act = 'fullscreen';
  else if (k === 'escape' && htmlFullscreen) { tabs.get(activeId)?.view.webContents.executeJavaScript('document.exitFullscreen&&document.exitFullscreen()').catch(() => {}); return; }
  else if (k === 'escape' && tabs.get(activeId)?.view.webContents.isLoading()) { tabs.get(activeId).view.webContents.stop(); return; }
  if (!act) return;
  e.preventDefault();
  if (act === 'zoomin' || act === 'zoomout' || act === 'zoomreset') { setZoom(activeId, act === 'zoomin' ? 1 : act === 'zoomout' ? -1 : 0); return; }
  if (act === 'address' || act === 'history' || act === 'downloads' || act === 'bookmark' || act === 'find' || act === 'searchtabs') win.webContents.focus();
  send('shortcut', act);
}

function pageMenu(id, p) {
  const wc = tabs.get(id)?.view.webContents; if (!wc) return;
  const items = [];
  if (p.linkURL) {
    items.push({ label: T('Link in neuem Tab öffnen'), click: () => createTab(p.linkURL, false, id) });
    items.push({ label: T('Link kopieren'), click: () => clipboard.writeText(p.linkURL) });
    items.push({ type: 'separator' });
  }
  if (p.mediaType === 'image' && p.srcURL) {
    items.push({ label: T('Bild in neuem Tab öffnen'), click: () => createTab(p.srcURL, false, id) });
    items.push({ label: T('Bild speichern'), click: () => wc.downloadURL(p.srcURL) });
    items.push({ label: T('Bildadresse kopieren'), click: () => clipboard.writeText(p.srcURL) });
    if (/^https?:/i.test(p.srcURL)) items.push({ label: T('Bild rückwärts suchen'), submenu: reverseMenu(p.srcURL, id) });
    items.push({ type: 'separator' });
  }
  if (p.selectionText) {
    items.push({ role: 'copy', label: T('Kopieren') });
    items.push({ label: T('Suchen nach „{0}“', p.selectionText.slice(0, 24) + (p.selectionText.length > 24 ? '…' : '')), click: () => createTab(engine().url + encodeURIComponent(p.selectionText), true, id) });
    items.push({ type: 'separator' });
  }
  if (p.isEditable && p.formControlType === 'input-password') {
    items.push({ label: T('Sicheres Passwort einfügen'), click: () => insertPassword(id) }, { type: 'separator' });
  }
  if (p.isEditable) {
    items.push({ role: 'cut', label: T('Ausschneiden') }, { role: 'copy', label: T('Kopieren') }, { role: 'paste', label: T('Einfügen ') }, { role: 'selectAll', label: T('Alles auswählen') });
    for (const s of (p.dictionarySuggestions || []).slice(0, 4)) items.unshift({ label: s, click: () => wc.replaceMisspelling(s) });
    items.push({ type: 'separator' });
  }
  items.push(
    { label: T('Zurück'), enabled: wc.navigationHistory.canGoBack(), click: () => wc.navigationHistory.goBack() },
    { label: T('Vorwärts'), enabled: wc.navigationHistory.canGoForward(), click: () => wc.navigationHistory.goForward() },
    { label: T('Neu laden'), click: () => wc.reload() },
    { type: 'separator' },
    { label: T('Seite speichern unter…'), click: () => wc.downloadURL(wc.getURL()) },
    ...(/^https?:/.test(wc.getURL()) ? [{ label: T('Farbe von der Seite nehmen'), click: () => startPicker(id) }, { label: T('QR Code für diese Seite'), click: () => { activateTab(id); send('shortcut', 'qr'); } }] : []),
    { label: T('Untersuchen'), click: () => wc.inspectElement(p.x, p.y) }
  );
  Menu.buildFromTemplate(items).popup({ window: win });
}

/* ---------- history ---------- */
function recordHistory(id, url) {
  if (!url || url.startsWith('app:') || url.startsWith('about:') || tabs.get(id)?.sleeping || tabs.get(id)?.priv) return;
  const now = Date.now();
  const top = history[0];
  if (top && top.url === url && now - top.time < 30000) return;
  const title = tabs.get(id)?.view.webContents.getTitle() || url;
  history.unshift({ id: uid(), url, title: title === url ? hostOf(url) : title, time: now });
  if (history.length > 6000) history.length = 5000;
  persistHistory();
}
function updateHistoryTitle(url, title) {
  const h = history.find(x => x.url === url);
  if (h && title) { h.title = title; persistHistory(); }
}

/* ---------- adblock ---------- */
let blocker = null;
let blockedFlush = null;
// Filter lists: EasyList and EasyPrivacy from Ghostery's mirror, the uBlock Origin lists (which carry most
// anti adblock fixes for video hosts) fresh from uBlock Origin itself, with the mirror as fallback.
const GH_LISTS = 'https://raw.githubusercontent.com/ghostery/adblocker/master/packages/adblocker/assets';
const UBO_LISTS = 'https://raw.githubusercontent.com/uBlockOrigin/uAssets/master/filters';
function filterLists() {
  const ubo = ['badware', 'filters', 'filters-2020', 'filters-2021', 'filters-2022', 'filters-2023', 'filters-2024', 'filters-2025', 'filters-2026', 'quick-fixes', 'resource-abuse', 'unbreak', 'privacy'];
  if (settings.cookieBanners) ubo.push('annoyances-others', 'annoyances-cookies');
  const l = [GH_LISTS + '/easylist/easylist.txt', GH_LISTS + '/peter-lowe/serverlist.txt', GH_LISTS + '/easylist/easyprivacy.txt', ...ubo.map(n => `${UBO_LISTS}/${n}.txt`)];
  if (settings.cookieBanners) l.push(GH_LISTS + '/easylist/easylist-cookie.txt');
  return l;
}
function listFetch() {
  const fetch = require('cross-fetch');
  const one = async (u, o) => { const r = await fetch(u, o); if (!r.ok) throw new Error('HTTP ' + r.status); return r; };
  return async (url, o) => {
    try { return await one(url, o); } catch {}
    if (url.startsWith(UBO_LISTS)) { try { return await one(url.replace(UBO_LISTS, GH_LISTS + '/ublock-origin'), o); } catch {} }
    if (/\.txt$/.test(url)) return new fetch.Response('', { status: 200 }); // a missing list must not break the whole blocker
    throw new Error('fetch failed: ' + url);
  };
}
const ENGINE_CACHE = () => P(settings.cookieBanners ? 'adblock2-full.bin' : 'adblock2.bin');
async function buildEngine(force) {
  const { ElectronBlocker } = require('@ghostery/adblocker-electron');
  for (const old of ['adblock-engine.bin', 'adblock-full.bin']) { try { fs.unlinkSync(P(old)); } catch {} }
  const cachePath = ENGINE_CACHE();
  try { if (force || Date.now() - fs.statSync(cachePath).mtimeMs > 864e5) fs.unlinkSync(cachePath); } catch {} // refresh once a day
  return ElectronBlocker.fromLists(listFetch(), filterLists(), {}, { path: cachePath, read: fs.promises.readFile, write: fs.promises.writeFile });
}
async function initAdblock() {
  try {
    blocker = await buildEngine();
    hookBlocker();
    if (settings.adblock) { blocker.enableBlockingInSession(session.defaultSession); if (privateSes) blocker.enableBlockingInSession(privateSes); }
    send('adblock:ready', true);
  } catch (e) {
    console.error('adblock', e);
    setTimeout(initAdblock, 60000);
  }
}
// Ghostery's Electron helper injects cosmetic rules and scriptlets only into the top frame and also into
// our own UI window. This version skips everything that is not a web page and injects into the frame that
// asked, so anti adblock fixes also reach embedded video players.
function patchCosmetics() {
  if (!blocker || blocker.__sorrel) return;
  blocker.__sorrel = true;
  const { parse } = require('tldts-experimental');
  blocker.onInjectCosmeticFilters = async (event, url, msg) => {
    if (!/^https?:/i.test(url || '')) return;
    if (win && event.sender === win.webContents) return;
    const p = parse(url), first = msg === undefined;
    const { active, styles, scripts } = blocker.getCosmeticsFilters({
      domain: p.domain || '', hostname: p.hostname || '', url,
      classes: msg?.classes, hrefs: msg?.hrefs, ids: msg?.ids,
      getBaseRules: first, getInjectionRules: first, getExtendedRules: false, getRulesFromHostname: first, getRulesFromDOM: !first,
      callerContext: { frameId: event.frameId, processId: event.processId, lifecycle: msg?.lifecycle }
    });
    if (active === false) return;
    const frame = event.senderFrame, isMain = !frame || frame === event.sender.mainFrame;
    if (styles.length) {
      if (isMain) event.sender.insertCSS(styles, { cssOrigin: 'user' }).catch(() => {});
      else frame.executeJavaScript(`(()=>{try{const s=new CSSStyleSheet();s.replaceSync(${JSON.stringify(styles)});document.adoptedStyleSheets=[...document.adoptedStyleSheets,s]}catch(e){}})()`, true).catch(() => {});
    }
    for (const sc of scripts) (isMain ? event.sender : frame).executeJavaScript(sc, true).catch(() => {});
  };
}
function hookBlocker() {
  patchCosmetics();
  applyStrict();
    blocker.on('request-blocked', (req) => {
      stats.blocked++;
      const t = tabs.get(req.tabId); if (t) t.blocked++;
      if (!blockedFlush) blockedFlush = setTimeout(() => {
        blockedFlush = null; persistStats();
        send('blocked', { total: stats.blocked, tab: tabs.get(activeId)?.blocked || 0 });
      }, 250);
    });
}
function setAdblock(on) {
  settings.adblock = !!on; persistSettings();
  if (!blocker) return;
  try {
    for (const ses of [session.defaultSession, privateSes, sidebarSes, ...containerSessions.values()].filter(Boolean)) {
      if (on && !blocker.isBlockingEnabled(ses)) blocker.enableBlockingInSession(ses);
      if (!on && blocker.isBlockingEnabled(ses)) blocker.disableBlockingInSession(ses);
    }
  } catch (e) { console.error(e); }
}

/* ---------- downloads ---------- */
const liveDownloads = new Map();
function uniquePath(dir, name) {
  const ext = path.extname(name), base = path.basename(name, ext);
  let p = path.join(dir, name), i = 1;
  while (fs.existsSync(p)) p = path.join(dir, `${base} (${i++})${ext}`);
  return p;
}
function initDownloads(ses = session.defaultSession) {
  ses.on('will-download', (e, item) => {
    const id = uid();
    const file = uniquePath(downloadDir(item.getFilename()), item.getFilename() || 'download');
    item.setSavePath(file);
    const rec = { id, name: path.basename(file), path: file, url: item.getURL(), total: item.getTotalBytes(), received: 0, state: 'progressing', paused: false, time: Date.now() };
    downloadsList.unshift(rec); liveDownloads.set(id, item);
    send('dl:update', rec); send('dl:started', rec);
    let last = 0;
    item.on('updated', (ev, state) => {
      rec.received = item.getReceivedBytes(); rec.total = item.getTotalBytes();
      rec.state = state; rec.paused = item.isPaused();
      if (Date.now() - last > 150) { last = Date.now(); send('dl:update', rec); }
    });
    item.once('done', (ev, state) => {
      rec.state = state; rec.received = item.getReceivedBytes(); liveDownloads.delete(id);
      send('dl:update', rec); persistDownloads();
      if (win && state === 'completed') win.flashFrame(!win.isFocused());
    });
  });
}

function parseCsv(text) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some(x => x !== '')) rows.push(row); row = []; }
    else cur += ch;
  }
  row.push(cur); if (row.some(x => x !== '')) rows.push(row);
  return rows;
}

/* ---------- password vault ----------
   v2 format: a random 256 bit data key encrypts the items (AES-256-GCM).
   The data key is stored twice, wrapped (AES-256-GCM) with:
     - a key from scrypt(master password)
     - optionally a key from scrypt(recovery code + security answer)  -> both are needed to recover
   The data key and the items only live in RAM while the vault is unlocked. */
const VAULT = () => P('vault.json');
let vaultKey = null, vaultItems = [], vaultTimer = null, pendingCred = null;
const KDF = { N: 1 << 16, r: 8, p: 1, maxmem: 160 * 1024 * 1024 };
const kdf = (secret, salt, prm = KDF) => crypto.scryptSync(String(secret).normalize('NFKC'), salt, 32, { N: prm.N, r: prm.r, p: prm.p, maxmem: KDF.maxmem });
const b64 = (b) => Buffer.from(b).toString('base64');
const unb64 = (s) => Buffer.from(String(s || ''), 'base64');
function seal(key, plain) {
  const iv = crypto.randomBytes(12); const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([c.update(plain), c.final()]);
  return { iv: b64(iv), tag: b64(c.getAuthTag()), data: b64(data) };
}
function open(key, box) {
  const d = crypto.createDecipheriv('aes-256-gcm', key, unb64(box.iv)); d.setAuthTag(unb64(box.tag));
  return Buffer.concat([d.update(unb64(box.data)), d.final()]);
}
function vaultExists() { return fs.existsSync(VAULT()); }
function readMeta() { return JSON.parse(fs.readFileSync(VAULT(), 'utf8')); }
function writeMeta(meta) {
  const tmp = VAULT() + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(meta)); fs.renameSync(tmp, VAULT()); // atomic, no half written vault
}
function writeVault(meta = readMeta()) {
  meta.items = seal(vaultKey, Buffer.from(JSON.stringify(vaultItems), 'utf8'));
  delete meta.iv; delete meta.tag; delete meta.data;
  writeMeta(meta);
}
const normAnswer = (a) => String(a || '').normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
function newRecoveryCode() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const bytes = crypto.randomBytes(24);
  let out = ''; for (let i = 0; i < 24; i++) { out += abc[bytes[i] % 32]; if (i % 4 === 3 && i < 23) out += '-'; }
  return out; // 24 chars from 32 symbols = 120 bit
}
const normCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
function lockoutLeft(meta) { return Math.max(0, (meta.lockUntil || 0) - Date.now()); }
function registerFail(meta) {
  meta.fails = (meta.fails || 0) + 1;
  if (meta.fails >= 5) meta.lockUntil = Date.now() + Math.min(30000 * 2 ** (meta.fails - 5), 30 * 60 * 1000);
  writeMeta(meta);
  return lockoutLeft(meta);
}
function vaultStatus() {
  if (!vaultExists()) return { exists: false, unlocked: false };
  let meta = {}; try { meta = readMeta(); } catch {}
  return { exists: true, unlocked: !!vaultKey, hasRecovery: !!meta.rec, question: meta.rec?.question || '', lockedFor: lockoutLeft(meta) };
}
function touchVault() {
  clearTimeout(vaultTimer);
  const min = settings.vaultLock ?? 15;
  if (min > 0) vaultTimer = setTimeout(lockVault, min * 60 * 1000);
}
function lockVault() {
  clearTimeout(vaultTimer);
  if (vaultKey) vaultKey.fill(0);
  vaultKey = null; vaultItems = []; send('vault:locked', true);
  if (activeId != null) pushTab(activeId);
}
function vaultMatchCount(url) {
  if (!vaultExists()) return 0;
  if (!vaultKey) return -1; // locked, unknown
  const h = hostOf(url); if (!h) return 0;
  return vaultItems.filter(i => hostOf('https://' + i.site.replace(/^https?:\/\//, '')) === h || h.endsWith('.' + hostOf('https://' + i.site.replace(/^https?:\/\//, '')))).length;
}
function matchesFor(url) {
  const h = hostOf(url);
  return vaultItems.filter(i => { const s = hostOf('https://' + i.site.replace(/^https?:\/\//, '')); return s && (s === h || h.endsWith('.' + s)); });
}
const publicItem = (i) => ({ id: i.id, site: i.site, user: i.user, note: i.note || '', time: i.time, strength: i.strength });
let clipTimer = null;

/* ---------- IPC ---------- */
function setupIpc() {
  const isUI = (e) => win && e.sender === win.webContents;
  const isPawPage = (e) => (e.senderFrame?.url || '').startsWith('app://newtab/');

  ipcMain.handle('init', (e) => isUI(e) ? {
    applock: lockStatus(),
    settings: pubSettings(), brand: { name: BRAND.name, id: BRAND.id, footer: BRAND.footer, updateRepo: BRAND.updateRepo || null },
    blocked: stats.blocked, maximized: win.isMaximized(), vault: { exists: vaultExists(), unlocked: !!vaultKey },
    downloads: downloadsList.slice(0, 100), platform: process.platform
  } : null);

  ipcMain.on('ui:ready', (e) => {
    if (!isUI(e)) return;
    if (coldLocked) { send('applock', lockStatus()); return; }
    if (appLocked) send('applock', lockStatus());
    if (tabs.size) { for (const id of orderedTabs()) send('tab:created', Object.assign(tabInfo(id) || { id }, { index: tabOrder.indexOf(id) })); if (activeId != null) send('tab:active', activeId); return; }
    const restore = settings.startup === 'restore' && settings.lastTabs?.length ? settings.lastTabs : null;
    const argFile = process.argv.slice(1).find(a => /\.html?$/i.test(a) && fs.existsSync(a));
    const argUrl = process.argv.slice(1).find(a => /^https?:\/\//i.test(a)) || (argFile ? pathToFileURL(argFile).toString() : null);
    ensureWorkspaces();
    if (restore) restore.forEach((u, i) => { const nid = createTab(u, i === 0, null, false, { group: settings.groups[settings.lastGroups?.[i]] ? settings.lastGroups[i] : null }); const la = settings.lastActive?.[i]; if (la && tabs.get(nid) && i !== 0) tabs.get(nid).lastActive = la; });
    else { settings.groups = {}; createTab(settings.homepage || NEWTAB); }
    cleanupGroups(); sendGroups();
    if (argUrl) createTab(argUrl);
    send('sidebar', pubSidebar()); send('focus', pubFocus()); sendWatches();
    send('workspace', { current: settings.currentWs, list: settings.workspaces.map(w => ({ id: w.id, name: w.name, color: w.color })) });
    if (updateInfo) send('update', updateInfo);
  });

  ipcMain.on('win', (e, a) => {
    if (!isUI(e)) return;
    if (a === 'min') win.minimize();
    else if (a === 'max') win.isMaximized() ? win.unmaximize() : win.maximize();
    else if (a === 'full') win.setFullScreen(!win.isFullScreen());
    else if (a === 'close') win.close();
  });
  // leave fullscreen by dragging the title bar, window then follows the mouse
  let fsDrag = null;
  ipcMain.on('win:drag', (e, a, d) => {
    if (!isUI(e) || !win) return;
    if (a === 'start' && win.isFullScreen()) {
      fsDrag = { ready: false, ox: 0, oy: d.oy, last: d };
      const place = () => {
        if (!fsDrag || !win) return;
        if (win.isMaximized()) win.unmaximize();
        const nb = win.getNormalBounds();
        fsDrag.ox = Math.round(nb.width * d.ratio); fsDrag.ready = true;
        win.setBounds({ x: Math.round(fsDrag.last.sx - fsDrag.ox), y: Math.round(fsDrag.last.sy - fsDrag.oy), width: nb.width, height: nb.height });
      };
      win.once('leave-full-screen', () => setTimeout(place, 30));
      win.setFullScreen(false);
    } else if (a === 'move' && fsDrag) {
      fsDrag.last = d;
      if (fsDrag.ready) win.setPosition(Math.round(d.sx - fsDrag.ox), Math.round(d.sy - fsDrag.oy));
    } else if (a === 'end') fsDrag = null;
  });
  ipcMain.on('layout', (e, l) => { if (!isUI(e)) return; if (l.panel !== layout.panel) hidePop(); layout = Object.assign(layout, l); applyLayout(false); });

  ipcMain.on('tab', (e, a, id, arg) => {
    if (!isUI(e)) return;
    const wc = tabs.get(id ?? activeId)?.view.webContents;
    switch (a) {
      case 'new': createTab(arg || settings.homepage || NEWTAB, true, activeId); break;
      case 'newPrivate': createTab(NEWTAB, true, activeId, true); break;
      case 'menu': tabMenu(id); break;
      case 'mute': if (wc) { wc.setAudioMuted(!wc.isAudioMuted()); pushTab(id); } break;
      case 'find': if (wc) { if (arg && arg.text) { findOpen = true; wc.findInPage(arg.text, { forward: arg.forward !== false, findNext: !!arg.next }); } else { findOpen = false; wc.stopFindInPage('clearSelection'); } } break;
      case 'zoom': setZoom(id ?? activeId, arg); break;
      case 'reader': openReader(id ?? activeId); break;
      case 'pip': if (wc) wc.executeJavaScript(PIP_JS, true).then(ok => { if (!ok) send('toast', 'Kein Video gefunden'); }).catch(() => {}); break;
      case 'screenshot': fullScreenshot(id ?? activeId); break;
      case 'unsplit': split = null; send('split', null); applyLayout(true); break;
      case 'close': closeTab(id); break;
      case 'activate': activateTab(id); break;
      case 'order': {
        tabOrder = arg.filter(x => tabs.has(x));
        // a dragged tab joins the group it was dropped into, or leaves its group if it was dragged out
        const o = orderedTabs();
        o.forEach((tid, i) => {
          const t = tabs.get(tid), L = tabs.get(o[i - 1])?.group, R = tabs.get(o[i + 1])?.group;
          if (L && L === R) t.group = L;
          else if (t.group && L !== t.group && R !== t.group && o.filter(x => tabs.get(x).group === t.group).length > 1) t.group = null;
        });
        cleanupGroups(); sendGroups(); o.forEach(x => pushTab(x));
        break;
      }
      case 'go': { const u = toUrl(arg); if (u && wc) { navigate(wc, u, id ?? activeId); wc.focus(); } break; }
      case 'back': wc?.navigationHistory.goBack(); break;
      case 'forward': wc?.navigationHistory.goForward(); break;
      case 'reload': wc?.reload(); break;
      case 'stop': wc?.stop(); break;
      case 'home': wc?.loadURL(settings.homepage || NEWTAB); break;
      case 'focus': wc?.focus(); break;
      case 'duplicate': if (wc) createTab(wc.getURL(), true, id); break;
    }
  });

  ipcMain.handle('suggest', (e, q) => {
    if (!isUI(e)) return null;
    q = String(q || '').toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/^www\./, '');
    if (q.length < 1) return null;
    const pool = [...bookmarks.map(b => b.url), ...history.map(h => h.url)];
    for (const u of pool) {
      const bare = u.replace(/^https?:\/\/(www\.)?/, '');
      if (bare.toLowerCase().startsWith(q)) {
        const slash = bare.indexOf('/', q.length);
        return slash > 0 && bare.slice(slash) !== '/' ? bare.slice(0, slash) : bare.replace(/\/$/, '');
      }
    }
    return null;
  });

  // bookmarks
  ipcMain.handle('bm', (e, a, arg) => {
    if (!isUI(e) && !(isPawPage(e) && (a === 'list' || a === 'remove'))) return null;
    if (a === 'toggle') {
      const wc = tabs.get(activeId)?.view.webContents; if (!wc) return null;
      const url = wc.getURL(); if (url.startsWith('app:')) return { bookmarked: false, list: bookmarks };
      const i = bookmarks.findIndex(b => b.url === url);
      if (i >= 0) bookmarks.splice(i, 1);
      else bookmarks.unshift({ id: uid(), url, title: wc.getTitle() || hostOf(url), favicon: tabs.get(activeId).favicon, time: Date.now() });
      persistBookmarks(); pushTab(activeId); notifyPages();
      return { bookmarked: i < 0, list: bookmarks };
    }
    if (a === 'remove') { bookmarks = bookmarks.filter(b => !arg.includes(b.id)); persistBookmarks(); notifyPages(); if (activeId != null) pushTab(activeId); }
    if (a === 'restore') { for (const b of arg) if (!bookmarks.some(x => x.id === b.id)) bookmarks.push(b); bookmarks.sort((x, y) => y.time - x.time); persistBookmarks(); notifyPages(); if (activeId != null) pushTab(activeId); }
    if (a === 'rename') { const b = bookmarks.find(x => x.id === arg.id); if (b) { b.title = arg.title; persistBookmarks(); notifyPages(); } }
    return bookmarks;
  });

  // history
  ipcMain.handle('hist', (e, a, arg) => {
    if (!isUI(e)) return null;
    if (a === 'list') {
      const q = String(arg || '').toLowerCase();
      return (q ? history.filter(h => h.url.toLowerCase().includes(q) || (h.title || '').toLowerCase().includes(q)) : history).slice(0, 400);
    }
    if (a === 'remove') { const s = new Set(arg); const removed = history.filter(h => s.has(h.id)); history = history.filter(h => !s.has(h.id)); persistHistory(); return removed; }
    if (a === 'restore') { history.push(...arg); history.sort((x, y) => y.time - x.time); persistHistory(); return true; }
    if (a === 'clear') { history = []; save('history', history); return true; }
  });

  // downloads
  ipcMain.handle('dl', (e, a, id) => {
    if (!isUI(e)) return null;
    const rec = downloadsList.find(d => d.id === id); const item = liveDownloads.get(id);
    if (a === 'open' && rec) shell.openPath(rec.path);
    if (a === 'show' && rec) shell.showItemInFolder(rec.path);
    if (a === 'cancel' && item) item.cancel();
    if (a === 'pause' && item) item.isPaused() ? item.resume() : item.pause();
    if (a === 'remove') { downloadsList = downloadsList.filter(d => d.id !== id); persistDownloads(); }
    if (a === 'clear') { downloadsList = downloadsList.filter(d => liveDownloads.has(d.id)); persistDownloads(); }
    if (a === 'folder') shell.openPath(app.getPath('downloads'));
    return downloadsList.slice(0, 100);
  });

  // settings
  ipcMain.handle('settings', (e, key, val) => {
    if (!isUI(e)) return null;
    if (key === 'homepage') {
      if (val === 'current') { const u = tabs.get(activeId)?.view.webContents.getURL(); settings.homepage = u || NEWTAB; }
      else settings.homepage = val === NEWTAB ? NEWTAB : (toUrl(val) || NEWTAB);
    }
    if (key === 'startup') settings.startup = val === 'restore' ? 'restore' : 'home';
    if (key === 'theme' || key === 'accent' || key === 'tint') {
      if (key === 'theme') settings.theme = val === 'light' ? 'light' : 'dark';
      if (key === 'accent' && /^#[0-9a-f]{6}$/i.test(val)) settings.accent = val;
      if (key === 'tint') settings.tint = !!val;
      win.setBackgroundColor(winBg());
      for (const t of tabs.values()) t.view.setBackgroundColor(/^app:\/\/newtab/.test(t.view.webContents.getURL()) ? pageBg() : '#ffffff');
      notifyPages();
    }
    if (key === 'search' && ENGINES[val]) { settings.search = val; notifyPages(); }
    if (key === 'lang' && I18N.LANGS[val]) { settings.lang = val; I18N.setLang(val); notifyPages(); }
    if (key === 'reduceMotion') settings.reduceMotion = !!val;
    for (const k of ['httpsFirst', 'gpc', 'keepLogin', 'clearHistoryOnExit', 'clearCookiesOnExit', 'lockOnSleep']) if (key === k) settings[k] = !!val;
    if (key === 'autostart' || key === 'startMinimized') { settings[key] = !!val; applyAutostart(); }
    for (const k of ['cleanUrls', 'checkUpdates', 'dupWarn', 'tabPreview', 'sortDownloads', 'popupBlock', 'liquidScroll']) if (key === k) settings[k] = !!val;
    if (key === 'strictBlock') { settings.strictBlock = !!val; applyStrict(); }
    if (key === 'cookieBanners') { settings.cookieBanners = !!val; rebuildBlocker(); }
    if (key === 'sidebar') { settings.sidebar = !!val; if (!val) sideOpen = null; send('sidebar', pubSidebar()); applyLayout(true); }
    if (key === 'vaultLock') { settings.vaultLock = [0, 5, 15, 30, 60].includes(+val) ? +val : 15; if (vaultKey) touchVault(); }
    if (key === 'permRemove') { const [o, k] = val || []; if (settings.perms[o]) { delete settings.perms[o][k]; if (!Object.keys(settings.perms[o]).length) delete settings.perms[o]; } }
    if (key === 'tabSleep') settings.tabSleep = !!val;
    if (key === 'adblock') setAdblock(val);
    if (key === 'clearAll') {
      history = []; save('history', history);
      session.defaultSession.clearStorageData(); session.defaultSession.clearCache();
      stats.blocked = 0; persistStats();
      send('blocked', { total: 0, tab: 0 });
    }
    persistSettings();
    return pubSettings();
  });

  // vault
  ipcMain.handle('vault', (e, a, arg) => {
    if (!isUI(e)) return { ok: false };
    try {
      if (a === 'status') return vaultStatus();
      if (a === 'create') {
        if (vaultExists()) return { ok: false, err: 'exists' };
        if (String(arg).length < 8) return { ok: false, err: 'short' };
        const salt = crypto.randomBytes(16);
        vaultKey = crypto.randomBytes(32); vaultItems = [];
        writeVault({ v: 2, kdf: 'scrypt', N: KDF.N, r: KDF.r, p: KDF.p, salt: b64(salt), wrap: seal(kdf(arg, salt), vaultKey) });
        touchVault(); afterUnlock();
        return { ok: true, items: [] };
      }
      if (a === 'unlock') {
        const meta = readMeta();
        const left = lockoutLeft(meta);
        if (left) return { ok: false, err: 'wait', wait: left };
        const key = kdf(arg, unb64(meta.salt), meta);
        try {
          if (meta.v === 2) {
            const dek = open(key, meta.wrap);
            vaultItems = JSON.parse(open(dek, meta.items).toString('utf8')); vaultKey = dek;
          } else {
            // old v1 vault: items were encrypted with the password key directly -> migrate to v2
            vaultItems = JSON.parse(open(key, meta).toString('utf8'));
            const salt = crypto.randomBytes(16);
            vaultKey = crypto.randomBytes(32);
            writeVault({ v: 2, kdf: 'scrypt', N: KDF.N, r: KDF.r, p: KDF.p, salt: b64(salt), wrap: seal(kdf(arg, salt), vaultKey) });
          }
        } catch {
          const wait = registerFail(meta);
          return { ok: false, err: wait ? 'wait' : 'wrong', wait };
        }
        if (meta.fails) { const m2 = readMeta(); m2.fails = 0; m2.lockUntil = 0; writeMeta(m2); }
        touchVault(); afterUnlock();
        return { ok: true, items: vaultItems.map(publicItem) };
      }
      if (a === 'recover') {
        const meta = readMeta();
        if (!meta.rec) return { ok: false, err: 'norec' };
        const left = lockoutLeft(meta);
        if (left) return { ok: false, err: 'wait', wait: left };
        if (String(arg.newPw || '').length < 8) return { ok: false, err: 'short' };
        let dek;
        try { dek = open(kdf(normCode(arg.code) + '\n' + normAnswer(arg.answer), unb64(meta.rec.salt), meta), meta.rec.wrap); }
        catch { const wait = registerFail(meta); return { ok: false, err: wait ? 'wait' : 'wrong', wait }; }
        const salt = crypto.randomBytes(16);
        meta.salt = b64(salt); meta.N = KDF.N; meta.r = KDF.r; meta.p = KDF.p; meta.wrap = seal(kdf(arg.newPw, salt), dek);
        meta.fails = 0; meta.lockUntil = 0;
        writeMeta(meta);
        vaultKey = dek; vaultItems = JSON.parse(open(dek, meta.items).toString('utf8'));
        touchVault(); afterUnlock();
        return { ok: true, items: vaultItems.map(publicItem) };
      }
      if (a === 'lock') { lockVault(); return { ok: true }; }
      if (!vaultKey) return { ok: false, err: 'locked' };
      touchVault();
      if (a === 'list') return { ok: true, items: vaultItems.map(publicItem) };
      if (a === 'changePw') {
        const meta = readMeta();
        try { open(kdf(arg.old, unb64(meta.salt), meta), meta.wrap); } catch { registerFail(meta); return { ok: false, err: 'wrong' }; }
        if (String(arg.newPw || '').length < 8) return { ok: false, err: 'short' };
        const salt = crypto.randomBytes(16);
        meta.salt = b64(salt); meta.N = KDF.N; meta.r = KDF.r; meta.p = KDF.p; meta.wrap = seal(kdf(arg.newPw, salt), vaultKey);
        writeMeta(meta); return { ok: true };
      }
      if (a === 'setupRecovery') {
        const q = String(arg.question || '').trim().slice(0, 200), ans = normAnswer(arg.answer);
        if (!q || ans.length < 3) return { ok: false, err: 'short' };
        const code = newRecoveryCode(), salt = crypto.randomBytes(16);
        const meta = readMeta();
        meta.rec = { question: q, salt: b64(salt), wrap: seal(kdf(normCode(code) + '\n' + ans, salt, meta), vaultKey) };
        writeMeta(meta);
        return { ok: true, code };
      }
      if (a === 'removeRecovery') { const meta = readMeta(); delete meta.rec; writeMeta(meta); return { ok: true }; }
      if (a === 'importCsv') {
        const rows = parseCsv(String(arg || ''));
        if (rows.length < 2) return { ok: false, err: 'empty' };
        const head = rows[0].map(x => x.toLowerCase().trim());
        const col = (...names) => head.findIndex(x => names.includes(x));
        const cUrl = col('url', 'login_uri', 'website', 'origin'), cName = col('name', 'title'), cUser = col('username', 'login_username', 'user', 'email', 'login'), cPass = col('password', 'login_password'), cNote = col('note', 'notes', 'extra');
        if (cPass < 0 || (cUrl < 0 && cName < 0)) return { ok: false, err: 'format' };
        let added = 0;
        for (const r of rows.slice(1)) {
          const pass = r[cPass]; if (!pass) continue;
          const site = (hostOf(r[cUrl] || '') || hostOf('https://' + (r[cName] || '')) || r[cName] || '').trim(); if (!site) continue;
          const user = cUser >= 0 ? r[cUser] || '' : '';
          if (vaultItems.some(i => i.site === site && i.user === user && i.pass === pass)) continue;
          vaultItems.push({ id: uid(), site, user, pass, note: cNote >= 0 ? r[cNote] || '' : '', time: Date.now(), strength: 0 }); added++;
        }
        writeVault(); if (activeId != null) pushTab(activeId);
        return { ok: true, added, items: vaultItems.map(publicItem) };
      }
      if (a === 'backup') {
        const d = new Date(); const name = `vault-backup-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
        const dest = uniquePath(app.getPath('documents'), name);
        fs.copyFileSync(VAULT(), dest); shell.showItemInFolder(dest);
        return { ok: true, path: dest };
      }
      if (a === 'add') {
        const it = { id: uid(), site: String(arg.site || '').trim(), user: String(arg.user || ''), pass: String(arg.pass || ''), note: String(arg.note || ''), time: Date.now(), strength: arg.strength || 0 };
        if (!it.site || !it.pass) return { ok: false, err: 'Seite und Passwort fehlen' };
        vaultItems.unshift(it); writeVault(); if (activeId != null) pushTab(activeId);
        return { ok: true, items: vaultItems.map(publicItem) };
      }
      if (a === 'update') {
        const it = vaultItems.find(x => x.id === arg.id); if (!it) return { ok: false };
        for (const k of ['site', 'user', 'note']) if (arg[k] != null) it[k] = String(arg[k]);
        if (arg.pass) { it.pass = String(arg.pass); it.strength = arg.strength || 0; }
        writeVault(); return { ok: true, items: vaultItems.map(publicItem) };
      }
      if (a === 'delete') {
        vaultItems = vaultItems.filter(x => x.id !== arg); writeVault(); if (activeId != null) pushTab(activeId);
        return { ok: true, items: vaultItems.map(publicItem) };
      }
      if (a === 'reveal') { const it = vaultItems.find(x => x.id === arg); return { ok: !!it, pass: it?.pass }; }
      if (a === 'copy') {
        const it = vaultItems.find(x => x.id === arg.id); if (!it) return { ok: false };
        const val = arg.field === 'user' ? it.user : it.pass;
        clipboard.writeText(val);
        clearTimeout(clipTimer);
        if (arg.field !== 'user') clipTimer = setTimeout(() => { if (clipboard.readText() === val) clipboard.clear(); }, 30000);
        return { ok: true };
      }
      if (a === 'matches') {
        const url = tabs.get(activeId)?.view.webContents.getURL() || '';
        return { ok: true, host: hostOf(url), items: matchesFor(url).map(publicItem) };
      }
      if (a === 'fill') {
        const it = vaultItems.find(x => x.id === arg); const wc = tabs.get(activeId)?.view.webContents;
        if (!it || !wc) return { ok: false };
        const s = hostOf('https://' + it.site.replace(/^https?:\/\//, '')); const h = hostOf(wc.getURL());
        if (!(s === h || h.endsWith('.' + s))) return { ok: false, err: 'Falsche Seite' };
        wc.send('page:fill', { user: it.user, pass: it.pass }); wc.focus();
        return { ok: true };
      }
      if (a === 'savePending') {
        if (!pendingCred) return { ok: false };
        const ex = vaultItems.find(x => hostOf('https://' + x.site) === pendingCred.host && x.user === pendingCred.user);
        if (ex) { ex.pass = pendingCred.pass; ex.time = Date.now(); }
        else vaultItems.unshift({ id: uid(), site: pendingCred.host, user: pendingCred.user, pass: pendingCred.pass, note: '', time: Date.now(), strength: arg || 0 });
        pendingCred = null; writeVault(); if (activeId != null) pushTab(activeId);
        return { ok: true, items: vaultItems.map(publicItem) };
      }
      if (a === 'pendingStrength') return { ok: true, pass: pendingCred ? pendingCred.pass.length : 0 };
    } catch (err) { console.error(err); return { ok: false, err: String(err.message || err) }; }
    return { ok: false };
  });
  ipcMain.on('vault:dismiss', (e) => { if (isUI(e)) pendingCred = null; });
  ipcMain.on('perm:answer', (e, id, allow, remember) => { if (isUI(e)) answerPerm(id, allow, remember); });

  // credentials submitted in a page (from preload-tab). Host comes from the real frame URL.
  ipcMain.on('page:cred', (e, c) => {
    const url = e.senderFrame?.url || '';
    if (!/^https?:/.test(url) || !c || !c.pass || String(c.pass).length > 512) return;
    const host = hostOf(url);
    if (vaultKey && vaultItems.some(i => hostOf('https://' + i.site) === host && i.user === c.user && i.pass === c.pass)) return;
    pendingCred = { host, user: String(c.user || '').slice(0, 256), pass: String(c.pass) };
    const update = vaultKey && vaultItems.some(i => hostOf('https://' + i.site) === host && i.user === pendingCred.user);
    send('cred-offer', { host, user: pendingCred.user, update, locked: !vaultKey, exists: vaultExists() });
  });

  // new tab page api
  ipcMain.handle('newtab', (e, a, arg) => {
    if (!isPawPage(e)) return null;
    if (a === 'data') {
      let dials = bookmarks.slice(0, 8).map(b => ({ id: b.id, url: b.url, title: b.title, favicon: b.favicon, kind: 'bm' }));
      if (dials.length < 8) {
        const counts = new Map();
        for (const h of history.slice(0, 1500)) { const k = hostOf(h.url); if (!k) continue; const c = counts.get(k) || { n: 0, url: new URL(h.url).origin, title: k, favicon: h.favicon }; c.n++; counts.set(k, c); }
        const top = [...counts.values()].sort((x, y) => y.n - x.n).filter(c => !dials.some(d => hostOf(d.url) === hostOf(c.url))).slice(0, 8 - dials.length);
        dials = dials.concat(top.map(c => ({ url: c.url, title: c.title, favicon: c.favicon, kind: 'top' })));
      }
      return { dials, blocked: stats.blocked, lang: settings.lang, reduceMotion: settings.reduceMotion, theme: settings.theme, adblock: settings.adblock, accent: settings.accent, tint: settings.tint, brand: BRAND.name, engine: engine().name };
    }
    if (a === 'search') { const u = toUrl(arg); if (u) e.sender.loadURL(u); return true; }
  });
}
function afterUnlock() {
  send('vault:unlocked', true);
  if (activeId != null) pushTab(activeId);
}
function notifyPages() {
  for (const t of tabs.values()) {
    const wc = t.view.webContents;
    if (wc.getURL().startsWith('app://')) wc.send('page:refresh', {});
  }
}

/* =====================================================================
   FEATURES: find, zoom, reader, PiP, screenshots, url cleaning, focus mode,
   groups, workspaces, split view, containers, sidebar apps, notes, stats,
   default browser and update check
   ===================================================================== */
let findOpen = false;
let notes = {};

// --- zoom per site ---
const ZSTEPS = [0.33, 0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3];
function applySiteZoom(id) {
  const t = tabs.get(id); if (!t) return;
  const wc = t.view.webContents; const h = hostOf(wc.getURL());
  const z = (h && settings.zoom[h]) || 1;
  if (Math.abs(wc.getZoomFactor() - z) > 0.001) wc.setZoomFactor(z);
}
function setZoom(id, dir) {
  const t = tabs.get(id); if (!t) return;
  const wc = t.view.webContents; const h = hostOf(wc.getURL());
  let z = wc.getZoomFactor();
  if (dir === 0) z = 1;
  else { const i = ZSTEPS.findIndex(x => x >= z - 0.001); z = ZSTEPS[Math.max(0, Math.min(ZSTEPS.length - 1, (i < 0 ? ZSTEPS.length - 1 : i) + dir))]; }
  wc.setZoomFactor(z);
  if (h) { if (z === 1) delete settings.zoom[h]; else settings.zoom[h] = z; persistSettings(); }
  pushTab(id);
}

// --- remove tracking parameters from links (utm_*, fbclid, gclid ...) ---
const TRACK_PARAMS = /^(utm_[a-z_]+|fbclid|gclid|dclid|gbraid|wbraid|msclkid|mc_cid|mc_eid|igshid|yclid|_hsenc|_hsmi|mkt_tok|oly_anon_id|oly_enc_id|vero_id|ref_src|si)$/i;
function cleanUrl(u) {
  if (!settings.cleanUrls || !/^https?:/i.test(u)) return u;
  try {
    const url = new URL(u); let changed = false;
    for (const k of [...url.searchParams.keys()]) {
      if (TRACK_PARAMS.test(k) && !(k === 'si' && !/(youtube|youtu\.be|spotify)/.test(url.hostname))) { url.searchParams.delete(k); changed = true; }
    }
    return changed ? url.toString() : u;
  } catch { return u; }
}

// --- focus mode ---
function focusActive() { return settings.focus && settings.focus.until > Date.now(); }
function focusBlocked(u) {
  if (!focusActive() || !/^https?:/i.test(u)) return false;
  const h = hostOf(u);
  return (settings.focus.sites || []).some(s => h === s || h.endsWith('.' + s));
}
const focusPage = (u) => 'app://newtab/focus.html?u=' + encodeURIComponent(u) + '&until=' + settings.focus.until;
function checkFocus(id, u) { const t = tabs.get(id); if (t && focusBlocked(u)) t.view.webContents.loadURL(focusPage(u)); }
let focusTimer = null;
function startFocus(minutes) {
  settings.focus.until = minutes > 0 ? Date.now() + minutes * 60000 : 0; persistSettings();
  clearTimeout(focusTimer);
  if (minutes > 0) {
    focusTimer = setTimeout(() => { settings.focus.until = 0; persistSettings(); send('focus', pubFocus()); }, minutes * 60000);
    for (const [id, t] of tabs) if (!t.sleeping) checkFocus(id, t.view.webContents.getURL());
  }
  send('focus', pubFocus());
}
const pubFocus = () => ({ sites: settings.focus.sites, until: focusActive() ? settings.focus.until : 0 });

// --- reader view (Mozilla Readability, Apache-2.0) ---
let READABILITY = null;
const readerStore = new Map();
async function openReader(id) {
  const t = tabs.get(id); if (!t) return;
  const wc = t.view.webContents; const url = wc.getURL();
  if (!/^https?:/i.test(url)) return send('toast', 'Leseansicht geht hier nicht');
  if (!READABILITY) READABILITY = fs.readFileSync(require.resolve('@mozilla/readability/Readability.js'), 'utf8');
  try {
    const art = await wc.executeJavaScriptInIsolatedWorld(1234, [{ code: `(function(){ ${READABILITY}; try { var a = new Readability(document.cloneNode(true), { charThreshold: 300 }).parse(); return a && { title: a.title, byline: a.byline, site: a.siteName, content: a.content, length: a.length, lang: document.documentElement.lang }; } catch (e) { return null; } })()` }]);
    if (!art || !art.content || art.length < 200) return send('toast', 'Kein Artikel gefunden');
    const key = uid(); art.url = url;
    readerStore.set(key, art); if (readerStore.size > 20) readerStore.delete(readerStore.keys().next().value);
    wc.loadURL('app://newtab/reader.html?k=' + key + '#' + encodeURIComponent(url));
  } catch (e) { console.error(e); send('toast', 'Kein Artikel gefunden'); }
}

// --- picture in picture: biggest playing video on the page ---
const PIP_JS = `(async () => {
  const vids = [...document.querySelectorAll('video')].filter(v => v.readyState > 0);
  if (!vids.length) return false;
  vids.sort((a, b) => (b.clientWidth * b.clientHeight) - (a.clientWidth * a.clientHeight));
  const v = vids.find(x => !x.paused) || vids[0];
  try { if (document.pictureInPictureElement) await document.exitPictureInPicture(); else { v.disablePictureInPicture = false; await v.requestPictureInPicture(); } return true; } catch (e) { return false; }
})()`;

// --- full page screenshot via the DevTools protocol ---
async function fullScreenshot(id) {
  const t = tabs.get(id); if (!t) return;
  const wc = t.view.webContents; const dbg = wc.debugger;
  try {
    if (!dbg.isAttached()) dbg.attach('1.3');
    const m = await dbg.sendCommand('Page.getLayoutMetrics');
    const size = m.cssContentSize || m.contentSize;
    const width = Math.ceil(Math.min(size.width, 4000)), height = Math.ceil(Math.min(size.height, 16000));
    const shot = await dbg.sendCommand('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width, height, scale: 1 } });
    const name = (hostOf(wc.getURL()) || 'page').replace(/[^a-z0-9.-]/gi, '_') + '-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.png';
    const dir = path.join(app.getPath('pictures'), BRAND.name); fs.mkdirSync(dir, { recursive: true });
    const file = uniquePath(dir, name);
    fs.writeFileSync(file, Buffer.from(shot.data, 'base64'));
    send('shot', { path: file });
  } catch (e) { console.error(e); send('toast', 'Screenshot fehlgeschlagen'); }
  finally { try { dbg.detach(); } catch {} }
}

// --- container tabs: own cookie jar per container, e.g. a second account ---
const CONTAINERS = { work: '#6FA8DC', private2: '#C27BA0', shop: '#E69138', fun: '#93C47D' };
const containerSessions = new Map();
function ensureContainerSession(name) {
  if (containerSessions.has(name)) return containerSessions.get(name);
  const ses = session.fromPartition('persist:container-' + name);
  ses.protocol.handle('app', appProtocol);
  setupSession(ses); initDownloads(ses);
  if (blocker && settings.adblock) try { blocker.enableBlockingInSession(ses); } catch {}
  containerSessions.set(name, ses);
  return ses;
}

// --- tab groups ---
const GROUP_COLORS = ['#F5B5C5', '#A7C7E7', '#8FB996', '#C9B6F2', '#F7C98B', '#F49C8B', '#8ED1C6', '#BDBDBD'];
function newGroup() {
  const n = Object.keys(settings.groups).length;
  const gid = uid().slice(0, 8);
  settings.groups[gid] = { name: T('Gruppe {0}', n + 1), color: GROUP_COLORS[n % GROUP_COLORS.length], collapsed: false };
  persistSettings(); return gid;
}
function setTabGroup(id, gid) {
  const t = tabs.get(id); if (!t) return;
  t.group = gid || null;
  if (gid) { // keep the group together in the tab strip
    const members = orderedTabs().filter(x => x !== id && tabs.get(x).group === gid);
    if (members.length) { tabOrder = tabOrder.filter(x => x !== id); tabOrder.splice(tabOrder.indexOf(members[members.length - 1]) + 1, 0, id); }
  }
  cleanupGroups(); sendGroups(); pushTab(id);
}
function cleanupGroups() {
  const used = new Set([...tabs.values()].map(t => t.group).filter(Boolean));
  for (const g of Object.keys(settings.groups)) if (!used.has(g)) delete settings.groups[g];
  persistSettings();
}
function sendGroups() { send('groups', { groups: settings.groups, order: orderedTabs(), members: Object.fromEntries(orderedTabs().map(id => [id, tabs.get(id).group])) }); }

function tabMenu(id) {
  const t = tabs.get(id); if (!t || !win) return;
  const wc = t.view.webContents;
  const groupItems = Object.entries(settings.groups).filter(([g]) => g !== t.group).map(([g, v]) => ({ label: v.name, click: () => setTabGroup(id, g) }));
  const containerItems = Object.keys(CONTAINERS).map(c => ({ label: T('Container: {0}', T('container.' + c)), click: () => createTab(wc.getURL(), true, id, false, { container: c }) }));
  const items = [
    { label: T('Neuer Tab rechts'), click: () => createTab(NEWTAB, true, id) },
    { label: T('Duplizieren'), click: () => createTab(wc.getURL(), true, id, t.priv, { container: t.container, group: t.group }) },
    { label: wc.isAudioMuted() ? T('Ton an') : T('Stummschalten'), click: () => { wc.setAudioMuted(!wc.isAudioMuted()); pushTab(id); } },
    { label: T('Lautstärke'), submenu: [1, 0.75, 0.5, 0.25, 0.1].map(v => ({ label: Math.round(v * 100) + ' %', type: 'radio', checked: (t.volume ?? 1) === v, click: () => setVolume(id, v) })) },
    { label: T('Dunkelmodus für diese Seite'), type: 'checkbox', checked: !!settings.forceDark[hostOf(wc.getURL())], enabled: /^https?:/.test(wc.getURL()), click: () => toggleForceDark(id) },
    { label: T('Seite beobachten'), enabled: /^https?:/.test(wc.getURL()), click: () => watchPage(id) },
    { type: 'separator' },
    { label: T('Zu neuer Gruppe'), click: () => setTabGroup(id, newGroup()) },
    ...(groupItems.length ? [{ label: T('Zu Gruppe hinzufügen'), submenu: groupItems }] : []),
    ...(t.group ? [{ label: T('Aus Gruppe entfernen'), click: () => setTabGroup(id, null) }] : []),
    { type: 'separator' },
    ...(inSplit(id) ? [{ label: T('Split View beenden'), click: () => { split = null; send('split', null); applyLayout(true); } }]
      : [{ label: T('Mit aktuellem Tab nebeneinander'), enabled: id !== activeId, click: () => { split = [activeId, id]; activeId = split[0]; applyLayout(true); send('split', split); send('tab:active', activeId); } }]),
    { label: T('In Container öffnen'), enabled: !t.priv, submenu: containerItems },
    { label: T('In Arbeitsbereich verschieben'), enabled: settings.workspaces.length > 1, submenu: settings.workspaces.filter(w => w.id !== settings.currentWs).map(w => ({ label: w.name, click: () => { w.tabs.push(wc.getURL()); persistSettings(); closeTab(id); } })) },
    { type: 'separator' },
    { label: T('Doppelte Tabs schließen'), click: () => closeDuplicates() },
    { label: T('Andere Tabs schließen'), click: () => orderedTabs().filter(x => x !== id).forEach(closeTab) },
    { label: T('Tabs rechts schließen'), click: () => { const o = orderedTabs(); o.slice(o.indexOf(id) + 1).forEach(closeTab); } },
    { label: T('Tab schließen'), click: () => closeTab(id) }
  ];
  Menu.buildFromTemplate(items).popup({ window: win });
}
function groupMenu(gid) {
  const g = settings.groups[gid]; if (!g || !win) return;
  Menu.buildFromTemplate([
    { label: g.collapsed ? T('Aufklappen') : T('Einklappen'), click: () => { g.collapsed = !g.collapsed; persistSettings(); sendGroups(); } },
    { label: T('Farbe'), submenu: GROUP_COLORS.map((c, i) => ({ label: T('Farbe {0}', i + 1) + (c === g.color ? '  ✓' : ''), click: () => { g.color = c; persistSettings(); sendGroups(); } })) },
    { label: T('Neuer Tab in Gruppe'), click: () => { const nid = createTab(NEWTAB, true, orderedTabs().filter(x => tabs.get(x).group === gid).pop()); setTabGroup(nid, gid); } },
    { type: 'separator' },
    { label: T('Gruppe auflösen'), click: () => { for (const t of tabs.values()) if (t.group === gid) t.group = null; cleanupGroups(); sendGroups(); orderedTabs().forEach(x => pushTab(x)); } },
    { label: T('Gruppe schließen'), click: () => orderedTabs().filter(x => tabs.get(x).group === gid).forEach(closeTab) }
  ]).popup({ window: win });
}

// --- workspaces: whole tab sets you can switch between ---
function ensureWorkspaces() {
  if (!settings.workspaces.length) settings.workspaces = [{ id: 'ws-main', name: T('Standard'), color: GROUP_COLORS[1], tabs: [] }];
  if (!settings.workspaces.some(w => w.id === settings.currentWs)) settings.currentWs = settings.workspaces[0].id;
}
function saveWorkspace() {
  const ws = settings.workspaces.find(w => w.id === settings.currentWs); if (!ws) return;
  ws.tabs = orderedTabs().filter(id => !tabs.get(id).priv).map(id => tabs.get(id).sleeping?.url || tabs.get(id).view.webContents.getURL()).filter(u => u && !u.includes('error.html'));
}
function switchWorkspace(wsId) {
  if (wsId === settings.currentWs) return;
  const target = settings.workspaces.find(w => w.id === wsId); if (!target) return;
  saveWorkspace();
  settings.currentWs = wsId; persistSettings();
  const old = orderedTabs();
  const urls = target.tabs.length ? target.tabs : [settings.homepage || NEWTAB];
  urls.forEach((u, i) => createTab(u, i === 0));
  old.forEach(id => closeTabQuiet(id));
  send('workspace', { current: wsId, list: settings.workspaces.map(w => ({ id: w.id, name: w.name, color: w.color })) });
}
function closeTabQuiet(id) {
  const t = tabs.get(id); if (!t) return;
  if (shown.has(t.view)) { try { win.contentView.removeChildView(t.view); } catch {} shown.delete(t.view); }
  t.view.webContents.close(); tabs.delete(id); tabOrder = tabOrder.filter(x => x !== id); send('tab:closed', id);
}
function workspaceMenu() {
  ensureWorkspaces();
  Menu.buildFromTemplate([
    ...settings.workspaces.map(w => ({ label: w.name, type: 'radio', checked: w.id === settings.currentWs, click: () => switchWorkspace(w.id) })),
    { type: 'separator' },
    { label: T('Neuer Arbeitsbereich'), click: () => { const w = { id: 'ws-' + uid().slice(0, 8), name: T('Bereich {0}', settings.workspaces.length + 1), color: GROUP_COLORS[settings.workspaces.length % GROUP_COLORS.length], tabs: [] }; settings.workspaces.push(w); switchWorkspace(w.id); } },
    { label: T('Arbeitsbereiche verwalten…'), click: () => send('open-panel', 'settings') }
  ]).popup({ window: win });
}

// --- sidebar web apps ---
const DEFAULT_APPS = [
  { id: 'whatsapp', name: 'WhatsApp', url: 'https://web.whatsapp.com/' },
  { id: 'discord', name: 'Discord', url: 'https://discord.com/app' },
  { id: 'spotify', name: 'Spotify', url: 'https://open.spotify.com/' }
];
const APP_PRESETS = [
  ...DEFAULT_APPS,
  { id: 'telegram', name: 'Telegram', url: 'https://web.telegram.org/' },
  { id: 'ytmusic', name: 'YouTube Music', url: 'https://music.youtube.com/' },
  { id: 'twitchchat', name: 'Twitch', url: 'https://www.twitch.tv/' },
  { id: 'gmail', name: 'Gmail', url: 'https://mail.google.com/' },
  { id: 'notion', name: 'Notion', url: 'https://www.notion.so/' },
  { id: 'calendar', name: 'Google Calendar', url: 'https://calendar.google.com/' }
];
const sideApps = () => settings.sidebarApps || DEFAULT_APPS;
function sideView(appId) {
  if (sideViews.has(appId)) return sideViews.get(appId);
  const a = sideApps().find(x => x.id === appId); if (!a) return null;
  ensureSidebarSession();
  const v = new WebContentsView({ webPreferences: { preload: path.join(__dirname, 'preload-tab.js'), contextIsolation: true, sandbox: true, spellcheck: false, partition: 'persist:sidebar' } });
  v.setBackgroundColor('#ffffff'); v.setBorderRadius(RADIUS);
  const wc = v.webContents;
  wc.setWindowOpenHandler(({ url }) => { if (/^https?:/i.test(url)) createTab(url, true); return { action: 'deny' }; });
  wc.on('page-favicon-updated', (e, f) => { a.favicon = f[0]; send('sidebar', pubSidebar()); });
  wc.on('page-title-updated', () => { send('sidebar', pubSidebar()); });
  wc.on('before-input-event', (e, input) => handleKeys(e, input));
  wc.on('context-menu', (e, p) => { if (p.isEditable) Menu.buildFromTemplate([{ role: 'cut', label: T('Ausschneiden') }, { role: 'copy', label: T('Kopieren') }, { role: 'paste', label: T('Einfügen ') }]).popup({ window: win }); });
  // a chrome like user agent, some web apps refuse "Electron"
  wc.setUserAgent(wc.getUserAgent().replace(/\s*Electron\/\S+/, '').replace(/\s*\S+\/[\d.]+(?= Chrome)/, ''));
  wc.loadURL(a.url);
  sideViews.set(appId, v);
  return v;
}
let sidebarSes = null;
function ensureSidebarSession() {
  if (sidebarSes) return;
  sidebarSes = session.fromPartition('persist:sidebar');
  setupSession(sidebarSes);
  if (blocker && settings.adblock) try { blocker.enableBlockingInSession(sidebarSes); } catch {}
}
const pubSidebar = () => ({ enabled: settings.sidebar !== false, open: sideOpen, apps: sideApps().map(a => ({ id: a.id, name: a.name, url: a.url, favicon: a.favicon || null, unread: sideUnread(a.id) })) });
function sideUnread(appId) { const v = sideViews.get(appId); if (!v) return 0; const m = /\((\d+)\)/.exec(v.webContents.getTitle() || ''); return m ? +m[1] : 0; }
function toggleSide(appId) {
  sideOpen = sideOpen === appId ? null : appId;
  if (sideOpen) sideView(sideOpen);
  applyLayout(true); send('sidebar', pubSidebar());
  if (sideOpen) sideViews.get(sideOpen)?.webContents.focus();
}
function sideMenu(appId) {
  const a = sideApps().find(x => x.id === appId);
  Menu.buildFromTemplate([
    { label: T('Neu laden'), enabled: sideViews.has(appId), click: () => sideViews.get(appId)?.webContents.reload() },
    { label: T('In Tab öffnen'), click: () => createTab(a.url, true) },
    { type: 'separator' },
    { label: T('Aus Seitenleiste entfernen'), click: () => {
      settings.sidebarApps = sideApps().filter(x => x.id !== appId); persistSettings();
      const v = sideViews.get(appId); if (v) { if (shown.has(v)) { win.contentView.removeChildView(v); shown.delete(v); } v.webContents.close(); sideViews.delete(appId); }
      if (sideOpen === appId) sideOpen = null; applyLayout(true); send('sidebar', pubSidebar());
    } }
  ]).popup({ window: win });
}
function sideAddMenu() {
  const have = new Set(sideApps().map(a => a.url));
  const cur = tabs.get(activeId)?.view.webContents;
  const add = (a) => { settings.sidebarApps = [...sideApps(), a]; persistSettings(); send('sidebar', pubSidebar()); toggleSide(a.id); };
  Menu.buildFromTemplate([
    ...(cur && /^https:/.test(cur.getURL()) ? [{ label: T('Aktuelle Seite hinzufügen'), click: () => add({ id: 'app-' + uid().slice(0, 6), name: cur.getTitle() || hostOf(cur.getURL()), url: cur.getURL() }) }, { type: 'separator' }] : []),
    ...APP_PRESETS.filter(a => !have.has(a.url)).map(a => ({ label: a.name, click: () => add({ ...a, id: a.id + '-' + uid().slice(0, 4) }) }))
  ]).popup({ window: win });
}

// --- notes per site ---
function noteKey(u) { return /^https?:/i.test(u) ? hostOf(u) || '' : ''; }

// --- time per site statistics ---
const dayKey = (d = new Date()) => d.toISOString().slice(0, 10);
let statsDirty = false;
function trackTime() {
  if (!win || !win.isFocused() || win.isMinimized()) return;
  const t = tabs.get(activeId); if (!t || t.priv) return;
  const u = t.view.webContents.getURL(); if (!/^https?:/i.test(u)) return;
  const h = hostOf(u); if (!h) return;
  stats.time = stats.time || {}; const d = dayKey();
  stats.time[d] = stats.time[d] || {}; stats.time[d][h] = (stats.time[d][h] || 0) + 5;
  statsDirty = true;
}
function saveStats() {
  if (!stats.time) return;
  const keep = new Set([...Array(30)].map((_, i) => dayKey(new Date(Date.now() - i * 864e5))));
  for (const d of Object.keys(stats.time)) if (!keep.has(d)) delete stats.time[d];
  save('stats', stats); statsDirty = false;
}

// --- installed version: default browser + update check ---
function isInstalled() { return app.isPackaged && !process.env.PORTABLE_EXECUTABLE_FILE && process.platform === 'win32'; }
function makeDefaultBrowser() {
  try { app.setAsDefaultProtocolClient('http'); app.setAsDefaultProtocolClient('https'); } catch {}
  shell.openExternal('ms-settings:defaultapps?registeredAppUser=' + encodeURIComponent(BRAND.name));
}
let updateInfo = null;
async function checkForUpdate(manual) {
  if (!BRAND.updateRepo || (!settings.checkUpdates && !manual)) return null;
  try {
    const r = await net.fetch(`https://api.github.com/repos/${BRAND.updateRepo}/releases/latest`, { headers: { 'Accept': 'application/vnd.github+json', 'User-Agent': BRAND.name } });
    if (!r.ok) return null;
    const j = await r.json();
    const latest = String(j.tag_name || '').replace(/^v/, '');
    const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) > (y[i] || 0)) return true; if ((x[i] || 0) < (y[i] || 0)) return false; } return false; };
    updateInfo = newer(latest, app.getVersion()) ? { version: latest, url: j.html_url } : null;
    if (updateInfo) send('update', updateInfo);
    return updateInfo || { none: true };
  } catch { return null; }
}

// --- cookie banner filters: switch between "ads + tracking" and "full" (includes cookie notice lists) ---
let rebuildForce = false;
async function rebuildBlocker() {
  if (!blocker) return;
  const { ElectronBlocker } = require('@ghostery/adblocker-electron'); const fetch = require('cross-fetch');
  const sessions = [session.defaultSession, privateSes, sidebarSes, ...containerSessions.values()].filter(Boolean);
  for (const ses of sessions) try { if (blocker.isBlockingEnabled(ses)) blocker.disableBlockingInSession(ses); } catch {}
  try {
    blocker = await buildEngine(rebuildForce); rebuildForce = false;
    hookBlocker();
    if (settings.adblock) for (const ses of sessions) try { blocker.enableBlockingInSession(ses); } catch {}
  } catch (e) { console.error(e); }
}

function toolsMenu() {
  const wc = tabs.get(activeId)?.view.webContents; const web = wc && /^https?:/.test(wc.getURL());
  Menu.buildFromTemplate([
    { label: T('Leseansicht') + '\tAlt+R', enabled: !!web, click: () => openReader(activeId) },
    { label: T('Bild in Bild'), enabled: !!web, click: () => wc.executeJavaScript(PIP_JS, true).then(ok => { if (!ok) send('toast', 'Kein Video gefunden'); }).catch(() => {}) },
    { label: T('Screenshot der ganzen Seite'), enabled: !!web, click: () => fullScreenshot(activeId) },
    { label: T('Auf der Seite suchen') + '\tCtrl+F', click: () => { win.webContents.focus(); send('shortcut', 'find'); } },
    { label: T('In allen Tabs suchen') + '\tCtrl+Shift+F', click: () => { win.webContents.focus(); send('shortcut', 'searchtabs'); } },
    { label: T('Video Tempo'), enabled: !!web, submenu: [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3].map(v => ({ label: v + 'x', type: 'radio', checked: (tabs.get(activeId)?.speed ?? 1) === v, click: () => setSpeed(activeId, v) })) },
    { label: T('Dunkelmodus für diese Seite'), type: 'checkbox', enabled: !!web, checked: !!(web && settings.forceDark[hostOf(wc.getURL())]), click: () => toggleForceDark(activeId) },
    { label: T('Seite beobachten'), enabled: !!web, click: () => watchPage(activeId) },
    { type: 'separator' },
    { label: T('Farbpipette'), enabled: !!web, click: () => startPicker(activeId) },
    { label: T('QR Code für diese Seite'), enabled: !!web, click: () => { win.webContents.focus(); send('shortcut', 'qr'); } },
    { label: T('Passwort Generator'), click: () => send('open-panel', 'pwgen') },
    { label: T('Doppelte Tabs schließen'), click: () => closeDuplicates() },
    { type: 'separator' },
    { label: T('Zoom'), submenu: [
      { label: T('Vergrößern') + '\tCtrl++', click: () => setZoom(activeId, 1) },
      { label: T('Verkleinern') + '\tCtrl+-', click: () => setZoom(activeId, -1) },
      { label: T('Zurücksetzen') + '\tCtrl+0', click: () => setZoom(activeId, 0) }] },
    { label: T('Fokus Modus'), submenu: [
      ...[25, 50, 90].map(m => ({ label: T('{0} Minuten', m), click: () => startFocus(m) })),
      { label: T('Beenden'), enabled: focusActive(), click: () => startFocus(0) }] },
    { type: 'separator' },
    { label: T('Privater Tab') + '\tCtrl+Shift+N', click: () => createTab(NEWTAB, true, activeId, true) },
    { label: T('Neuer Container Tab'), submenu: Object.keys(CONTAINERS).map(c => ({ label: T('container.' + c), click: () => createTab(NEWTAB, true, activeId, false, { container: c }) })) },
    { label: T('Arbeitsbereiche'), click: () => workspaceMenu() },
    { type: 'separator' },
    { label: T('Notizen zu dieser Seite'), click: () => send('open-panel', 'notes') },
    { label: T('Statistik'), click: () => send('open-panel', 'stats') }
  ]).popup({ window: win });
}
function setupFeatureIpc() {
  const isUI = (e) => win && e.sender === win.webContents;
  ipcMain.handle('feat', async (e, a, arg) => {
    if (!isUI(e)) return null;
    switch (a) {
      case 'toolsMenu': toolsMenu(); return true;
      case 'groupMenu': groupMenu(arg); return true;
      case 'groupRename': if (settings.groups[arg.id]) { settings.groups[arg.id].name = String(arg.name || '').slice(0, 40) || settings.groups[arg.id].name; persistSettings(); sendGroups(); } return true;
      case 'groupToggle': if (settings.groups[arg]) { settings.groups[arg].collapsed = !settings.groups[arg].collapsed; persistSettings(); sendGroups(); } return true;
      case 'groups': sendGroups(); return true;
      case 'wsMenu': workspaceMenu(); return true;
      case 'wsRename': { const w = settings.workspaces.find(x => x.id === arg.id); if (w) { w.name = String(arg.name || '').slice(0, 30) || w.name; persistSettings(); } return pubSettings(); }
      case 'wsDelete': { if (settings.workspaces.length < 2) return pubSettings(); if (arg === settings.currentWs) switchWorkspace(settings.workspaces.find(w => w.id !== arg).id); settings.workspaces = settings.workspaces.filter(w => w.id !== arg); persistSettings(); return pubSettings(); }
      case 'wsAdd': { ensureWorkspaces(); settings.workspaces.push({ id: 'ws-' + uid().slice(0, 8), name: T('Bereich {0}', settings.workspaces.length + 1), color: GROUP_COLORS[settings.workspaces.length % GROUP_COLORS.length], tabs: [] }); persistSettings(); return pubSettings(); }
      case 'sidebar': return pubSidebar();
      case 'sideToggle': toggleSide(arg); return true;
      case 'sideMenu': sideMenu(arg); return true;
      case 'sideAdd': sideAddMenu(); return true;
      case 'focusStart': startFocus(+arg || 0); return pubFocus();
      case 'focusSites': settings.focus.sites = (arg || []).map(x => hostOf('https://' + String(x).replace(/^https?:\/\//, '')) || '').filter(Boolean).slice(0, 100); persistSettings(); return pubFocus();
      case 'focus': return pubFocus();
      case 'noteGet': { const u = tabs.get(activeId)?.view.webContents.getURL() || ''; const k = noteKey(u); return { host: k, text: notes[k]?.text || '', all: Object.entries(notes).map(([h, n]) => ({ host: h, text: n.text, time: n.time })).sort((x, y) => y.time - x.time) }; }
      case 'noteSet': { const k = String(arg.host || ''); if (!k) return false; if (arg.text && arg.text.trim()) notes[k] = { text: String(arg.text).slice(0, 20000), time: Date.now() }; else delete notes[k]; saveSoon('notes', () => notes, 600); return true; }
      case 'noteDel': delete notes[arg]; saveSoon('notes', () => notes, 200); return true;
      case 'stats': { trackTime(); const days = []; for (let i = 6; i >= 0; i--) { const d = dayKey(new Date(Date.now() - i * 864e5)); days.push({ day: d, total: Object.values(stats.time?.[d] || {}).reduce((x, y) => x + y, 0) }); } const today = Object.entries(stats.time?.[dayKey()] || {}).sort((x, y) => y[1] - x[1]).slice(0, 12); const week = {}; for (const { day } of days) for (const [h, v] of Object.entries(stats.time?.[day] || {})) week[h] = (week[h] || 0) + v; return { days, today, week: Object.entries(week).sort((x, y) => y[1] - x[1]).slice(0, 12), blocked: stats.blocked }; }
      case 'statsClear': stats.time = {}; save('stats', stats); return true;
      case 'defaultBrowser': makeDefaultBrowser(); return true;
      case 'checkUpdate': return await checkForUpdate(true);
      case 'openUrl': if (/^https:\/\/github\.com\//.test(arg)) shell.openExternal(arg); return true;
      case 'showFile': if (typeof arg === 'string' && arg.startsWith(app.getPath('pictures'))) shell.showItemInFolder(arg); return true;
    }
    return null;
  });
  // internal pages (reader, focus page) ask for their data
  ipcMain.handle('page', (e, a, arg) => {
    const url = e.senderFrame?.url || '';
    if (!url.startsWith('app://newtab/')) return null;
    if (a === 'reader') { const art = readerStore.get(String(arg)); return art ? { ...art, theme: settings.theme, accent: settings.accent, tint: settings.tint, lang: settings.lang } : null; }
    if (a === 'focus') return { ...pubFocus(), theme: settings.theme, accent: settings.accent, tint: settings.tint, lang: settings.lang };
    if (a === 'focusStop') { startFocus(0); return true; }
    return null;
  });
}

/* =====================================================================
   FEATURES 2: volume per tab, video speed, forced dark mode, link preview,
   archived versions for dead pages, tab archive, page watcher, search all tabs
   ===================================================================== */
// --- media: volume per tab + playback speed ---
function sendMedia(id) {
  const t = tabs.get(id); if (!t) return;
  t.view.webContents.send('page:media', { volume: t.volume ?? 1, speed: t.speed ?? 1 });
}
function setVolume(id, v) {
  const t = tabs.get(id); if (!t) return;
  t.volume = Math.max(0, Math.min(1, Math.round(v * 100) / 100));
  sendMedia(id); pushTab(id);
}
function setSpeed(id, s) {
  const t = tabs.get(id); if (!t) return;
  t.speed = Math.max(0.25, Math.min(4, s)); sendMedia(id); pushTab(id);
  send('toast', T('Video Tempo {0}x', String(t.speed).replace('.', I18N.getLang() === 'en' ? '.' : ',')));
}

// --- forced dark mode per site (inverts the page, keeps images and videos normal) ---
const DARK_CSS = `html { filter: invert(0.92) hue-rotate(180deg) !important; background: #fff !important; }
img, video, picture, canvas, iframe, embed, object, svg image, [style*="background-image"] { filter: invert(1) hue-rotate(180deg) !important; }`;
async function applyForceDark(id) {
  const t = tabs.get(id); if (!t) return;
  const wc = t.view.webContents; const h = hostOf(wc.getURL());
  const want = !!(h && settings.forceDark[h]);
  if (t.darkKey) { try { await wc.removeInsertedCSS(t.darkKey); } catch {} t.darkKey = null; }
  if (want) { try { t.darkKey = await wc.insertCSS(DARK_CSS, { cssOrigin: 'user' }); } catch {} }
}
function toggleForceDark(id) {
  const t = tabs.get(id); if (!t) return;
  const h = hostOf(t.view.webContents.getURL()); if (!h || !/^https?:/.test(t.view.webContents.getURL())) return;
  if (settings.forceDark[h]) delete settings.forceDark[h]; else settings.forceDark[h] = true;
  persistSettings();
  for (const [tid, x] of tabs) if (hostOf(x.view.webContents.getURL()) === h) applyForceDark(tid);
  send('toast', settings.forceDark[h] ? T('Dunkelmodus für {0} an', h) : T('Dunkelmodus für {0} aus', h));
}

// --- link preview (Shift + click) ---
let peek = null; // { view, url }
function openPeek(url, fromId) {
  closePeek(true);
  const priv = tabs.get(fromId)?.priv, container = tabs.get(fromId)?.container;
  const v = new WebContentsView({ webPreferences: { preload: path.join(__dirname, 'preload-tab.js'), contextIsolation: true, sandbox: true, spellcheck: false, partition: priv ? PRIVATE_PARTITION : container ? 'persist:container-' + container : undefined } });
  v.setBackgroundColor('#ffffff'); v.setBorderRadius(RADIUS);
  const wc = v.webContents;
  wc.setWindowOpenHandler(({ url: u }) => { if (/^https?:/i.test(u)) createTab(u, true, activeId); return { action: 'deny' }; });
  wc.on('before-input-event', (e, input) => { if (input.type === 'keyDown' && input.key === 'Escape') { e.preventDefault(); closePeek(); } else handleKeys(e, input); });
  wc.on('page-title-updated', () => send('peek', { url: wc.getURL(), title: wc.getTitle() }));
  wc.on('did-navigate', () => send('peek', { url: wc.getURL(), title: wc.getTitle() }));
  peek = { view: v, url, priv, container };
  wc.loadURL(cleanUrl(url));
  send('peek', { url, title: '' });
  applyLayout(true);
  wc.focus();
}
function closePeek(silent) {
  if (!peek) return;
  const v = peek.view; peek = null;
  if (shown.has(v)) { try { win.contentView.removeChildView(v); } catch {} shown.delete(v); }
  v.webContents.close();
  if (!silent) { send('peek', null); applyLayout(true); tabs.get(activeId)?.view.webContents.focus(); }
}
function peekToTab() {
  if (!peek) return;
  const u = peek.view.webContents.getURL() || peek.url, priv = peek.priv, container = peek.container;
  closePeek(); createTab(u, true, activeId, !!priv, { container });
}

// --- tab archive: tabs not looked at for some days move into an archive ---
function archiveOldTabs() {
  const days = settings.archiveDays || 0; if (!days) return;
  const limit = Date.now() - days * 864e5;
  for (const [id, t] of [...tabs]) {
    if (id === activeId || inSplit(id) || t.priv || tabs.size <= 1) continue;
    if ((t.lastActive || Date.now()) > limit) continue;
    const wc = t.view.webContents; const url = t.sleeping?.url || wc.getURL();
    if (!/^https?:/.test(url) || wc.isCurrentlyAudible()) continue;
    settings.archive.unshift({ id: uid(), url, title: t.sleeping?.title || wc.getTitle() || url, favicon: t.favicon, time: Date.now() });
    settings.archive = settings.archive.slice(0, 300);
    closeTab(id);
  }
  persistSettings();
}

// --- page watcher: loads watched pages in a hidden window and compares their text ---
const { Notification } = require('electron');
let watchBusy = false;
const textHash = (s) => crypto.createHash('sha256').update(s).digest('hex');
function cleanText(s) {
  return String(s || '').replace(/\r/g, '').split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(l => l.length > 1)
    // ignore lines that are only times or dates, they change all the time
    .filter(l => !/^(\d{1,2}[:.]\d{2}(:\d{2})?|\d{1,2}\.\d{1,2}\.\d{2,4}|vor \d+ \w+|\d+ (min|minutes?|hours?|h) ago)$/i.test(l)).join('\n');
}
async function readPageText(url) {
  const w = new BrowserWindow({ show: false, width: 1280, height: 900, webPreferences: { sandbox: true, contextIsolation: true, offscreen: true, javascript: true, images: false } });
  try {
    await Promise.race([w.loadURL(url), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 30000))]);
    await new Promise(r => setTimeout(r, 4000)); // let scripts render the content
    return cleanText(await w.webContents.executeJavaScript('document.body ? document.body.innerText : ""'));
  } finally { if (!w.isDestroyed()) w.destroy(); }
}
function firstChange(oldT, newT) {
  const a = new Set((oldT || '').split('\n'));
  return (newT.split('\n').find(l => !a.has(l)) || '').slice(0, 160);
}
async function checkWatch(w, manual) {
  try {
    const text = await readPageText(w.url);
    const hsh = textHash(text);
    w.lastCheck = Date.now(); w.error = null;
    if (w.hash && hsh !== w.hash) {
      w.changed = true; w.lastChange = Date.now(); w.snippet = firstChange(w.text, text);
      if (Notification.isSupported()) {
        const n = new Notification({ title: T('{0} hat sich geändert', w.title || hostOf(w.url)), body: w.snippet || w.url, icon: path.join(__dirname, 'build', 'icon.png') });
        n.on('click', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } createTab(w.url, true); w.changed = false; persistSettings(); sendWatches(); });
        n.show();
      }
    }
    w.hash = hsh; w.text = text.slice(0, 20000);
  } catch (e) { w.lastCheck = Date.now(); w.error = String(e.message || e).slice(0, 80); }
  persistSettings(); sendWatches();
}
async function runWatches() {
  if (watchBusy) return; watchBusy = true;
  try {
    for (const w of settings.watches) if (Date.now() - (w.lastCheck || 0) >= (w.every || 60) * 60000) await checkWatch(w);
  } finally { watchBusy = false; }
}
const pubWatches = () => settings.watches.map(w => ({ id: w.id, url: w.url, title: w.title, every: w.every, lastCheck: w.lastCheck, lastChange: w.lastChange, changed: !!w.changed, snippet: w.snippet || '', error: w.error || null }));
function sendWatches() { send('watches', pubWatches()); }
function watchPage(id) {
  const wc = tabs.get(id)?.view.webContents; if (!wc || !/^https?:/.test(wc.getURL())) return;
  const url = wc.getURL();
  if (settings.watches.some(w => w.url === url)) return send('toast', 'Wird schon beobachtet');
  const w = { id: uid(), url, title: wc.getTitle() || hostOf(url), every: 60, lastCheck: 0, hash: null };
  settings.watches.unshift(w); persistSettings();
  send('toast', 'Seite wird beobachtet'); sendWatches();
  checkWatch(w);
}

// --- search across all open tabs ---
async function searchTabs(q) {
  q = String(q || '').trim(); if (q.length < 2) return [];
  const code = `(function(q){ var t = document.body ? document.body.innerText : ''; var low = t.toLowerCase(), ql = q.toLowerCase(); var n = 0, i = -1, snips = [];
    while ((i = low.indexOf(ql, i + 1)) !== -1) { n++; if (snips.length < 3) snips.push(t.slice(Math.max(0, i - 50), i + ql.length + 70).replace(/\\s+/g, ' ')); if (n > 999) break; } return { n: n, snips: snips }; })(${JSON.stringify(q)})`;
  const out = [];
  await Promise.all(orderedTabs().map(async (id) => {
    const t = tabs.get(id); if (!t || t.sleeping) return;
    const wc = t.view.webContents; const url = wc.getURL(); if (!/^(https?|file):/.test(url)) return;
    try {
      const r = await Promise.race([wc.executeJavaScriptInIsolatedWorld(999, [{ code }]), new Promise(res => setTimeout(() => res(null), 1500))]);
      if (r && r.n) out.push({ id, title: wc.getTitle() || url, url, count: r.n, snips: r.snips, favicon: t.favicon });
    } catch {}
  }));
  return out.sort((a, b) => b.count - a.count);
}

function setupFeature2Ipc() {
  const isUI = (e) => win && e.sender === win.webContents;
  ipcMain.on('page:peek', (e, url) => {
    const t = [...tabs].find(([, x]) => x.view.webContents === e.sender);
    if (t && /^https?:/i.test(url)) openPeek(url, t[0]);
  });
  ipcMain.handle('feat2', async (e, a, arg) => {
    if (!isUI(e)) return null;
    switch (a) {
      case 'volume': { const t = tabs.get(arg.id); if (t) setVolume(arg.id, arg.abs != null ? arg.abs : (t.volume ?? 1) + arg.delta); return t ? t.volume : null; }
      case 'speed': setSpeed(arg.id ?? activeId, arg.speed); return true;
      case 'forceDark': toggleForceDark(arg ?? activeId); return true;
      case 'peekClose': closePeek(); return true;
      case 'peekTab': peekToTab(); return true;
      case 'archive': return settings.archive;
      case 'archiveOpen': { const it = settings.archive.find(x => x.id === arg); if (it) { createTab(it.url, true); settings.archive = settings.archive.filter(x => x.id !== arg); persistSettings(); } return settings.archive; }
      case 'archiveDel': settings.archive = settings.archive.filter(x => !(arg || []).includes(x.id)); persistSettings(); return settings.archive;
      case 'archiveRestore': settings.archive = [...arg, ...settings.archive].slice(0, 300); persistSettings(); return settings.archive;
      case 'archiveDays': settings.archiveDays = [0, 1, 3, 7, 14, 30].includes(+arg) ? +arg : 7; persistSettings(); return true;
      case 'wayback': { const wc = tabs.get(arg ?? activeId)?.view.webContents; if (wc) { let u = wc.getURL(); const m = /error\.html\?u=([^&]+)/.exec(u); if (m) u = decodeURIComponent(m[1]); wc.loadURL('https://web.archive.org/web/2/' + u); } return true; }
      case 'watches': return pubWatches();
      case 'watch': watchPage(arg ?? activeId); return true;
      case 'watchDel': settings.watches = settings.watches.filter(w => w.id !== arg); persistSettings(); return pubWatches();
      case 'watchEvery': { const w = settings.watches.find(x => x.id === arg.id); if (w) { w.every = [15, 30, 60, 180, 720, 1440].includes(+arg.every) ? +arg.every : 60; persistSettings(); } return pubWatches(); }
      case 'watchNow': { const w = settings.watches.find(x => x.id === arg); if (w) await checkWatch(w, true); return pubWatches(); }
      case 'watchOpen': { const w = settings.watches.find(x => x.id === arg); if (w) { w.changed = false; persistSettings(); createTab(w.url, true); } return pubWatches(); }
      case 'searchTabs': return await searchTabs(arg);
      case 'gotoTab': { activateTab(arg.id); if (arg.q) { findOpen = true; setTimeout(() => tabs.get(arg.id)?.view.webContents.findInPage(arg.q), 150); } return true; }
    }
    return null;
  });
}

/* =====================================================================
   FEATURES 3: duplicate tabs, QR code, password generator, tab preview,
   colour picker, reverse image search, download sorter
   ===================================================================== */
const bootTime = Date.now();

/* ---------- password generator (crypto.randomInt has no modulo bias) ---------- */
const PW_SETS = { lower: 'abcdefghijkmnopqrstuvwxyz', upper: 'ABCDEFGHJKLMNPQRSTUVWXYZ', digits: '23456789', symbols: '!#$%&*+-=?@_.:' };
function genPassword(o = {}) {
  const len = Math.max(8, Math.min(64, Math.round(+o.len) || 20));
  const sets = [PW_SETS.lower, PW_SETS.upper];
  if (o.digits !== false) sets.push(PW_SETS.digits);
  if (o.symbols !== false) sets.push(PW_SETS.symbols);
  const all = sets.join('');
  const out = sets.map(s => s[crypto.randomInt(s.length)]); // at least one of every chosen kind
  while (out.length < len) out.push(all[crypto.randomInt(all.length)]);
  for (let i = out.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [out[i], out[j]] = [out[j], out[i]]; }
  return out.join('');
}
function copySecret(val) {
  clipboard.writeText(val);
  clearTimeout(clipTimer);
  clipTimer = setTimeout(() => { if (clipboard.readText() === val) clipboard.clear(); }, 30000);
}
function insertPassword(id) {
  const wc = tabs.get(id)?.view.webContents; if (!wc) return;
  const pw = genPassword({ len: settings.pwGen?.len, digits: settings.pwGen?.digits, symbols: settings.pwGen?.symbols });
  wc.insertText(pw);
  copySecret(pw);
  send('toast', 'Sicheres Passwort eingefügt und kopiert');
}

/* ---------- duplicate tabs ---------- */
function normUrl(u) { try { const x = new URL(u); x.hash = ''; return x.href.replace(/\/$/, ''); } catch { return u || ''; } }
function tabUrl(t) { return t.sleeping ? t.sleeping.url : t.view.webContents.getURL(); }
function dupKey(t) { return (t.priv ? 'p' : '') + '|' + (t.container || '') + '|' + normUrl(tabUrl(t)); }
function findDuplicate(id) {
  const t = tabs.get(id); if (!t || t.sleeping || !/^https?:/.test(tabUrl(t))) return null;
  const k = dupKey(t);
  for (const [oid, o] of tabs) if (oid !== id && dupKey(o) === k) return oid;
  return null;
}
function checkDuplicate(id) {
  const t = tabs.get(id);
  if (!t || !settings.dupWarn || id !== activeId || Date.now() - bootTime < 5000) return;
  const u = tabUrl(t); if (t.dupAsked === u) return;
  const other = findDuplicate(id);
  if (other != null) { t.dupAsked = u; send('dup', { id, other, title: tabs.get(other).view.webContents.getTitle() || hostOf(u) }); }
}
function closeDuplicates() {
  const seen = new Set(); let n = 0;
  const a = tabs.get(activeId); if (a && /^https?:/.test(tabUrl(a))) seen.add(dupKey(a));
  for (const id of orderedTabs()) {
    if (id === activeId) continue;
    const t = tabs.get(id); if (!/^https?:/.test(tabUrl(t))) continue;
    const k = dupKey(t);
    if (seen.has(k)) { closeTab(id); n++; } else seen.add(k);
  }
  send('toast', n ? T('{0} doppelte Tabs geschlossen', n) : 'Keine doppelten Tabs');
}

/* ---------- floating popover above the pages (tab preview, QR code) ---------- */
let pop = null, popKind = null, popReady = null;
function popView() {
  if (pop) return pop;
  pop = new WebContentsView({ webPreferences: { sandbox: true, contextIsolation: true, spellcheck: false } });
  pop.setBackgroundColor('#00000000');
  popReady = pop.webContents.loadFile(path.join(__dirname, 'ui', 'pop.html')).catch(() => {});
  pop.webContents.on('page-title-updated', (e, t) => { if (/^close/.test(t)) hidePop(); });
  pop.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'Escape') hidePop(); });
  pop.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  pop.webContents.on('will-navigate', (e) => e.preventDefault());
  return pop;
}
async function showPop(kind, data, b) {
  if (!win || htmlFullscreen) return;
  const v = popView(); await popReady;
  const pal = Palette.palette(settings.accent, settings.theme, settings.tint);
  await v.webContents.executeJavaScript(`render(${JSON.stringify({ kind, pal, theme: settings.theme, reduce: !!settings.reduceMotion, data })})`).catch(() => {});
  const [w] = win.getContentSize();
  const bounds = { x: Math.max(M, Math.min(Math.round(b.x), w - b.width - M)), y: Math.round(b.y), width: b.width, height: b.height };
  if (popKind) { try { win.contentView.removeChildView(v); } catch {} }
  win.contentView.addChildView(v); v.setBounds(bounds); v.setBorderRadius(14);
  popKind = kind;
  if (kind === 'qr') v.webContents.focus();
}
function hidePop(kind) {
  if (!pop || !popKind || (kind && popKind !== kind)) return;
  try { win.contentView.removeChildView(pop); } catch {}
  popKind = null;
}
function raisePop() { if (pop && popKind) { try { win.contentView.removeChildView(pop); win.contentView.addChildView(pop); } catch {} } }

/* ---------- tab preview: a small picture of every tab, taken when it was last on screen ---------- */
function captureThumb(id) {
  const t = tabs.get(id); if (!t || t.sleeping || !shown.has(t.view)) return;
  const wc = t.view.webContents, url = wc.getURL();
  if (!url || wc.isLoading()) return;
  wc.capturePage().then(img => {
    if (!img || img.isEmpty() || !tabs.has(id)) return;
    const small = img.resize({ width: 320, quality: 'good' }), s = small.getSize();
    t.thumb = { url, w: s.width, h: s.height, data: 'data:image/jpeg;base64,' + small.toJPEG(72).toString('base64') };
  }).catch(() => {});
}
function showTabPreview(id, x) {
  const t = tabs.get(id);
  if (!settings.tabPreview || !t || id === activeId || inSplit(id) && inSplit(activeId)) return hidePop('tip');
  const url = tabUrl(t);
  const isApp = /^app:/.test(url);
  const thumb = t.thumb && !isApp ? t.thumb : null;
  const W = 260, imgH = thumb ? Math.round(W * thumb.h / thumb.w) : 0;
  showPop('tip', { title: isApp ? T('Neuer Tab') : (t.sleeping ? t.sleeping.title : t.view.webContents.getTitle()) || url, host: isApp ? '' : hostOf(url), img: thumb ? thumb.data : null, sleeping: !!t.sleeping, priv: !!t.priv,
    labels: { sleeping: T('Schläft'), priv: T('Privat') } },
    { x: x - W / 2, y: 40, width: W, height: Math.min(imgH, 200) + 52 });
}

/* ---------- QR code ---------- */
function makeQr(text) {
  const qr = QR(0, 'M'); qr.addData(text, 'Byte'); qr.make();
  return qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
}
function showQr(x) {
  const wc = tabs.get(activeId)?.view.webContents; const url = wc && wc.getURL();
  if (!url || !/^https?:/.test(url)) return send('toast', 'Für diese Seite gibt es keinen QR Code');
  let svg; try { svg = makeQr(url); } catch { return send('toast', 'Der Link ist zu lang für einen QR Code'); }
  const W = 264;
  showPop('qr', { svg, url, host: hostOf(url), title: wc.getTitle() || hostOf(url), labels: { hint: T('Mit der Handy Kamera scannen'), close: T('Schließen') } },
    { x: (x ?? win.getContentSize()[0] - 300) - W + 24, y: TOP - 6, width: W, height: 312 });
}

/* ---------- colour picker: the page gets a transparent layer, colours come from a screenshot ---------- */
let pick = null;
async function startPicker(id) {
  const t = tabs.get(id ?? activeId); const wc = t?.view.webContents;
  if (!wc || !/^https?:/.test(wc.getURL())) return send('toast', 'Die Farbpipette geht nur auf Webseiten');
  try {
    const img = await wc.capturePage(); if (img.isEmpty()) return;
    const s = img.getSize();
    pick = { wc, bmp: img.toBitmap(), w: s.width, h: s.height };
    wc.focus(); wc.send('page:pick', { labels: { hint: T('Klicken zum Kopieren, Esc zum Abbrechen') } });
  } catch { pick = null; }
}
function colorAt(p) {
  if (!pick || !p || !(p.vw > 0) || !(p.vh > 0)) return null;
  const x = Math.max(0, Math.min(pick.w - 1, Math.floor(p.x * pick.w / p.vw)));
  const y = Math.max(0, Math.min(pick.h - 1, Math.floor(p.y * pick.h / p.vh)));
  const i = (y * pick.w + x) * 4, b = pick.bmp; // BGRA
  return '#' + [b[i + 2], b[i + 1], b[i]].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
}

/* ---------- reverse image search ---------- */
const REVERSE = [
  ['Google Lens', u => 'https://lens.google.com/uploadbyurl?url=' + encodeURIComponent(u)],
  ['Bing', u => 'https://www.bing.com/images/search?view=detailv2&iss=sbi&q=imgurl:' + encodeURIComponent(u)],
  ['TinEye', u => 'https://tineye.com/search?url=' + encodeURIComponent(u)],
  ['Yandex', u => 'https://yandex.com/images/search?rpt=imageview&url=' + encodeURIComponent(u)]
];
function reverseMenu(src, id) { return REVERSE.map(([n, f]) => ({ label: n, click: () => createTab(f(src), true, id, !!tabs.get(id)?.priv) })); }

/* ---------- download sorter ---------- */
const DL_KINDS = [
  ['Bilder', 'jpg jpeg png gif webp bmp svg heic heif avif ico tif tiff psd raw'],
  ['Videos', 'mp4 mkv mov avi webm wmv m4v flv mpg mpeg'],
  ['Musik', 'mp3 wav flac aac ogg m4a opus wma mid midi'],
  ['Dokumente', 'pdf doc docx xls xlsx ppt pptx odt ods odp txt rtf csv md epub json xml'],
  ['Archive', 'zip rar 7z tar gz bz2 xz tgz iso'],
  ['Programme', 'exe msi apk dmg appx msix msixbundle bat cmd jar']
].map(([n, e]) => [n, new Set(e.split(' '))]);
function downloadDir(name) {
  const base = app.getPath('downloads');
  if (!settings.sortDownloads) return base;
  const ext = path.extname(name || '').slice(1).toLowerCase();
  const kind = DL_KINDS.find(([, s]) => s.has(ext));
  if (!kind) return base;
  const dir = path.join(base, T('folder.' + kind[0]));
  try { fs.mkdirSync(dir, { recursive: true }); return dir; } catch { return base; }
}

function setupFeature3Ipc() {
  const isUI = (e) => win && e.sender === win.webContents;
  ipcMain.handle('page:pickAt', (e, p) => (pick && e.sender === pick.wc ? colorAt(p) : null));
  ipcMain.on('page:pickDone', (e, hex) => {
    if (!pick || e.sender !== pick.wc) return;
    pick = null;
    if (typeof hex === 'string' && /^#[0-9A-F]{6}$/i.test(hex)) {
      clipboard.writeText(hex);
      settings.colors = [hex, ...(settings.colors || []).filter(c => c !== hex)].slice(0, 10); persistSettings();
      send('picked', hex);
    }
  });
  ipcMain.handle('feat3', async (e, a, arg) => {
    if (!isUI(e)) return null;
    switch (a) {
      case 'tip': showTabPreview(arg.id, arg.x); return true;
      case 'tipHide': hidePop('tip'); return true;
      case 'qr': if (popKind === 'qr') hidePop(); else showQr(arg?.x); return true;
      case 'popHide': hidePop(); return true;
      case 'dupSwitch': { const t = tabs.get(arg.other); if (t) { const cur = arg.id; activateTab(arg.other); if (tabs.has(cur)) closeTab(cur); } return true; }
      case 'closeDups': closeDuplicates(); return true;
      case 'pick': startPicker(arg); return true;
      case 'colors': return settings.colors || [];
      case 'copy': if (typeof arg === 'string') clipboard.writeText(arg.slice(0, 64)); return true;
      case 'pwGen': {
        if (arg && typeof arg === 'object') { settings.pwGen = { len: Math.max(8, Math.min(64, +arg.len || 20)), digits: arg.digits !== false, symbols: arg.symbols !== false }; persistSettings(); }
        return { pw: genPassword(settings.pwGen), opts: settings.pwGen };
      }
      case 'pwCopy': if (typeof arg === 'string' && arg.length <= 64) copySecret(arg); return true;
    }
    return null;
  });
}

/* =====================================================================
   FEATURES 4: popup blocker, strict blocking, panels as tabs, dropped files,
   "My pages" library, Chrome style shortcuts, reopen closed tabs
   ===================================================================== */
const { getDomain } = require('tldts-experimental');
const siteOf = (u) => { try { return getDomain(new URL(u).hostname) || new URL(u).hostname; } catch { return ''; } };

/* ---------- popup blocker: new windows only from real links or the same site ---------- */
function allowPopup(id, url) {
  if (!settings.popupBlock) return true;
  const t = tabs.get(id); if (!t) return false;
  const from = t.view.webContents.getURL();
  if (!/^https?:/.test(from)) return true;
  const site = siteOf(from);
  if ((settings.popupAllow || []).includes(site)) return true;
  if (siteOf(url) === site) return true;
  const l = t.lastLink;
  if (l && Date.now() - l.time < 2500 && normUrl(l.href) === normUrl(url)) return true; // a real <a target=_blank> click
  return false;
}
function popupBlocked(id, url) {
  const t = tabs.get(id); if (!t) return;
  t.blockedPopups = (t.blockedPopups || 0) + 1;
  const site = siteOf(t.view.webContents.getURL());
  if (id === activeId) send('popup', { id, url, host: hostOf(url), site, count: t.blockedPopups });
}

/* ---------- strict mode: third party scripts and frames are blocked (like uBlock hard mode) ---------- */
let strictAdded = [];
function strictFilters() {
  const f = [];
  // paused sites (and the video players embedded in them): no blocking, no hiding, no scriptlets. Popups stay blocked.
  for (const p of settings.adblockPaused || []) for (const d of [p.site, ...(p.frames || [])]) f.push(`@@*$domain=${d}`, `@@||${d}^$elemhide`, `${d}#@#+js()`);
  if (!settings.strictBlock) return f;
  f.push('*$third-party,script', '*$third-party,subdocument');
  for (const d of settings.strictOff || []) f.push(`@@*$third-party,script,domain=${d}`, `@@*$third-party,subdocument,domain=${d}`);
  return f;
}
function applyStrict() {
  if (!blocker) return;
  try {
    if (strictAdded.length) blocker.updateFromDiff({ removed: strictAdded });
    strictAdded = strictFilters();
    if (strictAdded.length) blocker.updateFromDiff({ added: strictAdded });
  } catch (e) { console.error('strict', e); }
}
function toggleStrictSite(id) {
  const u = tabs.get(id ?? activeId)?.view.webContents.getURL(); const d = siteOf(u); if (!d) return;
  const l = new Set(settings.strictOff || []); l.has(d) ? l.delete(d) : l.add(d);
  settings.strictOff = [...l]; persistSettings(); applyStrict();
  tabs.get(id ?? activeId)?.view.webContents.reload();
}
const isPaused = (d) => (settings.adblockPaused || []).some(p => p.site === d);
function togglePause(id) {
  const wc = tabs.get(id ?? activeId)?.view.webContents; const u = wc?.getURL() || ''; const d = siteOf(u); if (!d) return;
  if (isPaused(d)) { settings.adblockPaused = settings.adblockPaused.filter(p => p.site !== d); send('toast', T('Adblocker auf {0} wieder an', d)); }
  else {
    // also pause the sites of embedded frames (video players live on their own host)
    let frames = []; try { frames = [...new Set(wc.mainFrame.framesInSubtree.map(f => siteOf(f.url)).filter(x => x && x !== d))].slice(0, 12); } catch {}
    settings.adblockPaused = [...(settings.adblockPaused || []), { site: d, frames }];
    send('toast', T('Adblocker auf {0} pausiert, Popups werden weiter geblockt', d));
  }
  persistSettings(); applyStrict(); wc.reload();
}
function shieldMenu() {
  const wc = tabs.get(activeId)?.view.webContents; const u = wc?.getURL() || ''; const web = /^https?:/.test(u); const d = siteOf(u);
  Menu.buildFromTemplate([
    { label: T('Adblocker'), type: 'checkbox', checked: !!settings.adblock, click: () => { setAdblock(!settings.adblock); persistSettings(); send('settingsChanged', pubSettings()); } },
    { label: T('Strenger Modus (fremde Skripte blocken)'), type: 'checkbox', checked: !!settings.strictBlock, click: () => { settings.strictBlock = !settings.strictBlock; persistSettings(); applyStrict(); if (wc) wc.reload(); send('settingsChanged', pubSettings()); } },
    { label: T('Popups blockieren'), type: 'checkbox', checked: settings.popupBlock !== false, click: () => { settings.popupBlock = !settings.popupBlock; persistSettings(); send('settingsChanged', pubSettings()); } },
    { type: 'separator' },
    { label: T('Adblocker auf {0} pausieren', d || '…'), type: 'checkbox', enabled: web, checked: isPaused(d), click: () => togglePause(activeId) },
    { label: T('Strenger Modus auf {0} aus', d || '…'), type: 'checkbox', enabled: web && !!settings.strictBlock, checked: (settings.strictOff || []).includes(d), click: () => toggleStrictSite(activeId) },
    { label: T('Popups auf {0} erlauben', d || '…'), type: 'checkbox', enabled: web, checked: (settings.popupAllow || []).includes(d), click: () => { const l = new Set(settings.popupAllow || []); l.has(d) ? l.delete(d) : l.add(d); settings.popupAllow = [...l]; persistSettings(); } }
  ]).popup({ window: win });
}

/* ---------- panels as their own tab ---------- */
const PANEL_TABS = { settings: 'Einstellungen', history: 'Verlauf', downloads: 'Downloads', bookmarks: 'Lesezeichen', vault: 'Tresor', notes: 'Notizen', stats: 'Statistik', watch: 'Beobachtete Seiten', library: 'Meine Seiten', pwgen: 'Werkzeuge' };
const panelUrl = (p) => 'app://newtab/panel.html?p=' + p;
function internalOf(u) { const m = /^app:\/\/newtab\/panel\.html\?p=([a-z]+)/.exec(u || ''); return m && PANEL_TABS[m[1]] ? m[1] : null; }
function openInternal(p) {
  if (!PANEL_TABS[p]) return;
  for (const [id, t] of tabs) if (!t.sleeping && internalOf(t.view.webContents.getURL()) === p) return activateTab(id);
  createTab(panelUrl(p), true, activeId);
}

/* ---------- liquid scrollbar on pages ---------- */
function applyLiquid(wc) {
  if (!settings.liquidScroll || !/^https?:/.test(wc.getURL())) return;
  wc.insertCSS('html{scrollbar-width:none!important}html::-webkit-scrollbar{display:none!important}', { cssOrigin: 'user' }).catch(() => {});
  const pal = Palette.palette(settings.accent, settings.theme, settings.tint);
  wc.send('page:liquid', { color: pal.accent, reduce: !!settings.reduceMotion });
}

/* ---------- closed tabs: Ctrl+Shift+T ---------- */
const closedTabs = [];
function rememberClosed(t) {
  if (t.priv) return;
  const u = tabUrl(t); if (!u || u === NEWTAB || /^about:/.test(u) || u.includes('error.html')) return;
  closedTabs.push({ url: u, group: t.group, container: t.container });
  if (closedTabs.length > 25) closedTabs.shift();
}
function reopenClosed() {
  const c = closedTabs.pop(); if (!c) return send('toast', 'Keine geschlossenen Tabs');
  createTab(c.url, true, activeId, false, { container: c.container, group: settings.groups[c.group] ? c.group : null });
}

/* ---------- local files: open dropped or chosen files ---------- */
const OPEN_EXT = /\.(html?|mhtml|xhtml|svg|png|jpe?g|gif|webp|avif|bmp|ico|pdf|txt|json|xml|md|mp4|webm|mp3|wav|ogg)$/i;
function openFiles(paths, offer = true) {
  let first = true;
  for (const p of (paths || []).slice(0, 20)) {
    try {
      if (typeof p !== 'string' || !path.isAbsolute(p) || !fs.statSync(p).isFile()) continue;
      const id = createTab(pathToFileURL(p).toString(), first, activeId); first = false;
      if (offer && /\.html?$/i.test(p) && !libraryHasPath(p)) send('library', { offer: { id, path: p, name: path.basename(p) } });
    } catch {}
  }
}
async function openFileDialog() {
  const r = await dialog.showOpenDialog(win, { properties: ['openFile', 'multiSelections'], filters: [{ name: T('Webseiten, Bilder und PDFs'), extensions: ['html', 'htm', 'mhtml', 'svg', 'png', 'jpg', 'jpeg', 'gif', 'webp', 'pdf', 'txt'] }, { name: T('Alle Dateien'), extensions: ['*'] }] });
  if (!r.canceled) openFiles(r.filePaths);
}

/* ---------- save page (Ctrl+S) and print (Ctrl+P) ---------- */
const safeName = (s) => String(s || 'page').replace(/[\\/:*?"<>|#&'%]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'page';
async function savePageAs(id) {
  const wc = tabs.get(id ?? activeId)?.view.webContents; if (!wc) return;
  const url = wc.getURL();
  if (internalOf(url) || /^app:/.test(url)) return send('toast', 'Diese Seite kann man nicht speichern');
  let type = 'text/html'; try { type = await wc.executeJavaScript('document.contentType'); } catch {}
  if (!/html/i.test(type)) return wc.downloadURL(url); // images, PDFs, videos: save the file itself
  const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('downloads'), safeName(wc.getTitle()) + '.html'),
    filters: [{ name: T('Webseite, komplett'), extensions: ['html'] }, { name: T('Webseite als eine Datei (MHTML)'), extensions: ['mhtml'] }] });
  if (r.canceled || !r.filePath) return;
  const kind = /\.mhtml?$/i.test(r.filePath) ? 'MHTML' : 'HTMLComplete';
  try { await wc.savePage(r.filePath, kind); send('saved', { path: r.filePath }); } catch { send('toast', 'Speichern hat nicht geklappt'); }
}
function printPage(id) {
  const wc = tabs.get(id ?? activeId)?.view.webContents; if (!wc || internalOf(wc.getURL())) return;
  wc.print({ silent: false, printBackground: true }, () => {});
}

/* ---------- "My pages": HTML files kept inside the browser (sealed when the browser lock is on) ---------- */
const LIBDIR = () => P('library');
const libFile = (it) => path.join(LIBDIR(), it.id + (it.sealed ? '.sealed' : '.html'));
function libRead(it, key = dataKey) {
  const raw = fs.readFileSync(libFile(it));
  return it.sealed ? open(key, JSON.parse(raw.toString('utf8'))) : raw;
}
function libWrite(it, buf) {
  fs.mkdirSync(LIBDIR(), { recursive: true });
  const old = libFile(it);
  it.sealed = !!dataKey;
  const data = dataKey ? JSON.stringify(seal(dataKey, buf)) : buf;
  const tmp = libFile(it) + '.tmp'; fs.writeFileSync(tmp, data); fs.renameSync(tmp, libFile(it));
  if (old !== libFile(it)) { try { fs.unlinkSync(old); } catch {} }
}
function libraryReseal(oldKey) {
  for (const it of settings.library || []) { try { const buf = libRead(it, oldKey ?? dataKey); libWrite(it, buf); } catch (e) { console.error('reseal', it.id, e.message); } }
}
const libraryHasPath = (p) => (settings.library || []).some(x => x.src === p);
const pubLibrary = () => (settings.library || []).map(({ id, name, size, time, src }) => ({ id, name, size, time, src: src ? path.basename(src) : '' }));
function libAdd(p) {
  try {
    if (typeof p !== 'string' || !path.isAbsolute(p) || !/\.(html?|xhtml|svg|txt|md)$/i.test(p)) return { ok: false, err: 'type' };
    const st = fs.statSync(p); if (!st.isFile() || st.size > 30 * 1024 * 1024) return { ok: false, err: 'size' };
    const buf = fs.readFileSync(p);
    const m = /<title[^>]*>([^<]{1,120})<\/title>/i.exec(buf.toString('utf8', 0, Math.min(buf.length, 65536)));
    const it = { id: uid(), name: (m ? m[1].trim() : '') || path.basename(p).replace(/\.[^.]+$/, ''), ext: path.extname(p).toLowerCase(), size: st.size, time: Date.now(), src: p };
    libWrite(it, buf);
    settings.library = [it, ...(settings.library || [])]; persistSettings();
    return { ok: true, item: it.id };
  } catch (e) { return { ok: false, err: e.message }; }
}
function libMime(it) { return { '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8' }[it.ext] || 'text/html; charset=utf-8'; }
function libraryResponse(id) {
  const it = (settings.library || []).find(x => x.id === id);
  if (!it || appLocked) return new Response('not found', { status: 404 });
  try {
    // own origin app://library, no access to the browser API, no network for scripts of the file
    return new Response(libRead(it), { headers: { 'content-type': libMime(it), 'content-security-policy': "default-src 'self' data: blob: 'unsafe-inline'; img-src * data: blob:; media-src * data: blob:; style-src * 'unsafe-inline'; font-src * data:; connect-src 'none'" } });
  } catch { return new Response('error', { status: 500 }); }
}
async function libExport(id) {
  const it = (settings.library || []).find(x => x.id === id); if (!it) return false;
  const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('downloads'), safeName(it.name) + (it.ext || '.html')) });
  if (r.canceled || !r.filePath) return false;
  fs.writeFileSync(r.filePath, libRead(it)); return true;
}

/* ---------- shortcuts ---------- */
function extraKey(input) {
  if (input.type && input.type !== 'keyDown') return null;
  const c = input.control || input.meta, sh = input.shift, k = String(input.key || '').toLowerCase();
  if (c && sh && k === 'r') return 'hardreload';
  if (c && sh && k === 't') return 'reopen';
  if (c && sh && k === 'l') return 'lock';
  if (c && sh && k === 'delete') return 'cleardata';
  if (c && sh && k === 'i' || k === 'f12') return 'devtools';
  if (c && !sh && k === 's') return 'save';
  if (c && !sh && k === 'p') return 'print';
  if (c && !sh && k === 'u') return 'source';
  if (c && !sh && k === 'o') return 'open';
  if (c && !sh && k === ',') return 'settingsTab';
  if (c && !input.alt && /^[1-9]$/.test(k)) return 'tab' + k;
  if (input.alt && k === 'home') return 'home';
  if (k === 'f6') return 'addr';
  return null;
}
function runAct(act, id = activeId) {
  const wc = tabs.get(id)?.view.webContents;
  switch (act) {
    case 'hardreload': wc?.reloadIgnoringCache(); break;
    case 'reopen': reopenClosed(); break;
    case 'lock': if (lockExists()) lockApp(); else { openInternal('settings'); send('toast', 'Richte die Browser Sperre in den Einstellungen ein'); } break;
    case 'cleardata': openInternal('settings'); break;
    case 'settingsTab': openInternal('settings'); break;
    case 'devtools': if (wc && !internalOf(wc.getURL())) wc.isDevToolsOpened() ? wc.closeDevTools() : wc.openDevTools({ mode: 'detach' }); break;
    case 'save': savePageAs(id); break;
    case 'print': printPage(id); break;
    case 'source': { const u = wc?.getURL(); if (u && /^https?:/.test(u)) createTab('view-source:' + u, true, id); break; }
    case 'open': openFileDialog(); break;
    case 'home': wc?.loadURL(settings.homepage || NEWTAB); break;
    case 'addr': win.webContents.focus(); send('shortcut', 'address'); break;
    default: if (/^tab[1-9]$/.test(act)) { const o = orderedTabs(); const n = +act.slice(3); const tid = n === 9 ? o[o.length - 1] : o[n - 1]; if (tid != null) activateTab(tid); }
  }
}

function setupFeature4Ipc() {
  const isUI = (e) => win && e.sender === win.webContents;
  ipcMain.on('page:cosm', (e, url) => {
    // note: assigning returnValue answers right away, so it is assigned exactly once
    let out = null;
    try {
      if (blocker && settings.adblock && !appLocked && /^https?:/i.test(url || '') && blocker.isBlockingEnabled(e.sender.session)) {
        const p = require('tldts-experimental').parse(url);
        const { active, styles, scripts } = blocker.getCosmeticsFilters({ domain: p.domain || '', hostname: p.hostname || '', url,
          getBaseRules: true, getInjectionRules: true, getExtendedRules: false, getRulesFromHostname: true, getRulesFromDOM: false });
        if (active !== false) out = { styles, scripts };
      }
    } catch {}
    e.returnValue = out;
  });
  const tabOf = (e) => [...tabs].find(([, x]) => x.view.webContents === e.sender);
  ipcMain.on('page:link', (e, href) => { const t = tabOf(e); if (t && typeof href === 'string') t[1].lastLink = { href, time: Date.now() }; });
  ipcMain.on('page:files', (e, paths, urls) => {
    if (!/^app:\/\/newtab\/(newtab\.html)?(\?|#|$)/.test(e.senderFrame?.url || '')) return;
    openFiles(paths);
    for (const u of (urls || []).slice(0, 10)) if (/^https?:\/\//i.test(u)) createTab(u, true, activeId);
  });
  ipcMain.handle('feat4', async (e, a, arg) => {
    if (!isUI(e)) return null;
    switch (a) {
      case 'act': runAct(arg); return true;
      case 'shieldMenu': shieldMenu(); return true;
      case 'refreshLists': rebuildForce = true; await rebuildBlocker(); return true;
      case 'paused': return (settings.adblockPaused || []).map(p => p.site);
      case 'unpause': settings.adblockPaused = (settings.adblockPaused || []).filter(p => p.site !== arg); persistSettings(); applyStrict(); return (settings.adblockPaused || []).map(p => p.site);
      case 'popupOpen': { const t = tabs.get(arg.id); if (t && /^https?:/i.test(arg.url)) createTab(arg.url, true, arg.id, !!t.priv); return true; }
      case 'popupAllow': { if (arg.site) { settings.popupAllow = [...new Set([...(settings.popupAllow || []), arg.site])]; persistSettings(); } return true; }
      case 'internal': openInternal(arg); return true;
      case 'openFiles': openFiles(arg); return true;
      case 'openUrl': if (typeof arg === 'string' && /^(https?:|data:image\/)/i.test(arg)) createTab(arg, true, activeId); return true;
      case 'library': return pubLibrary();
      case 'libAdd': { const out = []; for (const p of [].concat(arg || []).slice(0, 50)) out.push(libAdd(p)); return { results: out, list: pubLibrary() }; }
      case 'libOpen': if ((settings.library || []).some(x => x.id === arg)) createTab('app://library/' + arg, true, activeId); return true;
      case 'libRename': { const it = (settings.library || []).find(x => x.id === arg.id); if (it && arg.name) { it.name = String(arg.name).slice(0, 120); persistSettings(); } return pubLibrary(); }
      case 'libDel': { const ids = [].concat(arg); const del = (settings.library || []).filter(x => ids.includes(x.id)); settings.library = (settings.library || []).filter(x => !ids.includes(x.id)); persistSettings(); for (const it of del) { try { fs.unlinkSync(libFile(it)); } catch {} } return pubLibrary(); }
      case 'libExport': return await libExport(arg);
      case 'libFromTab': { const wc = tabs.get(arg ?? activeId)?.view.webContents; const u = wc?.getURL() || ''; if (/^file:/.test(u)) { const p = require('url').fileURLToPath(u); return libAdd(p); } return { ok: false, err: 'type' }; }
    }
    return null;
  });
}

/* =====================================================================
   BROWSER LOCK: own password, data sealed with a random data key.
   lock.json keeps the data key wrapped twice (password, recovery code),
   plus the lock options. Brute force lockout like the vault.
   ===================================================================== */
const LOCKF = () => P('lock.json');
let appLocked = false, coldLocked = false;
const lockExists = () => { try { return fs.statSync(LOCKF()).size > 0; } catch { return false; } };
function readLock() { return JSON.parse(fs.readFileSync(LOCKF(), 'utf8')); }
function writeLock(m) { const tmp = LOCKF() + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(m)); fs.renameSync(tmp, LOCKF()); }
function lockStatus() {
  if (!lockExists()) return { enabled: false, locked: false };
  let m = {}; try { m = readLock(); } catch {}
  return { enabled: true, locked: appLocked, cold: coldLocked, idle: m.idle ?? 15, onSleep: m.onSleep !== false, lockedFor: lockoutLeft(m) };
}
function unwrapWith(m, secret, which) {
  const box = which === 'rec' ? m.rwrap : m.wrap, salt = unb64(which === 'rec' ? m.rsalt : m.salt);
  return open(kdf(secret, salt, m), box); // throws when wrong
}
function resaveAll() {
  save('settings', settings); save('history', history.slice(0, 5000)); save('bookmarks', bookmarks);
  save('stats', stats); save('downloads', downloadsList.slice(0, 300)); save('notes', notes);
  try { if (fs.existsSync(P('session-cookies.dat'))) { const sc = readStoreRaw('session-cookies'); if (sc) save('session-cookies', sc); } } catch {}
  libraryReseal();
}
function readStoreRaw(name) { try { return readStore(name); } catch { return null; } }
function lockSetup(pw) {
  if (lockExists()) return { ok: false, err: 'exists' };
  if (String(pw || '').length < 6) return { ok: false, err: 'short' };
  // read the session cookie store with the old (no) key before switching keys
  const sc = readStoreRaw('session-cookies');
  const key = crypto.randomBytes(32), salt = crypto.randomBytes(16), rsalt = crypto.randomBytes(16), code = newRecoveryCode();
  writeLock({ v: 1, N: KDF.N, r: KDF.r, p: KDF.p, salt: b64(salt), wrap: seal(kdf(pw, salt), key), rsalt: b64(rsalt), rwrap: seal(kdf(normCode(code), rsalt), key), idle: 15, onSleep: true });
  const old = dataKey; dataKey = key;
  if (sc) save('session-cookies', sc);
  libraryReseal(old);
  resaveAll();
  return { ok: true, code };
}
function lockApp() {
  if (!lockExists() || appLocked || !win) return;
  appLocked = true;
  hidePop(); if (peek) closePeek();
  if (vaultKey) lockVault();
  placeViews();
  send('applock', lockStatus());
}
function finishColdStart() {
  coldLocked = false; dataReady = true;
  loadAll(); I18N.setLang(settings.lang);
  restoreSessionCookies(); applyAutostart();
  if (focusActive()) startFocus(Math.ceil((settings.focus.until - Date.now()) / 60000));
  win.setBackgroundColor(winBg());
  win.webContents.reload(); // the UI starts again with the real data and restores the tabs
}
function lockUnlock(secret, which = 'pw') {
  if (!lockExists()) return { ok: true };
  const m = readLock();
  const left = lockoutLeft(m); if (left) return { ok: false, wait: left };
  let key;
  try { key = unwrapWith(m, which === 'rec' ? normCode(secret) : secret, which); }
  catch { m.fails = (m.fails || 0) + 1; if (m.fails >= 5) m.lockUntil = Date.now() + Math.min(30000 * 2 ** (m.fails - 5), 30 * 60 * 1000); writeLock(m); return { ok: false, wait: lockoutLeft(m), fails: m.fails }; }
  if (m.fails) { m.fails = 0; m.lockUntil = 0; writeLock(m); }
  if (dataKey && !dataKey.equals(key)) return { ok: false };
  dataKey = key;
  appLocked = false;
  if (coldLocked) { finishColdStart(); return { ok: true, cold: true }; }
  applyLayout(true); send('applock', lockStatus());
  if (activeId != null) tabs.get(activeId)?.view.webContents.focus();
  return { ok: true };
}
function lockChange(oldPw, newPw, byRecovery) {
  if (String(newPw || '').length < 6) return { ok: false, err: 'short' };
  const m = readLock();
  if (!byRecovery) { try { unwrapWith(m, oldPw, 'pw'); } catch { return { ok: false, err: 'wrong' }; } }
  if (!dataKey) return { ok: false };
  const salt = crypto.randomBytes(16);
  m.salt = b64(salt); m.wrap = seal(kdf(newPw, salt), dataKey); m.fails = 0; m.lockUntil = 0;
  writeLock(m); return { ok: true };
}
function lockRemove(pw) {
  const m = readLock();
  try { unwrapWith(m, pw, 'pw'); } catch { return { ok: false, err: 'wrong' }; }
  const sc = readStoreRaw('session-cookies');
  const old = dataKey; dataKey = null;
  if (sc) save('session-cookies', sc);
  libraryReseal(old);
  resaveAll();
  try { fs.unlinkSync(LOCKF()); } catch {}
  if (old) old.fill(0);
  return { ok: true };
}
// while locked only these UI channels work, everything else is ignored
const LOCK_OK = new Set(['init', 'ui:ready', 'win', 'win:drag', 'layout', 'applock', 'page:cosm']); // page:cosm is synchronous and must always answer
{
  const h0 = ipcMain.handle.bind(ipcMain), o0 = ipcMain.on.bind(ipcMain), r0 = ipcMain.removeHandler.bind(ipcMain);
  const ghost = new Set();
  ipcMain.handle = (ch, fn) => {
    // the adblocker registers its handlers once per session, which Electron refuses the second time.
    // Keep the first one (it is session independent) so private and container tabs get blocking too.
    if (String(ch).startsWith('@ghostery/')) { if (ghost.has(ch)) return; ghost.add(ch); }
    return h0(ch, (e, ...a) => (appLocked && !LOCK_OK.has(ch) ? null : fn(e, ...a)));
  };
  ipcMain.removeHandler = (ch) => { if (!String(ch).startsWith('@ghostery/')) r0(ch); };
  ipcMain.on = (ch, fn) => o0(ch, (e, ...a) => { if (!(appLocked && !LOCK_OK.has(ch))) fn(e, ...a); });
}
function setupLockIpc() {
  const isUI = (e) => win && e.sender === win.webContents;
  ipcMain.handle('applock', (e, a, arg) => {
    if (!isUI(e)) return null;
    switch (a) {
      case 'status': return lockStatus();
      case 'unlock': return lockUnlock(arg, 'pw');
      case 'recover': {
        const r = lockUnlock(arg && arg.code, 'rec');
        if (r.ok && arg.pw) { const c = lockChange(null, arg.pw, true); if (!c.ok) return Object.assign(r, { pwErr: c.err }); }
        return r;
      }
      case 'lock': lockApp(); return lockStatus();
    }
    if (appLocked) return null; // changing anything needs an unlocked browser
    switch (a) {
      case 'setup': return lockSetup(arg);
      case 'change': return lockChange(arg.old, arg.pw);
      case 'remove': return lockRemove(arg);
      case 'newCode': {
        const m = readLock(); try { unwrapWith(m, arg, 'pw'); } catch { return { ok: false, err: 'wrong' }; }
        const code = newRecoveryCode(), rsalt = crypto.randomBytes(16);
        m.rsalt = b64(rsalt); m.rwrap = seal(kdf(normCode(code), rsalt), dataKey); writeLock(m); return { ok: true, code };
      }
      case 'config': {
        const m = readLock();
        if (arg.idle != null) m.idle = [0, 5, 15, 30, 60].includes(+arg.idle) ? +arg.idle : 15;
        if (arg.onSleep != null) m.onSleep = !!arg.onSleep;
        writeLock(m); return lockStatus();
      }
    }
    return null;
  });
  // lock after inactivity (no mouse or keyboard input on the whole PC)
  setInterval(() => {
    if (appLocked || !lockExists()) return;
    let m; try { m = readLock(); } catch { return; }
    if (m.idle > 0 && powerMonitor.getSystemIdleTime() >= m.idle * 60) lockApp();
  }, 15000);
  const sleepLock = () => { if (!lockExists()) return; try { if (readLock().onSleep !== false) lockApp(); } catch {} };
  powerMonitor.on('lock-screen', sleepLock);
  powerMonitor.on('suspend', sleepLock);
}

/* ---------- app lifecycle ---------- */
app.on('second-instance', (e, argv) => {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.focus();
  if (appLocked) return;
  const u = argv.slice(1).find(a => /^https?:\/\//i.test(a)) || argv.slice(1).find(a => /\.html?$/i.test(a) && fs.existsSync(a));
  if (u) createTab(/^https?:/i.test(u) ? u : pathToFileURL(u).toString());
});

app.whenReady().then(() => {
  coldLocked = appLocked = lockExists();
  dataReady = !coldLocked;
  loadAll(coldLocked);
  I18N.setLang(settings.lang);
  protocol.handle('app', appProtocol);
  setupSession(session.defaultSession);
  if (!coldLocked) { restoreSessionCookies(); applyAutostart(); }
  powerMonitor.on('lock-screen', () => { if (settings.lockOnSleep && vaultKey) lockVault(); });
  powerMonitor.on('suspend', () => { if (settings.lockOnSleep && vaultKey) lockVault(); });
  Menu.setApplicationMenu(null);
  setupIpc();
  setupFeatureIpc();
  setupFeature2Ipc();
  setupFeature3Ipc();
  setupLockIpc();
  setupFeature4Ipc();
  initDownloads();
  createWindow();
  initAdblock();
  setInterval(trackTime, 5000);
  setInterval(archiveOldTabs, 60 * 60000); setTimeout(archiveOldTabs, 60000);
  setInterval(runWatches, 5 * 60000); setTimeout(runWatches, 30000);
  setInterval(() => { if (statsDirty) saveStats(); }, 5 * 60000);
  setTimeout(() => checkForUpdate(false), 15000);
  if (!coldLocked && focusActive()) startFocus(Math.ceil((settings.focus.until - Date.now()) / 60000));
  setInterval(() => { if (activeId != null && tabs.get(activeId)) send('blocked', { total: stats.blocked, tab: tabs.get(activeId).blocked }); }, 4000);
  // put tabs to sleep that were not used for 20 minutes (frees their memory, reloads on click)
  setInterval(() => {
    if (!settings.tabSleep) return;
    const now = Date.now();
    for (const [id, t] of tabs) {
      if (id === activeId || t.sleeping) continue;
      const wc = t.view.webContents;
      const url = wc.getURL();
      if (!url || url.startsWith('app:') || wc.isCurrentlyAudible() || wc.isLoading()) continue;
      if (now - (t.lastActive || now) < 20 * 60 * 1000) continue;
      t.sleeping = { url, title: wc.getTitle() || url, favicon: t.favicon };
      wc.loadURL('about:blank');
      pushTab(id);
    }
  }, 60 * 1000);
});
let quitting = false;
app.on('window-all-closed', async () => {
  if (!quitting) {
    quitting = true;
    await saveSessionCookies();
    if (settings.clearCookiesOnExit) { try { await session.defaultSession.clearStorageData({ storages: ['cookies', 'localstorage', 'indexdb', 'cachestorage', 'serviceworkers'] }); } catch {} }
    try { await session.defaultSession.cookies.flushStore(); } catch {}
  }
  app.quit();
});
