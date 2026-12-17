'use strict';
const U = require('./unit');
const G = require('./geom');
// 15 Estratagemas. Def: {name, cp, windows:[...], restrictions, targets(game,player,ctx)->[unit], apply(game,player,target,ctx,choice)}

// Habilidades de ficha que alteran estratagemas (Strategic Mastery/Sacred Command; Mysterious Saviours/Reckless Abandon)
const sheetAbils = u => [u, ...(u.components || [])].flatMap(x => (x && x.sheet && x.sheet.rules && x.sheet.rules.abilities) || []);
const RE_TL = /once per battle round, per army\)?:? when you target this unit with a core stratagem, that use is -1 ?cp/i;
const RE_DOF = /when you use the fire overwatch\/counter-?offensive stratagem, if you target this unit with that stratagem, that use is -1 ?cp/i;
const RE_CPRED = /once per (battle round|turn), (?:one (?:unit|model) from your army with this ability can use it when (?:it|its unit) is targeted with a stratagem\. if it does, |you can target this model['’]s unit with a stratagem\. if it does, |when you target this model with a stratagem, you may )reduce the (?:cp )?cost of that (?:(?:usage|use) of that stratagem|stratagem) by 1 ?cp/i;
const RE_TETHER = /each time you (?:select this unit as the target of|target (?:this unit|this model['’]s unit|the bearer['’]s unit) with) a stratagem, roll one d6(?:, adding 1 to the result if there are one or more friendly officer models within 6"|): on a ([35])\+, you gain 1 ?cp/i;
const RE_OFFB = /adding 1 to the result if there are one or more friendly officer models within 6"/i;
const RE_HI = /you can target this unit with the heroic intervention stratagem, regardless of any other uses of that stratagem this phase\. if you do: that use is -1 ?cp/i;
const RE_CO = /you can target this unit with the counter-offensive stratagem, regardless of any other uses of that stratagem this phase\. if you do: (?:• ?)?that use is -1 ?cp/i;   // Destroyer of Futures (Defiler)
const hasAbilRe = (u, re) => u && sheetAbils(u).find(a => re.test(String(a.text || '').replace(/[’‘]/g, "'").replace(/[‐‑‒–]/g, '-').replace(/\s+/g, ' ')));
// "You can target this unit with the X Stratagem for 0CP, and can do so even if you have already targeted a different unit with that Stratagem this phase" (Swooping Dive, Titan Guard)
// regex histórica: for 0 ?cp (ahora [0o] ?cp, admite la letra O de los PDF)
function freeRepeatAbil(game, unit, name) {
  if (!unit || !unit.keywords) return null;
  for (const a of sheetAbils(unit)) { const t = String(a.text || '').replace(/[’‘]/g, "'").replace(/[‐‑‒–]/g, '-').replace(/\s+/g, ' '); const mm = /you can target (?:this|that) (?:unit|model) with the ([a-z' ]+?) stratagem for [0o] ?cp, and can do so even if [^.]*?this (?:phase|turn)/i.exec(t) || /you can target (?:this|that) (?:unit|model) with the ([a-z' ]+?) stratagem,? regardless of any other uses of that stratagem this phase/i.exec(t) || /select one unit from your army with this ability as the target of the ([a-z' ]+?) stratagem for [0o] ?cp, provided that unit has not already been the target of that stratagem this phase\. this can allow you to use the \1 stratagem for a second time this phase/i.exec(t) || /one unit from your army with this ability can be targeted with the ([a-z' ]+?) stratagem for [0o] ?cp, even if you have already used that stratagem on a different unit this phase/i.exec(t);
    if (!mm || mm[1].toLowerCase() !== String(name).toLowerCase()) continue; if (/^once per battle/i.test(t) && (game._abilUsed || new Set()).has('stcost:' + unit.id + ':' + a.name)) continue; return a; }
  return null;
}
const canTarget = (game, player, unit, name) => {
  if (!unit) return false;
  if (unit.name === 'SIR HEKHTUR' && !core.some(x => String(x.name).toLowerCase() === String(name).toLowerCase())) return false;   // v1.7 «Using Sir Hekhtur»: no puede ser objetivo de Estratagemas salvo las Core
  if (unit.battleShocked) {                                                          // 01.07: no se puede apuntar a unidades en battle-shock (salvo The Lord's Will / Grim Determination)
    const RE_LEAD = /while this model is leading a unit, you can target that unit with stratagems even (?:while|when) it is battle-? ?shocked/i, RE_OFF = /while this unit contains an officer, you can target this unit with stratagems even (?:while|when) it is battle-? ?shocked/i;
    const ok = (hasAbilRe(unit, RE_OFF) && U.alive(unit).some(m => U.modelKw(m).includes('OFFICER') || U.unitKeywords(unit).has('OFFICER'))) || (unit.components || []).some(c => c.unit !== unit && c.role === 'leader' && U.alive(c.unit).length && hasAbilRe(c.unit, RE_LEAD));
    if (!ok) return false; }
  const ph = game.turn + ':' + game.phase;
  const used = game.stratUse.filter(s => s.player === player && s.phaseKey === ph);
  if (used.some(s => s.name === name && !s.allowRepeat) && !(/^heroic intervention$/i.test(name) && hasAbilRe(unit, RE_HI)) && !(/^counter-offensive$/i.test(name) && hasAbilRe(unit, RE_CO)) && !freeRepeatAbil(game, unit, name) && !(game.stratRepeat || []).some(f => f(unit, name, player))) return false;              // 15.01: misma estratagema 1 vez por fase
  if (used.some(s => s.target === unit && !s.allowMulti)) return false;             // 15.01: misma unidad solo 1 estratagema por fase
  return true;
};
const onceBattleUsed = (game, player, name) => game.stratUse.some(s => s.player === player && s.name === name);
// Variante de aura: "when a friendly [KW] unit within 12" of this/that model is targeted with a Stratagem ... reduce the CP cost by 1CP" (Will Of The Hive Mind, Fevered Strategist, Direct The Slaughter, Grim Efficiency, Tactical Genius)
const RE_CPAURA = /once per battle round, (?:one (?:model|unit) from your army with this ability can use it when|when) an? friendly ([A-Za-z' ]+?) unit within (\d+)" of (?:that|this) (?:model|unit) is targeted with a stratagem[.,](?: this model can use this ability\.)? if it does, reduce the cp cost of that (?:use|usage) of that stratagem by 1 ?cp/i;
const RE_CPTG = /once per battle round, one friendly ([A-Za-z' ]+?) unit within (\d+)" of this model can be targeted with a stratagem\. if it does, reduce the cp cost of that (?:use|usage) of that stratagem by 1 ?cp/i;
function cpAuraSource(game, player, target) {
  const U = require('./unit'); if (!target || !target.keywords || !game.units || !game.unitDist) return null; const kws = U.unitKeywords(target);
  for (const f of game.units) { if (f.owner !== player || f.location !== 'battlefield' || !U.alive(f).length || f.battleShocked && false) continue;
    for (const a of sheetAbils(f)) { const t = String(a.text || '').replace(/[’‘]/g, "'").replace(/[‐‑‒–]/g, '-').replace(/[”“]/g, '"').replace(/\s+/g, ' '); const m = RE_CPAURA.exec(t) || RE_CPTG.exec(t); if (!m) continue;
      if (!kws.has(m[1].trim().toUpperCase())) continue; if (game.unitDist(f, target) > +m[2] + 1e-9) continue; return { src: f, name: a.name }; } }
  return null;
}
function cost(game, def, player, opts = {}) { let c = def.cp + (opts.extraCP || 0); if (opts.reduce) c -= opts.reduce; return Math.max(0, c); } // v1.1: "0CP sin nombrar" reduce 1CP
function chargeOkG(game, player, target, t) {   // Guardians Of The Machine: «each time an enemy unit ends a charge move engaged with … friendly X units and within N" of this unit»
  const m = /each time an enemy unit ends a charge move engaged with one or more friendly ([a-z ]+?) units and within (\d+)["”] of this unit/i.exec(String(t || '').replace(/\s+/g, ' ')); if (!m) return true; const ws = m[1].toUpperCase().split(/\s+/), N = +m[2];
  return game.units.some(e => e.owner !== player && e.location === 'battlefield' && U.alive(e).length && game.tf(e).charged && game.unitDist(e, target) <= N + 1e-9 && game.engagedWith(e).some(f => f.owner === player && ws.every(w => [...U.unitKeywords(f)].join(' ').includes(w)))); }
async function use(game, player, def, target, ctx, choice = {}) {
  if (target) (game._phaseTgt ||= []).push({ name: def.name, id: target.id, round: game.round, turn: game.turn, phase: game.phase });
  if (def.oncePerTargetBattle && target) (game._stratTgt ||= new Set()).add(def.name + ':' + player + ':' + target.id);   // «no puedes usarlo sobre el mismo modelo más de una vez por batalla»
  if (def.upgradeCP && game.players[player].cp >= (def.cp || 0) + def.upgradeCP && choice.upgraded === undefined) { choice.upgraded = !!(await game.ask('upgradeStratagem', player, { stratagem: def.name, extraCP: def.upgradeCP, text: def.upText }, () => false)); if (choice.upgraded) choice.extraCP = (choice.extraCP || 0) + def.upgradeCP; }   // «+1CP — Or: …» (Hulking Brutes)
  let c = cost(game, def, player, choice);
  if (def.name === 'BATTLEFIELD COMMAND' && c > 0 && target && game.scenario && game.scenario.boarding) {   // Peerless Leader: una vez por ronda, 0CP aunque ya hayas elegido otra unidad esta fase
    const pl = baLeaderOf(game, player, target).find(l => l.enhancement && /^peerless leader$/i.test(l.enhancement.name) && (l.flags._peerless || 0) !== game.round);
    if (pl) { pl.flags._peerless = game.round; c = 0; await game.notify(`Peerless Leader: ${pl.name} permite usar ${def.name} por 0PC.`, player); } }
  const hi = /^heroic intervention$/i.test(def.name) && target && hasAbilRe(target, RE_HI) && chargeOkG(game, player, target, hasAbilRe(target, RE_HI).text);
  const co = !hi && /^counter-offensive$/i.test(def.name) && target && hasAbilRe(target, RE_CO);
  if (co && c > 0) { c -= 1; await game.notify(`${co.name}: ${target.name} puede ser objetivo de ${def.name} (−1PC).`, player); }
  if (hi && c > 0) { c -= 1; await game.notify(`${hasAbilRe(target, RE_HI).name}: ${target.name} puede ser objetivo de ${def.name} (−1PC).`, player); }
  { // Tactical Leader (errata v1.7, 9-dic-2026): «(Once per battle round, per army): When you target this unit with a core stratagem, that use is -1 CP.»
    const nm = x => String(x || '').toLowerCase().replace(/[^a-z]/g, ''), isCore = core.some(x => nm(x.name) === nm(def.name));
    const tl = c > 0 && isCore && target && hasAbilRe(target, RE_TL), kTL = 'tleader:' + player + ':' + game.round;
    if (tl && !(game._abilUsed || new Set()).has(kTL)) { const yes = await game.ask('useCpReduce', player, { unit: target, ability: tl.name || 'Tactical Leader', stratagem: def.name }, () => true); if (yes) { (game._abilUsed ||= new Set()).add(kTL); c -= 1; await game.notify(`Tactical Leader: ${target.name} reduce en 1PC el coste de ${def.name} (una vez por ronda de batalla, por ejército).`, player); } }
    const dd = c > 0 && /^(fire overwatch|counter-?offensive)$/i.test(def.name) && target && hasAbilRe(target, RE_DOF);   // Defiler, Destroyer of Futures (v1.7): sin límite de uso
    if (dd) { c -= 1; await game.notify(`${dd.name || 'Destroyer of Futures'}: ${target.name} reduce en 1PC el coste de ${def.name}.`, player); }
  }
  const red = c > 0 && target && hasAbilRe(target, RE_CPRED); const per = red && /once per turn/i.test(red.text.replace(/[’‘]/g, "'").replace(/[‐‑‒–]/g, '-')) ? 't' + game.turn : 'r' + game.round; const rk = red && ('cpred:' + target.id + ':' + red.name + ':' + per);
  if (red && !(game._abilUsed || new Set()).has(rk)) { const yes = await game.ask('useCpReduce', player, { unit: target, ability: red.name, stratagem: def.name }, () => true); if (yes) { (game._abilUsed ||= new Set()).add(rk); c -= 1; await game.notify(`${red.name}: ${target.name} reduce en 1PC el coste de ${def.name} (una vez por ronda).`, player); } }
  if (c > 0 && target) { const au = cpAuraSource(game, player, target); if (au) { const k2 = 'cpred:' + au.src.id + ':' + au.name + ':' + game.round; if (!(game._abilUsed || new Set()).has(k2)) { const yes = await game.ask('useCpReduce', player, { unit: au.src, ability: au.name, stratagem: def.name }, () => true); if (yes) { (game._abilUsed ||= new Set()).add(k2); c -= 1; await game.notify(`${au.name}: ${au.src.name} reduce en 1PC el coste de ${def.name} (una vez por ronda).`, player); } } } }
  if (/^rapid ingress$/i.test(def.name) && target && target.flags && target.flags.homer && !target.flags.homerUse) { const h = target.flags.homer; if (await game.ask('useUnitAbility', player, { unit: target, ability: 'Teleport Homer', text: 'Rapid Ingress con la ficha de Teleport Homer (' + (h.free ? '0PC' : '-1PC') + ')' }, () => true)) { target.flags.homerUse = true; c = h.free ? 0 : Math.max(0, c - 1); } }
  if (c > 0 && target && target.keywords && !hi && !co) {   // "You can target this unit/model with the X Stratagem for 0CP" (Swooping Dive, Shock Charge) / "That use is -1 CP" (Pouncing Leap)
    const sa = sheetAbils(target).find(a => { const t = String(a.text || '').replace(/[’‘]/g, "'").replace(/[‐‑‒–]/g, '-').replace(/\s+/g, ' '); const mm = /you can target (?:this|that) (?:unit|model(?:'s unit)?) with the ([a-z' /]+?) stratagem(?: for [0o] ?cp)?/i.exec(t) || /when you target (?:this|that) unit with the ([a-z' /]+?) stratagem, that use is -1 ?cp/i.exec(t) || /select one (?:model|unit) from your army with this ability as the target of the ([a-z' ]+?) stratagem for [0o] ?cp/i.exec(t) || /one unit from your army with this ability can be targeted with the ([a-z' ]+?) stratagem for [0o] ?cp, even if/i.exec(t) || /you can target one model with this ability with the ([a-z' ]+?) stratagem for [0o] ?cp/i.exec(t); return mm && mm[1].toLowerCase().split(/\s*\/\s*|\s+or(?: the)?\s+/).map(s => s.trim()).includes(def.name.toLowerCase()) && (!/leading a unit/i.test(t) || (target.components || []).length > 1) && (/for [0o] ?cp/i.test(t) || /that use is -1 ?cp/i.test(t)) && chargeOkG(game, player, target, t); });
    if (sa) { const t = String(sa.text).replace(/[’‘]/g, "'").replace(/[‐‑‒–]/g, '-'), once = /^once per battle/i.test(t), onceT = /^once per turn/i.test(t) || /can only be targeted with that stratagem once per turn/i.test(t), onceR = /^once per battle round/i.test(t), kr = 'strd:' + target.id + ':' + sa.name + ':' + game.round, k3 = 'stcost:' + target.id + ':' + sa.name, kt = 'sttn:' + target.id + ':' + sa.name + ':' + game.turn, kph = 'stph:' + target.id + ':' + sa.name + ':' + game.turn + ':' + game.phase, perPhase = /has not already been the target of that stratagem this phase/i.test(t) || /^[^:]*\(once per phase, per unit\)/i.test(t);
      if (!(once && (game._abilUsed || new Set()).has(k3)) && !(onceT && (game._abilUsed || new Set()).has(kt)) && !(onceR && (game._abilUsed || new Set()).has(kr)) && !(perPhase && (game._abilUsed || new Set()).has(kph))) { const free = /for [0o] ?cp/i.test(t); const yes = await game.ask('useUnitAbility', player, { unit: target, ability: sa.name, text: free ? `${def.name} cuesta 0PC` : `${def.name} cuesta −1PC` }, () => true);
        if (yes) { if (once) (game._abilUsed ||= new Set()).add(k3); if (perPhase) (game._abilUsed ||= new Set()).add(kph); if (onceT) (game._abilUsed ||= new Set()).add(kt); if (onceR) (game._abilUsed ||= new Set()).add(kr); if (/each time you use this ability, one bodyguard model in that unit is destroyed/i.test(t)) { const bg = (target.components || []).filter(cc => cc.role !== 'leader').flatMap(cc => (cc.unit.models || [])).filter(mo => !mo.destroyed && mo.wounds > 0); if (bg.length) { const mo = bg[bg.length - 1]; mo.wounds = 0; require('./attack').destroyModel(game.ctx(), mo, false); await game.flushDestroyed(); await game.notify(`${sa.name}: un Bodyguard de ${target.name} es destruido.`, player); } } if (/even if (?:you have already targeted|another unit from your army has already been targeted)|can allow you to use the [a-z' ]+ stratagem for a second time this phase|regardless of any other uses of that stratagem this phase/i.test(t)) choice._repeat = true; if (/re-roll the subsequent charge roll/i.test(t) && game.units.some(f => f.owner === player && f.location === 'battlefield' && require('./unit').alive(f).length && require('./unit').unitKeywords(f).has('ADEPTUS TITANICUS'))) { const had = !!target.flags.rrCharge; target.flags.rrCharge = true; const fin = async () => { if (!had) target.flags.rrCharge = false; }; game.on('endOfPhase', fin); await game.notify(`${sa.name}: ${target.name} puede repetir la tirada de carga posterior.`, player); } c = free ? 0 : c - 1; await game.notify(`${sa.name}: ${def.name} sobre ${target.name} cuesta ${c}PC.`, player); } } } }
  { const rz = c > 0 && target && hasAbilRe(target, /once per battle round, one unit from your army with this ability can be targeted with a stratagem for [0o] ?cp, even if another unit from your army has already been targeted with that stratagem this phase/i);   // Rites Of Battle (Carab Culln the Risen)
    if (rz) { const k4 = 'rz0:' + player + ':' + rz.name + ':' + game.round; if (!(game._abilUsed || new Set()).has(k4)) { const yes = await game.ask('useUnitAbility', player, { unit: target, ability: rz.name, text: `${def.name} cuesta 0PC (una vez por ronda de batalla)` }, () => true); if (yes) { (game._abilUsed ||= new Set()).add(k4); c = 0; await game.notify(`${rz.name}: ${def.name} cuesta 0PC.`, player); } } } }
  for (const fn of game.cpReducers || []) { if (c <= 0) break; c -= (await fn(def, target, player, c)) || 0; }
  if (target && target.flags && target.flags.stratCostMult > 1 && U.alive(target).length) { const ex = (target.flags.stratCostMult - 1) * (def.cp || 0); if (ex > 0) { c += ex; await game.notify(`${target.name}: ${def.name} cuesta ${target.flags.stratCostMult} veces su coste (+${ex}PC).`, player); } }   // Towering Wraith Construct
  if (game._cpRepeat) { choice._repeat = true; game._cpRepeat = false; }   // reductor que permite repetir la estratagema en la misma fase (Beast Handler)
  if (target) for (const tx of game.cpTaxes || []) { if (tx.owner === player || !U.alive(tx.unit).length || tx.unit.location !== 'battlefield') continue; if (typeof tx.when === 'function' && !tx.when()) continue; if (tx.oncePerTurn && tx.last === game.turn) continue; if (U.alive(target).some(tm => (tx.models ? tx.models.filter(sm => !sm.destroyed && sm.wounds > 0 && sm.onBattlefield !== false) : U.alive(tx.unit)).some(sm => G.hdist(tm, sm) <= tx.dist + 1e-9))) { c += tx.n; if (tx.oncePerTurn) tx.last = game.turn; await game.notify(`${tx.name}: ${def.name} cuesta +${tx.n}PC (${target.name} a ${tx.dist}" de ${tx.unit.name}).`, player); } }   // 'increase the cost of that use by 1CP' (Lord Of Deceit)
  for (const st of game.stratTaxes || []) if (st.player === player && String(st.name).toLowerCase() === String(def.name).toLowerCase()) { c += st.n; await game.notify(`${st.src}: ${def.name} cuesta +${st.n}PC para J${player + 1}.`, player); }   // Counter-Tactics: coste de volver a usar esa estratagema
  for (const f of game.stratDiscountFns || []) { const n = await f(player, def, target); if (n) c = Math.max(0, c + n); }   // reducciones condicionales (p. ej. Master of the Pageant)
  if (game.players[player].cp < c) {                                                 // FAQ: tras un aumento de coste sin PC suficientes, no se gastan PC ni se resuelve, pero cuenta como usada esta fase
    if (c > cost(game, def, player, choice) && game.players[player].cp >= cost(game, def, player, choice)) { game.stratUse.push({ name: def.name, player, target, phaseKey: game.turn + ':' + game.phase, round: game.round, active: game.active, allowRepeat: false }); await game.notify(`${def.name}: no hay PC suficientes tras el aumento de coste (${c}PC); no se gasta ningún PC y cuenta como usada esta fase.`, player); }
    return false; }
  game.players[player].cp -= c;                                                      // 15.01 paso 2
  { const tt = target && hasAbilRe(target, RE_TETHER); if (tt) { let r = game.dice.d6(); if (tt.text && RE_OFFB.test(tt.text) && game.units && game.unitDist && game.units.some(o => o !== target && o.owner === player && (o.keywords||[]).includes('OFFICER') && game.unitDist(o, target) <= 6)) r += 1; const thr = +((/on a ([35])\+/i.exec(tt.text || '') || [])[1] || 5); await game.notify(`${tt.name}: ${target.name} es objetivo de ${def.name}; tirada D6 = ${r} (${thr}+ gana 1PC).`, player); if (r >= thr) { game.players[player].cp += 1; await game.notify(`${tt.name}: J${player + 1} gana 1PC.`, player); } } }
  game.stratUse.push({ name: def.name, player, target, phaseKey: game.turn + ':' + game.phase, round: game.round, active: game.active, allowRepeat: !!hi || !!co || !!choice._repeat });
  await game.notify(`J${player + 1} usa la estratagema ${def.name} (${c}PC) sobre ${target ? target.name : '—'}.`, player);
  if (ctx && typeof ctx === 'object') ctx.cpPaid = c;
  if (typeof game.trigger === 'function') await game.trigger('stratagemUsed', def, player, target, ctx);
  if (target && game.scenario && game.scenario.boarding && !/^INFERNAL PATRONS$/i.test(def.name) && game.offerStratagemWindow && game.stratagems.some(x => /^INFERNAL PATRONS$/i.test(x.name))) {   // Infernal Patrons: «just after your opponent targets a unit from their army with a Stratagem»
    const c2 = { enemyUnit: target, stratUser: player, stratDef: def, stratCancel: false }; await game.offerStratagemWindow('stratagem.targeted', 1 - player, c2);
    if (c2.stratCancel) { await game.notify(`Infernal Patrons: el uso de ${def.name} no tiene efecto.`, player); return false; } }
  const res = await def.apply(game, player, target, ctx, choice);                      // paso 3
  if (typeof game.trigger === 'function') await game.trigger('stratagemResolved', def, player, target, ctx);
  return res;
}
async function offerWindow(game, window, player, ctx) {
  ctx = Object.assign({}, ctx || {}, { window });   // las condiciones de objetivo dependen de la ventana
  const options = [];
  for (const def of game.stratagems) {
    if (!(def.window === window || (def.windows || []).includes(window))) continue;
    if (game.players[player].cp < def.cp) continue;
    if (def.source === 'catalog' && def.detachment && game.players[player].detachment && !(game.players[player].detachments || [game.players[player].detachment]).some(x => String(x).toLowerCase() === String(def.detachment).toLowerCase())) continue;   // estratagemas de destacamento: solo para quien lo usa
    if (def.source === 'catalog' && def.faction && game.players[player].detFaction && game.players[player].detFaction !== def.faction) continue;
    if (def.oncePerBattle && onceBattleUsed(game, player, def.name)) continue;
    if (game._stratBlock && game._stratBlock.some(x => x.player === player && x.name === def.name && x.key === game.turn + ':' + game.phase)) continue;   // Infernal Patrons: no puede volver a usarla esta fase
    if (def.cooldownNextCmd) { const last = game.stratUse.filter(s => s.player === player && s.name === def.name).slice(-1)[0]; if (last) { const t0 = +String(last.phaseKey).split(':')[0], nextOwn = last.active === player ? t0 + 2 : t0 + 1; if (game.turn < nextOwn || (game.turn === nextOwn && game.active === player && ['start', 'command'].includes(game.phase))) continue; } }   // Psi Surge: «hasta el final de tu próxima fase de Mando no puedes volver a usarlo»
    if (def.oncePerTargetBattle && !(def.targets ? def.targets(game, player, ctx) : []).some(t => !(game._stratTgt || new Set()).has(def.name + ':' + player + ':' + t.id))) continue;
    if (def.notRound1 && game.round === 1) continue;
    if (def.minRound && game.round < def.minRound) continue;
    if (def.maxRound && game.round > def.maxRound) continue;
    { const dm = ctx && ctx.destroyedKw && /destroys an? \[?([A-Z][A-Z' ]*(?: or [A-Z][A-Z' ]*)*)\]?(?:\s*\])? unit/.exec(String(def.whenText || '').replace(/\]|\[/g, '')); if (dm) { const want = dm[1].split(/ or /i).map(x => x.trim().toUpperCase()), have = new Set(ctx.destroyedKw.map(x => String(x).toUpperCase())); if (!want.some(w => have.has(w))) continue; } }   // «destroys a DIRE AVENGERS or GUARDIANS unit»   // «cannot use this Stratagem during the first (or second) battle round»
    { const dm2 = ctx && ctx.destroyedKw && /just after an? \[?([A-Z][A-Z' ]*?)\]? unit from your army/.exec(String(def.whenText || '').replace(/\]|\[/g, '')); if (dm2) { const want = dm2[1].trim().split(' ').map(x => x.toUpperCase()), have = new Set(ctx.destroyedKw.map(x => String(x).toUpperCase())); if (!want.every(w => have.has(w))) continue; } }   // «just after an ASTRA MILITARUM INFANTRY REGIMENT unit from your army is destroyed»
    if (/unravelling/i.test(String(def.when || def.text || '')) && ctx && ctx.mover && !(ctx.mover.flags && ctx.mover.flags.unravelling)) continue;   // sólo contra enemigos «unravelling»
    const nearM = /within (\d+)["”] of that \[?[A-Z ]*\]? ?[a-z]* ?unit/i.exec(String(def.targetText || '')); 
    const ts = (def.targets ? def.targets(game, player, ctx) : []).filter(t => canTarget(game, player, t, def.name)).filter(t => !(def.oncePerTargetBattle && (game._stratTgt || new Set()).has(def.name + ':' + player + ':' + t.id))).filter(t => !(def.mutex && (game._phaseTgt || []).some(e => e.name === def.mutex && e.id === t.id && e.round === game.round && e.turn === game.turn && e.phase === game.phase))).filter(t => !(nearM && ctx && ctx.unit && t !== ctx.unit && game.unitDist(t, ctx.unit) > +nearM[1] + 1e-9));   // «within N" of that … unit» (p.ej. Mass Transmogrification)
    if (ts.length) options.push({ def, targets: ts });
  }
  if (!options.length) return null;
  const pick = await game.ask('useStratagem', player, { window, options: options.map(o => ({ name: o.def.name, cp: o.def.cp, targets: o.targets, text: o.def.text })) }, () => null);
  if (!pick) return null;
  const o = options.find(x => x.def.name === pick.name); if (!o) return null;
  const target = pick.target && o.targets.includes(pick.target) ? pick.target : o.targets[0];
  return use(game, player, o.def, target, ctx, pick.choice || {});
}
// 15.02 Command Re-roll
const REROLLABLE = new Set(['advance', 'charge', 'damage', 'hazard', 'hit', 'save', 'wound', 'attacks']);
async function commandReroll(game, kind, player, payload) {
  let ch = null; if (game.actOfFaith && payload && payload.rolls) { ch = await game.actOfFaith(kind, player, payload); if (ch) payload = Object.assign({}, payload, { rolls: ch }); }
  const r = await commandReroll0(game, kind, player, payload); return r || ch || null;
}
async function commandReroll0(game, kind, player, payload) {
  const def = game.stratagems.find(s => s.name === 'COMMAND RE-ROLL'); if (!def || !REROLLABLE.has(kind)) return null;
  if (game.players[player].cp < def.cp) return null;
  const unit = payload.unit; if (!canTarget(game, player, unit, def.name)) return null;
  if (!payload.rolls && payload.value === undefined) return null;
  const pick = await game.ask('commandReroll', player, { kind, rolls: payload.rolls, value: payload.value, unit }, () => null);
  if (pick === null || pick === undefined) return null;
  const ok = await use(game, player, def, unit, null, {}); if (ok === false) return null;
  if (payload.rolls) {
    if (kind === 'charge') return null; // lo gestiona quien llama: se repite completa (2D6)
    const i = pick; const out = payload.rolls.slice(); out[i] = game.dice.d6(); return out;
  }
  if (payload.value !== undefined) { return typeof pick === 'number' ? game.dice.expr(payload.expr || 'D6') : null; }
  return null;
}
// ---- Estratagemas núcleo -----
const core = [
  { name: 'COMMAND RE-ROLL', cp: 1, windows: ['roll'], text: 'Repite una tirada de ese tipo (si son varios dados, uno; la de carga se repite entera).', targets: () => [], apply: async () => true },
  { name: 'EPIC CHALLENGE', cp: 1, windows: ['fight.afterSelect'], text: 'Un modelo CHARACTER de tu unidad: sus armas cuerpo a cuerpo tienen [PRECISION] hasta fin de fase.',
    targets: (g, p, c) => c.unit && c.unit.owner === p && U.unitHas(c.unit, 'CHARACTER') ? [c.unit] : [],
    apply: async (g, p, t, c, ch) => { const ms = U.alive(t).filter(U.isChar); if (!ms.length) return false; const m = await g.ask('epicChallengeModel', p, { models: ms }, () => ms[0]); if (!m) return false; m.mods.precisionMelee = g.turn + ':' + g.phase; return true; } },
  { name: 'INSANE BRAVERY', cp: 1, windows: ['command.battleshock'], oncePerBattle: true, text: 'Esa tirada de battle-shock se supera automáticamente.',
    targets: (g, p, c) => c.unit && c.unit.owner === p ? [c.unit] : [], apply: async () => 'auto' },
  { name: 'EXPLOSIVES', cp: 1, windows: ['shooting.select'], text: 'Un modelo EXPLOSIVES/GRENADES: 6D6, cada 4+ = 1 herida mortal a una unidad enemiga a 8" visible y sin enganchar.',
    targets: (g, p) => g.bf(p).filter(u => U.unitHas(u, 'EXPLOSIVES') || U.unitHas(u, 'GRENADES')).filter(u => !g.engaged(u) && !g.tf(u).advanced && !g.pf(u).shot), apply: async (g, p, t, c) => g.explosives(t, p) },
  { name: 'CRUSHING IMPACT', cp: 1, windows: ['charge.afterMove'], text: 'Tras una carga de MONSTER/VEHICLE: tira T D6; cada 1 hiere a tu unidad, cada 5+ al enemigo (máx. 6 mortales).',
    targets: (g, p, c) => c.unit && c.unit.owner === p && (U.unitHas(c.unit, 'MONSTER') || U.unitHas(c.unit, 'VEHICLE')) ? [c.unit] : [], apply: async (g, p, t, c) => g.crushingImpact(t, p) },
  { name: 'RAPID INGRESS', cp: 1, windows: ['movement.endOpp'], notRound1: true, text: 'Una unidad en reservas estratégicas (no AIRCRAFT) hace un movimiento de ingreso.',
    targets: (g, p) => g.mine(p).filter(u => u.location === 'reserves' && !U.unitHas(u, 'AIRCRAFT')), apply: async (g, p, t) => { const h = t.flags && t.flags.homer; if (h && t.flags.homerUse) { const G0 = require('./geom'); const enemy = g.enemies(p); delete t.flags.homerUse;
      const ok = await g.ingressMove(t, p, { each: m => G0.hdist(m, { x: h.x, y: h.y, r: 0 }) + m.r > h.near + 1e-9 ? `Todos los modelos deben quedar a ${h.near}" o menos de la ficha de Teleport Homer` : (enemy.some(e => U.alive(e).some(o => G0.hdist(m, o) <= h.away + 1e-9)) ? `Debe quedar a más de ${h.away}" de todos los enemigos` : null) });
      if (ok) delete t.flags.homer; return ok; } return g.ingressMove(t, p); } },
  { name: 'FIRE OVERWATCH', cp: 1, windows: ['movement.endOpp'], text: 'Una unidad no enganchada (no TITANIC) dispara con snap shooting.',
    targets: (g, p) => g.bf(p).filter(u => !g.engaged(u) && !U.unitHas(u, 'TITANIC') && !u.flags.noOverwatch && !u.flags.baNoFireOW), apply: async (g, p, t) => g.snapShoot(t, p) },
  { name: 'SMOKESCREEN', cp: 1, windows: ['shooting.startOpp'], text: 'Una unidad SMOKE: hasta fin de fase, los ataques contra ella (o contra unidades que no ve por sus modelos) dan beneficio de cobertura.',
    targets: (g, p) => g.bf(p).filter(u => U.unitHas(u, 'SMOKE')), apply: async (g, p, t) => { t.flags.smokeUntil = g.turn + ':shooting'; return true; } },
  { name: 'HEROIC INTERVENTION', cp: 1, windows: ['charge.endOpp'], text: 'Una unidad no enganchada a 12" de enemigos hace una carga (Leap to Defend / Into the Fray +1PC).',
    targets: (g, p) => g.bf(p).filter(u => !g.engaged(u) && g.tf(u).disembarked !== 'rapid' && g.enemies(p).some(e => g.unitDist(u, e) <= 12) && (!U.unitHas(u, 'VEHICLE') || (U.unitHas(u, 'CHARACTER') || U.unitHas(u, 'WALKER')))),
    apply: async (g, p, t, c, ch) => g.heroicIntervention(t, p, ch) },
  { name: 'COUNTEROFFENSIVE', cp: 2, windows: ['fight.afterEnemyResolved'], text: 'Una unidad elegible para luchar gana Fights First y debe ser la siguiente en luchar.',
    targets: (g, p, c) => (c.eligible || []).filter(u => u.owner === p), apply: async (g, p, t) => { t.flags.fightsFirstUntil = g.turn + ':fight'; g.mustFightNext = t; return true; } },
];

// ---- Boarding Actions 11e: las únicas estratagemas básicas disponibles (texto literal: docs/literal/boarding_actions_11e_wahapedia.txt)
const baLeaderOf = (g, p, body) => g.bf(p).filter(l => l !== body && l.sheet && /LEADER|SUPPORT/i.test(l.sheet.role || '') && ((l.sheet.leads || []).map(x => String(x).toUpperCase())).includes(String((body.sheet && body.sheet.name) || body.name).toUpperCase()) && U.alive(body).some(bm => U.alive(l).some(lm => require('./geom').hdist(bm, lm) <= 6 + 1e-9)));
const boardingCore = [
  { ...core[0], boarding: true },
  { name: 'BATTLEFIELD COMMAND', cp: 1, boarding: true, windows: ['command.start', 'command.end', 'movement.start', 'movement.end', 'shooting.start', 'shooting.end', 'charge.start', 'charge.end', 'fight.start', 'fight.end'],
    text: 'Elige una habilidad de Leader de un Leader; hasta el inicio de tu próxima fase de Mando, una unidad Bodyguard a 6" se trata como liderada por ese Leader a efectos de esa habilidad.',
    targets: (g, p) => g.bf(p).filter(b => !(b.flags.bcLock && b.flags.bcLock >= g.turn - 0) && baLeaderOf(g, p, b).length && !(b.components || []).some(c => c.virtual)),
    apply: async (g, p, t) => g.battlefieldCommand(t, p) },
  { name: 'COUNTER-OFFENSIVE', cp: 2, boarding: true, windows: ['fight.afterEnemyResolved'], text: 'Una unidad en Engagement Range que aún no ha sido elegida para luchar lucha a continuación.',
    targets: (g, p, c) => (c.eligible || []).filter(u => u.owner === p && g.engaged(u) && !g.pf(u).fought), apply: async (g, p, t) => { g.mustFightNext = t; return true; } },
  { name: 'INSANE BRAVERY', cp: 1, boarding: true, windows: ['command.battleshock'], text: 'Esa prueba de battle-shock fallada se trata como superada.',
    targets: (g, p, c) => c.unit && c.unit.owner === p ? [c.unit] : [], apply: async () => 'auto' },
  { name: 'EXPLOSIVE CLEARANCE', cp: 1, boarding: true, windows: ['shooting.select'], text: 'Un modelo con arma [BLAST]: cuenta también modelos no visibles y puede asignar ataques a modelos no visibles hasta fin de fase.',
    targets: (g, p) => g.bf(p).filter(u => !g.pf(u).shotSel && !g.pf(u).shot && U.alive(u).some(m => (m.weapons || []).some(w => /BLAST/i.test(JSON.stringify(w.abilities || w.keywords || []) + String(w.name)) && !/^melee/i.test(String(w.type || ''))))),
    apply: async (g, p, t) => { const ms = U.alive(t).filter(m => (m.weapons || []).some(w => /BLAST/i.test(JSON.stringify(w.abilities || [])))); const mo = ms.map((x, i) => ({ name: (x.name || t.name) + ' #' + (i + 1), model: x })); const mc = await g.ask('explosiveClearanceModel', p, { unit: t, options: mo }, () => mo[0]); const m = mc && mc.model; if (!m || !ms.includes(m)) return false;
      const ws = m.weapons.filter(w => /BLAST/i.test(JSON.stringify(w.abilities || []))); const wo = ws.map(x => ({ name: x.name, weapon: x })); const wc = ws.length > 1 ? await g.ask('explosiveClearanceWeapon', p, { unit: t, model: m, options: wo }, () => wo[0]) : wo[0]; const w = (wc && wc.weapon) || ws[0]; (g.explosiveClearance ||= []).push({ model: m, weapon: w.name, key: g.turn + ':' + g.phase }); return true; } },
];
module.exports = { boardingCore, baLeaderOf, core, offerWindow, commandReroll, canTarget, use, cost };
