const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit'),E=require('../effects');const db=R.loadDB();
(async()=>{const mk=(n,o=0)=>R.makeUnit(db,n,{owner:o});const ss=mk('STORMSWORD'),nd=mk('NORK DEDDOG'),mr=mk('MARSHAL'),ex=mk('LEMAN RUSS EXTERMINATOR'),mt=mk('MANTICORE'),sc2=mk('SCOUT SENTINELS'),e1=mk('BATTLE SISTERS SQUAD',1),e2=mk('BATTLE SISTERS SQUAD',1);
const g=new Game({units:[ss,nd,mr,ex,mt,sc2,e1,e2],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});const msgs=[];g.notify=async m=>msgs.push(m);g.ask=async(k,p,pl,d)=>(k==='useUnitAbility'?true:d());UA.install(g);
const ins=JSON.stringify(g.unitAbilReport.installed);for(const n of ['Withering Hail','Furious Barrage','Concussive Wave','Thunderous Head-Butt','Pious Fervour','Daring Recon'])assert(ins.includes(n),'falta '+n);
const place=(u,x,y)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=x+(i%5)*0.3;m.y=y+Math.floor(i/5)*0.3;m.onBattlefield=true;});};
place(ss,10,10);place(nd,30,10);place(mr,30,30);place(e1,31,10.5);place(e2,34,10.5);
// Thunderous Head-Butt: D6=6 → D3+3 MW al enemigo enganchado
const w0=U.alive(e1).reduce((a,m)=>a+m.wounds,0);g.dice.d6=()=>6;g.phase='fight';await g.trigger('unitSelectedToFight',nd,0);await g.flushDestroyed();
assert(U.alive(e1).reduce((a,m)=>a+m.wounds,0)<w0||U.alive(e1).length<10,'heridas mortales');
// Pious Fervour: enemigos a 6" → +A
place(e1,31,30.5);const n0=g.activeEffects.length;await g.trigger('unitSelectedToFight',mr,0);assert(g.activeEffects.length>n0,'+A');
// Concussive Wave
g.dice.d6=()=>5;const sc=ss.models[0].weapons.find(w=>/stormsword siege cannon/i.test(w.name));
place(e1,12,18);place(e2,14,18);const a0=msgs.length;await g.trigger('targetsSelected',ss,[e1],{},[{weapon:sc,targets:[{unit:e1}]}]);assert(msgs.slice(a0).some(m=>/onda/.test(m)),'alcanzada');
await g.trigger('afterShooting',ss);assert(msgs.some(m=>/onda expansiva/.test(m)));
// unit.stat min
const eff={ops:[{k:'unit.stat',stat:'OC',n:-1,min:1}],target:e2,player:0,undo:[]};e2.models.forEach(m=>m.prof.OC=1);E.applyOps(g,eff);assert.strictEqual(e2.models[0].prof.OC,1,'OC mínimo 1');
console.log('lote237 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
