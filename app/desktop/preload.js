const { contextBridge, ipcRenderer } = require('electron');
const inv = (c, ...a) => ipcRenderer.invoke('wh:' + c, ...a);
contextBridge.exposeInMainWorld('WHDesktop', {
  manifest: net => inv('manifest', net), saveManifest: m => inv('saveManifest', m), have: () => inv('have'), saveHave: h => inv('saveHave', h),
  fetchOne: (f, m) => inv('fetchOne', f, m), remove: p => inv('remove', p), estimate: () => inv('estimate'),
  syncNow: groups => inv('syncNow', groups), reload: () => inv('reload'), info: () => inv('info'),
  onEvent: cb => ipcRenderer.on('wh:event', (_, ev) => cb(ev))
});
