const assert=require('assert');const S=require('../strat');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const cap=R.makeUnit(db,'WATCH MASTER',{owner:0}),oth=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0});
const g=new Game({units:[cap,oth],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};UA.install(g);g.ask=async(k,p,pl,d)=>d();
g.players[0].cp=5;const def={name:'Test Strat',cp:2,apply:async()=>true};
const before=g.players[0].cp;const rr=await S.use(g,0,def,cap,{});assert.strictEqual(before-g.players[0].cp,1,'Rites of Battle -1CP');
const b2=g.players[0].cp;await S.use(g,0,def,cap,{});assert.strictEqual(b2-g.players[0].cp,2,'segunda vez en la misma ronda: coste normal');
console.log('lote134 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
(async()=>{const S=require('../strat');const mk=(name,text)=>({id:'u1',name:'X',keywords:[],models:[],sheet:{rules:{abilities:[{name,text}]}}});
const g={players:[{cp:3},{cp:3}],stratUse:[],turn:1,phase:'command',round:1,notify:async()=>{},ask:async(k,p,pl,d)=>d(),_abilUsed:new Set(),units:[],unitDist:()=>99};
await S.use(g,0,{name:'Foo',cp:2,apply:async()=>true},mk('Rites Of Battle','Once per battle round, one unit from your army with this ability can be targeted with a Stratagem for OCP, even if another unit from your army has already been targeted with that Stratagem this phase.'),{});
require('assert').strictEqual(g.players[0].cp,3);console.log('carab ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
(async()=>{const S=require('../strat');const mk=(name,text)=>({id:'u1',name:'X',keywords:[],models:[],sheet:{rules:{abilities:[{name,text}]}}});
const g={players:[{cp:3},{cp:3}],stratUse:[],turn:1,phase:'command',round:1,notify:async()=>{},ask:async(k,p,pl,d)=>d(),_abilUsed:new Set(),units:[],unitDist:()=>99,dice:{d6:()=>3}};
await S.use(g,0,{name:'Foo',cp:1,apply:async()=>true},mk('Power Of The Rosette',"Each time you target this model's unit with a Stratagem, roll one D6: on a 3+, you gain 1CP."),{});
require('assert').strictEqual(g.players[0].cp,3);   // -1 coste +1 por 3+
const g2={...g,players:[{cp:3},{cp:3}],dice:{d6:()=>2},_abilUsed:new Set()};
await S.use(g2,0,{name:'Foo',cp:1,apply:async()=>true},mk('Power Of The Rosette',"Each time you target this model's unit with a Stratagem, roll one D6: on a 3+, you gain 1CP."),{});
require('assert').strictEqual(g2.players[0].cp,2);console.log('rosette ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
