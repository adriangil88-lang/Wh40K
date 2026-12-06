const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const w=R.makeUnit(db,'WRAITHKNIGHT',{owner:0});w.location='battlefield';w.models.forEach((m,j)=>{m.x=10+j;m.y=5;m.onBattlefield=true});
const g=new Game({units:[w],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>q==='superHeavyMobile'?true:d();UA.install(g);await g.trigger('startOfBattle');
const spec={};const fin=await g.superHeavyPrep(w,0,spec);assert(w.models.every(m=>m.mods.superHeavy&&m.mods.shTall),'Titanic Strides activa superHeavy+shTall');assert(typeof spec.passEnemyModel==='function','atraviesa modelos no TITANIC');
console.log('lote415 ok');})().catch(e=>{console.error(e);process.exit(1)});
