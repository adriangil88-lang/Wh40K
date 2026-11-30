const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{const ev=R.makeUnit(db,'EVERSOR ASSASSIN',{owner:0}),cx=R.makeUnit(db,'CULEXUS ASSASSIN',{owner:0}),dx=R.makeUnit(db,'INQUISITOR DRAXUS',{owner:0}),sd=R.makeUnit(db,'SUBDUCTOR SQUAD',{owner:0}),en=R.makeUnit(db,'CALLIDUS ASSASSIN',{owner:1}),en2=R.makeUnit(db,'CALLIDUS ASSASSIN',{owner:1});
const g=new Game({units:[ev,cx,dx,sd,en,en2],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
const ins=JSON.stringify(g.unitAbilReport.installed);for(const n of ['Overkill','Soulless Horror','Psychic Veil','Dedication To Duty'])assert(ins.includes(n),'falta '+n);
assert.strictEqual(sd.flags.lingerOnDeath,4);
for(const u of g.units){u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+i*0.3;m.y=10;m.onBattlefield=true;});}
en.models.forEach(m=>{m.x=15;m.y=10;});en2.models.forEach(m=>{m.x=16;m.y=11;});
// Soulless Horror: enemy a 5" → chequeo (2d6 forzado a 2 → falla)
g.dice.twoD6=()=>2;await g.trigger('startOfCommand',0);assert.strictEqual(en.battleShocked,true,'battle-shock forzado');
// una vez por batalla
en.battleShocked=false;await g.trigger('startOfCommand',0);assert.strictEqual(en.battleShocked,false,'solo una vez');
// Psychic Veil con 2+
g.dice.d6=()=>4;const n0=g.activeEffects.length;await g.trigger('startOfCommand',0);assert(g.activeEffects.length>n0,'efecto 18"');
// Overkill
g.phase='movement';const w=ev.models[0].weapons.find(x=>x.range==='Melee'),A0=w.A,M0=ev.models[0].prof.M;await g.trigger('unitSelectedToMove',ev,'normal',0);
assert.strictEqual(w.A,String(+A0+3));assert.notStrictEqual(ev.models[0].prof.M,M0);
console.log('lote232 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
