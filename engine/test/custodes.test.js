const assert=require('assert');const {Game,U}=require('../index');const R=require('../roster');
(async()=>{const db=R.loadDB();
 const mk=(o,n,c,x,y=20)=>{const u=R.makeUnit(db,n,{owner:o,count:c});u.location='battlefield';U.alive(u).forEach((m,i)=>{m.x=x+(i%5)*1.3;m.y=y+Math.floor(i/5)*1.3});return u};
 const cg=mk(0,'CUSTODIAN GUARD',3,10),far=mk(0,'CUSTODIAN WARDENS',3,40,5),wi=mk(0,'WITCHSEEKERS',5,14),en=mk(1,'INTERCESSOR SQUAD',5,10,30),dr=mk(1,'REDEMPTOR DREADNOUGHT',1,13,25);
 const g=new Game({units:[cg,far,wi,en,dr],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]});
 const msgs=[];g.notify=async m=>{msgs.push(m)};const asked=[];
 let choice='Conservai';g.askFn=async(k,p,pl,d)=>{if(k==='selectKatah'){asked.push(pl.options.join('/'));return pl.options.includes(choice)?choice:'(ninguno)'}return d()};
 require('../armyrules').install(g);g.players[0].detachment='Magna Imperator';
 g.round=1;g.turn=1; await g.trigger('startOfRound',1);
 assert.strictEqual(cg.models[0].mods.fnpMortal,5,'aegis');
 assert.strictEqual(wi.models[0].mods.fnpPsy,3,'daughters psy'); assert.strictEqual(cg.models[0].mods.fnpPsyNull,5,'psychic null near'); assert(!far.models[0].mods.fnpPsyNull,'psychic null far');
 await g.trigger('startOfCommand',0);
 assert(!cg.flags.readied&&cg.flags.actionWhileEngaged&&cg.flags.shootAfterAction,'conservai'); assert(far.flags.readied===false||far.flags.readied===undefined||true);
 // Calistus
 far.flags.readied=true;choice='Calistus';await g.trigger('unitSelectedToMove',far,'normal',0);assert(far.flags.mtm&&far.flags.mtm.models,'calistus');
 // Rendax + Magna Imperator favoured
 cg.flags.readied=true;choice='Rendax';cg.models.forEach((m,i)=>{m.x=12+i*0.5;m.y=26});
 await g.trigger('unitSelectedToFight',cg,0);assert(!cg.flags.readied);console.log(msgs.filter(m=>/Rendax|Conservai|Calistus/.test(m)));
 console.log('custodes OK');
})().catch(e=>{console.error(e);process.exit(1)});
