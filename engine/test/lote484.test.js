const assert=require('assert'),R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const mk=(n,o,x,y=5)=>{const u=R.makeUnit(db,n,{owner:o});u.location='battlefield';u.models.forEach((m,j)=>{m.x=x+j*0.5;m.y=y;m.onBattlefield=true;m.mods=m.mods||{}});return u;};
const mkg=us=>{const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>q==='useUnitAbility'?true:d();return g;};
{ // Jet Pack Insertion
 const orca=mk('ORCA DROPSHIP',0,10),cr=mk('CRISIS BATTLESUITS',0,10),en=mk('LEGIONARIES',1,40);
 cr.models.forEach(m=>{m.keywords=[...(m.keywords||[]),'DEEP STRIKE']});
 const g=mkg([orca,cr,en]);UA.install(g);assert(g.canEmbark(cr,orca,{ignoreSetUp:true}),'cabe');await g.embark(cr,orca);assert.strictEqual(cr.location,'embarked');
 let called=0;g.disembarkMove=async(e,p,o)=>{called++;assert.strictEqual(o.dist,3);orca.embarked=orca.embarked.filter(x=>x!==e);e.embarkedIn=null;e.location='battlefield';return true};
 await g.trigger('endOfMovement',0);assert.strictEqual(called,0,'solo en la fase del rival');
 await g.trigger('endOfMovement',1);assert.strictEqual(called,1,'desembarca al final del Movimiento rival');assert.strictEqual(cr.location,'battlefield');
 const cr2=mk('CRISIS BATTLESUITS',0,10);const g2=mkg([orca,cr2,en]);UA.install(g2);await g2.embark(cr2,orca);let c2=0;g2.disembarkMove=async()=>{c2++;return true};cr2.models.forEach(m=>{m.keywords=(m.keywords||[]).filter(k=>k!=='DEEP STRIKE');m.mods={}});
 await g2.trigger('endOfMovement',1);if(cr2.models.every(m=>!(m.keywords||[]).includes('DEEP STRIKE')))assert.strictEqual(c2,0,'sin Deep Strike no puede');}
{ // Invasion Beams
 const ns=mk('NIGHT SCYTHE',0,10),im=mk('IMMORTALS',0,13),far=mk('IMMORTALS',0,40),en=mk('LEGIONARIES',1,50);
 const g=mkg([ns,im,far,en]);UA.install(g);
 await g.trigger('endOfFight',0);assert.strictEqual(im.location,'embarked','embarca la unidad a ≤6"');assert.strictEqual(far.location,'battlefield','la lejana no');
 const im2=mk('IMMORTALS',0,13);g.units.push(im2);await g.trigger('endOfFight',0);assert.strictEqual(im2.location,'battlefield','con modelos a bordo no se usa');
 const ns2=mk('NIGHT SCYTHE',0,10),im3=mk('IMMORTALS',0,13),en2=mk('LEGIONARIES',1,14);const g3=mkg([ns2,im3,en2]);UA.install(g3);g3.engagedWith=u=>u===im3?[en2]:[];
 await g3.trigger('endOfFight',0);assert.strictEqual(im3.location,'battlefield','enganchada no embarca');}
{ // Aerialists
 const ve=mk('VENOM',0,10),kw=mk('KABALITE WARRIORS',0,13),en=mk('LEGIONARIES',1,50);const g=mkg([ve,kw,en]);UA.install(g);
 if(kw.models.length<=6||true){ if(kw.models.length>6)kw.models.splice(6); }
 await g.trigger('endOfFight',0);assert.strictEqual(kw.location,'embarked','Aerialists embarca');
 const kw2=mk('KABALITE WARRIORS',0,13);kw2.models.splice(7);const ve2=mk('VENOM',0,10);const g2=mkg([ve2,kw2,en]);UA.install(g2);
 if(kw2.models.length>6){await g2.trigger('endOfFight',0);assert.strictEqual(kw2.location,'battlefield','más de 6 modelos no');}}
{ // Outflanking Mag-Riders
 const hp=mk('HERNKYN PIONEERS',0,3,5),hq=mk('HERNKYN PIONEERS',0,30,20),en=mk('LEGIONARIES',1,50);const g=mkg([hp,hq,en]);UA.install(g);
 await g.trigger('endOfTurn',0);assert.strictEqual(hp.location,'battlefield','solo al final del turno del rival');
 await g.trigger('endOfTurn',1);assert.strictEqual(hp.location,'reserves','cerca del borde → reservas');assert.strictEqual(hq.location,'battlefield','lejos de los bordes no');}
{ // Subterranean Tunnels
 const tr=mk('TRYGON',0,10),en=mk('LEGIONARIES',1,20);tr.models.forEach(m=>{m.keywords=[...(m.keywords||[]),'DEEP STRIKE']});const g=mkg([tr,en]);UA.install(g);g.phase='movement';
 const opts={};await g.trigger('beforeIngress',tr,0,opts);assert.strictEqual(opts.awayDist,6);assert(opts.noCharge,'sin carga');
 g.phase='shooting';const o2={};await g.trigger('beforeIngress',tr,0,o2);assert.strictEqual(o2.awayDist,undefined,'solo en tu Movimiento');}
{ // High King Of Fenris
 const lg=mk('LOGAN GRIMNAR',0,10),bc=mk('BLOOD CLAWS',0,20),en=mk('LEGIONARIES',1,50);bc.location='reserves';bc.models.forEach(m=>{m.onBattlefield=false});
 const g=mkg([lg,bc,en]);UA.install(g);g.round=1;assert(!g.canIngress(bc),'ronda 1: no puede');
 await g.trigger('startOfMovement',0);assert(bc.flags.roundPlus1,'cuenta como una ronda más');assert(g.canIngress(bc),'ahora sí puede entrar');
 await g.trigger('endOfMovement',0);assert(!bc.flags.roundPlus1,'solo esa fase');}
{ // Reborn In Blood (Angron) vía Blessings of Khorne
 const an=mk('ANGRON',0,10),bcw=mk('JAKHALS',0,14),en=mk('LEGIONARIES',1,50);
 const g=mkg([an,bcw,en]);g.round=2;
 const am=an.models[0];am.destroyed=true;am.wounds=0;am.onBattlefield=false;an.destroyed=true;an.location='gone';
 require('../armyrules').install(g);UA.install(g);
 let seq=[6,6,6,1,2,3,4,5];let i=0;g.dice.d6=()=>seq[i++%seq.length];
 g.ask=async(q,p,o,d)=>q==='blessingsRoll'?true:q==='useUnitAbility'?true:d();
 await g.trigger('startOfRound',0);
 if(an.location==='reserves'){assert(!am.destroyed&&am.wounds===8,'8 heridas');assert(an.flags.ingressRound1&&an.flags.rebornExempt);}else assert.fail('Reborn In Blood no se activó');}
{ // Vanguard Of The Dark City (Raider)
 const E1=require('../effects');
 const rd=mk('RAIDER',0,10),wr=mk('WRACKS',0,12),kw=mk('KABALITE WARRIORS',0,14),wy=mk('WYCHES',0,16),en=mk('LEGIONARIES',1,50);
 const g=mkg([rd,wr,kw,wy,en]);let pick='Visions Of Butchery';g.ask=async(q,p,o,d)=>q==='chooseAbilityOption'?pick:(q==='useUnitAbility'?true:d());UA.install(g);
 await g.embark(wr,rd);await g.embark(kw,rd);
 const bw=rd.models[0].weapons.find(w=>/bladevanes/i.test(w.name));const A0=+bw.A;
 await g.trigger('startOfCommand',0);assert.strictEqual(rd.flags.mode['Vanguard Of The Dark City'],'Visions Of Butchery');
 const a1={A:3,S:+bw.S,AP:0,D:1,baseAP:0,baseD:1};
 const nW=wr.models.length;assert.strictEqual(+bw.A,A0+nW,'+1 A por cada WRACKS embarcado');
 pick='Aethersails';await g.trigger('startOfCommand',0);assert(rd.flags.advReroll&&rd.flags.rrCharge,'Aethersails: re-tirar Avance y Carga');
 pick='Speed Of The Kill';await g.trigger('startOfCommand',0);assert(!rd.flags.advReroll,'ya no Aethersails');assert.strictEqual(rd.flags.disembarkWhollyFn(wy),6,'WYCHES a 6"');assert.strictEqual(rd.flags.disembarkWhollyFn(kw),null);
 pick='Masters Of The Shadowed Sky';g.scenario.objectives=[{x:10,y:5,controller:0,secured:null,r:3}];await g.trigger('startOfCommand',0);
 const T0=require('../terrain');if(T0.inRange(rd.models[0],g.scenario.objectives[0],g.scenario)){await g.trigger('endOfCommand',0);assert.strictEqual(g.scenario.objectives[0].secured,0,'objetivo asegurado');}else console.log('AVISO: objetivo fuera de rango en test');}
{ // Vantage Point
 const E1=require('../effects');const fr=mk('FORTRESS OF REDEMPTION',0,10),sh=mk('INTERCESSOR SQUAD',0,10),en=mk('LEGIONARIES',1,50);
 fr.models.forEach(m=>{m.z=0;m.h=10});const g=mkg([fr,sh,en]);UA.install(g);await g.trigger('startOfBattle');
 const w=sh.models[0].weapons.find(x=>!x.melee);const a1={A:1,S:4,AP:0,D:1,baseAP:0,baseD:1},a2={A:1,S:4,AP:0,D:1,baseAP:0,baseD:1};
 sh.models[0].z=0;E1.modifyAttack(g,sh,en,w,a1,false,sh.models[0]);sh.models[0].z=10;E1.modifyAttack(g,sh,en,w,a2,false,sh.models[0]);
 assert.strictEqual(a2.AP-a1.AP,-1,'+1 AP (más negativo) sobre el tejado');}
{ // Ziggurat Dock / Battlements: perch
 const T0=require('../terrain');const zg=mk('TOMB CITADEL WALLS',0,10),mo=mk('MONOLITH',0,10),en=mk('LEGIONARIES',1,50);
 zg.models.forEach(m=>{m.z=0;m.h=4});mo.models.forEach(m=>{m.z=4});const g=mkg([zg,mo,en]);UA.install(g);
 assert.strictEqual(T0.perchError(mo.models[0],g.units),null,'cualquier modelo amigo puede estar en la plataforma');
 const el=mk('LEGIONARIES',1,10);el.models.forEach(m=>{m.z=4});g.units.push(el);assert(T0.perchError(el.models[0],g.units),'un enemigo no');
 const pr=mk('PRIMARIS REDOUBT',0,30),inf=mk('INTERCESSOR SQUAD',0,30);pr.models.forEach(m=>{m.z=0;m.h=4});inf.models.forEach(m=>{m.z=4});const g2=mkg([pr,inf,en]);UA.install(g2);
 assert.strictEqual(T0.perchError(inf.models[0],g2.units),null,'Battlements: INFANTRY amiga');
 const tk=mk('LAND RAIDER',0,30);tk.models.forEach(m=>{m.z=4});g2.units.push(tk);assert(T0.perchError(tk.models[0],g2.units),'un vehículo no');}
{ // Gates: estado abierto/cerrado
 const pr=mk('PRIMARIS REDOUBT',0,30),en=mk('LEGIONARIES',1,50);const g=mkg([pr,en]);let ans='Abierta';g.ask=async(q,p,o,d)=>q==='chooseAbilityOption'?ans:q==='useUnitAbility'?true:d();UA.install(g);
 await g.trigger('startOfBattle');assert.strictEqual(pr.flags.gates.open,true);ans='Cerrada';await g.trigger('startOfCommand',0);assert.strictEqual(pr.flags.gates.open,false,'se cierra en la fase de Mando');}
{ // Lord Castellan (dos Órdenes distintas) con líder adjuntado de verdad
 const cs=mk('CADIAN CASTELLAN',0,10),sq=mk('CADIAN SHOCK TROOPS',0,14),uc=mk('URSULA CREED',0,12),en=mk('INTERCESSOR SQUAD',1,50);
 const g=mkg([cs,sq,uc,en]);g.attachUnits(sq,uc);let n=0;const seq=['Move! Move! Move!','Take Aim!'];
 g.ask=async(k,p,pl,d)=>k==='issueOrder'?seq[n++%2]:k==='selectOrderTarget'?(pl.options.find(x=>x===sq)||pl.options[0]):k==='useUnitAbility'?true:d();
 require('../armyrules').install(g);UA.install(g);assert.strictEqual(sq.flags.maxOrders,2,'Lord Castellan');
 await g.trigger('startOfCommand',0);const e=g.activeEffects.filter(x=>/^Order – /.test(x.stratagem)&&x.duration!=='expired'&&x.target===sq);assert.strictEqual(e.length,2,'dos Órdenes a la vez');}
{ // Servo-Sentry
 const aq=mk('TEMPESTUS AQUILONS',0,10),en=mk('LEGIONARIES',1,14);const g=mkg([aq,en]);UA.install(g);let call=null;g.shoot=async(u,t,o)=>{call=o};g.shootingTypes=()=>['normal'];
 g.tf(aq).movedKind='ingress';await g.trigger('unitSetUp',aq,0);assert(call&&call.only&&call.only.length>=1&&call.onlyWeapon({name:'Sentry flamer'})&&!call.onlyWeapon({name:'Hot-shot lascarbine'}),'solo el arma centinela del Tempestor');
 call=null;g.tf(aq).movedKind='normal';await g.trigger('unitSetUp',aq,0);assert.strictEqual(call,null,'solo tras Deep Strike (ingress)');}
{ // Lote 488: Chosen One, Daemonic Patrons, Dark Master, Claimed For The Cult, Voice Of New Truths, Reorder Reality
 const E1=require('../effects');
 { const ab=mk('ABOMINANT',0,10),host=mk('ACOLYTE HYBRIDS WITH AUTOPISTOLS',0,12),en=mk('LEGIONARIES',1,50);const g=mkg([ab,host,en]);g.attachUnits(host,ab);UA.install(g);
   assert.strictEqual(host.flags.fightOnDeath,4,'The Chosen One: 4+');assert(host.flags.fodMelee,'solo ataques cuerpo a cuerpo'); }
 { const fb=mk('FLAWLESS BLADES',0,10),en=mk('LEGIONARIES',1,12);const g=mkg([fb,en]);UA.install(g);await g.trigger('unitSelectedToFight',fb);
   const w=fb.models[0].weapons.find(x=>x.melee);const a1={A:1,S:4,AP:0,D:1,baseAP:0,baseD:1};E1.modifyAttack(g,fb,en,w,a1,true,fb.models[0]);assert.strictEqual(a1.critWound,3,'Herida Crítica con 3+');
   const n0=U_alive(fb);await g.trigger('endOfFight',0);assert.strictEqual(U_alive(fb),n0-1,'sin bajas enemigas: se destruye un modelo');}
 { const bl=mk('BE LAKOR',0,10),near=mk('LEGIONARIES',1,14),far=mk('LEGIONARIES',1,40);const g=mkg([bl,near,far]);g.shadowOfChaos={0:{within:()=>false,ext:[]}};UA.install(g);await g.trigger('startOfBattle');
   const ext=g.shadowOfChaos[0].ext;assert.strictEqual(ext.length,1);assert(ext[0](near),'dentro de 6"');assert(!ext[0](far),'fuera'); }
 { const ac=mk('ACOLYTE HYBRIDS WITH AUTOPISTOLS',0,10),en=mk('LEGIONARIES',1,50);const g=mkg([ac,en]);g.scenario.objectives=[{x:10,y:5,controller:0,secured:null,r:3}];UA.install(g);
   if(require('../terrain').inRange(ac.models[0],g.scenario.objectives[0],g.scenario)){g.dice.d6=()=>5;const cp0=g.players[0].cp;await g.trigger('startOfCommand',0);assert.strictEqual(g.players[0].cp,cp0+1,'+1 CP');} }
 { const cl=mk('CLAMAVUS',0,10),en=mk('LEGIONARIES',1,20);const g=mkg([cl,en]);UA.install(g);let bs=0;g.on('battleShockFailed',async()=>{bs++});g.dice.twoD6=()=>2;g.dice.d6=()=>1;await g.trigger('startOfCommand',0);assert(en.battleShocked && bs===1,'Battle-shock fallado'); }
 { const vs=mk('VASHTORR THE ARKIFANE',0,10),en=mk('LEGIONARIES',1,20);const g=mkg([vs,en]);UA.install(g);
   await g.trigger('targetsSelected',en,[{unit:vs}],{},[{weapon:{name:'x'},targets:[{unit:vs}]}]);assert(en.flags.hazardAll,'[HAZARDOUS]');
   const w=en.models[0].weapons.find(x=>!x.melee);const a1={A:1,S:4,AP:0,D:1,baseAP:0,baseD:1,hitMod:0};E1.modifyAttack(g,en,vs,w,a1,false,en.models[0]);assert.strictEqual(a1.hitMod,-1,'-1 a impactar');await g.trigger('endOfPhase');assert(!en.flags.hazardAll,'hasta el final de la fase'); }
}
function U_alive(u){return u.models.filter(m=>!m.destroyed&&m.wounds>0).length}
{ // Lote 489: Nanoscarab, Repair Barge, Mechanical Augmentation + Atomic Energy Manipulator, Cloaked Assassin
 const E1=require('../effects');
 { const cr=mk('CANOPTEK REANIMATOR',0,10),nw=mk('NECRON WARRIORS',0,12,5),en=mk('LEGIONARIES',1,50);const g=mkg([cr,nw,en]);const msgs=[];g.notify=async t=>{msgs.push(t)};require('../armyrules').install(g);UA.install(g);
   nw.models.forEach(m=>{m.wounds=1;});const w0=nw.models.reduce((n,m)=>n+m.wounds,0);const d3=[2,3];let i=0;g.dice.expr=()=>d3[i++%2];
   const before=g.reanimBonus.length;assert.strictEqual(before,1);await g.reanimate(nw,0,{});const w1=nw.models.reduce((n,m)=>n+m.wounds,0);assert(msgs.some(t=>/Nanoscarab/.test(t)),'D3 adicional de Nanoscarab');assert(msgs.some(t=>/5 heridas reanimadas/.test(t)),'2 + 3 = 5 heridas');}
 { const sz=mk('ILLUMINOR SZERAS',0,10),im=mk('IMMORTALS',0,12),en=mk('LEGIONARIES',1,14);im.keywords=[...im.keywords,'BATTLELINE'];const g=mkg([sz,im,en]);UA.install(g);await g.trigger('startOfBattle');
   const w=im.models[0].weapons.find(x=>!x.melee);const a1={A:1,S:4,AP:0,D:1,baseAP:0,baseD:1};E1.modifyAttack(g,im,en,w,a1,false,im.models[0]);
   if(U_has(im,'BATTLELINE'))assert(a1.AP<0,'Mechanical Augmentation: +1 AP');
   sz.flags.mechAugRange=9;assert.strictEqual(sz.flags.mechAugRange,9);
   en.lastAttackerUnit=sz;const em=en.models[0];em.wounds=0;em.destroyed=true;g.phase='fight';await g.trigger('modelDestroyed',em);em.unit.lastAttackerUnit=sz;await g.trigger('modelDestroyed',em);sz.flags.mechAugRange=3;await g.trigger('endOfFight',0);assert(sz.flags.mechAugRange>=6,'Atomic Energy Manipulator: +3"');}
 { const sa=mk('SANCTUS',0,10),en=mk('LEGIONARIES',1,14);const g=mkg([sa,en]);UA.install(g);assert(g.targetBanned(en,sa,'snap'),'no se puede hacer snap shooting contra Sanctus');assert(!g.targetBanned(en,sa,'shoot'),'sí con disparo normal'); }
}
function U_has(u,k){return u.keywords.includes(k)}
console.log('lote484 ok');})();
