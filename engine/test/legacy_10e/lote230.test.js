const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),S=require('../strat');const db=R.loadDB();
(async()=>{const ca=R.makeUnit(db,'CALLIDUS ASSASSIN',{owner:0}),nv=R.makeUnit(db,'NAVIGATOR',{owner:0}),en=R.makeUnit(db,'CALLIDUS ASSASSIN',{owner:1}),en2=R.makeUnit(db,'CALLIDUS ASSASSIN',{owner:1});
const g=new Game({units:[ca,nv,en,en2],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes('Gaze Into The Empyrean'));assert(g.setupBans&&g.setupBans.some(b=>b.unit===nv&&b.dist===12));
assert(g.cpTaxes.length>=1);
for(const u of g.units){u.location='battlefield';}
const place=(u,x)=>U_alive(u).forEach(m=>{m.x=x;m.y=10;m.onBattlefield=true;});const U_alive=u=>u.models.filter(m=>!m.destroyed);
place(ca,5);place(nv,40);place(en,8);place(en2,40);
const def=g.stratagems.find(s=>s.name==='COMMAND RE-ROLL')||{name:'T',cp:1,windows:[],targets:()=>[],apply:async()=>true};
g.players[1].cp=5;await S.use(g,1,def,en,g.ctx?g.ctx():{});assert.strictEqual(g.players[1].cp,3,'+1PC cerca del Callidus (coste 2)');
g.players[1].cp=5;await S.use(g,1,def,en2,g.ctx?g.ctx():{});assert.strictEqual(g.players[1].cp,4,'sin recargo lejos');
console.log('lote230 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
