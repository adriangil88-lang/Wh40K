const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const s=R.makeUnit(db,'INQUISITOR COTEAZ',{owner:0});s.location='battlefield';s.models.forEach(m=>{m.x=5;m.y=5;m.onBattlefield=true});
s.sheet.rules.abilities.push({name:"Spy Network",text:"Each time your opponent gains a CP as the result of an ability, roll one D6: on a 2+, you also gain 1CP."});   // v1.7 sustituyó esta habilidad en los datos: se inyecta para seguir probando la mecánica
const g=new Game({units:[s],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
let n=0;const old=g.dice.d6.bind(g.dice);g.dice.d6=()=>{n++;return 4};
g.players[1].cp+=1;assert.strictEqual(g.players[0].cp,1,'spy gana 1 PC');
g._cpRule=true;g.players[1].cp+=1;g._cpRule=false;assert.strictEqual(g.players[0].cp,1,'regla base no activa');
g.players[0].cp+=1;assert.strictEqual(g.players[1].cp,2,'propio PC no activa');
console.log('lote418 ok');})().catch(x=>{console.error(x);process.exit(1)});
