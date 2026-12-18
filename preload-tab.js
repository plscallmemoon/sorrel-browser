// Runs in every tab. Only exposes an API on internal app:// pages.
const { contextBridge, ipcRenderer } = require('electron');

if (location.protocol === 'app:') {
  contextBridge.exposeInMainWorld('home', {
    data: () => ipcRenderer.invoke('newtab', 'data'),
    search: (q) => ipcRenderer.invoke('newtab', 'search', q),
    removeBookmark: (id) => ipcRenderer.invoke('bm', 'remove', [id]),
    onRefresh: (fn) => ipcRenderer.on('page:refresh', (e, d) => fn(d)),
    reader: (k) => ipcRenderer.invoke('page', 'reader', k),
    focus: () => ipcRenderer.invoke('page', 'focus'),
    focusStop: () => ipcRenderer.invoke('page', 'focusStop')
  });
} else if (/^https?:$/.test(location.protocol)) {
  // password capture on form submit
  const userFor = (pw) => {
    const scope = pw.form || document;
    const inputs = [...scope.querySelectorAll('input')].filter(i => /^(text|email|tel|)$/.test(i.type) && i.offsetParent !== null);
    let best = null;
    for (const i of inputs) {
      if (i.compareDocumentPosition(pw) & Node.DOCUMENT_POSITION_FOLLOWING) best = i;
    }
    best = best || scope.querySelector('input[autocomplete="username"], input[type="email"]');
    return best ? best.value : '';
  };
  let lastSent = '';
  const grab = (root) => {
    const pw = [...(root || document).querySelectorAll('input[type="password"]')].find(p => p.value);
    if (!pw) return;
    const user = userFor(pw);
    const key = user + '\u0000' + pw.value;
    if (key === lastSent) return;
    lastSent = key;
    ipcRenderer.send('page:cred', { user, pass: pw.value });
  };
  window.addEventListener('submit', (e) => grab(e.target), true);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target && e.target.type === 'password') grab(e.target.form || document);
  }, true);
  window.addEventListener('click', (e) => {
    const b = e.target && e.target.closest && e.target.closest('button, input[type="submit"], [role="button"]');
    if (b) setTimeout(() => grab(b.form || document), 0);
  }, true);

  // autofill from the vault
  const setVal = (el, v) => {
    const proto = Object.getPrototypeOf(el);
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    setter ? setter.call(el, v) : (el.value = v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  };
  ipcRenderer.on('page:fill', (e, c) => {
    const pw = [...document.querySelectorAll('input[type="password"]')].find(p => p.offsetParent !== null) || document.querySelector('input[type="password"]');
    let userEl = null;
    if (pw) {
      const scope = pw.form || document;
      for (const i of scope.querySelectorAll('input')) {
        if (/^(text|email|tel|)$/.test(i.type) && i.offsetParent !== null && (i.compareDocumentPosition(pw) & Node.DOCUMENT_POSITION_FOLLOWING)) userEl = i;
      }
    } else {
      userEl = document.querySelector('input[autocomplete="username"], input[type="email"], input[name*="user" i], input[name*="login" i]');
    }
    if (userEl && c.user) setVal(userEl, c.user);
    if (pw) { setVal(pw, c.pass); pw.focus(); }
    lastSent = (c.user || '') + '\u0000' + c.pass;
  });
}

