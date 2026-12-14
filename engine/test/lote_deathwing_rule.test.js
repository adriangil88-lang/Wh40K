// v1.7 Dark Angels: The Deathwing (TERMINATOR excl. DEATHWATCH TERMINATOR SQUAD, Bladeguard/Sternguard/Vanguard JP, Land Raiders, Repulsors, DREADNOUGHT) / The Ravenwing (MOUNTED, VEHICLE FLY)
const assert=require('assert');const R=require('../roster'),{Game,U}=require('../index');const db=R.loadDB();
(async()=>{const mk=n=>{const u=R.makeUnit(db,n,{owner:0});u.location='battlefield';return u;};
 const da=mk('DEATHWING TERMINATOR SQUAD'),dn=mk('VENERABLE DREADNOUGHT'),dw=mk('DEATHWATCH TERMINATOR SQUAD'),fl=mk('NEPHILIM JETFIGHTER'),st=mk('STERNGUARD VETERAN SQUAD');
 const g=new Game({units:[da,dn,dw,fl,st],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};require('../armyrules').install(g);await g.trigger('startOfBattle');
 const kw=u=>U.unitKeywords(u);
 assert(kw(dn).has('DEATHWING'),'Dreadnought: DEATHWING');assert(!kw(dw).has('DEATHWING'),'Deathwatch Terminator Squad no');assert(kw(st).has('DEATHWING'));
 assert(kw(fl).has('RAVENWING'),'VEHICLE FLY: RAVENWING');console.log('deathwing_rule ok');})().catch(e=>{console.error(e);process.exit(1)});
