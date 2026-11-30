const assert=require('assert');const R=require('../roster'),{Game}=require('../index');const db=R.loadDB();
const orca=R.makeUnit(db,'ORCA DROPSHIP',{owner:0});assert.ok(orca.capacity&&orca.capacity.extra,'Orca extra');
const bs=n=>({name:'X',keywords:['BATTLESUIT'],models:Array.from({length:n},()=>({destroyed:false,prof:{W:4}}))});
assert.ok(orca.capacity.extra([bs(5)],bs(1)),'6 ok');assert.ok(!orca.capacity.extra([bs(5)],bs(2)),'7 no');
const ori=R.makeUnit(db,'ORION ASSAULT DROPSHIP',{owner:0});const dr={name:'VENERABLE CONTEMPTOR DREADNOUGHT',keywords:[],models:[{}]};
assert.ok(ori.capacity.extra([],dr));assert.ok(!ori.capacity.extra([dr],{...dr}),'1 dreadnought');
console.log('lote178 ok');
