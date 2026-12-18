'use strict';
// Reader view. The article HTML comes from the page itself, so it is shown in a sandboxed iframe without scripts.
(async () => {
  const key = new URLSearchParams(location.search).get('k');
  const a = await window.home.reader(key);
  const body = document.body, f = document.getElementById('f');
  const orig = document.getElementById('orig');
  if (!a) { f.remove(); body.append(Object.assign(document.createElement('p'), { id: 'empty', textContent: '…' })); return; }
  I18N.setLang(a.lang || 'en');
  body.className = a.theme === 'light' ? 'light' : 'dark';
  const p = Palette.applyPalette(body, a.accent, a.theme, a.tint !== false);
  body.style.setProperty('--bg', p.page);
  document.title = a.title || 'Reader';
  document.getElementById('site').textContent = a.site || new URL(a.url).hostname;
  orig.textContent = I18N.t('Original');
  orig.onclick = () => { location.href = a.url; };
  let size = +localStorage.getItem('reader-size') || 19, serif = localStorage.getItem('reader-serif') === '1';
  const esc = (t) => String(t || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const minutes = Math.max(1, Math.round((a.length || 0) / 1100));
  const render = () => {
    document.getElementById('serif').classList.toggle('on', serif);
    f.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><base href="${esc(a.url)}" target="_blank">
<style>
 body{margin:0;background:${p.page};color:${p.text};font:${size}px/1.7 ${serif ? 'Georgia, "Times New Roman", serif' : '"Segoe UI", system-ui, sans-serif'};}
 main{max-width:700px;margin:0 auto;padding:40px 24px 90px}
 h1{font:700 ${Math.round(size * 1.8)}px/1.2 "Segoe UI",system-ui,sans-serif;letter-spacing:-.5px;margin:0 0 10px}
 .meta{color:${p.muted};font-size:.8em;margin-bottom:30px}
 a{color:${p.accent}} img,video,figure{max-width:100%;height:auto;border-radius:10px} figure{margin:1.4em 0}
 figcaption{color:${p.muted};font-size:.8em} pre,code{background:${p.card};border-radius:6px;padding:2px 5px;font-size:.85em}
 pre{padding:14px;overflow:auto} blockquote{border-left:3px solid ${p.accent};margin:1.2em 0;padding:.2em 1em;color:${p.muted}}
 table{border-collapse:collapse;max-width:100%} td,th{border:1px solid ${p.line2};padding:4px 8px}
 ::selection{background:${p.amid}}
</style></head><body><main><h1>${esc(a.title)}</h1><div class="meta">${esc(a.byline || a.site || '')}${(a.byline || a.site) ? ' · ' : ''}${esc(I18N.t('{0} Min. Lesezeit', minutes))}</div>${a.content}</main></body></html>`;
  };
  document.getElementById('smaller').onclick = () => { size = Math.max(14, size - 1); localStorage.setItem('reader-size', size); render(); };
  document.getElementById('bigger').onclick = () => { size = Math.min(28, size + 1); localStorage.setItem('reader-size', size); render(); };
  document.getElementById('serif').onclick = () => { serif = !serif; localStorage.setItem('reader-serif', serif ? '1' : '0'); render(); };
  render();
})();
