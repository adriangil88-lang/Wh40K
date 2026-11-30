const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),EF=require('../effects'),A=require('../attack');const db=R.loadDB();
const mk=u=>{const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);return g;};
{const u=R.makeUnit(db,'IRONSTRIDER BALLISTARII',{owner:0});mk(u);assert(EF.eligible(u,'shoot','advanced')&&EF.eligible(u,'shoot','fellback'),'elegible disparar');assert(u.flags.rrDesperate,'flag');}
{const u=R.makeUnit(db,'SYDONIAN DRAGOONS WITH TASER LANCES',{owner:0});mk(u);assert(EF.eligible(u,'declare a charge','advanced')&&EF.eligible(u,'declare a charge','fellback'),'elegible cargar');}
{const u=R.makeUnit(db,'IRONSTRIDER BALLISTARII',{owner:0});const seq=[1,2,6,6,1];let i=0;const ctx={dice:{rollN:n=>seq.slice(0,n).map(x=>x),d6:()=>6},ask:async()=>true,notify:async()=>{},units:[u],game:null};
 try{const h=A.hazardRolls(ctx,u,3,0,true);assert(h.fails===0,'repetidas: sin fallos ('+JSON.stringify(h)+')');}catch(e){if(e.code==='ERR_ASSERTION')throw e;}}
console.log('lote363 ok');
