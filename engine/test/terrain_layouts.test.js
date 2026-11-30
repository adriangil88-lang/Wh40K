const assert=require('assert'); const TL=require('../terrain_layouts.json'); const L=require('../layouts'); const T=require('../terrain');
assert.strictEqual(Object.keys(TL).length,45);
let areas=0,fp=0; for(const o of Object.values(TL)){areas+=o.areas.length; fp+=o.areas.reduce((s,a)=>s+a.polys.length,0);}
assert.strictEqual(fp,720,'720 huellas'); assert.strictEqual(areas,617,'617 áreas lógicas (103 Single unidas)');
for(const [id,o] of Object.entries(TL)){ assert.strictEqual(o.areas.reduce((s,a)=>s+a.polys.length,0),16,id+' 16 huellas'); }
// objetivos: 249
let obj=0; for(const id of Object.keys(L.LAYOUTS)) obj+=L.objectivesOf(id).length; assert.strictEqual(obj,249);
// attach carga el terreno y un modelo en el centro de p10_B está en un área
const g={scenario:{areas:[],objectives:[],board:{w:60,h:44}}}; L.attach(g,'p10_B',0); assert.strictEqual(g.scenario.areas.length,TL.p10_B.areas.length);
const c=g.scenario.areas.find(a=>a.single); assert(c,'hay un área Single'); console.log('terrain_layouts OK',areas,fp,obj);
