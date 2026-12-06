// Psychic Hood, Enforcer (eligible charge after fall back), Narthecium D3+1
const assert=require('assert'),R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects');const db=R.loadDB();
(async()=>{const lib=R.makeUnit(db,'LIBRARIAN',{owner:0}),enf=R.makeUnit(db,'RENEGADE ENFORCER',{owner:0}),ap=R.makeUnit(db,'APOTHECARY',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[lib,enf,ap,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[lib,enf,ap,en].forEach(u=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+i*2;m.y=10;m.onBattlefield=true;});});
UA.install(g);
assert(lib.models.every(m=>m.mods.fnpPsy===4||(m.mods.fnp)),'Psychic Hood: FNP 4+ psíquico');
assert(E.eligible(enf,'declare a charge','fellback'),'Enforcer: puede declarar carga tras Fall Back');
console.log('abil_a ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
