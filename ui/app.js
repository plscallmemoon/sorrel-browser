const T = (...a) => I18N.t(...a);
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else if (v != null && v !== false) el.setAttribute(k, v);
  }
  for (const c of kids.flat()) if (c != null) el.append(c.nodeType ? c : document.createTextNode(c));
  return el;
};
const ICON = {
  x: '<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9"/></svg>',
  globe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7.5"/><path d="M4.5 12h15M12 4.5c2.5 2.6 2.5 12.4 0 15M12 4.5c-2.5 2.6-2.5 12.4 0 15"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="11" height="11" rx="2.5"/><path d="M16 8V6.5A1.5 1.5 0 0 0 14.5 5h-8A1.5 1.5 0 0 0 5 6.5v8A1.5 1.5 0 0 0 6.5 16H8"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.5"/></svg>',
  chev: '<svg viewBox="0 0 24 24" class="chev"><path d="M10 7l5 5-5 5"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="5.5"/><path d="M15 15l4.5 4.5"/></svg>',
  key: '<svg viewBox="0 0 24 24"><circle cx="8" cy="12" r="3.5"/><path d="M11.5 12H20M17 12v3M20 12v2.5"/></svg>',
  folder: '<svg viewBox="0 0 24 24"><path d="M4 7.5A1.5 1.5 0 0 1 5.5 6H10l2 2h6.5A1.5 1.5 0 0 1 20 9.5v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M9 6v12M15 6v12"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l10-6.5z"/></svg>',
  open: '<svg viewBox="0 0 24 24"><path d="M14 5h5v5M19 5l-8 8M17 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 4 18.5v-10A1.5 1.5 0 0 1 5.5 7H10"/></svg>',
  dice: '<svg viewBox="0 0 24 24"><rect x="4.5" y="4.5" width="15" height="15" rx="3.5"/><circle cx="9" cy="9" r=".8" fill="currentColor"/><circle cx="15" cy="15" r=".8" fill="currentColor"/><circle cx="12" cy="12" r=".8" fill="currentColor"/></svg>',
  lock: '<svg viewBox="0 0 32 32"><rect x="7" y="14" width="18" height="13" rx="3.5"/><path class="shackle" d="M11 14v-3.5a5 5 0 0 1 10 0V14"/><path d="M16 19.5v2.5"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M5 19l1-4 9.5-9.5a2 2 0 0 1 3 3L9 18z"/></svg>',
  home: '<svg viewBox="0 0 24 24"><path d="M4 11.5L12 5l8 6.5"/><path d="M6.5 10v8.5h11V10"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M12 3.5l7 2.8v5.2c0 4.4-3 7.7-7 9-4-1.3-7-4.6-7-9V6.3z"/></svg>',
  moon: '<svg viewBox="0 0 24 24"><path d="M19 14.5A7.5 7.5 0 1 1 9.5 5a6 6 0 0 0 9.5 9.5z"/></svg>',
  mask: '<svg viewBox="0 0 24 24"><path d="M3.5 9.5c2.5-1.5 5.3-2 8.5-2s6 .5 8.5 2c0 4-1.8 6.5-4.2 6.5-1.6 0-2.6-1.4-4.3-1.4S9.3 16 7.7 16C5.3 16 3.5 13.5 3.5 9.5z"/><circle cx="8.3" cy="11" r="1.3"/><circle cx="15.7" cy="11" r="1.3"/></svg>',
  shieldlock: '<svg viewBox="0 0 24 24"><path d="M12 3.5l7 2.8v5.2c0 4.4-3 7.7-7 9-4-1.3-7-4.6-7-9V6.3z"/><rect x="9" y="11" width="6" height="4.5" rx="1"/><path d="M10.3 11V9.8a1.7 1.7 0 0 1 3.4 0V11"/></svg>',
  monitor: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="11" rx="2"/><path d="M9 19.5h6M12 16v3.5"/></svg>',
  upload: '<svg viewBox="0 0 24 24"><path d="M12 15V5M7.5 9.5L12 5l4.5 4.5M5 19h14"/></svg>',
  target: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="3.5"/></svg>',
  rocket: '<svg viewBox="0 0 24 24"><path d="M6 15l3 3M12 5c3-1.5 6-1 7 0 1 1 1.5 4 0 7l-5.5 5.5-6-6z"/><circle cx="15" cy="9" r="1.5"/></svg>'
};
const ico = (n) => { const t = document.createElement('template'); t.innerHTML = ICON[n]; return t.content.firstChild; };

function relabel() {
  document.documentElement.lang = I18N.getLang();
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = T(el.dataset.t);
  for (const el of document.querySelectorAll('[data-tt]')) el.title = T(el.dataset.tt);
  for (const el of document.querySelectorAll('[data-tp]')) el.placeholder = T(el.dataset.tp);
}
function applyLanguage() {
  I18N.setLang(S.settings.lang || 'en');
  relabel(); setPlaceholder();
  for (const tb of S.tabs.values()) renderTab(tb);
  const cur = S.tabs.get(S.active); if (cur) applyActive(cur);
  for (const p of PANES) { panes[p].innerHTML = ''; delete panes[p].dataset.ready; }
  if (S.panel) openPanel(S.panel); else moveSeg();
  requestAnimationFrame(() => { moveSeg(); updateIndicator(true); });
}
function paint() { Palette.applyPalette(body, S.settings.accent, body.classList.contains('light') ? 'light' : 'dark', S.settings.tint !== false); }
function setPlaceholder() { const n = (S.settings.engines || {})[S.settings.search]; addr.placeholder = n ? T('Mit {0} suchen oder Link eingeben', n) : T('Suchen oder Link eingeben'); }
const CONT_COLORS = { work: '#6FA8DC', private2: '#C27BA0', shop: '#E69138', fun: '#93C47D' };
const S = {
  tabs: new Map(), order: [], active: null, settings: {}, panel: null, blockedTab: 0, blockedTotal: 0,
  downloads: [], vault: { exists: false, unlocked: false, items: [] }, cred: null
};
const body = document.body;
const tabsEl = $('#tabs'), indicator = $('#indicator'), addr = $('#addr'), omni = $('#omni');

/* ---------- helpers ---------- */
const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const isNewtab = (u) => !u || /^app:\/\/newtab\/(newtab\.html)?([?#].*)?$/.test(u);
const fmtBytes = (b) => !b ? '0 B' : b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(0) + ' KB' : b < 1073741824 ? (b / 1048576).toFixed(1) + ' MB' : (b / 1073741824).toFixed(2) + ' GB';
const fmtTime = (ms) => new Date(ms).toLocaleTimeString(I18N.locale(), { hour: '2-digit', minute: '2-digit' });
const dayLabel = (t) => {
  const d = new Date(t), n = new Date(); const a = new Date(d.getFullYear(), d.getMonth(), d.getDate()), b = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  const diff = Math.round((b - a) / 864e5);
  return diff === 0 ? T('Heute') : diff === 1 ? T('Gestern') : d.toLocaleDateString(I18N.locale(), { weekday: 'long', day: 'numeric', month: 'long' });
};
// no third party favicon service: use the icon the page reported, otherwise the first letter
const letterIcon = (u) => h('span', { style: 'font-weight:600;color:var(--accent);font-size:13px' }, (hostOf(u || '')[0] || '•').toUpperCase());
const favImg = (src, fallbackUrl) => {
  if (!src) return letterIcon(fallbackUrl);
  const img = h('img', { src, alt: '' });
  img.onerror = () => img.replaceWith(letterIcon(fallbackUrl));
  return img;
};

/* ---------- FLIP for interruptible layout animations ---------- */
function flip(els, mutate, opts = {}) {
  const first = new Map(els.map(e => [e, e.getBoundingClientRect()]));
  mutate();
  for (const e of els) {
    if (!e.isConnected) continue;
    const a = first.get(e), b = e.getBoundingClientRect();
    const dx = a.left - b.left, dy = a.top - b.top;
    if (!dx && !dy) continue;
    e.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }],
      { duration: opts.duration || 420, easing: opts.easing || 'cubic-bezier(.34,1.4,.64,1)', composite: 'add' });
  }
}

/* ---------- particles ---------- */
function burst(el, n = 14, color) {
  if (body.classList.contains('reduce')) return;
  const r = el.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  for (let i = 0; i < n; i++) {
    const p = h('i'); if (color) { p.style.background = color; p.style.boxShadow = `0 0 8px ${color}`; }
    const a = (Math.PI * 2 * i) / n + Math.random() * .5, d = 18 + Math.random() * 26, s = .4 + Math.random() * .8;
    p.style.left = cx - 3 + 'px'; p.style.top = cy - 3 + 'px';
    $('#particles').append(p);
    p.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) scale(${s})`, opacity: 0 }
    ], { duration: 520 + Math.random() * 300, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => p.remove();
  }
}

/* ---------- odometer ---------- */
function setOdo(el, n) {
  const str = String(n);
  const ds = [...el.children];
  while (ds.length < str.length) {
    const d = h('span', { class: 'd new' }, h('i', {}, ...Array.from({ length: 10 }, (_, k) => h('b', {}, String(k)))));
    el.prepend(d); ds.unshift(d);
  }
  while (ds.length > str.length) ds.shift().remove();
  [...str].forEach((c, i) => { ds[i].firstChild.style.transform = `translateY(${-Number(c) * 18}px)`; });
}

/* ---------- magnetic buttons + spotlight ---------- */
const spot = $('#spot'); let spotRaf = 0, spotX = -600, spotY = -600;
document.addEventListener('pointermove', (e) => {
  if (body.classList.contains('reduce')) return;
  spotX = e.clientY < 92 ? e.clientX : -600; spotY = e.clientY;
  if (!spotRaf) spotRaf = requestAnimationFrame(() => { spotRaf = 0; spot.style.setProperty('--mx', spotX + 'px'); spot.style.setProperty('--my', spotY + 'px'); });
}, { passive: true });
for (const b of $$('.mag')) {
  b.addEventListener('pointermove', (e) => {
    if (body.classList.contains('reduce')) return;
    const r = b.getBoundingClientRect();
    const dx = (e.clientX - r.left - r.width / 2) * .28, dy = (e.clientY - r.top - r.height / 2) * .28;
    b.style.translate = `${dx}px ${dy}px`;
  });
  b.addEventListener('pointerleave', () => { b.animate([{ translate: b.style.translate || '0 0' }, { translate: '0 0' }], { duration: 500, easing: 'cubic-bezier(.34,1.56,.64,1)' }); b.style.translate = ''; });
}

/* ---------- elastic overscroll ---------- */
function elastic(scroller) {
  liquidBar(scroller);
  let off = 0, t = null;
  scroller.addEventListener('wheel', (e) => {
    const inner = scroller.firstElementChild; if (!inner) return;
    const atTop = scroller.scrollTop <= 0 && e.deltaY < 0;
    const atBot = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1 && e.deltaY > 0;
    if (!atTop && !atBot) return;
    off = Math.max(-70, Math.min(70, off - e.deltaY * .18));
    inner.classList.add('stretch');
    inner.style.transform = `translateY(${off * (1 - Math.abs(off) / 140)}px)`;
    clearTimeout(t);
    t = setTimeout(() => { inner.classList.remove('stretch'); inner.style.transform = ''; off = 0; }, 90);
  }, { passive: true });
}

/* ---------- hold to confirm ---------- */
function holdButton(label, onDone, ms = 1100) {
  const b = h('button', { class: 'btn danger hold' }, h('i', { class: 'hf' }), h('span', {}, label));
  let anim = null;
  const start = (e) => {
    e.preventDefault();
    b.classList.add('holding');
    anim = b.firstChild.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: ms, easing: 'linear', fill: 'forwards' });
    anim.onfinish = () => { b.classList.remove('holding'); b.classList.add('done'); burst(b, 16, 'var(--danger)'); anim.cancel(); setTimeout(() => b.classList.remove('done'), 400); onDone(); };
  };
  const stop = () => {
    if (!anim || anim.playState === 'finished') return;
    b.classList.remove('holding');
    const p = anim.currentTime / ms; anim.cancel();
    b.firstChild.animate([{ transform: `scaleX(${p})` }, { transform: 'scaleX(0)' }], { duration: 300, easing: 'cubic-bezier(.22,1,.36,1)' });
  };
  b.addEventListener('pointerdown', start); b.addEventListener('pointerup', stop); b.addEventListener('pointerleave', stop);
  b.title = T('Gedrückt halten');
  return b;
}

/* ---------- undo toasts ---------- */
function toast(msg, undo, ms = 5000) {
  const ring = `<svg class="cd" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8"/><circle class="cdf" cx="10" cy="10" r="8" style="animation-duration:${ms}ms"/></svg>`;
  const t = h('div', { class: 'toast' }, h('span', { class: 'tmsg' }, msg));
  let done = false;
  const close = () => { if (done) return; done = true; t.classList.add('out'); setTimeout(() => t.remove(), 300); };
  if (undo) {
    t.prepend(h('span', { html: ring, style: 'display:grid' }));
    t.append(h('button', { onclick: () => { close(); undo(); } }, T('Rückgängig')));
  }
  $('#toasts').append(t);
  setTimeout(close, ms);
}

/* ---------- swipe to delete ---------- */
function swipeable(row, onDelete) {
  const rc = row.querySelector('.rc');
  const bg = h('div', { class: 'swipe-bg' }, ico('trash')); row.prepend(bg);
  let sx = 0, sy = 0, dx = 0, mode = null, id = null;
  rc.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; sx = e.clientX; sy = e.clientY; dx = 0; mode = 'wait'; id = e.pointerId; });
  rc.addEventListener('pointermove', (e) => {
    if (!mode || e.pointerId !== id) return;
    const mx = e.clientX - sx, my = e.clientY - sy;
    if (mode === 'wait') {
      if (Math.abs(mx) > 8 && Math.abs(mx) > Math.abs(my)) { mode = 'swipe'; rc.setPointerCapture(id); rc.style.transition = 'none'; }
      else if (Math.abs(my) > 8) { mode = null; return; } else return;
    }
    dx = Math.min(0, mx); const eased = dx < -110 ? -110 + (dx + 110) * .3 : dx;
    rc.style.transform = `translateX(${eased}px)`;
    bg.style.opacity = Math.min(1, -dx / 70);
    row.classList.toggle('armed', dx < -90);
  });
  const end = () => {
    if (mode === 'swipe') {
      rc.style.transition = '';
      row.dataset.swiped = '1'; setTimeout(() => delete row.dataset.swiped, 50);
      if (dx < -90) {
        rc.style.transform = 'translateX(-110%)';
        setTimeout(() => onDelete(), 160);
      } else { rc.style.transform = ''; bg.style.opacity = 0; row.classList.remove('armed'); }
    }
    mode = null;
  };
  rc.addEventListener('pointerup', end); rc.addEventListener('pointercancel', end);
}
function collapse(row) {
  return new Promise(res => {
    const hgt = row.offsetHeight;
    row.animate([{ height: hgt + 'px', opacity: 1 }, { height: '0px', opacity: 0, marginBottom: '0px' }], { duration: 300, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }).onfinish = () => { row.remove(); res(); };
  });
}

/* =====================================================================
   TABS
   ===================================================================== */
function tabEl(id) { return tabsEl.querySelector(`.tab[data-id="${id}"]`); }

function updateIndicator(instant) {
  const el = tabEl(S.active);
  if (!el || el.classList.contains('closing')) { indicator.style.opacity = 0; return; }
  indicator.style.opacity = 1;
  if (instant) indicator.classList.add('instant');
  const x = el.offsetLeft + (parseFloat(el.style.translate) || 0) + 2;
  const tr = new DOMMatrixReadOnly(getComputedStyle(el).transform);
  indicator.style.transform = `translateX(${x + (el.classList.contains('dragging') ? tr.m41 : 0)}px)`;
  indicator.style.width = (el.offsetWidth - 4) + 'px';
  if (instant) requestAnimationFrame(() => indicator.classList.remove('instant'));
}
let indRaf = 0;
function followIndicator(ms = 450) {
  const end = performance.now() + ms; cancelAnimationFrame(indRaf);
  const loop = () => { updateIndicator(true); if (performance.now() < end) indRaf = requestAnimationFrame(loop); };
  loop();
}
let TW = 210;
function tabWidths() {
  const n = $$('.tab', tabsEl).filter(c => !c.classList.contains('closing') && !c.classList.contains('gcollapsed')).length || 1;
  const chips = $$('.gchip', tabsEl).reduce((a, c) => a + c.offsetWidth + 9, 0);
  const avail = $('#tabstrip').clientWidth - 76 - chips;
  TW = Math.max(46, Math.min(210, Math.floor(avail / n)));
  tabsEl.style.setProperty('--tw', TW + 'px');
  for (const el of $$('.tab', tabsEl)) el.classList.toggle('narrow', TW < 92);
  followIndicator(400);
}
let rzRaf = 0;
window.addEventListener('resize', () => { if (!rzRaf) rzRaf = requestAnimationFrame(() => { rzRaf = 0; tabWidths(); }); });
function fitStrip() { tabWidths(); }

function makeTab(t) {
  const el = h('div', { class: 'tab', 'data-id': t.id, title: t.title || '' },
    h('div', { class: 'ti' },
      h('span', { class: 'fav' }, h('span', { class: 'dot' }), h('span', { class: 'spin' })),
      h('span', { class: 'tt' }, T('Neuer Tab')),
      h('span', { class: 'vb' }),
      h('button', { class: 'ta', title: T('Klicken: stumm. Mausrad: Lautstärke'), onpointerdown: (e) => e.stopPropagation(), onwheel: (e) => { e.preventDefault(); window.api.feat2('volume', { id: t.id, delta: e.deltaY < 0 ? 0.1 : -0.1 }); }, onclick: (e) => { e.stopPropagation(); window.api.tab('mute', t.id); }, html: '<svg viewBox="0 0 24 24"><path d="M4.5 9.5h3l4-3.5v12l-4-3.5h-3z"/><path class="wave" d="M15 9.5a3.5 3.5 0 0 1 0 5M17.5 7a7 7 0 0 1 0 10"/><path class="mx" d="M15.5 10l4 4M19.5 10l-4 4"/></svg>' }),
      h('button', { class: 'tx', title: T('Tab schließen (Strg+W)'), onpointerdown: (e) => e.stopPropagation(), onclick: (e) => { e.stopPropagation(); window.api.tab('close', t.id); } }, ico('x'))
    ));
  el.addEventListener('pointerdown', (e) => { if (e.button === 0) tabDrag(e, el); });
  el.addEventListener('auxclick', (e) => { if (e.button === 1) window.api.tab('close', t.id); });
  el.addEventListener('dblclick', () => window.api.tab('duplicate', t.id));
  el.addEventListener('contextmenu', (e) => { e.preventDefault(); tipLeave(); window.api.tab('menu', t.id); });
  el.addEventListener('pointerenter', () => tipEnter(t.id, el));
  el.addEventListener('pointerleave', tipLeave);
  el.addEventListener('pointerdown', tipLeave, true);
  return el;
}

