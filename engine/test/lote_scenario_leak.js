// Los objetivos y áreas del escenario se copian al crear la partida: el estado de una partida (controller, states…) no debe filtrarse a la siguiente con los mismos datos de tablero (Deshacer reconstruye la partida; el oráculo juega muchas seguidas)
const assert=require('assert');const W=require('../index'),R=require('../roster'),N=require('../net');
const D=require('../../app/www/data/board_layouts.json'),db=R.loadDB();
const id=Object.keys(D)[0];const mk=()=>N.createGame(N.makeInit({lists:[[],[]],layout:id,seed:1,first:0,maxRounds:1,edition:'11e'}),{W,db,D,ask:null,notify:null});
const a=mk();assert(a.scenario.objectives!==D[id].objectives,'objetivos copiados');assert(a.scenario.areas!==D[id].areas,'áreas copiadas');
a.scenario.objectives[0].states={decoyed:0};a.scenario.objectives[0].controller=1;if(a.scenario.areas[0])a.scenario.areas[0].states={trapped:1};
const b=mk();assert(!b.scenario.objectives[0].states,'estado de objetivo filtrado');assert(b.scenario.objectives[0].controller!==1||b.scenario.objectives[0].controller==null,'controller filtrado');if(b.scenario.areas[0])assert(!b.scenario.areas[0].states,'estado de área filtrado');
assert(!D[id].objectives[0].states,'los datos de tablero siguen intactos');
console.log('lote_scenario_leak ok');
