const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{const u=R.makeUnit(db,'NEMESOR ZAHNDREKH',{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes('Counter-Tactics'));
u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+i;m.y=10;m.onBattlefield=true;});
await g.trigger('stratagemUsed',{name:'Fire Overwatch'},0,null);assert(!g.stratTaxes,'propio no cuenta');
await g.trigger('stratagemUsed',{name:'Fire Overwatch'},1,null);assert(g.stratTaxes&&g.stratTaxes[0].name==='Fire Overwatch'&&g.stratTaxes[0].player===1,'impuesto');
await g.trigger('stratagemUsed',{name:'Go To Ground'},1,null);assert(g.stratTaxes.length===1,'una vez por batalla');
console.log('lote266 ok');})().catch(e=>{console.error(e);process.exit(1)});