function renderTab(t) {
  const el = tabEl(t.id); if (!el) return;
  const title = isNewtab(t.url) ? T('Neuer Tab') : (t.title || t.url);
  el.querySelector('.tt').textContent = title; el.title = S.settings && S.settings.tabPreview ? '' : title;
  el.classList.toggle('loading', !!t.loading);
  el.classList.toggle('sleeping', !!t.sleeping);
  el.classList.toggle('audible', !!t.audible && !t.muted);
  el.classList.toggle('muted', !!t.muted);
  el.classList.toggle('vol', t.volume != null && t.volume !== 1);
  el.querySelector('.vb').textContent = t.volume != null && t.volume !== 1 ? Math.round(t.volume * 100) + '%' : '';
  el.classList.toggle('split', !!(S.split && S.split.includes(t.id)));
  el.classList.toggle('cont', !!t.container); if (t.container) { el.style.setProperty('--cc', CONT_COLORS[t.container] || 'var(--accent)'); el.title = T('Container: {0}', T('container.' + t.container)) + ' · ' + el.title; }
  el.classList.toggle('priv', !!t.priv);
  if (t.priv && !el.querySelector('.pmask')) el.querySelector('.ti').insertBefore(h('span', { class: 'pmask', title: T('Privater Tab'), html: ICON.mask }), el.querySelector('.tt'));
  const fav = el.querySelector('.fav');
  const cur = fav.querySelector('img, svg:not(.x)');
  if (t.internal) { if (!fav.querySelector('.intl') || fav.querySelector('.intl').dataset.p !== t.internal) { fav.querySelectorAll('img, svg:not(.x), .intl').forEach(x => x.remove()); fav.prepend(h('span', { class: 'intl', 'data-p': t.internal, html: PANEL_ICON(t.internal) })); } }
  else if (isNewtab(t.url)) { fav.querySelectorAll('.intl').forEach(x => x.remove()); if (!fav.querySelector('.own')) { cur && cur.remove(); fav.prepend(h('img', { src: 'logo.png', class: 'own' })); } }
  else if (t.favicon) { fav.querySelectorAll('.intl').forEach(x => x.remove()); if (!cur || cur.getAttribute('src') !== t.favicon) { cur && cur.remove(); fav.prepend(favImg(t.favicon)); } }
  else if (cur && cur.classList.contains('own')) cur.remove();
  if (!t.internal) fav.querySelectorAll('.intl').forEach(x => x.remove());
  fav.querySelector('.dot').style.display = fav.querySelector('img,svg') ? 'none' : '';
}

