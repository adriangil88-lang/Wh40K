// 25.03/25.04: DP de destacamentos vs tamaño de batalla
const assert=require('assert'),M=require('../muster');
const w=[{name:'X',warlord:true,keywords:['CHARACTER']}];
let r=M.validateRoster(w,'INCURSION',[],{detachments:['Aspect Host']}); assert(r.errors.some(e=>/DP/.test(e)),'3 DP > 2');
r=M.validateRoster(w,'STRIKE FORCE',[],{detachments:['Aspect Host']}); assert(!r.errors.some(e=>/DP/.test(e)));
r=M.validateRoster(w,'STRIKE FORCE',[],{detachments:['Ambush Predators','Ambush Predators']}); assert(r.errors.some(e=>/repetir/.test(e)));
r=M.validateRoster(w,'INCURSION',[],{detachments:['Ambush Predators']}); assert(!r.errors.some(e=>/DP/.test(e)));
console.log('lote_muster_dp ok');
