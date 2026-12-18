'use strict';

const body = document.body;
const spot = document.getElementById('spot'); let raf = 0, mx = 0, my = 0;
document.addEventListener('pointermove', (e) => {
  if (body.classList.contains('reduce')) return;
  mx = e.clientX; my = e.clientY;
  if (!raf) raf = requestAnimationFrame(() => { raf = 0; spot.style.setProperty('--mx', mx + 'px'); spot.style.setProperty('--my', my + 'px'); });
  const d = e.target.closest && e.target.closest('.dial');
  if (d) { const r = d.getBoundingClientRect(); d.style.setProperty('--lx', e.clientX - r.left + 'px'); d.style.setProperty('--ly', e.clientY - r.top + 'px'); }
});
function setOdo(el, n) {
  const str = String(n); el.innerHTML = '';
  for (const c of str) {
    const i = document.createElement('i');
    for (let k = 0; k < 10; k++) { const b = document.createElement('b'); b.textContent = k; i.append(b); }
    const d = document.createElement('span'); d.className = 'd'; d.append(i); el.append(d);
    requestAnimationFrame(() => requestAnimationFrame(() => { i.style.transform = `translateY(${-Number(c) * 18}px)`; }));
  }
}
const f = document.getElementById('f'), q = document.getElementById('q');
q.addEventListener('input', () => f.classList.toggle('typing', !!q.value));
f.addEventListener('submit', (e) => { e.preventDefault(); if (!q.value.trim()) return; f.classList.add('go'); home.search(q.value); });
setTimeout(() => q.focus(), 50);

const dials = document.getElementById('dials');
dials.innerHTML = Array.from({ length: 8 }, () => '<div class="sk"></div>').join('');
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };

async function load(first) {
  const d = await home.data();
  body.className = (d.theme === 'light' ? 'light' : 'dark') + (d.reduceMotion ? ' reduce' : '');
  I18N.setLang(d.lang || 'en'); document.documentElement.lang = d.lang || 'en';
  document.title = I18N.t('Neuer Tab');
  document.getElementById('blk').textContent = I18N.t('Ads & Tracker geblockt');
  const p = Palette.applyPalette(body, d.accent, d.theme, d.tint !== false);
  body.style.setProperty('--bg', p.page);
  document.getElementById('brand').textContent = d.brand;
  q.placeholder = I18N.t('Mit {0} suchen oder Link eingeben', d.engine);
  if (first) await new Promise(r => setTimeout(r, 280));
  dials.innerHTML = '';
  d.dials.forEach((x, i) => {
    const a = document.createElement('a'); a.className = 'dial'; a.href = x.url; a.style.animationDelay = i * 40 + 'ms';
    const fi = document.createElement('div'); fi.className = 'fi';
    if (x.favicon) {
      const img = document.createElement('img'); img.src = x.favicon;
      img.onerror = () => { img.remove(); fi.textContent = host(x.url)[0]?.toUpperCase() || '?'; };
      fi.append(img);
    } else fi.textContent = host(x.url)[0]?.toUpperCase() || '?';
    const s = document.createElement('span'); s.textContent = x.title || host(x.url);
    a.append(fi, s);
    if (x.kind === 'bm') {
      const rm = document.createElement('button'); rm.className = 'rm'; rm.textContent = '×'; rm.title = I18N.t('Lesezeichen entfernen');
      rm.onclick = async (e) => { e.preventDefault(); e.stopPropagation(); a.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.7)', opacity: 0 }], { duration: 220, fill: 'forwards' }).onfinish = async () => { await home.removeBookmark(x.id); load(); }; };
      a.append(rm);
    }
    dials.append(a);
  });
  if (!d.dials.length) dials.style.display = 'none';
  setOdo(document.getElementById('cnt'), String(d.blocked));
}
load(true);
home.onRefresh(() => load());
