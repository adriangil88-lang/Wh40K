const assert=require('assert');const E=require('../effects');
let p=E.parseEffect("Your unit's attacks can: Re-roll [hit rolls] of 1. Re-roll [wound rolls] of 1.");
assert.deepStrictEqual(p.unparsed,[]);assert.deepStrictEqual(p.ops.map(o=>o.what+o.v),['hit1','wound1']);
p=E.parseEffect("Select one enemy unit. Your unit's [ranged attacks] that target that unit have: [DEVASTATING WOUNDS]. [SUSTAINED HITS 1].");
assert.deepStrictEqual(p.unparsed,[]);assert(p.ops.some(o=>o.abil==='SUSTAINED HITS 1'&&o.onlySel&&o.scope==='ranged'));
p=E.parseEffect("Your unit's melee attacks have: [SUSTAINED HITS 1]. [OR: LETHAL HITS].");assert(p.ops.some(o=>o.abil==='SUSTAINED HITS 1'));
console.log('effects_lists OK');
// duración "hasta el inicio de la siguiente fase de Mando" (de cualquiera)
{ let undone=0; const g={turn:3,activeEffects:[{duration:'nextAnyCommand',turn:3,player:0,undo:[()=>undone++]}]};
  E.expire(g,'nextAnyCommand',1); assert.strictEqual(undone,0,'mismo turno: no caduca'); g.turn=4; E.expire(g,'nextAnyCommand',1); assert.strictEqual(undone,1,'caduca al empezar el turno siguiente'); assert.strictEqual(g.activeEffects.length,0); console.log('duración OK'); }
{ let p=E.parseEffect("Your unit's attacks can ignore modifiers to: BS. WS. Hit rolls and wound rolls."); assert.deepStrictEqual(p.unparsed,[]); assert.deepStrictEqual(p.ops.map(o=>o.scope+(o.skill?'S':'')+(o.hit?'H':'')),['rangedS','meleeS','allH']);
  p=E.parseEffect("Until the start of your next Command phase, your unit can ignore modifiers to your unit's: BS and WS."); assert.strictEqual(p.ops[0].scope,'all'); console.log('ignoreMods OK'); }
{ const p=E.parseEffect('Select one enemy unit within 9" of and visible to your unit. That enemy unit must immediately take a Battle-shock test, and until the end of the phase, subtract 2 from Charge rolls made for that enemy unit.'); assert.deepStrictEqual(p.unparsed,[]); assert(p.ops.some(o=>o.k==='sel.chargeMod'&&o.n===-2)&&p.ops.some(o=>o.k==='sel.battleshock')); console.log('sel charge/bs OK'); }
{ const p=E.parseEffect('Select one enemy unit. Until the end of the phase, each time a model in your unit makes an attack that targets that enemy unit, re-roll a Hit roll of 1 and re-roll a Wound roll of 1.'); assert.deepStrictEqual(p.unparsed,[]); assert(p.ops.filter(o=>o.k==='atk.rr'&&o.onlySel).length===2); console.log('onlySel generic OK'); }
// Estados de unidad definidos en el texto
{ const cat=require('../stratagems_11e.json'); const U=require('../unit');
  const c=cat.find(x=>x.name==='Pulse Onslaught'); const p=E.parseEffect(c.effect); assert.deepStrictEqual(p.unparsed,[]);
  const st=p.ops.find(o=>o.k==='state'); assert.strictEqual(st.name,'shaken'); assert.strictEqual(st.dur,'endOppTurn'); assert.deepStrictEqual(st.ops.map(o=>o.k+o.n),['unit.moveBonus-2','unit.advRollBonus-2','unit.chargeMod-2']);
  // aplicación y caducidad al final del turno del oponente
  const enemy=U.mkUnit({owner:1,name:'E',location:'battlefield',models:[U.mkModel({prof:{M:6,W:1},x:5,y:5,r:.5,onBattlefield:true})]});
  const game={turn:2,round:1,phase:'shooting',activeEffects:[],notify:async()=>{},players:[{cp:3},{cp:3}]};
  const eff={ops:p.ops.map(o=>({...o})),target:U.mkUnit({owner:0,name:'F',location:'battlefield',models:[U.mkModel({prof:{M:6,W:1},x:1,y:1,r:.5,onBattlefield:true})]}),player:0,stratagem:'PO',undo:[],duration:'phase',ctx:{mover:enemy},turn:2}; eff.selected=enemy; game.activeEffects.push(eff);
  (async()=>{ try { await E.applyAsync(game,eff); } catch(e){ console.log('applyAsync:',e.message); }
    // si la unidad elegida es 'enemy', el flag de movimiento queda reducido
    assert.strictEqual(enemy.flags.moveBonus,-2,'shaken: -2 al movimiento'); assert.strictEqual(enemy.flags.chargeMod,-2);
    E.expire({...game,turn:3},'endOppTurn',0); assert.strictEqual(game.activeEffects.length,2,'no caduca en el turno propio (jugador 0 acaba su turno)');
    game.turn=3; E.expire(game,'endOppTurn',1); assert.strictEqual(enemy.flags.moveBonus,0,'caduca al final del turno del oponente'); console.log('estados OK'); })();
}
