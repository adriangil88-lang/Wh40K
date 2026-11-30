const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects');const db=R.loadDB();
(async()=>{const v1=R.makeUnit(db,'VIBRO CANNON PLATFORM',{owner:0}),v2=R.makeUnit(db,'VIBRO CANNON PLATFORM',{owner:0}),v3=R.makeUnit(db,'VIBRO CANNON PLATFORM',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[v1,v2,v3,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:7,stratagems:[]});g.notify=async()=>{};UA.install(g);
[v1,v2,v3,en].forEach((u,j)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.onBattlefield=true;m.x=5+i+j*8;m.y=10;});});g.phase='shooting';
const res=[];for(const v of [v1,v2,v3]){const m=v.models[0],w=m.weapons.find(x=>/vibro cannon/i.test(x.name));const atk={S:8,AP:-2,D:3,skill:3};E.modifyAttack(g,v,en,w,atk,false,m);res.push([atk.S,atk.AP,atk.D]);}
console.log(JSON.stringify(res));assert.deepStrictEqual(res[0],[8,-2,3]);assert.deepStrictEqual(res[1],[9,-3,4]);assert.deepStrictEqual(res[2],[10,-4,5]);
console.log('lote198 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
