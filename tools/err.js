const R=require('/home/claude/engine/roster');const {Game}=require('/home/claude/engine/index');
const db=require('/home/claude/engine/units_db_11e.json');const m={};
(async()=>{for(const d of db.filter(u=>!u.not11e&&u.points>0)){try{const u=R.makeUnit(db,d.name,{owner:0,count:1});u.location='battlefield';
const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});
require('/home/claude/engine/unitabil').install(g);await g.trigger('startOfBattle');}catch(e){const k=String(e.stack).split('\n').slice(0,2).join('|').slice(0,160);(m[k]||(m[k]=[])).push(d.name)}}
for(const k in m)console.log(m[k].length,k,m[k].slice(0,4).join(','));})();
