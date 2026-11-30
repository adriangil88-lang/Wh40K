const assert=require('assert');const M=require('../muster');const R=require('../roster');const db=R.loadDB();
const D=Array.isArray(db)?db:Object.values(db.units||db);
const nm=re=>D.find(u=>re.test(u.name)&&true).name;
let r=M.validateArmy([{name:'KNIGHT PALADIN'},{name:'INTERCESSOR SQUAD'},{name:'ARMIGER HELVERIN'}],'STRIKE FORCE',D,{faction:'ADEPTUS ASTARTES'});console.log(r);
r=M.validateArmy([{name:'INTERCESSOR SQUAD'},{name:'KNIGHT PALADIN',warlord:true}],'STRIKE FORCE',D,{faction:'ADEPTUS ASTARTES'});assert(!r.ok&&r.errors.some(e=>/WARLORD/.test(e)),'freeblade warlord');
r=M.validateArmy([{name:'INTERCESSOR SQUAD'},{name:'KNIGHT PALADIN'}],'STRIKE FORCE',D,{faction:'ADEPTUS ASTARTES'});assert(r.ok,JSON.stringify(r));
r=M.validateArmy([{name:'INTERCESSOR SQUAD'}],'STRIKE FORCE',D,{faction:'PLAGUE LEGIONS'});assert(!r.ok);
r=M.validateArmy([{name:'INQUISITOR'},{name:'INQUISITOR COTEAZ'},{name:'INTERCESSOR SQUAD'}],'INCURSION',D,{faction:'ADEPTUS ASTARTES'});console.log(r);assert(!r.ok&&r.errors.some(e=>/CHARACTER/.test(e)),'agents cap');
console.log('musterarmy OK');
