'use strict';
// Juego en red (jugador vs jugador) por sincronización determinista ("lockstep"):
//  · ambos clientes ejecutan el MISMO motor con la misma semilla y las mismas listas;
//  · cada decisión (game.ask) la responde SOLO el cliente del jugador al que corresponde y se difunde a los demás;
//  · el otro cliente espera esa respuesta, así que las tiradas y los efectos salen idénticos en los dos.
//  · cada mensaje lleva un resumen del estado (ronda/turno/fase/dado/CP); si difiere → desincronización detectada.
//  · el relay guarda el registro completo: al reconectar (o recargar la página) se REPRODUCE la partida hasta el punto actual.
// El módulo es neutro (Node y navegador): el transporte es cualquier objeto {send(obj), onmessage=fn}.
const U = require('./unit');

// ---------- códec de respuestas ----------
// Las respuestas del motor son unidades, modelos, elementos de pl.options, puntos, números, booleanos, listas u objetos con esos datos.
function payloadObjects(pl) { const out = []; const seen = new Set(); const add = v => { if (v && typeof v === 'object' && !seen.has(v)) { seen.add(v); out.push(v); } };
  for (const k of Object.keys(pl || {})) { const v = pl[k]; if (Array.isArray(v)) v.forEach(add); else add(v); } return out; }
function encode(game, pl, ans) {
  const objs = payloadObjects(pl); const idx = new Map(objs.map((o, i) => [o, i])); const units = new Map(game.units.map(u => [u, u.id])); const models = new Map();
  for (const u of game.units) for (const m of u.models) models.set(m, m.id);
  return JSON.stringify({ a: ans === undefined ? null : ans }, (k, v) => {
    if (v && typeof v === 'object') { if (k === '' ) return v; if (idx.has(v)) return { __o: idx.get(v) }; if (units.has(v)) return { __u: units.get(v) }; if (models.has(v)) return { __m: models.get(v) };
      if (Array.isArray(v.models) && v.id !== undefined) return { __u: v.id }; if (v.prof && v.id !== undefined && v.weapons) return { __m: v.id }; }
    return v; });
}
function decode(game, pl, s) {
  const objs = payloadObjects(pl); const units = new Map(game.units.map(u => [u.id, u])); const models = new Map();
  for (const u of game.units) for (const m of u.models) models.set(m.id, m);
  return JSON.parse(s, (k, v) => { if (v && typeof v === 'object' && !Array.isArray(v)) { if ('__o' in v) return objs[v.__o]; if ('__u' in v) return units.get(v.__u); if ('__m' in v) return models.get(v.__m); } return v; }).a;
}
function stateHash(game) { const g = game; let h = (g.round * 131 + g.turn * 17 + (g.dice.s >>> 0)) >>> 0; h = (h * 31 + (g.players[0].cp | 0) * 7 + (g.players[1].cp | 0)) >>> 0; h = (h * 31 + String(g.phase).length) >>> 0;
  try { for (const p of g.players) h = (h * 31 + ((p.vp | 0) + 1000)) >>> 0; let a = 0; for (const u of g.units || []) { let n = 0, w = 0, xy = 0; for (const m of (u.models || [])) { if (m.destroyed) continue; n++; w += (m.wounds | 0); if (Number.isFinite(m.x)) xy += Math.round(m.x * 10) * 3 + Math.round(m.y * 10); } a = (a * 31 + n * 7 + w + (xy | 0) + (u.location === 'battlefield' ? 1 : 0)) >>> 0; } h = (h * 31 + a) >>> 0; } catch (e) {}
  return h; }

