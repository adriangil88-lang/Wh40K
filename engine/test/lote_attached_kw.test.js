// 19.03 FAQ: una unidad adjunta pierde las palabras clave de un componente cuando todos sus modelos han sido destruidos.
const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),U=require('../unit');const db=R.loadDB();
const bg=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0}),ld=R.makeUnit(db,'LIBRARIAN',{owner:0}),e=R.makeUnit(db,'TRAITOR ENFORCER',{owner:1});
const g=new Game({units:[bg,ld,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3});
const lm=ld.models.slice();g.attachUnits(bg,ld);
assert(U.unitKeywords(bg).has('PSYKER'),'con el bibliotecario vivo: PSYKER');
lm.forEach(m=>{m.destroyed=true;});
assert(!U.unitKeywords(bg).has('PSYKER'),'sin él: ya no es PSYKER');
assert(U.unitKeywords(bg).has('INFANTRY'),'conserva las del bodyguard');
console.log('lote_attached_kw ok');
