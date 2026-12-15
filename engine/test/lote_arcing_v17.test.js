// Malevolent Arcing v1.7: tras disparar, elige una unidad enemiga impactada por la Twin Tesla Destructor; D6 para ella y para cada enemiga a ≤3"; 5+ → D3 heridas mortales
const assert=require('assert'),R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const mk=(n,o,x,y=5)=>{const u=R.makeUnit(db,n,{owner:o});u.location='battlefield';u.models.forEach((m,j)=>{m.x=x+j*0.5;m.y=y;m.onBattlefield=true;m.mods=m.mods||{}});return u;};
const ab=mk('ANNIHILATION BARGE',0,10),t1=mk('LEGIONARIES',1,25,5),t2=mk('LEGIONARIES',1,27,6),t3=mk('LEGIONARIES',1,50,5);
const g=new Game({units:[ab,t1,t2,t3],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>q==='useUnitAbility'?true:d();UA.install(g);
let rolls=0;g.dice.d6=()=>{rolls++;return 5};
g.phase='shooting';g.active=0;ab.flags.hitUnits=new Set([t1]);ab.flags.hitWeps=new Map([[t1,new Set(['Twin tesla destructor'])]]);
const mw=[];const A0=require('../attack');const orig=A0.mortalWoundsA;A0.mortalWoundsA=async(c,u,n)=>{mw.push([u,n]);};g.dice.expr=()=>2;
await g.trigger('afterShooting',ab,'ranged');A0.mortalWoundsA=orig;
assert.strictEqual(rolls,2,'D6 para el objetivo y la unidad a ≤3" (no la lejana)');assert.strictEqual(mw.length,2,'ambas alcanzadas sufren D3');
rolls=0;ab.flags.hitWeps=new Map([[t1,new Set(['Other weapon'])]]);await g.trigger('afterShooting',ab,'ranged');assert.strictEqual(rolls,0,'si no la impactó la Twin Tesla Destructor no hay efecto');
console.log('arcing v1.7 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
