// Sincroniza una carpeta local con el «www» del repositorio (manifiesto assets.json): solo descarga lo nuevo/cambiado y borra lo que ya no existe.
// Sin dependencias (Node ≥18). Lo usa main.js (Electron) y los tests.
const fs = require('fs'), path = require('path'), { Readable } = require('stream'), { pipeline } = require('stream/promises');
const J = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
const W = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); const t = f + '.tmp'; fs.writeFileSync(t, JSON.stringify(o)); fs.renameSync(t, f); };
const safe = (dir, p) => { const f = path.resolve(dir, p); if (!f.startsWith(path.resolve(dir) + path.sep)) throw new Error('ruta fuera de la carpeta: ' + p); return f; };
class Syncer {
  constructor({ dir, remote, fetchImpl }) { this.dir = dir; this.remote = remote.endsWith('/') ? remote : remote + '/'; this.fetch = fetchImpl || globalThis.fetch; this.busy = false; this.stateF = path.join(dir, '..', 'wh40k-state'); }
  wwwDir() { return this.dir; }
  have() { return J(path.join(this.stateF, 'have.json'), {}); }
  installed() { return J(path.join(this.stateF, 'assets.json'), null); }
  saveHave(h) { W(path.join(this.stateF, 'have.json'), h); }
  saveManifest(m) { W(path.join(this.stateF, 'assets.json'), m); }
  async remoteManifest() { const r = await this.fetch(this.remote + 'assets.json?_=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error('assets.json ' + r.status); return r.json(); }
  async fetchOne(f, m) {
    const dest = safe(this.dir, f.p), tmp = dest + '.part'; fs.mkdirSync(path.dirname(dest), { recursive: true });
    const r = await this.fetch(this.remote + f.p.split('/').map(encodeURIComponent).join('/') + '?h=' + f.h); if (!r.ok) throw new Error(f.p + ' ' + r.status);
    await pipeline(Readable.fromWeb(r.body), fs.createWriteStream(tmp)); const sz = fs.statSync(tmp).size; if (f.s && sz !== f.s) { fs.unlinkSync(tmp); throw new Error(`${f.p}: tamaño ${sz} ≠ ${f.s}`); }
    fs.renameSync(tmp, dest); return sz;
  }
  remove(paths) { for (const p of paths) { try { fs.unlinkSync(safe(this.dir, p)); } catch (e) {} } }
  // groups: ids a sincronizar; 'auto' = core + los grupos de los que ya hay algún archivo descargado
  async sync({ groups = 'auto', onProgress = () => {}, concurrency = 6, manifest = null } = {}) {
    if (this.busy) return { skipped: true }; this.busy = true;
    try {
      const m = manifest || await this.remoteManifest(), have = this.have(), inst = this.installed();
      const gHave = new Set(Object.keys(have).map(p => (m.files.find(f => f.p === p) || {}).g).filter(Boolean));
      const want = new Set(groups === 'auto' ? ['core', ...gHave] : groups);
      const todo = m.files.filter(f => want.has(f.g) && have[f.p] !== f.h); const total = todo.reduce((a, f) => a + f.s, 0); let done = 0, k = 0, i = 0, fail = 0, lastSave = 0;
      const coreChanged = todo.some(f => f.g === 'core');
      const worker = async () => { while (true) { const f = todo[i++]; if (!f) break; let ok = false; for (let a = 0; a < 3 && !ok; a++) { try { await this.fetchOne(f, m); have[f.p] = f.h; done += f.s; k++; ok = true; } catch (e) { if (a === 2) { fail++; this.lastError = e.message; } else await new Promise(r => setTimeout(r, 400 * (a + 1))); } } onProgress({ total, done, n: todo.length, k, fail }); if (Date.now() - lastSave > 2000) { lastSave = Date.now(); this.saveHave(have); } } };
      await Promise.all(Array.from({ length: concurrency }, worker)); this.saveHave(have);
      let removed = 0;
      if (!fail) { const keep = new Set(m.files.map(f => f.p)), stale = Object.keys(have).filter(p => !keep.has(p)); this.remove(stale); stale.forEach(p => delete have[p]); removed = stale.length; this.saveHave(have); this.saveManifest(m); }
      return { version: m.version, downloaded: k, failed: fail, removed, coreChanged, updated: !inst || inst.version !== m.version, error: fail ? this.lastError : null };
    } finally { this.busy = false; }
  }
}
module.exports = { Syncer, safe };
