const assert=require('assert');const {Game,U}=require('../index');const R=require('../roster');
(async()=>{const db=R.loadDB();
 const mk=(o,n,c,x)=>{const u=R.makeUnit(db,n,{owner:o,count:c});u.location='battlefield';U.alive(u).forEach((m,i)=>{m.x=x+i*1.2;m.y=20});return u};
 const nw=mk(0,'NECRON WARRIORS',10,10),en=mk(1,'INTERCESSOR SQUAD',5,40);
 const g=new Game({units:[nw,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]});
 g.askFn=async(k,p,pl,d)=>d(); require('../armyrules').install(g);
 for(let i=0;i<4;i++){nw.models[i].destroyed=true;nw.models[i].wounds=0}
 let b=U.alive(nw).length; for(let t=0;t<6;t++) await g.trigger('endOfCommand',0);
 assert(U.alive(nw).length>b,'vuelven modelos'); assert(U.alive(nw).length<=10);
 console.log('reanim OK',b,'->',U.alive(nw).length);
})().catch(e=>{console.error(e);process.exit(1)});
