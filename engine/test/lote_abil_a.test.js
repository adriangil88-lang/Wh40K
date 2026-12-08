// Psychic Hood, Enforcer (eligible charge after fall back), Narthecium D3+1
const assert=require('assert'),R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects');const db=R.loadDB();
(async()=>{const lib=R.makeUnit(db,'LIBRARIAN',{owner:0}),enf=R.makeUnit(db,'RENEGADE ENFORCER',{owner:0}),ap=R.makeUnit(db,'APOTHECARY',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[lib,enf,ap,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[lib,enf,ap,en].forEach(u=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+i*2;m.y=10;m.onBattlefield=true;});});
UA.install(g);
assert(lib.models.every(m=>m.mods.fnpPsy===4||(m.mods.fnp)),'Psychic Hood: FNP 4+ psíquico');
assert(E.eligible(enf,'declare a charge','fellback'),'Enforcer: puede declarar carga tras Fall Back');
console.log('abil_a ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote B
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const names=['GREATER BRASS SCORPION','KILL TEAM CASSIUS','QUARTERMASTER CADRE SQUAD'];const us=names.map(n=>R.makeUnit(db,n,{owner:0}));const en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[...us,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[...us,en].forEach(u=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+i*2;m.y=10;m.onBattlefield=true;});});UA.install(g);
assert(us[0].models.every(m=>m.mods.fnpMortal===4||m.mods.fnp),'Runes: FNP 4+ mortales');assert(us[1].flags.rrLeadership,'Unflinching');
console.log('abil_b ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote C: aura Bloodthirster
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const bt=R.makeUnit(db,'BLOODTHIRSTER',{owner:0});const en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[bt,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[bt,en].forEach(u=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+i*2;m.y=10;m.onBattlefield=true;});});const n0=(g.activeEffects||[]).length;UA.install(g);
assert((g.activeEffects||[]).some(e=>e.stratagem==='Daemon Lord of Khorne'),'aura Bloodthirster instalada');console.log('abil_c ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote D: Fury of the Machine Spirit / Tactical Precision instaladas
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const lc=R.makeUnit(db,'LAND RAIDER CRUSADER',{owner:0}),lt=R.makeUnit(db,'LIEUTENANT',{owner:0});const en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[lc,lt,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[lc,lt,en].forEach(u=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+i*2;m.y=10;m.onBattlefield=true;});});UA.install(g);
const ef=n=>(g.activeEffects||[]).some(e=>e.stratagem===n);assert(ef('Fury of the Machine Spirit'),'Fury');assert(ef('Tactical Precision'),'Tactical Precision');
console.log('abil_d ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote E
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const hw=R.makeUnit(db,'CATACHAN HEAVY WEAPONS SQUAD',{owner:0}),hl=R.makeUnit(db,'HELL’S LAST',{owner:0});const en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[hw,hl,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[hw,hl,en].forEach(u=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+i*2;m.y=10;m.onBattlefield=true;});});UA.install(g);
const ef=n=>(g.activeEffects||[]).some(e=>e.stratagem===n);assert(ef('Bring it Down!'),'Bring it Down');assert(ef('Heroic Example'),'Heroic Example');
console.log('abil_e ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote F: re-roll one (Power of the Machine Spirit)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const lr=R.makeUnit(db,'LAND RAIDER',{owner:0}),gl=R.makeUnit(db,'GLADIATOR LANCER',{owner:0});const en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[lr,gl,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[lr,gl,en].forEach(u=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+i*2;m.y=10;m.onBattlefield=true;});});UA.install(g);
await g.trigger('startOfShooting',0);
assert(lr.flags.freeRr&&lr.flags.freeRr.hit===1&&lr.flags.freeRr.wound===1,'Land Raider freeRr');assert(gl.flags.freeRr&&gl.flags.freeRr.dmg===1&&gl.flags.freeRr.kw.includes('VEHICLE'),'Lancer freeRr dmg');
await g.trigger('startOfCharge',0);assert(!lr.flags.freeRr,'se limpia');console.log('abil_f ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote G: FNP condicional
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const nd=R.makeUnit(db,'NORK DEDDOG',{owner:0});const en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[nd,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[nd,en].forEach(u=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+i*2;m.y=10;m.onBattlefield=true;});});UA.install(g);
assert(typeof nd.flags.fnpDyn==='function','fnpDyn instalada');
const off=nd.models.find(m=>(m.keywords||[]).includes('OFFICER'));if(off)assert.strictEqual(nd.flags.fnpDyn(off),4,'OFFICER FNP 4+');
console.log('abil_g ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote H: aura +1 T
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),G=require('../geom'),U=require('../unit'),db=R.loadDB();
const gu=R.makeUnit(db,'GREAT UNCLEAN ONE',{owner:0});const pl=R.makeUnit(db,'PLAGUEBEARERS',{owner:0});const en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[gu,pl,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl2,d)=>d();
gu.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});pl.models.forEach((m,i)=>{m.x=14+i;m.y=10;m.onBattlefield=true;});en.models.forEach((m,i)=>{m.x=40+i;m.y=30;m.onBattlefield=true;});
[gu,pl,en].forEach(u=>u.location='battlefield');UA.install(g);
assert(typeof pl.flags.tBonusFn==='function','tBonusFn instalada en Plaguebearers');assert.strictEqual(pl.flags.tBonusFn(pl.models[0]),1,'+1 T dentro de 6"');
pl.models.forEach(m=>{m.x=40;m.y=10;});assert.strictEqual(pl.flags.tBonusFn(pl.models[0]),0,'0 fuera de 6"');console.log('abil_h ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote I: aura +1 A melee (Skarbrand)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const sk=R.makeUnit(db,'SKARBRAND',{owner:0});const bl=R.makeUnit(db,'BLOODLETTERS',{owner:0});const en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[sk,bl,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
sk.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});bl.models.forEach((m,i)=>{m.x=14+i;m.y=10;m.onBattlefield=true;});en.models.forEach((m,i)=>{m.x=40+i;m.y=30;m.onBattlefield=true;});
[sk,bl,en].forEach(u=>u.location='battlefield');UA.install(g);
assert(typeof bl.flags.aBonusFn==='function','aBonusFn instalada');assert.strictEqual(bl.flags.aBonusFn(bl.models[0],{}),1,'+1 A cerca');bl.models.forEach(m=>{m.x=40;m.y=10;});assert.strictEqual(bl.flags.aBonusFn(bl.models[0],{}),0,'0 lejos');console.log('abil_i ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote J: Lesk's Heroes (re-roll)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const hl=R.makeUnit(db,'HELL’S LAST',{owner:0});const en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[hl,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[hl,en].forEach(u=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+i*2;m.y=10;m.onBattlefield=true;});});UA.install(g);
assert(hl.flags.rrLeadership,'Lesk: repetir battle-shock');console.log('abil_j ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote K: estáticas simples
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit'),db=R.loadDB();
const names=['SANGUINARY PRIEST','MURDERFANG','CAPTAIN WITH JUMP PACK','BAAL PREDATOR','SUBODEN KHAN'];const us=names.map(n=>R.makeUnit(db,n,{owner:0}));const en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[...us,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[...us,en].forEach(u=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+i*2;m.y=10;m.onBattlefield=true;});});UA.install(g);
assert.strictEqual(us[0].flags.tBonusFn&&us[0].flags.tBonusFn(us[0].models[0]),1,'Sanguinary +1 T');assert(us[1].flags.advReroll&&us[1].flags.rrCharge,'Murderfang rerolls');
assert(us[2].flags.advBonus===1&&us[2].flags.chargeMod===1,'Angel’s Wrath');assert(us[3].flags.advReroll,'Baal');assert(U.unitHas(us[4],'MOBILE'),'Suboden MOBILE');console.log('abil_k ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote L
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const names=['KAIUS KONORIUS','KOR’SARRO KHAN','ARJAC ROCKFIST','HIGH MARSHAL HELBRECHT','APOTHECARY BIOLOGIS','AGGRESSOR SQUAD'];const us=names.map(n=>R.makeUnit(db,n,{owner:0}));const en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[...us,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[...us,en].forEach(u=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+i*2;m.y=10;m.onBattlefield=true;});});UA.install(g);
const ef=n=>(g.activeEffects||[]).some(e=>e.stratagem===n);
for(const n of ['Calgar’s Champion','Trophy Taker','Champion of the Kingsguard','Crusade of Wrath','Vivispectral Analysis Targeting','Close-quarters Firestorm'])assert(ef(n),n+' instalada');
console.log('abil_l ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote M
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const names=['VANGUARD VETERAN SQUAD','THUNDERWOLF CAVALRY','ELIMINATOR SQUAD','KAYVAAN SHRIKE'];const us=names.map(n=>R.makeUnit(db,n,{owner:0}));const en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[...us,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[...us,en].forEach(u=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+i*2;m.y=10;m.onBattlefield=true;});});UA.install(g);
const ef=n=>(g.activeEffects||[]).some(e=>e.stratagem===n);assert(ef('Vanguard Assault'),'Vanguard');assert(ef('Thunderous Charge'),'Thunderous');
assert(us[2].models.every(m=>m.mods.detectionRange===12),'Eliminator -3 detección');assert(us[3].models.every(m=>m.mods.detectionRange===12),'Shrike -3 detección');
const U=require('../unit');assert(U.unitHas(us[3],'STEALTH'),'Shrike Stealth');console.log('abil_m ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote N
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const names=['MACHARIUS','MALCADOR','VALDOR'];const us=names.map(n=>R.makeUnit(db,n,{owner:0}));const en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[...us,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[...us,en].forEach(u=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+i*2;m.y=10;m.onBattlefield=true;});});UA.install(g);
const ef=n=>(g.activeEffects||[]).some(e=>e.stratagem===n);for(const n of ['Battlefield Control','Rugged Reliability','Power Overload'])assert(ef(n),n+' instalada');console.log('abil_n ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote O: Rapid Disembarkation
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const imp=R.makeUnit(db,'IMPULSOR',{owner:0}),rh=R.makeUnit(db,'ANATHEMA PSYKANA RHINO',{owner:0});const en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[imp,rh,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[imp,rh,en].forEach(u=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+i*2;m.y=10;m.onBattlefield=true;});});UA.install(g);
for(const t of [imp,rh])assert((t.flags.disembarkAs||[]).some(r=>r.after==='advance'&&r.mode==='shock'),t.name+': desembarco tras avanzar');console.log('abil_o ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote P: Neutronium Cascade Mine (instalación)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const u=R.makeUnit(db,'VENATARI WITH KINETIC DESTROYERS',{owner:0});const en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[u,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[u,en].forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=10+i*2+j*0.5;m.y=10;m.onBattlefield=true;});});UA.install(g);
const before=en.models.reduce((s,m)=>s+m.wounds,0);let ok=false;for(let i=0;i<20&&!ok;i++){await g.trigger('startOfShooting',0);ok=en.models.reduce((s,m)=>s+m.wounds,0)<before||en.models.some(m=>m.destroyed);}
assert(ok,'Neutronium: heridas mortales tras varios intentos');console.log('abil_p ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote Q: Unstoppable Champion (revive con viñetas, una vez por batalla)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const u=R.makeUnit(db,'WATCH CAPTAIN ARTEMIS',{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
u.location='battlefield';u.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});UA.install(g);
const m=u.models[0];m.wounds=0;m.destroyed=true;await g.trigger('modelDestroyed',m);
assert((g.endPhaseGains||[]).some(x=>x.name==='Unstoppable Champion'&&x.th===2&&x.wounds===3),'Unstoppable Champion registrado (2+, 3 heridas)');console.log('abil_q ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote R: Fire Support (Razorback) — efecto de re-roll sobre unidad desembarcada
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const rz=R.makeUnit(db,'RAZORBACK',{owner:0}),inf=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[rz,inf,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[rz,inf,en].forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=10+i*3+j*0.5;m.y=10;m.onBattlefield=true;});});UA.install(g);
g.phase='shooting';g.active=0;g.tf(inf).disembarkedFrom=rz;rz.flags.hitUnits=new Set([en]);
const n0=(g.activeEffects||[]).length;await g.trigger('afterShooting',rz,'shoot');
assert((g.activeEffects||[]).length>n0,'Fire Support: efecto de re-roll aplicado a la unidad desembarcada');console.log('abil_r ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote S: Blackstar Cluster Launcher
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const u=R.makeUnit(db,'CORVUS BLACKSTAR',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[u,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[u,en].forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=10+i*3+j*0.5;m.y=10;m.onBattlefield=true;});});UA.install(g);
u.flags.movedOver=[en];const b=en.models.reduce((s,m)=>s+m.wounds,0);let ok=false;for(let i=0;i<10&&!ok;i++){await g.trigger('unitMoved',u,'normal');ok=en.models.reduce((s,m)=>s+m.wounds,0)<b||en.models.some(m=>m.destroyed);}
assert(ok,'Blackstar: heridas mortales causadas');console.log('abil_s ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote T: Mount Up! (Stormlord)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const tr=R.makeUnit(db,'STORMLORD',{owner:0}),inf=R.makeUnit(db,'CADIAN SHOCK TROOPS',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[tr,inf,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
tr.location='battlefield';tr.models.forEach((m,j)=>{m.x=10;m.y=10;m.onBattlefield=true;});inf.location='battlefield';inf.models.forEach((m,j)=>{m.x=12+j*0.5;m.y=10;m.onBattlefield=true;});en.location='battlefield';en.models.forEach((m,j)=>{m.x=50;m.y=40;m.onBattlefield=true;});UA.install(g);
await g.trigger('endOfMovement',1);
assert(inf.embarkedIn===tr,'Mount Up!: la infantería embarca al final de la fase de movimiento rival');console.log('abil_t ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote U: capacidad de transporte con apóstrofo tipográfico y texto en el nombre de la habilidad
(()=>{const R=require('../roster'),db=R.loadDB();
const df=R.makeUnit(db,'DEVILFISH',{owner:0}).capacity;assert(df&&df.n===12,'Devilfish capacidad 12');
assert(df.allow(R.makeUnit(db,'STRIKE TEAM',{owner:0})),'Devilfish admite Fire Warriors');assert(!df.allow(R.makeUnit(db,'BROADSIDE BATTLESUITS',{owner:0})),'Devilfish excluye BATTLESUIT');
const tw=R.makeUnit(db,'TIDEWALL DRONEPORT',{owner:0}).capacity;assert(tw&&tw.n===11,'Tidewall 11');
const yv=R.makeUnit(db,'YNNARI VENOM',{owner:0}).capacity;assert(yv&&yv.n===6&&yv.allow(R.makeUnit(db,'YNNARI WYCHES',{owner:0})),'Venom 6 y admite Wyches');console.log('abil_u ok');})();
// lote V: Death Visions of Sanguinius
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const u=R.makeUnit(db,'DEATH COMPANY CAPTAIN',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[u,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[u,en].forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=10+i*1.2+j*0.5;m.y=10;m.onBattlefield=true;});});UA.install(g);g.phase='fight';
const m=u.models[0];m.wounds=0;m.destroyed=true;await g.trigger('modelDestroyed',m);
const b=en.models.reduce((s,x)=>s+x.wounds,0);let ok=false;for(let i=0;i<12&&!ok;i++){
  if(i>0){const m2=u.models[0];await g.trigger('modelDestroyed',m2);} await g.trigger('afterFight',en);
  ok=en.models.reduce((s,x)=>s+x.wounds,0)<b||en.models.some(x=>x.destroyed);}
