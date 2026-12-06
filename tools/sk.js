const R=require('/home/claude/engine/roster');const {Game}=require('/home/claude/engine/index');
const db=require('/home/claude/engine/units_db_11e.json');const by={};
(async()=>{for(const d of db.filter(u=>!u.not11e&&u.points>0)){const u=R.makeUnit(db,d.name,{owner:0,count:1});u.location='battlefield';
const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});
require('/home/claude/engine/unitabil').install(g);await g.trigger('startOfBattle');
for(const x of g.unitAbilReport.skipped){const a=d.rules.abilities.find(y=>y.name===x[1]);const k=x[1];(by[k]||(by[k]={n:0,r:x[2],t:a?a.text:'',u:d.name})).n++}}
const arr=Object.entries(by).sort((a,b)=>b[1].n-a[1].n);require('fs').writeFileSync('/tmp/wah/skipped.json',JSON.stringify(arr));
console.log(arr.length);for(const [k,v] of arr.slice(0,25))console.log(v.n,v.r,k,'::',v.t.replace(/\s+/g,' ').slice(0,150));})();
