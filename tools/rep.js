const path=process.argv[2];const R=require('/home/claude/engine/roster');const {Game}=require('/home/claude/engine/index');
const db=require(path);const A=db.filter(u=>!u.not11e&&u.points>0);let tot=0,inst=0,rep=0;const miss={};
(async()=>{for(const d of A.slice(0,+process.argv[3]||400)){try{const u=R.makeUnit(db,d.name,{owner:0,count:1});u.location='battlefield';
const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});
require('/home/claude/engine/unitabil').install(g);await g.trigger('startOfBattle');
const r=g.unitAbilReport||{installed:[],skipped:[]};inst+=r.installed.length;rep+=r.skipped.length;for(const x of r.skipped)(global.S||(global.S=[])).push(JSON.stringify(x).slice(0,230));}catch(e){miss['ERR '+String(e.message).slice(0,50)]=(miss['ERR '+String(e.message).slice(0,50)]||0)+1}}
console.log((global.S||[]).slice(0,25).join("\n"));console.log("instaladas",inst,"omitidas",rep,JSON.stringify(miss).slice(0,300));})();
