// Regresión (oráculo C): [LETHAL HITS], [SUSTAINED HITS X] y [DEVASTATING WOUNDS] del perfil de arma llegan a los parámetros del ataque (24.10, 24.23, 24.36)
const assert=require('assert');const U=require('../unit'),{Game}=require('../index');
(async()=>{
 const w={name:'T',range:24,A:'2',skill:'3+',S:'5',AP:-1,D:'1',abilities:['LETHAL HITS','SUSTAINED HITS 2','DEVASTATING WOUNDS','TWIN-LINKED'],melee:false};
 const P={M:6,T:4,Sv:3,InSv:null,W:2,Ld:6,OC:1};
 const am=U.mkModel({prof:{...P},keywords:['INFANTRY'],weapons:[w],x:10,y:10}),a=U.mkUnit({owner:0,models:[am],keywords:['INFANTRY']});
 const t=U.mkUnit({owner:1,models:[U.mkModel({prof:{...P},x:20,y:10})],keywords:['INFANTRY']});
 const g=new Game({units:[a,t],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();g.phase='shooting';
 const {atk}=await g.attackParams(a,{weapon:w,model:am},t,{kind:'normal'},g.env());
 assert(atk.lethal&&atk.sustained===2&&atk.devastating&&atk.twinLinked,'habilidades de arma no aplicadas '+JSON.stringify([atk.lethal,atk.sustained,atk.devastating]));
 console.log('wpn names ok');})().catch(e=>{console.error(e);process.exit(1)});