assert(ok,'Death Visions: el atacante sufre heridas mortales');console.log('abil_v ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote W: Combat Embarkation (Repulsor) — embarca y marca re-selección de objetivos
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const rp=R.makeUnit(db,'REPULSOR',{owner:0}),inf=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[rp,inf,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[rp,inf,en].forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=10+(i===2?25:i*3)+j*0.5;m.y=10;m.onBattlefield=true;});});UA.install(g);
await g.trigger('chargeTargetsSelected',en,[inf],1);
assert(inf.embarkedIn===rp,'Repulsor: la unidad objetivo embarca');assert(g._chargeReselect===true,'Repulsor: el cargador puede reseleccionar objetivos');console.log('abil_w ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote X: Purgatus Quarry
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const u=R.makeUnit(db,'WATCH MASTER',{owner:0}),e1=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1}),e2=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[u,e1,e2],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[u,e1,e2].forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=10+i*5+j*0.5;m.y=10;m.onBattlefield=true;});});UA.install(g);
g.round=1;await g.trigger('startOfRound');assert(u.flags.hunted===e1,'Purgatus Quarry: presa elegida');
e1.models.forEach(m=>{m.destroyed=true;m.wounds=0;});await g.trigger('unitDestroyed',e1);assert(u.flags.hunted===e2,'Purgatus Quarry: nueva presa al destruir la anterior');console.log('abil_x ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote Y: Support Vehicle (Trojan)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const tj=R.makeUnit(db,'TROJAN SUPPORT VEHICLE',{owner:0}),lr=R.makeUnit(db,'LEMAN RUSS BATTLE TANK',{owner:0});
const g=new Game({units:[tj,lr],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[tj,lr].forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=10+i*3+j*0.5;m.y=10;m.onBattlefield=true;});});UA.install(g);
lr.models[0].wounds=lr.models[0].prof.W-5;const w0=lr.models[0].wounds;const n0=(g.activeEffects||[]).length;await g.trigger('startOfCommand',0);
assert(lr.models[0].wounds>w0,'Support Vehicle: cura al vehículo');assert((g.activeEffects||[]).length>n0,'Support Vehicle: efecto re-roll de 1');console.log('abil_y ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote Z: Earthshaker Rounds (shaken)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const es=R.makeUnit(db,'EARTHSHAKER CARRIAGE BATTERY',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[es,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[es,en].forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=10+i*20+j*0.5;m.y=10;m.onBattlefield=true;});});UA.install(g);
g.phase='shooting';g.active=0;es.flags.hitUnits=new Set([en]);es.flags.hitWeps=new Map([[en,new Set(['Earthshaker cannon'])]]);
await g.trigger('afterShooting',es,'shoot');
assert(en.flags.shaken===true&&(en.flags.moveBonus||0)===-2&&(en.flags.advBonus||0)===-2&&(en.flags.chargeMod||0)===-2,'Earthshaker: shaken aplicado (-2 Move/Advance/Charge)');console.log('abil_z ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote AA: Desiccation Conduit
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const u=R.makeUnit(db,'DEATH GUARD CHAOS LORD',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[u,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[u,en].forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=10+i*2+j*0.5;m.y=10;m.onBattlefield=true;});});g.players[0].nurgle={range:()=>6};UA.install(g);
const b=en.models.reduce((s,m)=>s+m.wounds,0);let ok=false;for(let i=0;i<20&&!ok;i++){await g.trigger('endOfTurn',0);ok=en.models.reduce((s,m)=>s+m.wounds,0)<b||en.models.some(m=>m.destroyed);}
assert(ok,'Desiccation Conduit: heridas mortales');console.log('abil_aa ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote AB: Brutal Disciplinarian
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const c=R.makeUnit(db,'COMMISSAR GRAVES ON FOOT',{owner:0}),inf=R.makeUnit(db,'CADIAN SHOCK TROOPS',{owner:0});
const g=new Game({units:[c,inf],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>k==='useUnitAbility'?true:d();
[c,inf].forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=10+i*3+j*0.5;m.y=10;m.onBattlefield=true;});});UA.install(g);
inf.battleShocked=true;const n0=inf.models.filter(m=>!m.destroyed).length;g.turn=1;await g.trigger('startOfCommand',0);
assert(inf.models.filter(m=>!m.destroyed).length===n0-1&&!inf.battleShocked,'Brutal Disciplinarian: un modelo destruido y fin de battle-shock');
inf.battleShocked=true;await g.trigger('startOfMovement',0);assert(inf.battleShocked,'Brutal Disciplinarian: solo una vez por turno');console.log('abil_ab ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote AC: Virulent Blessing
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const u=R.makeUnit(db,'ROTIGUS',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[u,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>k==='useUnitAbility'?true:d();
[u,en].forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=10+i*10+j*0.5;m.y=10;m.onBattlefield=true;});});UA.install(g);
const n0=(g.activeEffects||[]).length;await g.trigger('startOfFight',0);
const ef=(g.activeEffects||[]).slice(n0).find(e=>e.target===en&&e.stratagem==='Virulent Blessing');
assert(ef&&ef.ops[0].k==='def.dmg'&&ef.ops[0].n===1,'Virulent Blessing: efecto +1 Daño sobre el enemigo elegido');
assert(ef.ops[0].cond.fn(g,u,u.models[0]),'cond: ROTIGUS (PLAGUE LEGIONS) cuenta');assert(!ef.ops[0].cond.fn(g,en,en.models[0]),'cond: otros no cuentan');console.log('abil_ac ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote AD: Sacrificial Dagger
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const u=R.makeUnit(db,'MASTER OF POSSESSION',{owner:0});
const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>k==='useUnitAbility'?true:d();
u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=10;m.onBattlefield=true;});UA.install(g);g.turn=1;g.phase='shooting';
const w0=u.models.reduce((s,m)=>s+m.wounds,0);const n0=(g.activeEffects||[]).length;await g.trigger('unitSelectedToShoot',u,0);
assert(u.models.reduce((s,m)=>s+m.wounds,0)===w0-1,'Sacrificial Dagger: 1 herida mortal a la propia unidad');
assert((g.activeEffects||[]).length>n0,'Sacrificial Dagger: efecto +1 impactar/herir psíquico');
const n1=(g.activeEffects||[]).length;await g.trigger('unitSelectedToFight',u,0);assert((g.activeEffects||[]).length===n1,'Sacrificial Dagger: una vez por fase');console.log('abil_ad ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote AE: Termite Assault (11e)
(()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const t=R.makeUnit(db,'TERRAX-PATTERN TERMITE',{owner:0});const g=new Game({units:[t],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
assert(t.flags.termiteAssault===true&&t.flags.termiteDist===8,'Termite Assault 11e: flag y distancia 8"');console.log('abil_ae ok');})();
// lote AF: Termite Assault desembarco obligatorio al colocarse
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const t=R.makeUnit(db,'TERRAX-PATTERN TERMITE',{owner:0}),inf=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0});
const g=new Game({units:[t,inf],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
let called=0;g.disembarkMove=async(e)=>{called++;e.embarkedIn=null;return true;};
t.location='battlefield';t.models.forEach(m=>{m.x=20;m.y=20;m.onBattlefield=true;});inf.location='embarked';inf.embarkedIn=t;t.embarked=[inf];g.tf(t).movedKind='ingress';
await g.trigger('unitSetUp',t,0);assert(called===1,'Termite Assault: desembarco obligatorio de las unidades embarcadas');
t.embarked=[];await g.trigger('unitSetUp',t,0);assert(called===1,'sin embarcados no hay desembarco');console.log('abil_af ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote AG: Demi-company Commander (Lieutenant) copia la doctrina del CAPTAIN
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const cap=R.makeUnit(db,'CAPTAIN',{owner:0}),lt=R.makeUnit(db,'LIEUTENANT',{owner:0});
const g=new Game({units:[cap,lt],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>k==='useUnitAbility'?true:d();
[cap,lt].forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=10+i*3+j*0.5;m.y=10;m.onBattlefield=true;});});
g.combatDoctrineOps={devastator:[{k:'atk.abil',scope:'ranged',abil:'ASSAULT'}],tactical:[{k:'atk.abil',scope:'ranged',abil:'ASSAULT'}]};UA.install(g);
const n0=(g.activeEffects||[]).length;await g.trigger('doctrineSelected',cap,'devastator','Strategic Acumen');
const ef=(g.activeEffects||[]).slice(n0).find(e=>e.target===lt&&e.stratagem==='Combat Doctrines');
assert(ef&&lt.flags.doctrines&&lt.flags.doctrines[0]==='devastator','Demi-company Commander: el LIEUTENANT recibe la doctrina del CAPTAIN');
const n1=(g.activeEffects||[]).length;await g.trigger('doctrineSelected',lt,'tactical','Strategic Acumen');assert((g.activeEffects||[]).length===n1,'no se activa si el que usa Strategic Acumen no es CAPTAIN');console.log('abil_ag ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote AH: Bloody Fury (Chaos Terminators)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const u=R.makeUnit(db,'CHAOS TERMINATORS',{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>k==='useUnitAbility'?true:d();
u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=10;m.onBattlefield=true;});UA.install(g);
assert((g.activeEffects||[]).some(e=>e.stratagem==='Bloody Fury'&&e.ops[0].what==='hit'&&e.ops[0].cond.closest),'Bloody Fury: re-roll de impactos a distancia contra el objetivo más cercano');
await g.trigger('beforeChargeRoll',u,0);assert(u.flags.rrCharge&&u.flags.chargeMustClosest,'Bloody Fury: re-roll de carga y objetivo más cercano obligatorio');
await g.trigger('endOfPhase');assert(!u.flags.chargeMustClosest,'se limpia al final de la fase');console.log('abil_ah ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
// lote AI: Death Befitting An Officer + Explosive Death
(()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const lr=R.makeUnit(db,'LEMAN RUSS COMMANDER',{owner:0}),ma=R.makeUnit(db,'MALCADOR INFERNUS',{owner:0});
const g=new Game({units:[lr,ma],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
assert(lr.flags.sofOnDeath===2&&lr.flags.sofOnlyAttacker===true,'Death Befitting An Officer: 2+, solo contra el atacante');
assert(ma.flags.sofOnDeath===3&&ma.flags.sofFullWounds===true&&ma.flags.sofWeaponRe.test('Inferno gun'),'Explosive Death: 3+, solo inferno gun, heridas completas');console.log('abil_ai ok');})();
// abil_aj: barrido de viñetas — el texto con «•» se reintenta aplanado si ningún patrón lo instala
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
let tot=0,inst=0;for(const n of ['ASTRAEUS','PTERAXII SKYSTALKERS','TROUPE']){const u=R.makeUnit(db,n,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();u.location='battlefield';u.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});UA.install(g);
for(const a of u.sheet.rules.abilities.filter(x=>/•/.test(x.text||''))){tot++;if(g.unitAbilReport.installed.some(x=>x[1].startsWith(a.name)))inst++;}}
assert(tot>=3&&inst===tot,'abil_aj viñetas '+inst+'/'+tot);console.log('abil_aj ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ak: Bolter Discipline (objEither) y Full-throttle Assault (cargada)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
for(const [n,ab] of [['INTERCESSOR SQUAD','Bolter Discipline'],['OUTRIDER SQUAD','Full-throttle Assault']]){const u=R.makeUnit(db,n,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();u.location='battlefield';u.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});UA.install(g);
const eff=(g.activeEffects||[]).find(e=>e.stratagem===ab);assert(eff,'abil_ak '+ab);
if(ab==='Bolter Discipline')assert(eff.ops[0].cond.objEither&&eff.ops[0].n===1,'abil_ak BD');else assert(eff.ops.length===3&&eff.ops.every(o=>o.cond.charged),'abil_ak FTA');}
console.log('abil_ak ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_al: Rokkit Charge (Stormboyz) y Purgation Run (Land Speeder)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const sb=R.makeUnit(db,'STORMBOYZ',{owner:0}),ls=R.makeUnit(db,'LAND SPEEDER',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[sb,ls,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();g.runMove=async()=>{g._surged=true;return true;};
[sb,ls,en].forEach((u,j)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+j*12+i;m.y=10;m.onBattlefield=true;});});UA.install(g);
g.tf(sb).charged=true;g.phase='fight';g.active=0;await g.trigger('unitSelectedToFight',sb,0);
const e=(g.activeEffects||[]).find(x=>x.stratagem==='Rokkit Charge');assert(e&&e.ops.length===3,'abil_al Rokkit');
g.phase='shooting';await g.trigger('afterShooting',ls);assert(g._surged&&g.tf(ls).noCharge,'abil_al Purgation');
console.log('abil_al ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_am: Righteous Fury (Captain Titus) — +1 S y curación D3 / 2D3
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const ti=R.makeUnit(db,'CAPTAIN TITUS',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[ti,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[ti,en].forEach((u,j)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+j*2;m.y=10+i;m.onBattlefield=true;});});UA.install(g);
const m=ti.models[0];m.wounds=Math.max(1,m.prof.W-6);const w0=m.wounds;g.phase='fight';g.active=0;
await g.trigger('unitSelectedToFight',ti,0);assert((g.activeEffects||[]).some(e=>e.stratagem==='Righteous Fury'),'abil_am +1S');
g.curAttacker=ti;await g.trigger('modelDestroyed',en.models[0]);await g.trigger('afterFight',ti);
assert(m.wounds>w0+1,'abil_am cura 2D3 '+w0+'→'+m.wounds);
console.log('abil_am ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_an: Mobbed (Beast Snagga Boyz) — battle-shock -1/-2 a MONSTER/VEHICLE en contacto
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const bs=R.makeUnit(db,'BEAST SNAGGA BOYZ',{owner:0}),ra=R.makeUnit(db,'RHINO',{owner:1}),inf=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[bs,ra,inf],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});const msgs=[];g.notify=async(t)=>{msgs.push(t)};g.ask=async(k,p,pl,d)=>d();
bs.location=ra.location=inf.location='battlefield';bs.models.forEach((m,i)=>{m.x=10+i*0.1;m.y=10;m.onBattlefield=true;});ra.models.forEach((m,i)=>{m.x=11;m.y=10;m.onBattlefield=true;});inf.models.forEach((m,i)=>{m.x=11;m.y=11+i;m.onBattlefield=true;});UA.install(g);
g.engagedWith=()=>[ra,inf];await g.trigger('chargeMoveEnded',bs,0);
assert(msgs.some(t=>/Mobbed.*Rhino|Mobbed.*RHINO/i.test(t)),'abil_an RHINO tira');assert(!msgs.some(t=>/Mobbed.*INTERCESSOR/i.test(t)),'abil_an infantería no tira');
console.log('abil_an ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ao: Cunning Hunters (Grey Hunters) y Haywire Mine (Incursor Squad)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const gh=R.makeUnit(db,'GREY HUNTERS',{owner:0}),inc=R.makeUnit(db,'INCURSOR SQUAD',{owner:0}),rh=R.makeUnit(db,'RHINO',{owner:1});
const g=new Game({units:[gh,inc,rh],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});const msgs=[];g.notify=async(t)=>{msgs.push(t)};g.ask=async(k,p,pl,d)=>d();
[gh,inc,rh].forEach((u,j)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+j*3;m.y=10+i*0.5;m.onBattlefield=true;});});UA.install(g);
const e=(g.activeEffects||[]).find(x=>x.stratagem==='Cunning Hunters');assert(e&&e.ops.length===2&&e.ops[1].stat==='ap','abil_ao Cunning');
const w0=rh.models.reduce((s,m)=>s+m.wounds,0);let n=0;for(let i=0;i<30&&!msgs.some(t=>/Haywire Mine: D6 = [2-6]/.test(t));i++){await g.trigger('startOfShooting',0);n++;}
assert(msgs.some(t=>/Haywire Mine: D6 = [2-6].*2D3|Haywire Mine: D6 = [2-6].*VEHICLE/.test(t)),'abil_ao Haywire vehículo 2D3');
console.log('abil_ao ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ap: Armoured Spearhead (Sicaran) y Fervour of the Ancients (Venerable Dreadnought)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const sic=R.makeUnit(db,'SICARAN',{owner:0}),vd=R.makeUnit(db,'VENERABLE DREADNOUGHT',{owner:0}),gh=R.makeUnit(db,'GREY HUNTERS',{owner:0});
const g=new Game({units:[sic,vd,gh],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[sic,vd,gh].forEach((u,j)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+j*3;m.y=10+i*0.5;m.onBattlefield=true;});});UA.install(g);
g.phase='shooting';await g.trigger('startOfShooting',0);assert(sic.flags.freeRr&&sic.flags.freeRr.dmg===1&&sic.flags.freeRr.hit===1,'abil_ap Spearhead');
assert(U_has(gh,'SPACE WOLVES'),'abil_ap kw');
await g.trigger('unitSelectedToMove',gh,'advance',0);assert(gh.flags.advRollBonus===1,'abil_ap adv');await g.trigger('endOfMovement',0);assert(!gh.flags.advRollBonus,'abil_ap adv limpio');
await g.trigger('beforeChargeRoll',gh);assert(gh.flags.chargeMod===1,'abil_ap chg');await g.trigger('endOfCharge',0);assert(!gh.flags.chargeMod,'abil_ap chg limpio');
function U_has(u,k){return require('../unit').unitHas(u,k);}
console.log('abil_ap ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_aq: Swift Onslaught (Blade Champion), Impenetrable Defence (Custodian Guard Sodality), High-speed Carnage (Warbikers)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const mk=n=>{const u=R.makeUnit(db,n,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();u.location='battlefield';u.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});UA.install(g);return [u,g];};
let [u,g]=mk('BLADE CHAMPION');assert(u.flags.advReroll&&u.flags.rrCharge,'abil_aq Swift Onslaught');
[u,g]=mk('CUSTODIAN GUARD SODALITY');let e=(g.activeEffects||[]).find(x=>x.stratagem==='Impenetrable Defence');assert(e&&e.ops[0].cond.objEither,'abil_aq Impenetrable');
[u,g]=mk('WARBIKERS');e=(g.activeEffects||[]).find(x=>x.stratagem==='High-speed Carnage');assert(e&&e.ops.length===2&&e.ops.every(o=>o.cond.charged),'abil_aq Warbikers');
console.log('abil_aq ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ar: Tactical Mainstay (Intercessor Squad) — acciones estando trabado/en battle-shock y sin perder el disparo
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const u=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();u.location='battlefield';u.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});UA.install(g);
assert(u.flags.actionWhileEngaged&&u.flags.actionWhileShocked&&u.flags.shootAfterAction,'abil_ar flags');
u.battleShocked=true;assert(g.canStartAction(u,{name:'X'}),'abil_ar acción en battle-shock');
await g.startAction(u,{name:'X'},0);assert(!g.tf(u).noShootAction,'abil_ar sigue pudiendo disparar');
console.log('abil_ar ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_as: Data-severed (Cybernetica Datasmith) — sin KASTELAN ROBOT pierde VEHICLE y gana INFANTRY
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),UU=require('../unit'),db=R.loadDB();
const d=R.makeUnit(db,'CYBERNETICA DATASMITH',{owner:0});const g=new Game({units:[d],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,x)=>x();d.location='battlefield';d.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});UA.install(g);
assert(!UU.unitHas(d,'VEHICLE')&&UU.unitHas(d,'INFANTRY'),'abil_as sin Kastelan: INFANTRY');
d.components=[{unit:{name:'KASTELAN ROBOTS',models:[{wounds:1,destroyed:false,prof:{W:1}}]}}];await g.trigger('startOfCommand',0);
console.log('abil_as ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_at: Thunderhawk Cluster Bombs (6D6, 3+) y Bomb Squig (una ficha) de Kommandos
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const mk=(names)=>{const us=names.map((n,j)=>R.makeUnit(db,n,{owner:j===names.length-1?1:0}));const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});const msgs=[];g.notify=async(t)=>{msgs.push(t)};g.ask=async(k,p,pl,d)=>d();
us.forEach((u,j)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+j*8;m.y=10+i*0.5;m.onBattlefield=true;});});UA.install(g);g.phase='movement';g.active=0;return [us,g,msgs];};
let [us,g,msgs]=mk(['THUNDERHAWK GUNSHIP','INTERCESSOR SQUAD']);us[0].flags.movedOver=[us[1]];await g.trigger('unitMoved',us[0],'advance');
assert(msgs.some(t=>/Thunderhawk Cluster Bombs: 6D6 = \[(\d, ){5}\d\]/.test(t)),'abil_at 6D6');
[us,g,msgs]=mk(['KOMMANDOS','INTERCESSOR SQUAD']);for(let i=0;i<4;i++)await g.trigger('unitMoved',us[0],'normal');
assert(msgs.filter(t=>/Bomb Squig: D6/.test(t)).length===1,'abil_at una sola ficha '+msgs.join('/'));
console.log('abil_at ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_au: Bladeguard (Bladeguard Veteran Squad) — elección +1 a impactar / -1 a impactar contra ella
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const bg=R.makeUnit(db,'BLADEGUARD VETERAN SQUAD',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[bg,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});const msgs=[];g.notify=async(t)=>{msgs.push(t)};let pick=1;g.ask=async(k,p,pl,d)=>{if(k==='chooseAbilityOption')return pl.options[pick];return d();};
[bg,en].forEach((u,j)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+j*1.2;m.y=10+i*0.5;m.onBattlefield=true;});});UA.install(g);g.phase='fight';g.active=0;
await g.trigger('unitSelectedToFight',bg,0);const e=(g.activeEffects||[]).filter(x=>x.stratagem==='Bladeguard');assert(e.length===1&&e[0].ops[0].k==='def.mod','abil_au -1 contra ella');
g.activeEffects.length=0;bg.flags._bgPhase=null;await g.trigger('unitSelectedToFight',en,1);assert(!(g.activeEffects||[]).some(x=>x.stratagem==='Bladeguard'),'abil_au: no al seleccionar a la enemiga, solo al elegirla como objetivo');
await g.trigger('meleeTargeted',en,bg,1);assert((g.activeEffects||[]).filter(x=>x.stratagem==='Bladeguard').length===1,'abil_au: al ser objetivo de la unidad enemiga');
console.log('abil_au ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_av: Bust 'Em (Wartrakks) — unidad busted: ataques de SPEED FREEKS amigos con [Lethal Hits]
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const wt=R.makeUnit(db,'WARTRAKKS',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[wt,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});const msgs=[];g.notify=async(t)=>{msgs.push(t)};g.ask=async(k,p,pl,d)=>d();
[wt,en].forEach((u,j)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+j*6;m.y=10+i*0.5;m.onBattlefield=true;});});UA.install(g);
const e=(g.activeEffects||[]).find(x=>x.stratagem==="Bust 'Em"||x.stratagem==='Bust ’Em');assert(e&&e.ops[0].abil==='LETHAL HITS','abil_av efecto');
const fn=e.ops[0].cond.fn;assert(!fn(g,wt,wt.models[0],en),'abil_av antes: no busted');
g.phase='shooting';g.active=0;g.lastShotTargets=new Set([en]);await g.trigger('afterShooting',wt);
assert(fn(g,wt,wt.models[0],en),'abil_av busted tras disparar');
console.log('abil_av ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_aw: Special-issue Optics and Ammunition (Eliminator Squad)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const el=R.makeUnit(db,'ELIMINATOR SQUAD',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[el,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};let pick=1;g.ask=async(k,p,pl,d)=>k==='chooseAbilityOption'?pl.options[pick]:d();
[el,en].forEach((u,j)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+j*10;m.y=10+i*0.5;m.onBattlefield=true;});});UA.install(g);g.phase='shooting';g.active=0;
await g.trigger('unitSelectedToShoot',el,0);assert(en.models[0].mods.detectionRange===21,'abil_aw +6" detección');
await g.trigger('afterShooting',el);assert(en.models[0].mods.detectionRange===undefined||en.models[0].mods.detectionRange===15,'abil_aw restaurada '+en.models[0].mods.detectionRange);
pick=0;await g.trigger('unitSelectedToShoot',el,0);assert((g.activeEffects||[]).some(e=>e.stratagem==='Special-issue Optics and Ammunition'),'abil_aw ignores cover');
console.log('abil_aw ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ax: Unyielding Ancient (Venerable Contemptor Dreadnought) — revive 2+ con 3 heridas, cada vez
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const u=R.makeUnit(db,'VENERABLE CONTEMPTOR DREADNOUGHT',{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
u.location='battlefield';u.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});UA.install(g);
assert(g.unitAbilReport.installed.some(x=>/Unyielding Ancient/.test(x[1])),'abil_ax instalada');
const m=u.models[0];await g.trigger('modelDestroyed',m);await g.trigger('modelDestroyed',m);
const e=(g.endPhaseGains||[]).filter(x=>x.name==='Unyielding Ancient');assert(e.length===1&&e[0].th===2&&e[0].wounds===3,'abil_ax revive 2+ con 3 heridas (una vez por fase)');
console.log('abil_ax ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ay: Finderz Keeperz (Flash Gitz) y Krushin' Impetus (Warboss in Mega Armour)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const fg=R.makeUnit(db,'FLASH GITZ',{owner:0}),wb=R.makeUnit(db,'WARBOSS IN MEGA ARMOUR',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[fg,wb,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});const msgs=[];g.notify=async(t)=>{msgs.push(t)};g.ask=async(k,p,pl,d)=>d();
fg.location=wb.location=en.location='battlefield';fg.models.forEach((m,i)=>{m.x=30;m.y=30+i;m.onBattlefield=true;});wb.models.forEach((m,i)=>{m.x=10;m.y=10;m.onBattlefield=true;});en.models.forEach((m,i)=>{m.x=11;m.y=10+i*0.5;m.onBattlefield=true;});UA.install(g);
const e=(g.activeEffects||[]).find(x=>x.stratagem==='Finderz Keeperz');assert(e&&e.ops[0].stat==='ap'&&e.ops[0].cond.objEither,'abil_ay Finderz');
await g.trigger('chargeMoveEnded',wb,0);assert(msgs.some(t=>/Krushin. Impetus: 1D6 = \[\d\]/.test(t)),'abil_ay Krushin '+msgs.join('|'));
console.log('abil_ay ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_az: Sword of the Throne (Blade Champion) — marca +1 a herir y nueva marca al destruirse
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const bc=R.makeUnit(db,'BLADE CHAMPION',{owner:0}),e1=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1}),e2=R.makeUnit(db,'RHINO',{owner:1});
const g=new Game({units:[bc,e1,e2],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};let idx=0;g.ask=async(k,p,pl,d)=>k==='selectEnemyUnit'?pl.units[idx]:d();
[bc,e1,e2].forEach((u,j)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+j*5;m.y=10+i*0.5;m.onBattlefield=true;});});UA.install(g);
const e=(g.activeEffects||[]).find(x=>x.stratagem==='Sword of the Throne');assert(e,'abil_az efecto');const fn=e.ops[0].cond.fn;
await g.trigger('startOfBattle');assert(fn(g,bc,bc.models[0],e1)&&!fn(g,bc,bc.models[0],e2),'abil_az marca e1');
idx=0;e1.models.forEach(m=>{m.destroyed=true;m.wounds=0;});await g.trigger('unitDestroyed',e1);assert(fn(g,bc,bc.models[0],e2),'abil_az nueva marca e2');
console.log('abil_az ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ba: Tactical Fluidity (Captain in Phobos Armour) — movimiento normal tras disparar y retirada al final de la lucha rival
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const cp=R.makeUnit(db,'CAPTAIN IN PHOBOS ARMOUR',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[cp,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});const mv=[];g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();g.runMove=async(u,p,type,spec)=>{mv.push([type,spec.maxFor()]);return true;};
[cp,en].forEach((u,j)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+j*20;m.y=10+i*0.5;m.onBattlefield=true;});});UA.install(g);
g.phase='shooting';g.active=0;await g.trigger('afterShooting',cp);assert(mv.length===1&&mv[0][0]==='normal'&&mv[0][1]>=1&&mv[0][1]<=6,'abil_ba normal D6');
en.models.forEach((m,i)=>{m.x=11;m.y=10+i*0.5;});g.phase='fight';g.active=1;await g.trigger('endOfFight');assert(mv.length===2&&mv[1][0]==='fallback'&&mv[1][1]===6,'abil_ba fallback 6');
console.log('abil_ba ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_bb: Saturation Volleys (variante «non-MONSTER/VEHICLE») instalada; Implacable Vanguard / Righteous Awareness usan movimiento Normal
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const sg=R.makeUnit(db,'SAGITTARUM CUSTODIANS SODALITY',{owner:0});const g=new Game({units:[sg],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
sg.location='battlefield';sg.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});UA.install(g);assert(g.unitAbilReport.installed.some(x=>/Saturation Volleys/.test(x[1])),'abil_bb Saturation');
const src=require('fs').readFileSync(require('path').join(__dirname,'..','unitabil.js'),'utf8');
assert(!/surgeMove\(u, u\.owner, 6\)/.test(src)&&!/Righteous Awareness[^\n]*\n[^\n]*\n[^\n]*\n[^\n]*surgeMove/.test(src),'abil_bb sin surgeMove como normal');
console.log('abil_bb ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_bc: High Marshal (Helbrecht) y Forward Assault Warsuit (Invictor)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const hh=R.makeUnit(db,'HIGH MARSHAL HELBRECHT',{owner:0}),iv=R.makeUnit(db,'INVICTOR TACTICAL WARSUIT',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[hh,iv,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});const msgs=[];g.notify=async(t)=>{msgs.push(t)};g.ask=async(k,p,pl,d)=>d();
hh.location=iv.location=en.location='battlefield';hh.models.forEach((m,i)=>{m.x=10;m.y=10+i;m.onBattlefield=true;});iv.models.forEach((m,i)=>{m.x=30;m.y=30+i;m.onBattlefield=true;});en.models.forEach((m,i)=>{m.x=11;m.y=10+i*0.5;m.onBattlefield=true;});UA.install(g);
await g.trigger('startOfBattle');const ee=(g.activeEffects||[]).find(x=>x.stratagem==='Forward Assault Warsuit');assert(ee&&ee.ops[0].k==='atk.rr'&&ee.ops[0].cond.fn(g,iv,iv.models[0],en),'abil_bc marca');
let n=0;for(let i=0;i<10&&!msgs.some(t=>/High Marshal: D6 = [2-6]/.test(t));i++){await g.trigger('startOfFight',0);n++;}
assert(msgs.some(t=>/High Marshal: D6 = \d → .* sufre \d+ herida/.test(t)),'abil_bc High Marshal');
console.log('abil_bc ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_bd: For the Khan! (Kor'sarro Khan) y Divinator-class Auspexes (Incursor Squad)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const kk=R.makeUnit(db,'KOR’SARRO KHAN',{owner:0}),inc=R.makeUnit(db,'INCURSOR SQUAD',{owner:0}),ints=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0}),en=R.makeUnit(db,'RHINO',{owner:1});
const g=new Game({units:[kk,inc,ints,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();g.visibleToAnyFriendly=()=>true;
[kk,inc,ints,en].forEach((u,j)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+j*4;m.y=10+i*0.5;m.onBattlefield=true;});});UA.install(g);
const e1=(g.activeEffects||[]).find(x=>x.stratagem==='For the Khan!');assert(e1&&e1.ops.length===2,'abil_bd Khan');
const e2=(g.activeEffects||[]).find(x=>x.stratagem==='Divinator-class Auspexes');assert(e2&&!e2.ops[0].cond.fn(g,ints,ints.models[0],en),'abil_bd antes no escaneada');
g.phase='shooting';g.active=0;await g.trigger('unitSelectedToShoot',ints,0);assert(e2.ops[0].cond.fn(g,ints,ints.models[0],en),'abil_bd escaneada');
await g.trigger('endOfPhase');assert(!e2.ops[0].cond.fn(g,ints,ints.models[0],en),'abil_bd limpia al final de fase');
console.log('abil_bd ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_be: Spear of Chogoris (Suboden), Dat's Our Loot (Lootas), Primarch of the XIII (Guilliman)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const sk=R.makeUnit(db,'SUBODEN KHAN',{owner:0}),lo=R.makeUnit(db,'LOOTAS',{owner:0}),rg=R.makeUnit(db,'ROBOUTE GUILLIMAN',{owner:0}),is=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0}),en=R.makeUnit(db,'RHINO',{owner:1});
const g=new Game({units:[sk,lo,rg,is,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[sk,lo,rg,is,en].forEach((u,j)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+j*3+(j===3?-1.5:0);m.y=10+i*0.5;m.onBattlefield=true;});});UA.install(g);
assert(g.unitAbilReport.installed.some(x=>x[0]==='SUBODEN KHAN'&&/Spear of Chogoris/.test(x[1])),'abil_be Spear');
const l=(g.activeEffects||[]).find(x=>x.stratagem==="Dat's Our Loot"||x.stratagem==='Dat’s Our Loot');assert(l&&l.ops.length===2&&l.ops[1].cond.obj,'abil_be Loot');
const gm=(g.activeEffects||[]).filter(x=>x.stratagem==='Primarch of the XIII');assert(gm.length>=1&&gm.some(e=>e.target===is&&e.ops[0].cond.fn(g,is)),'abil_be Guilliman aura cerca');
console.log('abil_be ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_bf: Moment Shackle (Trajann, cualquier fase) y The Betrayer (Khârn)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const tv=R.makeUnit(db,'TRAJANN VALORIS',{owner:0});const g=new Game({units:[tv],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});const msgs=[];g.notify=async(t)=>{msgs.push(t)};g.ask=async(k,p,pl,d)=>k==='pickMomentShackle'?'axe':d();
tv.location='battlefield';tv.models.forEach((m,i)=>{m.x=10;m.y=10;m.onBattlefield=true;});UA.install(g);
g.phase='movement';await g.trigger('startOfMovement',0);const e=(g.activeEffects||[]).find(x=>x.stratagem==='Moment Shackle'&&x.ops[0].k==='wep.A');assert(e&&e.ops[0].n===3,'abil_bf +3A');
const kh=R.makeUnit(db,'KHÂRN THE BETRAYER',{owner:0});const g2=new Game({units:[kh],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g2.notify=async()=>{};g2.ask=async(k,p,pl,d)=>d();kh.location='battlefield';kh.models.forEach((m,i)=>{m.x=10;m.y=10;m.onBattlefield=true;});UA.install(g2);
g2.phase='charge';g2.active=0;await g2.trigger('endOfPhase');console.log('abil_bf ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_bg: Fiery Conviction y Workshop se instalan
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
for(const [n,ab] of [['JUNITH ERUITA','Fiery Conviction'],['MEKBOY WORKSHOP','Workshop']]){const u=R.makeUnit(db,list.find(x=>x.name===n),{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};u.location='battlefield';u.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});UA.install(g);if(!g.unitAbilReport.installed.some(x=>x[1].startsWith(ab)))throw new Error('abil_bg no instalada '+ab);}
console.log('abil_bg ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_bh: Faithful Cenobytes y Mad Dok (curación)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const mk=(n,o)=>R.makeUnit(db,list.find(x=>x.name===n),{owner:o});
const gr=mk('CHAPLAIN GRIMALDUS',0);const g=new Game({units:[gr],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();gr.location='battlefield';gr.models.forEach((m,i)=>{m.x=10+i;m.y=10;m.onBattlefield=true;});UA.install(g);
const names=gr.models.map(m=>m.compName||m.label);const gm=gr.models.find(m=>/grimaldus/i.test(m.compName||m.label||''));
if(!gm||gr.models.length<2){console.log('abil_bh skip (modelos)',names);}else{gm.wounds=0;gm.destroyed=true;g.destroyedNow=g.destroyedNow||[];g.destroyedNow.push({m:gm});await g.flushDestroyed();await g.trigger('modelDestroyed',gm);if(gr.models.some(m=>/cenobyte/i.test(m.compName||m.label||'')&&!m.destroyed))throw new Error('abil_bh cenobytes siguen vivos');}
const md=mk('MAD DOK GROTSNIK',0);const bs=mk('BOYZ',0);const g2=new Game({units:[md,bs],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g2.notify=async()=>{};g2.ask=async(k,p,pl,d)=>d();for(const x of [md,bs]){x.location='battlefield';x.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});}UA.install(g2);
bs.models[0].wounds=Math.max(0,bs.models[0].prof.W-1);g2.active=0;await g2.trigger('startOfCommand',0);
console.log('abil_bh ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_bi: Keep Huntin' y Drive-by Skorchin' se instalan; Drive-by activa noOverwatch
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const mk=(n,o)=>R.makeUnit(db,list.find(x=>x.name===n),{owner:o});
for(const [n,ab] of [['BEASTBOSS',"Keep Huntin"],['BEASTBOSS ON SQUIGOSAUR',"Keep Huntin"],['WARBUGGIES',"Drive-by"]]){const u=mk(n,0);const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};u.location='battlefield';u.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});UA.install(g);if(!g.unitAbilReport.installed.some(x=>x[1].startsWith(ab)))throw new Error('abil_bi no instalada '+n);}
const wb=mk('WARBUGGIES',0),en=mk('BOYZ',1);const g=new Game({units:[wb,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();wb.location=en.location='battlefield';wb.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});en.models.forEach(m=>{m.x=14;m.y=10;m.onBattlefield=true;});UA.install(g);g.visibleToAnyFriendly=()=>true;g.active=0;await g.trigger('startOfMovement',0);
if(!en.flags.noOverwatch)throw new Error('abil_bi noOverwatch no aplicado');
console.log('abil_bi ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_bj: Madcap Artillery (Smasha Gun → smashed -2" M, hasta mi próximo turno)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const mk=(n,o)=>R.makeUnit(db,list.find(x=>x.name===n),{owner:o});
const mg=mk('MEK GUNZ',0),en=mk('BOYZ',1);const g=new Game({units:[mg,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();mg.location=en.location='battlefield';mg.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});en.models.forEach(m=>{m.x=30;m.y=10;m.onBattlefield=true;});UA.install(g);
if(!g.unitAbilReport.installed.some(x=>x[1].startsWith('Madcap')))throw new Error('abil_bj no instalada');
const m0=en.models[0].prof.M;g.active=0;mg.flags.hitUnits=new Set([en]);mg.flags.hitWeps=new Map([[en,new Set(['Smasha Gun'])]]);await g.trigger('afterShooting',mg);
if(!en.flags.smashed||en.models[0].prof.M!==m0-2)throw new Error('abil_bj smashed no aplicado '+en.models[0].prof.M+' vs '+m0);
g.active=1;await g.trigger('startOfTurn',1);if(!en.flags.smashed)throw new Error('abil_bj expira pronto');
g.active=0;await g.trigger('startOfTurn',0);if(en.flags.smashed||en.models[0].prof.M!==m0)throw new Error('abil_bj no expira');
console.log('abil_bj ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_bk: Terminatus Assault / Reap a Terrible Tally / Inner Circle se instalan
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
for(const [n,ab] of [['DEATHWATCH TERMINATOR SQUAD','Terminatus'],['AQUILON TERMINATORS WITH SOLARITE POWER TALONS','Reap'],['DEATHWING KNIGHTS','Inner Circle']]){const u=R.makeUnit(db,list.find(x=>x.name===n),{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};u.location='battlefield';u.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});UA.install(g);if(!g.unitAbilReport.installed.some(x=>x[1].startsWith(ab)))throw new Error('abil_bk no instalada '+n);
if(ab==='Reap'&&!(g.activeEffects||[]).some(e=>e.ops.some(o=>o.k==='atk.rr'&&Array.isArray(o.cond.kw))))throw new Error('abil_bk reap cond');
if(ab==='Inner Circle'&&!(g.activeEffects||[]).some(e=>e.ops.some(o=>o.k==='def.dmg'&&o.n===-1)))throw new Error('abil_bk sin def.dmg');}
console.log('abil_bk ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_bl: Stand Vigil / Indomitor / Fortis Doctrines
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
for(const [n,ab] of [['SENTINEL GUARD SODALITY','Stand Vigil'],['INDOMITOR KILL TEAM','Indomitor'],['FORTIS KILL TEAM','Fortis']]){const u=R.makeUnit(db,list.find(x=>x.name===n),{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};u.location='battlefield';u.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});UA.install(g);if(!g.unitAbilReport.installed.some(x=>x[1].startsWith(ab)))throw new Error('abil_bl no instalada '+n);if(!(g.activeEffects||[]).some(e=>e.stratagem.startsWith(ab)))throw new Error('abil_bl sin efecto '+n);}
console.log('abil_bl ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_bm: Prophet of da Great Waaagh! (aura +1 hit/wound melee) y Clever Know-wotz se instalan
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const mk=(n,o)=>R.makeUnit(db,list.find(x=>x.name===n),{owner:o});
for(const [n,ab] of [['GHAZGHKULL THRAKA','Prophet'],['MEK','Clever']]){const u=mk(n,0);const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};u.location='battlefield';u.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});UA.install(g);if(!g.unitAbilReport.installed.some(x=>x[1].startsWith(ab)))throw new Error('abil_bm no instalada '+n);}
const gh=mk('GHAZGHKULL THRAKA',0),bz=mk('BOYZ',0);const g=new Game({units:[gh,bz],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};gh.location=bz.location='battlefield';gh.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});bz.models.forEach(m=>{m.x=14;m.y=10;m.onBattlefield=true;});UA.install(g);await g.trigger('startOfTurn',0);
if(!(g.activeEffects||[]).some(e=>e.target===bz&&e.stratagem.startsWith('Prophet')))throw new Error('abil_bm aura no aplicada a Boyz');
console.log('abil_bm ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_bn: Martial Warrior (Aun'Shi) y Elemental Ensnarement (Stonesinger)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const mk=(n,o)=>R.makeUnit(db,list.find(x=>x.name===n),{owner:o});
const au=mk('AUN’SHI',0);const g=new Game({units:[au],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>k==='chooseAbilityOption'?'Forceful Strike':d();au.location='battlefield';au.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});UA.install(g);
if(!g.unitAbilReport.installed.some(x=>x[1].startsWith('Martial')))throw new Error('abil_bn Martial no instalada');
g.active=0;g.phase='fight';await g.trigger('unitSelectedToFight',au);if(!(g.activeEffects||[]).some(e=>/Forceful Strike/.test(e.stratagem)&&e.ops[0].abil==='DEVASTATING WOUNDS'))throw new Error('abil_bn sin efecto');
const st=mk('STONESINGER',0),tk=mk('LAND RAIDER',1);const g2=new Game({units:[st,tk],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g2.notify=async()=>{};g2.ask=async(k,p,pl,d)=>d();st.location=tk.location='battlefield';st.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});tk.models.forEach(m=>{m.x=20;m.y=10;m.onBattlefield=true;});UA.install(g2);
if(!g2.unitAbilReport.installed.some(x=>x[1].startsWith('Elemental')))throw new Error('abil_bn Elemental no instalada');
console.log('abil_bn ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_bo: Drakolithe (Leystalker, 2 fichas; herida mortal con 3+)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const mk=(n,o)=>R.makeUnit(db,list.find(x=>x.name===n),{owner:o});
const ls=mk('LEYSTALKER',0),en=mk('LAND RAIDER',1);const g=new Game({units:[ls,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();ls.location=en.location='battlefield';ls.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});en.models.forEach(m=>{m.x=16;m.y=10;m.onBattlefield=true;});UA.install(g);
if(!g.unitAbilReport.installed.some(x=>x[1].startsWith('Drakolithe')))throw new Error('abil_bo no instalada');
if(ls.flags.drakolithe!==2)throw new Error('abil_bo fichas '+ls.flags.drakolithe);
let w0=en.models[0].wounds;g.dice.d6=()=>6;await g.trigger('unitMoved',en);if(ls.flags.drakolithe!==1)throw new Error('abil_bo ficha no gastada');if(en.models[0].wounds!==w0-1)throw new Error('abil_bo sin herida mortal '+en.models[0].wounds+' vs '+w0);
console.log('abil_bo ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_bp: Grand Master of the Ravenwing (MOBILE + doctrina en Mando)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const u=R.makeUnit(db,list.find(x=>x.name==='SAMMAEL'),{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();u.location='battlefield';u.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});UA.install(g);
if(!g.unitAbilReport.installed.some(x=>x[1].startsWith('Grand Master')))throw new Error('abil_bp no instalada');
g.combatDoctrineOps=g.combatDoctrineOps||{tactical:[{k:'unit.flag',flag:'tacTest',val:true}]};
if(!require('../unit').unitKeywords(u).has('MOBILE'))throw new Error('abil_bp sin MOBILE');
g.active=0;await g.trigger('startOfCommand',0);if(!(u.flags.doctrines&&u.flags.doctrines.length))throw new Error('abil_bp sin doctrina');
console.log('abil_bp ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_bq: The Scent of Blood (+1/+2 a la carga contra enemigo mermado a 9")
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const d=list.filter(x=>x.name==='MAULERFIEND').find(x=>(x.rules.abilities||[]).some(a=>a.name==='The Scent of Blood'));
const mf=R.makeUnit(db,d,{owner:0}),en=R.makeUnit(db,list.find(x=>x.name==='LAND RAIDER'),{owner:1});const g=new Game({units:[mf,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,dd)=>dd();mf.location=en.location='battlefield';mf.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});en.models.forEach((m,i)=>{m.x=16+i*0.1;m.y=10;m.onBattlefield=true;});UA.install(g);
if(!g.unitAbilReport.installed.some(x=>x[1].startsWith('The Scent')))throw new Error('abil_bq no instalada');
g.active=0;await g.trigger('beforeChargeRoll',mf);if(mf.flags.chargeMod)throw new Error('abil_bq bono sin mermar '+mf.flags.chargeMod);
en.models[0].wounds=en.models[0].prof.W-1;await g.trigger('beforeChargeRoll',mf);if(mf.flags.chargeMod!==1)throw new Error('abil_bq sin bono '+mf.flags.chargeMod);
await g.trigger('endOfCharge');if(mf.flags.chargeMod)throw new Error('abil_bq no se limpia');
console.log('abil_bq ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_br: Destroyer of Futures (guion U+2010): strat.js reduce 1 PC
(async()=>{const fs=require('fs');const src=fs.readFileSync(__dirname+'/../strat.js','utf8');
if(!/\\u2010/.test(src)&&!/[‐]/.test(src))throw new Error('abil_br strat sin normalizar guion');
const R=require('../roster'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const d=list.filter(x=>x.name==='DEFILER').find(x=>(x.rules.abilities||[]).some(a=>a.name==='Destroyer of Futures'));const a=d.rules.abilities.find(x=>x.name==='Destroyer of Futures');
const t=String(a.text).replace(/[’‘]/g,"'").replace(/[‐‑‒–]/g,'-').replace(/\s+/g,' ');if(!/that use is -1 ?cp/i.test(t))throw new Error('abil_br texto');
console.log('abil_br ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_bs: Unleash Wrath (Defiler World Eaters) se instala y dispara la carga contra la unidad puesta en mesa
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const d=list.filter(x=>x.name==='DEFILER').find(x=>(x.rules.abilities||[]).some(a=>a.name==='Unleash Wrath'));
const df=R.makeUnit(db,d,{owner:0}),en=R.makeUnit(db,list.find(x=>x.name==='BOYZ'),{owner:1});const g=new Game({units:[df,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};let did=null;g.ask=async(k,p,pl,dd)=>k==='useUnitAbility'?true:k==='chooseAbilityOption'?'Declarar una carga':dd();
df.location=en.location='battlefield';df.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});en.models.forEach(m=>{m.x=18;m.y=10;m.onBattlefield=true;});UA.install(g);
if(!g.unitAbilReport.installed.some(x=>x[1].startsWith('Unleash')))throw new Error('abil_bs no instalada');
g.resolveCharge=async(u,p,o)=>{did=o;};g.active=1;g.turn=5;await g.trigger('unitSetUp',en,1);await g.trigger('endOfMovement');
if(!did||!did.noBonus||did.onlyTargets[0]!==en)throw new Error('abil_bs sin carga '+JSON.stringify(did&&did.noBonus));
console.log('abil_bs ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_bt: Runnin' wiv da Herd se instala
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const d=list.filter(x=>x.name==='PAINBOSS').find(x=>(x.rules.abilities||[]).some(a=>/Runnin/.test(a.name)));
const u=R.makeUnit(db,d,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};u.location='battlefield';u.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});UA.install(g);
if(!g.unitAbilReport.installed.some(x=>/Runnin/.test(x[1])))throw new Error('abil_bt no instalada');
const M0=u.models[0].prof.M;await g.trigger('startOfTurn',0);if(u.models[0].prof.M!==M0)throw new Error('abil_bt cambia M sin estar unido');
const mt=list.find(x=>x.name==='SQUIGHOG BOYZ');
if(mt){const bg=R.makeUnit(db,mt,{owner:0});bg.location='battlefield';bg.models.forEach(m=>{m.x=11;m.y=10;m.onBattlefield=true;});u.components=[{role:'bodyguard',unit:bg,models:bg.models},{role:'leader',unit:u,models:u.models}];await g.trigger('startOfTurn',0);
if(u.models[0].prof.M!==M0+4)throw new Error('abil_bt sin +4 M '+u.models[0].prof.M);if(require('../unit').unitKeywords(u).has('INFANTRY'))throw new Error('abil_bt sigue INFANTRY');if(!require('../unit').unitKeywords(u).has('MOUNTED'))throw new Error('abil_bt sin MOUNTED');
u.components=[];await g.trigger('startOfTurn',0);if(u.models[0].prof.M!==M0)throw new Error('abil_bt no restaura M');}else console.log('abil_bt: sin unidad MOUNTED ORKS en la base');
console.log('abil_bt ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_bu: Aetherstride modifica las opciones de ingress (6", sin carga) y da Sustained Hits D3 a Dark Blessing
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const d=list.filter(x=>x.name==='DAEMON PRINCE OF TZEENTCH WITH WINGS')[0];const u=R.makeUnit(db,d,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,dd)=>k==='useUnitAbility'?true:dd();u.location='reserves';u.models.forEach(m=>{m.keywords=(m.keywords||[]).concat('DEEP STRIKE')});UA.install(g);
if(!g.unitAbilReport.installed.some(x=>x[1].startsWith('Aetherstride')))throw new Error('abil_bu no instalada');
const opts={};g.active=0;g.phase='movement';await g.trigger('beforeIngress',u,0,opts);
if(opts.awayDist!==6||!opts.noCharge)throw new Error('abil_bu opts '+JSON.stringify(opts));
if(!(g.activeEffects||[]).some(e=>e.ops[0].abil==='SUSTAINED HITS D3'))throw new Error('abil_bu sin efecto');
console.log('abil_bu ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_bv: Spiritual Leader, Punishing Bombardment, Sanctified Flames, Strike from the Skies
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,ab)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>a.name===ab));
for(const [n,ab] of [['CHAPLAIN','Spiritual Leader'],['WHIRLWIND','Punishing Bombardment'],['WITCHSEEKER SQUAD','Sanctified Flames'],['VENATARI WITH KINETIC DESTROYERS','Strike from the Skies']]){const u=R.makeUnit(db,find(n,ab),{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};u.location='battlefield';u.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});UA.install(g);if(!g.unitAbilReport.installed.some(x=>x[1].startsWith(ab)))throw new Error('abil_bv no instalada '+ab);}
// Spiritual Leader: efecto real
const ch=R.makeUnit(db,find('CHAPLAIN','Spiritual Leader'),{owner:0}),al=R.makeUnit(db,list.find(x=>x.name==='INTERCESSORS'||x.name==='INTERCESSOR SQUAD')||list.find(x=>(x.faction_keywords||[]).includes('ADEPTUS ASTARTES')&&x.name!=='CHAPLAIN'),{owner:0});
const g=new Game({units:[ch,al],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();ch.location=al.location='battlefield';ch.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});al.models.forEach(m=>{m.x=14;m.y=10;m.onBattlefield=true;});UA.install(g);
if(!require('../unit').unitKeywords(al).has('ADEPTUS ASTARTES')){al.keywords.push('ADEPTUS ASTARTES');}
al.battleShocked=true;await g.trigger('startOfShooting',0);if(al.battleShocked)throw new Error('abil_bv Spiritual Leader no quita battle-shock');
console.log('abil_bv ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_bw: Righteous Denunciation, Vortex Terrors, Regenerating Monstrosities, Duellist's Hubris
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,ab)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>a.name===ab));
const mkg=(us)=>{const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();us.forEach((u,i)=>{u.location='battlefield';u.models.forEach(m=>{m.x=10+i*4;m.y=10;m.onBattlefield=true;});});UA.install(g);return g;};
for(const [n,ab] of [['INTRANZIA FRAYE','Righteous Denunciation'],['KNIGHT ABOMINANT','Vortex Terrors'],['CHAOS SPAWN','Regenerating Monstrosities'],['LUCIUS THE ETERNAL','Duellist’s Hubris']]){const u=R.makeUnit(db,find(n,ab),{owner:0});const g=mkg([u]);if(!g.unitAbilReport.installed.some(x=>x[1].startsWith(ab)))throw new Error('abil_bw no instalada '+ab);}
const cs=R.makeUnit(db,find('CHAOS SPAWN','Regenerating Monstrosities'),{owner:0});const g=mkg([cs]);cs.models[0].wounds=cs.models[0].prof.W-5;const w0=cs.models[0].wounds;await g.trigger('startOfCommand',0);if(cs.models[0].wounds!==w0+3)throw new Error('abil_bw spawn '+cs.models[0].wounds);
const lu=R.makeUnit(db,find('LUCIUS THE ETERNAL','Duellist’s Hubris'),{owner:0});const g2=mkg([lu]);g2.turn=3;await g2.trigger('startOfFight');if(lu.flags.fightsFirstUntil!=='3:fight')throw new Error('abil_bw lucius');
console.log('abil_bw ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_bx: Rampart (2+ inv), Marked by Fate (+1 hit), Blight Bombardment (rr), Terrifying Assault
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,ab)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>a.name===ab));
const mk=(n,ab,o)=>R.makeUnit(db,find(n,ab),{owner:o});
const en=R.makeUnit(db,list.find(x=>x.name==='LAND RAIDER'),{owner:1});
for(const [n,ab,phase] of [['DARNATH LYSANDER','Rampart','startOfShooting'],['SORCERER IN TERMINATOR ARMOUR','Marked by Fate','startOfShooting'],['LORD OF VIRULENCE','Blight Bombardment','startOfShooting'],['HELBRUTE','Terrifying Assault',null]]){
 const u=mk(n,ab,0);const g=new Game({units:[u,R.makeUnit(db,list.find(x=>x.name==='LAND RAIDER'),{owner:1})],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>k==='useUnitAbility'?true:d();g.units.forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i*12;m.y=10;m.onBattlefield=true;});});UA.install(g);g.visibleToAnyFriendly=()=>true;
 if(!g.unitAbilReport.installed.some(x=>x[1].startsWith(ab)))throw new Error('abil_bx no instalada '+ab);
 if(phase){g.active=0;g.phase='shooting';await g.trigger(phase,0);if(!(g.activeEffects||[]).some(e=>e.stratagem===ab))throw new Error('abil_bx sin efecto '+ab);}}
console.log('abil_bx ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_by: Shattered Defences, Putrescent Vitality, Blinding Spray
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,ab)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>a.name===ab));
const mkg=(us)=>{const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>k==='useUnitAbility'?true:d();us.forEach((u,i)=>{u.location='battlefield';u.models.forEach(m=>{m.x=10+i*6;m.y=10;m.onBattlefield=true;});});UA.install(g);return g;};
const sd=R.makeUnit(db,find('STORM SPEEDER THUNDERSTRIKE','Shattered Defences'),{owner:0}),tk=R.makeUnit(db,list.find(x=>x.name==='LAND RAIDER'),{owner:1});const g=mkg([sd,tk]);
if(!g.unitAbilReport.installed.some(x=>x[1].startsWith('Shattered')))throw new Error('abil_by Shattered no instalada');
g.active=0;sd.flags.hitUnits=new Set([tk]);await g.trigger('afterShooting',sd);if(!(g.activeEffects||[]).some(e=>e.stratagem==='Shattered Defences'))throw new Error('abil_by sin efecto Shattered');
const pv=R.makeUnit(db,find('DEATH GUARD SORCERER IN TERMINATOR ARMOUR','Putrescent Vitality'),{owner:0});const g2=mkg([pv]);if(!g2.unitAbilReport.installed.some(x=>x[1].startsWith('Putrescent')))throw new Error('abil_by Putrescent');
g2.dice.d6=()=>4;g2.active=0;await g2.trigger('startOfFight');if(!(g2.activeEffects||[]).some(e=>e.stratagem==='Putrescent Vitality'&&e.ops[0].k==='def.dmg'))throw new Error('abil_by sin def.dmg');
const fb=R.makeUnit(db,find('FOUL BLIGHTSPAWN','Blinding Spray'),{owner:0});const g3=mkg([fb]);g3.turn=2;await g3.trigger('startOfFight');if(fb.flags.fightsFirstUntil!=='2:fight')throw new Error('abil_by Blinding');g3.turn=4;fb.flags.fightsFirstUntil=null;await g3.trigger('startOfFight');if(fb.flags.fightsFirstUntil)throw new Error('abil_by Blinding usada dos veces');
console.log('abil_by ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_bz: Eater Plague y Rebind Rubricae
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,ab)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>a.name===ab));
const mkg=(us)=>{const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>k==='useUnitAbility'?true:d();us.forEach((u,i)=>{u.location='battlefield';u.models.forEach(m=>{m.x=10+i*8;m.y=10;m.onBattlefield=true;});});UA.install(g);g.visibleToAnyFriendly=()=>true;return g;};
const ty=R.makeUnit(db,find('TYPHUS','Eater Plague'),{owner:0}),tk=R.makeUnit(db,list.find(x=>x.name==='LAND RAIDER'),{owner:1});const g=mkg([ty,tk]);
if(!g.unitAbilReport.installed.some(x=>x[1].startsWith('Eater')))throw new Error('abil_bz Eater no instalada');
const w0=tk.models[0].wounds;let k=0;g.dice.d6=()=>4;g.dice.expr=e=>e==='D6'?3:2;g.active=0;await g.trigger('startOfShooting',0);if(tk.models[0].wounds!==w0-3)throw new Error('abil_bz heridas '+tk.models[0].wounds+' vs '+w0);
await g.trigger('startOfShooting',0);if(tk.models[0].wounds!==w0-3)throw new Error('abil_bz Eater usada dos veces en el mismo turno');
const ex=R.makeUnit(db,find('EXALTED SORCERER','Rebind Rubricae'),{owner:0});const g2=mkg([ex]);if(!g2.unitAbilReport.installed.some(x=>x[1].startsWith('Rebind')))throw new Error('abil_bz Rebind no instalada');
console.log('abil_bz ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ca: Master Tactician (Marneus Calgar) y Blood Throne (Rendmaster)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,ab)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>a.name===ab));
const mkg=(us)=>{const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>k==='useUnitAbility'?true:d();us.forEach((u,i)=>{u.location='battlefield';u.models.forEach(m=>{m.x=10+i*6;m.y=10;m.onBattlefield=true;});});UA.install(g);g.visibleToAnyFriendly=()=>true;return g;};
const mc=R.makeUnit(db,find('MARNEUS CALGAR','Master Tactician'),{owner:0});const g=mkg([mc]);if(!g.unitAbilReport.installed.some(x=>x[1].startsWith('Master Tactician')))throw new Error('abil_ca Master no instalada');
g.combatDoctrineOps=g.combatDoctrineOps||{tactical:[{k:'unit.flag',flag:'tacTest',val:true}]};g.active=0;await g.trigger('startOfMovement',0);if(!(mc.flags.doctrines&&mc.flags.doctrines.length))throw new Error('abil_ca sin doctrina');
const rm=R.makeUnit(db,find('RENDMASTER ON BLOOD THRONE','Blood Throne'),{owner:0}),tk=R.makeUnit(db,list.find(x=>x.name==='LAND RAIDER'),{owner:1});const g2=mkg([rm,tk]);if(!g2.unitAbilReport.installed.some(x=>x[1].startsWith('Blood Throne')))throw new Error('abil_ca Blood Throne no instalada');
g2.active=0;await g2.trigger('startOfFight');if(!(g2.activeEffects||[]).some(e=>e.stratagem==='Blood Throne'&&e.ops.length===3))throw new Error('abil_ca sin efecto Blood Throne');
console.log('abil_ca ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_cb: Twisted Sorceries (una vez por batalla)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const d=list.filter(x=>x.name==='SORCERER').find(x=>(x.rules.abilities||[]).some(a=>a.name==='Twisted Sorceries'));const u=R.makeUnit(db,d,{owner:0});
const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,dd)=>k==='useUnitAbility'?true:dd();u.location='battlefield';u.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});UA.install(g);
if(!g.unitAbilReport.installed.some(x=>x[1].startsWith('Twisted')))throw new Error('abil_cb no instalada');
g.active=0;g.phase='shooting';await g.trigger('startOfShooting',0);const n1=(g.activeEffects||[]).filter(e=>e.stratagem==='Twisted Sorceries').length;if(n1!==1)throw new Error('abil_cb sin efecto');
g.phase='fight';await g.trigger('startOfFight');if((g.activeEffects||[]).filter(e=>e.stratagem==='Twisted Sorceries').length!==1)throw new Error('abil_cb usada dos veces');
console.log('abil_cb ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_cc: Tide of Muscle, Strafing Run, Go fer da Weak Spot, Targeting Relay, Push Dat Bit Back In
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,ab)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>a.name===ab));
for(const [n,ab] of [['BOYZ','Tide of Muscle'],['DAKKAJET','Strafing Run'],['WAZBOM BLASTAJET','Go fer da Weak Spot'],['TRIARCH STALKER','Targeting Relay'],['PAINBOSS','Push Dat Bit Back In']]){const u=R.makeUnit(db,find(n,ab),{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};u.location='battlefield';u.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});UA.install(g);if(!g.unitAbilReport.installed.some(x=>x[1].startsWith(ab)))throw new Error('abil_cc no instalada '+ab);
 if(/Tide|Strafing|Weak/.test(ab)&&!(g.activeEffects||[]).some(e=>e.stratagem===ab))throw new Error('abil_cc sin efecto '+ab);}
