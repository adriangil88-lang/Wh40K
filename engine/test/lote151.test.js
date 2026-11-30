(async()=>{const S=require('../strat');const T='Once per battle round, one model from your army with this ability can use it when a friendly TYRANIDS unit within 12" of that model is targeted with a Stratagem. If it does, reduce the CP cost of that usage of that Stratagem by 1CP.';
const hive={id:'h',name:'Hive Tyrant',owner:0,location:'battlefield',keywords:['TYRANIDS'],faction:'TYRANIDS',models:[{wounds:1,onBattlefield:true,prof:{W:1}}],sheet:{rules:{abilities:[{name:'Will Of The Hive Mind',text:T}]}}};
const tgt={id:'t',name:'Gaunts',owner:0,location:'battlefield',keywords:['TYRANIDS'],faction:'TYRANIDS',models:[{wounds:1,onBattlefield:true,prof:{W:1}}],sheet:{rules:{abilities:[]}}};
const mk=()=>({players:[{cp:3},{cp:3}],stratUse:[],turn:1,phase:'command',round:1,notify:async()=>{},ask:async(k,p,pl,d)=>d(),_abilUsed:new Set(),units:[hive,tgt],unitDist:()=>5});
const g=mk();console.log(await S.use(g,0,{name:'Foo',cp:2,apply:async()=>true},tgt,{}),g.players[0].cp);
require('assert').strictEqual(g.players[0].cp,2,'-1CP');
await S.use(g,0,{name:'Bar',cp:2,apply:async()=>true},tgt,{});
require('assert').strictEqual(g.players[0].cp,0,'segunda vez en la ronda: coste normal');
console.log('lote151 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
