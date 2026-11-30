const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{const img=R.makeUnit(db,'IMAGIFIER',{owner:0}),sis=R.makeUnit(db,'BATTLE SISTERS SQUAD',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[img,sis,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};let asked=0;g.ask=async(k,p,pl,d)=>{if(pl&&pl.ability==='Litany Of Deeds')asked++;return d();};
[img,sis,en].forEach(u=>{u.location='battlefield';u.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});});
UA.install(g);
const AR=require('../armyrules');if(AR.install)AR.install(g);
const pl=g.players[0];if(!pl.gainMiracle){console.log('lote160 skip (sin Acts of Faith en este setup)');return;}
await pl.gainMiracle('test',sis);assert.strictEqual(asked,1,'pregunta de Litany');assert.strictEqual(pl.miracle.length,1);
console.log('lote160 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
