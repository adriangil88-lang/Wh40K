const assert=require('assert');const E=require('../effects');const S=require('../stratagems_11e.json');
let n=0;for(const s of S){if(!/^Orks/i.test(s.faction))continue;const base=String(s.effect).replace(/\s*\+\s?1\s?CP\s*Or:[\s\S]*$/i,'');const up=(/\+\s?1\s?CP\s*Or:\s*([\s\S]*)$/i.exec(String(s.effect))||[])[1];
for(const t of [base+(/note that/i.test(s.restrictions||'')?' '+s.restrictions:''),up].filter(Boolean)){const r=E.parseEffect(t);assert.deepStrictEqual(r.unparsed,[],s.name+' '+JSON.stringify(r.unparsed));}n++;}
console.log('orks ok',n);
