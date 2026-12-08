const assert=require('assert');const E=require('../effects');const S=require('../stratagems_11e.json');const sc=require('../strat_catalog');
let n=0;for(const s of S){if(!/Drukhari/i.test(s.faction))continue;const r=E.parseEffect(String(s.effect)+(/note that/i.test(s.restrictions||'')?' '+s.restrictions:''));assert.deepStrictEqual(r.unparsed,[],s.name);n++;}
const g=nm=>S.find(x=>x.name===nm&&/Drukhari/i.test(x.faction));
assert.deepStrictEqual(sc.windowsOf(g('Vicious Blades').when,g('Vicious Blades').target),['fight.ownTargetsSelected']);
assert.deepStrictEqual(sc.windowsOf(g('Poisoner’S Art').when,g('Poisoner’S Art').target),['fight.ownAfterFought']);
assert.deepStrictEqual(sc.windowsOf(g('Preternatural Agility').when,g('Preternatural Agility').target),['movement.start','charge.start']);
assert.ok(E.parseEffect(g('Dance Macabre').effect).ops[0].altIf);
console.log('drukhari ok',n);
