const assert=require('assert'),R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
const mk=(n,o,x,y=10)=>{const u=R.makeUnit(db,n,{owner:o});u.location='battlefield';u.models.forEach((m,j)=>{m.x=x+j*0.8;m.y=y;m.onBattlefield=true;m.mods=m.mods||{}});return u;};
const mkg=us=>{const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>q==='useUnitAbility'?true:d();return g;};
(async()=>{
{ // Terrifying Crescendo: -1 real a la tirada de battle-shock del enemigo marcado, hasta el inicio de mi próxima fase de disparo
 const nz=mk('NOISE MARINES',0,10),en=mk('WRAITHBLADES',1,13);const g=mkg([nz,en]);UA.install(g);g.active=0;g.turn=1;g.phase='shooting';
 const dice={twoD6:()=>7};const base=U.battleShockRoll(en,dice).roll;assert.strictEqual(base,7);
 nz.flags.hitUnits=new Set([en]);await g.trigger('afterShooting',nz);assert.strictEqual(U.battleShockRoll(en,dice).roll,6,'-1 a la tirada');
 const other=mk('WRAITHGUARD',1,16);g.units.push(other);assert.strictEqual(U.battleShockRoll(other,dice).roll,7,'otras unidades sin modificador');
 await g.trigger('startOfShooting');assert.strictEqual(U.battleShockRoll(en,dice).roll,7,'expira');}
{ // Get Back in Da Race (Warboss on Warbike): quita battle-shock y riled up hasta el inicio de mi próximo turno; solo SPEED FREEKS a 6"
 const wb=mk('WARBOSS ON WARBIKE',0,10),sf=mk('DEFFKOPTAS',0,14),far=mk('DEFFKOPTAS',0,30),ot=mk('BOYZ',0,12,12);const g=mkg([wb,sf,far,ot]);UA.install(g);
 [sf,far,ot].forEach(u=>u.battleShocked=true);g.active=0;g.phase='movement';g.round=1;g.turn=1;await g.trigger('unitMoved',wb);
 const chosen=[sf,far,ot].filter(u=>!u.battleShocked);assert.deepStrictEqual(chosen,[sf],'solo la SPEED FREEKS a 6" (no la lejana ni la no-Speed Freeks)');assert(sf.flags.riledUp,'riled up');
 await g.trigger('startOfTurn',0);assert(!sf.flags.riledUp,'riled up expira al inicio del siguiente turno');}
{ // Enrage Machine Spirits (Warpsmith): fin de mi Movimiento, un VEHICLE enemigo a 12" hace test de battle-shock; con 2D6=2 falla
 const ws=mk('WARPSMITH',0,10),lr=mk('LAND RAIDER',1,15),far=mk('LAND RAIDER',1,40);const g=mkg([ws,lr,far]);UA.install(g);g.active=0;g.phase='movement';g.dice.twoD6=()=>2;
 await g.trigger('endOfMovement');assert(lr.battleShocked,'VEHICLE a 12" falla el test');assert(!far.battleShocked,'el lejano no testea');}
console.log('lote494 ok');})().catch(e=>{console.error(e);process.exit(1)});
(async()=>{ // Temple Relics (Grimaldus + Cenobyte Servitors): elige reliquia en Command; efecto real
 const gm=mk('CHAPLAIN GRIMALDUS',0,10);const g=mkg([gm]);UA.install(g);
 const T0=gm.models[0].prof.T;g.active=0;g.phase='command';
 g.ask=async(q,p,o,d)=>{if(q==='useUnitAbility')return true;if(q==='chooseAbilityOption'){const i=(o.options||[]).findIndex(x=>/Column/i.test(x.name||x));return i>=0?(o.options[i].name?o.options[i]:o.options[i]):d();}return d();};
 await g.trigger('startOfCommand',0);
 const tNow=U.alive(gm).map(m=>m.prof.T);assert(tNow.length>=1&&tNow.every(t=>t===T0+1),'Column From The Major Altar: +1 T a los modelos de la unidad (obtenido '+tNow+')');await g.trigger('endOfTurn',0);await g.trigger('startOfCommand',0);
 console.log('lote494b ok');})().catch(e=>{console.error(e);process.exit(1)});
(async()=>{ // Impossible Form: -1 Daño a ataques contra Magnus (no PSYCHIC)
 const E=require('../effects'),mg=mk('MAGNUS THE RED',0,10),en=mk('WRAITHGUARD',1,14);const g=mkg([mg,en]);let pk='Impossible Form';g.ask=async(q,p,o,d)=>q==='chooseAbilityOption'?pk:(q==='useUnitAbility'?true:d());UA.install(g);
 await g.trigger('startOfRound');const ef=(g.activeEffects||[]).find(e=>e.stratagem==='Impossible Form');assert(ef,'efecto');const f=ef.ops[0].cond.fn;
 const w={name:'x',abilities:[]},pw={name:'p',abilities:['PSYCHIC']};
 assert(f(g,en,en.models[0],mg,w),'ataque normal: -1 Daño');assert(!f(g,en,en.models[0],mg,pw),'PSYCHIC excluido');assert(!f(g,en,en.models[0],en,w),'solo contra Magnus');
 pk='Time Flux';await g.trigger('startOfRound');assert(!f(g,en,en.models[0],mg,w),'sin la habilidad activa no hay reducción');
 console.log('lote494c ok');})().catch(e=>{console.error(e);process.exit(1)});
