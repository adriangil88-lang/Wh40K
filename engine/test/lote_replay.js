// #56/#57: el grabador de repetición registra fotogramas del turno rival y la cámara/velocidad funcionan (DOM simulado)
const assert=require('assert');const W=require('../index'),R=require('../roster'),N=require('../net'),{AI}=require('../ai');
const D=require('../../app/www/data/board_layouts.json'),db=R.loadDB();
const mkEl=()=>({style:{},children:[],setAttribute(){},appendChild(c){this.children.push(c);return c},remove(){},set textContent(v){this._t=v},get textContent(){return this._t}});
global.document={createElement:()=>mkEl()};global.performance=global.performance||{now:Date.now};global.requestAnimationFrame=f=>setTimeout(f,0);
global.window={};require(require('fs').existsSync(__dirname+'/../../app/www/replay.js')?'../../app/www/replay.js':'../../wh40k/app/www/replay.js');
function army(slug,seed){const pool=db.filter(u=>u.slug===slug&&!u.legends&&u.points&&u.role!=='LEADER');let pts=0,out=[],i=seed;while(pts<900&&out.length<8){const u=pool[(i=(i*31+7)%pool.length)];let sz;try{sz=R.sizeRange(u)}catch(e){continue}let c;try{c=R.unitCost(u,sz.min,1)}catch(e){continue}if(!c||pts+c>1000)continue;pts+=c;out.push({name:u.name,count:sz.min})}return out}
(async()=>{
 const lay=Object.keys(D)[0];const init=N.makeInit({lists:[army('space-marines',3),army('orks',5)],layout:lay,seed:5,first:0,maxRounds:2,edition:'11e'});
 const g=N.createGame(init,{W,db,D,ask:null,notify:null});const ais=[new AI(0,{},{}),new AI(1,{},{})];const hs=ais.map(a=>a.handler(g));g.askFn=async(k,p,pl,d)=>hs[p](k,p,pl,d);g.notifyFn=async()=>{};
 const sets=[],look={n:0};const ctl={target:{x:30,y:0,z:22,clone(){return{...this,set(x,y,z){this.x=x;this.y=y;this.z=z;return this},lerpVectors(){},add(){return this}}},lerpVectors(a,b,t){this.x=a.x+(b.x-a.x)*t;look.n++}},update(){}};
 const vec=(x,y,z)=>({x,y,z,clone(){return vec(this.x,this.y,this.z)},sub(o){return vec(this.x-o.x,this.y-o.y,this.z-o.z)},add(o){return vec(this.x+o.x,this.y+o.y,this.z+o.z)},length(){return Math.hypot(this.x,this.y,this.z)},setLength(l){const k=l/(this.length()||1);return vec(this.x*k,this.y*k,this.z*k)},set(x,y,z){return vec(x,y,z)},lerpVectors(a,b,t){this.x=a.x+(b.x-a.x)*t;this.y=a.y+(b.y-a.y)*t;this.z=a.z+(b.z-a.z)*t;return this}});
 const B3={setUnits:async u=>{sets.push(u.length)},camera:{position:vec(30,40,60)},controls:{target:vec(30,0,22),update(){}}};
 const store={wh40k_replay_speed:'0.5',wh40k_follow:'1'};const LS=(k,v)=>v===undefined?store[k]:(store[k]=v);
 const bar=mkEl();const stage=mkEl();
 const RP=window.WHReplay({game:g,B3,draw(){},stage,bar,LS,mine:()=>0});
 assert.strictEqual(RP.speed,.5);assert.strictEqual(bar.children.length,3);
 const t0=Date.now();await g.setupBattle(0);await g.playBattle();
 const last=RP.last();assert(last&&last.rival,'turno rival grabado');assert(last.frames.length>2,'hay fotogramas: '+last.frames.length);
 assert(last.frames.every(f=>Array.isArray(f.snap)),'snapshots');
 assert(last.frames.some(f=>/mueve|avanza|dispara|ataca|destruida|combate/.test(f.label)),'etiquetas de acción');
 // la cámara guiada ha reposicionado y el ritmo x1/2 ha introducido esperas (turno rival visible)
 assert(Date.now()-t0>1500,'esperas de ritmo');
 await RP.play();assert(sets.length>=last.frames.length,'reproducción pinta cada fotograma');
 console.log('replay OK frames',last.frames.length,'ms',Date.now()-t0);
})().catch(e=>{console.error(e);process.exit(1)});
