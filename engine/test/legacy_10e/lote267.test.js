const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
for(const [n,a] of [['BALLISTUS DREADNOUGHT','Ballistus Strike'],['CENTURION ASSAULT SQUAD','Annihilator Protocols'],['DESOLATION SQUAD','Targeter Optics'],['MORTIS DREADNOUGHT','Mortis Strike'],['ANCIENT IN TERMINATOR ARMOUR','Keep The Banner High'],['PEDRO KANTOR','To The Last'],['ADRAX AGATONE','Lord Of The Pyroclasts'],['JUDICIAR','Silent Fury']]){
const u=R.makeUnit(db,n,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes(a),'falta '+a);}
console.log('lote267 ok');
