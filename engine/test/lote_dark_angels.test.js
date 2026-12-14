// v1.7 Dark Angels: Lion pierde The Watchers; Bodyguard/Primarch/Icon usan ADEPTUS ASTARTES
const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
const l=R.makeUnit(db,"LION EL’JONSON",{owner:0});const names=l.sheet.rules.abilities.map(a=>a.name);
assert(!names.includes('The Watchers'),'sin The Watchers');
assert(/ADEPTUS ASTARTES INFANTRY/.test(l.sheet.rules.abilities.find(a=>a.name==='Dark Angels Bodyguard').text));
const icon=db.find(u=>u.name==='RAVENWING DARKSHROUD').rules.abilities.find(a=>a.name==='Icon of Old Caliban').text;assert(/ADEPTUS ASTARTES unit/.test(icon));
console.log('lote_dark_angels ok');