// ---------- sesión ----------
class NetSession {
  // transport: {send, onmessage}; me: 0|1 (jugador local); log: mensajes ya conocidos (reanudación)
  constructor(transport, me, log = []) { this.t = transport; this.me = me; this.seq = 0; this.buf = new Map(); this.waiters = new Map(); this.sent = new Set(); this.closed = false; this.onDesync = null; this.onStatus = () => {};
    this.t.onmessage = m => this.receive(m); for (const m of log) this.receive(m, true); }
  receive(m, fromLog) {
    if (m && m.t === 'chat') { if (this.onChat) this.onChat(m); return; } if (!m || m.t !== 'ans') { if (m && m.t === 'bye') { this.closed = true; this.onStatus('bye'); for (const w of this.waiters.values()) w(null); } return; }
    if (this.buf.has(m.seq)) return; this.buf.set(m.seq, m); const w = this.waiters.get(m.seq); if (w) { this.waiters.delete(m.seq); w(m); } }
  replaying() { return this.buf.has(this.seq + 1); }       // quedan respuestas ya registradas por consumir: avance rápido (sin popups)
  waitFor(seq) { if (this.buf.has(seq)) return Promise.resolve(this.buf.get(seq)); return new Promise(res => this.waiters.set(seq, res)); }
  // Envuelve el askFn local (UI humana o IA) para que lo use el motor
  wrapAsk(localAsk, game) {
    return async (kind, player, pl, def) => {
      const seq = ++this.seq; if ((typeof process !== "undefined" ? process.env : {}).NETDBG) console.log('enter', this.me, seq, kind, player); const known = this.buf.get(seq);
      let m;
      if (known) m = known;                                  // respuesta ya registrada (reproducción o llegada anticipada)
      else if (player === this.me) {
        const r = await localAsk(kind, player, pl, def); const ans = r === undefined ? def() : r;
        if ((typeof process !== "undefined" ? process.env : {}).NETDBG2) { try { encode(game, pl, ans); } catch (e) { console.log('ENC FAIL', kind, player, ans && Object.keys(ans), ans && ans.constructor && ans.constructor.name); } } const msg = { t: 'ans', seq, k: kind, p: player, h: stateHash(game), a: encode(game, pl, ans) }; this.buf.set(seq, msg); this.t.send(msg); return ans;
      } else { this.onStatus('waiting'); m = await this.waitFor(seq); this.onStatus('ok'); }
      if (!m) throw new Error('Conexión cerrada por el otro jugador');
      if ((typeof process !== "undefined" ? process.env : {}).NETDBG) console.log('me', this.me, 'seq', seq, kind, player, 'h', stateHash(game), m.h);
      if (m.k !== kind || m.p !== player || m.h !== stateHash(game)) { const e = new Error(`Desincronización en la decisión #${seq}: local ${kind}/${player}/${stateHash(game)} · remoto ${m.k}/${m.p}/${m.h}`); e.desync = true; if (this.onDesync) this.onDesync(e); throw e; }
      return decode(game, pl, m.a);
    };
  }
  // notificaciones del motor: no se muestran durante la reproducción
  wrapNotify(localNotify) { return async (msg, who) => { if (this.replaying()) return; return localNotify(msg, who); }; }
  bye() { this.t.send({ t: 'bye' }); }
  chat(text) { this.t.send({ t: 'chat', text: String(text).slice(0, 300), at: Date.now() }); }
  // tras una reconexión: reenvía todas las respuestas propias (el receptor ignora las que ya tiene por seq) y avisa
  resendOwn() { for (const m of this.buf.values()) if (m.p === this.me) this.t.send(m); }
}

// Par de transportes en memoria (tests / partida local de dos pantallas)
function memoryPair() { const a = { onmessage: null }, b = { onmessage: null };
  a.send = m => { const c = JSON.parse(JSON.stringify(m)); setTimeout(() => b.onmessage && b.onmessage(c), 0); };
  b.send = m => { const c = JSON.parse(JSON.stringify(m)); setTimeout(() => a.onmessage && a.onmessage(c), 0); }; return [a, b]; }

// Transporte WebSocket contra el relay (navegador: WebSocket nativo; Node: pasar la clase ws)
function wsTransport(url, room, { WS = (typeof WebSocket !== 'undefined' ? WebSocket : null), role = 'join', token = null, retries = 12, delay = n => Math.min(8000, 500 * 2 ** n), onState = null } = {}) {
  return new Promise((res, rej) => { let ws, first = true, closedByUs = false, tries = 0, timer = null, ping = null; const st = s => { if (onState) try { onState(s); } catch (e) {} };
    const tr = { onmessage: null, onreconnect: null, send: m => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ t: 'relay', room, m })); }, close: () => { closedByUs = true; clearTimeout(timer); clearInterval(ping); try { ws.close(); } catch (e) {} }, info: null };
    const open = () => { ws = new WS(url);
      ws.onopen = () => ws.send(JSON.stringify({ t: 'hello', room, role: first ? role : 'join', token }));
      ws.onerror = () => { if (first && tries === 0) rej(new Error('No se pudo conectar con el servidor')); };
      ws.onmessage = ev => { const d = JSON.parse(typeof ev.data === 'string' ? ev.data : String(ev.data));
        if (d.t === 'joined') { tries = 0; const was = first; tr.info = d; if (first) { first = false; res(tr); } else { st('ok'); if (tr.onmessage) for (const m of d.log || []) tr.onmessage(m); if (tr.onreconnect) tr.onreconnect(d); }
          clearInterval(ping); ping = setInterval(() => { try { if (ws.readyState === 1) ws.send(JSON.stringify({ t: 'ping' })); } catch (e) {} }, 20000); void was; }
        else if (d.t === 'error') { if (first) rej(new Error(d.msg)); else st('error:' + d.msg); }
        else if (d.t === 'pong') {} else if (tr.onmessage) tr.onmessage(d); };
      ws.onclose = () => { clearInterval(ping); if (closedByUs) return;
        if (first) { if (tries === 0) rej(new Error('Conexión cerrada')); return; }
        if (tries >= retries) { st('lost'); if (tr.onmessage) tr.onmessage({ t: 'bye' }); return; }
        st('reconnecting'); timer = setTimeout(open, delay(tries++)); }; };
    open(); });
}

