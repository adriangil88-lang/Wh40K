const assert=require('assert');const {Game,U}=require('../index');const R=require('../roster');
const db=R.loadDB();const u=R.makeUnit(db,'AQUILA KILL TEAM',{owner:0,count:6});u.location='battlefield';
const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});
const al=U.alive(u);al.forEach((m,i)=>{m.prof=Object.assign({},m.prof,{T:i<3?4:6})});
assert.strictEqual(g.targetToughness(u),6,'empate → la más alta');
al[2].prof.T=6;assert.strictEqual(g.targetToughness(u),6);al[2].prof.T=4;al[3].prof.T=4;assert.strictEqual(g.targetToughness(u),4,'mayoría T4');
console.log('killteam OK');
