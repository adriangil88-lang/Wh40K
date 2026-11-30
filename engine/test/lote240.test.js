const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit'),E=require('../effects');const db=R.loadDB();
(async()=>{const mk=(n,o=0)=>R.makeUnit(db,n,{owner:o});const hf=mk('HELLFLAYERS'),pr=mk('POX RIDERS'),gs=mk('GIANT CHAOS SPAWN'),dp=mk('HERETIC ASTARTES DAEMON PRINCE WITH WINGS'),br=mk('GREATER BRASS SCORPION'),kr=mk('KNIGHT RAMPAGER'),ky=mk('KYTAN RAVAGER'),en=mk('BATTLE SISTERS SQUAD',1),en2=mk('BATTLE SISTERS SQUAD',1);
const g=new Game({units:[hf,pr,gs,dp,br,kr,ky,en,en2],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});const msgs=[];g.notify=async m=>msgs.push(m);g.ask=async(k,p,pl,d)=>d();UA.install(g);
const ins=JSON.stringify(g.unitAbilReport.installed);for(const n of ['Cutting Down The Foe','Bloodlust','Runes Of The Blood God','Bounding Assault','MIKHORNE','Regenerating Monstrosity'])assert(ins.includes(n),'falta '+n);
for(const u of g.units){u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+(i%5)*1.2+(u===en||u===en2?30:0);m.y=10+Math.floor(i/5)*1.2+(u===en2?20:0);m.onBattlefield=true;});}
const w=hf.models[0].weapons.find(x=>x.range==='Melee');const mkAtk=()=>({S:+w.S||4,D:+w.D||1,AP:0,skill:3,hitMod:0});
let a1=mkAtk();E.modifyAttack(g,hf,en,w,a1,true,hf.models[0]);const s0=a1.S,d0=a1.D;
g.tf(hf).charged=true;let a2=mkAtk();E.modifyAttack(g,hf,en,w,a2,true,hf.models[0]);assert.strictEqual(a2.S,s0+1,'+1 F tras cargar');assert.strictEqual(a2.D,d0+1,'+1 D tras cargar');
// Regenerating Monstrosity
gs.models[0].wounds=1;g.dice.expr=()=>2;await g.trigger('startOfCommand',0);assert.strictEqual(gs.models[0].wounds,3);
console.log('lote240 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
