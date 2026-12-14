// v1.7 Wave Serpent: capacidad 12 AELDARI INFANTRY; sin JUMP PACK; sin YNNARI salvo ASURYANI/YVRAINE/THE VISARCH; WRAITH CONSTRUCT ocupa 2
const assert=require('assert');const R=require('../roster');const db=R.loadDB();
const ws=R.makeUnit(db,'WAVE SERPENT',{owner:0}),c=ws.capacity;assert(c&&c.n===12,'capacidad 12');
const al=n=>c.allow(R.makeUnit(db,n,{owner:0}));
assert(al('HOWLING BANSHEES'),'Banshees (ASURYANI+YNNARI) sí');
assert(al('YVRAINE'),'Yvraine sí');assert(al('THE VISARCH'),'Visarch sí');
const ynOnly=R.makeUnit(db,'HOWLING BANSHEES',{owner:0});ynOnly.keywords=ynOnly.keywords.filter(k=>k!=='ASURYANI');assert(!c.allow(ynOnly),'YNNARI sin ASURYANI no');
const jp=R.makeUnit(db,'SWOOPING HAWKS',{owner:0});assert(!c.allow(jp),'JUMP PACK no');
console.log('wave_serpent_transport ok');
