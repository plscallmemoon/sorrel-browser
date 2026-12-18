const {
  app, BrowserWindow, WebContentsView, ipcMain, session, protocol, net,
  shell, safeStorage, Menu, clipboard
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
const pubSettings = () => ({ homepage: settings.homepage, startup: settings.startup, theme: settings.theme, adblock: settings.adblock, accent: settings.accent, tint: settings.tint, search: settings.search, lang: settings.lang, reduceMotion: settings.reduceMotion, tabSleep: settings.tabSleep, engines: Object.fromEntries(Object.entries(ENGINES).map(([k, v]) => [k, v.name])) });
const TOP = 88;          // titlebar + toolbar height in the UI
const M = 8;             // margin around the page card
const RADIUS = 12;

/* ---------- encrypted local storage (Windows DPAPI via safeStorage) ---------- */
function load(name, def) {
  try {
    const buf = fs.readFileSync(P(name + '.dat'));
    const txt = safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(buf) : buf.toString('utf8');
    return Object.assign(Array.isArray(def) ? [] : {}, def, JSON.parse(txt));
  } catch { return def; }
}
function save(name, obj) {
  try {
    const txt = JSON.stringify(obj);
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
function loadAll() {
  settings = load('settings', {
    homepage: NEWTAB, startup: 'home', theme: 'dark', adblock: true,
    accent: BRAND.accent, tint: true, search: BRAND.search, lang: 'en', reduceMotion: false, tabSleep: true,
    bounds: { width: 1320, height: 840 }, lastTabs: []
  });
  bookmarks = load('bookmarks', []);
  history = load('history', []);
  stats = load('stats', { blocked: 0 });
  downloadsList = load('downloads', []);
  if (!Array.isArray(bookmarks)) bookmarks = [];
  if (!Array.isArray(history)) history = [];
  if (!Array.isArray(downloadsList)) downloadsList = [];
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
  win.once('ready-to-show', () => { win.show(); if (b.maximized) win.maximize(); });
  win.on('resize', () => { applyLayout(true); });
  const sendState = () => send('win:state', { maximized: win.isMaximized(), fullscreen: win.isFullScreen() });
  win.on('maximize', sendState); win.on('unmaximize', sendState);
  win.on('enter-full-screen', () => { sendState(); applyLayout(true); });
  win.on('leave-full-screen', () => { sendState(); applyLayout(true); });
  win.on('close', () => {
    settings.bounds = Object.assign({}, win.getNormalBounds(), { maximized: win.isMaximized() });
    settings.lastTabs = orderedTabs().map(id => tabs.get(id).sleeping?.url || tabs.get(id).view.webContents.getURL()).filter(u => u && !u.includes('error.html'));
    save('settings', settings); save('history', history.slice(0, 5000)); save('bookmarks', bookmarks);
    save('stats', stats); save('downloads', downloadsList.slice(0, 300));
  });
  win.on('closed', () => { win = null; });
}

let tabOrder = [];
function orderedTabs() { return tabOrder.filter(id => tabs.has(id)); }

/* ---------- layout of the page card ---------- */
let anim = null;
function targetBounds() {
  const [w, h] = win.getContentSize();
  if (htmlFullscreen) return { x: 0, y: 0, width: w, height: h };
  const top = TOP + layout.infobar;
  return {
    x: M, y: top,
    width: Math.max(100, w - M * 2 - curPanel),
    height: Math.max(100, h - top - M)
  };
}
function applyLayout(instant) {
  if (!win) return;
  const t = tabs.get(activeId);
  if (!t) return;
  const target = layout.panel;
  clearInterval(anim);
  if (instant || curPanel === target) {
    curPanel = target;
    t.view.setBounds(targetBounds());
    t.view.setBorderRadius(htmlFullscreen ? 0 : RADIUS);
    return;
  }
  const from = curPanel, start = Date.now(), dur = 240;
  anim = setInterval(() => {
    const k = Math.min(1, (Date.now() - start) / dur);
    const e = 1 - Math.pow(1 - k, 3);
    curPanel = Math.round(from + (target - from) * e);
    const tt = tabs.get(activeId);
    if (tt) tt.view.setBounds(targetBounds());
    if (k >= 1) clearInterval(anim);
  }, 12);
}

/* ---------- url helpers ---------- */
function toUrl(input) {
  let s = String(input || '').trim();
  if (!s) return null;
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
  return {
    id, url, title: wc.getTitle() || url, loading: wc.isLoading(),
    canBack: wc.navigationHistory.canGoBack(), canForward: wc.navigationHistory.canGoForward(),
    favicon: t.favicon || null, blocked: t.blocked || 0,
    bookmarked: bookmarks.some(b => b.url === url),
    vaultMatches: vaultMatchCount(url)
  };
}
function pushTab(id, extra) { const i = tabInfo(id); if (i && i.sleeping) delete (extra || {}).progress; if (i) send('tab:update', Object.assign(i, extra || {})); }

function createTab(url, activate = true, afterId = null) {
  const view = new WebContentsView({
    webPreferences: {
      preload: path.join(__dirname, 'preload-tab.js'),
      contextIsolation: true, sandbox: true, spellcheck: false, backgroundThrottling: true
    }
  });
  view.setBackgroundColor(pageBg());
  view.setBorderRadius(RADIUS);
  const wc = view.webContents;
  const id = wc.id;
  tabs.set(id, { view, blocked: 0, favicon: null, lastActive: Date.now(), sleeping: null });
  const pos = afterId != null ? tabOrder.indexOf(afterId) : -1;
  if (pos >= 0) tabOrder.splice(pos + 1, 0, id); else tabOrder.push(id);

  wc.setWindowOpenHandler(({ url: u, disposition }) => {
    if (u && u !== 'about:blank') createTab(u, disposition !== 'background-tab', id);
    return { action: 'deny' };
  });
  wc.on('did-start-loading', () => { tabs.get(id) && (tabs.get(id).blocked = 0); pushTab(id, { progress: 0.12 }); });
  wc.on('did-start-navigation', (e) => { if (e.isMainFrame && !e.isSameDocument) pushTab(id, { progress: 0.25 }); });
  wc.on('did-navigate', (e, u) => { recordHistory(id, u); pushTab(id, { progress: 0.55 }); });
  wc.on('did-navigate-in-page', (e, u, isMain) => { if (isMain) { recordHistory(id, u); pushTab(id); } });
  wc.on('dom-ready', () => pushTab(id, { progress: 0.82 }));
  wc.on('did-stop-loading', () => pushTab(id, { progress: 1 }));
  wc.on('page-title-updated', (e, title) => { updateHistoryTitle(wc.getURL(), title); pushTab(id); });
  wc.on('page-favicon-updated', (e, favs) => {
    const t = tabs.get(id); if (!t) return;
    t.favicon = favs[0] || null; pushTab(id);
    const h0 = history.find(x => x.url === wc.getURL()); if (h0 && t.favicon && /^https:/.test(t.favicon)) { h0.favicon = t.favicon; persistHistory(); }
  });
  wc.on('did-fail-load', (e, code, desc, vurl, isMain) => {
    if (!isMain || code === -3) return;
    wc.loadURL('app://newtab/error.html?u=' + encodeURIComponent(vurl) + '&c=' + encodeURIComponent(desc));
  });
  wc.on('enter-html-full-screen', () => { htmlFullscreen = true; send('fullscreen', true); applyLayout(true); });
  wc.on('leave-html-full-screen', () => { htmlFullscreen = false; send('fullscreen', false); applyLayout(true); });
  wc.on('before-input-event', (e, input) => handleKeys(e, input));
  wc.on('context-menu', (e, p) => pageMenu(id, p));
  wc.on('render-process-gone', () => pushTab(id, { crashed: true }));

  send('tab:created', Object.assign(tabInfo(id) || { id }, { url, index: tabOrder.indexOf(id) }));
  wc.loadURL(toUrl(url) || NEWTAB);
  if (activate || activeId == null) activateTab(id);
  return id;
}

function activateTab(id) {
  const t = tabs.get(id); if (!t || !win) return;
  t.lastActive = Date.now();
  if (t.sleeping) { const sl = t.sleeping; t.sleeping = null; t.view.webContents.loadURL(sl.url); }
  const prevT = tabs.get(activeId); if (prevT) prevT.lastActive = Date.now();
  const prev = tabs.get(activeId);
  activeId = id;
  if (prev && prev !== t) win.contentView.removeChildView(prev.view);
  win.contentView.addChildView(t.view);
  applyLayout(true);
  send('tab:active', id);
  pushTab(id);
  if (t.view.webContents.getURL().startsWith(NEWTAB) || !t.view.webContents.getURL()) send('focus-address');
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
  win && win.contentView.removeChildView(t.view);
  t.view.webContents.close();
  tabs.delete(id);
  tabOrder = tabOrder.filter(x => x !== id);
  send('tab:closed', id);
  if (tabs.size === 0) createTab(settings.homepage || NEWTAB);
}

/* ---------- keyboard shortcuts while a page has focus ---------- */
function handleKeys(e, input) {
  if (input.type !== 'keyDown') return;
  const c = input.control || input.meta, k = input.key.toLowerCase();
  let act = null;
  if (c && k === 't') act = 'newtab';
  else if (c && k === 'w') act = 'closetab';
  else if (c && (k === 'l' || k === 'e')) act = 'address';
  else if (c && k === 'r' || k === 'f5') act = 'reload';
  else if (c && k === 'd') act = 'bookmark';
  else if (c && k === 'h') act = 'history';
  else if (c && k === 'j') act = 'downloads';
  else if (c && k === 'tab') act = input.shift ? 'prevtab' : 'nexttab';
  else if (input.alt && k === 'arrowleft') act = 'back';
  else if (input.alt && k === 'arrowright') act = 'forward';
  else if (k === 'f11') act = 'fullscreen';
  else if (k === 'escape' && htmlFullscreen) { tabs.get(activeId)?.view.webContents.executeJavaScript('document.exitFullscreen&&document.exitFullscreen()').catch(() => {}); return; }
  if (!act) return;
  e.preventDefault();
  if (act === 'address' || act === 'history' || act === 'downloads' || act === 'bookmark') win.webContents.focus();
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
    items.push({ type: 'separator' });
  }
  if (p.selectionText) {
    items.push({ role: 'copy', label: T('Kopieren') });
    items.push({ label: T('Suchen nach „{0}“', p.selectionText.slice(0, 24) + (p.selectionText.length > 24 ? '…' : '')), click: () => createTab(engine().url + encodeURIComponent(p.selectionText), true, id) });
    items.push({ type: 'separator' });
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
    { label: T('Untersuchen'), click: () => wc.inspectElement(p.x, p.y) }
  );
  Menu.buildFromTemplate(items).popup({ window: win });
}

/* ---------- history ---------- */
function recordHistory(id, url) {
  if (!url || url.startsWith('app:') || url.startsWith('about:') || tabs.get(id)?.sleeping) return;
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
async function initAdblock() {
  try {
    const { ElectronBlocker } = require('@ghostery/adblocker-electron');
    const fetch = require('cross-fetch');
    const cache = P('adblock-engine.bin');
    try { if (Date.now() - fs.statSync(cache).mtimeMs > 4 * 864e5) fs.unlinkSync(cache); } catch {}
    blocker = await ElectronBlocker.fromPrebuiltAdsAndTracking(fetch, {
      path: cache, read: fs.promises.readFile, write: fs.promises.writeFile
    });
    blocker.on('request-blocked', (req) => {
      stats.blocked++;
      const t = tabs.get(req.tabId); if (t) t.blocked++;
      if (!blockedFlush) blockedFlush = setTimeout(() => {
        blockedFlush = null; persistStats();
        send('blocked', { total: stats.blocked, tab: tabs.get(activeId)?.blocked || 0 });
      }, 250);
    });
    if (settings.adblock) blocker.enableBlockingInSession(session.defaultSession);
    send('adblock:ready', true);
  } catch (e) {
    console.error('adblock', e);
    setTimeout(initAdblock, 60000);
  }
}
function setAdblock(on) {
  settings.adblock = !!on; persistSettings();
  if (!blocker) return;
  try {
    if (on && !blocker.isBlockingEnabled(session.defaultSession)) blocker.enableBlockingInSession(session.defaultSession);
    if (!on && blocker.isBlockingEnabled(session.defaultSession)) blocker.disableBlockingInSession(session.defaultSession);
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
function initDownloads() {
  session.defaultSession.on('will-download', (e, item) => {
    const id = uid();
    const file = uniquePath(app.getPath('downloads'), item.getFilename() || 'download');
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

/* ---------- password vault: scrypt + AES-256-GCM, key only in RAM ---------- */
const VAULT = () => P('vault.json');
let vaultKey = null, vaultItems = [], vaultTimer = null, pendingCred = null;
const KDF = { N: 1 << 15, r: 8, p: 1, maxmem: 96 * 1024 * 1024 };
function derive(pw, salt) { return crypto.scryptSync(String(pw), salt, 32, KDF); }
function vaultExists() { return fs.existsSync(VAULT()); }
function writeVault() {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', vaultKey, iv);
  const data = Buffer.concat([c.update(JSON.stringify(vaultItems), 'utf8'), c.final()]);
  const meta = JSON.parse(fs.readFileSync(VAULT(), 'utf8'));
  meta.iv = iv.toString('base64'); meta.tag = c.getAuthTag().toString('base64'); meta.data = data.toString('base64');
  fs.writeFileSync(VAULT(), JSON.stringify(meta));
}
function touchVault() {
  clearTimeout(vaultTimer);
  vaultTimer = setTimeout(lockVault, 15 * 60 * 1000);
}
function lockVault() {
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
  const isPawPage = (e) => (e.senderFrame?.url || '').startsWith('app://');

  ipcMain.handle('init', (e) => isUI(e) ? {
    settings: pubSettings(), brand: { name: BRAND.name, footer: BRAND.footer },
    blocked: stats.blocked, maximized: win.isMaximized(), vault: { exists: vaultExists(), unlocked: !!vaultKey },
    downloads: downloadsList.slice(0, 100), platform: process.platform
  } : null);

  ipcMain.on('ui:ready', (e) => {
    if (!isUI(e)) return;
    const restore = settings.startup === 'restore' && settings.lastTabs?.length ? settings.lastTabs : null;
    if (restore) restore.forEach((u, i) => createTab(u, i === 0));
    else createTab(settings.homepage || NEWTAB);
  });

  ipcMain.on('win', (e, a) => {
    if (!isUI(e)) return;
    if (a === 'min') win.minimize();
    else if (a === 'max') win.isMaximized() ? win.unmaximize() : win.maximize();
    else if (a === 'full') win.setFullScreen(!win.isFullScreen());
    else if (a === 'close') win.close();
  });
  ipcMain.on('layout', (e, l) => { if (!isUI(e)) return; layout = Object.assign(layout, l); applyLayout(false); });

  ipcMain.on('tab', (e, a, id, arg) => {
    if (!isUI(e)) return;
    const wc = tabs.get(id ?? activeId)?.view.webContents;
    switch (a) {
      case 'new': createTab(arg || settings.homepage || NEWTAB, true, activeId); break;
      case 'close': closeTab(id); break;
      case 'activate': activateTab(id); break;
      case 'order': tabOrder = arg.filter(x => tabs.has(x)); break;
      case 'go': { const u = toUrl(arg); if (u && wc) { wc.loadURL(u); wc.focus(); } break; }
      case 'back': wc?.navigationHistory.goBack(); break;
      case 'forward': wc?.navigationHistory.goForward(); break;
      case 'reload': wc?.reload(); break;
      case 'stop': wc?.stop(); break;
      case 'home': wc?.loadURL(settings.homepage || NEWTAB); break;
      case 'focus': wc?.focus(); break;
      case 'duplicate': if (wc) createTab(wc.getURL(), true, id); break;
      case 'mute': if (wc) { wc.setAudioMuted(!wc.isAudioMuted()); } break;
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
      for (const t of tabs.values()) t.view.setBackgroundColor(pageBg());
      notifyPages();
    }
    if (key === 'search' && ENGINES[val]) { settings.search = val; notifyPages(); }
    if (key === 'lang' && I18N.LANGS[val]) { settings.lang = val; I18N.setLang(val); notifyPages(); }
    if (key === 'reduceMotion') settings.reduceMotion = !!val;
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
      if (a === 'status') return { exists: vaultExists(), unlocked: !!vaultKey };
      if (a === 'create') {
        if (vaultExists()) return { ok: false, err: 'Tresor existiert schon' };
        if (String(arg).length < 8) return { ok: false, err: 'Mindestens 8 Zeichen' };
        const salt = crypto.randomBytes(16);
        vaultKey = derive(arg, salt); vaultItems = [];
        fs.writeFileSync(VAULT(), JSON.stringify({ v: 1, kdf: 'scrypt', N: KDF.N, r: KDF.r, p: KDF.p, salt: salt.toString('base64') }));
        writeVault(); touchVault(); afterUnlock();
        return { ok: true, items: [] };
      }
      if (a === 'unlock') {
        const meta = JSON.parse(fs.readFileSync(VAULT(), 'utf8'));
        const key = crypto.scryptSync(String(arg), Buffer.from(meta.salt, 'base64'), 32, { N: meta.N, r: meta.r, p: meta.p, maxmem: KDF.maxmem });
        try {
          const d = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(meta.iv, 'base64'));
          d.setAuthTag(Buffer.from(meta.tag, 'base64'));
          const txt = Buffer.concat([d.update(Buffer.from(meta.data, 'base64')), d.final()]).toString('utf8');
          vaultItems = JSON.parse(txt); vaultKey = key;
        } catch { return { ok: false, err: 'Falsches Master Passwort' }; }
        touchVault(); afterUnlock();
        return { ok: true, items: vaultItems.map(publicItem) };
      }
      if (a === 'lock') { lockVault(); return { ok: true }; }
      if (!vaultKey) return { ok: false, err: 'locked' };
      touchVault();
      if (a === 'list') return { ok: true, items: vaultItems.map(publicItem) };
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

/* ---------- app lifecycle ---------- */
app.on('second-instance', (e, argv) => {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.focus();
  const u = argv.find(a => /^https?:\/\//.test(a));
  if (u) createTab(u);
});

app.whenReady().then(() => {
  loadAll();
  I18N.setLang(settings.lang);
  const pagesDir = path.join(__dirname, 'pages');
  protocol.handle('app', (req) => {
    const u = new URL(req.url);
    let rel = decodeURIComponent(u.pathname).replace(/^\/+/, '') || 'newtab.html';
    if (u.host !== 'newtab') return new Response('not found', { status: 404 });
    const file = path.normalize(path.join(pagesDir, rel));
    if (!file.startsWith(pagesDir)) return new Response('no', { status: 403 });
    return net.fetch(pathToFileURL(file).toString());
  });
  Menu.setApplicationMenu(null);
  setupIpc();
  initDownloads();
  createWindow();
  initAdblock();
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
app.on('window-all-closed', () => app.quit());
