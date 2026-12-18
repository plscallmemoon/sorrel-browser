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
