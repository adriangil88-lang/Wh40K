const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),E=require('../effects'),UA=require('../unitabil');const db=R.loadDB();
const mk=(n,o)=>R.makeUnit(db,n,{owner:o});
const cel=mk('CELESTIAN INSIDIANTS',0),jun=mk('JUNITH ERUITA',0),att=mk('INTERCESSOR SQUAD',1);
const g=new Game({units:[cel,jun,att],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert.strictEqual(cel.models[0].mods.fnpPsy,4);assert.strictEqual(cel.models[0].mods.fnpMortal,4);
const atk={S:4,AP:0,D:1,skill:3,hitMod:0,woundMod:0};E.modifyAttack(g,att,jun,{name:'Chainsword',range:'Melee'},atk,true,att.models[0]);
assert.strictEqual(atk.hitMod,-1,'-1 impactar melee vs Junith');
console.log('lote156 ok');