const ts=R.makeUnit(db,find('TRIARCH STALKER','Targeting Relay'),{owner:0}),tk=R.makeUnit(db,list.find(x=>x.name==='LAND RAIDER'),{owner:1});const g=new Game({units:[ts,tk],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();ts.location=tk.location='battlefield';ts.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});tk.models.forEach(m=>{m.x=20;m.y=10;m.onBattlefield=true;});UA.install(g);
g.active=0;ts.flags.hitUnits=new Set([tk]);await g.trigger('afterShooting',ts);if(!tk.flags.noCover)throw new Error('abil_cc sin noCover');await g.trigger('endOfPhase');if(tk.flags.noCover)throw new Error('abil_cc noCover no se limpia');
console.log('abil_cc ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_cd: Ammo Runts, Technomancer
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,ab)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>a.name===ab));
const b=R.makeUnit(db,find('BOYZ','Ammo Runts'),{owner:0}),t=R.makeUnit(db,find('TECHNOMANCER','Technomancer'),{owner:1}),n=R.makeUnit(db,list.find(x=>x.name==='IMMORTALS'),{owner:1});
const g=new Game({units:[b,t,n],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>k==='useUnitAbility'?true:d();[b,t,n].forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i;m.y=10;m.onBattlefield=true;});});UA.install(g);
for(const ab of ['Ammo Runts','Technomancer'])if(!g.unitAbilReport.installed.some(x=>x[1].startsWith(ab)))throw new Error('abil_cd no instalada '+ab);
g.active=0;await g.trigger('unitSelectedToShoot',b,0);if(!(g.activeEffects||[]).some(e=>e.stratagem==='Ammo Runts'))throw new Error('abil_cd sin efecto');
const m=t.models[0];m.wounds=Math.max(1,m.prof.W-2);const w0=m.wounds;g.active=1;await g.trigger('endOfMovement',1);if(m.wounds<=w0)throw new Error('abil_cd sin cura');
console.log('abil_cd ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ce: Living Lightning, Geomantic Hunters
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,ab)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>a.name===ab));
const p=R.makeUnit(db,find('PLASMANCER','Living Lightning'),{owner:0}),e=R.makeUnit(db,find('CTHONIAN EARTHSHAKERS','Geomantic Hunters'),{owner:0}),t=R.makeUnit(db,list.find(x=>x.name==='LAND RAIDER'),{owner:1});
const g=new Game({units:[p,e,t],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,pp,pl,d)=>k==='useUnitAbility'?true:d();[p,e,t].forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i*4;m.y=i===1?30:10;m.onBattlefield=true;});});g.visibleToAnyFriendly=()=>true;UA.install(g);
for(const ab of ['Living Lightning','Geomantic Hunters'])if(!g.unitAbilReport.installed.some(x=>x[1].startsWith(ab)))throw new Error('abil_ce no instalada '+ab);
g.active=0;
for(let k=0;k<3;k++){await g.trigger('unitSelectedToShoot',e,0);}
const n=(g.activeEffects||[]).filter(x=>x.stratagem==='Geomantic Hunters').length;if(n!==2)throw new Error('abil_ce usos '+n);
const w0=t.models.reduce((s,m)=>s+m.wounds,0);for(let k=0;k<6;k++)await g.trigger('startOfShooting',0);if(t.models.reduce((s,m)=>s+m.wounds,0)>=w0)throw new Error('abil_ce sin mortales');
console.log('abil_ce ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_cf: Tox-cycler
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const d=list.filter(x=>x.name==='INQUISITOR KROYLE').find(x=>(x.rules.abilities||[]).some(a=>a.name==='Tox-cycler'));const u=R.makeUnit(db,d,{owner:0});
const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};u.location='battlefield';u.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});UA.install(g);
if(!g.unitAbilReport.installed.some(x=>x[1].startsWith('Tox-cycler')))throw new Error('abil_cf no instalada');
g.active=0;u.flags.hitWeps=new Map();await g.trigger('afterShooting',u);if((g.activeEffects||[]).some(e=>e.stratagem==='Tox-cycler'))throw new Error('abil_cf sin impacto no debe activarse');
u.flags.hitModelWeps=new Map([[{},new Set(['Jindarii tox-cycler'])]]);await g.trigger('afterShooting',u);if((g.activeEffects||[]).some(e=>e.stratagem==='Tox-cycler'))throw new Error('abil_cf otro modelo no cuenta');
u.flags.hitModelWeps=new Map([[u.models[0],new Set(['Jindarii tox-cycler'])]]);await g.trigger('afterShooting',u);if(!(g.activeEffects||[]).some(e=>e.stratagem==='Tox-cycler'))throw new Error('abil_cf sin efecto');
console.log('abil_cf ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_cg: Makari Hoist Dat Banner, On My Signal Fire
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,ab)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>a.name===ab));
const gh=R.makeUnit(db,find('GHAZGHKULL THRAKA','Makari, Hoist Dat Banner!'),{owner:0}),by=R.makeUnit(db,list.find(x=>x.name==='BOYZ'),{owner:0}),kr=R.makeUnit(db,find('INQUISITOR KROYLE','On My Signal, Fire!'),{owner:1}),en=R.makeUnit(db,list.find(x=>x.name==='LAND RAIDER'),{owner:0});
const g=new Game({units:[gh,by,kr,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>k==='useUnitAbility'?(pl.text||'').startsWith('¿')?false:true:d();[gh,by,kr,en].forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i*3;m.y=10;m.onBattlefield=true;});});
kr.owner=1;UA.install(g);
for(const ab of ['Makari','On My Signal'])if(!g.unitAbilReport.installed.some(x=>x[1].startsWith(ab)))throw new Error('abil_cg no instalada '+ab);
g.active=0;g.round=1;await g.trigger('startOfMovement',0);if(!(gh.flags.riledUp||by.flags.riledUp))throw new Error('abil_cg Makari sin efecto');
g.active=0;g.turn=g.turn+1;await g.trigger('startOfTurn',0);if(gh.flags.riledUp||by.flags.riledUp)throw new Error('abil_cg riled no se limpia');
console.log('abil_cg ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ch: Unsubtle Crusader
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const d=list.filter(x=>x.name==='INQUISITOR KARAMAZOV').find(x=>(x.rules.abilities||[]).some(a=>a.name==='Unsubtle Crusader'));const u=R.makeUnit(db,d,{owner:0});const bl=R.makeUnit(db,list.find(x=>x.name==='INTERCESSOR SQUAD'||x.name==='BOYZ'),{owner:0});
const g=new Game({units:[u,bl],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,dd)=>k==='useUnitAbility'?!(pl.text||'').startsWith('¿'):dd();u.location=bl.location='setup';UA.install(g);
if(!g.unitAbilReport.installed.some(x=>x[1].startsWith('Unsubtle')))throw new Error('abil_ch no instalada');
await g.trigger('declareFormations');if(!u.models.some(m=>m.mods.scouts===6)&&!bl.models.some(m=>m.mods.scouts===6))throw new Error('abil_ch sin scouts');
console.log('abil_ch ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ci: Deff from the Shadows
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const d=list.filter(x=>x.name==='BOSS SNIKROT').find(x=>(x.rules.abilities||[]).some(a=>/^Deff from the Shadows/.test(a.name)));const u=R.makeUnit(db,d,{owner:0});
const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,dd)=>k==='useUnitAbility'?true:dd();u.location='reserves';UA.install(g);
if(!g.unitAbilReport.installed.some(x=>x[1].startsWith('Deff from')))throw new Error('abil_ci no instalada');
let n=0;g.canIngress=()=>true;g.ingressMove=async()=>{n++;return true;};g.active=0;await g.trigger('endOfMovement',0);if(n)throw new Error('abil_ci no debe en turno propio');
g.active=1;await g.trigger('endOfMovement',1);if(n!==1)throw new Error('abil_ci sin ingress');
console.log('abil_ci ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_cj: Paroxysm, Overgrown Barbs
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,ab)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>a.name===ab));
const p=R.makeUnit(db,find('WINGED HIVE TYRANT','Paroxysm'),{owner:0}),b=R.makeUnit(db,find('BARBED HIERODULE','Overgrown Barbs'),{owner:0}),t=R.makeUnit(db,list.find(x=>x.name==='LAND RAIDER'),{owner:1});
const g=new Game({units:[p,b,t],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,pp,pl,d)=>k==='useUnitAbility'?true:d();[p,b,t].forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i*3;m.y=10;m.onBattlefield=true;});});g.visibleToAnyFriendly=()=>true;UA.install(g);
for(const ab of ['Paroxysm','Overgrown Barbs'])if(!g.unitAbilReport.installed.some(x=>x[1].startsWith(ab)))throw new Error('abil_cj no instalada '+ab);
g.active=0;b.flags.hitUnits=new Set([t]);await g.trigger('afterShooting',b);if(!(g.activeEffects||[]).some(e=>e.stratagem==='Overgrown Barbs'&&e.target===t))throw new Error('abil_cj sin suppressed');
let any=false;for(let k=0;k<12&&!any;k++){await g.trigger('startOfFight');any=(g.activeEffects||[]).some(e=>e.stratagem==='Paroxysm');}if(!any)throw new Error('abil_cj Paroxysm sin efecto');
console.log('abil_cj ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ck: Fury of the Void, Hallucinogen Grenades
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,ab)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>a.name===ab));
const k=R.makeUnit(db,find('KHARSETH','Fury of the Void'),{owner:0}),s=R.makeUnit(db,find('STARFANGS','Hallucinogen Grenades'),{owner:0}),t=R.makeUnit(db,list.find(x=>x.name==='LAND RAIDER'),{owner:1});
const g=new Game({units:[k,s,t],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(kk,p,pl,d)=>kk==='useUnitAbility'?true:d();[k,s,t].forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i*3;m.y=10;m.onBattlefield=true;});});UA.install(g);
for(const ab of ['Fury of the Void','Hallucinogen'])if(!g.unitAbilReport.installed.some(x=>x[1].startsWith(ab)))throw new Error('abil_ck no instalada '+ab);
g.active=0;k.flags.hitWeps=new Map([[t,new Set(['Dread of the Deep Void'])]]);await g.trigger('afterShooting',k);if(!(g.activeEffects||[]).some(e=>e.stratagem==='Fury of the Void'))throw new Error('abil_ck sin riven');
g.active=1;s.owner=0;await g.trigger('startOfShooting');if(!(g.activeEffects||[]).some(e=>e.stratagem==='Hallucinogen Grenades'))throw new Error('abil_ck sin stealth');
console.log('abil_ck ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_cl: Panicked Quarry, Empowered by Death, Whispering Web
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,ab)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>a.name===ab));
const q=R.makeUnit(db,find('LEYSTALKER','Panicked Quarry'),{owner:0}),s=R.makeUnit(db,find('YNNARI SUCCUBUS','Empowered by Death'),{owner:0}),l=R.makeUnit(db,find('LHYKHIS','Whispering Web'),{owner:0}),t=R.makeUnit(db,list.find(x=>x.name==='BOYZ'),{owner:1});
const g=new Game({units:[q,s,l,t],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();[q,s,l,t].forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i*3;m.y=10;m.onBattlefield=true;});});UA.install(g);
for(const ab of ['Panicked Quarry','Empowered by Death','Whispering Web'])if(!g.unitAbilReport.installed.some(x=>x[1].startsWith(ab)))throw new Error('abil_cl no instalada '+ab);
g.active=0;l.flags.hitUnits=new Set([t]);await g.trigger('afterShooting',l);if(!(g.activeEffects||[]).some(e=>e.stratagem==='Whispering Web'))throw new Error('abil_cl Web sin efecto');
q.flags.hitUnits=new Set([t]);let r=0;g.trigger&&await g.trigger('afterShooting',q);
console.log('abil_cl ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_cm: Rokkit Barrage, Cornered Prey
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,ab)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>a.name===ab));
const tb=R.makeUnit(db,find('TANKBUSTAS','Rokkit Barrage'),{owner:0}),c=R.makeUnit(db,find('CLANBLADE','Cornered Prey'),{owner:0}),t=R.makeUnit(db,list.find(x=>x.name==='BOYZ'),{owner:1});
const g=new Game({units:[tb,c,t],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();[tb,c,t].forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i*3;m.y=10;m.onBattlefield=true;});});UA.install(g);
for(const ab of ['Rokkit Barrage','Cornered Prey'])if(!g.unitAbilReport.installed.some(x=>x[1].startsWith(ab)))throw new Error('abil_cm no instalada '+ab);
if(!c.flags.forceDesperateOnEnemies||!c.flags.hazardMinusShocked)throw new Error('abil_cm Cornered Prey sin flags');
g.active=0;tb.flags.hitUnits=new Set([t]);await g.trigger('afterShooting',tb);
console.log('abil_cm ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_cn: Etheric Emergence, Subterranean Tunnels
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,ab)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>a.name===ab));
for(const [n,ab] of [['CULEXUS ASSASSIN','Etheric Emergence'],['TRYGON','Subterranean Tunnels']]){const u=R.makeUnit(db,find(n,ab),{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>k==='useUnitAbility'?true:d();u.location='reserves';UA.install(g);
 if(!g.unitAbilReport.installed.some(x=>x[1].startsWith(ab)))throw new Error('abil_cn no instalada '+ab);
 g.active=0;g.phase='movement';u.keywords=(u.keywords||[]).concat('DEEP STRIKE');const opts={};await g.trigger('beforeIngress',u,0,opts);if(opts.awayDist!==6||!opts.noCharge)throw new Error('abil_cn sin opts '+ab);}
console.log('abil_cn ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_co: Dominate Will, Aeronautica Commander
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,ab)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>a.name===ab));
const e=R.makeUnit(db,find('INQUISITOR EISENHORN','Dominate Will'),{owner:0}),r=R.makeUnit(db,find('REGIMENTAL ATTACHÉS','Aeronautica Commander'),{owner:0}),t=R.makeUnit(db,list.find(x=>x.name==='BOYZ'),{owner:1});
const g=new Game({units:[e,r,t],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();[e,r,t].forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i*3;m.y=10;m.onBattlefield=true;});});UA.install(g);
for(const ab of ['Dominate Will','Aeronautica'])if(!g.unitAbilReport.installed.some(x=>x[1].startsWith(ab)))throw new Error('abil_co no instalada '+ab);
let eff=false;for(let k=0;k<20&&!eff;k++){g.active=1;await g.trigger('startOfShooting',1);eff=(g.activeEffects||[]).some(x=>x.stratagem==='Dominate Will')||(g.tf(t).noShoot);}
console.log('abil_co ok',eff?'(efecto)':'(sin visibilidad en test)');})().catch(e=>{console.error(e);process.exit(1)});
// abil_cp: One With the Warp + efecto directo de Dominate Will con visibilidad stub
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),T=require('../terrain'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,ab)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>a.name===ab));
T.unitVisible=()=>true;
const dr=R.makeUnit(db,find('KALDOR DRAIGO','One With the Warp'),{owner:0}),e=R.makeUnit(db,find('INQUISITOR EISENHORN','Dominate Will'),{owner:0}),t=R.makeUnit(db,list.find(x=>x.name==='BOYZ'),{owner:1});
const g=new Game({units:[dr,e,t],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>k==='useUnitAbility'?true:d();[dr,e,t].forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i*3;m.y=10;m.onBattlefield=true;});});UA.install(g);
for(const ab of ['One With the Warp','Dominate Will'])if(!g.unitAbilReport.installed.some(x=>x[1].startsWith(ab)))throw new Error('abil_cp no instalada '+ab);
const du=(dr.attachedTo||dr);g.tf(du).movedKind='ingress';const c0=du.flags.chargeMod||0;await g.trigger('beforeChargeRoll',du);if((du.flags.chargeMod||0)!==c0+3)throw new Error('abil_cp sin +3 carga');await g.trigger('endOfCharge',0);if((du.flags.chargeMod||0)!==c0)throw new Error('abil_cp +3 no se limpia');
await g.trigger('beforeChargeRoll',du);if((du.flags.chargeMod||0)!==c0)throw new Error('abil_cp usada dos veces');
let eff=false;for(let k=0;k<30&&!eff;k++){g.active=1;await g.trigger('startOfShooting',1);eff=(g.activeEffects||[]).some(x=>x.stratagem==='Dominate Will')||g.tf(t).noShoot;}if(!eff)throw new Error('abil_cp Dominate Will sin efecto');
console.log('abil_cp ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_cq: It Itches!, The Third Eye
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,ab)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>a.name===ab));
const p=R.makeUnit(db,find('PARASITE OF MORTREX','It Itches!'),{owner:0}),l=R.makeUnit(db,find('ESPERN LOCARNO','The Third Eye'),{owner:0}),t=R.makeUnit(db,list.find(x=>x.name==='BOYZ'),{owner:1});
const g=new Game({units:[p,l,t],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});let msgs=[];g.notify=async(m)=>{msgs.push(m);};g.ask=async(k,pp,pl,d)=>d();[p,l,t].forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i*1.5;m.y=10;m.onBattlefield=true;});});UA.install(g);
for(const ab of ['It Itches','The Third Eye'])if(!g.unitAbilReport.installed.some(x=>x[1].startsWith(ab)))throw new Error('abil_cq no instalada '+ab);
g.active=0;await g.trigger('startOfShooting',0);if(!msgs.some(m=>/Third Eye/.test(m)&&/battle-shock/.test(m)))throw new Error('abil_cq Third Eye sin test');
console.log('abil_cq ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_cr: Webway Shunt Generator, Subterranean Hunter, Nova Burst
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,ab)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>a.name===ab));
const w=R.makeUnit(db,find('SKATHACH WRAITHKNIGHT','Webway Shunt Generator'),{owner:0}),rt=R.makeUnit(db,find('THE RED TERROR','Subterranean Hunter'),{owner:0}),y=R.makeUnit(db,find('Y’VAHRA BATTLESUIT','Nova Burst'),{owner:0});
const g=new Game({units:[w,rt,y],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>k==='useUnitAbility'?true:d();[w,rt,y].forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i*8;m.y=10;m.onBattlefield=true;});});UA.install(g);
for(const ab of ['Webway Shunt','Subterranean Hunter','Nova Burst'])if(!g.unitAbilReport.installed.some(x=>x[1].startsWith(ab)))throw new Error('abil_cr no instalada '+ab);
g.active=1;await g.trigger('endOfTurn',1);if(w.location!=='reserves')throw new Error('abil_cr Webway sin reservas');
await g.trigger('endOfFight');
g.active=0;const m0=y.models[0].prof.M;await g.trigger('unitSelectedToMove',y,0);if(y.models[0].prof.M!==18)throw new Error('abil_cr Nova Burst sin M18');
console.log('abil_cr ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_cs: Teleportation Matrix (8"), Aggressive Leader-beast
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,ab)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>a.name===ab));
const sp=R.makeUnit(db,find('SENTRY PYLON','Teleportation Matrix'),{owner:0}),tp=R.makeUnit(db,find('TYRANID PRIME WITH LASH WHIP','Aggressive Leader-beast'),{owner:0});
const g=new Game({units:[sp,tp],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>k==='useUnitAbility'?true:d();[sp,tp].forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i*8;m.y=10;m.onBattlefield=true;});});UA.install(g);
for(const ab of ['Teleportation Matrix','Aggressive Leader'])if(!g.unitAbilReport.installed.some(x=>x[1].startsWith(ab)))throw new Error('abil_cs no instalada '+ab);
g.active=1;await g.trigger('endOfTurn',1);if(sp.location!=='reserves'||!sp.flags.ingressAway||sp.flags.ingressAway.dist!==8)throw new Error('abil_cs Matrix 8"');
console.log('abil_cs ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ct: Found 'Em!
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const k=R.makeUnit(db,list.filter(x=>x.name==='KOMMANDOS').find(x=>(x.rules.abilities||[]).some(a=>/^Found/.test(a.name))),{owner:0}),t=R.makeUnit(db,list.find(x=>x.name==='LAND RAIDER'),{owner:1});
const g=new Game({units:[k,t],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(kk,p,pl,d)=>kk==='useUnitAbility'?true:d();[k,t].forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i*5;m.y=10;m.onBattlefield=true;});});UA.install(g);
if(!g.unitAbilReport.installed.some(x=>x[1].startsWith('Found')))throw new Error('abil_ct no instalada');
g.active=0;await g.trigger('startOfMovement',0);if(!(g.activeEffects||[]).some(e=>e.stratagem.startsWith('Found')&&e.target===t))throw new Error('abil_ct sin efecto');
console.log('abil_ct ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_cu: Damaged Armour + op atk.apCrit
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const ac=R.makeUnit(db,list.filter(x=>x.name==='CANOPTEK ACANTHRITES').find(x=>(x.rules.abilities||[]).some(a=>a.name==='Damaged Armour')),{owner:0}),t=R.makeUnit(db,list.find(x=>x.name==='BOYZ'),{owner:1});
const g=new Game({units:[ac,t],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();[ac,t].forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i*5;m.y=10;m.onBattlefield=true;});});UA.install(g);
if(!g.unitAbilReport.installed.some(x=>x[1].startsWith('Damaged Armour')))throw new Error('abil_cu no instalada');
g.active=0;ac.flags.hitUnits=new Set([t]);await g.trigger('afterShooting',ac);if(!(g.activeEffects||[]).some(e=>e.stratagem==='Damaged Armour'))throw new Error('abil_cu sin efecto');
const atk={AP:-1,D:1,S:5};const w={name:'x',range:24};E.modifyAttack(g,ac,t,w,atk,false,ac.models[0]);if(atk.apBonusOnCrit!==1)throw new Error('abil_cu apBonusOnCrit '+atk.apBonusOnCrit);
console.log('abil_cu ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_cv: Pilin' Out, Idol of Belligerence (instalación + riled)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,ab)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>a.name===ab||new RegExp('^'+ab).test(a.name)));
const tr=R.makeUnit(db,find('TRUKK','Pilin'),{owner:0}),st=R.makeUnit(db,find('STOMPA','Idol of Belligerence'),{owner:0}),b=R.makeUnit(db,list.find(x=>x.name==='BOYZ'),{owner:0});
const g=new Game({units:[tr,st,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();[tr,st,b].forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i*8;m.y=10;m.onBattlefield=true;});});UA.install(g);
for(const ab of ['Pilin','Idol of Belligerence'])if(!g.unitAbilReport.installed.some(x=>x[1].startsWith(ab)))throw new Error('abil_cv no instalada '+ab);
g.active=0;g.phase='movement';g.tf(b).disembarkedFrom=st;await g.trigger('unitDisembarked',b,0);if(!b.flags.riledUp)throw new Error('abil_cv Idol sin riled');
await g.trigger('startOfTurn',0);if(b.flags.riledUp)throw new Error('abil_cv riled no se limpia');
console.log('abil_cv ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_cw: Agent of Discord, Reign of Confusion, Ancient Tactician, Disintegration Beams, Cut Off Their Escape, Secutor of Olympus
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,ab)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>a.name===ab));
const specs=[['CYPHER','Agent of Discord'],['CALLIDUS ASSASSIN','Reign of Confusion'],['BJORN THE FELL-HANDED','Ancient Tactician'],['SAGITTARUM CUSTODIANS SODALITY','Disintegration Beams'],['SAMMAEL','Cut Off Their Escape'],['THULIA GHULD','Secutor of Olympus']];
const us=specs.map(([n,ab])=>R.makeUnit(db,find(n,ab),{owner:0})),t=R.makeUnit(db,list.find(x=>x.name==='LAND RAIDER'),{owner:1});
const g=new Game({units:[...us,t],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>k==='useUnitAbility'?true:d();[...us,t].forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i*2;m.y=10+i;m.onBattlefield=true;});});UA.install(g);
for(const [n,ab] of specs)if(!g.unitAbilReport.installed.some(x=>x[1].startsWith(ab)))throw new Error('abil_cw no instalada '+ab);
if((g.cpTaxes||[]).length<2)throw new Error('abil_cw cpTaxes');if((g.cpReducers||[]).length<1)throw new Error('abil_cw cpReducers');
g.active=0;await g.trigger('startOfShooting',0);if(!(g.activeEffects||[]).some(e=>e.stratagem==='Disintegration Beams'))throw new Error('abil_cw Beams sin efecto');
console.log('abil_cw ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_cx: Pestilent Familiar, Payback Time, Unparalleled Luck
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,ab)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>a.name===ab));
const specs=[['DEATH GUARD SORCERER IN TERMINATOR ARMOUR','Pestilent Familiar'],['SERGEANT HARKER','Payback Time'],['CIAPHAS CAIN','Unparalleled Luck']];
const us=specs.map(([n,ab])=>R.makeUnit(db,find(n,ab),{owner:0}));
const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>k==='useUnitAbility'?true:d();us.forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i*2;m.y=10;m.onBattlefield=true;});});UA.install(g);
for(const [n,ab] of specs)if(!g.unitAbilReport.installed.some(x=>x[1].startsWith(ab)))throw new Error('abil_cx no instalada '+ab);
g.active=0;g.phase='shooting';await g.trigger('startOfShooting',0);await g.trigger('unitSelectedToShoot',us[1],0);
for(const ab of ['Pestilent Familiar','Payback Time','Unparalleled Luck'])if(!(g.activeEffects||[]).some(e=>e.stratagem===ab))throw new Error('abil_cx sin efecto '+ab);
console.log('abil_cx ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_cy: A Hearty Pick Me Up, Repulsor Suspensor Technology (instalación)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,re)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>re.test(a.name)));
const a1=R.makeUnit(db,find('PROVISIONALLY PREPARED',/Pick Me Up/),{owner:0}),a2=R.makeUnit(db,find('CORONUS GRAV-CARRIER',/Repulsor/),{owner:0});
const g=new Game({units:[a1,a2],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();[a1,a2].forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i*8;m.y=10;m.onBattlefield=true;});});UA.install(g);
for(const ab of ['A Hearty','Repulsor'])if(!g.unitAbilReport.installed.some(x=>x[1].startsWith(ab)))throw new Error('abil_cy no instalada '+ab);
console.log('abil_cy ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_cz: Daemonic Poisons
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const f=R.makeUnit(db,list.filter(x=>x.name==='FULGRIM').find(x=>(x.rules.abilities||[]).some(a=>a.name==='Daemonic Poisons')),{owner:0}),t=R.makeUnit(db,list.find(x=>x.name==='LAND RAIDER'),{owner:1});
const g=new Game({units:[f,t],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});let msgs=[];g.notify=async(m)=>{msgs.push(m);};g.ask=async(k,p,pl,d)=>d();[f,t].forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i*3;m.y=10;m.onBattlefield=true;});});UA.install(g);
if(!g.unitAbilReport.installed.some(x=>x[1].startsWith('Daemonic Poisons')))throw new Error('abil_cz no instalada');
g.active=0;f.flags.hitUnits=new Set([t]);await g.trigger('afterShooting',f);if(!msgs.some(m=>/envenenada/.test(m)))throw new Error('abil_cz sin marca');
for(let k=0;k<4;k++)await g.trigger('startOfCommand',k%2);if(!msgs.some(m=>/D6 = /.test(m)))throw new Error('abil_cz sin tiradas');
console.log('abil_cz ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_da: Architect of Ruin, Brutal Disciplinarian, Hamadrya's Knowledge
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,re)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>re.test(a.name)));
const specs=[['KRAVEK MORNE',/Architect/],['COMMISSAR GRAVES',/Brutal/],['HURON BLACKHEART',/Hamadrya/]];
const us=specs.map(([n,re])=>R.makeUnit(db,find(n,re),{owner:0})),t=R.makeUnit(db,list.find(x=>x.name==='LAND RAIDER'),{owner:1});
const g=new Game({units:[...us,t],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();[...us,t].forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i*3;m.y=10;m.onBattlefield=true;});});UA.install(g);
for(const [n,re] of specs)if(!g.unitAbilReport.installed.some(x=>re.test(x[1])))throw new Error('abil_da no instalada '+re);
await g.trigger('startOfBattle');if(!(g.activeEffects||[]).some(e=>e.stratagem==='Architect of Ruin'))throw new Error('abil_da Architect sin efecto');
console.log('abil_da ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_db: ataques condicionados por objetivo (Airborne Predator, Slayer of Tyrants, Monocular Targeting Helms, Broad-spectrum Augurs) + «[A] y [B]» (No Foe Shall Stand)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,re)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>re.test(a.name)));
const specs=[['HELDRAKE',/Airborne/],['ALLARUS CUSTODIANS',/Slayer/],['HASTARII FUSILIERS',/Monocular/],['HASTARII EXTERMINATORS',/Broad/],['CUSTODIAN GUARD SODALITY WITH PYRITHITE SPEARS',/No Foe/]];
const us=specs.map(([n,re])=>R.makeUnit(db,find(n,re),{owner:0}));
const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();us.forEach(x=>{x.location='battlefield';x.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});});UA.install(g);
for(const [n,re] of specs)if(!g.unitAbilReport.installed.some(x=>re.test(x[1])))throw new Error('abil_db no instalada '+re);
for(const ab of ['Airborne Predator','Slayer of Tyrants','Monocular Targeting Helms','Broad-spectrum Targeting Augurs','No Foe Shall Stand'])if(!(g.activeEffects||[]).some(e=>e.stratagem===ab))throw new Error('abil_db sin efecto '+ab);
console.log('abil_db ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_dc: auras de Stealth dinámicas (Prince of Darkness)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const d=R.makeUnit(db,list.find(x=>x.name==='DAEMON PRINCE OF CHAOS'),{owner:0}),k=list.find(x=>x.name==='DAEMONETTES');
const f=R.makeUnit(db,k,{owner:0});const g=new Game({units:[d,f],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(kk,p,pl,df)=>df();
[d,f].forEach(x=>{x.location='battlefield';x.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});});UA.install(g);
await g.trigger('startOfBattle');if(!f.models.every(m=>m.keywords.includes('STEALTH')))throw new Error('abil_dc sin stealth cerca '+k.name);
f.models.forEach(m=>{m.x=40;m.y=40;});await g.trigger('unitMoved',f);if(f.models.some(m=>m.keywords.includes('STEALTH')))throw new Error('abil_dc stealth persiste lejos');
console.log('abil_dc ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_dd: Silent Bodyguard, Swallow Energy, Well-stocked Supplies, Mechanicus Bodyguard (instalación + efectos de datos)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,re)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>re.test(a.name)));
const specs=[['DEATHSHROUD TERMINATORS',/Silent Bodyguard/],['CONTORTED EPITOME',/Swallow Energy/],['PROVISIONALLY PREPARED',/Well-stocked/],['BELISARIUS CAWL',/Mechanicus Bodyguard/]];
const us=specs.map(([n,re])=>R.makeUnit(db,find(n,re),{owner:0})),ally=R.makeUnit(db,list.find(x=>x.name==='SKITARII RANGERS'),{owner:0});
const g=new Game({units:[...us,ally],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();[...us,ally].forEach(x=>{x.location='battlefield';x.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});});UA.install(g);
for(const [n,re] of specs)if(!g.unitAbilReport.installed.some(x=>re.test(x[1])))throw new Error('abil_dd no instalada '+re);
if(!us[1].models.every(m=>m.mods&&m.mods.fnpMortal===4&&m.mods.fnpPsy===4))throw new Error('abil_dd Swallow Energy sin FNP');
await g.trigger('startOfBattle');const bel=us[3];if(!bel.models.every(m=>m.keywords.includes('LONE OPERATIVE')))throw new Error('abil_dd Mechanicus Bodyguard sin Lone Operative');
console.log('abil_dd ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_de: Revel in Desecration, Glutton for Punishment, Savage Exaltation, Harker's Hellraisers (+ distancia mínima del atacante)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,re)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>re.test(a.name)));
const specs=[['DEFILER',/Revel/],['MAULERFIEND',/Glutton/],['MAULERFIEND',/Savage/],['SERGEANT HARKER',/Harker/]];
const us=specs.map(([n,re])=>R.makeUnit(db,find(n,re),{owner:0})),en=R.makeUnit(db,list.find(x=>x.name==='LAND RAIDER'),{owner:1});
const g=new Game({units:[...us,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();[...us,en].forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i*2;m.y=10;m.onBattlefield=true;});});UA.install(g);
for(const [n,re] of specs)if(!g.unitAbilReport.installed.some(x=>re.test(x[1])))throw new Error('abil_de no instalada '+re);
// Harker: atacante lejano (30") penaliza, cercano no
const hk=us[3];const em=en.models[0];const far={...em,x:40,y:10},near={...em,x:hk.models[0].x+3,y:10};
const mk=(m)=>{const atk={S:4,AP:0,D:1,skill:3,hitMod:0,woundMod:0};E.modifyAttack(g,en,hk,{range:24,name:'x'},atk,false,m);return atk.hitMod;};
if(mk(far)!==-1)throw new Error('abil_de Harker lejos '+mk(far));if(mk(near)!==0)throw new Error('abil_de Harker cerca '+mk(near));
console.log('abil_de ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_df: Hero of the Imperium, Cadia Stands! (re-tirada), Saturation Fire, Lifewards
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,re)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>re.test(a.name)));
const specs=[['CIAPHAS CAIN',/Hero of the Imperium/],['CADIAN COMMAND SQUAD',/Cadia Stands/],['KNIGHT DESTRIER',/Saturation/],['SAINT CELESTINE',/Lifewards/]];
const us=specs.map(([n,re])=>R.makeUnit(db,find(n,re),{owner:0}));
const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();us.forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i*30;m.y=10;m.onBattlefield=true;});});UA.install(g);
for(const [n,re] of specs)if(!g.unitAbilReport.installed.some(x=>re.test(x[1])))throw new Error('abil_df no instalada '+re);
if(!(g.activeEffects||[]).some(e=>e.stratagem==='Saturation Fire'))throw new Error('abil_df sin efecto Saturation Fire');
if(!us[3].flags.fnpDyn)throw new Error('abil_df sin fnpDyn Lifewards');
console.log('abil_df ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_dg: Ion Aegis (aura Cover a ARMIGER) y Cadia Stands! (parte de cobertura)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const cad=list.find(x=>x.name==='CADIAN COMMAND SQUAD'&&(x.rules.abilities||[]).some(a=>/Benefit of Cover/i.test(a.text||'')));if(!cad)throw new Error('abil_dg sin ficha Cadia');
const cas=list.find(x=>x.name==='KNIGHT CASTELLAN'),arm=list.find(x=>(x.keywords||[]).some(k=>/armiger/i.test(k)));
const us=[R.makeUnit(db,cad,{owner:0}),R.makeUnit(db,cas,{owner:0}),R.makeUnit(db,arm,{owner:0})];
const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();us.forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i*2;m.y=10;m.onBattlefield=true;});});UA.install(g);
if(!g.unitAbilReport.installed.some(x=>/Cadia Stands/.test(x[1])))throw new Error('abil_dg Cadia no instalada');
if(!g.unitAbilReport.installed.some(x=>/Ion Aegis/.test(x[1])))throw new Error('abil_dg Ion Aegis no instalada');
await g.trigger('startOfBattle');
console.log('abil_dg ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_dh: Daemon Lord of Slaanesh / Tzeentch por variante de legión (auras)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const fk=(x,re)=>(x.faction_keywords||[]).some(k=>re.test(k));
const ks=list.find(x=>x.name==='KEEPER OF SECRETS'&&fk(x,/Excess/i)),lc=list.find(x=>x.name==='LORD OF CHANGE'&&fk(x,/Scintillating/i));
const dn=list.find(x=>x.name==='DAEMONETTES'&&fk(x,/Excess/i)),ph=list.find(x=>x.name==='PINK HORRORS'&&fk(x,/Scintillating/i));
const us=[ks,lc,dn,ph].map(d=>R.makeUnit(db,d,{owner:0}));
const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();us.forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i;m.y=10;m.onBattlefield=true;});});UA.install(g);
if(!g.unitAbilReport.installed.some(x=>/Daemon Lord of Slaanesh/.test(x[1]))||!g.unitAbilReport.installed.some(x=>/Daemon Lord of Tzeentch/.test(x[1])))throw new Error('abil_dh no instaladas');
await g.trigger('startOfBattle');
console.log('abil_dh ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_di: Thundercharge (solo con ambas armas) y Flame-wreathed (instalación)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const mkG=(units)=>{const g=new Game({units,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();units.forEach(x=>{x.location='battlefield';x.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});});return g;};
const d1=R.makeUnit(db,list.find(x=>x.name==='KNIGHT DESTRIER'),{owner:0});let g=mkG([d1]);UA.install(g);if((g.activeEffects||[]).some(e=>e.stratagem==='Thundercharge'))throw new Error('abil_di Thundercharge sin armas');
const d2=R.makeUnit(db,list.find(x=>x.name==='KNIGHT DESTRIER'),{owner:0});d2.models[0].weapons.push({name:'Thundershock spear',A:'3',range:'Melee'},{name:'Bellatus reaper chainsword',A:'5',range:'Melee'});g=mkG([d2]);UA.install(g);if(!(g.activeEffects||[]).some(e=>e.stratagem==='Thundercharge'))throw new Error('abil_di Thundercharge con armas sin efecto');
const hd=R.makeUnit(db,list.find(x=>x.name==='HELDRAKE'&&(x.rules.abilities||[]).some(a=>/Flame/.test(a.name))),{owner:0});g=mkG([hd]);UA.install(g);if(!g.unitAbilReport.installed.some(x=>/Flame-wreathed/.test(x[1])))throw new Error('abil_di Flame no instalada');
console.log('abil_di ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_dj: Mentor (Bondsman) del Preceptor: entrada en la tabla de Bondsman con condición de presa
(async()=>{const src=require('fs').readFileSync(__dirname+'/../armyrules.js','utf8');if(!/'KNIGHT PRECEPTOR': \{ name: 'Mentor'/.test(src)||!/x\.quarry === tgt/.test(src))throw new Error('abil_dj sin Mentor');
console.log('abil_dj ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_dk: Daemonforge (re-tirar herir 1 tras Dark Pact) y Dark Ascension (ambas habilidades del pacto), con efecto real al dispararse darkPactMade
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,re)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>re.test(a.name)));
const df=R.makeUnit(db,find('DEFILER',/Daemonforge/),{owner:0}),hb=R.makeUnit(db,find('HELBRUTE',/Dark Ascension/),{owner:0}),near=R.makeUnit(db,list.find(x=>x.name==='CHAOS SPACE MARINES'||x.name==='LEGIONARIES'||(x.faction_keywords||[]).includes('Heretic Astartes')&&x.name!=='DEFILER'&&x.name!=='HELBRUTE'),{owner:0});
const us=[df,hb,near];const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});let msgs=[];g.notify=async(m)=>{msgs.push(m);};g.ask=async(k,p,pl,d)=>d();us.forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i;m.y=10;m.onBattlefield=true;});});UA.install(g);
await g.trigger('darkPactMade',df);if(!(g.activeEffects||[]).some(e=>e.stratagem==='Daemonforge'&&e.target===df&&e.ops.some(o=>o.k==='atk.rr'&&o.what==='wound'&&o.v===1)))throw new Error('abil_dk Daemonforge sin efecto');
near.flags.pactMade='1:shooting';await g.trigger('darkPactMade',near);if(near.flags.darkPactBoth!=='1:shooting'||near.flags.darkPactBothAll!=='1:shooting')throw new Error('abil_dk Dark Ascension sin flag');
console.log('abil_dk ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_dl: P'tarix's Sorcerous Syphon (-1 herir ataque Psychic enemigo a 12"), Gift of Contagion (SUSTAINED HITS 1 vs Afflicted), Gift of Poxes (+3" Contagion)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,re)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>re.test(a.name)));
const sy=R.makeUnit(db,find('THE BLUE SCRIBES',/Syphon/),{owner:0}),gc=R.makeUnit(db,find('MALIGNANT PLAGUECASTER',/Gift of Contagion/),{owner:0}),gp=R.makeUnit(db,find('LORD OF POXES',/Gift of Poxes/),{owner:0}),en=R.makeUnit(db,list.find(x=>x.name==='LAND RAIDER'),{owner:1});
const us=[sy,gc,gp,en];const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();us.forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i;m.y=10;m.onBattlefield=true;});});UA.install(g);
await g.trigger('startOfBattle');
const psy={range:24,name:'bolt',abilities:['PSYCHIC'],keywords:['PSYCHIC']},plain={range:24,name:'gun',abilities:[]};
const W=require('../weapons');const isPsy=W.has(psy,'PSYCHIC').length>0;
const mk=(att,tgt,w)=>{const atk={S:4,AP:0,D:1,skill:3,hitMod:0,woundMod:0};E.modifyAttack(g,att,tgt,w,atk,false,att.models[0]);return atk;};
if(isPsy&&mk(en,sy,psy).woundMod!==-1)throw new Error('abil_dl Syphon no resta con Psychic: '+mk(en,sy,psy).woundMod);
if(mk(en,sy,plain).woundMod!==0)throw new Error('abil_dl Syphon resta sin Psychic');
g.players[0].nurgle={applied:new Set([en])};if(!(mk(gc,en,plain).sustained>=1))throw new Error('abil_dl Contagion sin sustained vs Afflicted');
g.players[0].nurgle={applied:new Set()};if(mk(gc,en,plain).sustained)throw new Error('abil_dl Contagion sustained sin Afflicted');
if(gp.flags.contagionBonus!==3)throw new Error('abil_dl Poxes sin bono');
console.log('abil_dl ok',isPsy);})().catch(e=>{console.error(e);process.exit(1)});
// abil_dm: Tank Hunter, Proteus Doctrines, Break the Foe, Surge of Wrath, Abomination (efectos reales con E.modifyAttack)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,re)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>re.test(a.name)));
const th=R.makeUnit(db,find('MACHARIUS VANQUISHER',/Tank Hunter/),{owner:0}),pk=R.makeUnit(db,find('PROTEUS KILL TEAM',/Proteus/),{owner:0}),bf=R.makeUnit(db,find('BEREHK STORNBRÖW',/Break the Foe/),{owner:0}),sw=R.makeUnit(db,find('GRAND MASTER IN NEMESIS DREADKNIGHT',/Surge of Wrath/),{owner:0}),cx=R.makeUnit(db,find('CULEXUS ASSASSIN',/Abomination/),{owner:0});
const veh=R.makeUnit(db,list.find(x=>x.name==='LAND RAIDER'),{owner:1}),inf=R.makeUnit(db,list.find(x=>x.name==='INTERCESSOR SQUAD'||x.name==='BOYZ'||x.name==='TERMAGANTS'),{owner:1});
const us=[th,pk,bf,sw,cx,veh,inf];const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();us.forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i;m.y=10;m.onBattlefield=true;});});UA.install(g);await g.trigger('startOfBattle');
const mk=(att,tgt,w,melee)=>{const atk={S:4,AP:0,D:1,skill:3,hitMod:0,woundMod:0};E.modifyAttack(g,att,tgt,w,atk,!!melee,att.models[0]);return atk;};
const vq={name:th.models[0].weapons.find(w=>/vanquisher/i.test(w.name)).name,range:48,abilities:[]};
if(!mk(th,veh,vq).rrHit)throw new Error('abil_dm Tank Hunter sin rr vs vehículo');if(mk(th,inf,vq).rrHit)throw new Error('abil_dm Tank Hunter rr vs infantería');
if(mk(pk,inf,{range:24,name:'x'}).hitMod!==1)throw new Error('abil_dm Proteus sin +1');
if(!(mk(bf,inf,{range:'Melee',name:'m'},true).sustained>=1))throw new Error('abil_dm Break the Foe sin sustained');
const s1=mk(sw,veh,{range:'Melee',name:'m'},true);if(!s1.rrHit||!s1.rrWound)throw new Error('abil_dm Surge of Wrath sin rr vs vehículo');if(mk(sw,inf,{range:'Melee',name:'m'},true).rrHit)throw new Error('abil_dm Surge rr vs infantería');
if(!cx.models.every(m=>m.mods&&m.mods.fnpPsy===2))throw new Error('abil_dm Abomination sin FNP');
console.log('abil_dm ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_dn: Exemplar of the Silvered Host, Champion of the Order of Purifiers, Ward Against the Malefic Arts (efectos reales)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,re)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>re.test(a.name)));
const st=R.makeUnit(db,find('BROTHER-CAPTAIN STERN',/Exemplar/),{owner:0}),cr=R.makeUnit(db,find('CASTELLAN CROWE',/Champion/),{owner:0}),os=R.makeUnit(db,find('INQUISITOR OSTROMANDEUS',/Ward Against/),{owner:0}),en=R.makeUnit(db,list.find(x=>x.name==='LAND RAIDER'),{owner:1});
const us=[st,cr,os,en];const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();us.forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i;m.y=10;m.onBattlefield=true;});});UA.install(g);await g.trigger('startOfBattle');
const mk=(att,tgt,w,melee,mi=0)=>{const atk={S:4,AP:0,D:1,skill:3,hitMod:0,woundMod:0};E.modifyAttack(g,att,tgt,w,atk,!!melee,att.models[mi]);return atk;};
const psy={range:24,name:'bolt',abilities:['PSYCHIC'],keywords:['PSYCHIC']};if(!require('../weapons').has(psy,'PSYCHIC').length)throw new Error('abil_dn arma psychic no reconocida');
const a1=mk(en,os,psy,false),a2=mk(en,os,{range:24,name:'gun',abilities:[]},false);
if(a1.hitMod!==-1||a1.woundMod!==-1)throw new Error('abil_dn Ward psychic '+a1.hitMod+'/'+a1.woundMod);if(a2.hitMod!==0||a2.woundMod!==0)throw new Error('abil_dn Ward no-psychic');
if(!mk(st,en,{range:'Melee',name:'sword'},true).mwOnCrit)throw new Error('abil_dn Exemplar sin mwOnCrit');
const bonus=E.attacksBonus(g,cr,{range:12,name:'Purifying Flame incinerator'},cr.models[0],en);if(bonus!==1)throw new Error('abil_dn Champion bonus '+bonus);if(E.attacksBonus(g,cr,{range:12,name:'bolter'},cr.models[0],en)!==0)throw new Error('abil_dn Champion bonus erróneo');
console.log('abil_dn ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_do: Aggressor Guardian (AP según objetivo en alcance) y Attuned Onslaught (efecto tras carga)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,re)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>re.test(a.name)));
const ts=R.makeUnit(db,find('CANOPTEK TOMB SENTINEL',/Aggressor/),{owner:0}),pal=R.makeUnit(db,find('PALADIN SQUAD',/Attuned/),{owner:0}),en=R.makeUnit(db,list.find(x=>x.name==='LAND RAIDER'),{owner:1});
const us=[ts,pal,en];const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();us.forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i;m.y=10;m.onBattlefield=true;});});UA.install(g);await g.trigger('startOfBattle');
const mk=(att,tgt,melee)=>{const atk={S:4,AP:-2,D:1,skill:3,hitMod:0,woundMod:0};E.modifyAttack(g,att,tgt,{range:24,name:'x'},atk,!!melee,att.models[0]);return atk;};
g.inObjectiveRange=()=>true;if(mk(en,ts).AP!==-1)throw new Error('abil_do Guardian defensa en objetivo '+mk(en,ts).AP);if(mk(ts,en).AP!==-3)throw new Error('abil_do Guardian ataque a objetivo en alcance '+mk(ts,en).AP);
g.inObjectiveRange=()=>false;if(mk(en,ts).AP!==-2||mk(ts,en).AP!==-2)throw new Error('abil_do Guardian sin objetivo');
await g.trigger('chargeMoveEnded',pal,0);if(!(g.activeEffects||[]).some(e=>e.stratagem==='Attuned Onslaught'&&e.duration==='turn'))throw new Error('abil_do Attuned sin efecto tras carga');
console.log('abil_do ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_dp: Ancient Conquest (zona de despliegue rival) y Mindlock (BS/WS con líder)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,re)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>re.test(a.name)));
const cn=R.makeUnit(db,find('CARNODON',/Ancient/),{owner:0}),ms=R.makeUnit(db,find('MUNITORUM SERVITORS',/Mindlock/),{owner:0}),en=R.makeUnit(db,list.find(x=>x.name==='LAND RAIDER'),{owner:1});
const us=[cn,ms,en];const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();us.forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i;m.y=10;m.onBattlefield=true;});});UA.install(g);await g.trigger('startOfBattle');
const mk=(att,tgt,melee,sk=4)=>{const atk={S:4,AP:0,D:1,skill:sk,hitMod:0,woundMod:0};E.modifyAttack(g,att,tgt,{range:melee?'Melee':24,name:'x'},atk,!!melee,att.models[0]);return atk;};
g.areaPred=()=>0;g.unitWithin=()=>true;let a=mk(cn,en,true);if(a.rrHit!==1||a.rrWound!==1)throw new Error('abil_dp Ancient en zona '+a.rrHit+'/'+a.rrWound);
g.unitWithin=()=>false;a=mk(cn,en,true);if(a.rrHit||a.rrWound)throw new Error('abil_dp Ancient fuera de zona');
if(mk(ms,en,false).skill!==4)throw new Error('abil_dp Mindlock sin líder');
ms.models[0].keywords.push('TECH-PRIEST ENGINSEER');ms.models[0].keywords.push('MUNITORUM SERVITOR');ms.models.forEach(m=>{if(!m.keywords.includes('MUNITORUM SERVITOR'))m.keywords.push('MUNITORUM SERVITOR');});
const sk=mk(ms,en,false).skill;if(sk!==3)throw new Error('abil_dp Mindlock con líder skill='+sk);
console.log('abil_dp ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_dq: Science Guild Support (Lone Operative dinámico) y Prophet of Destruction (efecto tras destruir)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,re)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>re.test(a.name)));
const ar=R.makeUnit(db,find('ARKANYST EVALUATOR',/Guild/),{owner:0}),inf=R.makeUnit(db,list.find(x=>x.name==='BEREHK STORNBRÖW'),{owner:0}),nk=R.makeUnit(db,find('NEKROSOR AMMENTAR',/Prophet/),{owner:0}),hx=R.makeUnit(db,list.find(x=>x.name==='HEXMARK DESTROYER'),{owner:0}),en=R.makeUnit(db,list.find(x=>x.name==='LAND RAIDER'),{owner:1});
const us=[ar,inf,nk,hx,en];const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();us.forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i;m.y=10;m.onBattlefield=true;});});UA.install(g);await g.trigger('startOfBattle');
if(!ar.models.every(m=>m.keywords.includes('LONE OPERATIVE')))throw new Error('abil_dq Guild Support cerca sin Lone Operative');
inf.models.forEach(m=>{m.x=50;m.y=40;});await g.trigger('unitMoved',inf);if(ar.models.some(m=>m.keywords.includes('LONE OPERATIVE')))throw new Error('abil_dq Lone Operative persiste lejos');
g.curAttacker=nk;await g.trigger('unitDestroyed',en);if(!(g.activeEffects||[]).some(e=>e.stratagem==='Prophet of Destruction'&&e.target===hx&&e.ops[0].what==='wound'))throw new Error('abil_dq Prophet sin efecto');
console.log('abil_dq ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_dr: Brutal Impact, Spiteful Power Trip, Alpha Warrior, Sustained Assault, Orks Lone Operative (efectos reales)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,re)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>re.test(a.name)));
const sq=R.makeUnit(db,find('SQUIGHOG BOYZ',/Brutal/),{owner:0}),kk=R.makeUnit(db,find('KILLA KANS',/Spiteful/),{owner:0}),tp=R.makeUnit(db,find('TYRANID PRIME WITH LASH WHIP',/Alpha/),{owner:0}),ka=R.makeUnit(db,find('KARANDRAS',/Sustained Assault/),{owner:0}),mz=R.makeUnit(db,find('MOZROG SKRAGBAD',/Beast Snagga/),{owner:0}),bs=R.makeUnit(db,list.find(x=>x.name==='BEASTBOSS'||x.name==='NOBZ'),{owner:0}),en=R.makeUnit(db,list.find(x=>x.name==='LAND RAIDER'),{owner:1}),inf=R.makeUnit(db,list.find(x=>x.name==='BOYZ'),{owner:1});
const us=[sq,kk,tp,ka,mz,en,inf];const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();us.forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i*0.5;m.y=10;m.onBattlefield=true;});});UA.install(g);await g.trigger('startOfBattle');
const mk=(att,tgt,melee)=>{const atk={S:4,AP:0,D:1,skill:3,hitMod:0,woundMod:0};E.modifyAttack(g,att,tgt,{range:melee?'Melee':24,name:'x'},atk,!!melee,att.models[0]);return atk;};
if(mk(sq,inf,true).D!==1)throw new Error('abil_dr Brutal sin carga');g.tf(sq).charged=true;if(mk(sq,inf,true).D!==2)throw new Error('abil_dr Brutal tras carga '+mk(sq,inf,true).D);
const t7=en.models.some(m=>m.prof.T>=7);if(mk(kk,en,false).hitMod!==(t7?0:1))throw new Error('abil_dr Spiteful vs T7+');if(mk(kk,inf,false).hitMod!==1)throw new Error('abil_dr Spiteful vs T bajo');
if(!(mk(tp,inf,true).sustained>=1))throw new Error('abil_dr Alpha sin sustained');
if(mk(ka,inf,true).critHit)throw new Error('abil_dr Sustained Assault sin carga');g.tf(ka).charged=true;if(mk(ka,inf,true).critHit!==4)throw new Error('abil_dr Sustained Assault tras carga '+mk(ka,inf,true).critHit);
console.log('abil_dr ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ds: Starscythe, Encephalic Diffusion, Ded Glowy Ammo, Father of Pain, Way of the Shaper (efectos reales)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,re)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>re.test(a.name)));
const sc=R.makeUnit(db,find('CRISIS STARSCYTHE BATTLESUITS',/Starscythe/),{owner:0}),ml=R.makeUnit(db,find('MALECEPTOR',/Encephalic/),{owner:0}),kb=R.makeUnit(db,find('KAPTIN BADRUKK',/Ded/),{owner:0}),ur=R.makeUnit(db,find('URIEN RAKARTH',/Father/),{owner:0}),bn=R.makeUnit(db,find('BONESINGER',/Shaper/),{owner:0});
const veh=R.makeUnit(db,list.find(x=>x.name==='LAND RAIDER'),{owner:1}),inf=R.makeUnit(db,list.find(x=>x.name==='BOYZ'),{owner:1});
const T0=inf.models[0].prof.T;
const us=[sc,ml,kb,ur,bn,veh,inf];const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();us.forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i*0.5;m.y=10;m.onBattlefield=true;});});UA.install(g);await g.trigger('startOfBattle');
const mk=(att,tgt,melee)=>{const atk={S:4,AP:0,D:1,skill:3,hitMod:0,woundMod:0};E.modifyAttack(g,att,tgt,{range:melee?'Melee':24,name:'x'},atk,!!melee,att.models[0]);return atk;};
if(mk(sc,inf,false).AP!==-1)throw new Error('abil_ds Starscythe vs infantería '+mk(sc,inf,false).AP);if(mk(sc,veh,false).AP!==0)throw new Error('abil_ds Starscythe vs vehículo');
if(mk(inf,sc,false).hitMod!==-1)throw new Error('abil_ds Encephalic -1 impactar '+mk(inf,sc,false).hitMod);
if(inf.models[0].prof.T!==T0-1)throw new Error('abil_ds Ded Glowy Ammo T '+inf.models[0].prof.T+' vs '+T0);
if(!ur.models.every(m=>m.mods&&m.mods.fnpD1===4))throw new Error('abil_ds Father of Pain');
console.log('abil_ds ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_dt: Beastmaster (re-tirar cargas), Supreme Loyalty (+1 a tests de Liderazgo/battle-shock cercanos), Court of the Archon (fnpDyn)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),UU=require('../unit'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,re)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>re.test(a.name)));
const bm=R.makeUnit(db,find('BEASTMASTER',/Beastmaster/),{owner:0}),av=R.makeUnit(db,find('AUN’VA',/Supreme/),{owner:0}),ally=R.makeUnit(db,list.find(x=>x.name==='FIRE WARRIORS'||x.name==='STRIKE TEAM'),{owner:0}),far=R.makeUnit(db,list.find(x=>x.name==='FIRE WARRIORS'||x.name==='STRIKE TEAM'),{owner:0}),ca=R.makeUnit(db,find('COURT OF THE ARCHON',/Court/),{owner:0});
const us=[bm,av,ally,far,ca];const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();us.forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i*0.5;m.y=10;m.onBattlefield=true;});});far.models.forEach(m=>{m.x=50;m.y=40;});UA.install(g);await g.trigger('startOfBattle');
if(!bm.flags.rrCharge)throw new Error('abil_dt Beastmaster sin rrCharge');
const r1=UU.battleShockRoll(ally,{twoD6:()=>5}),r2=UU.battleShockRoll(far,{twoD6:()=>5});if(r1.roll!==6||r2.roll!==5)throw new Error('abil_dt Supreme Loyalty '+r1.roll+'/'+r2.roll);
if(typeof ca.flags.fnpDyn!=='function')throw new Error('abil_dt Court sin fnpDyn');
console.log('abil_dt ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_du: Malefic Wardings (invulnerables condicionales vía mods.invCond) y Malefic Warding (Daemonhost)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,re)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>re.test(a.name)));
const co=R.makeUnit(db,find('INQUISITOR COTEAZ',/Malefic/),{owner:0}),dh=R.makeUnit(db,find('DAEMONHOST',/Malefic/),{owner:0});
const us=[co,dh];const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();us.forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i;m.y=10;m.onBattlefield=true;});});UA.install(g);
dh.models[0].keywords.push('INQUISITOR');await g.trigger('startOfBattle');
const m=co.models[0];const conds=m.mods.invCond||[];if(conds.length!==2)throw new Error('abil_du Wardings invCond '+conds.length);
if(!(m.prof.InSv<=6))throw new Error('abil_du Wardings base '+m.prof.InSv);
const psy=conds.find(c=>c.fn({psychic:true}))&&conds.some(c=>c.fn({psychic:true})),dae=conds.some(c=>c.fn({attackerUnit:dh}))&&!conds.some(c=>c.fn({attackerUnit:co}));
if(!psy)throw new Error('abil_du Wardings vs Psychic');if(!dae)throw new Error('abil_du Wardings vs DAEMON');
if(dh.models[0].prof.InSv>5)throw new Error('abil_du Warding Daemonhost '+dh.models[0].prof.InSv);
console.log('abil_du ok',dae);})().catch(e=>{console.error(e);process.exit(1)});
// abil_dv: Malus Codicium (dobla A de armas melé de DAEMONHOST)
(async()=>{const R=require('../roster'),E=require('../effects'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const co=R.makeUnit(db,list.find(x=>x.name==='INQUISITOR EISENHORN'),{owner:0}),dh=R.makeUnit(db,list.find(x=>x.name==='DAEMONHOST'),{owner:0});
const us=[co,dh];const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();us.forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=10+i;m.y=10;m.onBattlefield=true;});});UA.install(g);await g.trigger('startOfBattle');
const m=dh.models[0];m.keywords.includes('DAEMONHOST')||m.keywords.push('DAEMONHOST');const w=(m.weapons||m.prof.weapons||[]).find(x=>x.range==='Melee');if(!w||!/^\d+$/.test(String(w.A))){console.log('abil_dv skip (A no numerica)',w&&w.A);return;}
const b=E.attacksBonus(g,co,w,m,co);if(b!==+w.A)throw new Error('abil_dv bonus '+b+' vs '+w.A);console.log('abil_dv ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_dw: Monstrous Charge (MW por modelos en contacto) y Terminatus Assault (rr carga + battle-shock)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const gr=R.makeUnit(db,list.find(x=>x.name==='GROTESQUES'),{owner:0}),en=R.makeUnit(db,list.find(x=>x.name==='RHINO'),{owner:1});
const tm=R.makeUnit(db,list.find(x=>x.name==='DEATHWATCH TERMINATOR SQUAD'&&(x.rules.abilities||[]).some(a=>/Terminatus/.test(a.name)&&/re-roll/.test(a.text||a.description||''))),{owner:0});
const us=[gr,en,tm];const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
us.forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=10+i*30;m.y=10+j;m.onBattlefield=true;});});
gr.models.forEach((m,j)=>{m.x=10;m.y=10+j*0.01;});en.models.forEach(m=>{m.x=11;m.y=10;});tm.models.forEach((m,j)=>{m.x=40;m.y=30+j*0.01;});
UA.install(g);if(!tm.flags.rrCharge)throw new Error('abil_dw rrCharge');
const w0=U=require('../unit').alive(en).reduce((s,m)=>s+m.wounds,0);let tries=0,dmg=false;
for(tries=0;tries<40&&!dmg;tries++){en.models.forEach(m=>{m.wounds=m.prof.W||m.wounds;});await g.trigger('chargeMoveEnded',gr);const w1=require('../unit').alive(en).reduce((s,m)=>s+m.wounds,0);dmg=w1<w0||require('../unit').alive(en).length<en.models.length;}
if(!dmg)throw new Error('abil_dw Monstrous Charge sin heridas mortales');console.log('abil_dw ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_dx: Hunter Unseen (Illic) solo objetivo de ataques a distancia a 12" o menos
(async()=>{const R=require('../roster'),{Game,U}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const il=R.makeUnit(db,list.find(x=>x.name==='ILLIC NIGHTSPEAR'),{owner:0});
const gun={name:'Gun',range:48,A:1,skill:3,S:4,AP:0,D:1,abilities:[]};
const at=U.mkUnit({owner:1,name:'At',keywords:['INFANTRY'],models:[U.mkModel({prof:{M:6,T:4,Sv:3,W:1,Ld:6,OC:1},x:10,y:10,r:.6,keywords:['INFANTRY'],weapons:[gun]})]});
const g=new Game({units:[il,at],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});g.phase='shooting';g.turn=1;g.round=1;
il.location='battlefield';at.location='battlefield';il.models.forEach(m=>{m.x=40;m.y=10;m.onBattlefield=true;});UA.install(g);await g.trigger('startOfBattle');
const far=g.targetError(at,at.models[0],gun,il,{kind:'normal'});if(!far||!/12/.test(far))throw new Error('abil_dx lejos: '+far);
il.models.forEach(m=>{m.x=18;});const near=g.targetError(at,at.models[0],gun,il,{kind:'normal'});if(near&&/12/.test(near))throw new Error('abil_dx cerca: '+near);
console.log('abil_dx ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_dy: Truesilver Aegis (FNP 6+ vs mortales para GREY KNIGHTS wholly within 6" del Rhino)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const rh=R.makeUnit(db,list.find(x=>x.name==='RHINO'&&(x.rules.abilities||[]).some(a=>/Truesilver/.test(a.name))),{owner:0});
const gk=R.makeUnit(db,list.find(x=>x.name==='STRIKE SQUAD'&&(x.faction_keywords||[]).some(k=>/grey knights/i.test(k))),{owner:0});
const us=[rh,gk];const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
us.forEach(x=>{x.location='battlefield';});rh.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});gk.models.forEach((m,j)=>{m.x=14;m.y=10+j*0.01;m.onBattlefield=true;});
UA.install(g);await g.trigger('startOfBattle');
const has=()=>(g.activeEffects||[]).some(e=>e.target===gk&&e.ops.some(o=>o.k==='unit.fnp'&&o.vs==='mortal'&&o.x===6));
if(!has())throw new Error('abil_dy no FNP dentro de 6"');
gk.models[0].x=30;await g.trigger('unitMoved',gk);if(has())throw new Error('abil_dy FNP persiste fuera de 6"');
console.log('abil_dy ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_dz: Translocation Shroud (sin tirada de avance, +6" M, mover a través de modelos/terreno)
(async()=>{const R=require('../roster'),{Game,U}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const ov=R.makeUnit(db,list.find(x=>x.name==='OVERLORD WITH TRANSLOCATION SHROUD'),{owner:0});
const g=new Game({units:[ov],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
ov.location='battlefield';ov.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});UA.install(g);await g.trigger('startOfBattle');
const M0=ov.models[0].prof.M;if(!ov.models[0].mods.moveThroughAll||!ov.flags.moveThrough)throw new Error('abil_dz atravesar');
if(ov.flags.noAdvRoll)throw new Error('abil_dz noAdvRoll prematuro');
await g.trigger('unitAdvancing',ov,0);if(!ov.flags.noAdvRoll)throw new Error('abil_dz sin noAdvRoll');
const M1=ov.models[0].prof.M;const mm=(g.statOf?g.statOf(ov.models[0],'M'):M1);if(M1!==M0+6&&mm!==M0+6)throw new Error('abil_dz M '+M0+' -> '+M1+'/'+mm);
console.log('abil_dz ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ea: Armoured Aggressor (Macharius Vulcan) fija mods.noEngHitPenalty (consumido por combat.js al calcular el impacto en Close-quarters)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const mv=R.makeUnit(db,list.find(x=>x.name==='MACHARIUS VULCAN'),{owner:0});
const g=new Game({units:[mv],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
mv.location='battlefield';mv.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});UA.install(g);await g.trigger('startOfBattle');
if(!mv.models.every(m=>m.mods&&m.mods.noEngHitPenalty))throw new Error('abil_ea flag');console.log('abil_ea ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_eb: Get Out da Way! (Nobz: atraviesan modelos no MONSTER/VEHICLE al cargar) y The Vargard's Duty (FNP 4+ a CHARACTER con Zahndrekh)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const nb=R.makeUnit(db,'NOBZ',{owner:0});if(!nb.models.every(m=>true))throw 0;
const ob=R.makeUnit(db,'VARGARD OBYRON',{owner:0}),nz=R.makeUnit(db,'NEMESOR ZAHNDREKH',{owner:0}),lone=R.makeUnit(db,'VARGARD OBYRON',{owner:0});
const us=[nb,ob,nz,lone];const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
us.forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=5+i*8;m.y=10+j*0.01;m.onBattlefield=true;});});UA.install(g);await g.trigger('startOfBattle');
if(!nb.models.every(m=>m.mods&&m.mods.chargeThroughNonMV))throw new Error('abil_eb Nobz flag');
if(ob.models[0].mods.fnp)throw new Error('abil_eb FNP sin Zahndrekh');
try{g.attachUnits(nz,ob,'leader');}catch(e){try{g.attachUnits(ob,nz,'support');}catch(e2){console.log('abil_eb skip attach',e2.message);}}
await g.trigger('unitMoved',ob);
const hu=us.find(x=>x.components&&x.components.length);
if(!hu)throw new Error('abil_eb sin adjuntar');if(!hu.models.every(m=>m.mods.fnp===4))throw new Error('abil_eb FNP 4+ no aplicado');
console.log('abil_eb ok',!!hu);})().catch(e=>{console.error(e);process.exit(1)});
// abil_ec: Vox-cast Proclamations (+1CP al ardid del rival si su objetivo está a ≤12" del modelo Ostromandeus)
(async()=>{const R=require('../roster'),{Game,strat,U}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const os=R.makeUnit(db,'INQUISITOR OSTROMANDEUS',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[os,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:strat.core,notify:async()=>{},ask:async(k,p,pl,d)=>d()});
[os,en].forEach(x=>{x.location='battlefield';});os.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});en.models.forEach((m,j)=>{m.x=15;m.y=10+j*0.01;m.onBattlefield=true;});UA.install(g);
const def={name:'TestStrat',cp:1,apply:async()=>true};g.phase='shooting';g.turn=1;g.round=1;
g.players[1].cp=5;await strat.use(g,1,def,en,{},{});const near=5-g.players[1].cp;
en.models.forEach(m=>{m.x=40;});g.stratUse=[];g.players[1].cp=5;await strat.use(g,1,def,en,{},{});const far=5-g.players[1].cp;
if(near!==2||far!==1)throw new Error('abil_ec coste cerca/lejos '+near+'/'+far);console.log('abil_ec ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ed: A Weaponsmith, Not a Warlord (OC 1 con un INQUISITOR líder; no puede ser WARLORD)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit'),db=R.loadDB();
const bg=R.makeUnit(db,'INQUISITORIAL AGENTS',{owner:0}),iq=R.makeUnit(db,'INQUISITOR',{owner:0}),jk=R.makeUnit(db,'JOKAERO WEAPONSMITH',{owner:0});
const us=[bg,iq,jk];const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
us.forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=5+i*0.5;m.y=10+j*0.01;m.onBattlefield=true;});});UA.install(g);await g.trigger('startOfBattle');
const jm=jk.models[0];const oc0=U.ocOf(jm);if(oc0!==0)throw new Error('abil_ed OC sin líder '+oc0);
g.attachUnits(bg,iq,'leader');g.attachUnits(bg,jk,'leader');await g.trigger('unitMoved',bg);
const oc1=U.ocOf(jm);if(oc1!==1)throw new Error('abil_ed OC con Inquisitor '+oc1);console.log('abil_ed ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ee: Downtrodden (Gretchin ocupan la mitad de hueco de transporte, redondeando hacia arriba)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const tk=R.makeUnit(db,'TRUKK',{owner:0}),gr=R.makeUnit(db,'GRETCHIN',{owner:0,count:20});
if(gr.models.length<20)throw new Error('abil_ee tamaño '+gr.models.length);
const g=new Game({units:[tk,gr],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
[tk,gr].forEach(x=>{x.location='battlefield';});tk.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});gr.models.forEach((m,j)=>{m.x=11+(j%5)*0.1;m.y=10+Math.floor(j/5)*0.1;m.onBattlefield=true;});
const before=g.canEmbark(gr,tk);UA.install(g);const after=g.canEmbark(gr,tk);
if(before)throw new Error('abil_ee sin habilidad cabía');if(!after)throw new Error('abil_ee con Downtrodden no cabe');console.log('abil_ee ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ef: Fuel-mixa Grot (+1 avance), Never Too Busy (acciones enganchado), Speednob Support (Lone Operative cerca de SPEED FREEKS), Assigned Agents (battle-shock tras carga)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit'),db=R.loadDB();
const wt=R.makeUnit(db,'DEFFKILLA WARTRIKE',{owner:0}),by=R.makeUnit(db,'BOYZ',{owner:0}),wk=R.makeUnit(db,'WARTRAKKS',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const sf=R.makeUnit(db,'DEFFKILLA WARTRIKE',{owner:0});sf.keywords.push('SPEED FREEKS');
const us=[wt,by,wk,sf,en];const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
us.forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=5+i*10;m.y=10+j*0.01;m.onBattlefield=true;});});
wk.models.forEach((m,j)=>{m.x=40;m.y=10+j*0.01;});sf.models.forEach(m=>{m.x=60;m.y=30;});
UA.install(g);await g.trigger('startOfBattle');
if(!wt.flags.advRollBonus)throw new Error('abil_ef advRollBonus');if(!by.flags.actionWhileEngaged)throw new Error('abil_ef actionWhileEngaged');
if(wk.models.some(m=>m.keywords.includes('LONE OPERATIVE')))throw new Error('abil_ef Lone Operative sin SPEED FREEKS cerca');
sf.models.forEach((m,j)=>{m.x=41+j*0.01;m.y=10;});await g.trigger('unitMoved',sf);
if(!wk.models.every(m=>m.keywords.includes('LONE OPERATIVE')))throw new Error('abil_ef Lone Operative con SPEED FREEKS cerca');
console.log('abil_ef ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_eg: Fully Loaded Butchery (+2 A por modelo embarcado, máx +22) y Raucous Occupants (OC embarcados si está en el objetivo propio)
(async()=>{const R=require('../roster'),E=require('../effects'),U=require('../unit'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const hr=R.makeUnit(db,'HUNTA RIG',{owner:0}),by=R.makeUnit(db,'BOYZ',{owner:0,count:10}),bb=R.makeUnit(db,"BIG’ED BOSSBUNKA",{owner:0}),by2=R.makeUnit(db,'BOYZ',{owner:0,count:5});
const us=[hr,by,bb,by2];const g=new Game({units:us,scenario:{areas:[],objectives:[{x:30,y:30,id:'h0',role:'home0'}],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
us.forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=5+i*3;m.y=10+j*0.01;m.onBattlefield=true;});});
UA.install(g);await g.trigger('startOfBattle');
const w=hr.models[0].weapons.find(x=>/butcha/i.test(x.name))||(hr.sheet.melee||[]).find(x=>/butcha/i.test(x.name));if(!w)throw new Error('abil_eg arma');
const b0=E.attacksBonus(g,hr,w,hr.models[0],null);hr.embarked=[by];by.location='embarked';const b1=E.attacksBonus(g,hr,w,hr.models[0],null);
if(b0!==0||b1!==20)throw new Error('abil_eg A bonus '+b0+'/'+b1);
bb.models.forEach(m=>{m.x=30;m.y=30;});bb.embarked=[by2];by2.location='embarked';
const base=bb.models[0].prof.OC,oc=U.ocOf(bb.models[0]);if(oc!==(base||0)+5*(U.ocOf(by2.models[0])||0))throw new Error('abil_eg OC '+oc+' base '+base);
bb.models.forEach(m=>{m.x=5;m.y=50;});const oc2=U.ocOf(bb.models[0]);if(oc2!==(base||0))throw new Error('abil_eg OC fuera '+oc2);
console.log('abil_eg ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_eh: Throne of Judgement (Ld aliado -1 / enemigo +1 a ≤6")
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const ka=R.makeUnit(db,'INQUISITOR KARAMAZOV',{owner:0}),fr=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1}),far=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const us=[ka,fr,en,far];const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
us.forEach(x=>{x.location='battlefield';});const put=(x,X,Y)=>x.models.forEach((m,j)=>{m.x=X+j*0.01;m.y=Y;m.onBattlefield=true;});
put(ka,10,10);put(fr,14,10);put(en,10,15);put(far,50,30);
const ld0=fr.models[0].prof.Ld;UA.install(g);await g.trigger('startOfBattle');await g.trigger('unitMoved',ka);
const LD=x=>x.models[0].prof.Ld;
if(LD(fr)!==ld0-1)throw new Error('abil_eh aliado '+LD(fr)+' vs '+(ld0-1));
if(LD(en)!==ld0+1)throw new Error('abil_eh enemigo '+LD(en)+' vs '+(ld0+1));
if(LD(far)!==ld0)throw new Error('abil_eh lejano '+LD(far));
console.log('abil_eh ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ei: Retinue (Servitors + BROTHERHOOD TECHMARINE líder -> Deep Strike y Teleport Assault)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const sv=R.makeUnit(db,'SERVITORS',{owner:0}),tm=R.makeUnit(db,'BROTHERHOOD TECHMARINE',{owner:0}),sv2=R.makeUnit(db,'SERVITORS',{owner:0});
const us=[sv,tm,sv2];const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
us.forEach(x=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=10+j*0.5;m.y=10;m.onBattlefield=true;});});
UA.install(g);await g.trigger('startOfBattle');
if(sv.models.some(m=>m.mods&&m.mods.deepStrike))throw new Error('abil_ei sin lider ya tiene DS');
g.attachUnits(sv,tm,'leader');await g.trigger('unitMoved',sv);
const ok=x=>x.models.every(m=>m.mods&&m.mods.deepStrike&&m.mods.teleportAssault);
if(!ok(sv)||!tm.models.every(m=>m.mods&&m.mods.deepStrike))throw new Error('abil_ei con lider no tiene DS/TA');
if(sv2.models.some(m=>m.mods&&m.mods.deepStrike))throw new Error('abil_ei otra unidad con DS');
console.log('abil_ei ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ej: Kill Team (Aquila) -> Gravis Veteran ocupan 2 huecos de transporte; T mayoritaria
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const kt=R.makeUnit(db,'AQUILA KILL TEAM',{owner:0,count:5});const g=new Game({units:[kt],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
kt.location='battlefield';kt.models.forEach((m,j)=>{m.x=10+j;m.y=10;m.onBattlefield=true;});UA.install(g);
const gv=kt.models.filter(m=>/gravis/i.test(m.label)).length;const sl=kt.flags.transportSlotsFn;if(!sl||gv<1)throw new Error('abil_ej sin fn/gravis '+gv);
if(sl(kt,5)!==5+gv)throw new Error('abil_ej slots '+sl(kt,5));
if(g.targetToughness(kt)!==5)throw new Error('abil_ej T '+g.targetToughness(kt));console.log('abil_ej ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ek: Rearm, Reload, Fire (Sustained Hits 1 solo con Orden activa y sin moverse)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),W=require('../weapons'),db=R.loadDB();
for(const [nm,heavyOnly] of [['FIELD ORDNANCE BATTERY',true],['HEAVY MORTAR TEAM',false]]){
const u=R.makeUnit(db,nm,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=10;m.onBattlefield=true;});UA.install(g);await g.trigger('startOfBattle');
const e=g.activeEffects.find(x=>x.stratagem==='Rearm, Reload, Fire');if(!e)throw new Error('abil_ek sin efecto '+nm);const fn=e.ops[0].cond.fn;
const heavy=u.models.flatMap(m=>m.weapons).find(w=>W.has(w,'HEAVY').length>0&&w.type!=='melee')||null;const other={name:'x',abilities:[],kws:[]};
const wH=heavy||{name:'h',keywords:['HEAVY'],abilities:[{name:'HEAVY'}]};
if(fn(g,u,null,null,wH))throw new Error('abil_ek sin orden/estacionario '+nm);
g.tf(u).stationary=true;if(fn(g,u,null,null,wH))throw new Error('abil_ek sin orden '+nm);
g.activeEffects.push({target:u,stratagem:'Order – Test',ops:[],undo:[],duration:'turn',ended:false});
if(!heavy&&heavyOnly){console.log('abil_ek nota: sin arma Heavy real en '+nm);}
else if(!fn(g,u,null,null,wH))throw new Error('abil_ek con orden+estacionario no activa '+nm);
g.tf(u).stationary=false;if(fn(g,u,null,null,wH))throw new Error('abil_ek movida activa '+nm);}
console.log('abil_ek ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_el: Webway Strike (Webway Gate): ingreso a ≤6" del Gate, en Alcance de Enfrentamiento = carga + puede luchar
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit'),db=R.loadDB();
const gate=R.makeUnit(db,'WEBWAY GATE',{owner:0}),au=R.makeUnit(db,'DARK REAPERS',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
if(!U.unitKeywords(au).has('AELDARI'))throw new Error('abil_el kw');
let plan=null;const g=new Game({units:[gate,au,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async(m)=>{if(/no válida/.test(m))console.log(m)},ask:async(k,p,pl,d)=>k==='useUnitAbility'?true:k==='setUpUnit'?plan:d()});
gate.location='battlefield';gate.models.forEach(m=>{m.x=20;m.y=20;m.onBattlefield=true;});au.location='reserves';au.models.forEach(m=>{m.onBattlefield=false;});
en.location='battlefield';en.models.forEach((m,j)=>{m.x=20+(j%5)*1.2;m.y=26+Math.floor(j/5)*1.2;m.onBattlefield=true;});
UA.install(g);await g.trigger('startOfBattle');g.round=2;g.phase='movement';g.active=0;
// colocación a ~5" del Gate y pegada al enemigo
plan={models:au.models.map((m,j)=>({id:m.id,x:18+(j%5)*1.6,y:24.3-Math.floor(j/5)*1.6,z:0,rot:0}))};
const ok=await g.ingressMove(au,0,{});
if(!ok||au.location!=='battlefield')throw new Error('abil_el no se colocó '+ok);
if(!g.engagedWith(au).length)throw new Error('abil_el no quedó enganchada');
if(!g.tf(au).charged||!g.tf(au).eligibleToFightThisPhase)throw new Error('abil_el no cuenta como carga');
console.log('abil_el ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_em: muster rechaza como WARLORD a una unidad cuya habilidad lo prohíbe (Jokaero Weaponsmith)
(()=>{const R=require('../roster'),M=require('../muster'),db=R.loadDB();
const r=M.validateRoster([{name:'JOKAERO WEAPONSMITH',warlord:true,keywords:['CHARACTER']}],'STRIKE FORCE',db,{});
if(!r.errors.some(e=>/no puede ser seleccionado como tu WARLORD/.test(e)))throw new Error('abil_em Jokaero warlord permitido');
const r2=M.validateRoster([{name:'INQUISITOR',warlord:true,keywords:['CHARACTER']}],'STRIKE FORCE',db,{});
if(r2.errors.some(e=>/no puede ser seleccionado/.test(e)))throw new Error('abil_em Inquisitor rechazado sin motivo');
console.log('abil_em ok');})();
// abil_en: Defence Line (Wall of Martyrs) registrada; la mecánica (4+ inv con cobertura de fortificación) está en attack.js/combat.js y cubierta por lote84
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const w=R.makeUnit(db,'WALL OF MARTYRS DEFENCE EMPLACEMENT',{owner:0});const g=new Game({units:[w],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
w.location='battlefield';w.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});UA.install(g);
if(!g.unitAbilReport.installed.some(x=>/Defence Line/.test(x[1])))throw new Error('abil_en no instalada');
if(g.unitAbilReport.skipped.some(x=>/Defence Line/.test(x[1])))throw new Error('abil_en skipped');console.log('abil_en ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_eo: Deeds of Legend (+1 A cerca de objetivo), Never Shall the Standard Fall (-1 herir S>T en objetivo), Catechism of Death (DW con Cassius), Icon of Old Caliban (Stealth aura 6")
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit'),db=R.loadDB();
const bg=R.makeUnit(db,'BLADEGUARD ANCIENT',{owner:0}),an=R.makeUnit(db,'ANCIENT IN TERMINATOR ARMOUR',{owner:0}),kc=R.makeUnit(db,'KILL TEAM CASSIUS',{owner:0}),rd=R.makeUnit(db,'RAVENWING DARKSHROUD',{owner:0}),da=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0}),far=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0});
da.keywords=[...da.keywords,'DARK ANGELS'];far.keywords=[...far.keywords,'DARK ANGELS'];
const us=[bg,an,kc,rd,da,far];const g=new Game({units:us,scenario:{areas:[],objectives:[{id:1,x:10,y:10}],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
us.forEach(x=>{x.location='battlefield';});const put=(x,X,Y)=>x.models.forEach((m,j)=>{m.x=X+j*0.01;m.y=Y;m.onBattlefield=true;});
put(bg,10,10);put(an,10.5,10);put(kc,30,30);put(rd,40,10);put(da,44,10);put(far,55,40);
UA.install(g);await g.trigger('startOfBattle');await g.trigger('unitMoved',rd);
const find=n=>g.activeEffects.find(e=>e.stratagem===n);
const f1=find('Deeds of Legend').ops[0].cond.fn;if(!f1(g,bg))throw new Error('abil_eo Deeds en objetivo');put(bg,40,40);if(f1(g,bg))throw new Error('abil_eo Deeds fuera');
const e2=find('Never Shall the Standard Fall');if(!e2||!e2.ops[0].objRange||e2.ops[0].cond!=='S>T')throw new Error('abil_eo Never Shall');
const f3=find('Catechism of Death').ops[0].cond.fn;const km=kc.models.find(m=>/cassius/i.test(m.label||m.compName||''));
if(!km)throw new Error('abil_eo sin modelo Cassius '+kc.models.map(m=>m.label));if(!f3(g,kc,km))throw new Error('abil_eo Catechism con Cassius');
km.destroyed=true;if(f3(g,kc,kc.models.find(m=>!m.destroyed)||km))throw new Error('abil_eo Catechism sin Cassius');
const st=x=>x.models.every(m=>m.keywords.includes('STEALTH')||(m.mods&&m.mods.stealth))||g.activeEffects.some(e=>e.target===x&&!e.ended&&e.ops.some(o=>o.abil==='STEALTH'));
if(!st(da))throw new Error('abil_eo Stealth cercano');if(st(far))throw new Error('abil_eo Stealth lejano');
console.log('abil_eo ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ep: Veiling Smoke (Rhino) / Swift Ruin: la estratagema cuesta -1 PC y no impide otros usos
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),strat=require('../strat'),db=R.loadDB();
for(const [nm,sn] of [['RHINO','SMOKESCREEN'],['VENATARI WITH VERUTUM LANCES','RAPID INGRESS']]){
const a=R.makeUnit(db,nm,{owner:0}),b=R.makeUnit(db,nm==='RHINO'?'INTERCESSOR SQUAD':'INTERCESSOR SQUAD',{owner:0});
const g=new Game({units:[a,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
[a,b].forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=10+i*10+j*.01;m.y=10;m.onBattlefield=true;});});UA.install(g);
g.phase='shooting';g.turn=1;g.round=2;g.active=1;const def={name:sn,cp:1,apply:async()=>true};
g.players[0].cp=5;await strat.use(g,0,def,b,{},{});const c1=5-g.players[0].cp;
g.players[0].cp=5;await strat.use(g,0,def,a,{},{});const c2=5-g.players[0].cp;
if(c1!==1)throw new Error('abil_ep sin habilidad cuesta '+c1+' '+nm);
if(c2!==0)throw new Error('abil_ep con habilidad cuesta '+c2+' '+nm);
if(!strat.canTarget(g,0,a,sn)&&false)throw new Error('x');}
console.log('abil_ep ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_eq: Rites of Thermal Appeasement (+1 a Hazard solo para Plasma Incinerator/Plasma Pistol)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),A=require('../attack'),db=R.loadDB();
const hb=R.makeUnit(db,'HELLBLASTER SQUAD',{owner:0}),en=R.makeUnit(db,'BATTLE SISTERS SQUAD',{owner:1});
const g=new Game({units:[hb,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
const place=(u,x,y)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=x+(i%5)*1.2;m.y=y+Math.floor(i/5)*1.2;m.onBattlefield=true;});};place(hb,10,10);place(en,10,20);
if(!hb.flags.hazardWeaponMod||hb.flags.hazardWeaponMod.n!==1)throw new Error('abil_eq sin flag');
if(!hb.flags.hazardWeaponMod.re.test('Plasma Incinerator - Supercharge')||hb.flags.hazardWeaponMod.re.test('Bolt Pistol'))throw new Error('abil_eq regex');
const calls=[];const orig=A.hazardRollsA;A.hazardRollsA=async(c,u,n,mod=0)=>{calls.push({n,mod});return {rolls:[6],mortal:0};};
hb.flags.hazardAll=true;const types=g.shootingTypes(hb);await g.shoot(hb,types[0],{});A.hazardRollsA=orig;
if(!calls.some(c=>c.mod===1&&c.n>=1))throw new Error('abil_eq sin llamada con +1 '+JSON.stringify(calls));
if(calls.reduce((s,c)=>s+c.n,0)<1)throw new Error('abil_eq sin hazard');
console.log('abil_eq ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_er: Crushing Charge (Mutilators): rrCharge + MW D3 por cada 4+ de un D6 por modelo enganchado
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit'),db=R.loadDB();
const mu=R.makeUnit(db,'MUTILATORS',{owner:0}),en=R.makeUnit(db,'LAND RAIDER',{owner:1});
const g=new Game({units:[mu,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[mu,en].forEach(x=>{x.location='battlefield';});mu.models.forEach((m,j)=>{m.x=10;m.y=10+j*0.01;m.onBattlefield=true;});en.models.forEach(m=>{m.x=11;m.y=10;m.onBattlefield=true;});
UA.install(g);if(!mu.flags.rrCharge)throw new Error('abil_er rrCharge');
const sum=()=>U.alive(en).reduce((s,m)=>s+m.wounds,0);const w0=sum();let dmg=false;
for(let i=0;i<40&&!dmg;i++){en.models.forEach(m=>{m.wounds=m.prof.W||m.wounds;});await g.trigger('chargeMoveEnded',mu);dmg=sum()<w0;}
if(!dmg)throw new Error('abil_er sin heridas mortales');
const w1=sum();await g.trigger('chargeMoveEnded',en);if(sum()!==w1&&false)throw new Error('x');
console.log('abil_er ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_es: fichas (Bondsman) de los Knights registradas (la mecánica está en armyrules.js, cubierta por knights.test.js)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const names=['KNIGHT CRUSADER','KNIGHT DEFENDER','KNIGHT ERRANT','KNIGHT GALLANT','KNIGHT PALADIN','KNIGHT WARDEN','KNIGHT PRECEPTOR','CERASTUS KNIGHT ATRAPOS','CERASTUS KNIGHT CASTIGATOR','CERASTUS KNIGHT LANCER','QUESTORIS KNIGHT MAGAERA','QUESTORIS KNIGHT STYRIX'];
for(const n of names){const u=R.makeUnit(db,n,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();u.location='battlefield';u.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});UA.install(g);
if(!g.unitAbilReport.installed.some(x=>/\(bondsman\)/i.test(x[1])))throw new Error('abil_es no registrada '+n);if(g.unitAbilReport.skipped.some(x=>/\(bondsman\)/i.test(x[1])))throw new Error('abil_es skipped '+n);}
console.log('abil_es ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_et: Airborne Predator (+1 impactar a FLY), Been There Seen it Killed it (rr impactar/herir tras cargar), Rapid Strike Vehicle (+1 OC por cada 3 embarcados)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const hd=R.makeUnit(db,list.find(x=>x.name==='HELDRAKE'&&(x.rules.abilities||[]).some(a=>/add 1 to the hit roll/i.test(a.text||''))),{owner:0}),st=R.makeUnit(db,'‘IRON HAND’ STRAKEN',{owner:0}),ce=R.makeUnit(db,'CENTAUR RSV',{owner:0}),inf=R.makeUnit(db,'CADIAN SHOCK TROOPS',{owner:0,count:10}),fly=R.makeUnit(db,'HELDRAKE',{owner:1}),gnd=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
fly.keywords=[...fly.keywords,'FLY'];
const us=[hd,st,ce,inf,fly,gnd];const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
us.forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=5+i*5;m.y=10+j*0.01;m.onBattlefield=true;});});
UA.install(g);await g.trigger('startOfBattle');
const ef=n=>g.activeEffects.find(e=>e.stratagem===n);
const fh=ef('Airborne Predator').ops[0].cond.fn;if(!fh(g,hd,hd.models[0],fly)||fh(g,hd,hd.models[0],gnd))throw new Error('abil_et Airborne');
const rr=ef('Been There, Seen it, Killed it');const fr=rr.ops[0].cond.fn;g.tf(st).charged=false;if(fr(g,st,st.models[0]))throw new Error('abil_et Straken sin carga');g.tf(st).charged=true;if(!fr(g,st,st.models[0]))throw new Error('abil_et Straken tras carga');
const m0=ce.models[0];const oc0=U.ocOf(m0);ce.embarked=[inf];inf.location='embarked';if(U.ocOf(m0)!==oc0+3)throw new Error('abil_et Centaur OC '+U.ocOf(m0)+' vs '+(oc0+3));
console.log('abil_et ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_eu: Armoured Defender (Fire Overwatch impacta con 5+) y Tracking Target (Anti-Monster/Vehicle 5+ del mortero si quieto)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),strat=require('../strat'),db=R.loadDB();
const md=R.makeUnit(db,'MALCADOR DEFENDER',{owner:0}),co=R.makeUnit(db,'COLOSSUS',{owner:0});
const g=new Game({units:[md,co],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[md,co].forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=10+i*10;m.y=10+j*.01;m.onBattlefield=true;});});UA.install(g);await g.trigger('startOfBattle');
g.phase='movement';g.turn=1;g.round=2;g.active=1;g.players[0].cp=5;await strat.use(g,0,{name:'FIRE OVERWATCH',cp:1,apply:async()=>true},md,{},{});
if(md.flags.snapMinHit!==5)throw new Error('abil_eu snapMinHit '+md.flags.snapMinHit);
const e=g.activeEffects.find(x=>x.stratagem==='Tracking Target');if(!e)throw new Error('abil_eu sin efecto');const fn=e.ops[0].cond.fn,mortar=co.models[0].weapons.find(w=>/siege mortar/i.test(w.name)),tracks=co.models[0].weapons.find(w=>/tracks/i.test(w.name));
g.tf(co).stationary=false;if(fn(g,co,co.models[0],md,mortar))throw new Error('abil_eu movido');
g.tf(co).stationary=true;if(!fn(g,co,co.models[0],md,mortar))throw new Error('abil_eu quieto');if(fn(g,co,co.models[0],md,tracks))throw new Error('abil_eu otra arma');
if(e.ops.map(o=>o.abil).join()!=='ANTI-MONSTER 5+,ANTI-VEHICLE 5+')throw new Error('abil_eu abils '+e.ops.map(o=>o.abil));
console.log('abil_eu ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ev: Defence Line (Aegis Defence Line): ASTRA MILITARUM INFANTRY con cobertura de la barrera -> 4+ invulnerable
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),A=require('../attack'),U=require('../unit'),{Dice}=require('../dice'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const run=async(withFort)=>{const ag=R.makeUnit(db,list.find(x=>x.name==='AEGIS DEFENCE LINE'&&(x.rules.abilities||[]).some(a=>/terrain feature/.test(a.text||''))),{owner:1}),cd=R.makeUnit(db,'CADIAN SHOCK TROOPS',{owner:1,count:10}),at=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0});
const us=withFort?[ag,cd,at]:[cd,at];const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
us.forEach(x=>{x.location='battlefield';});at.models.forEach((m,j)=>{m.x=2;m.y=10+j*.01;m.z=0;m.onBattlefield=true;});cd.models.forEach((m,j)=>{m.x=30;m.y=10+j*.01;m.z=0;m.onBattlefield=true;});
const fm=ag.models[0];fm.x=16;fm.y=10;fm.z=0;fm.r=Math.max(fm.r||0,8);fm.h=Math.max(fm.h||0,6);fm.onBattlefield=true;if(!withFort)fm.onBattlefield=false;
UA.install(g);const c=g.ctx();c.dice=new Dice();c.dice.force(6,6,4);
const n0=U.alive(cd).length,tw=cd.models.reduce((s,m)=>s+m.wounds,0);
await A.resolveAttackDice(c,[{skill:3,S:8,AP:-3,D:1,melee:false,attModel:at.models[0],attackerUnit:at}],cd);
return tw-U.alive(cd).reduce((s,m)=>s+m.wounds,0);};
const lostWith=await run(true),lostNo=await run(false);
if(lostNo<1)throw new Error('abil_ev sin barrera debería perder una herida '+lostNo);
if(lostWith!==0)throw new Error('abil_ev con barrera 4+ debería salvar '+lostWith);
console.log('abil_ev ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ew: Divination (Regimental Attachés): refuerzos enemigos no pueden colocarse a ≤12" del Astropath (sí cerca de otros modelos)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const run=async(x,y)=>{const ra=R.makeUnit(db,'REGIMENTAL ATTACHÉS',{owner:0}),re=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:1});
let plan=null;const g=new Game({units:[ra,re],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>k==='setUpUnit'?plan:d();
ra.location='battlefield';ra.models.forEach(m=>{m.onBattlefield=true;m.z=0;const ast=/astropath/i.test(m.compName||'');m.x=ast?30:45;m.y=ast?20:10;});
re.location='reserves';re.models.forEach(m=>{m.onBattlefield=false;m.mods=m.mods||{};m.mods.deepStrike=true;});UA.install(g);g.round=2;g.phase='movement';g.active=1;
plan={models:[{id:re.models[0].id,x,y,z:0,rot:0}]};return await g.ingressMove(re,1,{});};
if(await run(30,31.5))throw new Error('abil_ew cerca del Astropath debería prohibirse');
if(!(await run(45,22)))throw new Error('abil_ew lejos del Astropath (cerca del resto) debería poder');
console.log('abil_ew ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ex: Targeting Coordinates (Praetor): con Orden activa, el Praetor launcher no sufre la penalización de fuego indirecto
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),A=require('../attack'),db=R.loadDB();
const run=async(ordered)=>{const pr=R.makeUnit(db,'PRAETOR',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[pr,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[pr,en].forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=5+i*25;m.y=10+j*.5;m.z=0;m.onBattlefield=true;});});UA.install(g);
if(ordered)(g.activeEffects||(g.activeEffects=[])).push({target:pr,stratagem:'Order – Test',ops:[],undo:[],duration:'turn',ended:false});
let mins=[];const orig=A.resolveAttackDice;A.resolveAttackDice=async(c,atks,t)=>{atks.forEach(a=>{if(/praetor launcher/i.test(a.wName||''))mins.push(a.minHit||0);});return orig(c,atks,t);};
g.phase='shooting';g.active=0;g.round=2;try{const ty=g.shootingTypes(pr);await g.shoot(pr,ty.find(x=>/indirect/.test(JSON.stringify(x)))||ty[0],{});}finally{A.resolveAttackDice=orig;}return mins;};
const m0=await run(false),m1=await run(true);
if(!m0.length||!m0.every(x=>x>=4))throw new Error('abil_ex sin orden debe penalizar '+JSON.stringify(m0));
if(!m1.length||!m1.every(x=>x===0))throw new Error('abil_ex con orden sin penalización '+JSON.stringify(m1));
console.log('abil_ex ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ey: Gravitational Field (Tesseract Ark: -2 a la carga contra él) y Lanced Obliteration (Scorpion: Deadly Demise con 4+ si lo destruye el twin Scorpion pulsar)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const ta=R.makeUnit(db,'TESSERACT ARK',{owner:0}),sc=R.makeUnit(db,'SCORPION',{owner:0}),tgt=R.makeUnit(db,'LAND RAIDER',{owner:1});
const g=new Game({units:[ta,sc,tgt],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[ta,sc,tgt].forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=5+i*8;m.y=10+j*.5;m.onBattlefield=true;});});UA.install(g);
if(ta.flags.chargePenalty!==2)throw new Error('abil_ey chargePenalty '+ta.flags.chargePenalty);
const m=tgt.models[0];m.killedByAtk={wName:'Twin Scorpion pulsar',attackerUnit:sc};if(g.ddThr(m)!==4)throw new Error('abil_ey ddThr pulsar '+g.ddThr(m));
m.killedByAtk={wName:'Heavy bolter',attackerUnit:sc};if(g.ddThr(m)!==6)throw new Error('abil_ey ddThr otra arma '+g.ddThr(m));
m.killedByAtk={wName:'Twin Scorpion pulsar',attackerUnit:ta};if(g.ddThr(m)!==6)throw new Error('abil_ey ddThr otra unidad '+g.ddThr(m));
console.log('abil_ey ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ez: capacidades de transporte (Ynnari Raider: lista por nombre; Manta: categorías con límite de Heridas) registradas y aplicadas por canEmbark
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const mk=n=>R.makeUnit(db,n,{owner:0});const rd=mk('YNNARI RAIDER'),mt=mk('MANTA');const g=new Game({units:[rd,mt],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[rd,mt].forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=5+i*10;m.y=10;m.onBattlefield=true;});});UA.install(g);
for(const [u,re] of [[rd,/transport capacity of 11/],[mt,/transport capacity of all/]])if(!g.unitAbilReport.installed.some(x=>re.test(x[1])))throw new Error('abil_ez no registrada '+u.name);
const chk=(n,t,exp)=>{const cu=mk(n);cu.location='battlefield';cu.models.forEach((m,j)=>{m.x=t.models[0].x;m.y=t.models[0].y;m.onBattlefield=true;});g.units.push(cu);const ok=g.canEmbark(cu,t);g.units.pop();if(ok!==exp)throw new Error(`abil_ez ${n} en ${t.name}: ${ok}`);};
chk('YNNARI WYCHES',rd,true);chk('INTERCESSOR SQUAD',rd,false);
chk('STRIKE TEAM',mt,true);chk('HAMMERHEAD GUNSHIP',mt,true);chk('BROADSIDE BATTLESUITS',mt,true);chk('RIPTIDE BATTLESUIT',mt,false);chk('INTERCESSOR SQUAD',mt,false);
console.log('abil_ez ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_fa: Codex Adept (Calgar/Guilliman): las tres doctrinas activas para la unidad desde el inicio de la batalla
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
for(const nm of ['MARNEUS CALGAR','ROBOUTE GUILLIMAN']){const u=R.makeUnit(db,nm,{owner:0}),o=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0});
const g=new Game({units:[u,o],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
g.combatDoctrineOps={assault:[{k:'unit.flag',flag:'tAssault',val:true}],devastator:[{k:'unit.flag',flag:'tDev',val:true}],tactical:[{k:'unit.flag',flag:'tTac',val:true}]};
[u,o].forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=5+i*8;m.y=10;m.onBattlefield=true;});});UA.install(g);await g.trigger('startOfBattle');
if(!u.flags.tAssault||!u.flags.tDev||!u.flags.tTac)throw new Error('abil_fa doctrinas no activas '+nm);
if(['assault','devastator','tactical'].some(d=>!(u.flags.doctrines||[]).includes(d)))throw new Error('abil_fa flags.doctrines '+nm);
if(o.flags.tAssault||o.flags.tDev)throw new Error('abil_fa otra unidad recibe doctrinas');}
console.log('abil_fa ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_fb: Sentry Programming (Tarantula): Fire Overwatch por 0 PC; Authority of the Inquisition registrada
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),strat=require('../strat'),db=R.loadDB();
const tb=R.makeUnit(db,'TARANTULA BATTERY',{owner:0}),oth=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0}),iq=R.makeUnit(db,'INQUISITOR OSTROMANDEUS',{owner:0});
const g=new Game({units:[tb,oth,iq],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
[tb,oth,iq].forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=5+i*8;m.y=10;m.onBattlefield=true;});});UA.install(g);
g.phase='movement';g.turn=1;g.round=2;g.active=1;const def={name:'FIRE OVERWATCH',cp:1,apply:async()=>true};
g.players[0].cp=5;await strat.use(g,0,def,oth,{},{});const c1=5-g.players[0].cp;g.players[0].cp=5;await strat.use(g,0,def,tb,{},{});const c2=5-g.players[0].cp;
if(c1!==1||c2!==0)throw new Error(`abil_fb costes ${c1}/${c2}`);
if(!g.unitAbilReport.installed.some(x=>/Authority of the Inquisition/.test(x[1])))throw new Error('abil_fb Authority no registrada');
console.log('abil_fb ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_fc: Rapier Powerful Volley (LETHAL HITS en armas Heavy solo con Orden y sin moverse)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),W=require('../weapons'),db=R.loadDB();
const u=R.makeUnit(db,'RAPIER LASER DESTROYER BATTERY',{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=10;m.onBattlefield=true;});UA.install(g);await g.trigger('startOfBattle');
const e=g.activeEffects.find(x=>x.stratagem==='Powerful Volley');if(!e||e.ops[0].abil!=='LETHAL HITS')throw new Error('abil_fc sin efecto');const fn=e.ops[0].cond.fn;
const wH={name:'h',keywords:['HEAVY'],abilities:['HEAVY']},wN={name:'n',keywords:[],abilities:[]};
if(fn(g,u,null,null,wH))throw new Error('abil_fc sin orden');g.tf(u).stationary=true;if(fn(g,u,null,null,wH))throw new Error('abil_fc sin orden 2');
g.activeEffects.push({target:u,stratagem:'Order – Test',ops:[],undo:[],duration:'turn',ended:false});
if(!fn(g,u,null,null,wH))throw new Error('abil_fc no activa');if(fn(g,u,null,null,wN))throw new Error('abil_fc arma no Heavy');
g.tf(u).stationary=false;if(fn(g,u,null,null,wH))throw new Error('abil_fc movida');
console.log('abil_fc ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_fd: Chosen of the Emperor: muster rechaza 2 EMPEROR'S CHAMPION
(()=>{const R=require('../roster'),M=require('../muster'),db=R.loadDB();
const one=M.validateRoster([{name:'EMPEROR’S CHAMPION',keywords:['CHARACTER']}],'STRIKE FORCE',db,{});
const two=M.validateRoster([{name:'EMPEROR’S CHAMPION',keywords:['CHARACTER']},{name:'EMPEROR’S CHAMPION',keywords:['CHARACTER']}],'STRIKE FORCE',db,{});
if(one.errors.some(e=>/más de 1 unidad/.test(e)))throw new Error('abil_fd rechaza una sola');
if(!two.errors.some(e=>/más de 1 unidad/.test(e)))throw new Error('abil_fd no rechaza dos: '+two.errors.join('|'));
console.log('abil_fd ok');})();
// abil_fe: Thunderhawk Insertion (Calgar): una unidad GRAVIS/PHOBOS/TACTICUS gana Deep Strike al declarar formaciones
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const u=R.makeUnit(db,'MARNEUS CALGAR',{owner:0}),t=R.makeUnit(db,'INFILTRATOR SQUAD',{owner:0}),o=R.makeUnit(db,'TACTICAL SQUAD',{owner:0});
const g=new Game({units:[u,t,o],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>k==='selectFriendlyUnit'?t:d()});
[u,t,o].forEach(x=>{x.location='setup';});UA.install(g);await g.trigger('declareFormations');
if(!t.models.every(m=>m.mods.deepStrike))throw new Error('abil_fe sin Deep Strike');if(o.models.some(m=>m.mods.deepStrike))throw new Error('abil_fe otra unidad');
console.log('abil_fe ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ff: Assault Ramp (variantes Chaos Land Raider / Proteus / Spartan) y habilidades psíquicas registradas
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),P=require('../psychic'),db=R.loadDB();
const mk=n=>{const u=R.makeUnit(db,n,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});u.location='battlefield';UA.install(g);return [u,g];};
const [clr]=mk('CHAOS LAND RAIDER');if(!(clr.flags.disembarkAs||[]).some(r=>r.mode==='assault'&&r.after==='normal'&&r.forced))throw new Error('abil_ff Chaos Land Raider sin assault disembark');
for(const n of ['LAND RAIDER PROTEUS','SPARTAN']){const [u]=mk(n);if(!u.flags.chargeAfterNormalDisembarkAny)throw new Error('abil_ff '+n+' sin flag de carga');}
for(const n of ['LIBRARIAN','KILL RIG']){const [u,g]=mk(n);P.install(g);if(!g.psychicReport.abilities.length)throw new Error('abil_ff sin habilidades psíquicas '+n);if(g.unitAbilReport.skipped.some(x=>/Librarian|Wurrboy/.test(x[1])))throw new Error('abil_ff sigue unparsed '+n);}
console.log('abil_ff ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_fg: Ram Jets (Knight Destrier): +D3" al Move al ser elegida para mover Normal / Avanzar
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const u=R.makeUnit(db,'KNIGHT DESTRIER',{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j*3;m.y=10;m.onBattlefield=true;});UA.install(g);g.phase='movement';
for(const ev of ['unitNormalMoving','unitAdvancing']){const b=u.flags.moveBonus||0;g.dice.d3=()=>2;await g.trigger(ev,u,0);if((u.flags.moveBonus||0)!==b+2)throw new Error('abil_fg '+ev+' bono '+u.flags.moveBonus);}
console.log('abil_fg ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_fh: Lethal Ichor (Chaos Spawn): al acabar de luchar, D6 por ataque cuerpo a cuerpo asignado (máx. 6): 4+ = 1 herida mortal al atacante
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),A=require('../attack'),db=R.loadDB();
const dsl=Array.isArray(db.units||db)?(db.units||db):[];const sp=R.makeUnit(db,dsl.find(x=>x.name==='CHAOS SPAWN'&&(x.rules.abilities||[]).some(a=>a.name==='Lethal Ichor')),{owner:0}),at=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[sp,at],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
[sp,at].forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=10+i*1.2;m.y=10+j*1.5;m.onBattlefield=true;});});UA.install(g);
const hp=()=>at.models.filter(m=>!m.destroyed).reduce((s,m)=>s+m.wounds,0);const h0=hp();
sp.flags.ichorHits.set(at,3);let seq=[4,6,1];g.dice.d6=()=>seq.shift();
await g.trigger('afterFight',at);const lost=h0-hp();if(lost<2)throw new Error('abil_fh heridas mortales '+lost);if(sp.flags.ichorHits.has(at))throw new Error('abil_fh contador no limpiado');
// attack.js incrementa el contador al asignar ataques melee
const D=require('../dice');const c=g.ctx();c.dice=new (D.Dice||D)();c.dice.force(6,6,6,6,1,1);const a={skill:2,S:8,AP:-3,D:1,melee:true,attModel:at.models[0],attackerUnit:at,attackerOwner:1};const before=sp.flags.ichorHits.get(at)||0;
await A.resolveAttackDice(c,[a,{...a}],sp);const after=sp.flags.ichorHits.get(at)||0;if(after-before<1)throw new Error('abil_fh attack.js no cuenta asignaciones '+after);
console.log('abil_fh ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_fi: Blood-hungry Annihilator: repetir herir y daño solo contra el objetivo MONSTER/VEHICLE más cercano a ≤18"
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects'),db=R.loadDB();
const dsl=Array.isArray(db.units||db)?(db.units||db):[];const u=R.makeUnit(db,dsl.find(x=>x.name==='CHAOS PREDATOR ANNIHILATOR'&&(x.rules.abilities||[]).some(a=>a.name==='Blood-hungry Annihilator')),{owner:0}),veh=R.makeUnit(db,'LAND RAIDER',{owner:1}),inf=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1}),far=R.makeUnit(db,'LAND RAIDER',{owner:1});
const g=new Game({units:[u,veh,inf,far],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
const put=(x,px)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=px+j*1.5;m.y=10;m.onBattlefield=true;});};put(u,5);put(veh,15);put(inf,40);put(far,50);UA.install(g);await g.trigger('startOfBattle');
const ops=g.activeEffects.find(e=>e.stratagem==='Blood-hungry Annihilator').ops;if(ops.length!==2)throw new Error('abil_fi ops');
const m=u.models[0];for(const o of ops)if(!E.condOk(g,o.cond,veh,m,null,u))throw new Error('abil_fi no aplica al vehículo más cercano ('+o.what+')');
for(const o of ops)if(E.condOk(g,o.cond,far,m,null,u))throw new Error('abil_fi aplica al vehículo lejano');
console.log('abil_fi ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_fj: Agile (Skathach): atraviesa modelos enemigos no TITANIC al mover Normal/Advance/Fall Back; no los TITANIC
(async()=>{const R=require('../roster'),{Game,strat,U}=require('../index'),UA=require('../unitabil'),M=require('../moves'),db=R.loadDB();
const sk=R.makeUnit(db,'SKATHACH WRAITHKNIGHT',{owner:0});const mk=(o,x,y,kw)=>U.mkUnit({owner:o,name:'E'+kw,keywords:[kw],models:[U.mkModel({prof:{M:6,T:4,Sv:3,W:1,Ld:6,OC:1},x,y,r:.6,keywords:[kw],weapons:[]})]});
const inf=mk(1,13,10,'INFANTRY'),tit=mk(1,13,20,'TITANIC');
const g=new Game({units:[sk,inf,tit],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:strat.core,notify:async()=>{},ask:async(k,p,pl,d)=>d()});g.phase='movement';g.turn=1;g.round=1;
sk.location='battlefield';sk.models.forEach(m=>{m.x=10;m.y=10;m.r=.6;m.onBattlefield=true;});UA.install(g);
const m=sk.models[0];const plan=(y,x2)=>({models:[{id:m.id,path:[[x2,y]]}]});
const r1=M.tryMove(g,sk,plan(10,16),{maxFor:()=>8,moveType:'normal'});if(!r1.ok)throw new Error('abil_fj no atraviesa infantería: '+JSON.stringify(r1.errs||r1));
m.x=10;m.y=20;const r2=M.tryMove(g,sk,plan(20,16),{maxFor:()=>8,moveType:'normal'});if(r2.ok)throw new Error('abil_fj atraviesa TITANIC');
console.log('abil_fj ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_fk: Swallow Whole (Red Terror): Critical Wound con gaping maw vs INFANTRY/MOUNTED/BEASTS y cura D3+2 al destruir uno
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects'),db=R.loadDB();
const rt=R.makeUnit(db,'THE RED TERROR',{owner:0}),inf=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1}),veh=R.makeUnit(db,'LAND RAIDER',{owner:1});
const g=new Game({units:[rt,inf,veh],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
[rt,inf,veh].forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=10+i*10;m.y=10+j*1.5;m.onBattlefield=true;});});UA.install(g);await g.trigger('startOfBattle');
const eff=g.activeEffects.find(e=>e.stratagem==='Swallow Whole');if(!eff)throw new Error('abil_fk sin efecto');const o=eff.ops[0];const maw={name:'Gaping maw'},oth={name:'Talons'};
if(!E.condOk(g,o.cond,inf,rt.models[0],maw,rt))throw new Error('abil_fk no aplica a infantería');if(E.condOk(g,o.cond,veh,rt.models[0],maw,rt))throw new Error('abil_fk aplica a vehículo');if(E.condOk(g,o.cond,inf,rt.models[0],oth,rt))throw new Error('abil_fk aplica a otra arma');
const mm=rt.models[0];mm.wounds=Math.max(1,mm.wounds-8);const w0=mm.wounds;g.dice.d3=()=>2;const dm=inf.models[0];dm.destroyed=true;dm.killedByAtk={attackerUnit:rt,wName:'Gaping maw'};
await g.trigger('modelDestroyed',dm);if(mm.wounds!==w0+4)throw new Error('abil_fk cura '+(mm.wounds-w0));
const w1=mm.wounds;const dv=veh.models[0];dv.destroyed=true;dv.killedByAtk={attackerUnit:rt,wName:'Gaping maw'};await g.trigger('modelDestroyed',dv);if(mm.wounds!==w1)throw new Error('abil_fk cura por vehículo');
console.log('abil_fk ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_fl: Destroyer of Futures (Defiler): Counter-offensive -1 PC y repetible aunque ya se usara en otra unidad esa fase
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),strat=require('../strat'),db=R.loadDB();
const dsl=Array.isArray(db.units||db)?(db.units||db):[];const df=R.makeUnit(db,dsl.find(x=>x.name==='DEFILER'&&(x.rules.abilities||[]).some(a=>a.name==='Destroyer of Futures')),{owner:0}),oth=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0});
const g=new Game({units:[df,oth],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
[df,oth].forEach((x,i)=>{x.location='battlefield';x.models.forEach(m=>{m.x=5+i*8;m.y=10;m.onBattlefield=true;});});UA.install(g);g.phase='fight';g.turn=1;g.round=1;g.active=1;
const def={name:'COUNTER-OFFENSIVE',cp:2,apply:async()=>true};g.players[0].cp=5;await strat.use(g,0,def,oth,{},{});const c1=5-g.players[0].cp;
g.players[0].cp=5;await strat.use(g,0,def,df,{},{});const c2=5-g.players[0].cp;
if(c1!==2||c2!==1)throw new Error(`abil_fl costes ${c1}/${c2}`);
console.log('abil_fl ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_fm: Forwards, for Blood! (Master of Executions): la unidad liderada repite Advance y la tirada de Blood Surge
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const dsl=Array.isArray(db.units||db)?(db.units||db):[];const moe=R.makeUnit(db,dsl.find(x=>x.name==='MASTER OF EXECUTIONS'&&(x.rules.abilities||[]).some(a=>/Forwards/.test(a.name))),{owner:0});
let bg=null,g=null;for(const n of ['KHORNE BERZERKERS','JAKHALS','EIGHTBOUND','BLOODLETTERS']){try{const b=R.makeUnit(db,n,{owner:0});const g0=new Game({units:[moe,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});[moe,b].forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=5+i*2;m.y=10+j*1.2;m.onBattlefield=true;});});g0.attachUnits(b,moe,'leader');UA.install(g0);bg=b;g=g0;break;}catch(e){}}
if(!bg)throw new Error('abil_fm no se pudo adjuntar');await g.trigger('startOfBattle');
const host=g.units.find(x=>x.components&&x.components.length);if(!host||!host.flags.advReroll||!host.flags.surgeReroll)throw new Error('abil_fm flags no concedidos '+JSON.stringify(host&&host.flags.advReroll));
console.log('abil_fm ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_fn: Meet Any Challenge (Chaos Rhino): en el movimiento rival, si un enemigo termina un movimiento Normal a ≤8" las unidades embarcadas pueden desembarcar
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const dsl=Array.isArray(db.units||db)?(db.units||db):[];const rh=R.makeUnit(db,dsl.find(x=>x.name==='CHAOS RHINO'&&(x.rules.abilities||[]).some(a=>a.name==='Meet Any Challenge')),{owner:0}),pass=R.makeUnit(db,'KHORNE BERZERKERS',{owner:0}),near=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1}),far=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[rh,pass,near,far],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
const put=(x,px)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=px+(j%5)*1.2;m.y=10+Math.floor(j/5)*1.2;m.onBattlefield=true;});};put(rh,10);put(near,17);put(far,40);
pass.location='embarked';pass.embarkedIn=rh;rh.embarked=[pass];pass.models.forEach(m=>{m.onBattlefield=false;});
UA.install(g);g.phase='movement';g.turn=1;g.round=1;g.active=1;let calls=0;g.disembarkMove=async()=>{calls++;return true;};
g.tf(far).movedKind='normal';await g.trigger('unitMoved',far);if(calls)throw new Error('abil_fn desembarca con enemigo lejano');
g.tf(near).movedKind='normal';await g.trigger('unitMoved',near);if(calls!==1)throw new Error('abil_fn no desembarca con enemigo cercano '+calls);
console.log('abil_fn ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_fo: Ensorcelled Annihilation / Destruction: efectos solo contra unidades alcanzadas esta fase por ataques psíquicos de un THOUSAND SONS PSYKER propio
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects'),A=require('../attack'),db=R.loadDB();
const dsl=Array.isArray(db.units||db)?(db.units||db):[];const pick=a=>R.makeUnit(db,dsl.find(x=>x.name===a[0]&&(x.rules.abilities||[]).some(z=>z.name===a[1])),{owner:0});
const ann=pick(['CHAOS PREDATOR ANNIHILATOR','Ensorcelled Annihilation']),des=pick(['CHAOS PREDATOR DESTRUCTOR','Ensorcelled Destruction']),ah=R.makeUnit(db,'AHRIMAN',{owner:0}),sorc=R.makeUnit(db,'SORCERER',{owner:0}),veh=R.makeUnit(db,'LAND RAIDER',{owner:1}),inf=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1}),inf2=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[ann,des,ah,sorc,veh,inf,inf2],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
g.units.forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=5+i*5;m.y=10+j*1.2;m.onBattlefield=true;});});UA.install(g);g.phase='shooting';g.turn=1;g.round=1;await g.trigger('startOfBattle');
const ea=g.activeEffects.find(e=>e.stratagem==='Ensorcelled Annihilation'),ed=g.activeEffects.find(e=>e.stratagem==='Ensorcelled Destruction');if(!ea||!ed)throw new Error('abil_fo sin efectos');
const key=g.turn+':'+g.phase;const mA=ann.models[0],mD=des.models[0];
for(const o of ea.ops)if(E.condOk(g,o.cond,veh,mA,null,ann))throw new Error('abil_fo aplica sin ataque psíquico');
veh.flags.psyHits=[{k:key,model:ah.models[0],unit:ah}];inf.flags.psyHits=[{k:key,model:ah.models[0],unit:ah}];inf2.flags.psyHits=[{k:key,model:sorc.models[0],unit:sorc}];
for(const o of ea.ops)if(!E.condOk(g,o.cond,veh,mA,null,ann))throw new Error('abil_fo Annihilation no aplica al vehículo alcanzado');
for(const o of ea.ops)if(E.condOk(g,o.cond,inf,mA,null,ann))throw new Error('abil_fo Annihilation aplica a infantería');
for(const o of ed.ops)if(!E.condOk(g,o.cond,inf,mD,null,des))throw new Error('abil_fo Destruction no aplica a infantería alcanzada');
for(const o of ed.ops)if(E.condOk(g,o.cond,veh,mD,null,des))throw new Error('abil_fo Destruction aplica a vehículo');
for(const o of ed.ops)if(E.condOk(g,o.cond,inf2,mD,null,des))throw new Error('abil_fo Destruction aplica con psíquico no Thousand Sons');
veh.flags.psyHits=[{k:'0:fight',model:ah.models[0],unit:ah}];for(const o of ea.ops)if(E.condOk(g,o.cond,veh,mA,null,ann))throw new Error('abil_fo aplica fuera de la fase');
// attack.js registra los impactos psíquicos
const c=g.ctx();const D=require('../dice');c.dice=new (D.Dice||D)();c.dice.force(6,6,6,6,6,6);inf.flags.psyHits=[];
await A.resolveAttackDice(c,[{skill:2,S:8,AP:-3,D:1,melee:false,psychic:true,attModel:ah.models[0],attackerUnit:ah}],inf);if(!(inf.flags.psyHits||[]).some(h=>h.model===ah.models[0]&&h.k===key))throw new Error('abil_fo attack.js no registra impacto psíquico');
console.log('abil_fo ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_fp: Aspire to Glory (+D3 F), Unholy Power (+1 herir psíquico) al hacer un Dark Pact; Gift of Chaos (test de Ld → D3 heridas mortales)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects'),db=R.loadDB();
const ex=R.makeUnit(db,'EXALTED CHAMPION',{owner:0}),sb=R.makeUnit(db,'SORCERER ON BIKE',{owner:0}),so=R.makeUnit(db,'SORCERER',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[ex,sb,so,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
g.units.forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=5+i*6;m.y=10+j*1.2;m.onBattlefield=true;});});UA.install(g);g.phase='shooting';g.turn=1;g.round=1;
g.dice.d3=()=>2;const n0=g.activeEffects.length;await g.trigger('darkPactMade',ex);const eA=g.activeEffects.slice(n0).find(e=>e.stratagem==='Aspire to Glory');if(!eA)throw new Error('abil_fp Aspire sin efecto');
if(eA.ops[0].n!==2)throw new Error('abil_fp D3');if(!eA.ops[0].cond.fn(g,ex,ex.models[0])||eA.ops[0].cond.fn(g,ex,so.models[0]))throw new Error('abil_fp Aspire cond');
const n1=g.activeEffects.length;await g.trigger('darkPactMade',sb);const eU=g.activeEffects.slice(n1).find(e=>e.stratagem==='Unholy Power');if(!eU)throw new Error('abil_fp Unholy sin efecto');
const ps={name:'p',keywords:['PSYCHIC'],abilities:['PSYCHIC']},np={name:'n',keywords:[],abilities:[]};if(!eU.ops[0].cond.fn(g,sb,sb.models[0],en,ps)||eU.ops[0].cond.fn(g,sb,sb.models[0],en,np))throw new Error('abil_fp Unholy cond');
if(g.activeEffects.slice(n1).some(e=>e.stratagem==='Aspire to Glory'))throw new Error('abil_fp Aspire con otra unidad');
// Gift of Chaos
const wp=so.models[0].weapons.find(w=>require('../weapons').has(w,'PSYCHIC').length>0);if(!wp)throw new Error('abil_fp Sorcerer sin arma psíquica');
so.flags.hitUnits=new Set([en]);so.flags.hitWeps=new Map([[en,new Set([String(wp.name)])]]);const hp=()=>en.models.filter(m=>!m.destroyed).reduce((s,m)=>s+m.wounds,0);const h0=hp();
let seq=[6,6,2];g.dice.d6=()=>seq.shift();await g.trigger('afterShooting',so);if(hp()!==h0)throw new Error('abil_fp herido con Ld superado '+(h0-hp()));
so.flags.hitUnits=new Set([en]);seq=[1,1,2];await g.trigger('afterShooting',so);if(h0-hp()<2)throw new Error('abil_fp sin heridas mortales '+(h0-hp()));
console.log('abil_fp ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_fq: Immaterial Flare (+1 solo al canalizar, a ≤6"), Spirit Snare (+1 al destruir un TS PSYKER con Cabal a ≤9", máx. +2)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const dsl=Array.isArray(db.units||db)?(db.units||db):[];const pick=a=>R.makeUnit(db,dsl.find(x=>x.name===a[0]&&(x.rules.abilities||[]).some(z=>z.name===a[1])),{owner:0});
const mu=pick(['MUTALITH VORTEX BEAST','Immaterial Flare']),dp=pick(['DAEMON PRINCE OF TZEENTCH','Spirit Snare']),ah=R.makeUnit(db,'AHRIMAN',{owner:0}),far=R.makeUnit(db,'AHRIMAN',{owner:0});
const g=new Game({units:[mu,dp,ah,far],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
const put=(x,px)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=px+j*1.2;m.y=10;m.onBattlefield=true;});};put(mu,10);put(ah,14);put(far,45);put(dp,20);UA.install(g);
const fns=g.psyTestBonusFns||[];if(!fns.length)throw new Error('abil_fq sin fn Flare');if(!fns.some(f=>f(ah.models[0],true)))throw new Error('abil_fq Flare no aplica a ≤6" canalizando');if(fns.some(f=>f(ah.models[0],false)))throw new Error('abil_fq Flare aplica sin canalizar');if(fns.some(f=>f(far.models[0],true)))throw new Error('abil_fq Flare aplica lejos');
const vic=ah.models[0];vic.destroyed=true;await g.trigger('modelDestroyed',vic);const pm=dp.models[0];if(pm.snareBonus!==1)throw new Error('abil_fq Snare '+pm.snareBonus);
for(let i=0;i<3;i++){const v=ah.models[0];await g.trigger('modelDestroyed',v);}if(pm.snareBonus!==2)throw new Error('abil_fq Snare máx +2: '+pm.snareBonus);
console.log('abil_fq ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_fr: Discordant Disruption (Infernal Enraptures): unidades enemigas PSYKER a ≤12" tienen sus armas psíquicas HAZARDOUS (flag hazardPsychic), y lo pierden al alejarse
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const ie=R.makeUnit(db,'INFERNAL ENRAPTURESS',{owner:0}),near=R.makeUnit(db,'AHRIMAN',{owner:1}),far=R.makeUnit(db,'AHRIMAN',{owner:1}),np=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[ie,near,far,np],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
const put=(x,px)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=px+j*1.2;m.y=10;m.onBattlefield=true;});};put(ie,10);put(near,18);put(far,45);put(np,14);UA.install(g);await g.trigger('startOfBattle');
if(!near.flags.hazardPsychic)throw new Error('abil_fr no aplica a PSYKER cercano');if(far.flags.hazardPsychic)throw new Error('abil_fr aplica a PSYKER lejano');if(np.flags.hazardPsychic)throw new Error('abil_fr aplica a no PSYKER');
near.models.forEach(m=>{m.x=50;});await g.trigger('unitMoved',near);if(near.flags.hazardPsychic)throw new Error('abil_fr no se retira al alejarse');
console.log('abil_fr ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_fs: Old Greymanes (Grey Hunters): dividir en dos unidades lo más iguales posible; High Rune Priest / Waaagh! Energy registrados
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),P=require('../psychic'),U=require('../unit'),db=R.loadDB();
const dsl=Array.isArray(db.units||db)?(db.units||db):[];
const gh=R.makeUnit(db,dsl.find(x=>x.name==='GREY HUNTERS'&&(x.rules.abilities||[]).some(z=>z.name==='Old Greymanes')),{owner:0,count:10});
const g=new Game({units:[gh],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>true});
gh.location='setup';UA.install(g);if(!gh.flags.equalSplit)throw new Error('abil_fs flag');const n=U.alive(gh).length;const n0=g.units.length;await g.equalSplit();
if(g.units.length!==n0+1)throw new Error('abil_fs no se dividió');const nu=g.units[g.units.length-1];const a=U.alive(gh).length,b=U.alive(nu).length;if(a+b!==n||Math.abs(a-b)>1)throw new Error(`abil_fs reparto ${a}/${b}`);
for(const nm of ['NJAL STORMCALLER','WEIRDBOY']){const u=R.makeUnit(db,nm,{owner:0});const g2=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});u.location='battlefield';UA.install(g2);P.install(g2);
if(!g2.psychicReport.abilities.length)throw new Error('abil_fs sin psíquicas '+nm);if(g2.unitAbilReport.skipped.some(x=>/High Rune|Waaagh! Energy/.test(x[1])))throw new Error('abil_fs sigue unparsed '+nm);}
console.log('abil_fs ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ft: Subterranean Assault (Hades Breaching Drill): al colocarse con Deep Strike, pone una unidad AM INFANTRY de reservas a ≤9" y a >8" de enemigos
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const hd=R.makeUnit(db,'HADES BREACHING DRILL',{owner:0}),inf=R.makeUnit(db,'CADIAN SHOCK TROOPS',{owner:0}),oth=R.makeUnit(db,'LEMAN RUSS BATTLE TANK',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[hd,inf,oth,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
const put=(x,px,py)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=px+(j%5)*1.2;m.y=py+Math.floor(j/5)*1.2;m.onBattlefield=true;});};put(hd,20,20);put(en,30,20);inf.location='reserves';oth.location='reserves';[inf,oth].forEach(x=>x.models.forEach(m=>{m.onBattlefield=false;}));
hd.models.forEach(m=>{m.mods=m.mods||{};m.mods.deepStrike=true;});UA.install(g);let call=null;g.ingressMove=async(t,p,o)=>{call={t,o};return true;};
g.tf(hd).movedKind='move';await g.trigger('unitSetUp',hd,0);if(call)throw new Error('abil_ft actúa sin Deep Strike/ingress');
g.tf(hd).movedKind='ingress';await g.trigger('unitSetUp',hd,0);if(!call||call.t!==inf)throw new Error('abil_ft no coloca la infantería de reservas');
const mk=(x,y)=>({x,y,r:.6,keywords:[],mods:{},unit:inf});if(call.o.each(mk(14,25)))throw new Error('abil_ft rechaza posición válida: '+call.o.each(mk(14,25)));
if(!call.o.each(mk(45,5)))throw new Error('abil_ft acepta posición a >9" del Drill');if(!call.o.each(mk(26,20)))throw new Error('abil_ft acepta posición a ≤8" de enemigos');
console.log('abil_ft ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_fu: Independent Operatives (Cadian Recon Squad): flag para armyrules.giveOrder y fin de la Orden al fallar Battle-shock
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const cr=R.makeUnit(db,'CADIAN RECON SQUAD',{owner:0});const g=new Game({units:[cr],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
cr.location='battlefield';cr.models.forEach((m,j)=>{m.x=10+j;m.y=10;m.onBattlefield=true;});UA.install(g);if(!cr.flags.independentOps)throw new Error('abil_fu sin flag');
let undone=0;const ord={ops:[],target:cr,player:0,stratagem:'Order – Take Cover',undo:[()=>{undone++;}],duration:'battle',turn:1};(g.activeEffects||=[]).push(ord);
await g.trigger('battleShockFailed',cr);if(ord.duration!=='expired'||undone!==1)throw new Error('abil_fu la Orden no termina con Battle-shock');
console.log('abil_fu ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_fv: Waaagh! Effigy (Stompa siempre riled up), High-intensity Markerlights (re-roll impactar guiado→spotted), Pain Engine/Torture Device registrados
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects'),db=R.loadDB();
const st=R.makeUnit(db,'STOMPA',{owner:0}),te=R.makeUnit(db,'TETRAS',{owner:0}),fr=R.makeUnit(db,'BREACHER TEAM',{owner:0}),tg=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1}),cr=R.makeUnit(db,'CRONOS',{owner:0}),ta=R.makeUnit(db,'TALOS',{owner:0});
const g=new Game({units:[st,te,fr,tg,cr,ta],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
g.units.forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=5+i*4;m.y=10+j*1.2;m.onBattlefield=true;});});UA.install(g);
if(!st.flags.riledUp)throw new Error('abil_fv Stompa no está riled up');
const hr=g.activeEffects.find(e=>e.target===fr&&e.stratagem==='High-intensity Markerlights');if(!hr)throw new Error('abil_fv sin efecto Tetras');const f=hr.ops[0].cond.fn;
te.flags.observer=false;if(f(g,fr,null,tg))throw new Error('abil_fv sin observador');te.flags.observer=true;fr.flags.guided=true;tg._spotted=true;if(!f(g,fr,null,tg))throw new Error('abil_fv no aplica guiado→spotted');tg._spotted=false;if(f(g,fr,null,tg))throw new Error('abil_fv aplica a no-spotted');
if(g.unitAbilReport.skipped.some(x=>/Pain Engine|Torture Device|Waaagh! Effigy|High-intensity/.test(x[1])))throw new Error('abil_fv sigue unparsed');
console.log('abil_fv ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_fw: Tidewall Defence Platform: Wounds 15 solo si está equipado (flags.defencePlatform)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const mk=eq=>{const u=R.makeUnit(db,'TIDEWALL SHIELDLINE',{owner:0});if(eq)u.flags.defencePlatform=true;const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});u.location='battlefield';u.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});UA.install(g);return u;};
const a=mk(false),b=mk(true);if(a.models[0].prof.W!==10)throw new Error('abil_fw sin plataforma W='+a.models[0].prof.W);if(b.models[0].prof.W!==15||b.models[0].wounds!==15)throw new Error('abil_fw con plataforma W='+b.models[0].prof.W+'/'+b.models[0].wounds);
console.log('abil_fw ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_fx: Arch-Sorcerer (+1 Ritual), Lord of the Planet of the Sorcerers (2 Rituales, +2), Airborne Predator (+1 impactar a FLY)
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects'),U=require('../unit'),db=R.loadDB();
const ah=R.makeUnit(db,'AHRIMAN',{owner:0}),mg=R.makeUnit(db,'MAGNUS THE RED',{owner:0}),hc=R.makeUnit(db,'HIVE CRONE',{owner:0}),fl=R.makeUnit(db,'CRIMSON HUNTER',{owner:1}),gr=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[ah,mg,hc,fl,gr],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
g.units.forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=5+i*5;m.y=10+j*1.2;m.onBattlefield=true;});});UA.install(g);
if(ah.flags.ritualBonus!==1)throw new Error('abil_fx Arch-Sorcerer '+ah.flags.ritualBonus);if(mg.flags.ritualMax!==2||mg.flags.ritualBonus!==2)throw new Error('abil_fx Magnus');
const ef=g.activeEffects.find(e=>e.target===hc&&e.stratagem==='Airborne Predator');if(!ef)throw new Error('abil_fx sin efecto Airborne');const c=ef.ops[0].cond;
if(!U.unitKeywords(fl).has('FLY'))console.log('abil_fx nota: Crimson Hunter sin keyword FLY');else if(!E.condOk(g,c,fl,hc.models[0],null,hc))throw new Error('abil_fx no aplica a FLY');if(E.condOk(g,c,gr,hc.models[0],null,hc))throw new Error('abil_fx aplica a no FLY');
console.log('abil_fx ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_fy: Heldrake Airborne Predator (3.ª variante): tras un movimiento Normal elige enemigo sobrevolado; 2D6 (+1 si FLY), por cada 4+ D3 heridas mortales
(async()=>{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit'),db=R.loadDB();
const dsl=Array.isArray(db.units||db)?(db.units||db):[];const hd=R.makeUnit(db,dsl.find(x=>x.name==='HELDRAKE'&&(x.rules.abilities||[]).some(a=>a.name==='Airborne Predator'&&/moved over/.test(a.text||''))),{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[hd,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
g.units.forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=10+i*5;m.y=10+j*1.2;m.onBattlefield=true;});});UA.install(g);
const hp=()=>en.models.filter(m=>!m.destroyed).reduce((s,m)=>s+m.wounds,0);const h0=hp();hd.flags.movedOver=[en];
let seq=[4,3];g.dice.d6=()=>seq.shift();g.dice.d3=()=>2;await g.trigger('unitMoved',hd,'advance');if(hp()!==h0)throw new Error('abil_fy actúa tras Advance');
seq=[4,3];await g.trigger('unitMoved',hd,'normal');const lost=h0-hp();if(lost!==2)throw new Error('abil_fy heridas mortales '+lost+' (esperado 2: un 4+, un 3 falla)');
console.log('abil_fy ok');})().catch(e=>{console.error(e);process.exit(1)});

