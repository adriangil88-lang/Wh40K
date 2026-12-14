// v1.7 The Emperor's Shield (Lion El'Jonson): -1 herir si S>T y, una vez por batalla (por ejército), 3+ invulnerable
const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),A=require('../attack'),{Dice}=require('../dice');const db=R.loadDB();
const l=R.makeUnit(db,"LION EL’JONSON",{owner:0}),e=R.makeUnit(db,'TRAITOR ENFORCER',{owner:1});
const g=new Game({units:[l,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3});g.notify=async()=>{};UA.install(g);
(async()=>{await g.trigger('startOfBattle');
const m=l.models[0];assert(m.mods.invOnce,'habilidad registrada');
const ctx=()=>({dice:new Dice(),game:g,ask:async(k,p,pl,d)=>d(),notify:async()=>{}});
const sv0=m.prof.InSv; const c=ctx(); c.dice.force(4,6,3);   // impacto, herida, salvación 3 (con Sv/InSv 4+ falla; con 3+ invulnerable salva)
m.prof.InSv=4;m.prof.Sv=7;
const w0=m.wounds;await A.resolveAttackDice(c,[{skill:3,S:3,AP:-3,D:1}],l);
assert.strictEqual(m.wounds,w0,'con 3+ invulnerable la salvación 3 salva');
assert(!g.opbAvail(m.mods.invOnce.opb.key),'una vez por batalla: gastada');
console.log('lote_emperors_shield ok');})().catch(x=>{console.error(x);process.exit(1)});
