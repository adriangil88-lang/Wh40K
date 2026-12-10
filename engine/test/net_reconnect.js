// Reconexión automática a mitad de partida + chat + hash de estado. Requiere server/relay.js (puerto 8798).
const assert = require('assert'); const path = require('path'); const W = require('../index'); const N = W.net; const R = require('../roster'); const db = R.loadDB();
const D = require('../../app/www/data/board_layouts.json'); const lid = Object.keys(D)[0];
const WSraw = require('../../server/node_modules/ws'); const { spawn } = require('child_process');
const socks = []; class WS extends WSraw { constructor(u) { super(u); socks.push(this); } }
const init = N.makeInit({ lists: [[{ name: 'Battle Sisters Squad', count: 10 }], [{ name: 'Intercessor Squad', count: 10 }]], layout: lid, seed: 11, first: 0, maxRounds: 1 });
const summary = g => JSON.stringify([g.round, g.players.map(p => p.cp), g.dice.s, g.units.map(u => u.models.filter(m => !m.destroyed).length)]);
async function client(tr, me, log, hook) {
  let g; const ai = new W.AI.AI(me, {}, { eps: 0.3, rng: (() => { let s = 5 + me; return () => (s = (s * 16807) % 2147483647) / 2147483647; })() });
  const sess = new N.NetSession(tr, me, log); tr.onreconnect = () => sess.resendOwn(); if (hook) hook(sess);
  const local = async (k, p, pl, d) => ai.handler(g)(k, p, pl, d);
  g = N.createGame(init, { W, db, D, ask: null, notify: null });
  g.askFn = sess.wrapAsk(local, g); g.notifyFn = sess.wrapNotify(async () => {}); await g.setupBattle(0); await g.playBattle(); return { g, sess };
}
(async () => {
  const srv = spawn('node', [path.join(__dirname, '../../server/relay.js'), '8798'], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 700));
  try {
    const states = []; const a = await N.wsTransport('ws://localhost:8798', 'r1', { WS, role: 'host', token: 'A', delay: () => 50, onState: s => states.push(s) }); a.send(init);
    const b = await N.wsTransport('ws://localhost:8798', 'r1', { WS, role: 'join', token: 'B', delay: () => 50 });
    const chats = []; let cut = 0;
    const hookB = s => { s.onChat = m => chats.push(m.text); };
    const hookA = s => { const orig = s.wrapAsk.bind(s); s.wrapAsk = (l, g) => { const f = orig(l, g); return async (...x) => { if (s.seq === 20 && !cut) { cut = 1; socks[0].terminate(); } if (s.seq === 40 && cut === 1) { cut = 2; socks[socks.length - 1].terminate(); } return f(...x); }; }; setTimeout(() => s.chat('hola'), 300); };
    const [ra, rb] = await Promise.all([client(a, 0, [], hookA), client(b, 1, [], hookB)]);
    assert.strictEqual(summary(ra.g), summary(rb.g), 'mismo estado tras reconexiones');
    assert(states.includes('reconnecting') && states.includes('ok'), 'hubo reconexión: ' + states); assert.strictEqual(cut, 2);
    assert(chats.includes('hola'), 'el chat llega');
    console.log('net_reconnect OK', summary(ra.g), 'estados', states.join());
  } finally { srv.kill(); }
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
