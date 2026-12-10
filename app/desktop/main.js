// Escritorio (Electron): la app no lleva el juego dentro; lo descarga del repositorio de GitHub a una carpeta local y lo mantiene actualizado.
// · Primera vez: baja lo esencial (unos pocos MB) y abre el juego. Los modelos/texturas/PDF se bajan desde el panel «Modo sin conexión».
// · Cada vez que cambia el repositorio (se comprueba al abrir y cada 10 min) se actualizan solos los archivos cambiados de lo ya descargado.
const { app, BrowserWindow, ipcMain, protocol, net, shell } = require('electron'); const path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const { Syncer, safe } = require('./sync');
const REMOTE = process.env.WH40K_REMOTE || 'https://raw.githubusercontent.com/adriangil88-lang/Wh40K/main/app/www/';
protocol.registerSchemesAsPrivileged([{ scheme: 'wh', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } }]);
let win = null, S = null, auto = null;
const send = ev => { try { if (win && !win.isDestroyed()) win.webContents.send('wh:event', ev); } catch (e) {} };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.bin': 'application/octet-stream', '.pdf': 'application/pdf', '.css': 'text/css', '.svg': 'image/svg+xml' };
async function syncAuto(why) {
  if (S.busy) return; let r;
  try { r = await S.sync({ groups: 'auto', onProgress: p => send({ t: 'progress', prog: p }) }); } catch (e) { send({ t: 'synced', error: e.message }); return null; }
  if (r && !r.skipped) { send({ t: 'synced', result: r }); if (r.updated && r.coreChanged && why !== 'boot') send({ t: 'reload-ready', version: r.version }); }
  return r;
}
async function createWindow() {
  win = new BrowserWindow({ width: 1280, height: 860, backgroundColor: '#14161a', webPreferences: { contextIsolation: true, preload: path.join(__dirname, 'preload.js') } });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  const hasCore = fs.existsSync(path.join(S.dir, 'index.html')) && S.installed();
  if (!hasCore) {   // primera vez: descargar lo esencial con pantalla de progreso
    await win.loadFile(path.join(__dirname, 'splash.html')); const say = (text, pct, err) => win.webContents.executeJavaScript(`postMessage(${JSON.stringify({ text, pct, err })},'*')`).catch(() => {});
    say('Descargando el juego por primera vez…', 0);
    for (let tries = 0; tries < 20; tries++) { const r = await S.sync({ groups: ['core'], onProgress: p => say(`Descargando el juego… ${p.k}/${p.n}`, p.total ? p.done / p.total : 0) }).catch(e => ({ error: e.message })); if (r && !r.error && !r.failed) break; say('Sin conexión o error: reintentando…', null, (r && r.error) || ''); await new Promise(r => setTimeout(r, 4000)); }
  }
  await win.loadURL('wh://app/index.html');
}
app.whenReady().then(async () => {
  S = new Syncer({ dir: path.join(app.getPath('userData'), 'www'), remote: REMOTE });
  protocol.handle('wh', async req => {   // sirve la carpeta local; si falta un archivo del manifiesto, se pide al repositorio (y no se guarda)
    let p = decodeURIComponent(new URL(req.url).pathname).replace(/^\/+/, '') || 'index.html'; let f; try { f = safe(S.dir, p); } catch (e) { return new Response('', { status: 403 }); }
    if (fs.existsSync(f) && fs.statSync(f).isFile()) return net.fetch(pathToFileURL(f).toString());
    try { const r = await fetch(REMOTE + p.split('/').map(encodeURIComponent).join('/')); if (r.ok) return r; } catch (e) {}
    return new Response('No disponible sin conexión: ' + p, { status: 404 });
  });
  ipcMain.handle('wh:manifest', async (_, netOk) => { if (netOk !== false) { try { return { m: await S.remoteManifest(), fresh: true }; } catch (e) {} } return { m: S.installed(), fresh: false }; });
  ipcMain.handle('wh:saveManifest', (_, m) => S.saveManifest(m)); ipcMain.handle('wh:have', () => S.have()); ipcMain.handle('wh:saveHave', (_, h) => S.saveHave(h));
  ipcMain.handle('wh:fetchOne', (_, f, m) => S.fetchOne(f, m)); ipcMain.handle('wh:remove', (_, p) => S.remove(p));
  ipcMain.handle('wh:estimate', async () => { try { const { statfs } = fs.promises; const st = await statfs(app.getPath('userData')); return { quota: st.bavail * st.bsize, usage: 0 }; } catch (e) { return null; } });
  ipcMain.handle('wh:syncNow', (_, groups) => S.sync({ groups: groups || 'auto', onProgress: p => send({ t: 'progress', prog: p }) }).then(r => { send({ t: 'synced', result: r }); return r; }));
  ipcMain.handle('wh:reload', () => { if (win) win.webContents.reloadIgnoringCache(); }); ipcMain.handle('wh:info', () => ({ dir: S.dir, remote: REMOTE, version: (S.installed() || {}).version || null }));
  await createWindow(); syncAuto('boot'); auto = setInterval(() => syncAuto('timer'), 10 * 60 * 1000);
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});
app.on('window-all-closed', () => { if (auto) clearInterval(auto); app.quit(); });
