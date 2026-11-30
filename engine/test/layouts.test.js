const assert=require('assert'); const L=require('../layouts');
const ids=Object.keys(L.LAYOUTS); assert.strictEqual(ids.length,45);
const area=(l,who)=>{let t=0;for(let y=0.125;y<60;y+=.25)for(let x=0.125;x<44;x+=.25)if(L.inZone(l,who,x,y))t+=.0625;return t};
const exp={step:22*20+22*12,vband:12*60,hband:18*44,stepv:14*30+8*30,circle:null,diag:44*30/2};
for(const id of ids){const l=L.LAYOUTS[id];const a=area(l,'attacker'),d=area(l,'defender');
  assert(Math.abs(a-d)<0.2,id+' áreas distintas '+a+' '+d);
  if(exp[l.shape]!=null) assert(Math.abs(a-exp[l.shape])<0.5,id+' área '+a);
  else assert(Math.abs(a-(22*30-Math.PI*81/4))<0.5,id+' circle '+a);
  // zonas disjuntas
  for(let y=0.5;y<60;y+=2)for(let x=0.5;x<44;x+=2)assert(!(L.inZone(l,'attacker',x,y)&&L.inZone(l,'defender',x,y)));}
const l=L.LAYOUTS['p09_A'];
assert(L.inZone(l,'attacker',5,19)&&!L.inZone(l,'attacker',5,21)&&L.inZone(l,'attacker',30,11)&&!L.inZone(l,'attacker',30,13));
const c=L.LAYOUTS['p11_C']; assert(L.inZone(c,'attacker',5,5)&&!L.inZone(c,'attacker',20,28)&&L.inZone(c,'defender',30,50)&&!L.inZone(c,'defender',24,32));
const g=L.LAYOUTS['p16_B']; assert(L.inZone(g,'attacker',5,5)&&!L.inZone(g,'attacker',30,20)&&L.inZone(g,'defender',40,50));
console.log('layouts tests OK',ids.length);
for(const id of ids){const o=L.LAYOUTS[id].objectives;assert(o&&o.home0&&o.home1,id+' sin hogares');assert(L.inZone(L.LAYOUTS[id],'attacker',...o.home0),id+' home0 fuera');assert(L.inZone(L.LAYOUTS[id],'defender',...o.home1),id+' home1 fuera');}
console.log('objectives sanity OK');
for(const id of ids){const l=L.LAYOUTS[id];assert(l.line,id);
  // el centro de la zona propia está en su territorio y no en el del rival; los hogares también
  for(const w of ['attacker','defender']){const o=w==='attacker'?'defender':'attacker';
    for(let y=0.5;y<60;y+=3)for(let x=0.5;x<44;x+=3)if(L.inZone(l,w,x,y)){assert(L.inTerritory(l,w,x,y),id+' zona fuera de su territorio');assert(!L.inTerritory(l,o,x,y),id+' zona en territorio rival');}}
  assert(L.inTerritory(l,'attacker',...l.objectives.home0)&&L.inTerritory(l,'defender',...l.objectives.home1),id+' hogares');}
console.log('territory OK');
