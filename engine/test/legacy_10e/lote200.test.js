const assert=require('assert');const R=require('../roster');const db=R.loadDB();const n=x=>R.makeUnit(db,x,{owner:0}).models.length,sr=x=>R.sizeRange(R.findSheet(db,x));
assert.strictEqual(n('CADIAN SHOCK TROOPS'),10);assert.deepStrictEqual(sr('CADIAN SHOCK TROOPS').sizes,[[10,10],[20,20]]);assert.strictEqual(R.makeUnit(db,'CADIAN SHOCK TROOPS',{owner:0,count:20}).models.length,20);
assert.strictEqual(n('SISTERS NOVITIATE SQUAD'),10);assert.strictEqual(n('CHIMERA'),1);assert.strictEqual(n('FALCON'),1);assert.strictEqual(n('JAKHALS'),10);assert.strictEqual(n('BURNA BOYZ'),5);assert.strictEqual(sr('GRETCHIN').max,22);
const c=R.makeUnit(db,'SAINT CELESTINE',{owner:0});assert.deepStrictEqual(c.models.map(m=>m.label),['CELESTINE','GEMINAE SUPERIA','GEMINAE SUPERIA']);
const k=R.makeUnit(db,'CADIAN COMMAND SQUAD',{owner:0});assert.strictEqual(k.models.length,5);
const t=R.makeUnit(db,'CATACHAN COMMAND SQUAD',{owner:0});assert.deepStrictEqual(t.models.map(m=>m.prof.W),[3,1,1,1,1]);
console.log('lote200 ok');
// Lote 201: equipo por modelo
{const w=u=>u.models.map(m=>(m.weapons||[]).map(x=>x.name).join(','));
const cs=w(R.makeUnit(db,'CADIAN SHOCK TROOPS',{owner:0}));assert.ok(/Laspistol/.test(cs[0])&&/Lasgun/.test(cs[1])&&!/Lasgun/.test(cs[0]),'sargento vs tropa');
const bb=w(R.makeUnit(db,'BURNA BOYZ',{owner:0}));assert.ok(/Big shoota/.test(bb[0])&&/Burna/.test(bb[1]));
const sv=w(R.makeUnit(db,'SERVITOR BATTLECLADE',{owner:0}));assert.ok(/Heavy arc/i.test(sv[1])&&/Heavy bolter/i.test(sv[2])&&/Phosphor/i.test(sv[3]));
console.log('lote201 ok');}
