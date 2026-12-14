const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const sm=R.makeUnit(db,'RUKKATRUKK SQUIGBUGGY',{owner:0}),en=R.makeUnit(db,'WRAITHBLADES',{owner:1}),ab=R.makeUnit(db,'ABADDON THE DESPOILER',{owner:0});
[sm,en,ab].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j*0.5+(i==1?2:0);m.y=10+(i==2?25:0);m.onBattlefield=true;m.mods=m.mods||{}})});
const g=new Game({units:[sm,en,ab],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>q==='useOncePerBattle'?true:d();UA.install(g);
g.active=0;g.turn=1;g.phase='shooting';g.dice.d6=()=>5;const w0=en.models.reduce((s,m)=>s+(m.destroyed?0:m.wounds),0);await g.trigger('startOfShooting');const w1=en.models.reduce((s,m)=>s+(m.destroyed?0:m.wounds),0);console.log('Squig',w0,w1);assert(w1<w0,'Squig Mine');
g.players[0].cp=0;ab.flags.pactOk=true;ab.flags.pactRoll=8;await g.trigger('darkPactMade',ab);assert(g.players[0].cp===0,'v1.7: Dark Destiny sustituida por Tactical Leader; ya no da PC por pacto');
console.log('lote463 ok');})().catch(x=>{console.error(x);process.exit(1)});