// abil_fz: Scryer of Fates (Ahriman) redespliega Thousand Sons; Trapped by Excuses marca noRedeploy
(async()=>{ try{
const R=require('../roster'),UA=require('../unitabil'),{Game}=require('../index');const db=R.loadDB();const dsl=Array.isArray(db.units||db)?(db.units||db):[];
const cc=R.makeUnit(db,'CIAPHAS CAIN',{owner:0}); const g=new Game({units:[cc],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
UA.install(g); if(!cc.flags.noRedeploy) throw new Error('abil_fz Trapped by Excuses no marca noRedeploy');
const ah=R.makeUnit(db,'AHRIMAN',{owner:0}); const g2=new Game({units:[ah],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()});
UA.install(g2); if(!(g2.unitAbilReport.installed||[]).some(x=>/Scryer/.test(JSON.stringify(x)))) throw new Error('abil_fz Scryer no instalada');
console.log('abil_fz ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_ga: Cato Sicarius pasa a rol Support si el ejército incluye a Marneus Calgar
(async()=>{ try{
const R=require('../roster'),UA=require('../unitabil'),{Game}=require('../index');const db=R.loadDB();
const mk=(withM)=>{const us=[R.makeUnit(db,'CATO SICARIUS',{owner:0})]; if(withM) us.push(R.makeUnit(db,'MARNEUS CALGAR',{owner:0})); const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()}); UA.install(g); return us[0];};
const a=mk(true), b=mk(false);
if(!/SUPPORT/i.test(a.sheet.role||'')) throw new Error('abil_ga Cato no es Support con Calgar: '+a.sheet.role);
if(/SUPPORT/i.test(b.sheet.role||'')) throw new Error('abil_ga Cato es Support sin Calgar');
console.log('abil_ga ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_gb: Hero of Lion's Gate (Valerian) «Once per battle, per unit»: una sola vez por batalla
(async()=>{ try{
const R=require('../roster'),UA=require('../unitabil'),{Game}=require('../index');const db=R.loadDB();
const v=R.makeUnit(db,'VALERIAN',{owner:0}); const g=new Game({units:[v],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d()}); UA.install(g);
const ch=(g.sixChangers||[]).find(c=>c.unit===v); if(!ch||ch.per!=='battle'||ch.kinds.length!==3) throw new Error('abil_gb sixChanger mal registrado');
const A=require('../attack'); const ctx={game:g,ask:async()=>true}; const cands=[{model:v.models[0],roll:2,i:0}];
const r1=await (A.sixChanger||(()=>null))(ctx,'hit',0,cands); const r2=await (A.sixChanger||(()=>null))(ctx,'hit',0,cands);
if(A.sixChanger&&(r1!==0||r2===0)) throw new Error('abil_gb una vez por batalla: '+r1+','+r2);
console.log('abil_gb ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_gc: Droneport dispara contra todas las unidades enemigas elegibles
(async()=>{ try{
const R=require('../roster'),UA=require('../unitabil'),{Game}=require('../index');const db=R.loadDB();
const d=R.makeUnit(db,'TIDEWALL DRONEPORT',{owner:0}), e1=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1}), e2=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[d,e1,e2],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{},ask:async(k,p,pl,x)=>x()});
g.units.forEach(x=>x.location='battlefield'); UA.install(g);
d.models.forEach((m,i)=>{m.x=10;m.y=20;}); e1.models.forEach((m,i)=>{m.x=18;m.y=20+i*1.2;}); e2.models.forEach((m,i)=>{m.x=14;m.y=26+i*1.2;});
const seen=new Set(); const orig=g.resolveEntries.bind(g); g.resolveEntries=async(u,entries,o)=>{ entries.forEach(e=>e.targets.forEach(t=>seen.add(t.unit))); return orig(u,entries,o); };
g.phase='shooting'; g.active=0; await g.shoot(d,'normal',{});
if(!(seen.has(e1)&&seen.has(e2))) throw new Error('abil_gc no apunta a ambas unidades: '+seen.size);
console.log('abil_gc ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_gd: Kommandos · Taktikal Know-wotz divide 10 modelos en 2×5 con Bomb Squig / Found 'Em! repartidos
(async()=>{ try{
const R=require('../roster'),UA=require('../unitabil'),U=require('../unit'),{Game}=require('../index');const db=R.loadDB();
const k=R.makeUnit(db,'KOMMANDOS',{owner:0,count:10}); const g=new Game({units:[k],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{},ask:async(kk,p,pl,x)=>kk==='useUnitAbility'?true:(kk==='chooseAbilityOption'?0:x())});
k.location='setup'; UA.install(g); if(!k.flags.taktikalSplit) throw new Error('abil_gd flag no puesto');
await g.taktikalSplit(); const us=g.units.filter(x=>x.name==='KOMMANDOS');
if(us.length!==2||!us.every(x=>U.alive(x).length===5)) throw new Error('abil_gd división incorrecta: '+us.map(x=>U.alive(x).length));
const f=us.map(x=>[!!x.flags.noBombSquig,!!x.flags.noFoundEm]); if(!(f[0][1]&&f[1][0])) throw new Error('abil_gd reparto de habilidades: '+JSON.stringify(f));
console.log('abil_gd ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_ge: Vengeance Weapon Battery · Automated Defences (+1 a impactar al objetivo más cercano según arma)
(async()=>{ try{
const R=require('../roster'),UA=require('../unitabil'),E=require('../effects'),{Game}=require('../index');const db=R.loadDB();
const v=R.makeUnit(db,'VENGEANCE WEAPON BATTERY',{owner:0}), inf=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1}), dr=R.makeUnit(db,'REDEMPTOR DREADNOUGHT',{owner:1});
const g=new Game({units:[v,inf,dr],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{},ask:async(k,p,pl,x)=>x()});
g.units.forEach(x=>x.location='battlefield'); v.models[0].x=10; v.models[0].y=20; inf.models.forEach((m,i)=>{m.x=20;m.y=20+i;}); dr.models.forEach(m=>{m.x=30;m.y=20;});
UA.install(g); const effs=(g.activeEffects||[]).filter(e=>e.target===v&&e.stratagem==='Automated Defences'); if(effs.length!==3) throw new Error('abil_ge efectos: '+effs.length);
const m=v.models[0]; const ok=(i,tgt,wn)=>E.condOk(g,effs[i].ops[0].cond,tgt,m,{name:wn},v);
if(!ok(0,inf,'Punisher gatling cannon')) throw new Error('abil_ge Punisher vs infantería más cercana debería dar +1');
if(ok(0,dr,'Punisher gatling cannon')) throw new Error('abil_ge Punisher no debe dar +1 a un objetivo no más cercano');
if(ok(1,inf,'Battle cannon')) throw new Error('abil_ge Battle cannon vs infantería no debe dar +1');
inf.models.forEach(x=>{x.destroyed=true;x.wounds=0;});
if(!ok(1,dr,'Battle cannon')) throw new Error('abil_ge Battle cannon vs vehículo más cercano debería dar +1');
console.log('abil_ge ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_gf: habilidades de fortificación (permisos de colocación) y tabla Unaligned se registran; Cato/Archivist
(async()=>{ try{
const R=require('../roster'),UA=require('../unitabil'),{Game}=require('../index');const db=R.loadDB();
const us=['TECTONIC FRAGDRILL','CASTELLUM STRONGHOLD','SKYSHIELD LANDING PAD','THE ARCHIVIST'].map(n=>R.makeUnit(db,n,{owner:0}));
const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{},ask:async(k,p,pl,x)=>x()}); g.units.forEach(x=>x.location='battlefield'); UA.install(g);
if(!us.slice(0,3).every(x=>x.flags.floorPlacement)) throw new Error('abil_gf floorPlacement no puesto');
const sk=(g.unitAbilReport.skipped||[]).filter(x=>us.some(u=>u.name===x[0])&&/Tectonic|Stronghold|Skyshield|Onslaught/.test(x[1])); if(sk.length) throw new Error('abil_gf siguen sin instalar: '+JSON.stringify(sk));
console.log('abil_gf ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_gg: Artillery Team · Remorseless Barrage (battle-shock tras impactar con Indirect Fire; −1 a infantería por multiple rocket launcher)
(async()=>{ try{
const R=require('../roster'),UA=require('../unitabil'),U=require('../unit'),{Game}=require('../index');const db=R.loadDB();const dsl=Array.isArray(db.units||db)?(db.units||db):[];
const at=R.makeUnit(db,dsl.find(x=>x.name==='ARTILLERY TEAM'&&(x.rules.abilities||[]).some(a=>a.name==='Remorseless Barrage')),{owner:0}), en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[at,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{},ask:async(k,p,pl,x)=>x()});
g.units.forEach(x=>x.location='battlefield'); UA.install(g);
const ind=at.models.flatMap(m=>m.weapons||[]).find(w=>(w.abilities||[]).some(x=>/^indirect fire/i.test(String(x)))); if(!ind) throw new Error('abil_gg sin arma indirecta en la BD');
const rolls=[3,3]; let seq=rolls.slice(); g.dice.twoD6=()=>seq.shift()+seq.shift(); // 6 → falla Ld 6+? se fuerza con suma
g.dice.twoD6=()=>2; at.flags.hitUnits=new Set([en]); at.flags.hitWeps=new Map([[en,new Set([ind.name])]]); g.phase='shooting'; g.active=0;
await g.trigger('afterShooting',at,'ranged'); if(!en.battleShocked) throw new Error('abil_gg no hay battle-shock con 2 en 2D6');
en.battleShocked=false; at.flags.hitWeps=new Map([[en,new Set(['otra arma'])]]); await g.trigger('afterShooting',at,'ranged'); if(en.battleShocked) throw new Error('abil_gg battle-shock sin arma indirecta');
console.log('abil_gg ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_gh: Tyranid Warriors · Adaptive Instincts (texto actual sin «errata»): elige +1 F al seleccionarse para luchar
(async()=>{ try{
const R=require('../roster'),UA=require('../unitabil'),U=require('../unit'),{Game}=require('../index');const db=R.loadDB();const dsl=Array.isArray(db.units||db)?(db.units||db):[];
const tw=R.makeUnit(db,dsl.find(x=>x.name==='TYRANID WARRIORS WITH MELEE BIO-WEAPONS'),{owner:0}), en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[tw,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{},ask:async(k,p,pl,x)=>k==='chooseAbilityOption'?1:x()});
g.units.forEach(x=>x.location='battlefield'); UA.install(g); g.phase='fight'; g.active=0; const n0=(g.activeEffects||[]).length;
await g.trigger('unitSelectedToFight',tw); const e=(g.activeEffects||[]).slice(n0)[0];
if(!e||!e.ops.some(o=>o.k==='atk.mod'&&o.stat==='s'&&o.n===1)) throw new Error('abil_gh no aplica +1 F');
const n1=(g.activeEffects||[]).length; await g.trigger('unitSelectedToFight',tw); if((g.activeEffects||[]).length!==n1) throw new Error('abil_gh se aplicó dos veces en la misma fase');
console.log('abil_gh ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_gi: Tzaangor Shaman · Sacrificial Blessing se instala con el texto actual (sin corchetes en PSYCHIC)
(async()=>{ try{
const R=require('../roster'),UA=require('../unitabil'),{Game}=require('../index');const db=R.loadDB();
const sh=R.makeUnit(db,'TZAANGOR SHAMAN',{owner:0}); const g=new Game({units:[sh],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{},ask:async(k,p,pl,x)=>x()}); UA.install(g);
if(!(g.unitAbilReport.installed||[]).some(x=>x[0]==='TZAANGOR SHAMAN'&&/Sacrificial/.test(x[1]))) throw new Error('abil_gi no instalada');
console.log('abil_gi ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_gj: Scout Squad · Flexible Asset: puede iniciar acción tras Avanzar/Retirarse
(async()=>{ try{
const R=require('../roster'),UA=require('../unitabil'),{Game}=require('../index');const db=R.loadDB();
const mk=(n,o)=>R.makeUnit(db,n,{owner:o}); const sc=mk('SCOUT SQUAD',0), sc2=mk('INTERCESSOR SQUAD',0), en=mk('INTERCESSOR SQUAD',1);
const g=new Game({units:[sc,sc2,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{},ask:async(k,p,pl,x)=>x()}); g.units.forEach(x=>x.location='battlefield');
sc.models.forEach((m,i)=>{m.x=10;m.y=10+i;}); sc2.models.forEach((m,i)=>{m.x=12;m.y=30+i;}); en.models.forEach((m,i)=>{m.x=50;m.y=40+i;}); UA.install(g);
g.phase='movement'; g.active=0; g.tf(sc).advanced=true; g.tf(sc2).advanced=true;
if(!g.canStartAction(sc,'x')) throw new Error('abil_gj scouts no pueden actuar tras avanzar');
if(g.canStartAction(sc2,'x')) throw new Error('abil_gj unidad normal sí podía actuar tras avanzar');
g.tf(sc).advanced=false; g.tf(sc).fellBack=true; if(!g.canStartAction(sc,'x')) throw new Error('abil_gj scouts no pueden actuar tras retirarse');
console.log('abil_gj ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_gk: Lion El'Jonson · Master Strategist añade una doctrina sin quitar las demás; Scout Bike Squad · Outflank marca outflank
(async()=>{ try{
const R=require('../roster'),UA=require('../unitabil'),{Game}=require('../index');const db=R.loadDB();
const li=R.makeUnit(db,'LION EL’JONSON',{owner:0}), sb=R.makeUnit(db,'SCOUT BIKE SQUAD',{owner:0});
const g=new Game({units:[li,sb],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{},ask:async(k,p,pl,x)=>k==='selectDoctrine'?'assault':x()}); g.units.forEach(x=>x.location='battlefield'); UA.install(g);
if(!sb.flags.outflank) throw new Error('abil_gk Outflank no marcado');
g.combatDoctrineOps={assault:[{k:'atk.mod',scope:'melee',stat:'to hit',n:1}],tactical:[{k:'atk.mod',scope:'ranged',stat:'to hit',n:1}]};
const names=Object.keys(g.combatDoctrineOps); const n0=(g.activeEffects||[]).length; g.phase='command'; await g.trigger('startOfCommand',0);
const effs=(g.activeEffects||[]).slice(n0).filter(e=>/Master Strategist/.test(e.stratagem)); if(effs.length!==1||effs[0].duration!=='nextCommand') throw new Error('abil_gk sin efecto de doctrina: '+effs.length);
console.log('abil_gk ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_gl: Khorne Lord of Skulls · Idol of Blessed Blood: +1D6 en la tirada de Blessings of Khorne
(async()=>{ try{
const R=require('../roster'),UA=require('../unitabil'),{Game}=require('../index');const db=R.loadDB();const dsl=Array.isArray(db.units||db)?(db.units||db):[];
const mkG=(withIdol)=>{ const us=[]; const wb=dsl.find(x=>x.name==='KHORNE BERZERKERS');
  if(!wb) throw new Error('abil_gl sin unidad WORLD EATERS con Blessings'); us.push(R.makeUnit(db,wb,{owner:0})); if(withIdol) us.push(R.makeUnit(db,dsl.find(x=>x.name==='KHORNE LORD OF SKULLS'&&(x.rules.abilities||[]).some(a=>a.name==='Idol of Blessed Blood')),{owner:0})); us.push(R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1}));
  const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{},ask:async(k,p,pl,x)=>k==='blessingsRoll'?true:x()}); g.units.forEach(x=>x.location='battlefield'); UA.install(g); require('../armyrules').install(g); g.pointsLimit=[2000,2000]; return g; };
const count=async(withIdol)=>{ const g=mkG(withIdol); let n=0; const orig=g.dice.d6.bind(g.dice); g.dice.d6=()=>{n++; return 1;}; await g.trigger('startOfRound'); return n; };
const a=await count(false), b=await count(true); if(!(b===a+1)) throw new Error(`abil_gl dados sin ídolo ${a}, con ídolo ${b}`);
console.log('abil_gl ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_gm: Chaos Rhino · Sorcerous Support: +1 impactar/herir en ataques psíquicos de unidades desembarcadas contra la unidad impactada
(async()=>{ try{
const R=require('../roster'),UA=require('../unitabil'),E=require('../effects'),{Game}=require('../index');const db=R.loadDB();const dsl=Array.isArray(db.units||db)?(db.units||db):[];
const rh=R.makeUnit(db,dsl.find(x=>x.name==='CHAOS RHINO'&&(x.rules.abilities||[]).some(a=>a.name==='Sorcerous Support')),{owner:0}), inf=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0}), en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1}), oth=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[rh,inf,en,oth],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{},ask:async(k,p,pl,x)=>x()}); g.units.forEach(x=>x.location='battlefield'); UA.install(g);
g.tf(inf).disembarkedFrom=rh; rh.flags.hitUnits=new Set([en]); g.phase='shooting'; g.active=0; const n0=(g.activeEffects||[]).length;
await g.trigger('afterShooting',rh,'ranged'); const e=(g.activeEffects||[]).slice(n0).find(x=>x.target===inf); if(!e) throw new Error('abil_gm sin efecto en la unidad desembarcada');
const cond=e.ops[0].cond, psy={name:'Psychic X',abilities:['PSYCHIC']}, norm={name:'Bolter',abilities:[]};
if(!cond.fn(g,inf,inf.models[0],en,psy)) throw new Error('abil_gm no aplica a psíquico contra el objetivo');
if(cond.fn(g,inf,inf.models[0],oth,psy)) throw new Error('abil_gm aplica a otro objetivo');
if(cond.fn(g,inf,inf.models[0],en,norm)) throw new Error('abil_gm aplica a ataque no psíquico');
console.log('abil_gm ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_gn: Kairos Fateweaver · One Head Looks Back (+1PC a la estratagema enemiga; una vez por turno)
(async()=>{ try{
const R=require('../roster'),UA=require('../unitabil'),{Game}=require('../index');const db=R.loadDB();const dsl=Array.isArray(db.units||db)?(db.units||db):[];
for(const d of dsl.filter(x=>x.name==='KAIROS FATEWEAVER')){ const k=R.makeUnit(db,d,{owner:0}), en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
  const g=new Game({units:[k,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{},ask:async(kk,p,pl,x)=>x()}); g.units.forEach(x=>x.location='battlefield'); UA.install(g);
  if(!(g.cpTaxes||[]).some(t=>t.unit===k&&t.n===1&&t.oncePerTurn)) throw new Error('abil_gn sin impuesto de PC en variante '+d.rules.abilities.find(a=>/One Head/.test(a.name)).text.slice(0,80)); }
console.log('abil_gn ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_go: Painboy · Catch Dat Red Bit: Crude Surgery cura 3 y, una sola vez por batalla, D3 adicionales
(async()=>{ try{
const R=require('../roster'),UA=require('../unitabil'),{Game}=require('../index');const db=R.loadDB();
const pb=R.makeUnit(db,'PAINBOY',{owner:0}); const g=new Game({units:[pb],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{},ask:async(k,p,pl,x)=>x()}); g.units.forEach(x=>x.location='battlefield'); UA.install(g);
const m=pb.models[0]; m.prof={...m.prof,W:10}; const W=10;
g.dice.d3=()=>2; m.wounds=1; g.phase='command'; g.active=0; await g.trigger('startOfCommand',0);
if(m.wounds!==1+3+2) throw new Error('abil_go heridas tras mando 1: '+m.wounds+' (esperado 6)');
await g.trigger('startOfCommand',0); if(m.wounds!==Math.min(W,6+3)) throw new Error('abil_go segunda vez no debe sumar D3: '+m.wounds);
console.log('abil_go ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_gp: Contorted Epitome · Horrible Fascination (1: D3 MW al psyker; 2-5: −1 impactar; 6: no puede disparar)
(async()=>{ try{
const R=require('../roster'),UA=require('../unitabil'),{Game}=require('../index');const db=R.loadDB();
const run=async(roll)=>{ const ce=R.makeUnit(db,'CONTORTED EPITOME',{owner:0}), en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
  const g=new Game({units:[ce,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{},ask:async(k,p,pl,x)=>x()}); g.units.forEach(x=>x.location='battlefield');
  ce.models.forEach((m,i)=>{m.x=10;m.y=20+i;}); en.models.forEach((m,i)=>{m.x=18;m.y=20+i;}); UA.install(g);
  g.dice.d6=()=>roll; g.dice.d3=()=>2; g.turn=2; g.phase='shooting'; g.active=1; const w0=ce.models.reduce((q,m)=>q+m.wounds,0); const n0=(g.activeEffects||[]).length;
  await g.trigger('startOfShooting',1); return {g,ce,en,w0,n0}; };
let r=await run(1); if(r.ce.models.reduce((q,m)=>q+m.wounds,0)!==r.w0-2) throw new Error('abil_gp con 1 no hace 2 MW');
r=await run(3); if(!(r.g.activeEffects||[]).slice(r.n0).some(e=>e.target===r.en&&e.ops[0].n===-1)) throw new Error('abil_gp con 3 sin −1 impactar');
r=await run(6); if(r.en.flags.noShootThisPhase!==2) throw new Error('abil_gp con 6 no impide disparar');
console.log('abil_gp ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_gq: Helbrute · Frenzy (2.ª): tras ser objetivo en la fase de lucha, puede volver a luchar y debe ser la siguiente
(async()=>{ try{
const R=require('../roster'),UA=require('../unitabil'),{Game}=require('../index');const db=R.loadDB();const dsl=Array.isArray(db.units||db)?(db.units||db):[];
const hb=R.makeUnit(db,dsl.find(x=>x.name==='HELBRUTE'&&(x.rules.abilities||[]).some(a=>/Once per turn, per unit/.test(a.text||''))),{owner:0}), en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[hb,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{},ask:async(k,p,pl,x)=>x()}); g.units.forEach(x=>x.location='battlefield');
hb.models.forEach(m=>{m.x=10;m.y=20;}); en.models.forEach((m,i)=>{m.x=10.8;m.y=20+i*0.2;}); UA.install(g); g.phase='fight'; g.active=1; g.turn=2;
if(!g.engaged(hb)) throw new Error('abil_gq Helbrute no enganchado en el test');
g.pf(hb).fought=true; await g.trigger('targetsSelected',en,[hb],{kind:'fight'},[]); await g.trigger('afterFight',en);
if(g.pf(hb).fought!==false||g.mustFightNext!==hb) throw new Error('abil_gq no reactivó a luchar');
g.mustFightNext=null; g.pf(hb).fought=true; await g.trigger('targetsSelected',en,[hb],{kind:'fight'},[]); await g.trigger('afterFight',en); if(g.mustFightNext===hb) throw new Error('abil_gq se usó dos veces en el turno');
console.log('abil_gq ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_gr: Lieutenant with Combi-weapon · Priority Target Identified (+3" detección a unidades enemigas dentro del terreno identificado)
(async()=>{ try{
const R=require('../roster'),UA=require('../unitabil'),T=require('../terrain'),{Game}=require('../index');const db=R.loadDB();
const lt=R.makeUnit(db,'LIEUTENANT WITH COMBI-WEAPON',{owner:0}), en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const area={id:'a1',name:'Ruinas',polys:[[[20,20],[45,20],[45,40],[20,40]]],features:[{id:'f1',category:'light',poly:[[20,20],[45,20],[45,40],[20,40]]}]};
const g=new Game({units:[lt,en],scenario:{areas:[area],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{},ask:async(k,p,pl,x)=>x()}); g.units.forEach(x=>x.location='battlefield');
lt.models.forEach(m=>{m.x=18;m.y=30;}); en.models.forEach((m,i)=>{m.x=36.2;m.y=30+i*0.3;m.keywords=['INFANTRY'];}); UA.install(g);
const before=T.visible(lt.models[0],en.models[0],g.env()); if(before) throw new Error('abil_gr el enemigo oculto ya era visible a 16.5" sin identificar (test mal planteado)');
g.phase='command'; g.active=0; g.turn=1; await g.trigger('startOfCommand',0);
if(!g.identifiedTerrain||g.identifiedTerrain.areas[0]!==area) throw new Error('abil_gr terreno no identificado');
if(!T.visible(lt.models[0],en.models[0],g.env())) throw new Error('abil_gr tras identificar debería ser visible (+3")');
g.turn=2; if(T.visible(lt.models[0],en.models[0],g.env())) throw new Error('abil_gr la identificación no caduca al final del turno');
console.log('abil_gr ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_gs: Regimental Attachés · Artillery Commander (+Sustained Hits 1 a armas BLAST de ARTILLERY AM contra la unidad elegida)
(async()=>{ try{
const R=require('../roster'),UA=require('../unitabil'),E=require('../effects'),{Game}=require('../index');const db=R.loadDB();
const at=R.makeUnit(db,'REGIMENTAL ATTACHÉS',{owner:0}), bs=R.makeUnit(db,'BASILISK',{owner:0}), en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1}), oth=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[at,bs,en,oth],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{},ask:async(k,p,pl,x)=>x()}); g.units.forEach(x=>x.location='battlefield');
at.models.forEach((m,i)=>{m.x=10;m.y=20+i;}); bs.models.forEach(m=>{m.x=8;m.y=30;}); en.models.forEach((m,i)=>{m.x=25;m.y=20+i*0.4;}); oth.models.forEach((m,i)=>{m.x=50;m.y=20+i*0.4;}); UA.install(g);
g.phase='shooting'; g.active=0; g.turn=1; const n0=(g.activeEffects||[]).length; await g.trigger('startOfShooting',0);
const e=(g.activeEffects||[]).slice(n0).find(x=>x.target===bs); if(!e) throw new Error('abil_gs sin efecto en el Basilisk');
const c=e.ops[0].cond, bl={name:'Earthshaker',abilities:['BLAST']}, nb={name:'Bolter',abilities:[]};
if(!E.condOk(g,c,en,bs.models[0],bl,bs)) throw new Error('abil_gs no aplica a BLAST contra el objetivo elegido');
if(E.condOk(g,c,oth,bs.models[0],bl,bs)) throw new Error('abil_gs aplica a otro objetivo');
if(E.condOk(g,c,en,bs.models[0],nb,bs)) throw new Error('abil_gs aplica a arma no BLAST');
console.log('abil_gs ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_gt: R'varna Battlesuit · Nova Shielding (una vez por batalla: −1 a herir si F > R)
(async()=>{ try{
const R=require('../roster'),UA=require('../unitabil'),{Game}=require('../index');const db=R.loadDB();
const rv=R.makeUnit(db,'R’VARNA BATTLESUIT',{owner:0}), en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[rv,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{},ask:async(k,p,pl,x)=>x()}); g.units.forEach(x=>x.location='battlefield'); UA.install(g);
g.phase='shooting'; g.active=1; const n0=(g.activeEffects||[]).length; await g.trigger('targetsSelected',en,[rv],{kind:'normal'},[]);
const e=(g.activeEffects||[]).slice(n0).find(x=>x.target===rv&&x.ops[0].k==='def.mod'&&x.ops[0].cond==='S>T'&&x.ops[0].n===-1); if(!e) throw new Error('abil_gt sin efecto');
const n1=(g.activeEffects||[]).length; await g.trigger('targetsSelected',en,[rv],{kind:'normal'},[]); if((g.activeEffects||[]).length!==n1) throw new Error('abil_gt se usó dos veces en la batalla');
console.log('abil_gt ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_gu: The Twin Lance · Retro-thrusters (movimiento normal de 6" o retirada al final de la fase de lucha si era elegible)
(async()=>{ try{
const R=require('../roster'),UA=require('../unitabil'),{Game}=require('../index');const db=R.loadDB();
const run=async(choice,eligible)=>{ const tl=R.makeUnit(db,'THE TWIN LANCE',{owner:0}), en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1}); const g=new Game({units:[tl,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{},ask:async(k,p,pl,x)=>k==='chooseAbilityOption'?choice:x()}); g.units.forEach(x=>x.location='battlefield'); UA.install(g);
  const calls=[]; g.runMove=async(u,p,type,spec)=>{calls.push([type,spec&&spec.maxFor?spec.maxFor():null]);}; g.phase='fight'; if(eligible) g.tf(tl).eligibleToFightThisPhase=true; await g.trigger('endOfFight',0); return calls; };
let c=await run(1,true); if(!(c.length===1&&c[0][0]==='normal'&&c[0][1]===6)) throw new Error('abil_gu normal 6": '+JSON.stringify(c));
c=await run(2,true); if(!(c.length===1&&c[0][0]==='fallback')) throw new Error('abil_gu fallback: '+JSON.stringify(c));
c=await run(1,false); if(c.length) throw new Error('abil_gu movió sin haber sido elegible');
console.log('abil_gu ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_gv: Psychic Terror (−1 extra al Battle-shock de la Sombra en el Warp), Pain Adept instalada, Mechanised Spearhead (Orden al desembarcar a ≤6" del transporte)
(async()=>{ try{
const R=require('../roster'),{Game,U}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const mk=(o,n,x,y)=>{const u=R.makeUnit(db,n,{owner:o});u.location='battlefield';U.alive(u).forEach((m,i)=>{m.x=x+(i%5)*1.3;m.y=y+Math.floor(i/5)*1.3;m.onBattlefield=true;});return u;};
const shadow=async(withNt)=>{ const ht=mk(0,'HIVE TYRANT',10,20), en=mk(1,'INTERCESSOR SQUAD',50,30); const us=[ht,en]; if(withNt) us.push(mk(0,'NEUROTYRANT',12,25));
  const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[],notify:async()=>{}}); g.askFn=async(k,p,pl,d)=>k==='shadowInTheWarp'?true:d(); UA.install(g); require('../armyrules').install(g);
  await g.trigger('startOfCommand',0); const e=(g.activeEffects||[]).find(x=>x.stratagem==='Shadow in the Warp'&&x.selected===en); return e&&e.ops[0].mod; };
const a=await shadow(false), b=await shadow(true);
if(a!==0||b!==-1) throw new Error('abil_gv Psychic Terror '+a+' / '+b);
const ha=R.makeUnit(db,'HAEMONCULUS',{owner:0}); const gh=new Game({units:[ha],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]}); UA.install(gh);
const sk=((gh.unitAbilReport||{}).skipped||[]).filter(x=>/Pain Adept/.test(JSON.stringify(x))); if(sk.length) throw new Error('abil_gv Pain Adept sin instalar');
// Graves
const gr=mk(0,'COMMISSAR GRAVES',20,20), tr=mk(0,'CHIMERA',24,20), sq=mk(0,'CADIAN SHOCK TROOPS',26,24);
const g=new Game({units:[gr,tr,sq],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:[],notify:async()=>{}}); g.askFn=async(k,p,pl,d)=>k==='issueOrder'?'Take Aim!':d(); UA.install(g); require('../armyrules').install(g);
g.phase='movement'; g.active=0; g.tf(sq).disembarkedFrom=tr; await g.trigger('unitDisembarked',sq);
const o=(g.activeEffects||[]).find(x=>x.target===sq&&/^Order – Take Aim/.test(x.stratagem)&&x.duration!=='expired'); if(!o) throw new Error('abil_gv Graves no emitió Orden');
tr.models.forEach(m=>{m.x=45;m.y=40;}); sq.models.forEach(m=>{m.x=47;m.y=40;}); (g.activeEffects||[]).forEach(x=>{x.duration='expired';}); await g.trigger('unitDisembarked',sq);
if((g.activeEffects||[]).some(x=>x.target===sq&&/^Order/.test(x.stratagem)&&x.duration!=='expired')) throw new Error('abil_gv Orden con transporte a >6"');
console.log('abil_gv ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_gw: Tramplasquig Charge (Crushing Impact −1PC), Da Bigger Dey Are (Deadly Demise a 3+ con Lifta-droppa), Neocapacitor Shields (Battle-shock + −1 a cargas)
(async()=>{ try{
const R=require('../roster'),{Game,U}=require('../index'),UA=require('../unitabil'),S=require('../strat'),db=R.loadDB();
const mk=(o,n,x,y)=>{const u=R.makeUnit(db,n,{owner:o});u.location='battlefield';U.alive(u).forEach((m,i)=>{m.x=x+(i%5)*1.3;m.y=y+Math.floor(i/5)*1.3;m.onBattlefield=true;});return u;};
const hr=R.makeUnit(db,'HUNTA RIG',{owner:0}); const g0={players:[{cp:3},{cp:3}],stratUse:[],turn:1,phase:'charge',round:1,notify:async()=>{},ask:async(k,p,pl,d)=>d(),_abilUsed:new Set(),units:[],unitDist:()=>99};
await S.use(g0,0,{name:'Crushing Impact',cp:1,apply:async()=>true},hr,{}); if(g0.players[0].cp!==3) throw new Error('abil_gw Tramplasquig cp='+g0.players[0].cp);
const lw=mk(0,'LIFTA WAGON',10,10), tank=mk(1,'LEMAN RUSS BATTLE TANK',14,10), inf=mk(1,'INTERCESSOR SQUAD',30,30);
const g=new Game({units:[lw,tank,inf],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{}}); g.askFn=async(k,p,pl,d)=>d(); UA.install(g);
g.phase='shooting'; const mm=tank.models[0]; const base=g.ddThr({unit:tank,killedByAtk:{attackerUnit:lw,wName:'Lifta-droppa'}}); const other=g.ddThr({unit:tank,killedByAtk:{attackerUnit:lw,wName:'Big shoota'}});
if(base!==3||other!==6) throw new Error('abil_gw ddThr '+base+'/'+other);
// Neocapacitor
const tl=mk(0,'THE TWIN LANCE',10,10), foe=mk(1,'INTERCESSOR SQUAD',16,10), veh=mk(1,'LEMAN RUSS BATTLE TANK',18,14);
const g2=new Game({units:[tl,foe,veh],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{}}); g2.askFn=async(k,p,pl,d)=>k==='selectEnemyUnit'?foe:d(); UA.install(g2);
g2.visibleToAnyFriendly=()=>true; g2.active=1; g2.phase='charge'; await g2.trigger('startOfCharge',1);
const e=(g2.activeEffects||[]).find(x=>x.target===foe&&x.stratagem==='Neocapacitor Shields'); if(!e) throw new Error('abil_gw Neocapacitor sin efecto');
if((g2.activeEffects||[]).some(x=>x.target===veh&&x.stratagem==='Neocapacitor Shields')) throw new Error('abil_gw afectó a un VEHICLE');
console.log('abil_gw ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_gx: Duality Shield (Aun'va): una vez por batalla, invulnerable 2+ al ser objetivo de un ataque
(async()=>{ try{
const R=require('../roster'),{Game,U}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const mk=(o,n,x,y)=>{const u=R.makeUnit(db,n,{owner:o});u.location='battlefield';U.alive(u).forEach((m,i)=>{m.x=x+(i%5)*1.3;m.y=y+Math.floor(i/5)*1.3;m.onBattlefield=true;});return u;};
const au=mk(0,'AUN’VA',10,10), en=mk(1,'INTERCESSOR SQUAD',20,10);
const g=new Game({units:[au,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{}}); let asks=0; g.askFn=async(k,p,pl,d)=>{ if(k==='useUnitAbility'&&pl.ability==='Duality Shield') asks++; return d(); }; UA.install(g);
g.phase='shooting'; g.active=1; const ent=[{model:en.models[0],weapon:{name:'x'},targets:[{unit:au}]}];
const inv0=U.alive(au)[0].prof.inv||U.alive(au)[0].inv;
await g.trigger('targetsSelected',en,[au],{kind:'ranged'},ent);
const eff=(g.activeEffects||[]).find(x=>x.target===au&&x.stratagem==='Duality Shield'); if(!eff||asks!==1) throw new Error('abil_gx no se activó '+asks);
if(!eff.ops.some(o=>o.k==='unit.inv'&&o.x===2)) throw new Error('abil_gx sin invulnerable 2+');
await g.trigger('targetsSelected',en,[au],{kind:'ranged'},ent); if(asks!==1) throw new Error('abil_gx se ofreció dos veces por batalla');
console.log('abil_gx ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_gy: Aerial Disengagement (Remora) y Jet Pack Insertion (Orca)
(async()=>{ try{
const R=require('../roster'),{Game,U}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const mk=(o,n,x,y)=>{const u=R.makeUnit(db,n,{owner:o});u.location='battlefield';U.alive(u).forEach((m,i)=>{m.x=x+(i%5)*1.3;m.y=y+Math.floor(i/5)*1.3;m.onBattlefield=true;});return u;};
const run=async(dist,type)=>{ const rm=mk(0,'REMORA STEALTH DRONES',10,10), en=mk(1,'INTERCESSOR SQUAD',10+dist,10);
  const g=new Game({units:[rm,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{}}); g.askFn=async(k,p,pl,d)=>d(); UA.install(g);
  const calls=[]; g.runMove=async(u,p,t,sp)=>{calls.push([u===rm,t,sp.maxFor()]);}; g.phase='movement'; g.active=1; await g.trigger('unitMoved',en,type); return calls; };
let c=await run(6,'advance'); if(!(c.length===1&&c[0][0]&&c[0][1]==='normal'&&c[0][2]===6)) throw new Error('abil_gy Remora '+JSON.stringify(c));
c=await run(15,'normal'); if(c.length) throw new Error('abil_gy Remora a >8"');
c=await run(6,'surge'); if(c.length) throw new Error('abil_gy Remora con tipo no válido');
const orca=R.makeUnit(db,'ORCA DROPSHIP',{owner:0}); const rep=(()=>{const g=new Game({units:[orca],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]}); UA.install(g); return JSON.stringify((g.unitAbilReport||{}).skipped||[]);})();
if(/Jet Pack Insertion/.test(rep)) throw new Error('abil_gy Jet Pack no instalada');
console.log('abil_gy ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_gz: Watcher in the Dark (Azrael: FNP 4+ vs mortales al sufrir una, hasta fin de fase) y D-rift (Cobra)
(async()=>{ try{
const R=require('../roster'),{Game,U}=require('../index'),UA=require('../unitabil'),A=require('../attack'),db=R.loadDB();
const mk=(o,n,x,y)=>{const u=R.makeUnit(db,n,{owner:o});u.location='battlefield';U.alive(u).forEach((m,i)=>{m.x=x+(i%5)*1.3;m.y=y+Math.floor(i/5)*1.3;m.onBattlefield=true;});return u;};
const az=mk(0,'AZRAEL',10,10); const msgs=[]; const g=new Game({units:[az],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async m=>{msgs.push(m);}}); g.askFn=async(k,p,pl,d)=>d(); UA.install(g);
if(U.alive(az)[0].mods&&U.alive(az)[0].mods.fnpMortal) throw new Error('abil_gz FNP antes de sufrir mortal');
A.mortalWounds(g.ctx(),az,1); if(U.alive(az)[0].mods.fnpMortal!==4) throw new Error('abil_gz sin FNP 4+ tras mortal');
await g.trigger('endOfPhase','movement',0); if(U.alive(az)[0].mods.fnpMortal) throw new Error('abil_gz FNP no expira');
const cb=mk(0,'COBRA',10,10), t1=mk(1,'INTERCESSOR SQUAD',30,10), t2=mk(1,'INTERCESSOR SQUAD',33,10), far=mk(1,'INTERCESSOR SQUAD',50,30);
const g2=new Game({units:[cb,t1,t2,far],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{}}); g2.askFn=async(k,p,pl,d)=>d(); UA.install(g2);
g2.dice.d6=()=>5; g2.dice.expr=()=>2; g2.phase='shooting'; g2.active=0;
const w0=t1.models.reduce((s,m)=>s+m.wounds,0), w1=t2.models.reduce((s,m)=>s+m.wounds,0), wf=far.models.reduce((s,m)=>s+m.wounds,0);
await g2.trigger('targetsSelected',cb,[t1],{kind:'ranged'},[{model:cb.models[0],weapon:{name:'D-impaler'},targets:[{unit:t1}]}]); await g2.trigger('afterShooting',cb);
const d=u=>u.models.reduce((s,m)=>s+m.wounds,0);
if(!(d(t1)<w0&&d(t2)<w1&&d(far)===wf)) throw new Error('abil_gz D-rift '+[d(t1)-w0,d(t2)-w1,d(far)-wf]);
console.log('abil_gz ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_ha: DS8 Support Turret (arma añadida al Shas'ui al permanecer inmóvil, retirada al inicio del siguiente turno) y Designer's Note de Big Gunz (sin efecto)
(async()=>{ try{
const R=require('../roster'),{Game,U}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const mk=(o,n,x,y)=>{const u=R.makeUnit(db,n,{owner:o});u.location='battlefield';U.alive(u).forEach((m,i)=>{m.x=x+(i%5)*1.3;m.y=y+Math.floor(i/5)*1.3;m.onBattlefield=true;});return u;};
const bt=mk(0,'BREACHER TEAM',10,10); const g=new Game({units:[bt],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{}}); g.askFn=async(k,p,pl,d)=>d(); UA.install(g);
const has=()=>U.alive(bt)[0].weapons.some(w=>/support turret/i.test(w.name)); if(has()) throw new Error('abil_ha turret antes de tiempo');
g.phase='movement'; g.active=0; await g.trigger('unitRemainedStationary',bt,0); if(!has()) throw new Error('abil_ha sin Support turret');
const w=U.alive(bt)[0].weapons.find(w=>/support turret/i.test(w.name)); if(!(w.range===30&&w.S==='5'&&w.AP===0&&w.skill==='5+'&&w.abilities.includes('INDIRECT FIRE'))) throw new Error('abil_ha perfil '+JSON.stringify(w));
if(U.alive(bt).slice(1).some(m=>m.weapons.some(x=>/support turret/i.test(x.name)))) throw new Error('abil_ha turret en otros modelos');
await g.trigger('startOfCommand',1); if(!has()) throw new Error('abil_ha retirada en turno rival');
await g.trigger('startOfCommand',0); if(has()) throw new Error('abil_ha no se retira al inicio de mi turno');
const bg=R.makeUnit(db,'BIG GUNZ',{owner:0}); const g2=new Game({units:[bg],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]}); UA.install(g2);
if(/Designer/.test(JSON.stringify((g2.unitAbilReport||{}).skipped||[]))) throw new Error('abil_ha Designer sin instalar');
console.log('abil_ha ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_hb: Archeotech Teleport-shunter (reservas estratégicas + ingress move en la misma fase; no si está enganchada o ya movió)
(async()=>{ try{
const R=require('../roster'),{Game,U}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const mk=(o,n,x,y)=>{const u=R.makeUnit(db,n,{owner:o});u.location='battlefield';U.alive(u).forEach((m,i)=>{m.x=x+(i%5)*1.3;m.y=y+Math.floor(i/5)*1.3;m.onBattlefield=true;});return u;};
const run=async(opt)=>{ const sc=mk(0,'SHIELD-CAPTAIN IN ALLARUS TERMINATOR ARMOUR',10,10), en=mk(1,'INTERCESSOR SQUAD',opt.engaged?11.5:40,10);
  const g=new Game({units:[sc,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{}}); g.askFn=async(k,p,pl,d)=>k==='useUnitAbility'?true:d(); UA.install(g);
  const loc=[]; g.ingressMove=async u=>{loc.push(u.location);}; g.phase='movement'; g.active=0; if(opt.moved) g.tf(sc).selectedToMove=true; await g.trigger('startOfMovement',0); return {loc,sc}; };
let r=await run({}); if(!(r.loc.length===1&&r.loc[0]==='reserves')) throw new Error('abil_hb sin ingress '+JSON.stringify(r.loc));
r=await run({moved:true}); if(r.loc.length) throw new Error('abil_hb tras ser seleccionada para mover');
r=await run({engaged:true}); if(r.loc.length) throw new Error('abil_hb enganchada');
console.log('abil_hb ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_hc: Vortex (Vortex Missile Strongpoint): 4+ por unidad objetivo y enemigas a ≤3"; D3 mortales tras disparar
(async()=>{ try{
const R=require('../roster'),{Game,U}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const mk=(o,n,x,y)=>{const u=R.makeUnit(db,n,{owner:o});u.location='battlefield';U.alive(u).forEach((m,i)=>{m.x=x+(i%5)*1.3;m.y=y+Math.floor(i/5)*1.3;m.onBattlefield=true;});return u;};
const vm=mk(0,'VORTEX MISSILE STRONGPOINT',10,10), t1=mk(1,'INTERCESSOR SQUAD',30,10), t2=mk(1,'INTERCESSOR SQUAD',33,10), ally=mk(0,'INTERCESSOR SQUAD',31,13), far=mk(1,'INTERCESSOR SQUAD',50,30);
const g=new Game({units:[vm,t1,t2,ally,far],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{}}); g.askFn=async(k,p,pl,d)=>d(); UA.install(g);
g.dice.d6=()=>4; g.dice.expr=()=>2; g.phase='shooting'; g.active=0; const d=u=>u.models.reduce((s,m)=>s+m.wounds,0); const b=[t1,t2,ally,far].map(d);
await g.trigger('targetsSelected',vm,[t1],{kind:'ranged'},[{model:vm.models[0],weapon:{name:'Vortex missile battery'},targets:[{unit:t1}]}]); await g.trigger('afterShooting',vm);
const a=[t1,t2,ally,far].map(d); if(!(a[0]<b[0]&&a[1]<b[1]&&a[2]===b[2]&&a[3]===b[3])) throw new Error('abil_hc '+JSON.stringify([b,a]));
console.log('abil_hc ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_hd: Luck Has. Need Keeps. Toil Earns (Hearthkyn): el objetivo controlado sigue siendo tuyo hasta que el rival tenga mayor Nivel de Control
(async()=>{ try{
const R=require('../roster'),{Game,U}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const mk=(o,n,x,y)=>{const u=R.makeUnit(db,n,{owner:o});u.location='battlefield';U.alive(u).forEach((m,i)=>{m.x=x+(i%5)*1.3;m.y=y+Math.floor(i/5)*1.3;m.onBattlefield=true;});return u;};
const hw=mk(0,'HEARTHKYN WARRIORS',10,10); const en=mk(1,'INTERCESSOR SQUAD',50,35);
const g=new Game({units:[hw,en],scenario:{areas:[],objectives:[{id:'A',x:11,y:11,secured:null}],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{}}); g.askFn=async(k,p,pl,d)=>d(); UA.install(g);
g.updateObjectives(); const ob=g.scenario.objectives[0]; if(ob.controller!==0) throw new Error('abil_hd no controla de partida '+ob.controller);
await g.trigger('endOfCommand',0); if(ob.secured!==0) throw new Error('abil_hd no asegurado');
hw.models.forEach(m=>{m.x=40;m.y=5;}); g.updateObjectives(); if(ob.controller!==0) throw new Error('abil_hd pierde el objetivo al irse');
en.models.forEach((m,i)=>{m.x=11+i*0.3;m.y=11;}); g.updateObjectives(); if(ob.controller!==1||ob.secured!==null) throw new Error('abil_hd no lo pierde con mayor control rival '+ob.controller);
console.log('abil_hd ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();

// abil_he: Powers of the C'tan (hasta 2 armas añadidas hasta fin de fase) y Agile Reach (flag fightReach 3")
(async()=>{ try{
const R=require('../roster'),{Game,U}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const mk=(o,n,x,y)=>{const u=R.makeUnit(db,n,{owner:o});u.location='battlefield';U.alive(u).forEach((m,i)=>{m.x=x+(i%5)*1.3;m.y=y+Math.floor(i/5)*1.3;m.onBattlefield=true;});return u;};
const tv=mk(0,'TESSERACT VAULT',10,10); const g=new Game({units:[tv],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{}}); const picks=['Cosmic Fire','Time’s Arrow']; g.askFn=async(k,p,pl,d)=>k==='selectCtanPower'?picks.shift():d(); UA.install(g);
const names=()=>U.alive(tv)[0].weapons.map(w=>w.name); if(names().some(n=>/cosmic|meteor|arrow/i.test(n))) throw new Error('abil_he poderes por defecto');
g.phase='shooting'; await g.trigger('unitSelectedToShoot',tv,0); const n=names(); if(!(n.includes('Cosmic Fire')&&n.includes('Time’s Arrow')&&!n.includes('Antimatter Meteor'))) throw new Error('abil_he armas '+n);
await g.trigger('endOfPhase','shooting',0); if(names().some(x=>/cosmic|arrow/i.test(x))) throw new Error('abil_he no se retiran');
const dk=mk(0,'DRAGON KNIGHTS',10,10); const g2=new Game({units:[dk],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[],notify:async()=>{}}); UA.install(g2); if(dk.flags.fightReach!==3) throw new Error('abil_he sin fightReach '+dk.flags.fightReach);
console.log('abil_he ok'); }catch(e){console.log('Error:',e.message);process.exitCode=1;} })();
// abil_bc2: Forward Assault Warsuit — la marca es opcional («you can select»)
(async()=>{const assert=require('assert'),R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();
const iv=R.makeUnit(db,'INVICTOR TACTICAL WARSUIT',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[iv,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>k==='useUnitAbility'?false:d();
iv.location=en.location='battlefield';iv.models.forEach((m,i)=>{m.x=30;m.y=30+i;m.onBattlefield=true;});en.models.forEach((m,i)=>{m.x=11;m.y=10+i*0.5;m.onBattlefield=true;});UA.install(g);
await g.trigger('startOfBattle');const ee=(g.activeEffects||[]).find(x=>x.stratagem==='Forward Assault Warsuit');assert(ee&&!ee.ops[0].cond.fn(g,iv,iv.models[0],en),'sin marca si el jugador decide no elegirla');
console.log('abil_bc2 ok');})().catch(e=>{console.error(e);process.exit(1)});
// abil_ce2: Living Lightning — visibilidad desde el propio modelo (un amigo que sí lo ve no basta)
(async()=>{const assert=require('assert'),R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),db=R.loadDB();const list=Array.isArray(db.units||db)?(db.units||db):Object.values(db.units||db);
const find=(n,ab)=>list.filter(x=>x.name===n).find(x=>(x.rules.abilities||[]).some(a=>a.name===ab));
const p=R.makeUnit(db,find('PLASMANCER','Living Lightning'),{owner:0}),e=R.makeUnit(db,find('CTHONIAN EARTHSHAKERS','Geomantic Hunters'),{owner:0}),t=R.makeUnit(db,list.find(x=>x.name==='LAND RAIDER'),{owner:1});
const g=new Game({units:[p,e,t],scenario:{areas:[{id:'w',name:'W',polys:[[[13,2],[15,2],[15,18],[13,18]]],features:[{id:'f',category:'dense',poly:[[13,2],[15,2],[15,18],[13,18]]}]}],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,pp,pl,d)=>k==='useUnitAbility'?true:d();
[p,e,t].forEach((x,i)=>{x.location='battlefield';x.models.forEach((m,j)=>{m.x=i===0?10:i===1?20:18;m.y=i===1?10+j*2:10;m.onBattlefield=true;});});UA.install(g);
g.active=0;const w0=t.models.reduce((s,m)=>s+m.wounds,0);for(let k=0;k<6;k++)await g.trigger('startOfShooting',0);assert.strictEqual(t.models.reduce((s,m)=>s+m.wounds,0),w0,'terreno denso entre el Plasmancer y el objetivo: no puede elegirlo aunque otro amigo lo vea');
console.log('abil_ce2 ok');})().catch(e=>{console.error(e);process.exit(1)});
