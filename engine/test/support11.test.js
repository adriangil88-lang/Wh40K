const assert=require('assert');const M=require('../muster');const d=require('../units_db.json');const f=n=>d.find(u=>u.name===n);
const sup=d.find(u=>u.role==='SUPPORT'),bg=f(sup.leads[0]),ld=d.find(u=>u.role==='LEADER'&&u.leads.includes(sup.leads[0]));
assert(M.validateAttach([{leader:sup,bodyguard:bg},{leader:ld,bodyguard:bg}],[sup]).ok,'un líder + un apoyo');
assert(!M.validateAttach([{leader:sup,bodyguard:bg},{leader:sup,bodyguard:bg}],[sup]).ok,'dos apoyos');
assert(!M.validateAttach([],[sup]).ok,'apoyo sin adjuntar');
const R=require('../roster');const k=R.makeUnit(d,'FABIUS BILE',{owner:0});assert(k.models[0].keywords.includes('CHARACTER'));
console.log('support11 OK');
