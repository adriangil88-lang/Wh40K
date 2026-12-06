const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
for(const [n,a] of [['LOGAN GRIMNAR','Guile Of The Wolf (Aura)'],['NJAL STORMCALLER','Wind Walker (Psychic)'],['BROODLORD','Hypnotic Gaze (Psychic)'],['MALECEPTOR','Encephalic Diffusion (Aura, Psychic)']]){
const u=R.makeUnit(db,n,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes(a),'falta '+a);}
console.log('lote289 ok');
