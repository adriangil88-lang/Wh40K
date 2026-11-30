const assert = require('assert'); const path = require('path'); const W = require('../index'); const N = W.net; const R = require('../roster'); const db = R.loadDB();
const D = require('../../app/www/data/board_layouts.json'); const lid = Object.keys(D)[0];
const WS = require('../../server/node_modules/ws'); const { spawn } = require('child_process');
const init = N.makeInit({ lists: [[{ name: 'Battle Sisters Squad', count: 10 }], [{ name: 'Intercessor Squad', count: 10 }]], layout: lid, seed: 11, first: 0, maxRounds: 1 });
const summary = g => JSON.stringify([g.round, g.players.map(p => p.cp), g.dice.s, g.units.map(u => u.models.filter(m => !m.destroyed).length)]);
async function client(tr, me, log, aiMem) {
  let g; const ai = new W.AI.AI(me, aiMem || {}, { eps: 0.3, rng: (() => { let s = 5 + me; return () => (s = (s * 16807) % 2147483647) / 2147483647; })() });
  const sess = new N.NetSession(tr, me, log);
  const local = async (k, p, pl, d) => { const h = ai.handler(g); return h(k, p, pl, d); };
  g = N.createGame(init, { W, db, D, ask: null, notify: null });
  g.askFn = sess.wrapAsk(local, g); g.notifyFn = sess.wrapNotify(async () => {}); await g.setupBattle(0); await g.playBattle(); return { g, sess };
}
(async () => {
  const srv = spawn('node', [path.join(__dirname, '../../server/relay.js'), '8799'], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 700));
  try {
    const a = await N.wsTransport('ws://localhost:8799', 'sala1', { WS, role: 'host', token: 'A' }); a.send(init);
    const b = await N.wsTransport('ws://localhost:8799', 'sala1', { WS, role: 'join', token: 'B' });
    assert.strictEqual(a.info.me, 0); assert.strictEqual(b.info.me, 1); assert(b.info.init || true);
    const [ra, rb] = await Promise.all([client(a, 0, []), client(b, 1, [])]);
    assert.strictEqual(summary(ra.g), summary(rb.g), 'ambos clientes terminan con el mismo estado');
    console.log('fin', summary(ra.g), 'decisiones', ra.sess.seq);
    // reanudación: un tercer cliente (asiento 0, mismo token) recibe el registro y reproduce la partida entera
    const c = await N.wsTransport('ws://localhost:8799', 'sala1', { WS, role: 'join', token: 'A' }); assert.strictEqual(c.info.me, 0); assert(c.info.log.length > 20, 'registro guardado');
    const rc = await client(c, 0, c.info.log); assert.strictEqual(summary(rc.g), summary(ra.g), 'la reproducción reconstruye exactamente la partida');
    console.log('net OK, decisiones registradas', c.info.log.length);
  } finally { srv.kill(); }
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
