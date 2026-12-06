const assert=require('assert'); const TL=require('../terrain_layouts.json'); const L=require('../layouts'); const T=require('../terrain');
assert.strictEqual(Object.keys(TL).length,45);
let areas=0,fp=0; for(const o of Object.values(TL)){areas+=o.areas.length; fp+=o.areas.reduce((s,a)=>s+a.polys.length,0);}
assert(fp>=900,'huellas del mod (24 piezas por mapa)'); assert(areas>=900,'áreas lógicas desde las piezas del mod');
for(const [id,o] of Object.entries(TL)){ assert(o.areas.reduce((s,a)=>s+a.features.length,0)>=24,id+' 24 piezas del mod (la torre aporta 2 características)'); assert(o.areas.some(a=>a.features.some(f=>f.category==='dense'&&f.height>0)),id+' alturas del mod'); }
// objetivos: 249
let obj=0; for(const id of Object.keys(L.LAYOUTS)) obj+=L.objectivesOf(id).length; assert.strictEqual(obj,249);
// attach carga el terreno y un modelo en el centro de p10_B está en un área
const g={scenario:{areas:[],objectives:[],board:{w:60,h:44}}}; L.attach(g,'p10_B',0); assert.strictEqual(g.scenario.areas.length,TL.p10_B.areas.length);
 console.log('terrain_layouts OK',areas,fp,obj);
