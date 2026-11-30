const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{const mk=(n,o=0)=>R.makeUnit(db,n,{owner:o});
const fx=mk('FLUXMASTER'),en=mk('BATTLE SISTERS SQUAD',1);
const g=new Game({units:[fx,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});const msgs=[];g.notify=async m=>msgs.push(m);g.ask=async(k,p,pl,d)=>d();UA.install(g);
assert(g.sixChangers&&g.sixChangers.some(c=>c.unit===fx&&c.per==='round'),'registrado');
const place=(u,x,y)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=x+(i%5)*1.2;m.y=y+Math.floor(i/5)*1.2;m.onBattlefield=true;});};
place(fx,10,10);place(en,10,18);
g.phase='shooting';g.active=0;g.round=1;g.turn=1;g.dice.d6=()=>1;g.dice.rollN=n=>Array(n).fill(1);
const types=g.shootingTypes(fx);assert(types.length,'puede disparar');await g.shoot(fx,types[0],{});
assert(msgs.some(m=>/cambia una tirada de impactar/.test(m)),'cambió una tirada de impactar: '+msgs.slice(-5).join(' | '));
assert((g._abilUsed||new Set()).has('six:'+fx.id+':Altered Reality (Psychic):1')||[...g._abilUsed].some(k=>/^six:/.test(k)),'una vez por ronda');

// Reactivos
const dr=mk('DEATH RIDERS'),sb=mk('SWORD BRETHREN SQUAD'),vk=mk('VALKYRIE'),cs=mk('COMMANDER SHADOWSUN'),kel=mk('KELERMORPH'),e2=mk('BATTLE SISTERS SQUAD',1);
const g2=new Game({units:[dr,sb,vk,cs,kel,e2],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});const m2=[];g2.notify=async m=>m2.push(m);g2.ask=async(k,p,pl,d)=>d();UA.install(g2);
let moves=0;const E=require('../effects');const orig=E.applyAsync;E.applyAsync=async(g,eff)=>{if(eff.ops&&eff.ops[0]&&eff.ops[0].k==='move'&&eff.ops[0].dist==='6')moves++;return orig(g,eff);};
const pl2=(u,x,y)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=x+(i%5)*1.2;m.y=y+Math.floor(i/5)*1.2;m.onBattlefield=true;});};
pl2(dr,5,5);pl2(sb,30,5);pl2(vk,5,30);pl2(cs,30,30);pl2(kel,45,30);pl2(e2,17,5);
g2.phase='movement';g2.active=1;await g2.trigger('unitMoved',e2,'normal');assert.strictEqual(moves,1,'Screening Line');
// Exploit: e2 trabado con sb antes de retirarse
pl2(e2,31.5,5);g2.engagedWith=u=>u===e2?[sb]:(u===sb?[e2]:[]);await g2.trigger('unitSelectedToMove',e2,'fallback',1);g2.engagedWith=u=>[];await g2.trigger('unitMoved',e2,'fallback');assert.strictEqual(moves,2,'Exploit');
assert(g2.activeEffects.some(e=>e.target===cs||e.ops.some(o=>o.k==='atk.rr'&&o.v===1)),'Hero Of The Empire');
E.applyAsync=orig;
console.log('lote249 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