// Configuración de partida compartida: el anfitrión elige semilla/primer jugador/listas y las envía
// lista de destacamentos para la pantalla de preparación: [{faction, detachment}] (catálogo de estratagemas + reglas de destacamento sin cartas)
function detachmentList(edition) { const C = require('./strat_catalog'), cat = require('./stratagems_11e.json'), raw = require('./detachments_raw.json'); const out = [], seen = new Set();
  const D = C.detachments(cat); for (const [f, ds] of Object.entries(D)) for (const d of ds) { out.push({ faction: f, detachment: d }); seen.add(d.toLowerCase()); }
  for (const r of raw) if (!seen.has(String(r.name).toLowerCase())) { out.push({ faction: (/^(.+?)\s*[—-]\s*DETACHMENT/i.exec(String(r.header || '')) || [])[1] ? String(/^(.+?)\s*[—-]\s*DETACHMENT/i.exec(String(r.header))[1]).toLowerCase().replace(/\b\w/g, c => c.toUpperCase()) : '', detachment: r.name }); seen.add(String(r.name).toLowerCase()); }
  let res = out;
  if (edition !== '10e') { const nz = x => String(x).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]/g, ''), V = new Set(); const J = require('./detachments_11e_vigentes.json').vigentes; for (const k in J) J[k].forEach(n => V.add(nz(n))); res = out.filter(x => V.has(nz(x.detachment))); }   // 11e: solo los destacamentos vigentes del Munitorum Field Manual v1.7
  return res.sort((a, b) => (a.faction + a.detachment).localeCompare(b.faction + b.detachment)); }
function makeInit({ lists, layout, seed, first, maxRounds, dets, size, scenery, theme, edition, primary, boardingMission }) { return { boardingMission: boardingMission || null, lists, layout, seed, first, maxRounds, dets: dets || null, size: size || null, edition: edition || '11e', scenery: scenery || null, theme: theme || null, primary: primary || null }; }

// Construye la partida idéntica en ambos clientes a partir de la configuración compartida.
// D: board_layouts (id → {areas, objectives, zones}); hooks: {ask, notify}. El orden de creación fija los ids → mismo en los dos lados.
function createGame(init, { W, db, D, ask, notify, stratagems }) {
  W.U.resetIds(1); const L = D[init.layout]; const units = init.lists.flatMap((l, o) => l.map(x => { const u = W.roster.makeUnit(db, x.name, { owner: o, count: x.count, gear: x.gear }); u.location = 'setup'; return u; }));
  const sc = init.boardingMission ? require('./boarding_missions').scenarioFor(init.boardingMission) : { areas: init.scenery ? [] : JSON.parse(JSON.stringify(L.areas)), objectives: JSON.parse(JSON.stringify(L.objectives)), board: { w: 60, h: 44 } }; if (init.scenery) sc.noAreas = true; // escenografía de campaña: aún sin huellas de reglas
  // destacamentos elegidos: reglas (detrules), mejoras y estratagemas del catálogo solo para quien los usa
  let strats = stratagems || W.strat.core;
  if (!stratagems && init.dets) { const C = require('./strat_catalog'), cat = require('./stratagems_11e.json'); const extra = []; init.dets.forEach(dd => [].concat(dd || []).forEach(d => { if (d && d.faction && d.detachment) extra.push(...C.forDetachment(cat, d.faction, d.detachment, init.edition === '10e' ? '10e' : '11e')); })); const seen = new Set(); strats = [...W.strat.core, ...extra.filter(x => { const k = x.faction + '|' + x.detachment + '|' + x.name; if (seen.has(k)) return false; seen.add(k); return true; })]; }
  const g = new W.Game({ units, scenario: sc, seed: init.seed, first: init.first, stratagems: strats, maxRounds: init.maxRounds || 5, ask, notify });
  g.edition = init.edition === '10e' ? '10e' : '11e'; if (init.size) g.battleSize = init.size; (init.dets || []).forEach((dd, p) => { const L = [].concat(dd || []).filter(d => d && d.detachment); if (L.length) { g.players[p].detachment = L[0].detachment; g.players[p].detFaction = L[0].faction; g.players[p].detachments = L.map(d => d.detachment); } });
  if (!init.boardingMission) W.layouts.attach(g, init.layout, 0);
  const prim = Object.keys(W.M.CARDS).filter(k => W.M.CARDS[k].type === 'primary'); const primary = init.primary && prim.includes(init.primary) ? init.primary : prim[(init.seed >>> 0) % prim.length];
  if (init.boardingMission) { const BM = require('./boarding_missions'); BM.install(g); g.primaryName = BM.MISSIONS[init.boardingMission].name; return g; }
  W.M.install(g, primary); W.S.install(g); g.primaryName = primary; return g;
}
module.exports = { createGame, encode, decode, stateHash, NetSession, memoryPair, wsTransport, makeInit, detachmentList };
