const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects');const db=R.loadDB();
(async()=>{
const sk=R.makeUnit(db,'CORSAIR SKYREAVERS',{owner:0});sk.location='battlefield';sk.models.forEach((m,j)=>{m.x=10+j;m.y=10;m.onBattlefield=true});
const g=new Game({units:[sk],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
g.active=0;g.phase='fight';g.turn=1;g.tf(sk).eligibleToFightThisPhase=true;
let got=null;const orig=E.applyAsync;E.applyAsync=async(gg,eff)=>{if(eff.stratagem==='Raid And Run')got=eff.ops[0];return orig(gg,eff)};
await g.trigger('endOfFight',0);
console.log('op',JSON.stringify(got));assert(got&&got.type==='normal'&&got.dist==='D3+3');
console.log('lote439 ok');})().catch(x=>{console.error(x);process.exit(1)});
