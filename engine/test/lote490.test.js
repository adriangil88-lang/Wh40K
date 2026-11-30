const assert=require('assert'),R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB(),U0=require('../unit');
(async()=>{
const mk=(n,o,x,y=5)=>{const u=R.makeUnit(db,n,{owner:o});u.location='battlefield';u.models.forEach((m,j)=>{m.x=x+j*0.5;m.y=y;m.onBattlefield=true;m.mods=m.mods||{}});return u;};
const mkg=(us,sc)=>{const g=new Game({units:us,scenario:sc||{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>q==='useUnitAbility'?true:d();return g;}
{ // Silent King: Ld+1 a NECRONS a ≤6" del modelo Szarekh
 const sk=mk('THE SILENT KING',0,10),near=mk('IMMORTALS',0,14),far=mk('IMMORTALS',0,40),en=mk('LEGIONARIES',1,50);const g=mkg([sk,near,far,en]);const ld0=near.models[0].prof.Ld;UA.install(g);await g.trigger('startOfBattle');
 assert.strictEqual(near.models[0].prof.Ld,ld0-1,'Ld mejora en 1');assert.strictEqual(far.models[0].prof.Ld,ld0,'lejos no');}
{ // MShields: reroll de 1 en invulnerable
 const bg=mk('BLADEGUARD VETERAN SQUAD',0,10),en=mk('LEGIONARIES',1,50);const g=mkg([bg,en]);UA.install(g);assert(bg.flags.invRr1);}
{ // Omni-Scramblers
 const inf=mk('INFILTRATOR SQUAD',0,10),e1=mk('LEGIONARIES',1,20),e2=mk('LEGIONARIES',1,50);const g=mkg([inf,e1,e2]);g.active=0;g.phase='shooting';UA.install(g);
 const d0=e1.models[0].mods.detectionRange;await g.trigger('startOfShooting');
 assert.strictEqual(e1.models[0].mods.detectionRange,(d0??15)+3,'+3" de detección');assert.strictEqual(e2.models[0].mods.detectionRange,undefined,'la lejana no (>18")');}
{ // Cerebrex
 const cv=mk('CAANOK VAR',0,10),sq=mk('INTERCESSOR SQUAD',0,15),en=mk('LEGIONARIES',1,50);[cv,sq].forEach(u=>u.location='setup');const g=mkg([cv,sq,en]);g.ask=async(q,p,o,d)=>q==='selectFriendlyUnit'?sq:d();UA.install(g);
 await g.trigger('declareFormations',{});assert(sq.models.every(m=>m.mods.scouts===6),'Scouts 6"');}
{ // Let Loose The Wolves
 const wg=R.makeUnit(db,'WOLF GUARD HEADTAKERS',{owner:0,count:9});wg.location='setup';const en=mk('LEGIONARIES',1,50);const g=mkg([wg,en]);UA.install(g);const n0=wg.models.length;
 await g.letLooseTheWolves();assert.strictEqual(g.units.length,3,'dos unidades');const w=g.units.find(x=>x!==wg&&x!==en);assert(w.models.every(m=>/hunting wolves/i.test(m.compName)));assert(wg.models.every(m=>!/hunting wolves/i.test(m.compName)));assert.strictEqual(wg.models.length+w.models.length,n0);}
{ // Seeker Of The Unfound
 const vh=mk('VULKAN HE\'STAN',0,10),en=mk('LEGIONARIES',1,50);const ob={id:'o1',x:11,y:5,r:1.6};const g=mkg([vh,en],{areas:[],objectives:[ob],board:{w:60,h:44}});UA.install(g);
 await g.trigger('startOfBattle');const m=vh.models[0];assert.strictEqual(m.prof.OC,10,'OC 10');assert.strictEqual(m.prof.Ld,5,'Ld 5+');assert.strictEqual(m.mods.fnp,4,'FNP 4+');
 m.x=40;await g.trigger('unitMoved');assert.notStrictEqual(m.prof.OC,10,'fuera del objetivo vuelve');}
{ // Infectious Murder-Madness
 const nk=mk('NEKROSOR AMMENTAR',0,10),near=mk('IMMORTALS',0,14),far=mk('IMMORTALS',0,40),e1=mk('LEGIONARIES',1,18),e2=mk('LEGIONARIES',1,30);const g=mkg([nk,near,far,e1,e2]);UA.install(g);await g.trigger('startOfBattle');
 const ef=(g.activeEffects||[]).filter(e=>/Infectious/.test(e.stratagem));assert.strictEqual(ef.length,1,'solo la unidad cercana');assert.strictEqual(ef[0].target,near);
 const fn=ef[0].ops[0].cond.fn;const mm=near.models[0];assert(fn(g,near,mm,e1),'objetivo más cercano');assert(!fn(g,near,mm,e2),'no es el más cercano ni DESTROYER CULT');
 mm.keywords=[...(mm.keywords||[]),'DESTROYER CULT'];assert(fn(g,near,mm,e2),'DESTROYER CULT siempre');}
{ // Fire Riders (adjunto real)
 const li=mk('LORD INVOCATUS',0,10),bz=mk('KHORNE BERZERKERS',0,12),en=mk('LEGIONARIES',1,50);const g=mkg([li,bz,en]);g.attachUnits(bz,li);UA.install(g);
 assert(bz.models.every(m=>m.mods.deepStrike&&m.mods.moveThroughAllC),'Deep Strike y atravesar modelos');assert(bz.flags.desperateAuto,'Escape desesperado automático');}
{ // Visions Of Heresy: reroll de impacto durante Fire Overwatch
 const dc=mk('DEATH COMPANY MARINES WITH BOLT RIFLES',0,10),en=mk('LEGIONARIES',1,30);const g=mkg([dc,en]);UA.install(g);
 await g.trigger('stratagemUsed',{name:'Fire Overwatch'},0,dc);assert((g.activeEffects||[]).some(e=>/Visions/.test(e.stratagem)&&!e.ended),'efecto activo');
 await g.trigger('stratagemResolved',{name:'Fire Overwatch'},0,dc);assert(!(g.activeEffects||[]).some(e=>/Visions/.test(e.stratagem)),'se retira al resolver');
 await g.trigger('stratagemUsed',{name:'Heroic Intervention'},0,dc);assert(dc.flags.rrCharge);await g.trigger('stratagemResolved',{name:'Heroic Intervention'},0,dc);assert(!dc.flags.rrCharge);}
{ // Blitz Dem Gitz!: +6 A contra no MONSTER/VEHICLE en tu Disparo
 const bm=mk('BIG MEK DAKKARIG',0,10),inf=mk('LEGIONARIES',1,30),veh=mk('LAND RAIDER',1,35);const g=mkg([bm,inf,veh]);UA.install(g);g.phase='shooting';g.active=0;const EF=require('../effects');const w=bm.models[0].weapons.find(x=>/blitzkannon/i.test(x.name));
 assert.strictEqual(EF.attacksBonus(g,bm,w,bm.models[0],inf),6);assert.strictEqual(EF.attacksBonus(g,bm,w,bm.models[0],veh),0);g.phase='fight';assert.strictEqual(EF.attacksBonus(g,bm,w,bm.models[0],inf),0);}
{ // Skyfire (Firestorm)
 const fs=mk('FIRESTORM',0,10),f1=mk('HIVE TYRANT',1,20,5),f2=mk('HIVE TYRANT',1,20,11),f3=mk('HIVE TYRANT',1,20,17),f4=mk('HIVE TYRANT',1,20,23),f5=mk('HIVE TYRANT',1,20,29),gr=mk('LEGIONARIES',1,20,35);[f1,f2,f3,f4,f5].forEach(f=>f.models.forEach(m=>{m.keywords=[...(m.keywords||[]),'FLY']}));
 const g=mkg([fs,f1,f2,f3,f4,f5,gr]);UA.install(g);const shots=[];g.resolveEntries=async(un,en,o)=>{shots.push(en[0].targets[0].unit);assert.strictEqual(un.flags.snapMinHit,6,'solo 6 sin modificar');assert(/firestorm scatter laser/i.test(en[0].weapon.name));};g.visibleToAnyFriendly=()=>true;
 await g.trigger('stratagemResolved',{name:'Fire Overwatch'},0,fs,{mover:f1,moveType:'normal'});
 assert.strictEqual(shots.length,3,'3 unidades');assert(!shots.includes(f1)&&!shots.includes(gr),'ni el que movió ni uno sin FLY');assert.strictEqual(fs.flags.snapMinHit,undefined,'se restablece');
 const n=shots.length;await g.trigger('stratagemResolved',{name:'Fire Overwatch'},0,fs,{mover:gr,moveType:'normal'});assert.strictEqual(shots.length,n,'si el que movió no vuela, no aplica');}
{ // Domination Of The Hive Mind
 const sw=mk('THE SWARMLORD',0,10),ne=mk('HORMAGAUNTS',0,18),fr=mk('HORMAGAUNTS',0,40),en=mk('LEGIONARIES',1,55);const g=mkg([sw,ne,fr,en]);require('../armyrules').install(g);UA.install(g);
 assert(g.synapseRange(ne),'a ≤9" en Synapse');assert(!g.synapseRange(fr),'lejos no');}
{ // Immaterial Flare: bono no acumulable
 const mv=mk('MUTALITH VORTEX BEAST',0,10),sg=mk('RUBRIC MARINES',0,14),en=mk('LEGIONARIES',1,55);const g=mkg([mv,sg,en]);UA.install(g);const m=sg.models[0];
 assert(g.psyTestBonusFns.some(f=>f(m)),'+1 a ≤6"');m.x=30;assert(!g.psyTestBonusFns.some(f=>f(m)),'lejos no');}
{ // Malevolent Arcing
 const ab=mk('ANNIHILATION BARGE',0,10),t1=mk('LEGIONARIES',1,25,5),t2=mk('LEGIONARIES',1,27,6),t3=mk('LEGIONARIES',1,50,5);const g=mkg([ab,t1,t2,t3]);UA.install(g);let rolls=0;g.dice.d6=()=>{rolls++;return 5};
 const w=ab.models[0].weapons.find(x=>/twin tesla destructor/i.test(x.name));await g.trigger('targetsSelected',ab,[t1],{},[{weapon:w,model:ab.models[0],targets:[{unit:t1}]}]);assert.strictEqual(rolls,2,'D6 para el objetivo y la unidad a ≤3"');
 const mw=[];const A0=require('../attack');const orig=A0.mortalWounds;A0.mortalWounds=(c,u,n)=>{mw.push([u,n]);};g.dice.expr=()=>2;await g.trigger('attacksResolved',ab,t1,{});A0.mortalWounds=orig;assert.strictEqual(mw.length,2,'ambas alcanzadas sufren D3');}
{ // Guardians Of The Machine: -1PC solo si se cumple la condición
 const S=require('../strat');const mkS=(engaged)=>{const tm=mk('BROTHERHOOD TECHMARINE',0,10),dr=mk('NEMESIS DREADKNIGHT',0,13),ch=mk('LEGIONARIES',1,14);const g=mkg([tm,dr,ch]);UA.install(g);g.players=[{cp:5},{cp:5}];g.tf=u=>({charged:u===ch});g.engagedWith=u=>u===ch&&engaged?[dr]:[];g.stratUse=[];return {g,tm};};
 const def={name:'HEROIC INTERVENTION',cp:1,apply:async()=>true};
 let c=mkS(true);await S.use(c.g,0,def,c.tm,{},{});assert.strictEqual(c.g.stratUse[0].allowRepeat,true,'con condición: repetible y -1PC');assert.strictEqual(c.g.players[0].cp,5,'cuesta 0PC');
 c=mkS(false);await S.use(c.g,0,def,c.tm,{},{});assert(!c.g.stratUse[0].allowRepeat,'sin la condición no aplica');}
{ // Pheromone Trail: Rapid Ingress 0PC, una vez por ronda
 const S=require('../strat');const li=mk('LICTOR',0,10);li.location='reserves';const g=mkg([li]);UA.install(g);g.players=[{cp:5},{cp:5}];g.stratUse=[];g.round=1;g.turn=1;const def={name:'RAPID INGRESS',cp:1,apply:async()=>true};
 await S.use(g,0,def,li,{},{});assert.strictEqual(g.players[0].cp,5,'0PC');await S.use(g,0,def,li,{},{});assert.strictEqual(g.players[0].cp,4,'la segunda en la ronda cuesta 1PC');}
{ // Creeping Shadow
 const E0=require('../effects');const sa=mk('SANCTUS',0,10),en=mk('LEGIONARIES',1,15),far=mk('LEGIONARIES',1,40);const g=mkg([sa,en,far]);UA.install(g);g.phase='movement';g.active=1;let moves=0;const o=E0.applyAsync;E0.applyAsync=async(gg,eff)=>{moves++;assert.strictEqual(eff.ops[0].dist,'6');};
 await g.trigger('unitMoved',en);assert.strictEqual(moves,0,'sin rifle de francotirador no');sa.models[0].weapons.push({name:'Cult sniper rifle',range:36});await g.trigger('unitMoved',far);assert.strictEqual(moves,0,'a más de 8" no');await g.trigger('unitMoved',en);assert.strictEqual(moves,1,'movimiento Normal de hasta 6"');
 g.engagedWith=()=>[en];await g.trigger('unitMoved',en);assert.strictEqual(moves,1,'enganchada no');E0.applyAsync=o;}
{ // Summon The Cult: el marcador no se retira, se recoloca (una vez por batalla)
 const gs=mk('PURESTRAIN GENESTEALERS',0,10,20),ic=mk('ACOLYTE ICONWARD',0,14,25),en=mk('INTERCESSOR SQUAD',1,50,20);const g=mkg([gs,ic,en]);g.pointsLimit=[2000,2000];g.ask=async(q,p,o,d)=>q==='cultAmbush'||q==='useUnitAbility'?true:q==='selectAmbushUnit'?o.options[0]:d();UA.install(g);require('../armyrules').install(g);
 await g.trigger('startOfBattle');gs.models.forEach(m=>m.destroyed=true);gs.location='destroyed';await g.trigger('unitDestroyed',gs);assert.strictEqual(g.players[0].ambushMarkers.length,1,'marcador');
 const k=g.players[0].ambushMarkers[0];en.models.forEach((m,i)=>{m.x=k.x+3+i*1.2;m.y=k.y});await g.trigger('unitMoved',en);
 assert.strictEqual(g.players[0].ambushMarkers.length,1,'el marcador se conserva');const k2=g.players[0].ambushMarkers[0];assert(ic.models.some(m=>require('../geom').hdist(m,{x:k2.x,y:k2.y,r:0})<=12+1e-9),'a ≤12" del modelo');
 assert(en.models.every(m=>require('../geom').hdist(m,{x:k2.x,y:k2.y,r:0})>8),'a más de 8" de enemigos');
 en.models.forEach((m,i)=>{m.x=k2.x+3+i*1.2;m.y=k2.y});await g.trigger('unitMoved',en);assert.strictEqual(g.players[0].ambushMarkers.length,0,'solo una vez por batalla');}
{ // Deathstrike: Designate / Adjust Target y Plasma Warhead
 const ds=mk('DEATHSTRIKE',0,10),a1=mk('LEGIONARIES',1,40,20),a2=mk('LEGIONARIES',1,43,20),far=mk('LEGIONARIES',1,55,40),own=mk('LEGIONARIES',0,41,22);const g=mkg([ds,a1,a2,far,own]);g.phase='shooting';g.active=0;g.turn=1;UA.install(g);let choice='Designate Target';let spot={x:41,y:20,score:1};
 g.ask=async(q,p,o,d)=>q==='chooseAbilityOption'?(o.options.includes(choice)?choice:o.options[0]):q==='placeDeathstrikeMarker'?spot:q==='useUnitAbility'?true:d();let fired=null;g.resolveEntries=async(u,en,o)=>{fired=en;};
 const mw=ds.models[0].weapons.find(w=>/deathstrike missile/i.test(w.name));assert(mw);
 await g.trigger('unitSelectedToShoot',ds,0);assert.deepStrictEqual(ds.flags.dsMarker,{x:41,y:20},'Designate Target coloca el marcador');assert.strictEqual(fired,null);
 choice='Disparar el Deathstrike missile (Plasma Warhead)';await g.trigger('unitSelectedToShoot',ds,0);assert.strictEqual(fired,null,'no se puede disparar el mismo turno en que se colocó/ajustó');
 g.turn=2;g.tf=u=>({moved:true});await g.trigger('unitSelectedToShoot',ds,0);assert.strictEqual(fired,null,'si se movió no puede');
 g.tf=u=>({});g.turn=3;await g.trigger('unitSelectedToShoot',ds,0);assert(fired,'dispara');const tg=fired.map(e=>e.targets[0].unit);assert(tg.includes(a1)&&tg.includes(a2)&&tg.includes(own),'cada unidad a ≤6" del marcador, incluidas las propias');assert(!tg.includes(far));
 assert(ds.flags.dsMissileShot&&mw.oneShotUsed,'un solo uso por batalla');fired=null;await g.trigger('unitSelectedToShoot',ds,0);assert.strictEqual(fired,null);}
{ // Damaged: -1 a impactar con 1-4 heridas
 const ds=mk('DEATHSTRIKE',0,10),en=mk('LEGIONARIES',1,40);const g=mkg([ds,en]);UA.install(g);const ef=(g.activeEffects||[]).find(e=>e.stratagem==='Damaged'&&e.target===ds);assert(ef,'efecto Damaged');const fn=ef.ops[0].cond.fn,m=ds.models[0];
 m.wounds=11;assert(!fn(g,ds,m,en),'sano');m.wounds=4;assert(fn(g,ds,m,en),'1-4 heridas');m.wounds=5;assert(!fn(g,ds,m,en));
 const st=mk('STOMPA',0,10);const g2=mkg([st,en]);UA.install(g2);const sm=st.models[0];const oc0=require('../unit').ocOf?require('../unit').ocOf(sm):null;sm.wounds=5;assert(st.flags.ocBonusFn(sm)<0,'Stompa: -6 OC');sm.wounds=11;assert.strictEqual(st.flags.ocBonusFn(sm),0);}
{ // Eternity Gate
 const mo=mk('MONOLITH',0,20,20),im=mk('IMMORTALS',0,40,35),en=mk('LEGIONARIES',1,26,22);const g=mkg([mo,im,en]);g.round=2;g.turn=3;g.phase='movement';g.active=0;UA.install(g);
 let plan=null,tries=0;const base=g.ask;g.ask=async(q,p,o,d)=>{if(q==='setUpUnit'){tries++;return plan?{models:im.models.map((m,j)=>({id:m.id,x:plan.x+j*1.3,y:plan.y}))}:null;}return base(q,p,o,d);};
 plan={x:15,y:30};await g.trigger('startOfMovement',0);assert.strictEqual(im.location,'reserves','lejos de 6" de la Monolith: no válida, queda en reservas');assert(tries>=1);
 g.turn=5;plan={x:20,y:26};await g.trigger('startOfMovement',0);assert.strictEqual(im.location,'battlefield','colocada a ≤6" de la Monolith');assert(g.tf(im).noCharge,'no puede cargar');assert.strictEqual(g.tf(im).movedKind,'ingress');
 g.round=1;const im2=mk('IMMORTALS',0,40,38);g.units.push(im2);g.turn=7;await g.trigger('startOfMovement',0);assert.strictEqual(im2.location,'battlefield','ronda 1 excluida');}
console.log('lote490 ok');})().catch(e=>{console.error(e);process.exit(1)});
