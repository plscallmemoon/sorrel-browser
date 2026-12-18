const { contextBridge, ipcRenderer, webUtils } = require('electron');
const on = (ch, fn) => ipcRenderer.on(ch, (e, d) => fn(d));
contextBridge.exposeInMainWorld('api', {
  init: () => ipcRenderer.invoke('init'),
  ready: () => ipcRenderer.send('ui:ready'),
  win: (a) => ipcRenderer.send('win', a),
  winDrag: (a, d) => ipcRenderer.send('win:drag', a, d),
  layout: (l) => ipcRenderer.send('layout', l),
  tab: (a, id, arg) => ipcRenderer.send('tab', a, id, arg),
  suggest: (q) => ipcRenderer.invoke('suggest', q),
  bm: (a, arg) => ipcRenderer.invoke('bm', a, arg),
  hist: (a, arg) => ipcRenderer.invoke('hist', a, arg),
  dl: (a, id) => ipcRenderer.invoke('dl', a, id),
  settings: (k, v) => ipcRenderer.invoke('settings', k, v),
  vault: (a, arg) => ipcRenderer.invoke('vault', a, arg),
  feat: (a, arg) => ipcRenderer.invoke('feat', a, arg),
  feat2: (a, arg) => ipcRenderer.invoke('feat2', a, arg),
  feat3: (a, arg) => ipcRenderer.invoke('feat3', a, arg),
  applock: (a, arg) => ipcRenderer.invoke('applock', a, arg),
  feat4: (a, arg) => ipcRenderer.invoke('feat4', a, arg),
  filePath: (f) => { try { return webUtils.getPathForFile(f) || ''; } catch { return ''; } },
  dismissCred: () => ipcRenderer.send('vault:dismiss'),
  answerPerm: (id, allow, remember) => ipcRenderer.send('perm:answer', id, allow, remember),
  on: (ch, fn) => {
    const ok = ['tab:update','tab:created','tab:closed','tab:active','blocked','dl:update','dl:started','cred-offer','fullscreen','shortcut','win:state','focus-address','vault:locked','vault:unlocked','adblock:ready','perm-request','layout:left','split','find:result','groups','sidebar','focus','workspace','update','toast','shot','open-panel','peek','page404','watches','dup','picked','applock','popup','library','settingsChanged','saved'];
    if (ok.includes(ch)) on(ch, fn);
  }
});