function addTab(t) {
  if (S.tabs.has(t.id)) return;
  S.tabs.set(t.id, Object.assign({ title: '', url: t.url || '' }, t));
  const el = makeTab(t);
  const idx = t.index ?? S.order.length;
  const ref = $$('.tab', tabsEl)[idx];
  ref ? tabsEl.insertBefore(el, ref) : tabsEl.append(el);
  S.order.splice(idx, 0, t.id);
  renderTab(S.tabs.get(t.id));
  tabWidths();
  el.animate([{ width: '0px', opacity: 0 }, { width: TW + 'px', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' });
  el.querySelector('.ti').animate([{ transform: 'scale(.6)' }, { transform: 'scale(1)' }], { duration: 450, easing: 'cubic-bezier(.34,1.56,.64,1)' });
  followIndicator(420);
}

function removeTab(id) {
  const el = tabEl(id); S.tabs.delete(id); S.order = S.order.filter(x => x !== id);
  if (!el) return;
  el.classList.add('closing'); el.style.pointerEvents = 'none';
  el.animate([{ width: el.offsetWidth + 'px', opacity: 1 }, { width: '0px', opacity: 0, padding: 0 }], { duration: 260, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }).onfinish = () => { el.remove(); updateIndicator(); };
  tabWidths();
  followIndicator(300);
}

function setActive(id) {
  S.active = id;
  for (const el of $$('.tab', tabsEl)) el.classList.toggle('active', +el.dataset.id === id);
  updateIndicator();
  const t = S.tabs.get(id); if (t) { prog = 0; applyActive(t, { progress: t.loading ? .3 : 1 }); }
  const el = tabEl(id); el && el.scrollIntoView({ inline: 'nearest', behavior: 'smooth' });
}

/* drag and drop reorder */
function tabDrag(e, el) {
  const id = +el.dataset.id;
  if (S.active !== id) window.api.tab('activate', id);
  const sx = e.clientX, grab = e.clientX - el.getBoundingClientRect().left;
  let dragging = false;
  const move = (ev) => {
    if (!dragging) {
      if (Math.abs(ev.clientX - sx) < 6) return;
      dragging = true; el.classList.add('dragging'); el.setPointerCapture(e.pointerId);
    }
    const strip = tabsEl.getBoundingClientRect();
    const x = Math.max(0, Math.min(strip.width - el.offsetWidth, ev.clientX - strip.left - grab));
    const sibs = $$('.tab', tabsEl).filter(c => c !== el && !c.classList.contains('closing') && !c.classList.contains('gcollapsed'));
    let target = sibs.findIndex(s => x + el.offsetWidth / 2 < s.offsetLeft + s.offsetWidth / 2);
    const ref = target < 0 ? null : sibs[target];
    const nextTab = (() => { let n = el.nextElementSibling; while (n && !n.classList.contains('tab')) n = n.nextElementSibling; return n; })();
    if (nextTab !== ref || (ref === null && $$('.tab', tabsEl).pop() !== el)) {
      flip(sibs, () => tabsEl.insertBefore(el, ref), { duration: 300 });
    }
    el.style.transform = `translateX(${x - el.offsetLeft}px)`;
    updateIndicator(true);
  };
  const up = () => {
    el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
    if (!dragging) return;
    el.classList.remove('dragging');
    const cur = el.style.transform; el.style.transform = '';
    el.animate([{ transform: cur }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.34,1.56,.64,1)' });
    followIndicator(450);
    S.order = $$('.tab', tabsEl).filter(c => !c.classList.contains('closing')).map(c => +c.dataset.id);
    window.api.tab('order', null, S.order);
  };
  el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}

/* =====================================================================
   TOOLBAR + ADDRESS BAR
   ===================================================================== */
let progTimer = null, prog = 0;
function setProgress(p, loading) {
  const bar = $('#progress i');
  clearInterval(progTimer);
  if (p == null) return;
  if (p >= 1 || !loading) {
    bar.style.transform = 'scaleX(1)'; bar.style.opacity = 0;
    setTimeout(() => { if (!body.classList.contains('loading')) { bar.style.transition = 'none'; bar.style.transform = 'scaleX(0)'; requestAnimationFrame(() => bar.style.transition = ''); } }, 600);
    prog = 0; return;
  }
  prog = Math.max(prog, p);
  bar.style.opacity = 1; bar.style.transform = `scaleX(${prog})`;
  progTimer = setInterval(() => { prog += (0.94 - prog) * .04; bar.style.transform = `scaleX(${prog})`; }, 220);
}

function applyActive(t, extra = {}) {
  syncInternal(t);
  body.classList.toggle('loading', !!t.loading);
  $('#back').disabled = !t.canBack; $('#forward').disabled = !t.canForward;
  if (!(document.hasFocus() && document.activeElement === addr)) setAddr(t.url);
  const sec = $('#secure');
  sec.className = isNewtab(t.url) || t.url.startsWith('app:') ? 's-search' : t.url.startsWith('https:') ? 's-lock' : 's-warn';
  sec.title = sec.className === 's-lock' ? T('Sichere Verbindung') : sec.className === 's-warn' ? T('Nicht sicher') : '';
  $('#star').classList.toggle('on', !!t.bookmarked);
  const zb = $('#zoomBtn'); zb.classList.toggle('show', !!t.zoom && t.zoom !== 100); zb.textContent = (t.zoom || 100) + '%';
  $('#readerBtn').classList.toggle('show', /^https?:/.test(t.url));
  $('#qrBtn').classList.toggle('show', /^https?:/.test(t.url));
  if (S.findOpen && !body.classList.contains('finding')) closeFind();
  $('#star').style.display = t.url.startsWith('app:') ? 'none' : '';
  const k = $('#keyBtn'); const show = t.vaultMatches > 0 || t.vaultMatches === -1 && hasPwField(t);
  k.classList.toggle('show', t.vaultMatches > 0);
  k.querySelector('.kcount').textContent = t.vaultMatches > 1 ? t.vaultMatches : '';
  S.blockedTab = t.blocked || 0; setOdo($('#odo'), S.blockedTab);
  $('#shield').title = T('Adblocker: {0} auf dieser Seite, {1} insgesamt', S.blockedTab, S.blockedTotal.toLocaleString(I18N.locale()));
  if ('progress' in extra) setProgress(extra.progress, t.loading);
}
const hasPwField = () => false;

function setAddr(u) {
  if (isNewtab(u)) addr.value = '';
  else if (u.startsWith('app://newtab/error.html') || u.startsWith('app://newtab/focus.html')) addr.value = decodeURIComponent((u.split('u=')[1] || '').split('&')[0]);
  else if (/^app:\/\/newtab\/panel\.html\?p=/.test(u)) addr.value = (S.brand ? S.brand.id || S.brand.name.toLowerCase() : 'browser') + '://' + u.split('p=')[1];
  else if (u.startsWith('app://newtab/reader.html')) addr.value = decodeURIComponent(u.split('#')[1] || '');
  else addr.value = u;
}

addr.addEventListener('focus', () => { omni.classList.add('focus'); setTimeout(() => addr.select(), 0); });
addr.addEventListener('blur', () => { omni.classList.remove('focus'); const t = S.tabs.get(S.active); if (t) setAddr(t.url); });
let lastTyped = '';
addr.addEventListener('input', async (e) => {
  if (e.inputType && e.inputType.startsWith('delete')) { lastTyped = addr.value; return; }
  const typed = addr.value; lastTyped = typed;
  if (!typed || /\s/.test(typed)) return;
  const s = await window.api.suggest(typed);
  if (!s || addr.value !== typed) return;
  const bare = typed.replace(/^https?:\/\/(www\.)?/i, '').replace(/^www\./i, '');
  if (!s.toLowerCase().startsWith(bare.toLowerCase())) return;
  addr.value = typed + s.slice(bare.length);
  addr.setSelectionRange(typed.length, addr.value.length);
});
addr.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const v = addr.value.trim(); if (!v) return;
    omni.classList.remove('pulse'); void omni.offsetWidth; omni.classList.add('pulse');
    window.api.tab('go', S.active, v); addr.blur();
  } else if (e.key === 'Escape') {
    const t = S.tabs.get(S.active); if (t) setAddr(t.url); addr.blur(); window.api.tab('focus', S.active);
  } else if (e.key === 'Delete' && addr.selectionStart !== addr.selectionEnd && addr.selectionEnd === addr.value.length) {
    e.preventDefault(); addr.value = addr.value.slice(0, addr.selectionStart);
  }
});

$('#back').onclick = () => window.api.tab('back', S.active);
$('#forward').onclick = () => window.api.tab('forward', S.active);
$('#reload').onclick = () => window.api.tab(body.classList.contains('loading') ? 'stop' : 'reload', S.active);
$('#home').onclick = () => window.api.tab('home', S.active);
$('#newTab').onclick = () => window.api.tab('new');
$('#newPriv').onclick = () => window.api.tab('newPrivate');
$('#star').onclick = async () => {
  const r = await window.api.bm('toggle'); if (!r) return;
  $('#star').classList.toggle('on', r.bookmarked);
  if (r.bookmarked) burst($('#star'), 16);
  if (S.panel === 'bookmarks') renderBookmarks(r.list);
};
$('#keyBtn').onclick = () => openPanel('vault');
$('#shield').addEventListener('contextmenu', (e) => { e.preventDefault(); window.api.feat4('shieldMenu'); });
// the shield opens the ad block menu: on or off, pause for this site, strict mode, popups
$('#shield').onclick = () => window.api.feat4('shieldMenu');
$('#themeBtn').onclick = (e) => switchTheme(e);
for (const b of $$('.wb')) b.onclick = () => window.api.win(b.dataset.w);
// dragging the title bar while in fullscreen drops back to a normal window that follows the mouse
$('#titlebar').addEventListener('pointerdown', (e) => {
  if (!body.classList.contains('winfull') || e.button !== 0 || e.target.closest('button, .tab')) return;
  const tb = e.currentTarget, sx = e.screenX, sy = e.screenY;
  let started = false;
  const move = (ev) => {
    if (!started) {
      if (Math.hypot(ev.screenX - sx, ev.screenY - sy) < 6) return;
      started = true; tb.setPointerCapture(e.pointerId);
      window.api.winDrag('start', { sx: ev.screenX, sy: ev.screenY, ratio: e.clientX / window.innerWidth, oy: e.clientY });
    } else window.api.winDrag('move', { sx: ev.screenX, sy: ev.screenY });
  };
  const up = () => { tb.removeEventListener('pointermove', move); tb.removeEventListener('pointerup', up); tb.removeEventListener('pointercancel', up); if (started) window.api.winDrag('end', {}); };
  tb.addEventListener('pointermove', move); tb.addEventListener('pointerup', up); tb.addEventListener('pointercancel', up);
});
for (const b of $$('.pbtn')) b.onclick = () => S.panel === b.dataset.panel ? closePanel() : openPanel(b.dataset.panel);

function switchTheme(e) {
  const next = body.classList.contains('dark') ? 'light' : 'dark';
  const r = $('#themeBtn').getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  const rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const apply = () => {
    body.classList.remove('dark', 'light'); body.classList.add(next);
    S.settings.theme = next; paint();
    if (themeSegs && themeSegs.isConnected) { const bs = $$('button', themeSegs); bs.forEach(b => b.classList.toggle('on', b.dataset.v === next)); const on = $('button.on', themeSegs), si = $('.si', themeSegs); si.style.width = on.offsetWidth + 'px'; si.style.transform = `translateX(${on.offsetLeft - 3}px)`; }
  };
  window.api.settings('theme', next);
  if (!document.startViewTransition) return apply();
  const vt = document.startViewTransition(apply);
  vt.ready.then(() => {
    document.documentElement.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${rad}px at ${x}px ${y}px)`] },
      { duration: 650, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' });
  });
}

/* shortcuts in the UI */
function shortcut(act) {
  if (body.classList.contains('locked')) return;
  const order = S.order;
  switch (act) {
    case 'newtab': window.api.tab('new'); break;
    case 'newprivate': window.api.tab('newPrivate'); break;
    case 'find': openFind(); break;
    case 'findclose': closeFind(); break;
    case 'reader': window.api.tab('reader', S.active); break;
    case 'searchtabs': S.tabQuery = (S.findOpen && findIn.value) || S.tabQuery || ''; openPanel('tabsearch'); break;
    case 'closetab': window.api.tab('close', S.active); break;
    case 'address': addr.focus(); break;
    case 'reload': window.api.tab('reload', S.active); break;
    case 'bookmark': $('#star').click(); break;
    case 'history': openPanel('history'); break;
    case 'downloads': openPanel('downloads'); break;
    case 'back': window.api.tab('back', S.active); break;
    case 'forward': window.api.tab('forward', S.active); break;
    case 'fullscreen': window.api.win('full'); break;
    case 'qr': openQr(); break;
    case 'nexttab': case 'prevtab': {
      const i = order.indexOf(S.active); if (i < 0) break;
      const n = order[(i + (act === 'nexttab' ? 1 : -1) + order.length) % order.length];
      window.api.tab('activate', n); break;
    }
  }
}
document.addEventListener('keydown', (e) => {
  if (body.classList.contains('locked')) return;
  { const xk = uiExtraKey(e); if (xk) { e.preventDefault(); if (xk === 'addr') addr.focus(); else window.api.feat4('act', xk); return; } }
  const c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  let a = null;
  if (c && e.shiftKey && k === 'f') a = 'searchtabs'; else if (c && k === 'f') a = 'find'; else if (e.altKey && k === 'r') a = 'reader'; else if (c && (k === '+' || k === '=')) { e.preventDefault(); return window.api.tab('zoom', S.active, 1); } else if (c && k === '-') { e.preventDefault(); return window.api.tab('zoom', S.active, -1); } else if (c && k === '0') { e.preventDefault(); return window.api.tab('zoom', S.active, 0); } else if (c && e.shiftKey && k === 'n') a = 'newprivate'; else if (c && k === 't') a = 'newtab'; else if (c && k === 'w') a = 'closetab'; else if (c && (k === 'l' || k === 'e')) a = 'address';
  else if ((c && k === 'r') || k === 'f5') a = 'reload'; else if (c && k === 'd') a = 'bookmark'; else if (c && k === 'h') a = 'history';
  else if (c && k === 'j') a = 'downloads'; else if (c && k === 'tab') a = e.shiftKey ? 'prevtab' : 'nexttab'; else if (k === 'f11') a = 'fullscreen';
  else if (e.altKey && k === 'arrowleft') a = 'back'; else if (e.altKey && k === 'arrowright') a = 'forward';
  else if (k === 'escape' && body.classList.contains('winfull') && !S.panel) { window.api.win('full'); return; }
  else if (k === 'escape' && S.panel && document.activeElement !== addr && !body.classList.contains('fullpanel')) { closePanel(); return; }
  if (a) { e.preventDefault(); shortcut(a); }
});

/* =====================================================================
   SIDE PANEL
   ===================================================================== */
const PANES = ['bookmarks', 'history', 'downloads', 'library', 'vault', 'notes', 'stats', 'watch', 'settings', 'tabsearch', 'pwgen'];
const panes = {};
for (const p of PANES) { panes[p] = h('div', { class: 'pane hidden', 'data-p': p }); $('#panes').append(panes[p]); }
for (const b of $$('#seg button')) b.onclick = () => body.classList.contains('fullpanel') ? window.api.tab('go', S.active, 'app://newtab/panel.html?p=' + b.dataset.p) : openPanel(b.dataset.p);
$('#panelClose').onclick = () => closePanel();
$('#panelTab').onclick = () => { const p = S.panel; if (!p || p === 'tabsearch') return; closePanel(); window.api.feat4('internal', p); };

function moveSeg() {
  const b = $(`#seg button[data-p="${S.panel}"]`); const ind = $('#seg .seg-ind'); if (!b) return;
  ind.style.transform = `translateX(${b.offsetLeft}px)`; ind.style.width = b.offsetWidth + 'px';
  for (const x of $$('#seg button')) x.classList.toggle('on', x === b);
  for (const x of $$('.pbtn')) x.classList.toggle('on', x.dataset.panel === S.panel);
}

function openPanel(name) {
  const prev = S.panel; S.panel = name;
  const wasOpen = body.classList.contains('panel-open');
  body.classList.add('panel-open'); syncLayout();
  const from = PANES.indexOf(prev), to = PANES.indexOf(name), dir = to > from ? 1 : -1;
  for (const p of PANES) {
    const el = panes[p];
    if (p === name) {
      el.classList.remove('hidden');
      if (wasOpen && prev && prev !== name) el.animate([{ transform: `translateX(${dir * 60}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' });
    } else if (p === prev && wasOpen && prev !== name) {
      el.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${-dir * 60}px)`, opacity: 0 }], { duration: 300, easing: 'cubic-bezier(.22,1,.36,1)' });
      el.classList.add('hidden');
    } else el.classList.add('hidden');
  }
  moveSeg();
  clearSelection();
  if (name === 'bookmarks') loadBookmarks();
  if (name === 'history') loadHistory();
  if (name === 'downloads') { renderDownloads(); $('#dlBtn').classList.remove('done'); }
  if (name === 'vault') renderVault();
  if (name === 'settings') renderSettings();
  if (name === 'notes') renderNotes();
  if (name === 'watch') renderWatch();
  if (name === 'tabsearch') renderTabSearch();
  if (name === 'stats') renderStats();
  if (name === 'pwgen') renderPwGen();
  if (name === 'library') renderLibrary();
}
function closePanel() {
  S.panel = null; body.classList.remove('panel-open'); syncLayout(); moveSeg(); clearSelection();
  window.api.tab('focus', S.active);
}
function syncLayout() {
  window.api.layout({ panel: body.classList.contains('panel-open') ? 360 : 0, infobar: body.classList.contains('info') ? 56 : 0, strip: body.classList.contains('has-sidebar') ? 48 : 0 });
}

function skeleton(n = 7) {
  return h('div', { class: 'skel-wrap' }, Array.from({ length: n }, (_, i) =>
    h('div', { class: 'skel' }, h('i', { style: 'width:30px;height:30px;border-radius:9px' }),
      h('div', { style: 'flex:1;display:flex;flex-direction:column;gap:6px' },
        h('i', { style: `height:10px;width:${55 + (i * 17) % 35}%` }), h('i', { style: `height:8px;width:${30 + (i * 23) % 30}%` })))));
}
async function withSkeleton(scroller, loader) {
  const inner = scroller.firstElementChild; inner.innerHTML = ''; const sk = skeleton(); inner.append(sk);
  const [data] = await Promise.all([loader(), new Promise(r => setTimeout(r, 260))]);
  sk.classList.add('gone'); await new Promise(r => setTimeout(r, 180));
  return data;
}
function emptyState(title, text) {
  return h('div', { class: 'empty' }, h('img', { src: 'logo.png' }), h('b', {}, title), h('span', {}, text));
}
function stagger(rows) { rows.forEach((r, i) => { r.classList.add('enter'); r.style.animationDelay = Math.min(i, 14) * 22 + 'ms'; }); }

/* ---------- bookmarks ---------- */
let bmSort = 'new', bmList = [], bmQuery = '';
function bookmarksShell() {
  const p = panes.bookmarks; if (p.dataset.ready) return p; p.dataset.ready = 1;
  const q = h('input', { class: 'field', placeholder: T('Lesezeichen durchsuchen') });
  q.oninput = () => { bmQuery = q.value.toLowerCase(); renderBookmarks(bmList, true); };
  p.append(
    h('div', { class: 'pane-head' }, h('div', { class: 'search' }, ico('search'), q)),
    h('div', { class: 'chips' },
      ...[['new', T('Neueste')], ['az', T('A bis Z')], ['host', T('Nach Seite')]].map(([k, l]) =>
        h('button', { class: 'chip' + (k === bmSort ? ' on' : ''), 'data-k': k, onclick: (e) => { bmSort = k; $$('.chip', p).forEach(c => c.classList.toggle('on', c.dataset.k === k)); renderBookmarks(bmList, true); } }, l))),
    h('div', { class: 'scroll' }, h('div', { class: 'inner' })));
  elastic($('.scroll', p));
  return p;
}
async function loadBookmarks() {
  const p = bookmarksShell();
  bmList = await withSkeleton($('.scroll', p), () => window.api.bm('list'));
  renderBookmarks(bmList, false, true);
}
function sortedBm(list) {
  let l = list.filter(b => !bmQuery || b.title.toLowerCase().includes(bmQuery) || b.url.toLowerCase().includes(bmQuery));
  if (bmSort === 'az') l = [...l].sort((a, b) => a.title.localeCompare(b.title, 'de'));
  else if (bmSort === 'host') l = [...l].sort((a, b) => hostOf(a.url).localeCompare(hostOf(b.url)));
  else l = [...l].sort((a, b) => b.time - a.time);
  return l;
}
function bmRow(b) {
  const row = h('div', { class: 'row', 'data-id': b.id },
    h('div', { class: 'rc', onclick: (e) => { if (row.dataset.swiped) return; e.ctrlKey ? window.api.tab('new', null, b.url) : window.api.tab('go', S.active, b.url); }, onauxclick: (e) => e.button === 1 && window.api.tab('new', null, b.url) },
      h('div', { class: 'ricon' }, favImg(b.favicon, b.url)),
      h('div', { class: 'rtext' }, h('div', { class: 'rtitle' }, b.title || hostOf(b.url)), h('div', { class: 'rsub' }, b.url.replace(/^https?:\/\/(www\.)?/, ''))),
      h('div', { class: 'ract' }, h('button', { class: 'mini press', title: T('Entfernen'), onclick: (e) => { e.stopPropagation(); deleteBookmark(b, row); } }, ico('trash')))));
  swipeable(row, () => deleteBookmark(b, row));
  return row;
}
async function deleteBookmark(b, row) {
  await collapse(row);
  bmList = await window.api.bm('remove', [b.id]);
  if (!bmList.length || !sortedBm(bmList).length) renderBookmarks(bmList, true);
  toast(T('Lesezeichen entfernt'), async () => { bmList = await window.api.bm('restore', [b]); renderBookmarks(bmList, true); });
}
function renderBookmarks(list, animateSort, enter) {
  if (!list) return; bmList = list;
  const p = bookmarksShell(); const inner = $('.scroll .inner', p);
  const l = sortedBm(list);
  if (!l.length) { inner.innerHTML = ''; inner.append(emptyState(bmQuery ? T('Nix gefunden') : T('Noch keine Lesezeichen'), bmQuery ? T('Probier einen anderen Suchbegriff') : T('Drück auf den Stern in der Adressleiste oder Strg+D'))); return; }
  const existing = new Map($$('.row', inner).map(r => [r.dataset.id, r]));
  if (animateSort && existing.size && !inner.querySelector('.empty')) {
    const rows = l.map(b => existing.get(b.id) || bmRow(b));
    const old = [...existing.values()];
    flip(old.filter(r => rows.includes(r)), () => { inner.innerHTML = ''; inner.append(...rows); });
    rows.filter(r => !old.includes(r)).forEach(r => r.classList.add('enter'));
  } else {
    inner.innerHTML = ''; const rows = l.map(bmRow); inner.append(...rows); if (enter !== false) stagger(rows);
  }
}

/* ---------- history ---------- */
let histQuery = '', histItems = [];
const selected = new Set();
function historyShell() {
  const p = panes.history; if (p.dataset.ready) return p; p.dataset.ready = 1;
  const q = h('input', { class: 'field', placeholder: T('Verlauf durchsuchen') });
  let t; q.oninput = () => { clearTimeout(t); t = setTimeout(async () => { histQuery = q.value; histItems = await window.api.hist('list', histQuery); renderHistory(); }, 150); };
  p.append(
    h('div', { class: 'pane-head' }, h('div', { class: 'search' }, ico('search'), q)),
    h('div', { class: 'chips', style: 'justify-content:space-between;align-items:center' },
      h('span', { style: 'color:var(--muted);font-size:11.5px' }, T('Tipp: Icon antippen zum Auswählen, nach links wischen zum Löschen')),
    ),
    h('div', { class: 'scroll' }, h('div', { class: 'inner' })),
    h('div', { style: 'padding:8px 12px 12px;display:flex' }, holdButton(T('Gesamten Verlauf löschen (halten)'), clearHistory)));
  $('.chips', p).append();
  elastic($('.scroll', p));
  return p;
}
async function loadHistory() {
  const p = historyShell();
  histItems = await withSkeleton($('.scroll', p), () => window.api.hist('list', histQuery));
  renderHistory(true);
  renderArchive();
}
let archiveOpen = false;
async function renderArchive() {
  const p = panes.history; const inner = $('.scroll .inner', p); if (!inner) return;
  const old = $('.archbox', p); old && old.remove();
  const list = await window.api.feat2('archive'); if (!list || !list.length) return;
  const box = h('div', { class: 'archbox' });
  const head = h('div', { class: 'vsection click', onclick: () => { archiveOpen = !archiveOpen; renderArchive(); } }, h('span', {}, T('Archivierte Tabs') + ' · ' + list.length), h('span', {}, archiveOpen ? '−' : '+'));
  box.append(head);
  if (archiveOpen) for (const it of list.slice(0, 60)) {
    const row = h('div', { class: 'row' }, h('div', { class: 'rc', onclick: async () => { await window.api.feat2('archiveOpen', it.id); renderArchive(); } },
      h('div', { class: 'ricon' }, favImg(it.favicon, it.url)), h('div', { class: 'rtext' }, h('div', { class: 'rtitle' }, it.title), h('div', { class: 'rsub' }, hostOf(it.url) + ' · ' + new Date(it.time).toLocaleDateString(I18N.locale())))));
    swipeable(row, async () => { await collapse(row); await window.api.feat2('archiveDel', [it.id]); toast(T('Eintrag gelöscht'), async () => { await window.api.feat2('archiveRestore', [it]); renderArchive(); }); });
    box.append(row);
  }
  inner.prepend(box);
}
function histRow(it) {
  const row = h('div', { class: 'row', 'data-id': it.id },
    h('div', { class: 'rc', onclick: (e) => {
      if (row.dataset.swiped) return;
      if (selected.size || e.shiftKey) return toggleSel(it.id, row);
      e.ctrlKey ? window.api.tab('new', null, it.url) : window.api.tab('go', S.active, it.url);
    }, onauxclick: (e) => e.button === 1 && window.api.tab('new', null, it.url) },
      h('div', { class: 'ricon', title: T('Auswählen'), onclick: (e) => { e.stopPropagation(); toggleSel(it.id, row); } }, favImg(it.favicon, it.url), h('span', { class: 'chk' }, ico('check'))),
      h('div', { class: 'rtext' }, h('div', { class: 'rtitle' }, it.title || hostOf(it.url)), h('div', { class: 'rsub' }, hostOf(it.url))),
      h('span', { class: 'rtime' }, fmtTime(it.time))));
  if (selected.has(it.id)) row.classList.add('sel');
  swipeable(row, async () => { await collapse(row); const removed = await window.api.hist('remove', [it.id]); histItems = histItems.filter(x => x.id !== it.id); cleanDayLabels(); undoHistory(removed, T('Eintrag gelöscht')); });
  return row;
}
function renderHistory(enter) {
  const inner = $('.scroll .inner', historyShell()); inner.innerHTML = '';
  if (!histItems.length) { inner.append(emptyState(histQuery ? T('Nix gefunden') : T('Verlauf ist leer'), histQuery ? T('Kein Treffer für deine Suche') : T('Hier landet alles, was du besuchst'))); return; }
  let day = null; const rows = [];
  for (const it of histItems) {
    const d = dayLabel(it.time);
    if (d !== day) { day = d; const l = h('div', { class: 'daylabel' }, d); inner.append(l); }
    const r = histRow(it); inner.append(r); rows.push(r);
  }
  if (enter) stagger(rows);
}
function cleanDayLabels() {
  const inner = $('.scroll .inner', panes.history);
  for (const l of $$('.daylabel', inner)) { const n = l.nextElementSibling; if (!n || n.classList.contains('daylabel')) l.remove(); }
  if (!$('.row', inner)) renderHistory();
}
function undoHistory(removed, msg) {
  toast(msg, async () => { await window.api.hist('restore', removed); histItems = await window.api.hist('list', histQuery); renderHistory(true); });
}
async function clearHistory() {
  const all = await window.api.hist('list', '');
  const inner = $('.scroll .inner', panes.history);
  $$('.row', inner).forEach((r, i) => r.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(40px)' }], { duration: 260, delay: Math.min(i, 15) * 18, fill: 'forwards', easing: 'cubic-bezier(.22,1,.36,1)' }));
  await new Promise(r => setTimeout(r, 420));
  await window.api.hist('clear');
  histItems = []; renderHistory();
  toast(T('Verlauf gelöscht'), async () => { await window.api.hist('restore', all); histItems = await window.api.hist('list', histQuery); renderHistory(true); }, 6000);
}
function toggleSel(id, row) {
  selected.has(id) ? selected.delete(id) : selected.add(id);
  row.classList.toggle('sel', selected.has(id));
  const n = $('#fnum'); n.textContent = selected.size; n.classList.remove('bump'); void n.offsetWidth; n.classList.add('bump');
  $('#floatbar').classList.toggle('show', selected.size > 0);
}
function clearSelection() {
  selected.clear(); $$('.row.sel').forEach(r => r.classList.remove('sel')); $('#floatbar').classList.remove('show');
}
$('#floatbar .fb-x').onclick = clearSelection;
$('#floatbar .fb-del').onclick = async () => {
  const ids = [...selected]; const inner = $('.scroll .inner', panes.history);
  const rows = ids.map(id => $(`.row[data-id="${id}"]`, inner)).filter(Boolean);
  if (!rows.length) return;
  // multi selection stacking: cards fly onto the first one, stack, then vanish
  const anchor = rows[0].getBoundingClientRect();
  await Promise.all(rows.map((r, i) => {
    const b = r.getBoundingClientRect(); r.style.zIndex = 10 - Math.min(i, 9); r.style.position = 'relative';
    return r.animate([{ transform: 'none' }, { transform: `translate(${i * 3}px, ${anchor.top - b.top + i * 4}px) rotate(${(i % 2 ? 1 : -1) * Math.min(i, 4) * 1.5}deg) scale(${1 - Math.min(i, 5) * .03})` }],
      { duration: 420, easing: 'cubic-bezier(.34,1.3,.64,1)', fill: 'forwards' }).finished;
  }));
  rows[0].parentElement && rows.forEach(r => r.animate([{ opacity: 1 }, { opacity: 0, filter: 'blur(4px)' }], { duration: 220, fill: 'forwards' }));
  burst($('#floatbar .fb-del'), 14, 'var(--danger)');
  await new Promise(r => setTimeout(r, 200));
  await Promise.all(rows.map(collapse));
  const removed = await window.api.hist('remove', ids);
  histItems = histItems.filter(x => !selected.has(x.id));
  clearSelection(); cleanDayLabels();
  undoHistory(removed, T('{0} Einträge gelöscht', removed.length));
};

/* ---------- downloads ---------- */
function dlState(d) {
  if (d.state === 'completed') return T('Fertig · {0}', fmtBytes(d.total || d.received));
  if (d.state === 'cancelled') return T('Abgebrochen');
  if (d.state === 'interrupted') return T('Fehlgeschlagen');
  return (d.paused ? T('Pausiert · ') : '') + (d.total ? T('{0} von {1}', fmtBytes(d.received), fmtBytes(d.total)) : fmtBytes(d.received));
}
function dlRow(d) {
  const ext = (d.name.split('.').pop() || '').slice(0, 4);
  const pct = d.total ? d.received / d.total : (d.state === 'completed' ? 1 : .05);
  const live = d.state === 'progressing';
  const row = h('div', { class: 'row dl' + (d.paused ? ' paused' : '') + (d.state === 'interrupted' || d.state === 'cancelled' ? ' failed' : ''), 'data-id': d.id },
    h('div', { class: 'rc', onclick: () => d.state === 'completed' && window.api.dl('open', d.id) },
      h('div', { class: 'ricon' }, h('span', { class: 'ext' }, ext || 'file')),
      h('div', { class: 'rtext' }, h('div', { class: 'rtitle' }, d.name), h('div', { class: 'rsub' }, dlState(d)),
        live ? h('div', { class: 'bar' }, h('i', { style: `transform:scaleX(${pct})` })) : null),
      h('div', { class: 'ract', style: live ? 'opacity:1' : '' },
        live ? h('button', { class: 'mini press', title: d.paused ? T('Fortsetzen') : T('Pausieren'), onclick: (e) => { e.stopPropagation(); window.api.dl('pause', d.id); } }, ico(d.paused ? 'play' : 'pause')) : null,
        live ? h('button', { class: 'mini press', title: T('Abbrechen'), onclick: (e) => { e.stopPropagation(); window.api.dl('cancel', d.id); } }, ico('x')) : null,
        d.state === 'completed' ? h('button', { class: 'mini press', title: T('Im Ordner zeigen'), onclick: (e) => { e.stopPropagation(); window.api.dl('show', d.id); } }, ico('folder')) : null)));
  if (!live) swipeable(row, async () => { await collapse(row); S.downloads = await window.api.dl('remove', d.id); if (!S.downloads.length) renderDownloads(); });
  return row;
}
function downloadsShell() {
  const p = panes.downloads; if (p.dataset.ready) return p; p.dataset.ready = 1;
  p.append(
    h('div', { class: 'pane-head' }, h('h3', {}, T('Downloads')),
      h('button', { class: 'btn ghost', onclick: () => window.api.dl('folder') }, ico('folder'), T('Ordner')),
      h('button', { class: 'btn ghost', onclick: async () => { const keep = S.downloads; S.downloads = await window.api.dl('clear'); renderDownloads(); } }, T('Leeren'))),
    h('div', { class: 'scroll' }, h('div', { class: 'inner' })));
  elastic($('.scroll', p));
  return p;
}
function renderDownloads() {
  const inner = $('.scroll .inner', downloadsShell());
  inner.innerHTML = '';
  if (!S.downloads.length) { inner.append(emptyState(T('Keine Downloads'), T('Alles was du runterlädst taucht hier auf'))); return; }
  const rows = S.downloads.map(dlRow); inner.append(...rows);
}
function updateDownload(d) {
  const i = S.downloads.findIndex(x => x.id === d.id);
  if (i >= 0) S.downloads[i] = d; else S.downloads.unshift(d);
  const live = S.downloads.filter(x => x.state === 'progressing');
  const btn = $('#dlBtn');
  btn.classList.toggle('active', live.length > 0);
  const tot = live.reduce((a, x) => a + (x.total || 0), 0), rec = live.reduce((a, x) => a + x.received, 0);
  $('.ring-fg', btn).style.strokeDashoffset = 100.5 * (1 - (tot ? rec / tot : .1));
  if (d.state === 'completed' && S.panel !== 'downloads' && !d._seen) { btn.classList.add('done'); burst(btn, 12); }
  if (S.panel === 'downloads') {
    const inner = $('.scroll .inner', panes.downloads); const old = $(`.row[data-id="${d.id}"]`, inner);
    const row = dlRow(d);
    if (old) {
      if (old.querySelector('.bar') && row.querySelector('.bar')) { old.querySelector('.bar i').style.transform = row.querySelector('.bar i').style.transform; old.querySelector('.rsub').textContent = dlState(d); old.classList.toggle('paused', !!d.paused); const pb = old.querySelector('.ract .mini'); if (pb) pb.replaceChildren(ico(d.paused ? 'play' : 'pause')); }
      else old.replaceWith(row);
    } else { const e = inner.querySelector('.empty'); e && e.remove(); inner.prepend(row); row.classList.add('enter'); }
  }
}

/* ---------- vault ---------- */
function strength(pw) {
  let s = 0; if (!pw) return 0;
  if (pw.length >= 8) s++; if (pw.length >= 12) s++; if (pw.length >= 16) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++; if (/\d/.test(pw)) s++; if (/[^A-Za-z0-9]/.test(pw)) s++;
  return Math.min(4, Math.floor(s * 4 / 6 + (pw.length > 20 ? 1 : 0)));
}
const SLABEL = () => [T('Sehr schwach'), T('Schwach'), T('Okay'), T('Stark'), T('Bombenfest')];
const SCOL = ['var(--danger)', 'var(--danger)', 'var(--warn)', 'var(--ok)', 'var(--accent)'];
function meterFor(input) {
  const m = h('div', { class: 'meter' }, h('i')); const lab = h('div', { class: 'mlabel' });
  input.addEventListener('input', () => { const s = strength(input.value); m.firstChild.style.width = input.value ? (s + 1) * 20 + '%' : 0; m.firstChild.style.background = SCOL[s]; lab.textContent = input.value ? SLABEL()[s] : ''; });
  return [m, lab];
}
function genPassword(len = 20) {
  const cs = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!#$%&*+-?@_';
  const out = []; const lim = Math.floor(2 ** 32 / cs.length) * cs.length; const a = new Uint32Array(1);
  while (out.length < len) { crypto.getRandomValues(a); if (a[0] < lim) out.push(cs[a[0] % cs.length]); } // rejection sampling, no bias
  return out.join('');
}
async function renderVault() {
  const p = panes.vault; p.innerHTML = '';
  const st = await window.api.vault('status'); Object.assign(S.vault, st);
  if (!st.exists) return vaultCreate(p);
  if (!st.unlocked) return vaultUnlock(p);
  vaultOpen(p);
}
function vaultCreate(p) {
  const pw = h('input', { class: 'field', type: 'password', placeholder: T('Master Passwort (min. 8 Zeichen)') });
  const pw2 = h('input', { class: 'field', type: 'password', placeholder: T('Nochmal eingeben') });
  const [m, lab] = meterFor(pw);
  const go = h('button', { class: 'btn primary', onclick: async () => {
    if (pw.value.length < 8) return bad(pw);
    if (pw.value !== pw2.value) return bad(pw2);
    go.textContent = T('Verschlüssele…');
    const r = await window.api.vault('create', pw.value);
    if (!r.ok) { go.textContent = T('Tresor erstellen'); return bad(pw); }
    burst(go, 18); afterUnlockFlow();
  } }, T('Tresor erstellen'));
  pw2.addEventListener('keydown', e => e.key === 'Enter' && go.click());
  p.append(h('div', { class: 'scroll' }, h('div', { class: 'inner' }, h('div', { class: 'vbox' },
    h('div', { class: 'vhero' }, h('div', { class: 'lockico', html: ICON.lock }), h('b', {}, T('Passwort Tresor einrichten')),
      h('p', {}, T('Deine Passwörter werden mit AES-256-GCM verschlüsselt. Der Schlüssel kommt nur aus deinem Master Passwort und liegt nie auf der Platte. Vergisst du es, kann niemand den Tresor öffnen, auch du nicht.'))),
    pw, m, lab, pw2, go))));
  setTimeout(() => pw.focus(), 60);
}
function vaultUnlock(p, after) {
  const pw = h('input', { class: 'field', type: 'password', placeholder: T('Master Passwort') });
  const hero = h('div', { class: 'vhero' }, h('div', { class: 'lockico', html: ICON.lock }), h('b', {}, T('Tresor gesperrt')), h('p', {}, T('Entsperr ihn, um Passwörter zu sehen oder einzufügen. Er sperrt sich danach automatisch wieder.')));
  const go = h('button', { class: 'btn primary', onclick: async () => {
    if (!pw.value) return bad(pw);
    go.textContent = T('Entsperre…');
    const r = await window.api.vault('unlock', pw.value);
    if (!r.ok) { go.textContent = T('Entsperren'); pw.select(); showWait(msg, r); return bad(pw); }
    hero.classList.add('opening'); await new Promise(r => setTimeout(r, 380));
    afterUnlockFlow(after);
  } }, T('Entsperren'));
  const msg = h('div', { class: 'mlabel', style: 'color:var(--danger)' });
  pw.addEventListener('keydown', e => e.key === 'Enter' && go.click());
  const forgot = S.vault.hasRecovery ? h('button', { class: 'btn ghost', onclick: () => { p.innerHTML = ''; vaultRecover(p); } }, T('Master Passwort vergessen?')) : null;
  p.append(h('div', { class: 'scroll' }, h('div', { class: 'inner' }, h('div', { class: 'vbox' }, hero, pw, msg, go, forgot))));
  if (S.vault.lockedFor) showWait(msg, { err: 'wait', wait: S.vault.lockedFor });
  setTimeout(() => pw.focus(), 60);
}
function showWait(el, r) {
  clearInterval(el._t);
  if (r.err !== 'wait') { el.textContent = r.err === 'wrong' ? T('Falsches Passwort') : ''; return; }
  const end = Date.now() + r.wait;
  const tick = () => { const s = Math.ceil((end - Date.now()) / 1000); el.textContent = s > 0 ? T('Zu viele Versuche. Warte {0} Sekunden.', s) : ''; if (s <= 0) clearInterval(el._t); };
  tick(); el._t = setInterval(tick, 1000);
}
function vaultRecover(p) {
  const code = h('input', { class: 'field', placeholder: T('Wiederherstellungscode'), style: 'font-family:Mono;text-transform:uppercase' });
  const ans = h('input', { class: 'field', type: 'password', placeholder: T('Antwort') });
  const pw = h('input', { class: 'field', type: 'password', placeholder: T('Neues Master Passwort (min. 8 Zeichen)') });
  const pw2 = h('input', { class: 'field', type: 'password', placeholder: T('Nochmal eingeben') });
  const [m, lab] = meterFor(pw);
  const msg = h('div', { class: 'mlabel', style: 'color:var(--danger)' });
  const go = h('button', { class: 'btn primary', onclick: async () => {
    if (!code.value.trim()) return bad(code);
    if (!ans.value.trim()) return bad(ans);
    if (pw.value.length < 8) return bad(pw);
    if (pw.value !== pw2.value) return bad(pw2);
    go.textContent = T('Prüfe…');
    const r = await window.api.vault('recover', { code: code.value, answer: ans.value, newPw: pw.value });
    go.textContent = T('Zurücksetzen');
    if (!r.ok) { showWait(msg, r); return bad(code); }
    burst(go, 18); toast(T('Neues Master Passwort gesetzt')); afterUnlockFlow();
  } }, T('Zurücksetzen'));
  p.append(h('div', { class: 'pane-head' }, h('h3', {}, T('Tresor wiederherstellen'))),
    h('div', { class: 'scroll' }, h('div', { class: 'inner' }, h('div', { class: 'vbox' },
      h('p', { style: 'margin:0;color:var(--muted);font-size:12px;line-height:1.45' }, T('Du brauchst beide: deinen Wiederherstellungscode und die Antwort auf deine Sicherheitsfrage.')),
      code, h('div', { class: 'kv' }, h('span', { class: 'k' }, '?'), h('span', { class: 'v', style: 'font-family:inherit;white-space:normal' }, S.vault.question || '')), ans,
      pw, m, lab, pw2, msg,
      h('div', { class: 'vrow' }, h('button', { class: 'btn ghost', onclick: () => renderVault() }, T('Abbrechen')), go)))));
  setTimeout(() => code.focus(), 60);
}
let pendingAfterUnlock = null;
async function afterUnlockFlow(after) {
  S.vault.unlocked = true;
  const fn = after || pendingAfterUnlock; pendingAfterUnlock = null;
  if (fn) await fn();
  if (S.panel === 'vault') renderVault();
}
function bad(input) { input.classList.remove('bad'); void input.offsetWidth; input.classList.add('bad'); input.focus(); }

let vaultQuery = '';
async function vaultOpen(p) {
  const r = await window.api.vault('list'); if (!r.ok) return renderVault();
  const matches = await window.api.vault('matches');
  const q = h('input', { class: 'field', placeholder: T('Tresor durchsuchen'), value: vaultQuery });
  const list = h('div', { class: 'inner' });
  const draw = (items, enter) => {
    list.innerHTML = '';
    const ql = vaultQuery.toLowerCase();
    if (matches.ok && matches.items.length && !ql) {
      list.append(h('div', { class: 'vsection' }, T('Für {0}', matches.host)));
      for (const it of matches.items) list.append(h('div', { class: 'row' }, h('div', { class: 'rc', onclick: async (e) => { const r2 = await window.api.vault('fill', it.id); if (r2.ok) { burst(e.currentTarget, 12); toast(T('Eingefügt in {0}', matches.host)); } } },
        h('div', { class: 'ricon' }, favImg(null, 'https://' + it.site)), h('div', { class: 'rtext' }, h('div', { class: 'rtitle' }, it.user || T('(ohne Name)')), h('div', { class: 'rsub' }, T('Klicken zum Einfügen'))),
        h('span', { class: 'btn primary', style: 'height:28px;padding:0 10px' }, ico('key'), T('Einfügen')))));
      list.append(h('div', { class: 'vsection' }, T('Alle Passwörter')));
    }
    const l = items.filter(i => !ql || i.site.toLowerCase().includes(ql) || i.user.toLowerCase().includes(ql));
    if (!l.length) { list.append(emptyState(ql ? T('Nix gefunden') : T('Tresor ist leer'), ql ? T('Kein Eintrag passt') : T('Speicher Logins beim Anmelden oder leg sie mit Neu an'))); return; }
    const cards = l.map(vcard); list.append(...cards); if (enter) stagger(cards);
  };
  q.oninput = () => { vaultQuery = q.value; draw(r.items); };
  const scroller = h('div', { class: 'scroll' }, list);
  p.append(
    h('div', { class: 'pane-head' }, h('div', { class: 'search' }, ico('search'), q),
      h('button', { class: 'btn primary', title: T('Neuer Eintrag'), onclick: () => vaultForm(p) }, ico('plus'), T('Neu')),
      h('button', { class: 'ib press', title: T('Tresor sperren'), onclick: async () => { await window.api.vault('lock'); renderVault(); }, html: ICON.lock })),
    scroller,
    h('div', { class: 'vtools' },
      h('button', { class: 'btn ghost', onclick: () => vaultChangePw(p) }, ico('key'), T('Passwort ändern')),
      h('button', { class: 'btn ghost', onclick: () => vaultRecoverySetup(p) }, h('span', { html: ICON.shieldlock, style: 'display:grid' }), S.vault.hasRecovery ? T('Wiederherstellung') : T('Wiederherstellung einrichten')),
      h('button', { class: 'btn ghost', onclick: () => openPanel('pwgen') }, ico('dice'), T('Generator')),
      h('button', { class: 'btn ghost', onclick: () => importCsv() }, ico('upload'), T('CSV importieren')),
      h('button', { class: 'btn ghost', onclick: async () => { const r = await window.api.vault('backup'); if (r.ok) toast(T('Verschlüsseltes Backup gespeichert')); } }, ico('folder'), T('Backup'))));
  if (!S.vault.hasRecovery) list.before(h('div', { class: 'vhint', onclick: () => vaultRecoverySetup(p) }, h('span', { html: ICON.shieldlock, style: 'display:grid;color:var(--accent)' }), h('span', {}, T('Richte eine Wiederherstellung ein, falls du dein Master Passwort vergisst.'))));
  elastic(scroller);
  draw(r.items, true);
}
function vcard(it) {
  const pwv = h('span', { class: 'v masked' }, '••••••••••');
  let shown = false;
  const copyBtn = (field) => h('button', { class: 'mini press', title: T('Kopieren'), onclick: async (e) => {
    const b = e.currentTarget; await window.api.vault('copy', { id: it.id, field });
    b.replaceChildren(ico('check')); b.classList.add('copied'); burst(b, 8);
    setTimeout(() => { b.replaceChildren(ico('copy')); b.classList.remove('copied'); }, 1300);
    toast(field === 'user' ? T('Benutzername kopiert') : T('Passwort kopiert, wird in 30s geleert'));
  } }, ico('copy'));
  const card = h('div', { class: 'vcard' },
    h('div', { class: 'vh', onclick: () => {
      const open = !card.classList.contains('open');
      for (const c of $$('.vcard.open')) if (c !== card) c.classList.remove('open');
      card.classList.toggle('open', open);
    } },
      h('div', { class: 'ricon', style: 'width:30px;height:30px;border-radius:9px;background:var(--elev2);display:grid;place-items:center' }, favImg(null, 'https://' + it.site.replace(/^https?:\/\//, ''))),
      h('div', { class: 'rtext', style: 'flex:1;min-width:0' }, h('div', { class: 'rtitle', style: 'font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }, it.site), h('div', { class: 'rsub', style: 'color:var(--muted);font-size:11.5px' }, it.user || T('(ohne Name)'))),
      h('span', { html: ICON.chev })),
    h('div', { class: 'vb' }, h('div', {}, h('div', { class: 'vbi' },
      h('div', { class: 'kv' }, h('span', { class: 'k' }, T('User')), h('span', { class: 'v' }, it.user || '–'), copyBtn('user')),
      h('div', { class: 'kv' }, h('span', { class: 'k' }, T('Pass')), pwv,
        h('button', { class: 'mini press', title: T('Anzeigen'), onclick: async () => {
          shown = !shown;
          if (shown) { const r = await window.api.vault('reveal', it.id); pwv.textContent = r.pass || ''; pwv.classList.remove('masked'); setTimeout(() => { if (shown) { shown = false; pwv.textContent = '••••••••••'; pwv.classList.add('masked'); } }, 15000); }
          else { pwv.textContent = '••••••••••'; pwv.classList.add('masked'); }
        } }, ico('eye')), copyBtn('pass')),
      it.note ? h('div', { class: 'kv' }, h('span', { class: 'k' }, T('Notiz')), h('span', { class: 'v', style: 'font-family:inherit' }, it.note)) : null,
      h('div', { class: 'vrow' },
        h('button', { class: 'btn', style: 'flex:1', onclick: () => vaultForm(panes.vault, it) }, ico('edit'), T('Bearbeiten')),
        holdButton(T('Löschen'), async () => { await window.api.vault('delete', it.id); card.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.9)' }], { duration: 250, fill: 'forwards' }).onfinish = () => renderVault(); }, 900))))));
  return card;
}
function vaultSub(p, title, ...kids) {
  p.innerHTML = '';
  p.append(h('div', { class: 'pane-head' }, h('h3', {}, title)), h('div', { class: 'scroll' }, h('div', { class: 'inner' }, h('div', { class: 'vbox' }, ...kids))));
  $('.vbox', p).animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 350, easing: 'cubic-bezier(.22,1,.36,1)' });
}
function vaultChangePw(p) {
  const old = h('input', { class: 'field', type: 'password', placeholder: T('Aktuelles Master Passwort') });
  const pw = h('input', { class: 'field', type: 'password', placeholder: T('Neues Master Passwort (min. 8 Zeichen)') });
  const pw2 = h('input', { class: 'field', type: 'password', placeholder: T('Nochmal eingeben') });
  const [m, lab] = meterFor(pw);
  const go = h('button', { class: 'btn primary', style: 'flex:1', onclick: async () => {
    if (!old.value) return bad(old); if (pw.value.length < 8) return bad(pw); if (pw.value !== pw2.value) return bad(pw2);
    const r = await window.api.vault('changePw', { old: old.value, newPw: pw.value });
    if (!r.ok) return bad(old);
    burst(go, 18); toast(T('Master Passwort geändert')); renderVault();
  } }, ico('check'), T('Speichern'));
  vaultSub(p, T('Master Passwort ändern'), old, pw, m, lab, pw2, h('div', { class: 'vrow' }, h('button', { class: 'btn ghost', onclick: () => renderVault() }, T('Abbrechen')), go));
  setTimeout(() => old.focus(), 60);
}
function vaultRecoverySetup(p) {
  const QS = ['Wie hieß dein erstes Haustier?', 'In welcher Stadt wurdest du geboren?', 'Wie hieß deine erste Schule?', 'Was war dein erstes Konzert?', 'Eigene Frage…'];
  const sel = h('div', { class: 'engine-grid', style: 'grid-template-columns:1fr' });
  const custom = h('input', { class: 'field', placeholder: T('Deine eigene Frage'), style: 'display:none' });
  let chosen = QS[0];
  QS.forEach((q, i) => sel.append(h('button', { class: i === 0 ? 'on' : '', style: 'text-align:left;padding:0 12px', onclick: (e) => { chosen = q; $$('button', sel).forEach(b => b.classList.toggle('on', b === e.currentTarget)); custom.style.display = i === QS.length - 1 ? '' : 'none'; if (i === QS.length - 1) custom.focus(); } }, T(q))));
  const ans = h('input', { class: 'field', type: 'password', placeholder: T('Antwort (Groß/Kleinschreibung egal)') });
  const go = h('button', { class: 'btn primary', style: 'flex:1', onclick: async () => {
    const question = chosen === QS[QS.length - 1] ? custom.value.trim() : T(chosen);
    if (!question) return bad(custom);
    if (ans.value.trim().length < 3) return bad(ans);
    const r = await window.api.vault('setupRecovery', { question, answer: ans.value });
    if (!r.ok) return bad(ans);
    S.vault.hasRecovery = true; S.vault.question = question;
    showRecoveryCode(p, r.code);
  } }, ico('check'), T('Code erstellen'));
  vaultSub(p, T('Wiederherstellung einrichten'),
    h('p', { style: 'margin:0;color:var(--muted);font-size:12px;line-height:1.45' }, T('Falls du dein Master Passwort vergisst, kannst du den Tresor mit einem Wiederherstellungscode UND der Antwort auf eine Sicherheitsfrage zurücksetzen. Nimm eine Antwort, die niemand über dich im Internet findet.')),
    sel, custom, ans,
    S.vault.hasRecovery ? holdButton(T('Wiederherstellung entfernen (halten)'), async () => { await window.api.vault('removeRecovery'); S.vault.hasRecovery = false; toast(T('Wiederherstellung entfernt')); renderVault(); }) : null,
    h('div', { class: 'vrow' }, h('button', { class: 'btn ghost', onclick: () => renderVault() }, T('Abbrechen')), go));
}
function showRecoveryCode(p, code) {
  const codeEl = h('div', { class: 'reccode' }, code);
  const ok = h('button', { class: 'btn primary', style: 'flex:1', disabled: true, onclick: () => renderVault() }, T('Fertig'));
  const chk = h('input', { type: 'checkbox', onchange: () => { ok.disabled = !chk.checked; } });
  vaultSub(p, T('Dein Wiederherstellungscode'),
    h('p', { style: 'margin:0;color:var(--muted);font-size:12px;line-height:1.45' }, T('Schreib ihn auf oder speicher ihn an einem sicheren Ort. Er wird nur dieses eine Mal angezeigt.')),
    codeEl,
    h('button', { class: 'btn', onclick: (e) => { navigator.clipboard.writeText(code); burst(e.currentTarget, 10); toast(T('Code kopiert')); } }, ico('copy'), T('Kopieren')),
    h('label', { class: 'chkrow' }, chk, h('span', {}, T('Ich habe den Code sicher gespeichert'))),
    h('div', { class: 'vrow' }, ok));
  burst(codeEl, 20);
}
function importCsv() {
  const inp = h('input', { type: 'file', accept: '.csv,text/csv', style: 'display:none' });
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    if (f.size > 5 * 1024 * 1024) return toast(T('Datei ist zu groß'));
    const text = await f.text();
    const r = await window.api.vault('importCsv', text);
    toast(r.ok ? T('{0} Passwörter importiert', r.added) : T('Format nicht erkannt'));
    if (r.ok) renderVault();
    inp.remove();
  };
  document.body.append(inp); inp.click();
}
async function vaultForm(p, it) {
  const curHost = hostOf(S.tabs.get(S.active)?.url || '');
  const site = h('input', { class: 'field', placeholder: T('Seite, z. B. github.com'), value: it ? it.site : (curHost && !curHost.includes('newtab') ? curHost : '') });
  const user = h('input', { class: 'field', placeholder: T('Benutzername oder E-Mail'), value: it ? it.user : '' });
  const pass = h('input', { class: 'field', type: 'password', placeholder: it ? T('Neues Passwort (leer lassen = behalten)') : T('Passwort') });
  const note = h('input', { class: 'field', placeholder: T('Notiz (optional)'), value: it ? it.note : '' });
  const [m, lab] = meterFor(pass);
  const gen = h('button', { class: 'btn', title: T('Sicheres Passwort generieren'), onclick: (e) => { pass.value = genPassword(); pass.type = 'text'; pass.dispatchEvent(new Event('input')); burst(e.currentTarget, 10); } }, ico('dice'), T('Generieren'));
  const showB = h('button', { class: 'btn', onclick: () => pass.type = pass.type === 'password' ? 'text' : 'password' }, ico('eye'));
  const saveB = h('button', { class: 'btn primary', style: 'flex:1', onclick: async () => {
    if (!site.value.trim()) return bad(site);
    if (!it && !pass.value) return bad(pass);
    const data = { site: site.value.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, ''), user: user.value, pass: pass.value, note: note.value, strength: strength(pass.value) };
    const r = it ? await window.api.vault('update', Object.assign({ id: it.id }, data)) : await window.api.vault('add', data);
    if (!r.ok) return bad(site);
    burst(saveB, 18); toast(it ? T('Gespeichert') : T('Im Tresor gespeichert')); renderVault();
  } }, ico('check'), T('Speichern'));
  p.innerHTML = '';
  p.append(h('div', { class: 'pane-head' }, h('h3', {}, it ? T('Eintrag bearbeiten') : T('Neues Passwort'))),
    h('div', { class: 'scroll' }, h('div', { class: 'inner' }, h('div', { class: 'vbox' }, site, user, h('div', { class: 'gen' }, pass, showB), m, lab, gen, note,
      h('div', { class: 'vrow' }, h('button', { class: 'btn ghost', onclick: () => renderVault() }, T('Abbrechen')), saveB)))));
  const inner = $('.vbox', p); inner.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 350, easing: 'cubic-bezier(.22,1,.36,1)' });
  setTimeout(() => (it ? user : site).focus(), 50);
}

/* ---------- password offer infobar ---------- */
const PERM_NAMES = { camera: 'Kamera', mic: 'Mikrofon', 'camera+mic': 'Kamera und Mikrofon', geolocation: 'Standort', notifications: 'Benachrichtigungen', 'clipboard-read': 'Zwischenablage lesen', 'display-capture': 'Bildschirm teilen', midi: 'MIDI Geräte', midiSysex: 'MIDI Geräte', 'idle-detection': 'Aktivität erkennen', 'window-management': 'Fensterverwaltung', 'storage-access': 'Cookies von Drittanbietern', 'top-level-storage-access': 'Cookies von Drittanbietern', 'speaker-selection': 'Lautsprecher wählen', keyboardLock: 'Tastatur sperren' };
function showPermRequest(pr) {
  const bar = $('#infobar'); bar.innerHTML = '';
  const remember = h('input', { type: 'checkbox', checked: true });
  const done = (allow) => {
    window.api.answerPerm(pr.id, allow, remember.checked);
    body.classList.remove('info'); syncLayout();
    if (S.cred) setTimeout(() => showCredOffer(S.cred), 300);
  };
  const msg = h('span', { class: 'msg' });
  const parts = T('{0} möchte {1} nutzen', '\u0000', '\u0001').split(/(\u0000|\u0001)/);
  for (const part of parts) {
    if (part === '\u0000') msg.append(h('b', {}, pr.origin.replace(/^https:\/\//, '')));
    else if (part === '\u0001') msg.append(h('b', {}, T(PERM_NAMES[pr.key] || pr.key)));
    else msg.append(part);
  }
  bar.append(h('span', { class: 'ico', html: ICON.shieldlock }), msg,
    h('label', { class: 'chkrow small' }, remember, h('span', {}, T('Merken'))),
    h('button', { class: 'btn ghost press', onclick: () => done(false) }, T('Blockieren')),
    h('button', { class: 'btn primary press', onclick: () => done(true) }, T('Erlauben')));
  body.classList.add('info'); syncLayout();
}
function showCredOffer(c) {
  S.cred = c;
  const bar = $('#infobar'); bar.innerHTML = '';
  const close = () => { body.classList.remove('info'); syncLayout(); S.cred = null; window.api.dismissCred(); };
  const msg = h('span', { class: 'msg' });
  // build the sentence safely: host and user are inserted as text, never as HTML
  const parts = T(c.update ? 'Passwort für {0}{1} aktualisieren?' : 'Login für {0}{1} im Tresor speichern?', '\u0000', '\u0001').split(/(\u0000|\u0001)/);
  for (const part of parts) {
    if (part === '\u0000') msg.append(h('b', {}, c.host));
    else if (part === '\u0001') { if (c.user) msg.append(' (' + c.user + ')'); }
    else msg.append(part);
  }
  const doSave = async () => {
    const r = await window.api.vault('savePending');
    if (r.ok) { burst(saveB, 18); setTimeout(close, 250); if (S.panel === 'vault') renderVault(); }
  };
  const saveB = h('button', { class: 'btn primary press' }, ico('check'), T('Speichern'));
  bar.append(h('span', { class: 'ico', html: ICON.key }), msg);
  if (!c.exists) {
    saveB.lastChild.textContent = T('Tresor einrichten');
    saveB.onclick = () => { pendingAfterUnlock = async () => { await doSave(); }; openPanel('vault'); };
  } else if (c.locked) {
    const pw = h('input', { class: 'field', type: 'password', placeholder: T('Master Passwort') });
    saveB.onclick = async () => {
      if (!pw.value) return bad(pw);
      const r = await window.api.vault('unlock', pw.value);
      if (!r.ok) return bad(pw);
      S.vault.unlocked = true; doSave();
    };
    pw.addEventListener('keydown', e => e.key === 'Enter' && saveB.click());
    bar.append(pw);
  } else saveB.onclick = doSave;
  bar.append(saveB, h('button', { class: 'btn ghost press', onclick: close }, T('Nicht jetzt')));
  body.classList.add('info'); syncLayout();
}

/* ---------- settings ---------- */
function segs(options, value, onChange) {
  const wrap = h('div', { class: 'segs' }, h('i', { class: 'si' }));
  const place = () => { const b = $('button.on', wrap); if (!b) return; const si = $('.si', wrap); si.style.width = b.offsetWidth + 'px'; si.style.transform = `translateX(${b.offsetLeft - 3}px)`; };
  for (const [v, l] of options) wrap.append(h('button', { 'data-v': v, class: v === value ? 'on' : '', onclick: (e) => { $$('button', wrap).forEach(b => b.classList.toggle('on', b === e.currentTarget)); place(); onChange(v); } }, l));
  requestAnimationFrame(() => requestAnimationFrame(place));
  return wrap;
}
let themeSegs = null;
async function renderSettings() {
  const p = panes.settings; p.innerHTML = '';
  const s = S.settings;
  const isNew = s.homepage === 'app://newtab/';
  const BN = S.brand.name;
  const homeInput = h('input', { class: 'field', placeholder: T('z. B. youtube.com'), value: isNew ? '' : s.homepage });
  const homeVal = h('div', { class: 'homeval' }, isNew ? T('{0} Startseite', BN) : s.homepage);
  const saveHome = async (v) => { S.settings = await window.api.settings('homepage', v); homeVal.textContent = S.settings.homepage === 'app://newtab/' ? T('{0} Startseite', BN) : S.settings.homepage; homeVal.animate([{ transform: 'scale(1.08)', color: 'var(--text)' }, { transform: 'none' }], { duration: 400, easing: 'cubic-bezier(.34,1.56,.64,1)' }); };
  homeInput.addEventListener('keydown', e => { if (e.key === 'Enter' && homeInput.value.trim()) { saveHome(homeInput.value.trim()); toast(T('Startseite gespeichert')); } });
  const adT = h('button', { class: 'toggle' + (s.adblock ? ' on' : ''), onclick: async () => { const on = !adT.classList.contains('on'); adT.classList.toggle('on', on); S.settings = await window.api.settings('adblock', on); body.classList.toggle('adoff', !on); } });
  const card = (icon, title, ...kids) => h('div', { class: 'scard' }, h('h4', { html: ICON[icon] }, title), ...kids);
  const c1 = card('home', T('Startseite'),
    homeVal,
    h('div', { class: 'gen' }, homeInput, h('button', { class: 'btn primary', onclick: () => { if (homeInput.value.trim()) { saveHome(homeInput.value.trim()); toast(T('Startseite gespeichert')); } else bad(homeInput); } }, T('OK'))),
    h('div', { class: 'vrow' },
      h('button', { class: 'btn', style: 'flex:1', onclick: () => { saveHome('current'); toast(T('Aktuelle Seite ist jetzt deine Startseite')); } }, T('Aktuelle Seite nehmen')),
      h('button', { class: 'btn', style: 'flex:1', onclick: () => { homeInput.value = ''; saveHome('app://newtab/'); toast(T('Zurück auf die {0} Startseite', BN)); } }, T('Standard'))));
  const c2 = card('rocket', T('Beim Start öffnen'), segs([['home', T('Startseite')], ['restore', T('Letzte Tabs')]], s.startup, async v => S.settings = await window.api.settings('startup', v)));
  const tog = (key, label, desc, onChange) => {
    const b = h('button', { class: 'toggle' + (s[key] ? ' on' : ''), onclick: async () => { const on = !b.classList.contains('on'); b.classList.toggle('on', on); S.settings = await window.api.settings(key, on); onChange && onChange(on); } });
    return h('div', { class: 'srow' }, h('div', {}, h('div', {}, label), desc ? h('p', {}, desc) : null), b);
  };
  const pausedBox = h('div', {});
  window.api.feat4('paused').then(function fill(list) {
    pausedBox.innerHTML = '';
    if (!list || !list.length) return;
    pausedBox.append(h('div', { style: 'color:var(--muted);font-size:12px;margin:4px 0' }, T('Pausierte Seiten')),
      ...list.map(d => h('div', { class: 'srow' }, h('span', { class: 'hexval' }, d), h('button', { class: 'mini press', title: T('Adblocker wieder an'), html: ICON.x, onclick: async () => fill(await window.api.feat4('unpause', d)) }))));
  });
  const c3 = card('shield', T('Adblocker'), h('div', { class: 'srow' }, h('p', {}, T('Blockt Werbung und Tracker mit EasyList und den uBlock Origin Listen. Die werden jeden Tag automatisch aktualisiert.')), adT),
    tog('cookieBanners', T('Cookie Banner ausblenden'), T('Blendet die meisten Cookie Hinweise und andere Störer automatisch aus.')),
    tog('popupBlock', T('Popups blockieren'), T('Neue Fenster öffnen sich nur noch, wenn du wirklich auf einen Link klickst. Werbe Tabs beim Klicken irgendwo auf der Seite werden geblockt.')),
    tog('strictBlock', T('Strenger Modus'), T('Blockt alle Skripte und Frames von fremden Seiten, wie der harte Modus von uBlock. Sehr gründlich, aber manche Seiten gehen dann kaputt. Ein Klick aufs Schild schaltet ihn pro Seite aus.')),
    h('div', { class: 'srow' }, h('span', { style: 'color:var(--muted)' }, T('Insgesamt geblockt')), h('span', { class: 'odo', id: 'odoTotal', style: 'color:var(--accent)' })),
    pausedBox,
    h('p', {}, T('Zeigt eine Seite trotzdem „Bitte Adblocker ausschalten“? Klick aufs Schild und dann auf pausieren. Eingebettete Video Player werden mit pausiert, Popups bleiben trotzdem geblockt.')),
    h('button', { class: 'btn', style: 'width:100%', onclick: async (e) => { const b = e.currentTarget; b.disabled = true; b.lastChild.textContent = T('Aktualisiere…'); await window.api.feat4('refreshLists'); b.disabled = false; b.lastChild.textContent = T('Filterlisten jetzt aktualisieren'); burst(b, 12); toast(T('Filterlisten aktualisiert')); } }, ico('upload'), h('span', {}, T('Filterlisten jetzt aktualisieren'))));
  const PRESETS = ['#F5B5C5', '#A7C7E7', '#8FB996', '#C9B6F2', '#F7C98B', '#F49C8B', '#8ED1C6', '#E6E6E6'];
  const hexv = h('span', { class: 'hexval' }, s.accent.toUpperCase());
  const sws = h('div', { class: 'swatches' });
  const setAccent = async (hex, el) => {
    S.settings.accent = hex; paint(); hexv.textContent = hex.toUpperCase();
    $$('.sw', sws).forEach(x => x.classList.toggle('on', x === el));
    clearTimeout(setAccent.t); setAccent.t = setTimeout(async () => { S.settings = Object.assign(S.settings, await window.api.settings('accent', hex)); }, 120);
  };
  for (const hex of PRESETS) {
    const b = h('button', { class: 'sw' + (hex.toLowerCase() === s.accent.toLowerCase() ? ' on' : ''), style: `background:${hex}`, title: hex, onclick: (e) => { setAccent(hex, e.currentTarget); burst(e.currentTarget, 10, hex); } });
    sws.append(b);
  }
  const picker = h('input', { type: 'color', value: s.accent });
  const custom = h('label', { class: 'sw custom' + (PRESETS.some(p => p.toLowerCase() === s.accent.toLowerCase()) ? '' : ' on'), title: T('Eigene Farbe') }, ico('plus'), picker);
  picker.addEventListener('input', () => setAccent(picker.value, custom));
  sws.append(custom);
  const tintT = h('button', { class: 'toggle' + (s.tint !== false ? ' on' : ''), onclick: async () => { const on = !tintT.classList.contains('on'); tintT.classList.toggle('on', on); S.settings.tint = on; paint(); S.settings = Object.assign(S.settings, await window.api.settings('tint', on)); } });
  const c4 = card('moon', T('Design & Farben'),
    themeSegs = segs([['dark', T('Dunkel')], ['light', T('Hell')]], body.classList.contains('dark') ? 'dark' : 'light', v => { if (!body.classList.contains(v)) switchTheme(); }),
    h('div', { class: 'srow' }, h('span', {}, T('Akzentfarbe')), hexv), sws,
    h('div', { class: 'srow' }, h('p', {}, T('Hintergrund leicht in der Akzentfarbe tönen')), tintT));
  const eng = h('div', { class: 'engine-grid' });
  for (const [k, name] of Object.entries(s.engines || {})) eng.append(h('button', { class: k === s.search ? 'on' : '', onclick: async (e) => { $$('button', eng).forEach(b => b.classList.toggle('on', b === e.currentTarget)); S.settings = await window.api.settings('search', k); setPlaceholder(); } }, name));
  const c6 = card('search', T('Suchmaschine'), eng);
  const langs = h('div', { class: 'engine-grid' });
  for (const [k, name] of Object.entries(I18N.LANGS)) langs.append(h('button', { class: k === I18N.getLang() ? 'on' : '', onclick: async () => { S.settings = await window.api.settings('lang', k); applyLanguage(); } }, name));
  const c7 = card('globe', T('Sprache'), langs);
  const redT = h('button', { class: 'toggle' + (s.reduceMotion ? ' on' : ''), onclick: async () => { const on = !redT.classList.contains('on'); redT.classList.toggle('on', on); body.classList.toggle('reduce', on); S.settings = await window.api.settings('reduceMotion', on); } });
  const sleepT = h('button', { class: 'toggle' + (s.tabSleep !== false ? ' on' : ''), onclick: async () => { const on = !sleepT.classList.contains('on'); sleepT.classList.toggle('on', on); S.settings = await window.api.settings('tabSleep', on); } });

  const c9 = card('shieldlock', T('Sicherheit & Datenschutz'),
    tog('httpsFirst', T('Immer HTTPS versuchen'), T('Unsichere http Links werden automatisch auf https umgestellt, wenn die Seite das kann.')),
    tog('gpc', T('Seiten bitten, mich nicht zu tracken'), T('Sendet das Global Privacy Control Signal mit.')),
    tog('cleanUrls', T('Tracking aus Links entfernen'), T('Entfernt Dinge wie utm_source oder fbclid aus Adressen.')),
    tog('keepLogin', T('Angemeldet bleiben'), T('Logins bleiben nach dem Neustart erhalten, verschlüsselt gespeichert.')),
    tog('clearHistoryOnExit', T('Verlauf beim Schließen löschen'), null),
    tog('clearCookiesOnExit', T('Cookies beim Schließen löschen'), T('Meldet dich bei allen Seiten ab, wenn du den Browser schließt.')));
  const permList = h('div', { class: 'permlist' });
  const drawPerms = () => {
    permList.innerHTML = '';
    const entries = Object.entries(S.settings.perms || {}).flatMap(([o, m]) => Object.entries(m).map(([k, v]) => [o, k, v]));
    if (!entries.length) { permList.append(h('p', {}, T('Noch keine Website hat nach Berechtigungen gefragt.'))); return; }
    for (const [o, k, v] of entries) {
      const row = h('div', { class: 'kv' }, h('span', { class: 'v', style: 'font-family:inherit' }, o.replace(/^https:\/\//, '') + ' · ' + T(PERM_NAMES[k] || k)),
        h('span', { class: 'permstate ' + v }, v === 'allow' ? T('Erlaubt') : T('Blockiert')),
        h('button', { class: 'mini press', title: T('Entfernen'), onclick: async () => { S.settings = await window.api.settings('permRemove', [o, k]); drawPerms(); } }, ico('x')));
      permList.append(row);
    }
  };
  drawPerms();
  const c10 = card('globe', T('Website Berechtigungen'), h('p', {}, T('Kamera, Mikrofon, Standort und Benachrichtigungen werden nur nach deiner Erlaubnis freigegeben.')), permList);
  const c11 = card('lock', T('Tresor'),
    h('div', {}, T('Automatisch sperren nach')),
    segs([[5, '5 min'], [15, '15 min'], [30, '30 min'], [60, '60 min'], [0, T('Beim Schließen')]].map(([v, l]) => [String(v), l]), String(s.vaultLock ?? 15), async v => { S.settings = await window.api.settings('vaultLock', +v); }),
    tog('lockOnSleep', T('Sperren, wenn Windows gesperrt wird'), T('Auch beim Ruhezustand.')));
  const c12 = card('monitor', T('System'),
    tog('autostart', T('Mit Windows starten'), null),
    tog('startMinimized', T('Minimiert starten'), T('Nur beim automatischen Start.')),
    h('p', {}, T('Strg+Umschalt+N öffnet einen privaten Tab. Der speichert keinen Verlauf und vergisst Cookies, sobald du ihn schließt.')));
  // sidebar + workspaces
  const wsBox = h('div', { class: 'permlist' });
  const drawWs = () => {
    wsBox.innerHTML = '';
    const list = S.settings.workspaces || [];
    for (const w of list) {
      const inp = h('input', { class: 'field', value: w.name });
      inp.onchange = async () => { S.settings = await window.api.feat('wsRename', { id: w.id, name: inp.value }); };
      wsBox.append(h('div', { class: 'wsrow' }, h('i', { class: 'wsdot', style: `width:10px;height:10px;border-radius:3px;background:${w.color};flex:none` }), inp,
        list.length > 1 ? h('button', { class: 'mini press', title: T('Entfernen'), onclick: async () => { S.settings = await window.api.feat('wsDelete', w.id); drawWs(); } }, ico('x')) : null));
    }
    wsBox.append(h('button', { class: 'btn', onclick: async () => { S.settings = await window.api.feat('wsAdd'); drawWs(); } }, ico('plus'), T('Neuer Arbeitsbereich')));
  };
  drawWs();
  const c13 = card('monitor', T('Seitenleiste & Arbeitsbereiche'),
    tog('sidebar', T('Seitenleiste mit Web Apps'), T('WhatsApp, Discord, Spotify und mehr immer griffbereit am linken Rand.')),
    h('div', {}, T('Arbeitsbereiche')), h('p', {}, T('Jeder Bereich hat eigene Tabs. Wechseln oben links neben dem Logo.')), wsBox);
  // focus mode
  const fSites = h('textarea', { class: 'notearea', style: 'min-height:90px' });
  fSites.value = (S.focus?.sites || s.focus?.sites || []).join('\n');
  fSites.onchange = async () => { renderFocus(await window.api.feat('focusSites', fSites.value.split(/[\s,]+/).filter(Boolean))); toast(T('Gespeichert')); };
  const fBtns = h('div', { class: 'engine-grid', style: 'grid-template-columns:repeat(4,1fr)' },
    ...[25, 50, 90].map(m => h('button', { onclick: async (e) => { renderFocus(await window.api.feat('focusStart', m)); burst(e.currentTarget, 10); toast(T('Fokus Modus für {0} Minuten', m)); } }, m + ' min')),
    h('button', { onclick: async () => renderFocus(await window.api.feat('focusStart', 0)) }, T('Aus')));
  const c14 = card('target', T('Fokus Modus'), h('p', {}, T('Blockt ablenkende Seiten für eine feste Zeit. Eine Seite pro Zeile.')), fBtns, fSites);
  // updates + default browser
  const updMsg = h('p', {}, '');
  const c15 = card('upload', T('Updates & Standardbrowser'),
    h('div', { class: 'srow' }, h('span', { style: 'color:var(--muted)' }, T('Version')), h('span', { class: 'hexval' }, 'v' + (s.version || '1.0.0'))),
    S.brand.updateRepo ? tog('checkUpdates', T('Automatisch nach Updates schauen'), T('Fragt einmal beim Start bei GitHub nach einer neuen Version.')) : null,
    S.brand.updateRepo ? h('button', { class: 'btn', onclick: async () => { updMsg.textContent = T('Prüfe…'); const r = await window.api.feat('checkUpdate'); updMsg.textContent = !r ? T('Konnte nicht prüfen') : r.none ? T('Du hast die neueste Version') : T('Version {0} ist verfügbar', r.version); } }, T('Jetzt nach Updates suchen')) : null,
    S.brand.updateRepo ? updMsg : null,
    s.installed ? h('button', { class: 'btn primary', onclick: () => window.api.feat('defaultBrowser') }, T('Als Standardbrowser festlegen'))
      : h('p', {}, T('Als Standardbrowser festlegen geht nur mit der Installer Version, nicht mit der portablen EXE.')));
  const archSeg = segs([['0', T('Nie')], ['3', '3 d'], ['7', '7 d'], ['14', '14 d'], ['30', '30 d']], String(s.archiveDays ?? 7), async v => { await window.api.feat2('archiveDays', +v); S.settings.archiveDays = +v; });
  const c8 = card('rocket', T('Leistung'),
    h('div', {}, h('div', {}, T('Alte Tabs archivieren nach')), h('p', {}, T('Tabs, die du so lange nicht angeschaut hast, schließen sich und landen im Verlauf unter Archivierte Tabs.'))), archSeg,
    h('div', { class: 'srow' }, h('div', {}, h('div', {}, T('Animationen reduzieren')), h('p', {}, T('Spart Leistung auf schwächeren PCs.'))), redT),
    h('div', { class: 'srow' }, h('div', {}, h('div', {}, T('Inaktive Tabs schlafen legen')), h('p', {}, T('Tabs, die du 20 Minuten nicht benutzt, geben ihren Speicher frei und laden beim Öffnen neu.'))), sleepT));
  const c16 = card('folder', T('Tabs & Downloads'),
    tog('tabPreview', T('Tab Vorschau'), T('Zeigt ein kleines Bild der Seite, wenn du mit der Maus über einen Tab gehst.'), () => S.tabs.forEach(renderTab)),
    tog('dupWarn', T('Doppelte Tabs melden'), T('Sagt Bescheid, wenn eine Seite schon in einem anderen Tab offen ist.')),
    tog('liquidScroll', T('Flüssige Scrollleiste'), T('Eigene Scrollleiste mit leichter Verzögerung und Wackel Physik, auch auf Webseiten. Gilt für neu geladene Seiten.')),
    tog('sortDownloads', T('Downloads sortieren'), T('Legt Bilder, Videos, Musik, Dokumente, Archive und Programme automatisch in eigene Unterordner.')));
  const c5 = card('key', T('Daten & Sicherheit'),
    h('p', {}, T('Verlauf, Lesezeichen und Einstellungen sind auf deinem PC mit Windows Verschlüsselung (DPAPI) an dein Konto gebunden. Passwörter liegen extra im Tresor mit Master Passwort.')),
    holdButton(T('Alle Browserdaten löschen (halten)'), async () => { await window.api.settings('clearAll'); toast(T('Verlauf, Cookies und Cache gelöscht')); }));
  const cLock = lockCard();
  const sc = h('div', { class: 'scroll' }, h('div', { class: 'inner' }, h('div', { class: 'sbox' }, c7, c4, c1, c6, c2, c13, c14, c9, cLock, c10, c11, c3, c12, c16, c15, c8, c5,
    h('p', { style: 'text-align:center;color:var(--faint);font-size:11px;margin:6px 0 0' }, `${BN} ${s.version || ''}${S.brand.footer ? ' · ' + S.brand.footer : ''}`))));
  p.append(h('div', { class: 'pane-head' }, h('h3', {}, T('Einstellungen'))), sc);
  elastic(sc);
  stagger($$('.scard', p));
  setOdo($('#odoTotal'), S.blockedTotal);
}

/* =====================================================================
   FEATURES (UI)
   ===================================================================== */
/* ---------- find in page ---------- */
const findIn = $('#findIn');
function openFind() {
  S.findOpen = true; body.classList.add('finding');
  findIn.value = window.getSelection().toString() || findIn.value;
  setTimeout(() => { findIn.focus(); findIn.select(); if (findIn.value) doFind(true, false); }, 20);
}
function closeFind() {
  S.findOpen = false; body.classList.remove('finding'); $('#findCount').textContent = '';
  window.api.tab('find', S.active, null); window.api.tab('focus', S.active);
}
function doFind(forward = true, next = true) {
  if (!findIn.value) { $('#findCount').textContent = ''; return window.api.tab('find', S.active, null); }
  window.api.tab('find', S.active, { text: findIn.value, forward, next });
}
let findT = 0;
findIn.addEventListener('input', () => { clearTimeout(findT); findT = setTimeout(() => doFind(true, false), 90); });
findIn.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); doFind(!e.shiftKey, true); }
  else if (e.key === 'Escape') { e.preventDefault(); closeFind(); }
});
$('#findUp').onclick = () => doFind(false, true);
$('#findDown').onclick = () => doFind(true, true);
$('#findClose').onclick = closeFind;
$('#findAll').onclick = () => { S.tabQuery = findIn.value; openPanel('tabsearch'); };
window.api.on('find:result', (r) => {
  if (r.id !== S.active || !r.final) return;
  const c = $('#findCount'); c.textContent = r.total ? `${r.active}/${r.total}` : '0/0';
  c.classList.toggle('none', !r.total && !!findIn.value);
  if (!r.total && findIn.value) { const f = $('#findbar'); f.classList.remove('shake'); void f.offsetWidth; f.animate([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], { duration: 260 }); }
});

/* ---------- toolbar extras ---------- */
$('#zoomBtn').onclick = () => window.api.tab('zoom', S.active, 0);
$('#readerBtn').onclick = () => window.api.tab('reader', S.active);
$('#toolsBtn').onclick = () => window.api.feat('toolsMenu');

/* ---------- tab groups ---------- */
function renderGroups(d) {
  S.groups = d.groups || {};
  $$('.gchip', tabsEl).forEach(c => c.remove());
  const seen = new Set();
  for (const id of d.order) {
    const el = tabEl(id); if (!el) continue;
    const gid = d.members[id];
    const tb = S.tabs.get(id); if (tb) tb.group = gid;
    if (!gid || !S.groups[gid]) { el.removeAttribute('data-group'); el.style.removeProperty('--gc'); el.classList.remove('gcollapsed'); continue; }
    const g = S.groups[gid];
    el.dataset.group = gid; el.style.setProperty('--gc', g.color);
    el.classList.toggle('gcollapsed', !!g.collapsed && id !== S.active);
    if (!seen.has(gid)) {
      seen.add(gid);
      const count = d.order.filter(x => d.members[x] === gid).length;
      const name = h('span', {}, g.name);
      const chip = h('div', { class: 'gchip' + (g.collapsed ? ' collapsed' : ''), 'data-count': count, style: `--gc:${g.color}`, title: T('Klicken: ein oder ausklappen. Doppelklick: umbenennen') },
        name);
      chip.onclick = () => window.api.feat('groupToggle', gid);
      chip.oncontextmenu = (e) => { e.preventDefault(); window.api.feat('groupMenu', gid); };
      chip.ondblclick = (e) => {
        e.stopPropagation(); name.contentEditable = 'true'; name.focus(); document.getSelection().selectAllChildren(name);
        const done = () => { name.contentEditable = 'false'; window.api.feat('groupRename', { id: gid, name: name.textContent.trim() }); };
        name.onblur = done; name.onkeydown = (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); name.blur(); } };
      };
      tabsEl.insertBefore(chip, el);
    }
  }
  tabWidths(); followIndicator(400);
}
window.api.on('groups', renderGroups);

/* ---------- split view ---------- */
window.api.on('split', (sp) => { S.split = sp; for (const t of S.tabs.values()) renderTab(t); });

/* ---------- workspaces ---------- */
$('#wsBtn').onclick = () => window.api.feat('wsMenu');
window.api.on('workspace', (w) => {
  S.ws = w; const cur = w.list.find(x => x.id === w.current) || w.list[0];
  $('#wsBtn').style.display = w.list.length > 1 ? '' : 'none';
  if (cur) { $('#wsName').textContent = cur.name; $('#wsBtn').style.setProperty('--wsc', cur.color); }
  tabWidths();
});

/* ---------- sidebar web apps ---------- */
function renderSidebar(sb) {
  S.sidebar = sb;
  body.classList.toggle('has-sidebar', !!sb.enabled);
  const box = $('#sideApps'); box.innerHTML = '';
  for (const a of sb.apps) {
    const host = hostOf(a.url);
    const icon = a.favicon ? h('img', { src: a.favicon, alt: '' }) : h('span', { class: 'sl' }, (a.name[0] || '?').toUpperCase());
    if (icon.tagName === 'IMG') icon.onerror = () => icon.replaceWith(h('span', { class: 'sl' }, (a.name[0] || '?').toUpperCase()));
    const b = h('button', { class: 'sapp press' + (sb.open === a.id ? ' on' : ''), title: a.name || host }, icon, a.unread ? h('span', { class: 'ub' }, a.unread > 99 ? '99+' : String(a.unread)) : null);
    b.onclick = () => window.api.feat('sideToggle', a.id);
    b.oncontextmenu = (e) => { e.preventDefault(); window.api.feat('sideMenu', a.id); };
    box.append(b);
  }
  syncLayout();
}
$('#sideAdd').onclick = () => window.api.feat('sideAdd');
window.api.on('sidebar', renderSidebar);
window.api.on('layout:left', (px) => body.style.setProperty('--left', px + 'px'));
setInterval(async () => { if (S.sidebar && S.sidebar.enabled && S.sidebar.apps.length) { const sb = await window.api.feat('sidebar'); if (JSON.stringify(sb.apps.map(a => a.unread)) !== JSON.stringify(S.sidebar.apps.map(a => a.unread))) renderSidebar(sb); } }, 8000);

/* ---------- focus mode ---------- */
let focusTick = 0;
function renderFocus(f) {
  S.focus = f; clearInterval(focusTick);
  const pill = $('#focusPill');
  pill.classList.toggle('show', f.until > Date.now());
  const tick = () => {
    const left = Math.max(0, f.until - Date.now());
    if (!left) { pill.classList.remove('show'); clearInterval(focusTick); return; }
    const m = Math.floor(left / 60000), sec = Math.floor(left / 1000) % 60;
    $('#focusTime').textContent = `${m}:${String(sec).padStart(2, '0')}`;
  };
  if (f.until > Date.now()) { tick(); focusTick = setInterval(tick, 1000); }
}
$('#focusPill').onclick = async () => { renderFocus(await window.api.feat('focusStart', 0)); toast(T('Fokus Modus beendet')); };
window.api.on('focus', renderFocus);

/* ---------- updates, toasts from main ---------- */
window.api.on('update', (u) => {
  S.update = u; const p = $('#updPill'); $('#updText').textContent = 'v' + u.version; p.classList.add('show');
  p.onclick = () => window.api.feat('openUrl', u.url);
});
window.api.on('toast', (m) => toast(T(m)));
window.api.on('open-panel', (p) => openPanel(p));
window.api.on('shot', (s) => {
  const t = h('div', { class: 'toast' }, h('span', { class: 'tmsg' }, T('Screenshot gespeichert')), h('button', { onclick: () => window.api.feat('showFile', s.path) }, T('Zeigen')));
  $('#toasts').append(t); if (!S.panel) openPanel('downloads');
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 6000);
});

/* ---------- notes per site ---------- */
async function renderNotes() {
  const p = panes.notes; p.innerHTML = '';
  const d = await window.api.feat('noteGet');
  const saved = h('span', { class: 'saved' });
  const area = h('textarea', { class: 'notearea', placeholder: T('Schreib hier, was du dir zu dieser Seite merken willst…') });
  area.value = d.text;
  let tm = 0;
  area.oninput = () => { saved.textContent = ''; clearTimeout(tm); tm = setTimeout(async () => { await window.api.feat('noteSet', { host: d.host, text: area.value }); saved.textContent = T('Gespeichert'); saved.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); }, 500); };
  const others = d.all.filter(n => n.host !== d.host);
  const list = h('div', {});
  for (const n of others) {
    const row = h('div', { class: 'row' }, h('div', { class: 'rc', onclick: () => window.api.tab('go', S.active, 'https://' + n.host) },
      h('div', { class: 'ricon' }, letterIcon('https://' + n.host)),
      h('div', { class: 'rtext' }, h('div', { class: 'rtitle' }, n.host), h('div', { class: 'rsub' }, n.text.slice(0, 80)))));
    swipeable(row, async () => { await collapse(row); await window.api.feat('noteDel', n.host); toast(T('Notiz gelöscht'), async () => { await window.api.feat('noteSet', { host: n.host, text: n.text }); renderNotes(); }); });
    list.append(row);
  }
  const sc = h('div', { class: 'scroll' }, h('div', { class: 'inner' }, h('div', { class: 'sbox' },
    d.host ? h('div', { class: 'srow' }, h('span', { class: 'notehost' }, d.host), saved) : h('p', { style: 'color:var(--muted);margin:0' }, T('Öffne eine Website, um dir dazu etwas zu notieren.')),
    d.host ? area : null,
    others.length ? h('div', { class: 'vsection' }, T('Notizen zu anderen Seiten')) : null, list)));
  p.append(h('div', { class: 'pane-head' }, h('h3', {}, T('Notizen'))), sc);
  elastic(sc);
  if (d.host) setTimeout(() => area.focus(), 80);
}

/* ---------- time statistics ---------- */
const fmtDur = (sec) => sec >= 3600 ? `${Math.floor(sec / 3600)} h ${Math.round(sec % 3600 / 60)} min` : sec >= 60 ? `${Math.round(sec / 60)} min` : `${sec} s`;
async function renderStats() {
  const p = panes.stats; p.innerHTML = '';
  const d = await window.api.feat('stats');
  const todayTotal = d.today.reduce((a, x) => a + x[1], 0);
  const max = Math.max(1, ...d.days.map(x => x.total));
  const week = h('div', { class: 'week' }, d.days.map((x, i) => h('div', { class: 'wd' + (i === d.days.length - 1 ? ' today' : '') },
    h('i', { style: `height:${Math.max(3, x.total / max * 70)}px;animation-delay:${i * 50}ms`, title: fmtDur(x.total) }),
    h('span', {}, new Date(x.day).toLocaleDateString(I18N.locale(), { weekday: 'short' })))));
  const bars = (list) => { const m = Math.max(1, ...list.map(x => x[1])); return h('div', { class: 'bars' }, list.map(([host, sec], i) => h('div', { class: 'barrow' }, h('span', { class: 'bn' }, host), h('span', { class: 'bv' }, fmtDur(sec)), h('div', { class: 'bt' }, h('i', { style: `width:${sec / m * 100}%;animation-delay:${i * 40}ms` }))))); };
  const sc = h('div', { class: 'scroll' }, h('div', { class: 'inner' }, h('div', { class: 'sbox' },
    h('div', { class: 'scard' }, h('p', {}, T('Heute im Browser')), h('div', { class: 'bignum' }, fmtDur(todayTotal)), week),
    h('div', { class: 'scard' }, h('h4', {}, T('Heute')), d.today.length ? bars(d.today) : h('p', {}, T('Noch nichts gezählt.'))),
    h('div', { class: 'scard' }, h('h4', {}, T('Letzte 7 Tage')), d.week.length ? bars(d.week) : h('p', {}, T('Noch nichts gezählt.'))),
    h('p', { style: 'color:var(--faint);font-size:11px;margin:0;text-align:center' }, T('Gezählt wird nur, wenn das Fenster aktiv ist. Bleibt auf deinem PC, private Tabs zählen nicht.')),
    holdButton(T('Statistik löschen (halten)'), async () => { await window.api.feat('statsClear'); renderStats(); }))));
  p.append(h('div', { class: 'pane-head' }, h('h3', {}, T('Statistik'))), sc);
  elastic(sc);
}
/* ---------- link preview ---------- */
window.api.on('peek', (p) => {
  body.classList.toggle('peeking', !!p);
  if (p) $('#peekTitle').textContent = p.title || p.url;
});
$('#peekClose').onclick = () => window.api.feat2('peekClose');
$('#peekTab').onclick = () => window.api.feat2('peekTab');
$('#peek').addEventListener('click', (e) => { if (e.target.id === 'peek') window.api.feat2('peekClose'); });

/* ---------- dead pages: offer the archived version ---------- */
window.api.on('page404', (p) => {
  if (p.id !== S.active) return;
  const bar = $('#infobar'); bar.innerHTML = '';
  const close = () => { body.classList.remove('info'); syncLayout(); };
  bar.append(h('span', { class: 'ico', html: ICON.globe }), h('span', { class: 'msg' }, T('Diese Seite gibt es nicht mehr. Im Internet Archive nachschauen?')),
    h('button', { class: 'btn primary press', onclick: () => { window.api.feat2('wayback', p.id); close(); } }, T('Archivierte Version')),
    h('button', { class: 'btn ghost press', onclick: close }, T('Nicht jetzt')));
  body.classList.add('info'); syncLayout();
  setTimeout(() => { if (bar.contains(document.activeElement) === false) close(); }, 15000);
});

/* ---------- watched pages ---------- */
const WATCH_EVERY = [[15, '15 min'], [60, '1 h'], [180, '3 h'], [720, '12 h'], [1440, '24 h']];
function relTime(ms) {
  if (!ms) return T('noch nie');
  const m = Math.round((Date.now() - ms) / 60000);
  return m < 1 ? T('gerade eben') : m < 60 ? T('vor {0} min', m) : m < 1440 ? T('vor {0} h', Math.round(m / 60)) : new Date(ms).toLocaleDateString(I18N.locale());
}
window.api.on('watches', (list) => {
  S.watches = list;
  $('#seg button[data-p="watch"]').classList.toggle('hasnew', list.some(w => w.changed));
  if (S.panel === 'watch') drawWatch();
});
function renderWatch() {
  const p = panes.watch; p.innerHTML = '';
  p.append(h('div', { class: 'pane-head' }, h('h3', {}, T('Beobachtete Seiten')),
      h('button', { class: 'btn primary', onclick: () => window.api.feat2('watch') }, ico('plus'), T('Diese Seite'))),
    h('div', { class: 'scroll' }, h('div', { class: 'inner' })));
  elastic($('.scroll', p));
  window.api.feat2('watches').then(l => { S.watches = l; drawWatch(true); });
}
function drawWatch(enter) {
  const inner = $('.scroll .inner', panes.watch); if (!inner) return;
  inner.innerHTML = '';
  const list = S.watches || [];
  if (!list.length) { inner.append(emptyState(T('Noch nichts beobachtet'), T('Öffne eine Seite und klick auf Diese Seite. Du bekommst eine Nachricht, sobald sich dort etwas ändert, z. B. ein Preis.'))); return; }
  const rows = list.map(w => {
    const every = h('select', { class: 'field', style: 'height:28px;width:auto;padding:0 6px;font-size:11.5px' }, WATCH_EVERY.map(([v, l]) => h('option', { value: v, selected: v === w.every ? '' : null }, T('alle {0}', l))));
    every.onchange = async () => { S.watches = await window.api.feat2('watchEvery', { id: w.id, every: +every.value }); };
    const row = h('div', { class: 'row' + (w.changed ? ' changed' : '') },
      h('div', { class: 'rc', style: 'flex-wrap:wrap', onclick: (e) => { if (e.target.closest('select, button')) return; window.api.feat2('watchOpen', w.id); } },
        h('div', { class: 'ricon' }, letterIcon(w.url)),
        h('div', { class: 'rtext' }, h('div', { class: 'rtitle' }, w.title), h('div', { class: 'rsub' }, hostOf(w.url)),
          h('div', { class: 'watchmeta' }, w.error ? '⚠ ' + w.error : T('Geprüft {0}', relTime(w.lastCheck)) + (w.lastChange ? ' · ' + T('geändert {0}', relTime(w.lastChange)) : '')),
          w.changed && w.snippet ? h('div', { class: 'watchchg' }, '„' + w.snippet + '“') : null),
        h('div', { style: 'display:flex;flex-direction:column;gap:4px;align-items:flex-end' }, every,
          h('button', { class: 'mini press', title: T('Jetzt prüfen'), onclick: async (e) => { const b = e.currentTarget; b.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], { duration: 900, iterations: 3 }); S.watches = await window.api.feat2('watchNow', w.id); drawWatch(); }, html: '<svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2.05-4.95"/><path d="M19 4.5V8h-3.5"/></svg>' }))));
    swipeable(row, async () => { await collapse(row); S.watches = await window.api.feat2('watchDel', w.id); if (!S.watches.length) drawWatch(); });
    return row;
  });
  inner.append(...rows); if (enter) stagger(rows);
}

/* ---------- search in all tabs ---------- */
function renderTabSearch() {
  const p = panes.tabsearch; p.innerHTML = '';
  const q = h('input', { class: 'field', placeholder: T('In allen offenen Tabs suchen'), value: S.tabQuery || '' });
  const res = h('div', { class: 'inner' });
  let tm = 0;
  const run = async () => {
    S.tabQuery = q.value;
    if (q.value.trim().length < 2) { res.innerHTML = ''; return; }
    res.innerHTML = ''; res.append(skeleton(4));
    const list = await window.api.feat2('searchTabs', q.value);
    res.innerHTML = '';
    if (!list.length) { res.append(emptyState(T('Nix gefunden'), T('Kein offener Tab enthält diesen Text.'))); return; }
    const ql = q.value.trim();
    const mark = (txt) => { const out = h('div', { class: 'snip' }); const low = txt.toLowerCase(), k = ql.toLowerCase(); let i = 0, j; while ((j = low.indexOf(k, i)) !== -1) { out.append(txt.slice(i, j), h('mark', {}, txt.slice(j, j + k.length))); i = j + k.length; } out.append(txt.slice(i)); return out; };
    const rows = list.map(r => h('div', { class: 'row' }, h('div', { class: 'rc', style: 'align-items:flex-start', onclick: () => window.api.feat2('gotoTab', { id: r.id, q: ql }) },
      h('div', { class: 'ricon' }, favImg(r.favicon, r.url)),
      h('div', { class: 'rtext' }, h('div', { class: 'rtitle' }, r.title), h('div', { class: 'rsub' }, T('{0} Treffer', r.count) + ' · ' + hostOf(r.url)), ...r.snips.map(mark)))));
    res.append(...rows); stagger(rows);
  };
  q.oninput = () => { clearTimeout(tm); tm = setTimeout(run, 250); };
  p.append(h('div', { class: 'pane-head' }, h('div', { class: 'search' }, ico('search'), q)), h('div', { class: 'scroll' }, res));
  elastic($('.scroll', p));
  setTimeout(() => { q.focus(); if (q.value) run(); }, 60);
}
/* =====================================================================
   EVENTS FROM MAIN
   ===================================================================== */

api.on('tab:created', (t) => addTab(t));
api.on('tab:closed', (id) => removeTab(id));
api.on('tab:active', (id) => setActive(id));
api.on('tab:update', (t) => {
  const cur = S.tabs.get(t.id); if (!cur) return;
  Object.assign(cur, t); renderTab(cur);
  if (t.id === S.active) applyActive(cur, t);
});
api.on('blocked', (b) => {
  S.blockedTotal = b.total;
  if (b.tab !== S.blockedTab) { S.blockedTab = b.tab; setOdo($('#odo'), b.tab); const t = S.tabs.get(S.active); if (t) t.blocked = b.tab; }
  const ot = $('#odoTotal'); if (ot) setOdo(ot, b.total);
  $('#shield').title = T('Adblocker: {0} auf dieser Seite, {1} insgesamt', S.blockedTab, b.total.toLocaleString(I18N.locale()));
});
api.on('dl:update', updateDownload);
api.on('dl:started', () => { const b = $('#dlBtn'); b.animate([{ transform: 'translateY(-6px)' }, { transform: 'translateY(2px)' }, { transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.34,1.56,.64,1)' }); });
api.on('cred-offer', showCredOffer);
api.on('perm-request', showPermRequest);
api.on('shortcut', shortcut);
api.on('focus-address', () => setTimeout(() => addr.focus(), 30));
api.on('win:state', (s) => { body.classList.toggle('maxed', s.maximized); body.classList.toggle('winfull', s.fullscreen); });
api.on('vault:locked', () => { S.vault.unlocked = false; if (S.panel === 'vault') renderVault(); });
api.on('vault:unlocked', () => { S.vault.unlocked = true; });
api.on('fullscreen', () => {});

(async () => {
  const init = await api.init();
  S.settings = init.settings; S.brand = init.brand; S.applock = init.applock || S.applock; S.focus = init.settings.focus; S.blockedTotal = init.blocked; S.downloads = init.downloads || [];
  document.title = S.brand.name; $('.brand').title = S.brand.name;
  body.classList.remove('dark', 'light'); body.classList.add(init.settings.theme === 'light' ? 'light' : 'dark');
  I18N.setLang(S.settings.lang || 'en');
  body.classList.toggle('reduce', !!S.settings.reduceMotion);
  paint(); relabel(); setPlaceholder();
  body.classList.toggle('adoff', !init.settings.adblock);
  body.classList.toggle('maxed', !!init.maximized);
  setOdo($('#odo'), 0);
  fitStrip();
  showLock(S.applock);
  api.ready();
})();
window.addEventListener('blur', () => { if (document.activeElement === addr) addr.blur(); });


/* =====================================================================
   FEATURES 3 (UI): tab preview, QR code, duplicates, colour picker, password generator
   ===================================================================== */
let tipTimer = 0, tipOn = false;
function tipEnter(id, el) {
  if (!S.settings.tabPreview || id === S.active || document.body.classList.contains('dragging')) return;
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => {
    if (!el.isConnected || !el.matches(':hover')) return;
    const r = el.getBoundingClientRect(); tipOn = true;
    window.api.feat3('tip', { id, x: r.left + r.width / 2 });
  }, tipOn ? 60 : 480);
}
function tipLeave() {
  clearTimeout(tipTimer);
  if (!tipOn) return;
  tipTimer = setTimeout(() => { tipOn = false; window.api.feat3('tipHide'); }, 80);
}
$('#tabs').addEventListener('pointerleave', () => { clearTimeout(tipTimer); if (tipOn) { tipOn = false; window.api.feat3('tipHide'); } });

function openQr() { const r = $('#qrBtn').getBoundingClientRect(); window.api.feat3('qr', { x: r.right || undefined }); }
$('#qrBtn').onclick = openQr;

window.api.on('dup', (d) => {
  if (d.id !== S.active) return;
  const bar = $('#infobar'); bar.innerHTML = '';
  const close = () => { body.classList.remove('info'); syncLayout(); };
  bar.append(h('span', { class: 'ico', html: ICON.copy }), h('span', { class: 'msg' }, T('Diese Seite ist schon offen: '), h('b', {}, d.title)),
    h('button', { class: 'btn primary press', onclick: () => { close(); window.api.feat3('dupSwitch', d); } }, T('Zum Tab wechseln')),
    h('button', { class: 'btn ghost press', onclick: close }, T('Beide behalten')));
  body.classList.add('info'); syncLayout();
  setTimeout(() => { if (!bar.contains(document.activeElement)) close(); }, 9000);
});

window.api.on('picked', (hex) => {
  const t = h('div', { class: 'toast' }, h('span', { class: 'swatch', style: `background:${hex}` }), h('span', { class: 'tmsg' }, T('{0} kopiert', hex)));
  $('#toasts').append(t);
  if (!S.panel) openPanel('pwgen'); else if (S.panel === 'pwgen') renderPwGen();
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 3500);
});

async function renderPwGen() {
  const p = panes.pwgen; p.innerHTML = '';
  let { pw, opts } = await window.api.feat3('pwGen');
  const out = h('div', { class: 'pwout' });
  const paint = () => {
    out.innerHTML = '';
    for (const ch of pw) out.append(h('span', { class: /[0-9]/.test(ch) ? 'd' : /[A-Za-z]/.test(ch) ? '' : 'y' }, ch));
    const st = strength(pw); meterBar.style.setProperty('--w', (st / 4 * 100) + '%'); meterBar.dataset.s = st;
  };
  const meterBar = h('div', { class: 'pwmeter' });
  const regen = async (o) => { const r = await window.api.feat3('pwGen', o || opts); pw = r.pw; opts = r.opts; paint(); out.animate([{ opacity: .3, transform: 'scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.22,1,.36,1)' }); };
  const lenVal = h('span', { class: 'hexval' }, String(opts.len));
  const range = h('input', { type: 'range', min: 8, max: 64, value: opts.len, class: 'range' });
  range.oninput = () => { lenVal.textContent = range.value; };
  range.onchange = () => regen(Object.assign({}, opts, { len: +range.value }));
  const optTog = (key, label) => {
    const b = h('button', { class: 'toggle' + (opts[key] ? ' on' : ''), onclick: () => { const on = !b.classList.contains('on'); b.classList.toggle('on', on); regen(Object.assign({}, opts, { [key]: on })); } });
    return h('div', { class: 'srow' }, h('div', {}, label), b);
  };
  const copyB = h('button', { class: 'btn primary', style: 'flex:1', onclick: async (e) => { await window.api.feat3('pwCopy', pw); burst(e.currentTarget, 14); toast(T('Passwort kopiert, wird in 30s geleert')); } }, ico('copy'), T('Kopieren'));
  const colors = await window.api.feat3('colors');
  const colorCard = h('div', { class: 'scard' }, h('h4', { html: ICON.target }, T('Farbpipette')),
    h('p', {}, T('Nimm eine Farbe von der aktuellen Seite. Der Hex Code landet in der Zwischenablage.')),
    h('button', { class: 'btn', onclick: () => window.api.feat3('pick') }, T('Farbe von der Seite nehmen')),
    colors.length ? h('div', { class: 'swatches' }, ...colors.map(c => h('button', { class: 'cchip press', title: c, style: `--c:${c}`, onclick: async (e) => { await window.api.feat3('copy', c); burst(e.currentTarget, 8); toast(T('{0} kopiert', c)); } }, h('i'), h('span', {}, c)))) : null);
  const sc = h('div', { class: 'scroll' }, h('div', { class: 'inner' }, h('div', { class: 'sbox' },
    h('div', { class: 'scard' }, h('h4', { html: ICON.dice }, T('Passwort Generator')),
      out, meterBar,
      h('div', { class: 'gen' }, copyB, h('button', { class: 'btn', title: T('Neu würfeln'), onclick: (e) => { burst(e.currentTarget, 8); regen(); } }, ico('dice'), T('Neu'))),
      h('div', { class: 'srow' }, h('div', {}, T('Länge')), lenVal), range,
      optTog('digits', T('Zahlen')), optTog('symbols', T('Sonderzeichen')),
      h('p', {}, T('Wird lokal auf deinem PC erzeugt. Ähnliche Zeichen wie l, 1, O und 0 sind weggelassen. Rechtsklick in ein Passwort Feld fügt direkt eins ein.'))),
    colorCard)));
  p.append(h('div', { class: 'pane-head' }, h('h3', {}, T('Werkzeuge'))), sc);
  paint(); elastic(sc); stagger($$('.scard', p));
}

/* =====================================================================
   BROWSER LOCK (UI): lock screen with the big logo, settings card
   ===================================================================== */
S.applock = { enabled: false, locked: false };
let lockEl = null, lockTick = 0;
function fmtWait(ms) { const s = Math.ceil(ms / 1000); return s >= 60 ? T('{0} min', Math.ceil(s / 60)) : s + ' s'; }
function showLock(st) {
  S.applock = st || S.applock;
  body.classList.toggle('lockon', !!S.applock.enabled);
  if (!S.applock.locked) {
    if (lockEl) { const el = lockEl; lockEl = null; el.classList.add('out'); body.classList.remove('locked'); setTimeout(() => el.remove(), 380); }
    return;
  }
  body.classList.add('locked');
  if (S.findOpen) closeFind();
  if (lockEl) return;
  const pw = h('input', { class: 'field', type: 'password', placeholder: T('Browser Passwort'), autocomplete: 'off' });
  const msg = h('p', { class: 'lmsg' }, '');
  const go = h('button', { class: 'lgo press', title: T('Entsperren'), html: '<svg viewBox="0 0 24 24"><path d="M5 12h13M13 6.5l5.5 5.5-5.5 5.5"/></svg>' });
  const eye = h('button', { class: 'leye press', title: T('Anzeigen'), html: ICON.eye, onclick: () => { pw.type = pw.type === 'password' ? 'text' : 'password'; pw.focus(); } });
  const wait = (ms) => {
    clearInterval(lockTick); const until = Date.now() + ms; pw.disabled = go.disabled = true;
    const step = () => { const l = until - Date.now(); if (l <= 0) { clearInterval(lockTick); pw.disabled = go.disabled = false; msg.textContent = ''; pw.focus(); } else msg.textContent = T('Zu viele Versuche. Warte {0}.', fmtWait(l)); };
    step(); lockTick = setInterval(step, 1000);
  };
  const tryUnlock = async () => {
    if (!pw.value) return bad(pw);
    go.classList.add('busy');
    const r = await window.api.applock('unlock', pw.value);
    go.classList.remove('busy');
    if (r && r.ok) { pw.value = ''; if (!r.cold) showLock(Object.assign({}, S.applock, { locked: false })); return; }
    pw.select(); bad(pw);
    if (r && r.wait) wait(r.wait); else msg.textContent = T('Falsches Passwort');
  };
  go.onclick = tryUnlock;
  pw.addEventListener('keydown', e => { if (e.key === 'Enter') tryUnlock(); });
  // recovery: code + new password
  const code = h('input', { class: 'field', placeholder: 'XXXX-XXXX-XXXX-XXXX-XXXX-XXXX', autocomplete: 'off', spellcheck: false });
  const npw = h('input', { class: 'field', type: 'password', placeholder: T('Neues Passwort (mind. 6 Zeichen)') });
  const recBtn = h('button', { class: 'btn primary', onclick: async () => {
    if (!code.value.trim()) return bad(code);
    if (npw.value.length < 6) return bad(npw);
    const r = await window.api.applock('recover', { code: code.value, pw: npw.value });
    if (r && r.ok) { toast(T('Neues Passwort gesetzt')); if (!r.cold) showLock(Object.assign({}, S.applock, { locked: false })); return; }
    bad(code); if (r && r.wait) wait(r.wait); else msg.textContent = T('Code stimmt nicht');
  } }, T('Zurücksetzen und entsperren'));
  const recBox = h('div', { class: 'lrec' }, h('p', {}, T('Gib deinen Wiederherstellungscode ein und wähle ein neues Passwort.')), code, npw, recBtn);
  const forgot = h('button', { class: 'lforgot', onclick: () => { const on = lockEl.classList.toggle('rec'); forgot.textContent = on ? T('Zurück zum Passwort') : T('Passwort vergessen?'); (on ? code : pw).focus(); } }, T('Passwort vergessen?'));
  const wb = (w, ic, tt) => h('button', { class: 'wb' + (w === 'close' ? ' close' : ''), title: tt, html: ic, onclick: () => window.api.win(w) });
  lockEl = h('div', { id: 'applock' },
    h('div', { class: 'lbar' }, h('div', { class: 'drag-fill' }), h('div', { class: 'winbtns' },
      wb('min', '<svg viewBox="0 0 24 24"><path d="M6 12h12"/></svg>', T('Minimieren')),
      wb('max', '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2.5"/></svg>', T('Maximieren')),
      wb('close', ICON.x, T('Schließen')))),
    h('div', { class: 'lcenter' },
      h('div', { class: 'llogo' }, h('i', { class: 'lring' }), h('i', { class: 'lring r2' }), h('img', { src: 'logo.png', alt: '' })),
      h('h2', {}, S.brand ? S.brand.name : ''),
      h('p', { class: 'lsub' }, h('span', { html: ICON.lock }), T('Gesperrt')),
      h('div', { class: 'lform' }, h('div', { class: 'lfield' }, pw, eye), go),
      recBox, msg, forgot));
  document.body.append(lockEl);
  if (S.applock.lockedFor) wait(S.applock.lockedFor);
  setTimeout(() => pw.focus(), 60);
}
window.api.on('applock', showLock);
$('#lockBtn').onclick = () => window.api.applock('lock');

function lockCard() {
  const st = S.applock;
  const card = (icon, title, ...kids) => h('div', { class: 'scard' }, h('h4', { html: ICON[icon] }, title), ...kids);
  const rerender = async () => { S.applock = await window.api.applock('status'); body.classList.toggle('lockon', !!S.applock.enabled); renderSettings(); };
  const codeView = (c, done) => {
    const box = h('div', {}, h('p', {}, T('Dein Wiederherstellungscode. Schreib ihn auf oder speicher ihn sicher. Er wird nur dieses eine Mal angezeigt. Ohne Passwort und ohne Code sind deine Daten weg.')),
      h('div', { class: 'reccode' }, c),
      h('div', { class: 'gen' }, h('button', { class: 'btn', onclick: (e) => { navigator.clipboard.writeText(c); burst(e.currentTarget, 10); toast(T('Code kopiert')); } }, ico('copy'), T('Kopieren')),
        h('button', { class: 'btn primary', style: 'flex:1', onclick: done }, T('Fertig'))));
    return box;
  };
  if (!st.enabled) {
    const a = h('input', { class: 'field', type: 'password', placeholder: T('Browser Passwort (mind. 6 Zeichen)') });
    const b = h('input', { class: 'field', type: 'password', placeholder: T('Passwort wiederholen') });
    const holder = h('div', {}, a, b, h('button', { class: 'btn primary', style: 'width:100%', onclick: async (e) => {
      if (a.value.length < 6) return bad(a);
      if (a.value !== b.value) return bad(b);
      const r = await window.api.applock('setup', a.value);
      if (!r || !r.ok) return bad(a);
      burst(e.currentTarget, 18);
      holder.replaceWith(codeView(r.code, rerender));
    } }, ico('lock'), T('Sperre einrichten')));
    return card('lock', T('Browser Sperre'),
      h('p', {}, T('Schützt den ganzen Browser mit einem eigenen Passwort. Verlauf, Lesezeichen, Notizen, Sitzungen und Einstellungen werden damit zusätzlich verschlüsselt. Der Tresor behält sein eigenes Passwort.')),
      holder);
  }
  const idle = segs([['0', T('Nie')], ['5', '5 min'], ['15', '15 min'], ['30', '30 min'], ['60', '60 min']], String(st.idle ?? 15), async v => { S.applock = await window.api.applock('config', { idle: +v }); });
  const sleepT = h('button', { class: 'toggle' + (st.onSleep ? ' on' : ''), onclick: async () => { const on = !sleepT.classList.contains('on'); sleepT.classList.toggle('on', on); S.applock = await window.api.applock('config', { onSleep: on }); } });
  const sub = h('div', {});
  const form = (fields, label, run) => {
    sub.innerHTML = '';
    sub.append(...fields, h('div', { class: 'gen' }, h('button', { class: 'btn ghost', onclick: () => { sub.innerHTML = ''; } }, T('Abbrechen')), h('button', { class: 'btn primary', style: 'flex:1', onclick: run }, label)));
    fields[0].focus();
  };
  const pwIn = (ph) => h('input', { class: 'field', type: 'password', placeholder: ph });
  return card('lock', T('Browser Sperre'),
    h('p', {}, T('Aktiv. Der Browser fragt beim Start nach dem Passwort und deine Daten sind damit verschlüsselt.')),
    h('button', { class: 'btn primary', style: 'width:100%', onclick: () => window.api.applock('lock') }, ico('lock'), T('Jetzt sperren (Strg+Umschalt+L)')),
    h('div', {}, h('div', {}, T('Sperren nach Inaktivität'))), idle,
    h('div', { class: 'srow' }, h('div', {}, h('div', {}, T('Sperren, wenn Windows sperrt')), h('p', {}, T('Auch beim Schlafmodus.'))), sleepT),
    h('div', { class: 'gen' },
      h('button', { class: 'btn', style: 'flex:1', onclick: () => { const o = pwIn(T('Altes Passwort')), n = pwIn(T('Neues Passwort (mind. 6 Zeichen)')); form([o, n], T('Ändern'), async () => { if (n.value.length < 6) return bad(n); const r = await window.api.applock('change', { old: o.value, pw: n.value }); if (!r || !r.ok) return bad(o); toast(T('Passwort geändert')); sub.innerHTML = ''; }); } }, ico('key'), T('Passwort ändern')),
      h('button', { class: 'btn', style: 'flex:1', onclick: () => { const o = pwIn(T('Passwort')); form([o], T('Neuen Code erstellen'), async () => { const r = await window.api.applock('newCode', o.value); if (!r || !r.ok) return bad(o); sub.innerHTML = ''; sub.append(codeView(r.code, () => { sub.innerHTML = ''; })); }); } }, h('span', { html: ICON.shieldlock, style: 'display:grid' }), T('Neuer Code'))),
    sub,
    holdButton(T('Sperre entfernen (halten)'), () => { const o = pwIn(T('Passwort zum Entfernen')); form([o], T('Entfernen'), async () => { const r = await window.api.applock('remove', o.value); if (!r || !r.ok) return bad(o); toast(T('Browser Sperre entfernt')); rerender(); }); }));
}

/* =====================================================================
   FEATURES 4 (UI): shortcuts, panels as tabs, drag and drop, popups, My pages
   ===================================================================== */
function uiExtraKey(e) {
  const c = e.ctrlKey || e.metaKey, sh = e.shiftKey, k = e.key.toLowerCase();
  if (c && sh && k === 'r') return 'hardreload';
  if (c && sh && k === 't') return 'reopen';
  if (c && sh && k === 'l') return 'lock';
  if (c && sh && k === 'delete') return 'cleardata';
  if ((c && sh && k === 'i') || k === 'f12') return 'devtools';
  if (c && !sh && k === 's') return 'save';
  if (c && !sh && k === 'p') return 'print';
  if (c && !sh && k === 'u') return 'source';
  if (c && !sh && k === 'o') return 'open';
  if (c && !sh && k === ',') return 'settingsTab';
  if (c && !e.altKey && /^[1-9]$/.test(k)) return 'tab' + k;
  if (e.altKey && k === 'home') return 'home';
  if (k === 'f6') return 'addr';
  return null;
}

/* ---------- panels as their own tab ---------- */
S.sideBefore = null;
function syncInternal(t) {
  const p = t && t.internal;
  if (p) {
    if (!body.classList.contains('fullpanel')) { S.sideBefore = body.classList.contains('panel-open') ? S.panel : null; body.classList.add('fullpanel'); }
    if (S.panel !== p || !body.classList.contains('panel-open')) openPanel(p);
  } else if (body.classList.contains('fullpanel')) {
    body.classList.remove('fullpanel');
    const back = S.sideBefore; S.sideBefore = null;
    if (back) openPanel(back); else closePanel();
  }
}
const PANEL_ICON = (p) => { const b = $(`#seg button[data-p="${p}"] svg`); return b ? b.outerHTML : ICON.home; };

/* ---------- drag files, images or links onto the + button or the tab strip ---------- */
function dropData(e) {
  const dt = e.dataTransfer; if (!dt) return null;
  const paths = [...(dt.files || [])].map(f => window.api.filePath(f)).filter(Boolean);
  const urls = (dt.getData('text/uri-list') || '').split(/\r?\n/).filter(u => u && !u.startsWith('#'));
  const text = dt.getData('text/plain');
  return { paths, urls: urls.length ? urls : (/^https?:\/\/\S+$/i.test(text || '') ? [text.trim()] : []) };
}
for (const el of [$('#newTab'), $('#tabstrip')]) {
  el.addEventListener('dragover', (e) => {
    const ty = [...(e.dataTransfer?.types || [])];
    if (!ty.includes('Files') && !ty.includes('text/uri-list') && !ty.includes('text/plain')) return;
    if (body.classList.contains('dragging')) return; // our own tab drag
    e.preventDefault(); e.dataTransfer.dropEffect = 'copy';
    $('#newTab').classList.add('dropping');
  });
  el.addEventListener('dragleave', (e) => { if (!el.contains(e.relatedTarget)) $('#newTab').classList.remove('dropping'); });
  el.addEventListener('drop', (e) => {
    const d = dropData(e); $('#newTab').classList.remove('dropping');
    if (!d || (!d.paths.length && !d.urls.length)) return;
    e.preventDefault(); e.stopPropagation();
    burst($('#newTab'), 14);
    if (d.paths.length) window.api.feat4('openFiles', d.paths);
    else d.urls.slice(0, 10).forEach(u => window.api.feat4('openUrl', u));
  });
}
// a file dropped anywhere on the browser chrome should never replace the UI
window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('drop', (e) => e.preventDefault());

/* ---------- popup blocked ---------- */
window.api.on('popup', (d) => {
  if (d.id !== S.active) return;
  const bar = $('#infobar'); bar.innerHTML = '';
  const close = () => { body.classList.remove('info'); syncLayout(); };
  bar.append(h('span', { class: 'ico', html: ICON.shield }), h('span', { class: 'msg' }, d.count > 1 ? T('{0} Popups blockiert, zuletzt ', d.count) : T('Popup blockiert: '), h('b', {}, d.host)),
    h('button', { class: 'btn ghost press', onclick: () => { window.api.feat4('popupOpen', d); close(); } }, T('Trotzdem öffnen')),
    h('button', { class: 'btn ghost press', onclick: () => { window.api.feat4('popupAllow', d); toast(T('Popups auf {0} erlaubt', d.site)); close(); } }, T('Auf dieser Seite erlauben')),
    h('button', { class: 'ib press', title: T('Schließen'), html: ICON.x, onclick: close }));
  body.classList.add('info'); syncLayout();
  clearTimeout(S.popupT); S.popupT = setTimeout(() => { if (!bar.contains(document.activeElement)) close(); }, 7000);
});
window.api.on('settingsChanged', (s) => { S.settings = s; body.classList.toggle('adoff', !s.adblock); if (S.panel === 'settings') renderSettings(); });
window.api.on('saved', (s) => {
  const t = h('div', { class: 'toast' }, h('span', { class: 'tmsg' }, T('Seite gespeichert')), h('button', { onclick: () => window.api.feat('showFile', s.path) }, T('Zeigen')));
  $('#toasts').append(t); if (!S.panel) openPanel('downloads');
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 5000);
});

/* ---------- My pages: HTML files kept in the browser ---------- */
window.api.on('library', (d) => {
  if (!d.offer || d.offer.id !== S.active) return;
  const bar = $('#infobar'); bar.innerHTML = '';
  const close = () => { body.classList.remove('info'); syncLayout(); };
  bar.append(h('span', { class: 'ico', html: PANEL_ICON('library') }), h('span', { class: 'msg' }, T('In Meine Seiten speichern? '), h('b', {}, d.offer.name)),
    h('button', { class: 'btn primary press', onclick: async () => { const r = await window.api.feat4('libAdd', [d.offer.path]); close(); if (r.results[0]?.ok) { toast(T('In Meine Seiten gespeichert')); if (S.panel === 'library') renderLibrary(); } else toast(T('Konnte die Datei nicht speichern')); } }, T('Speichern')),
    h('button', { class: 'btn ghost press', onclick: close }, T('Nicht jetzt')));
  body.classList.add('info'); syncLayout();
});
let libQuery = '';
async function renderLibrary() {
  const p = panes.library; p.innerHTML = '';
  let list = await window.api.feat4('library');
  const q = h('input', { class: 'field', placeholder: T('Meine Seiten durchsuchen'), value: libQuery });
  const inner = h('div', { class: 'inner' });
  const drop = h('div', { class: 'libdrop' }, h('span', { html: PANEL_ICON('library') }), h('div', {}, h('b', {}, T('HTML Dateien hier reinziehen')), h('p', {}, T('Sie werden im Browser gespeichert und lassen sich jederzeit hier öffnen. Mit Browser Sperre sind sie verschlüsselt.'))));
  const pick = h('input', { type: 'file', multiple: true, accept: '.html,.htm,.svg,.txt,.md', style: 'display:none' });
  const add = async (paths) => { if (!paths.length) return; const r = await window.api.feat4('libAdd', paths); list = r.list; const ok = r.results.filter(x => x.ok).length; toast(ok ? T('{0} gespeichert', ok) : T('Nur HTML, SVG oder Text Dateien bis 30 MB')); burst(drop, 16); draw(true); };
  pick.onchange = () => add([...pick.files].map(f => window.api.filePath(f)).filter(Boolean));
  drop.onclick = () => pick.click();
  drop.addEventListener('dragover', (e) => { e.preventDefault(); e.stopPropagation(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => { e.preventDefault(); e.stopPropagation(); drop.classList.remove('over'); add([...(e.dataTransfer.files || [])].map(f => window.api.filePath(f)).filter(Boolean)); });
  const row = (it) => {
    const acts = h('div', { class: 'racts', onclick: (e) => e.stopPropagation() });
    const r = h('div', { class: 'row' },
      h('div', { class: 'rc', onclick: () => window.api.feat4('libOpen', it.id) },
        h('div', { class: 'ricon', html: PANEL_ICON('library') }),
        h('div', { class: 'rtext' }, h('div', { class: 'rtitle' }, it.name), h('div', { class: 'rsub' }, [it.src, fmtBytes(it.size), new Date(it.time).toLocaleDateString(I18N.locale())].filter(Boolean).join(' · '))), acts));
    acts.append(
      h('button', { class: 'mini press', title: T('Umbenennen'), html: ICON.edit, onclick: () => {
        const t = r.querySelector('.rtitle'); const inp = h('input', { class: 'field', value: it.name, style: 'height:28px' });
        t.replaceWith(inp); inp.focus(); inp.select();
        const done = async () => { list = await window.api.feat4('libRename', { id: it.id, name: inp.value.trim() || it.name }); draw(); };
        inp.onkeydown = (e) => { if (e.key === 'Enter') done(); if (e.key === 'Escape') draw(); }; inp.onblur = done;
      } }),
      h('button', { class: 'mini press', title: T('Als Datei exportieren'), html: ICON.upload, onclick: async (e) => { if (await window.api.feat4('libExport', it.id)) { burst(e.currentTarget, 10); toast(T('Exportiert')); } } }),
      h('button', { class: 'mini press', title: T('Löschen'), html: ICON.trash, onclick: async () => { await collapse(r); list = await window.api.feat4('libDel', it.id); toast(T('Gelöscht')); draw(); } }));
    return r;
  };
  const draw = (enter) => {
    inner.innerHTML = ''; inner.append(drop);
    const ql = libQuery.toLowerCase();
    const l = list.filter(x => !ql || x.name.toLowerCase().includes(ql) || (x.src || '').toLowerCase().includes(ql));
    if (!l.length) { if (list.length) inner.append(emptyState(T('Nix gefunden'), T('Kein Eintrag passt'))); return; }
    const rows = l.map(row); inner.append(...rows); if (enter) stagger(rows);
  };
  q.oninput = () => { libQuery = q.value; draw(); };
  const sc = h('div', { class: 'scroll' }, inner);
  p.append(h('div', { class: 'pane-head' }, h('div', { class: 'search' }, ico('search'), q),
    h('button', { class: 'btn primary', onclick: () => pick.click() }, ico('plus'), T('Hinzufügen'))), sc, pick);
  elastic(sc); draw(true);
}

/* =====================================================================
   LIQUID SCROLLBAR (UI panels)
   ===================================================================== */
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

function liquidBar(sc) {
  const host = sc.parentElement; if (!host || sc.__lq) return;
  sc.__lq = true; sc.classList.add('lq-native-off');
  const rail = h('div', { class: 'lq' }), thumb = h('div', { class: 'lq-thumb' }); rail.append(thumb); host.append(rail);
  const place = () => { rail.style.top = sc.offsetTop + 'px'; rail.style.height = sc.clientHeight + 'px'; };
  const c = liquidScroll(sc, rail, thumb, { reduce: () => body.classList.contains('reduce'), place, wheelTarget: sc });
  sc.addEventListener('pointerenter', () => c.show());
  new ResizeObserver(() => c.refresh()).observe(sc);
  if (sc.firstElementChild) new ResizeObserver(() => c.refresh()).observe(sc.firstElementChild);
}
