const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{const mk=(n,o=0)=>R.makeUnit(db,n,{owner:o});
const place=(u,x,y)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=x+(i%5)*1.2;m.y=y+Math.floor(i/5)*1.2;m.onBattlefield=true;});};
// Lithe Embarkation: buscar una unidad Ynnari Infantry embarcable
const names=require('../units_db.json').filter(d=>(d.keywords||[]).concat(d.faction_keywords||[]).map(x=>x.toUpperCase()).includes('YNNARI')&&(d.keywords||[]).map(x=>x.toUpperCase()).includes('INFANTRY')).map(d=>d.name);
let done=false;for(const n of names){const vn=mk('YNNARI VENOM'),inf=mk(n);const g=new Game({units:[vn,inf],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);place(vn,10,10);place(inf,10,14);
 if(!g.canEmbark(inf,vn,{dist:6,ignoreSetUp:true}))continue;g.phase='fight';await g.trigger('endOfPhase');assert.strictEqual(inf.location,'embarked','Lithe Embarkation: '+n);assert((vn.embarked||[]).includes(inf));done=true;break;}
assert(done,'alguna unidad Ynnari pudo embarcar');
// Bestial Raiders
const fb=mk('FELLGOR BEASTMEN');const g2=new Game({units:[fb],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g2.notify=async()=>{};g2.ask=async(k,p,pl,d)=>d();UA.install(g2);fb.location='reserves';await g2.trigger('startOfBattle');
assert(fb.flags.roundPlus1&&fb.flags.ingressRound1,'Bestial Raiders');
// Shadow Of Khorne
const sk=mk('SKULL ALTAR'),kh=mk('BLOODLETTERS');const g3=new Game({units:[sk,kh],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g3.notify=async()=>{};g3.ask=async(k,p,pl,d)=>d();g3.shadowOfChaos={0:{ext:[],within:()=>false}};UA.install(g3);place(sk,10,10);place(kh,14,10);
await g3.trigger('startOfBattle');assert(g3.shadowOfChaos[0].ext.length>=1&&g3.shadowOfChaos[0].ext.some(f=>f(kh)),'Shadow of Chaos ext');assert(g3.bsRerollFns.some(f=>f(kh)),'rr BS');
console.log('lote251 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