// ---- media controls (volume per tab, playback speed) and link preview ----
if (/^https?:$/.test(location.protocol)) {
  let vol = 1, speed = 1;
  const applyEl = (el) => {
    if (!(el instanceof HTMLMediaElement)) return;
    // remember the volume the page wants, multiply with the tab volume
    if (el.__pawBase == null) el.__pawBase = el.volume;
    el.__pawSet = true; el.volume = Math.max(0, Math.min(1, el.__pawBase * vol)); el.__pawSet = false;
    if (el.tagName === 'VIDEO' && speed !== 1 && Math.abs(el.playbackRate - speed) > 0.01) el.playbackRate = speed;
  };
  const applyAll = () => document.querySelectorAll('video, audio').forEach(applyEl);
  document.addEventListener('volumechange', (e) => {
    const el = e.target; if (!(el instanceof HTMLMediaElement) || el.__pawSet) return;
    el.__pawBase = vol > 0 ? Math.min(1, el.volume / vol) : el.volume; // the page changed its own volume
    if (vol !== 1) applyEl(el);
  }, true);
  for (const ev of ['play', 'loadedmetadata', 'ratechange']) document.addEventListener(ev, (e) => { if (ev !== 'ratechange' || speed !== 1) applyEl(e.target); }, true);
  ipcRenderer.on('page:media', (e, m) => { if (m.volume != null) vol = m.volume; if (m.speed != null) speed = m.speed; applyAll(); });

  // Shift + click on a link opens a floating preview instead of a new window
  window.addEventListener('click', (e) => {
    if (!e.shiftKey || e.button !== 0 || e.ctrlKey || e.altKey) return;
    const a = e.target && e.target.closest && e.target.closest('a[href]');
    if (!a || !/^https?:/i.test(a.href)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    ipcRenderer.send('page:peek', a.href);
  }, true);
}

// ---- colour picker: a transparent layer over the page, the colour comes from a screenshot in the main process ----
if (/^https?:$/.test(location.protocol)) {
  ipcRenderer.on('page:pick', (e, opts) => {
    if (document.getElementById('__sorrel_pick')) return;
    const mk = (tag, st) => { const el = document.createElement(tag); Object.assign(el.style, st); return el; };
    const ov = mk('div', { position: 'fixed', inset: '0', zIndex: '2147483647', cursor: 'crosshair', background: 'transparent' });
    ov.id = '__sorrel_pick';
    const tip = mk('div', { position: 'fixed', left: '-999px', top: '-999px', display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 10px 6px 6px', borderRadius: '10px', background: 'rgba(20,22,24,.92)', color: '#fff', font: '600 12px/1 ui-monospace,Consolas,monospace', boxShadow: '0 6px 20px rgba(0,0,0,.35)', pointerEvents: 'none', letterSpacing: '.03em' });
    const sw = mk('span', { width: '22px', height: '22px', borderRadius: '7px', border: '2px solid rgba(255,255,255,.85)', background: '#000' });
    const tx = mk('span', {});
    const hint = mk('div', { position: 'fixed', left: '50%', top: '14px', transform: 'translateX(-50%)', padding: '7px 12px', borderRadius: '9px', background: 'rgba(20,22,24,.88)', color: '#fff', font: '500 12px system-ui,sans-serif', pointerEvents: 'none' });
    hint.textContent = (opts && opts.labels && opts.labels.hint) || 'Esc';
    tip.append(sw, tx); ov.append(hint, tip);
    (document.body || document.documentElement).append(ov);
    let busy = false, queued = null, last = null;
    const at = (x, y) => ipcRenderer.invoke('page:pickAt', { x, y, vw: innerWidth, vh: innerHeight });
    const ask = async (x, y) => {
      if (busy) { queued = [x, y]; return; }
      busy = true;
      try { const c = await at(x, y); if (c) { last = c; sw.style.background = c; tx.textContent = c; } } catch {}
      busy = false;
      if (queued) { const q = queued; queued = null; ask(q[0], q[1]); }
    };
    const done = (c) => { ov.remove(); removeEventListener('keydown', key, true); ipcRenderer.send('page:pickDone', c); };
    const key = (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); done(null); } };
    addEventListener('keydown', key, true);
    ov.addEventListener('mousemove', (ev) => {
      tip.style.left = Math.min(ev.clientX + 18, innerWidth - 130) + 'px';
      tip.style.top = Math.min(ev.clientY + 18, innerHeight - 44) + 'px';
      ask(ev.clientX, ev.clientY);
    });
    ov.addEventListener('mousedown', (ev) => { ev.preventDefault(); ev.stopPropagation(); }, true);
    ov.addEventListener('click', async (ev) => {
      ev.preventDefault(); ev.stopPropagation();
      let c = last; try { c = (await at(ev.clientX, ev.clientY)) || last; } catch {}
      done(c);
    }, true);
    ov.addEventListener('contextmenu', (ev) => { ev.preventDefault(); ev.stopPropagation(); done(null); }, true);
  });
}
