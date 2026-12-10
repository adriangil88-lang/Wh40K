// #58: deshacer reconstruyendo la partida; el estado en el punto coincide, el azar posterior se re-siembra
const assert=require('assert');const W=require('../index'),R=require('../roster'),N=require('../net'),{AI}=require('../ai');
const D=require('../../app/www/data/board_layouts.json'),db=R.loadDB();
const fs=require('fs');const UP=fs.existsSync(__dirname+'/../../app/www/undo.js')?'../../app/www/undo.js':'../../wh40k/app/www/undo.js';const {Runner}=require(UP);
function army(slug,seed){const pool=db.filter(u=>u.slug===slug&&!u.legends&&u.points&&u.role!=='LEADER');let pts=0,out=[],i=seed;while(pts<900&&out.length<8){const u=pool[(i=(i*31+7)%pool.length)];let sz;try{sz=R.sizeRange(u)}catch(e){continue}let c;try{c=R.unitCost(u,sz.min,1)}catch(e){continue}if(!c||pts+c>1000)continue;pts+=c;out.push({name:u.name,count:sz.min})}return out}
const init=N.makeInit({lists:[army('space-marines',3),army('orks',5)],layout:Object.keys(D)[0],seed:5,first:0,maxRounds:2,edition:'11e'});
const fp=g=>JSON.stringify([g.round,g.turn,g.phase,g.players[0].cp,g.players[1].cp,g.mission&&g.mission.vp,g.units.map(u=>u.models.map(m=>[m.x,m.y,m.destroyed?1:0,m.wounds]))]);
(async()=>{
 let ais,cur=null,asked0=0,undone=false,atCp=null,afterReplay=null,seeds=[];
 const S=Runner({N,mine:0,
  newGame(){const g=N.createGame(init,{W,db,D,ask:null,notify:null});ais=[new AI(0,{},{rng:()=>0.5}),new AI(1,{},{rng:()=>0.5})];cur=ais.map(a=>a.handler(g));g.showTables=false;return g},
  local:async(k,p,pl,d,g)=>{
    if(p===0&&g.active===0){asked0++;
      if(!undone&&asked0>=25&&S.can()){const opts=S.options();assert(opts.length>=1,'hay puntos');const cp=opts[Math.min(2,opts.length-1)];undone=true;atCp=cp;assert(cp.dice>=0);throw S.request(cp)}
      if(undone&&!afterReplay){afterReplay=fp(g);seeds.push(g.dice.s)} }
    return cur[p](k,p,pl,d)},
  notify:async()=>{},label:(k)=>k,snapshot:g=>fp(g),
 });
 const g=await S.run();
 assert(undone,'se pidió deshacer');assert.strictEqual(S.undos,1);
 assert.strictEqual(afterReplay,atCp.snap,'el estado en el punto coincide con el original');
 assert(g.over||g.round>=2,'la partida continúa y termina');
 console.log('undo OK · punto',atCp.label,'· decisiones propias hasta el punto',atCp.idx,'· ronda final',g.round);
})().catch(e=>{console.error(e);process.exit(1)});
