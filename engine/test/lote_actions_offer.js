// 16.01: las acciones (misión principal, CLEANSE/PLUNDER) se ofrecen en la fase de disparo y la IA las inicia en partidas reales
const assert=require('assert');const W=require('../index'),R=require('../roster'),N=require('../net'),{AI}=require('../ai');
const D=require('../../app/www/data/board_layouts.json'),db=R.loadDB();
function army(slug,seed){const pool=db.filter(u=>u.slug===slug&&!u.legends&&u.points&&u.role!=='LEADER');let pts=0,out=[],i=seed;while(pts<900&&out.length<9){const u=pool[(i=(i*31+7)%pool.length)];let sz;try{sz=R.sizeRange(u)}catch(e){continue}let c;try{c=R.unitCost(u,sz.min,1)}catch(e){continue}if(!c||pts+c>1000)continue;pts+=c;out.push({name:u.name,count:sz.min})}return out}
(async()=>{let offered=0,started=0,names=new Set();
 for(let seed=1;seed<=10;seed++){
  const init=N.makeInit({lists:[army('space-marines',3+seed),army('orks',5+seed)],layout:Object.keys(D)[seed%Object.keys(D).length],seed,first:seed%2,maxRounds:3,edition:'11e'});
  const g=N.createGame(init,{W,db,D,ask:null,notify:null});const ais=[new AI(0,{},{rng:()=>0.5}),new AI(1,{},{rng:()=>0.5})];const hs=ais.map(a=>a.handler(g));g.showTables=false;
  const sa=g.startAction.bind(g);g.startAction=async(u,a,p)=>{const r=await sa(u,a,p);if(r){started++;names.add(a.name)}return r};
  g.askFn=async(k,p,pl,d)=>{ if(k==='selectShootingType'){const acts=pl.types.filter(t=>t&&t.start);if(acts.length){offered++;assert(acts.every(t=>t.name&&t.key),'opciones de acción con nombre/clave');assert(typeof d()!=='object'||!d()||!d().start,'el valor por defecto nunca inicia una acción')}}
   return hs[p](k,p,pl,d)};
  g.notifyFn=async()=>{};await g.setupBattle(0);await g.playBattle();}
 assert(offered>0,'se ofrecen acciones');assert(started>0,'la IA inicia acciones: '+started);
 console.log('lote_actions_offer ok · ofrecidas',offered,'· iniciadas',started,[...names].join(','));
})().catch(e=>{console.error(e);process.exit(1)});
