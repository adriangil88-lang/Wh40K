/* Guardado de partidas (IndexedDB): 'auto' = autoguardado continuo; 'slot1..3' = ranuras manuales. Una partida = {init, answers, nots, ...}:
   el motor es determinista (misma semilla), así que se reconstruye reproduciendo las decisiones registradas (como Deshacer). */
(function () {
  const DB = 'wh40k-saves', ST = 'saves'; let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => { try { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }));
  const tx = async (mode, f) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction(ST, mode), s = t.objectStore(ST), r = f(s); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); };
  const api = {
    get: k => tx('readonly', s => s.get(k)).catch(() => null), put: (k, v) => tx('readwrite', s => s.put(v, k)), del: k => tx('readwrite', s => s.delete(k)).catch(() => {}),
    async list() { const out = []; for (const k of ['auto', 'slot1', 'slot2', 'slot3']) { const v = await api.get(k); if (v) out.push({ key: k, meta: api.meta(v) }); } return out; },
    meta: v => ({ savedAt: v.savedAt, round: v.round, phase: v.phase, vp: v.vp, size: v.size, layout: v.init && v.init.layout, n: (v.answers || []).length, ver: v.ver }),
    when: t => { try { return new Date(t).toLocaleString(); } catch (e) { return ''; } },
    exportFile(v) { const b = new Blob([JSON.stringify(v)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'wh40k-partida-' + new Date(v.savedAt || Date.now()).toISOString().slice(0, 16).replace(/[:T]/g, '') + '.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); },
    importFile() { return new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = async () => { try { const v = JSON.parse(await i.files[0].text()); if (!v || !v.init || !Array.isArray(v.answers)) throw new Error('no es una partida'); res(v); } catch (e) { alert('Archivo no válido: ' + e.message); res(null); } }; i.click(); }); }
  };
  window.WHSave = api;
})();
