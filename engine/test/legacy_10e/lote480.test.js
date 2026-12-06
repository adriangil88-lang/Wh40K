const assert=require('assert'),R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const mk=(n,o,x)=>{const u=R.makeUnit(db,n,{owner:o});u.location='battlefield';u.models.forEach((m,j)=>{m.x=x+j*0.5;m.y=5;m.onBattlefield=true;m.mods=m.mods||{}});return u;};
for(const [nm,ph,exp] of [['APOTHECARY BIOLOGIS','fight',9],['APOTHECARY BIOLOGIS','shooting',null],['BIOLOGUS PUTRIFIER','fight','+6']]){
 const a=mk(nm,0,10),e=mk('LEGIONARIES',1,11);const g=new Game({units:[a,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
 const oc0=a.models[0].prof.OC;g.phase=ph;e.lastAttackerUnit=a;await g.trigger('unitDestroyed',e);
 const oc=a.models[0].prof.OC;
 if(exp===null)assert.strictEqual(oc,oc0,'solo en melé');else if(exp===9)assert.strictEqual(oc,9);else assert.strictEqual(oc,oc0+6);
}

{const bile=mk('FABIUS BILE',0,10),host=mk('PLAGUE MARINES',0,12);host.components=[{unit:bile,role:'leader',keywords:['CHARACTER']}];
 const e=mk('LEGIONARIES',1,40);const g=new Game({units:[bile,host,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
 const T0=host.models[0].prof.T, S0=+host.models[0].weapons.find(w=>w.melee).S; await g.trigger('startOfBattle');
 assert.strictEqual(host.models[0].prof.T,T0+1,'Enhanced T');assert.strictEqual(+host.models[0].weapons.find(w=>w.melee).S,S0+1,'Enhanced S');
 const bm=bile.models[0];bm.wounds=0;bm.destroyed=true;await g.trigger('modelDestroyed',bm);g.dice.d6=()=>5;await g.trigger('endOfPhase');
 assert(!bm.destroyed&&bm.wounds===5,'Chirurgeon vuelve con todas las heridas');
 bm.wounds=0;bm.destroyed=true;await g.trigger('modelDestroyed',bm);await g.trigger('endOfPhase');assert(bm.destroyed,'solo la primera vez');}

{ // Choice Samples
 const ms=mk('MASTERS OF THE MAELSTROM',0,10),inf=mk('LEGIONARIES',0,13);const g=new Game({units:[ms,inf],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
 g.active=0;ms.models[3].destroyed=true;ms.models[3].onBattlefield=false;await g.trigger('startOfCommand',0);assert(!ms.models[3].destroyed,'Choice Samples devuelve modelo');
 const cp0=g.players[0].cp;inf.models.slice(2).forEach(m=>{m.destroyed=true});g.ask=async(q,p,o,d)=>q==='chooseAbilityOption'?o.options.find(x=>/PC/.test(x)):d();await g.trigger('startOfCommand',0);assert.strictEqual(g.players[0].cp,cp0+1,'Choice Samples PC');}
{ // Surrogate Hosts
 const tz=mk('TRAZYN THE INFINITE',0,10),ov=mk('OVERLORD',0,20);ov.flags=ov.flags||{};const g=new Game({units:[tz,ov],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>q==='useUnitAbility'?true:d();UA.install(g);
 const ox=ov.models[0].x,oy=ov.models[0].y;g.active=0;await g.trigger('startOfCommand',0);assert(ov.models[0].destroyed&&ov.location==='gone','Overlord destruido');assert.strictEqual(tz.models[0].x,ox,'Trazyn ocupa su lugar');}
{ // Gravitic Pulse
 const ob=mk('OBELISK',0,10),en=mk('LEGIONARIES',1,18);const g=new Game({units:[ob,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>q==='useUnitAbility'?true:d();UA.install(g);
 g.active=1;const M0=en.models[0].prof.M;await g.trigger('startOfMovement',1);assert.strictEqual(en.models[0].prof.M,Math.ceil(M0/2),'M a la mitad');assert(en.flags.halveRolls,'halveRolls');}

{ const E=require('../effects');
 const pb=mk('PAINBOY',0,10),gr=mk('GRETCHIN',0,12);gr.components=[{unit:pb,role:'leader',keywords:['CHARACTER']}];const en=mk('LEGIONARIES',1,13);
 const g=new Game({units:[pb,gr,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
 assert.strictEqual(gr.models[0].mods.fnp,5,'Dok FNP 5+ a la unidad');
 const w=pb.models[0].weapons.find(x=>/urty syringe/i.test(x.name));const atk={AP:0,D:1,S:4};E.modifyAttack(g,pb,en,w,atk,true,pb.models[0]);assert(atk.mwOnCrit&&atk.mwOnCrit.n==='D6','crit => D6 mortales');
 const atk2={AP:0,D:1,S:4};E.modifyAttack(g,pb,en,pb.models[0].weapons.find(x=>/klaw/i.test(x.name)),atk2,true,pb.models[0]);assert(!atk2.mwOnCrit,'solo con la jeringa');}
{ const zz=mk('ZODGROD WORTSNAGGA',0,10);zz.models[0].weapons.push({name:'Scavenged Shivs',range:'Melee',A:'1',skill:'5+',S:'2',AP:0,D:'1',abilities:[],melee:true});
 const g=new Game({units:[zz],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
 const w=zz.models[0].weapons.find(x=>/shivs/i.test(x.name));assert.deepStrictEqual([w.A,w.skill,w.S],['2','4+','3'],'Super Runts +1 A/WS/S');assert(zz.flags.riledUp,'riled up');
 g.trigger&&await g.trigger('startOfBattle');assert.strictEqual(w.A,'2','no se aplica dos veces');}

{ // flujo real: attachUnits antes de install
 const bile=mk('FABIUS BILE',0,10),host=mk('PLAGUE MARINES',0,12),e=mk('LEGIONARIES',1,40);const g=new Game({units:[bile,host,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();
 g.attachUnits(host,bile);const T0=host.models[0].prof.T;UA.install(g);await g.trigger('startOfBattle');
 assert.strictEqual(host.models[0].prof.T,T0+1,'Enhanced Warriors con líder adjunto');assert.strictEqual(bile.models[0].prof.T,bile.models[0].prof.T,'');
 const bm=bile.models[0];bm.wounds=0;bm.destroyed=true;await g.trigger('modelDestroyed',bm);g.dice.d6=()=>6;await g.trigger('endOfPhase');assert(!bm.destroyed&&bm.wounds===bm.prof.W,'Chirurgeon con líder adjunto');}
{ const wb=mk('WARBOSS',0,10),nz=mk('NOBZ',0,12),e=mk('LEGIONARIES',1,13);const g=new Game({units:[wb,nz,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();
 g.attachUnits(nz,wb);UA.install(g);const ef=(g.activeEffects||[]).find(x=>x.stratagem==='Da Boss’ Ladz'||/Boss.* Ladz/.test(x.stratagem||''));assert(ef&&ef.ops[0].defLed[0]==='WARBOSS','Da Boss Ladz instalada');
 const atk={AP:0,D:1,S:9,woundMod:0};E0=require('../effects');E0.modifyAttack(g,e,nz,e.models[0].weapons[0],atk,false,e.models[0]);assert.strictEqual(atk.woundMod||0,-1,'-1 a herir si F>R con Warboss al mando');}
{ const tz=mk('TRAZYN THE INFINITE',0,10),ov=mk('OVERLORD',0,20),wr=mk('LYCHGUARD',0,22);wr.components=null;const g=new Game({units:[tz,ov,wr],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>q==='useUnitAbility'?true:d();
 g.attachUnits(wr,ov);UA.install(g);g.active=0;await g.trigger('startOfCommand',0);assert(wr.components.some(c=>c.unit===tz&&c.role==='leader'),'Trazyn pasa a liderar');assert(!wr.components.some(c=>c.unit===ov),'Overlord fuera');}

{ const kw=mk('KANNONWAGON',0,10),e1=mk('LEGIONARIES',1,25),e2=mk('PLAGUE MARINES',1,27);const g=new Game({units:[kw,e1,e2],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
 g.phase='shooting';g.active=0;const w1=e1.models.length,w2=e2.models.reduce((a,m)=>a+m.wounds,0);let n=0;g.dice.d6=()=>6;g.dice.expr=()=>2;
 await g.trigger('targetsSelected',kw,[e1],{}, [{weapon:{name:'Supa-kannon – shell'},targets:[{unit:e1}]}]);await g.trigger('afterShooting',kw);
 const l1=e1.models.reduce((a,m)=>a+m.wounds,0);assert(l1<e1.models.length*e1.models[0].prof.W||e1.models.some(m=>m.destroyed),'Big Booms: objetivo sufre MW');
 assert(e2.models.reduce((a,m)=>a+m.wounds,0)<w2,'Big Booms: unidad a 3\" también');}
{ const am=mk('AMBULL',0,10),en=mk('LEGIONARIES',1,11);const g=new Game({units:[am,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
 let fought=0;g.fightUnit=async()=>{fought++};g.engaged=()=>true;
 await g.trigger('afterShooting',en);assert.strictEqual(fought,0,'sin ser objetivo no lucha');
 await g.trigger('targetsSelected',en,[am],{}, [{weapon:{name:'Boltgun'},targets:[{unit:am}]}]);await g.trigger('afterShooting',en);assert.strictEqual(fought,1,'Frenzy: lucha tras ser objetivo');
 await g.trigger('afterShooting',en);assert.strictEqual(fought,1,'solo una vez por selección');}

{ const sp=mk('SENTRY PYLON',0,10),en=mk('LEGIONARIES',1,40);const g=new Game({units:[sp,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>q==='useUnitAbility'?true:d();UA.install(g);
 g.round=2;await g.trigger('endOfTurn',0);assert.strictEqual(sp.location,'battlefield','solo al final del turno del oponente');
 await g.trigger('endOfTurn',1);assert.strictEqual(sp.location,'reserves','Teleportation Matrix la retira');assert(g.canIngress(sp),'puede volver');assert.strictEqual(sp.flags.ingressAway.dist,9);
 sp.location='battlefield';await g.trigger('endOfTurn',1);assert.strictEqual(sp.location,'battlefield','una vez por batalla');}

{ const ds=mk('CYBERNETICA DATASMITH',0,10),kr=mk('KASTELAN ROBOTS',0,12);const g=new Game({units:[ds,kr],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>q==='chooseAbilityOption'?'Protector Protocol':d();
 g.attachUnits(kr,ds);const T0=kr.models.find(m=>/KASTELAN/i.test(m.label)).prof.T;UA.install(g);await g.trigger('startOfBattle');
 const km=kr.models.find(m=>/KASTELAN/i.test(m.label));assert.strictEqual(km.prof.T,T0+1,'Aegis al inicio de la batalla (líder adjunto)');
 g.active=0;await g.trigger('startOfCommand',0);assert.strictEqual(km.prof.T,T0,'Aegis sustituido');
 const ef=(g.activeEffects||[]).find(e=>e.ops&&e.ops[0]&&e.ops[0].k==='wep.A'&&e.ops[0].scope==='ranged');assert(ef,'Protector: +2 A a distancia');}

{ // habilidad propia de un líder adjuntado de verdad (antes se omitía): Might Is Right solo afecta al modelo del líder
 const wb=mk('WARBOSS',0,10),nz=mk('NOBZ',0,12),en=mk('LEGIONARIES',1,13);const E1=require('../effects');
 const g=new Game({units:[wb,nz,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();
 g.attachUnits(nz,wb);UA.install(g);assert(g.unitAbilReport.installed.some(x=>x[0]==='WARBOSS'&&/Might Is Right/.test(x[1])),'Might Is Right instalada con líder adjunto');
 g.tf(nz).charged=true;g.phase='fight';g.active=0;await g.trigger('startOfFight',0);await g.trigger('unitSelectedToFight',nz,0);
 const lw=wb.models[0].weapons.find(x=>x.melee),nw=nz.models[0].weapons.find(x=>x.melee);const a1={A:3,S:+lw.S,AP:0,D:1,baseAP:0,baseD:1},a2={A:3,S:+nw.S,AP:0,D:1,baseAP:0,baseD:1};
 E1.modifyAttack(g,nz,en,lw,a1,true,wb.models[0]);E1.modifyAttack(g,nz,en,nw,a2,true,nz.models[0]);
 assert.strictEqual(a1.S,+lw.S+2,'+2 F al líder');assert.strictEqual(a2.S,+nw.S,'el guardaespaldas no cambia');}

{ const pod=mk('DROP POD',0,10),pass=mk('INTERCESSOR SQUAD',0,10),ds=mk('DEATHSTORM DROP POD',0,20),en=mk('LEGIONARIES',1,40);[pod,ds].forEach(x=>{x.location='setup'});
 const g=new Game({units:[pod,pass,ds,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();
 await g.declareFormations({attach:[],reserves:[],embark:[[pass.id,pod.id]]});
 assert.strictEqual(pod.location,'reserves','Drop Pod empieza en reservas');assert(pod.flags.ingressRound1&&pod.flags.dropPod,'ingress en 1ª ronda');assert.strictEqual(ds.location,'reserves','Deathstorm en reservas');assert(ds.flags.reserveExempt&&ds.flags.ingressRound1);
 UA.install(g);assert.strictEqual(pod.flags.dropPodAway,8);assert(pod.flags.chargeAfterAnyDisembark);
 let called=[];g.disembarkMove=async(e)=>{called.push(e);pod.embarked=pod.embarked.filter(x=>x!==e);e.embarkedIn=null;return true};
 g.tf(pod).movedKind='ingress';pod.location='battlefield';await g.trigger('unitSetUp',pod,0);
 assert.strictEqual(called.length,1,'las unidades a bordo desembarcan obligatoriamente');assert(pod.flags.noEmbark,'Deployment Complete');assert(!g.canEmbark(pass,pod),'no se puede embarcar');
 const pod2=mk('DROP POD',0,30);assert(pod2.capacity&&pod2.capacity.n===12&&pod2.capacity.allow(pass)&&!pod2.capacity.allow(mk('TERMINATOR SQUAD',0,30)),'capacidad del Drop Pod (imagen trasera)');
 const mt=mk('MANTA',0,30);assert(mt.capacity.n===200,'Manta 200');}

{ const uv=mk('URIEL VENTRIS',0,10),is=mk('INTERCESSOR SQUAD',0,12),en=mk('LEGIONARIES',1,40);[uv,is].forEach(x=>{x.location='setup'});
 const g=new Game({units:[uv,is,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>q==='declareFormations'?(()=>{throw new Error('STOP')})():(q==='selectFriendlyUnit'?o.units.find(x=>x.name==='INTERCESSOR SQUAD'):d());
 try{await g.setupBattle(0)}catch(e){assert.strictEqual(e.message,'STOP')}
 assert(is.models.every(m=>m.mods&&m.mods.deepStrike),'Master Of The Fleet: Deep Strike para la unidad elegida');}
console.log('lote480 ok');})();
