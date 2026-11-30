const assert=require('assert');const {Game,U}=require('../index');const R=require('../roster');
(async()=>{const db=R.loadDB();
 const mk=(o,n,c,x,y=20)=>{const u=R.makeUnit(db,n,{owner:o,count:c});u.location='battlefield';U.alive(u).forEach((m,i)=>{m.x=x+(i%5)*1.3;m.y=y+Math.floor(i/5)*1.3});return u};
 const ah=mk(0,'AHRIMAN',1,10),rub=mk(0,'RUBRIC MARINES',5,13),en=mk(1,'INTERCESSOR SQUAD',5,25),
 g=new Game({units:[ah,rub,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});
 const msgs=[];g.notify=async m=>{msgs.push(m)};let rit='Doombolt',ch=true,casts=0;
 g.askFn=async(k,p,pl,d)=>{if(k==='selectRitualCaster')return casts++<1?pl.options[0]:null;if(k==='selectRitual')return rit;if(k==='channelWarp')return ch;return d()};
 require('../armyrules').install(g);g.round=1;g.turn=1;
 await g.trigger('startOfShooting',0);console.log(msgs.join('\n'));
 assert(msgs.some(m=>/Cabal of Sorcerers: AHRIMAN intenta Doombolt/.test(m)));
 console.log('thousand sons OK');
})().catch(e=>{console.error(e);process.exit(1)});
(async()=>{const db=R.loadDB();
 const mk=(o,n,c,x,y=20)=>{const u=R.makeUnit(db,n,{owner:o,count:c});u.location='battlefield';U.alive(u).forEach((m,i)=>{m.x=x+(i%5)*1.3;m.y=y+Math.floor(i/5)*1.3});return u};
 const ah=mk(0,'AHRIMAN',1,10),rub=mk(0,'RUBRIC MARINES',5,13),en=mk(1,'INTERCESSOR SQUAD',5,25),
 g=new Game({units:[ah,rub,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:11,stratagems:[]});
 const msgs=[];g.notify=async m=>{msgs.push(m)};let casts=0;
 g.askFn=async(k,p,pl,d)=>{if(k==='selectRitualCaster')return casts++<1?pl.options[0]:null;if(k==='selectRitual')return 'Destiny’s Ruin';if(k==='channelWarp')return true;return d()};
 require('../armyrules').install(g);g.round=1;g.turn=1;
 await g.trigger('startOfShooting',0);console.log(msgs.join('\n'));
 assert((g.activeEffects||[]).some(e=>e.stratagem==='Destiny’s Ruin'&&e.selected===en)||msgs.some(m=>/falla/.test(m)));
 console.log('destiny OK');
})().catch(e=>{console.error(e);process.exit(1)});
