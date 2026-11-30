const assert=require('assert'); const {Game}=require('../index'); const M=require('../missions'); const S=require('../secondaries'); const U=require('../unit');
const mk=(owner,x,y,name,n=1)=>{const u=U.mkUnit({owner,name,models:Array.from({length:n},(_,i)=>U.mkModel({x:x+i*1.7,y,r:.8,prof:{W:1,OC:1}}))}); u.startingStrength=n; return u;};
const base=()=>({areas:[],board:{w:60,h:44},objectives:[{id:'H0',x:5,y:22,role:'home0',controller:null},{id:'H1',x:55,y:22,role:'home1',controller:null},{id:'C',x:30,y:22,role:'central',controller:null}]});
const newGame=(units,asks={})=>{const g=new Game({units,scenario:base(),seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>asks[k]?asks[k](pl,d):(d&&d())}); g.updateObjectives=()=>{}; return g;};
(async()=>{
  const kill=async(g,u)=>{u.models.forEach(m=>m.destroyed=true);u.location='gone';await g.trigger('unitDestroyed',u);};
  // A Grievous Blow tactical 5 / fixed 4 por unidad; No Prisoners 2 cada, máx 5
  { const a=mk(0,10,10,'A'),h=mk(1,40,30,'Horda',13),e=mk(1,50,30,'E'),f=mk(1,52,30,'F'),k=mk(1,54,30,'K'); const g=newGame([a,h,e,f,k]); M.install(g,'MEATGRINDER'); const s=S.install(g); await s.choose();
    s.st[0].active=['A GRIEVOUS BLOW','NO PRISONERS']; g.round=1;g.turn=1;g.active=0; await g.trigger('startOfTurn',0);
    for(const u of [h,e,f,k]) await kill(g,u); await g.trigger('missionEndOfTurn',0);
    assert.strictEqual(g.mission.secVP[0],10,'5 (horda) + min(4 unidades*2,5)=5'); }
  // Display of Might: sin layout hay que adjuntar uno -> zonas; usar layout real
  { const L=require('../layouts'); const a=mk(0,30,22,'A'),e=mk(1,40,40,'E'); const g=newGame([a,e]); L.attach(g,'p10_B',0); M.install(g,'MEATGRINDER'); const s=S.install(g); await s.choose();
    s.st[0].active=['DISPLAY OF MIGHT']; g.round=2;g.turn=3;g.active=0; await g.trigger('missionEndOfTurn',0); assert.strictEqual(g.mission.secVP[0],2,'1 vs 0 en No Man\'s Land'); }
  console.log('secondaries2 done');
})().catch(e=>{console.error(e.message);process.exit(1)});
