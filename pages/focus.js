'use strict';
(async () => {
  const q = new URLSearchParams(location.search), u = q.get('u') || '';
  const d = await window.home.focus();
  const body = document.body;
  I18N.setLang(d.lang || 'en');
  body.className = d.theme === 'light' ? 'light' : 'dark';
  const p = Palette.applyPalette(body, d.accent, d.theme, d.tint !== false); body.style.setProperty('--bg', p.page);
  const T = I18N.t, host = (() => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } })();
  document.title = T('Fokus Modus');
  document.getElementById('h').textContent = T('Fokus Modus ist an');
  const msg = document.getElementById('msg'); msg.textContent = T('{0} ist gerade blockiert. Du schaffst das 💪', '');
  msg.prepend(Object.assign(document.createElement('code'), { textContent: host }));
  document.getElementById('stopT').textContent = T('Gedrückt halten zum Beenden');
  const start = Date.now(), until = d.until || +q.get('until') || 0, total = Math.max(1, until - start);
  const tick = () => {
    const left = Math.max(0, until - Date.now());
    const m = Math.floor(left / 60000), s = Math.floor(left / 1000) % 60;
    document.getElementById('left').textContent = `${m}:${String(s).padStart(2, '0')}`;
    document.getElementById('fg').style.strokeDashoffset = 439.8 * (1 - left / Math.max(total, left));
    if (!left && u) location.href = u;
  };
  tick(); setInterval(tick, 1000);
  // holding the button for 3 seconds ends focus mode, a little friction on purpose
  const b = document.getElementById('stop'), fill = b.querySelector('i'); let anim = null;
  b.onpointerdown = () => { anim = fill.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 3000, fill: 'forwards' }); anim.onfinish = async () => { await window.home.focusStop(); if (u) location.href = u; }; };
  const cancel = () => { if (anim && anim.playState !== 'finished') anim.cancel(); };
  b.onpointerup = cancel; b.onpointerleave = cancel;
})();
