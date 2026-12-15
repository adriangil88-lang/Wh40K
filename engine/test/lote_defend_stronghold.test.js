// DEFEND STRONGHOLD (When Drawn): «If it is the first battle round, draw one new Secondary Mission card…» — sin «you can»: obligatorio
const assert = require('assert'), W = require('../index'), R = require('../roster'), NET = require('../net'), D = require('../../app/www/data/board_layouts.json');
(async () => { const db = R.loadDB(); const lst = [{ name: 'INTERCESSOR SQUAD', count: 5 }];
  const g = NET.createGame(NET.makeInit({ lists: [lst, lst], layout: Object.keys(D)[0], seed: 4, first: 0, maxRounds: 1, dets: [[], []], edition: '11e' }), { W, db, D, ask: null, notify: async () => {} });
  const S = g.secondaries, st = S.st[0]; S.setup = true; st.mode = 'tactical'; st.active = []; st.deck = ['DEFEND STRONGHOLD', 'NO PRISONERS', 'PLUNDER', 'OUTFLANK', 'FORWARD POSITION']; g.round = 1;
  const asked = []; g.askFn = async (k, p, pl, d) => { asked.push([k, pl && pl.card]); return d(); };
  await g.trigger('startOfCommand', 0);
  assert(!asked.some(a => a[0] === 'whenDrawnRedraw' && a[1] === 'DEFEND STRONGHOLD'), 'no se pregunta: es obligatorio');
  assert(!st.active.includes('DEFEND STRONGHOLD') && st.active.length === 2, 'se roba otra carta y Defend Stronghold vuelve al mazo');
  console.log('defend stronghold ok'); })().catch(e => { console.error(e); process.exit(1); });
