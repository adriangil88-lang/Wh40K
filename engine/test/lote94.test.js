const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const UA=require('../unitabil'); const U=require('../unit'); const A=require('../attack');
(async()=>{ const db=R.loadDB(); const d=db.find(x=>x.name==='D-CANNON PLATFORM'); assert(/of 3\.$/.test(d.rules.abilities.find(a=>a.name==='Support Weapon').text),'texto completo');
  const a=R.makeUnit(db,d.name,{owner:0}); const g=new Game({units:[a],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:[]}); g.notify=async()=>{}; UA.install(g);
  assert(g.unitAbilReport.installed.some(x=>x[1].startsWith('Support Weapon')),'instalada'); const m=U.alive(a)[0]; assert.strictEqual(m.mods.supportWeapon,3);
  console.log('T base',m.prof.T,'supportWeapon',m.mods.supportWeapon); console.log('lote94 OK'); })().catch(x=>{console.error(x.stack||x.message);process.exit(1)});
