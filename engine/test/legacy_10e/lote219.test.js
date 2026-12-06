const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects');const db=R.loadDB();
(async()=>{const fp=R.makeUnit(db,'FIRE PRISM',{owner:0}),sh=R.makeUnit(db,'SHADOWSEER',{owner:0}),lh=R.makeUnit(db,'LHYKHIS',{owner:0}),host=R.makeUnit(db,'STRIKING SCORPIONS',{owner:0}),en=R.makeUnit(db,'TERMAGANTS',{owner:1});
const g=new Game({units:[fp,sh,lh,host,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
const ins=JSON.stringify(g.unitAbilReport.installed);for(const n of ['Crystal Matrix','Fog Of Dreams','Treacherous Illusion','Empyric Ambush'])assert(ins.includes(n),'falta '+n);
// Crystal Matrix
await g.trigger('unitSelectedToShoot',fp,0);assert.deepStrictEqual([fp.flags.freeRr.hit,fp.flags.freeRr.wound],[1,1]);await g.trigger('afterShooting',fp);assert(!fp.flags.freeRr,'se limpia');
// Fog Of Dreams: solo con líder unido
const lim=()=>E.effectsOn(g,host,'def.rangeLimit').length;
const far={x:0,y:0,r:0.5,wounds:1,onBattlefield:true};
host.components=[{unit:sh,role:'leader',keywords:['CHARACTER']}];
assert(lim()>=1,'rangeLimit presente');
// Treacherous Illusion: efecto sobre enemigos
assert((g.activeEffects||[]).some(e=>/Treacherous Illusion/.test(e.stratagem)&&e.target===en),'efecto en enemigo');
// Empyric Ambush
host.components=[{unit:lh,role:'leader',keywords:['CHARACTER']}];
assert(host.flags.flickerCharge(),'con líder puede cargar');
host.components=[];assert(!host.flags.flickerCharge(),'sin líder no');
console.log('lote219 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
