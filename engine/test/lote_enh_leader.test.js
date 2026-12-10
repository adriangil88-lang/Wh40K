// Mejoras con restricción «LEADER: A, B⏎KW model only»: solo para un líder KW unido a A o B
const assert=require('assert');const D=require('../detrules'),U=require('../unit');
const mk=(name,kw,role)=>{const u=U.mkUnit({owner:0,name,keywords:kw,models:[U.mkModel({prof:{M:6,T:4,Sv:3,W:2,Ld:6,OC:1},x:0,y:0,r:.6,keywords:[]})]});return u;};
const en={name:'Kill Kommanda',restriction:'LEADER: KOMMANDOS\nBIG MEK/WARBOSS INFANTRY model only.'};
const att=(bodyName,ldrName,ldrKw)=>{const b=mk(bodyName,['INFANTRY']),l=mk(ldrName,ldrKw);b.components=[{unit:b,role:'bodyguard',name:bodyName,keywords:b.keywords,models:b.models},{unit:l,role:'leader',name:ldrName,keywords:l.keywords,models:l.models}];b.keywords=[...new Set([...b.keywords,...l.keywords])];return b;};
assert.strictEqual(D.enhEligible(att('KOMMANDOS','BIG MEK',['CHARACTER','INFANTRY','BIG MEK']),en),true,'Big Mek con Kommandos: sí');
assert.strictEqual(D.enhEligible(att('BEAST SNAGGA BOYZ','PAINBOSS',['CHARACTER','INFANTRY','PAINBOSS']),en),false,'no lidera Kommandos');
assert.strictEqual(D.enhEligible(att('KOMMANDOS','PAINBOSS',['CHARACTER','INFANTRY','PAINBOSS']),en),false,'líder sin Big Mek/Warboss');
console.log('lote_enh_leader ok');
