const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects');const db=R.loadDB();
(async()=>{const d=R.makeUnit(db,'D-CANNON PLATFORM',{owner:0}),t=R.makeUnit(db,'TERMAGANTS',{owner:1});
const g=new Game({units:[d,t],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,df)=>df();UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes('Structural Collapse'),'instalada');
const eff=(g.activeEffects||[]).find(e=>e.stratagem==='Structural Collapse');assert(eff&&eff.ops.length===2,'efecto');
console.log('lote217 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
(async()=>{const A=require('../attack'),U=require('../unit'),{Dice}=require('../dice');
const P={M:6,T:4,Sv:7,InSv:null,W:20,Ld:6,OC:1};const mk=()=>U.mkUnit({owner:1,models:[U.mkModel({prof:{...P}})]});
const run=async(rr,force)=>{const t=mk();const c={dice:new Dice(),ask:async(k,p,pl,d)=>d(),notify:async()=>{}};c.dice.force(...force);
 await A.resolveAttackDice(c,[{skill:3,S:4,AP:0,D:'D6',autoHit:true,rrDmg:rr}],t);return 20-t.models[0].wounds;};
// hit(auto), wound 6, save n/a(Sv7 falla), damage 1 -> repite -> 5
const a=await run(1,[4,6,2,1,5]);assert.strictEqual(await run(undefined,[4,6,2,1,5]),1,'sin rr queda 1');assert.strictEqual(a,5,'repite daño 1 → 5');
const b=await run(1,[4,6,2,3,5]);assert.strictEqual(b,3,'daño 3 no se repite');
console.log('lote217 rrDmg ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
