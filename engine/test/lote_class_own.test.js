// v1.7 A Class of Their Own: los Acastus Knights no pueden recibir mejoras
const assert=require('assert'),M=require('../muster'),R=require('../roster');const db=R.loadDB();
const r=M.validateRoster([{name:'ACASTUS KNIGHT ASTERIUS',warlord:true,enhancement:{name:'X'}}],'STRIKE FORCE',db,{});
assert(r.errors.some(e=>/no puede recibir mejoras/.test(e)),r.errors.join('|'));
console.log('lote_class_own ok');
