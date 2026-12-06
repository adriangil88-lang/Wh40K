const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
const mk=us=>{const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);return g;};
(async()=>{
{const u=R.makeUnit(db,'TRAITOR ENFORCER',{owner:0});const g=mk([u]);await g.trigger('startOfBattle');
const ch=u.models.filter(m=>(m.keywords||[]).includes('CHARACTER')||m.label==='TRAITOR ENFORCER'),og=u.models.find(m=>m.label==='TRAITOR OGRYN');
assert(u.models.some(m=>m.mods&&m.mods.fnp===4),'FNP 4+ a algún modelo');
assert(!(og.mods&&og.mods.fnp===4)||(og.keywords||[]).includes('CHARACTER'),'Ogryn no es CHARACTER');
og.destroyed=true;og.wounds=0;await g.trigger('modelDestroyed',og);
assert(!u.models.some(m=>m.mods&&m.mods.fnp===4),'se retira al morir el Ogryn');}
{const l=R.makeUnit(db,'DARK COMMUNE',{owner:0}),b=R.makeUnit(db,'CULTIST FIREBRAND',{owner:0});const g=mk([l,b]);g.attachUnits(b,l);await g.trigger('startOfBattle');
assert(b.models.some(m=>m.prof.InSv===5),'5+ invulnerable en anfitrión');}
console.log('lote359 ok');})().catch(e=>{console.error(e);process.exit(1)});
