// Autoguardado / reanudar: la partida guardada (init + decisiones) se reconstruye en otra "sesión" y continúa desde el mismo estado exacto
const assert=require('assert');const W=require('../index'),R=require('../roster'),N=require('../net'),{AI}=require('../ai');
const D=require('../../app/www/data/board_layouts.json'),db=R.loadDB();
const fs=require('fs');const UP=fs.existsSync(__dirname+'/../../app/www/undo.js')?'../../app/www/undo.js':'../../wh40k/app/www/undo.js';const {Runner}=require(UP);
function army(slug,seed){const pool=db.filter(u=>u.slug===slug&&!u.legends&&u.points&&u.role!=='LEADER');let pts=0,out=[],i=seed;while(pts<900&&out.length<8){const u=pool[(i=(i*31+7)%pool.length)];let sz;try{sz=R.sizeRange(u)}catch(e){continue}let c;try{c=R.unitCost(u,sz.min,1)}catch(e){continue}if(!c||pts+c>1000)continue;pts+=c;out.push({slug:u.slug,name:u.name,size:sz.min,wargear:{}})}return out}
const mkInit=()=>N.makeInit({lists:[army('space-marines',3),army('orks',5)],layout:Object.keys(D)[0],seed:7,first:0,maxRounds:2,edition:'11e'});
const fp=g=>JSON.stringify([g.round,g.turn,g.phase,g.players[0].cp,g.players[1].cp,g.mission&&g.mission.vp,g.dice.s,g.units.map(u=>u.models.map(m=>[m.x,m.y,m.destroyed?1:0,m.wounds]))]);
const mk=(init,onAsk,onAnswer,nots)=>{let cur;const S=Runner({N,mine:0,
  newGame(){const g=N.createGame(init,{W,db,D,ask:null,notify:null});const ais=[new AI(0,{},{rng:()=>0.5}),new AI(1,{},{rng:()=>0.5})];cur=ais.map(a=>a.handler(g));g.showTables=false;return g},
  local:async(k,p,pl,d,g)=>{await onAsk(S,g);return cur[p](k,p,pl,d)},onAnswer,notify:async()=>{nots.n++},label:k=>k,snapshot:g=>fp(g)});return S};
(async()=>{
 const init=mkInit();let saved=null,fpAt={},stopAt=60;
 // sesión 1: se "cierra la pestaña" al llegar a la decisión nº 60
 try{const S1=mk(init,async(S,g)=>{const seq=S.rec.answers.length;fpAt[seq]=fp(g);if(seq===stopAt)throw new Error('CERRADA')},(rec,g)=>{if(rec.live&&!rec.broken)saved=JSON.parse(JSON.stringify({init,answers:rec.answers,nots:rec.nots,round:g.round}))},{n:0});await S1.run();assert.fail('debía cortarse')}catch(e){assert.strictEqual(e.message,'CERRADA')}
 if(process.env.DUMP)fs.writeFileSync(process.env.DUMP,JSON.stringify({v:1,savedAt:Date.now(),mode:'ai',init:saved.init,size:'1000',answers:saved.answers,nots:saved.nots,round:saved.round,phase:'Prueba',vp:[0,0]}));assert(saved&&saved.answers.length===stopAt,'autoguardado con '+stopAt+' decisiones: '+(saved&&saved.answers.length));
 // sesión 2: se reanuda desde el guardado (con JSON de ida y vuelta, como IndexedDB / archivo exportado)
 let first=null,nots={n:0};const S2=mk(saved.init,async(S,g)=>{const seq=S.rec.answers.length;if(first===null&&seq>=saved.answers.length){first={seq,f:fp(g)}}},null,nots);
 const g=await S2.run({answers:saved.answers,nots:saved.nots,reseed:false});
 assert.strictEqual(first.seq,stopAt,'la reproducción termina justo en la decisión guardada');assert.strictEqual(first.f,fpAt[stopAt],'el estado (posiciones, PV, PC, dado) al reanudar coincide exactamente con el de la sesión original');
 assert(g.over||g.round>=2,'la partida reanudada termina');
 console.log('lote_resume ok · decisión',stopAt,'· ronda final',g.round);
})().catch(e=>{console.error(e);process.exit(1)});
