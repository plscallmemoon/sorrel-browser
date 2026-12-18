// Runs in every tab. Only exposes an API on internal app:// pages.
const { contextBridge, ipcRenderer, webUtils, webFrame } = require('electron');

// Ad block rules for embedded frames (video players etc.). The adblocker only handles the top frame, so frames ask
// here synchronously at document start, before the frame's own scripts run (like uBlock's scriptlets).
if (/^https?:$/.test(location.protocol) && window !== window.top) {
  try {
    const r = ipcRenderer.sendSync('page:cosm', location.href);
    if (r) {
      if (r.styles) webFrame.insertCSS(r.styles, { cssOrigin: 'user' });
      for (const sc of r.scripts || []) webFrame.executeJavaScript(sc).catch(() => {});
    }
  } catch {}
}

if (location.protocol === 'app:' && location.host === 'newtab') {
  // drop files or links on the start page to open them
  if (/^\/(newtab\.html)?$/.test(location.pathname)) {
    window.addEventListener('dragover', (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; document.documentElement.classList.add('dropping'); });
    window.addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.documentElement.classList.remove('dropping'); });
    window.addEventListener('drop', (e) => {
      e.preventDefault(); document.documentElement.classList.remove('dropping');
      const paths = [...(e.dataTransfer.files || [])].map(f => { try { return webUtils.getPathForFile(f); } catch { return ''; } }).filter(Boolean);
      const urls = (e.dataTransfer.getData('text/uri-list') || '').split(/\r?\n/).filter(u => u && !u.startsWith('#'));
      ipcRenderer.send('page:files', paths, paths.length ? [] : urls);
    });
  }
  contextBridge.exposeInMainWorld('home', {
    data: () => ipcRenderer.invoke('newtab', 'data'),
    search: (q) => ipcRenderer.invoke('newtab', 'search', q),
    removeBookmark: (id) => ipcRenderer.invoke('bm', 'remove', [id]),
    onRefresh: (fn) => ipcRenderer.on('page:refresh', (e, d) => fn(d)),
    reader: (k) => ipcRenderer.invoke('page', 'reader', k),
    focus: () => ipcRenderer.invoke('page', 'focus'),
    focusStop: () => ipcRenderer.invoke('page', 'focusStop')
  });
} else if (/^https?:$/.test(location.protocol) && window === window.top) {
  // password capture on form submit (top frame only, never from embedded frames)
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

  // remember real link clicks, so the popup blocker can tell them apart from scripted popups
  const noteLink = (e) => { const a = e.target && e.target.closest && e.target.closest('a[href]'); if (a && /^https?:/i.test(a.href)) ipcRenderer.send('page:link', a.href); };
  window.addEventListener('pointerdown', noteLink, true);
  window.addEventListener('keydown', (e) => { if (e.key === 'Enter') noteLink(e); }, true);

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


// ---- liquid scrollbar on web pages (drawn in a closed shadow root, so the page cannot style or read it) ----
if (/^https?:$/.test(location.protocol)) {
  // Liquid scrollbar: the thumb follows the scroll position on a spring (a little delay and overshoot),
  // stretches while it moves fast and wobbles like jelly when you hit the top or bottom.
  // It only animates while something moves, so it costs nothing when idle.
  function liquidScroll(sc, host, thumb, opt) {
    opt = opt || {};
    const reduce = () => !!(opt.reduce && opt.reduce());
    let y = 0, v = 0, w = 0, wv = 0, target = 0, maxY = 0, th = 0, raf = 0, hideT = 0, dragging = null, visible = false, ok = false;
    const G = 4; // gap at the ends
    const metrics = () => {
      const ch = opt.clientH ? opt.clientH() : sc.clientHeight, sh = sc.scrollHeight;
      const st = opt.scrollTop ? opt.scrollTop() : sc.scrollTop;
      const track = Math.max(0, ch - G * 2);
      ok = sh > ch + 2 && track > 40;
      th = Math.max(30, Math.min(track, track * ch / sh));
      maxY = Math.max(0, track - th);
      target = G + (sh - ch > 0 ? Math.min(1, Math.max(0, st / (sh - ch))) : 0) * maxY;
      thumb.style.height = th + 'px';
      if (opt.place) opt.place();
    };
    const render = () => {
      const s = 1 + Math.min(Math.abs(v) / 55, 0.5) + w;        // stretch along the motion, jelly on top
      const sx = 1 / Math.sqrt(Math.max(0.5, s));                 // keep the volume, gets thinner when stretched
      thumb.style.transformOrigin = (v > 0.2 || w < 0 && y > maxY / 2) ? '50% 100%' : '50% 0%';
      thumb.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${sx.toFixed(3)}, ${s.toFixed(3)})`;
    };
    const tick = () => {
      raf = 0;
      if (reduce()) { y = target; v = 0; w = 0; wv = 0; render(); return; }
      const k = dragging ? 0.45 : 0.14, d = dragging ? 0.55 : 0.76;
      v = (v + (target - y) * k) * d; y += v;
      wv = (wv - w * 0.22) * 0.8; w += wv;                       // jelly spring
      render();
      if (Math.abs(target - y) > 0.2 || Math.abs(v) > 0.05 || Math.abs(w) > 0.002 || Math.abs(wv) > 0.002) raf = requestAnimationFrame(tick);
      else { y = target; v = 0; w = 0; wv = 0; render(); }
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
    const show = () => {
      if (!ok) { host.classList.remove('lq-on'); return; }
      if (!visible) { visible = true; host.classList.add('lq-on'); }
      clearTimeout(hideT);
      hideT = setTimeout(() => { if (!dragging && !host.matches(':hover')) { visible = false; host.classList.remove('lq-on'); } }, 1100);
    };
    const onScroll = () => { metrics(); show(); kick(); };
    (opt.scrollTarget || sc).addEventListener('scroll', onScroll, { passive: true });
    (opt.wheelTarget || sc).addEventListener('wheel', (e) => {
      const ch = opt.clientH ? opt.clientH() : sc.clientHeight, st = opt.scrollTop ? opt.scrollTop() : sc.scrollTop;
      const atTop = st <= 0 && e.deltaY < 0, atBot = st + ch >= sc.scrollHeight - 1 && e.deltaY > 0;
      if (!(atTop || atBot) || !ok) return;
      metrics();
      wv -= Math.min(Math.abs(e.deltaY) / 900, 0.12);             // squash against the end, then wobble back
      v += (atTop ? -1 : 1) * Math.min(Math.abs(e.deltaY) / 30, 6);
      show(); kick();
    }, { passive: true });
    thumb.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault(); e.stopPropagation();
      metrics();
      dragging = { y0: e.clientY, st0: opt.scrollTop ? opt.scrollTop() : sc.scrollTop };
      thumb.setPointerCapture(e.pointerId); host.classList.add('lq-drag'); show();
    });
    thumb.addEventListener('pointermove', (e) => {
      if (!dragging || !maxY) return;
      const ch = opt.clientH ? opt.clientH() : sc.clientHeight;
      const top = dragging.st0 + (e.clientY - dragging.y0) * (sc.scrollHeight - ch) / maxY;
      if (opt.scrollTo) opt.scrollTo(top); else sc.scrollTop = top;
    });
    const end = () => { if (!dragging) return; dragging = null; host.classList.remove('lq-drag'); wv += 0.06; kick(); show(); };
    thumb.addEventListener('pointerup', end); thumb.addEventListener('pointercancel', end);
    host.addEventListener('pointerenter', () => { metrics(); show(); });
    host.addEventListener('pointerleave', show);
    metrics(); y = target; render();
    return { refresh: () => { metrics(); kick(); }, show };
  }
  let lqDone = false;
  ipcRenderer.on('page:liquid', (e, o) => {
    if (lqDone || window.top !== window) return; lqDone = true;
    const make = () => {
      const sc = document.scrollingElement || document.documentElement;
      const box = document.createElement('div');
      Object.assign(box.style, { position: 'fixed', top: '0', right: '0', bottom: '0', width: '14px', zIndex: '2147483646', pointerEvents: 'none' });
      const root = box.attachShadow({ mode: 'closed' });
      const st = document.createElement('style');
      st.textContent = `.lq{position:absolute;top:0;right:1px;bottom:0;width:13px;opacity:0;transition:opacity .35s cubic-bezier(.22,1,.36,1)}
.lq.lq-on,.lq.lq-drag{opacity:1}
.t{position:absolute;top:0;right:3px;width:6px;border-radius:99px;pointer-events:auto;cursor:grab;will-change:transform;
background:linear-gradient(180deg,color-mix(in srgb,${o.color} 88%,#fff),${o.color} 45%,color-mix(in srgb,${o.color} 78%,#000));
box-shadow:0 0 10px -1px color-mix(in srgb,${o.color} 60%,transparent),inset 1px 1px 0 rgba(255,255,255,.4),0 0 0 1px rgba(0,0,0,.12);
transition:width .25s cubic-bezier(.34,1.56,.64,1),right .25s cubic-bezier(.34,1.56,.64,1)}
.lq:hover .t,.lq.lq-drag .t{width:9px;right:2px}.lq.lq-drag .t{cursor:grabbing}
@media print{.lq{display:none}}`;
      const rail = document.createElement('div'); rail.className = 'lq';
      const thumb = document.createElement('div'); thumb.className = 't';
      rail.append(thumb); root.append(st, rail);
      document.documentElement.append(box);
      const c = liquidScroll(sc, rail, thumb, {
        reduce: () => !!o.reduce, scrollTarget: window, wheelTarget: window,
        clientH: () => window.innerHeight, scrollTop: () => sc.scrollTop, scrollTo: (top) => window.scrollTo(window.scrollX, top)
      });
      // show it when the mouse comes close to the right edge
      window.addEventListener('mousemove', (ev) => { if (ev.clientX > window.innerWidth - 24) c.show(); }, { passive: true });
      document.addEventListener('fullscreenchange', () => { box.style.display = document.fullscreenElement ? 'none' : ''; });
      const ro = new ResizeObserver(() => c.refresh()); ro.observe(document.documentElement); if (document.body) ro.observe(document.body);
      // pages that rebuild <html> children should not lose the bar
      setInterval(() => { if (!box.isConnected) document.documentElement.append(box); }, 2000);
    };
    if (document.documentElement) make(); else document.addEventListener('DOMContentLoaded', make, { once: true });
  });
}
