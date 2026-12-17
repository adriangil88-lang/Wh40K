'use strict';
const addD = (d, x) => { if (typeof d === 'number') return d + x; const m = /^(\d*D[36])([+-]\d+)?$/i.exec(String(d).trim()); if (m) { const k = (m[2] ? +m[2] : 0) + x; return k ? m[1] + (k > 0 ? '+' : '') + k : m[1]; } const n = Number(d); return Number.isFinite(n) ? n + x : (String(d) + (x >= 0 ? '+' : '') + x); };
const T = require('./terrain');
// Intérprete de efectos de estratagemas/habilidades. parseEffect(texto) → {ops, unparsed, duration}
// ops reconocidas se aplican automáticamente; las frases no reconocidas se muestran al jugador (popup) y quedan marcadas "manual".
const ABIL = 'ASSAULT|HEAVY|RAPID FIRE \\d+|BLAST|TORRENT|IGNORES COVER|TWIN-LINKED|DEVASTATING WOUNDS|LETHAL HITS|SUSTAINED HITS \\d+|MELTA \\d+|LANCE|PRECISION|INDIRECT FIRE|HAZARDOUS|ONE SHOT|EXTRA ATTACKS|PSYCHIC|CONVERSION|PISTOL|CLOSE-QUARTERS|CLEAVE \\d+|ANTI-[A-Z\\- ]+ \\d\\+';
const clean = s => s.replace(/\[\|GNORES/g, '[IGNORES').replace(/\[\[/g, '[').replace(/\]\]/g, ']').replace(/\[([^\]]*[a-z][^\]]*)\]/g, '$1').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
const stripBr = s => s.replace(/\[|\]/g, '');
function durationOf(s) {
  if (/until the end of the battle/i.test(s)) return 'battle';
  if (/until the end of the battle round/i.test(s)) return 'round';
  if (/until the end of your opponent['’]s next turn/i.test(s)) return 'endOppTurn';
  if (/until the end of your opponent['’]s next \[?command phase/i.test(s)) return 'endOppCommand';   // hasta el FINAL de la próxima Command phase del rival
  if (/until the end of your next \[?command phase/i.test(s)) return 'endNextCommand';   // hasta el FINAL de tu próxima Command phase
  if (/until the start of your next (?:command phase|turn)/i.test(s)) return 'nextCommand';
  if (/until the start of the next command phase/i.test(s)) return 'nextAnyCommand';   // la siguiente fase de Mando de cualquiera de los dos jugadores
  if (/until the end of the turn|until the end of your next \[?fight phase|eligible to shoot and declare a charge this turn/i.test(s)) return 'turn';   // tu siguiente fase de Combate es del mismo turno
  if (/until the end of the phase/i.test(s)) return 'phase';
  if (/until the attacking unit has finished making its attacks/i.test(s)) return 'attacker';
  if (/until the unit has finished making its attacks|until that enemy unit has attacked/i.test(s)) return 'attacker';
  return null;
}
const P = [];   // [regex, builder(match)→ops[]]
const add = (re, f) => P.push([re, f]);
const sc = w => /ranged/i.test(w) ? 'ranged' : /melee/i.test(w) ? 'melee' : 'all';
// --- habilidades concedidas a armas ---
add(new RegExp(`^(?:until the end of the (?:phase|turn),? )?(ranged|melee|all)? ?weapons equipped by models in your unit have the \\[?(${ABIL})\\]? ability\\.?$`, 'i'), m => [{ k: 'atk.abil', scope: sc(m[1] || ''), abil: m[2].toUpperCase() }]);
add(/^roll one d6, then you can spend one \[?flux token\]? to re-roll the result: until the end of the phase, each time an attack targets your unit, on an unmodified \[?hit roll\]? \(after any re-roll\) of that result, the attack sequence ends, even if the original hit roll would have been a \[?critical hit\]?\.?$/i, () => [{ k: 'fr.run' }]);   // Flickering Reality
add(/^example: if you roll a 2 and choose to spend one flux token to re-roll the result.*$/i, () => []);
add(/^lethal hits \)? ?are resolved\.?$/i, () => []);
add(/^your unit must make an \[?ingress move\]? in your next \[?movement phase\]? \(including in your first turn\)\.?$/i, () => []);   // The Realm Of Chaos (la ejecuta strat_catalog)
add(/^restriction: you cannot target units that are within \[?engagement range\]? of one or more enemy units with this \[?stratagem\]?\.?$/i, () => []);
add(/^roll one d6 for each enemy unit that is within \[?engagement range\]? of the last model in your unit, adding 2 to the result if your unit has the \[?slaanesh\]? keyword: on a 4-5, that enemy unit suffers d3 \[?mortal wounds\]?; on a 6\+, that enemy unit suffers 3 mortal wounds\.?$/i, () => [{ k: 'sd.run' }]);   // Spiteful Demise
add(/^remove those selected units from the battlefield and place them into \[?strategic reserves\]?\.?$/i, () => []);   // Binding Shadow (la ejecuta strat_catalog)
add(/^increase your \[?pledge to slaanesh\]? by 1\.?$/i, () => [{ k: 'ua.run' }]);   // Unbound Arrogance
add(/^if it arrives back on the battlefield in the \[?reinforcements step\]? of your next \[?movement phase\]? using the \[?deep strike\]? ability, it can be set up anywhere that is more than 6["”] horizontally away from all enemy units \(instead of more than 8["”]\), provided it is also set up wholly within 8["”] of one or more friendly \[?emperor['’]s children\]? units\.?$/i, () => [{ k: 'da.arm' }]);   // Dark Apparitions
add(/^for each of those \[?transports\]? wholly within 9["”] of one or more battlefield edges, remove it from the battlefield and place it into \[?strategic reserves\]?\.?$/i, () => []);   // Outflanking Strike (la ejecuta strat_catalog)
add(/^select one friendly \[?legions of excess\]? unit within 6["”] of your unit\.?$/i, () => [{ k: 'sba.select' }]);   // Sustained By Agony
add(/^one model in that \[?legions of excess\]? unit recovers up to 3 lost wounds or, if it is a \[?daemonettes\]? unit, return up ?to d3\+3 destroyed models to it instead\.?$/i, () => [{ k: 'sba.run' }]);
add(/^until the end of the phase, melee weapons equipped by models in those \[?character\]? units have the \[?sustained hits 1\]? ability while targeting that enemy unit\.?$/i, () => []);   // Devoted Duellists (la ejecuta strat_catalog)
add(/^until the end of the phase, your unit is eligible to \[?declare a charge\]? in a turn in which it \[?advanced\]? or \[?fell back\]?, provided at least one of the targets of that charge is within \[?engagement range\]? of one or more \[?emperor['’]s children\]? units from your army\.?$/i, () => [{ k: 'ss.arm' }]);   // Sycophantic Surge
add(/^select one of those objective markers\.?$/i, () => [{ k: 'obj.pickUnit' }]);   // Claimed For The Dark Gods (solo objetivos bajo tu control al alcance de la unidad)
add(/^your unit makes a malefic surge\.?$/i, () => [{ k: 'ps.run' }]);   // Profane Symbiosis
add(/^that objective marker remains under your control, with a level of control of 5 \(unless it would otherwise be higher\), until your opponent['’]s level of control over that objective marker is greater than yours at the end of a phase\.?$/i, () => [{ k: 'cfdg.arm' }]);   // Claimed For The Dark Gods
add(/^before resolving your unit['’]s deadly demise ability, it can either shoot or fight\.?$/i, () => [{ k: 'ar.run' }]);   // Animalistic Rage
add(/^when doing so, it must target only the enemy unit that just destroyed it, and can only do so if that enemy unit is an eligible target\.?$/i, () => []);
add(/^after it has done so and after any \[?consolidation moves\]? have been made, resolve your unit['’]s deadly demise ability as normal\.?$/i, () => []);
add(/^select the imbued manifestation, psychic maelstrom or wrath of the immaterium ability\.?$/i, () => [{ k: 'ego.run' }]);   // Egotistical Power
add(/^until the start of your next command phase, that ability applies to your unit instead of any other kindred sorcery ability, even if you have already selected that ability this battle\.?$/i, () => []);
add(/^if it is a \[?rubric marines\]? unit, until the end of the phase, it has the deep strike ability\.?$/i, () => [{ k: 'tv.rubric' }]);   // Through The Veil
add(/^when your unit is set up on the battlefield using the deep strike ability, if it is a \[?scarab occult terminator\]? unit it can be set up anywhere on the battlefield that is wholly within your army['’]s flow of magic and more than 6["”] horizontally away from all enemy models\.?$/i, () => [{ k: 'tv.scarab' }]);
add(/^re-roll all of the d6 rolled for that psychic test \(including the additional d6 for channelling the warp\)\.?$/i, () => [{ k: 'af.redo' }]);   // Arcane Focus
add(/^at the end of the phase, add one \[?tzeentch chaos spawn\]? unit containing one model to your army, and set it up as close as possible to where your model was destroyed and not within \[?engagement range\]? of one or more enemy units\.?$/i, () => [{ k: 'goc.arm' }]);   // Gift Of Change
add(/^change the damage characteristic of that attack to 0\.?$/i, () => [{ k: 'dbf.arm' }]);   // Destined By Fate
add(/^if you are using fast dice rolling, select one of those attacks you failed a saving throw for\.?$/i, () => []);
add(/^until the start of your next command phase, your \[?vehicle\]? unit is malevolent\.?$/i, () => [{ k: 'atk.ignoreMods', scope: 'all', skill: true, hit: true, wound: true }, { k: 'unit.flag', flag: 'ignoreAllMods' }, { k: 'unit.flag', flag: 'ignoreNegMods' }]);   // Malevolent Animus
add(/^while a unit is malevolent, it can ignore any or all modifiers to the following: .*excluding modifiers to \[?saving throws\]? ?\)\.?$/i, () => []);
add(/^until the end of the phase, all attacks made against your unit with \[?psychic\]? weapons have the \[?hazardous\]? ability and all models in your unit have the feel no pain 4\+ ability against \[?psychic\]? attacks\.?$/i, () => [{ k: 'pd.arm' }, { k: 'unit.fnp', x: 4, vs: 'psychic' }]);   // Psychic Dominion
add(/^until the end of the phase, all inferno bolt pistols, inferno boltguns, inferno combi-bolters and inferno combi-weapons equipped by models in your unit have the \[?psychic\]? ability and a strength characteristic of 5\.?$/i, () => [{ k: 'wep.edit', has: '^inferno (bolt pistol|boltgun|combi-bolter|combi-weapon)$', nameRe: true, add: 'PSYCHIC', setS: 5 }]);   // Infernal Fusillade
add(/^after the attacking unit has shot, your \[?rubricae\]? unit can shoot as if it were your shooting phase, but when resolving those attacks it can only target the enemy unit that just destroyed your \[?psyker\]? model \(and only if it is an eligible target\)\.?$/i, () => [{ k: 'rr.arm' }]);   // Revenge Of The Rubricae
add(/^your unit can make a normal move of up to 6["”] or, if it has the \[?deep strike\]? ability, it can be placed into \[?strategic reserves\]?\.?$/i, () => [{ k: 'sa.run' }]);   // Shadow Of Anarch
add(/^if every model in your unit has the \[?deep strike\]? ability, remove your unit from the battlefield and place it into \[?strategic reserves\]?\.?$/i, () => [{ k: 'reserves.allDS' }]);   // Expeditious Exit
add(/^set up your unit wholly within your army['’]s \[?hallowed ground\]? and more than 6["”] horizontally away from all enemy units\.?$/i, () => [{ k: 'unit.flag', flag: 'ingressHallowed', val: true }]);   // Hallowed Beacon
add(/^select one \[?battle-shocked\]? enemy unit hit by those attacks\.?$/i, () => [{ k: 'spi.select' }]);   // Spiritsear
add(/^until the end of the phase, each time an enemy unit is set up or ends a \[?normal\]?, \[?advance\]? or \[?fall back move\]? within 6["”] of your unit, roll one d6, adding 2 to the result if your unit is wholly within your army['’]s \[?hallowed ground\]?: on a 4\+, that enemy unit suffers d3 \[?mortal wounds\]?\.?$/i, () => [{ k: 'foc.arm' }]);   // Fires Of Covenant
add(/^that enemy unit['’]s \[?melee attacks\]? have \[?hazardous\]?\.?$/i, () => [{ k: 'av.arm' }]);   // Aura Of Vengeance
add(/^until the end of the phase, enemy units that are set up on the battlefield as \[?reinforcements\]? cannot be set up within 12["”] horizontally of your model\.?$/i, () => [{ k: 'unit.noEnemySetup', dist: 12, charModels: true }]);   // Circle Of Sanctuary
add(/^until the end of the phase, models in your unit that are wholly within your \[?hallowed ground\]? have a 4\+ invulnerable save\.?$/i, () => [{ k: 'gk.inv' }]);   // Aegis Eternal
add(/^until the end of the phase, each time an enemy unit declares a charge and your unit is one of the targets of that charge, subtract 1 from the \[?charge roll\]?, or subtract 2 instead if your unit is wholly within your army['’]s \[?hallowed ground\]?\.?$/i, () => [{ k: 'rs.arm' }]);   // Repelling Sphere
add(/^select one enemy unit which inflicted one or more mortal wounds on your unit this phase, then roll a number of dice equal to the number of mortal wounds your unit suffered this phase: for each 2\+, that enemy unit suffers one mortal wound \(to a maximum of 6 mortal wounds\)\.?$/i, () => [{ k: 'hx.run' }]);   // Hexwrought Reprisal
add(/^these mortal wounds are \[?psychic attacks\]?\.?$/i, () => []);
add(/^until the end of the phase, when making ranged attacks with \[?blast\]? weapons, models in your unit can target enemy units within \[?engagement range\]? of your unit \(provided no other friendly units are also within \[?engagement range\]? of that enemy unit\)\.?$/i, () => [{ k: 'unit.flag', flag: 'blastEngaged' }]);   // Point Blank Barrage
add(/^in addition, until the end of the phase, your unit does not suffer the penalty to its \[?hit rolls\]? for being within \[?engagement range\]? of one or more enemy units, but each time a model in your unit makes an attack with a blast weapon that targets a unit within \[?engagement range\]? of your unit, on an unmodified \[?hit roll\]? of 1, your unit suffers 1 \[?mortal wound\]? after all of its attacks have been resolved\.?$/i, () => [{ k: 'unit.flag', flag: 'noEngHitPenalty' }, { k: 'unit.flag', flag: 'blastEngagedMW' }, { k: 'pbb.hook' }]);
add(/^until the end of the phase, each time one of your \[?armiger\]? models makes an attack that targets that enemy unit, improve the armour penetration characteristic of that attack by 1\.?$/i, () => [{ k: 'ew.arm' }]);   // Exemplar's Wisdom
add(/^when selecting an \[?armiger\]? model for that bondsman ability, you can select one within 18["”] of your unit \(excluding models already affected by a bondsman ability\)\.?$/i, () => [{ k: 'hc.range', n: 18 }]);   // Helm Conditioning
add(/^until the end of the phase, each time an enemy unit selects your unit as a target of a charge, that unit must take a \[?battle-shock test\]?, subtracting 1 from the result\.?$/i, () => [{ k: 'foi.arm' }]);   // Fortress Of Intimidation
add(/^until the end of the phase, each time your unit consolidates, models in it can move an additional 3["”] provided your unit can end that move within \[?engagement range\]? of one or more enemy units\.?$/i, () => [{ k: 'unit.consolDist', n: 6, needEngage: true }]);   // Moment Of Glory
add(/^select one friendly \[?battle-shocked armiger\]? unit within 12["”] of your unit\.?$/i, () => [{ k: 'nl.select' }]);   // Neural Lash
add(/^that \[?armiger\]? unit is no longer battle-shocked\.?$/i, () => []);
add(/^your unit['’]s \[?blast\]? ranged attacks: do not have \[?blast\]?\.?$/i, () => [{ k: 'unit.flag', flag: 'noBlast' }]);   // Foebreaker Firestorm
add(/^have \+1 a\.?$/i, () => [{ k: 'wep.A', scope: 'ranged', has: 'BLAST', n: 1 }]);
add(/^your level of control over that objective marker is 5 \(unless it would otherwise be higher\), until your opponent['’]s level of control over that objective marker is greater than yours at the end of a phase\.?$/i, () => [{ k: 'ht.arm' }]);   // Hero's Tread
add(/^until the end of the phase, each time a model in your unit makes an attack that targets an enemy unit on your defensive line, an unmodified \[?hit roll\]? of 5\+ scores a \[?critical hit\]?\.?$/i, () => [{ k: 'atk.crit', what: 'hit', n: 5, scope: 'all', cond: { fn: (g2, att, m2, tg) => { const st = g2.players[att.owner] && g2.players[att.owner].foundations; return !!(st && st.objs && tg && st.unitOnLine(tg)); } } }]);   // Drive Them Out!
add(/^for each of your \[?armiger\]? models that is within 9["”] of one or more battlefield edges and not within \[?engagement range\]? of one or more enemy units, remove that \[?armiger\]? model from the battlefield and place it into \[?strategic reserves\]?\.?$/i, () => [{ k: 'sq.run' }]);   // Squires Of The Hunt
add(/^if your unit is currently losing the wager, it can make a normal move of up to (\d+)["”] instead\.?$/i, m => [{ k: 'move.altIf', flag: 'losingWager', dist: m[1] }]);   // Dance Macabre
add(/^restriction: you cannot use this stratagem if you have 0 pain tokens, and you cannot target the same \[?haemonculus\]? model with this stratagem more than once per battle\.?$/i, () => []);   // Postmortality (ya aplicado en spendPainRevive)
add(/^until the end of the battle, that enemy unit is poisoned\.?$/i, () => [{ k: 'poison.mark' }]);   // Poisoner's Art
add(/^at the start of each \[?command phase\]?, roll one d6 for each poisoned unit on the battlefield: on a 4\+, that unit suffers d3 \[?mortal wounds\]?\.?$/i, () => []);
add(/^select one \[?new contract\]? \(this can be one you have already completed\), then select one unit from your opponent['’]s army that is on the battlefield and matches the ['‘’]contract['’] description in that contract\.?$/i, () => [{ k: 'ewn.select' }]);   // Enemies Without Number
add(/^until that contract is completed, that unit is your contract unit and the \[?murderous agenda\]? detachment rule applies as normal\.?$/i, () => []);
add(/^until the end of the phase, each time your unit makes a \[?normal\]?, \[?advance\]? or \[?charge move\]?, you can ignore any or all modifiers to its move characteristic and to advance and charge rolls made for it and, until the end of the turn, each time a model in your unit makes such a move, it can move horizontally through models \(when doing so, such a model can move within \[?engagement range\]? of such models but cannot end a normal or advance move within engagement range of them\)\.?$/i, () => [{ k: 'unit.flag', flag: 'ignoreNegMods' }, { k: 'pa.mtm' }]);   // Preternatural Agility
add(/^instead, until the end of the phase, add 6["”] to the move characteristic of models in that unit \(this is not cumulative with the \[?reavers\]?['’] matchless swiftness ability\)\.?$/i, () => [{ k: 'unit.advMoveBonus', n: 6, skipAbil: 'Matchless Swiftness' }]);   // Eager For The Kill
add(/^your unit can make a \[?normal\]? or \[?fall back move\]?, but unless it is a \[?wyches\]? unit, it must end that move wholly within 3["”] horizontally and 5["”] vertically of a friendly \[?drukhari transport\]? and must \[?embark\]? within that \[?transport\]? at the end of that move \(otherwise, it cannot make that move\)\.?$/i, () => [{ k: 'wr.move' }]);   // Wraithlike Retreat
add(/^until the end of the phase, each time you would allocate an attack to a model in your \[?kabal\]? or \[?blades for hire\]? unit, if your \[?drukhari\]? unit is within \[?engagement range\]? of the attacking model, no \[?saving throw\]? is made for that attack; instead, your \[?drukhari\]? unit suffers a number of \[?mortal wounds\]? equal to the damage characteristic of that attack\.?$/i, () => [{ k: 'dc.arm' }]);   // Double-Cross
add(/^when an enemy unit is making attacks, at the end of the wound rolls step, if those attacks target that \[?kabal\]? or \[?blades for hire\]? unit and if your \[?drukhari\]? unit is \[?engaged\]? with the attacking unit, your opponent does the following: select one wound\.?$/i, () => [{ k: 'dc.arm' }]);   // Double-Cross v1.7 (el bucle lo resuelve attack.js)
add(/^end the attack sequence for that wound\.?$/i, () => []);
add(/^your \[?drukhari\]? unit suffers a number of \[?mortal wounds\]? equal to that attack['’]s d\.?$/i, () => []);
add(/^your opponent repeats these steps until there are no wounds to resolve, or until your \[?drukhari\]? unit is destroyed \(whichever happens first\)\.?$/i, () => []);
add(/^when your \[?drukhari\]? unit is destroyed, the attack sequence continues for any remaining attacks\.?$/i, () => []);
add(/^after your \[?transport\]? has fought, select one enemy unit that was the target of one or more of those attacks and roll one d6 for each model \[?embarked\]? within your \[?transport\]?, adding 1 to the result if that embarked model is a \[?wracks\]? model: for each 5\+, that enemy unit suffers 1 \[?mortal wound\]? \(to a maximum of 6 mortal wounds\)\.?$/i, () => [{ k: 'vb.arm' }]);   // Vicious Blades
add(/^if your contract unit is destroyed as a result of those attacks, every unit in your opponent['’]s army must take a \[?battle-shock test\]?\.?$/i, () => [{ k: 'ta.arm' }]);   // Taken Alive
add(/^you cannot gain more than 3 \[?pain tokens\]? as a result of failed \[?battle-shock tests\]? caused by this stratagem\.?$/i, () => []);
add(/^select \[?lethal hits\]? or \[?sustained hits 1\]?\.?$/i, () => [{ k: 'selectAbil', options: ['LETHAL HITS', 'SUSTAINED HITS 1'] }]);   // Malicious Frenzy
add(/^until the end of the phase, each time a ranged attack made by a model in your unit is allocated to an? \[?monster\]? or \[?vehicle\]? model, you can re-roll the \[?damage roll\]?\.?$/i, () => [{ k: 'atk.rr', scope: 'ranged', what: 'damage', v: 'all', modelKw: ['MONSTER', 'VEHICLE'] }]);   // Threat Cogitation Targeters
add(/^until the end of the phase, each time an? \[?cult mechanicus\]? model in your unit is \[?destroyed\]?, if that model has not fought this phase, roll one d6: on a 4\+, do not remove it from play\.?$/i, () => [{ k: 'unit.lingerOnDeath', need: 4, modelKw: 'CULT MECHANICUS' }]);   // Verse Of Vengeance
add(/^until the end of the phase, each time a model in one of those units makes a ranged attack, if the target of that attack is within your opponent['’]s deployment zone, you can re-roll the \[?hit roll\]?\.?$/i, () => [{ k: 'ps.second' }, { k: 'atk.rr', scope: 'ranged', what: 'hit', v: 'all', cond: { zoneT: true } }]);   // Pre-Calibrated Purge Solution
add(/^select one \[?visible\]? enemy unit within 12["”] of a friendly \[?recon augury\]? unit\.?$/i, () => [{ k: 'select', who: 'enemy', within: null, vis: true, recon: true }]);   // Defect Scrutiny
add(/^you can instead select the \[?sustained hits 1\]?, \[?lethal hits\]? and \[?hazardous\]? abilities to apply to those weapons until the end of the phase\.?$/i, () => [{ k: 'selectAbil.triple' }]);   // Unshackled Wrath
add(/^select one override abilit(?:y|ies)\.?$/i, () => [{ k: 'ov.select' }]);   // Neural Overload
add(/^until the start of your next command phase, that ability is active for your unit\.?$/i, () => []);
add(/^alternatively, if your unit does not have the \[?halo override\]? keyword, it instead has the chosen override ability until the start of your next command phase, but does not benefit from any other override abilities that are active\.?$/i, () => []);
add(/^until the end of the phase, when your unit ends a \[?charge move\]?, select one enemy unit within \[?engagement range\]? of it, then roll one d6 for each model in your unit that is within engagement range of that enemy unit: for each 4\+, that enemy unit suffers 1 \[?mortal wound\]?\.?$/i, () => [{ k: 'po.arm' }]);   // Precision Onslaught
add(/^•?\s*if your unit is an? \[?halo override\]? unit, your unit can re-roll hazard rolls\.?$/i, () => [{ k: 'unit.flag', flag: 'rrDesperate', needKw: 'HALO OVERRIDE' }]);   // Guided Retreat
add(/^that fall-back move does not prevent your unit from: being eligible to shoot\.?$/i, () => [{ k: 'unit.elig', do: 'shoot', after: 'fellback' }]);
add(/^being eligible to declare a charge\.?$/i, () => [{ k: 'unit.elig', do: 'declare a charge', after: 'fellback' }]);
add(/^until the start of your next command phase, that objective marker is also considered to be one of your acquisition objective markers for all rules purposes\.?$/i, () => [{ k: 'is.select' }]);   // Infoslave Skull
add(/^until the start of your next command phase, ranged weapons equipped by models in your unit have a ballistic skill characteristic of 3\+ and the \[?ignores cover\]? ability, but they can only target units within range of the selected objective marker\.?$/i, () => [{ k: 'adt.select' }]);   // Auto-Divinatory Targeting
add(/^roll one d6 for each enemy unit within range of that objective marker\.(?: on a 4\+, that unit suffers 1 \[?mortal wound\]? and it must take a \[?battle-shock test\]?\.?)?$/i, () => [{ k: 'eo.select' }]);   // Extinction Order
add(/^until the end of the phase, while your \[?damned\]? unit is on the battlefield, each time your opponent would make a \[?wound roll\]? for an attack that targets your \[?heretic astartes\]? unit, if your \[?damned\]? ?(?:unit is visible\]? )?(?:unit )?(?:is visible )?to the attacking model and is an eligible target for that attack, no roll is made; instead, your \[?damned\]? unit suffers a number of \[?mortal wounds\]? equal to the damage characteristic of that attack\.?$/i, () => [{ k: 'mt.arm' }]);   // Mortal Thralls
add(/^then select one augmentation \(see \[?experimental augmentations\]? ?\)\.?$/i, () => [{ k: 'aug.select' }]);   // Delayed Mutations
add(/^until the start of your next command phase, models in your unit have the selected augmentation in addition to any other augmentations they have\.?$/i, () => []);
add(/^until the end of the phase, if your unit is selected to make a \[?dark pact\]?, you can select both abilities for that unit['’]s weapons to gain\.?$/i, () => [{ k: 'darkPactBoth', all: true }]);   // Touch Of The Arkifane
add(/^after your unit has fought, if one or more enemy \[?character\]? models were destroyed as a result of those attacks, select one enemy unit within 6["”] of your unit\.?$/i, () => [{ k: 'sp.arm' }]);   // Specimens For The Spider
add(/^if the enemy \[?warlord\]? was destroyed as a result of those attacks, each enemy unit within 6["”] of your unit must take a battle-shock test instead\.?$/i, () => []);
add(/^until the end of the phase, each time a melee attack is allocated to your unit, after the attacking unit has finished making its attacks, roll one d6 \(to maximum of six d6 per attacking unit\): for each 4\+, the attacking unit suffers 1 \[?mortal wound\]?\.?$/i, () => [{ k: 'ba.arm' }]);   // Brutal Attrition
add(/^select one of the following effects: improve the ballistic skill characteristic of ranged weapons equipped by models in this unit by 1\.?$/i, () => [{ k: 'choose.mark' }, { k: 'atk.mod', scope: 'ranged', stat: 'bs', n: 1 }]);   // Hardened Killers
add(/^until the start of your next turn, your unit has the benefit of that effect\.?$/i, () => []);
add(/^one destroyed model \(excluding \[?character\]? models\) is returned to your unit\.?$/i, () => [{ k: 'returnModels', n: 1, excl: 'CHARACTER', alt: { n: 'D3', kw: 'BATTLELINE' } }]);   // Diabolic Regeneration
add(/^if your unit is an? \[?battleline\]? unit, d3 destroyed models \(excluding \[?character\]? models\) are returned to your unit instead\.?$/i, () => []);
add(/^select one \[?visible\]? enemy unit \(excluding \[?monster\/vehicle\]? units\) within (\d+)["”] of your unit\.?$/i, m => [{ k: 'select', who: 'enemy', within: +m[1], vis: true, exclKw: ['MONSTER', 'VEHICLE'] }]);   // Warp-Twisted Terrors
add(/^your opponent does not roll to determine whether mortal wounds are inflicted by their model['’]s deadly demise ability\.?$/i, () => [{ k: 'dd.auto' }]);   // Detonator
add(/^instead, mortal wounds are automatically inflicted \(if that ability inflicts a random number of mortal wounds, your opponent rolls to determine that number as normal\)\.?$/i, () => []);
add(/^if the target is \[?below half-strength\]?, you can re-roll the \[?wound roll\]? as well\.?$/i, () => [{ k: 'atk.rr', what: 'wound', v: 'all', scope: 'all', cond: { half: true } }]);   // Pick Them Off
add(/^until the end of the phase, enemy units that are set up on the battlefield from \[?reserves\]? cannot be set up within (\d+)["”] horizontally of your unit\.?$/i, m => [{ k: 'unit.noEnemySetup', dist: +m[1] }]);   // Scrambled Coordinates
add(/^if that enemy unit is an? \[?monster\]? ?\/ ?\[?vehicle\]? unit, that enemy unit makes three additional \[?hazard rolls\]? for each \[?beast snagga\]? unit it is engaged with, with -1 from those hazard rolls if that enemy unit is \[?battle-shocked\]?\.?$/i, () => [{ k: 'unit.extraHazard', n: 3, kws: ['MONSTER', 'VEHICLE'], forKw: 'BEAST SNAGGA', minusShocked: true }]);   // Where D'Ya Fink You're Going?
add(/^your \[?infantry\]? unit embarks within that \[?transport\]? unit\.?$/i, () => [{ k: 'embark', dist: 6 }]);   // Keep It Runnin'
add(/^your unit['’]s ranged attacks with weapons selected for the \[?firing deck\]? ability have \+1 to \[?hit rolls?\]?\.?$/i, () => [{ k: 'atk.mod', scope: 'ranged', stat: 'to hit', n: 1, cond: { wAbil: 'FIRING DECK' } }]);   // Drive-By Bustin'
add(/^when a model in your unit is \[?destroyed\]?, if your unit has not been \[?selected to fight\]? this phase, roll one d6, with \+3 to the result if your unit has \[?deff dread\]?: on a 4\+, do not remove that model from the battlefield\.?$/i, () => [{ k: 'unit.lingerOnDeath', need: 4, kwBonus: { kw: 'DEFF DREAD', n: 3 } }]);   // Crazed Rampage
add(/^your unit does not have the deadly demise ability\.?$/i, () => [{ k: 'fh.noDD' }]);   // Flyin' Headbutt
add(/^then remove your unit from the battlefield\.?$/i, () => []);   // Flyin' Headbutt: la unidad ya está destruida y se retira del campo
add(/^ranged attacks that target your unit with a s greater than your unit['’]s t have -1 to \[?wound rolls\]?\.?$/i, () => [{ k: 'def.mod', stat: 'to wound', n: -1, cond: 'S>T', scope: 'ranged' }]);   // Hulking Brutes (base)
add(/^if your unit is \[?riled up\]?, it can re-roll that d6\.?$/i, () => [{ k: 'move.rrRiled' }]);   // Goaded Into Action
add(/^your unit['’]s ranged attacks have: \[?rapid fire 1\]?\.?$/i, () => [{ k: 'atk.abil', scope: 'ranged', abil: 'RAPID FIRE +1' }]);   // Close-Range Dakka: RAPID FIRE 1, o +1 al valor si ya tiene RAPID FIRE
add(/^or: if that attack already has \[?rapid fire\]?, \+1 to the value of that \[?rapid fire\]? \(e\.g\.?$/i, () => []);
add(/^\[?rapid fire 1\]? becomes \[?rapid fire 2\]? \)\.?$/i, () => []);
add(/^when a \[?hit roll\]? for that enemy unit['’]s ranged attacks that target that \[?orks\]? unit results in a hit, if a model in your \[?gretchin\]? unit is on the battlefield, end the \[?attack sequence\]? for that attack and your \[?gretchin\]? unit suffers 1 \[?mortal wound\]?\.?$/i, () => [{ k: 'gs.arm' }]);   // Grot Shields
add(/^when an enemy unit is making attacks, at the end of the hit rolls step, if those attacks target that \[?orks\]? \[?infantry\]? unit, your opponent does the following: select one hit\.?$/i, () => [{ k: 'gs.arm' }]);   // Grot Shields v1.7 (el bucle lo resuelve attack.js)
add(/^end the attack sequence for that hit\.?$/i, () => []);
add(/^your \[?gretchin\]? unit suffers one \[?mortal wound\]?\.?$/i, () => []);
add(/^your opponent repeats these steps until there are no hits to resolve, or until your \[?gretchin\]? unit is destroyed \(whichever happens first\)\.?$/i, () => []);
add(/^when your \[?gretchin\]? unit is destroyed, the attack sequence continues for any remaining hits\.?$/i, () => []);
add(/^add a new \[?gretchin\]? unit to your army identical to your destroyed unit, in \[?strategic reserves\]?, at its \[?starting strength\]?, with its \[?full wounds remaining\]?\.?$/i, () => [{ k: 'cloneUnit', dead: true }]);   // Infested War Zone
add(/^select one \[?visible\]? friendly \[?orks\]? unit within 12["”] of your unit\.?$/i, () => [{ k: 'mm.select' }]);   // Mob Mentality
add(/^that unit['’]s \[?battle-shock rolls\]? are \[?automatically successful\]?\.?$/i, () => [{ k: 'mm.flag' }]);
add(/^select any number of friendly \[?orks infantry\]? units within 3["”] of your unit\.?$/i, () => [{ k: 'multi.apply', kw: ['ORKS', 'INFANTRY'], within: 3, label: 'curan 3 heridas', asyncOps: true, ops: [{ k: 'heal', unitHeal: true, n: 3 }] }]);   // Delicious Eating Squigs
add(/^each selected unit heals 3 wounds\.?$/i, () => []);
add(/^until the end of the battle, each time a friendly \[?canoptek\]? model makes an attack that targets the attacking unit, add 1 to the \[?hit roll\]? and add 1 to the \[?wound roll\]?\.?$/i, () => [{ k: 'army.revenge', kw: 'CANOPTEK', ops: [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1 }, { k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1 }] }, { k: 'curse.mark' }]);   // Curse Of The Cryptek
add(/^at the end of the phase, set up the destroyed model on the battlefield, \[?unengaged\]? and \[?as close as possible\]? to where it was destroyed\.?$/i, () => [{ k: 'eternal.rev' }]);   // Protocol Of The Eternal Revenant
add(/^that model has half of its starting number of wounds remaining\.?$/i, () => []);
add(/^restriction: each model can only be targeted with this stratagem once per battle\.?$/i, () => []);   // (marca flags.eternalRev)
add(/^until the end of the phase, each time your unit is selected to shoot, when selecting an ability for the \[?technosorcerous augmentations\]? detachment rule, you can select one additional ability from those available\.?$/i, () => [{ k: 'unit.flag', flag: 'extraArsenal', val: true }]);   // Untapped Power
add(/^until the end of the phase, weapons equipped by \[?cryptek\]? or \[?canoptek\]? models in your unit have the \[?devastating wounds\]? ability\.?$/i, () => [{ k: 'atk.abil', scope: 'all', abil: 'DEVASTATING WOUNDS', selfKw: ['CRYPTEK', 'CANOPTEK'] }]);   // Cynosure Of Eradication
add(/^select one friendly \[?necrons\]? model \(excluding \[?monsters\]? and \[?vehicles\]? ?\) within 12["”] of a \[?cryptek\]? model in your unit\.?$/i, () => [{ k: 'syn.select' }]);   // Synergistic Empowerment
add(/^until the end of the phase, that friendly \[?necrons\]? model has the \[?cryptek\]? keyword\.?$/i, () => []);   // (aplicado por syn.select)
add(/^select one objective marker within 18["”] of your \[?cryptek\]? model\.?$/i, () => [{ k: 'sp.select' }]);   // Solar Pulse
add(/^until the end of the phase, weapons equipped by friendly \[?necrons\]? models have the \[?ignores cover\]? ability while targeting units within range of that objective marker\.?$/i, () => []);   // (aplicado por sp.select)
add(/^the destroyed model can fight after the attacking model['’]s unit has finished making attacks, and is then removed from play\.?$/i, () => []);   // Sentinels Of Eternity (parte 2: lo modela unit.lingerOnDeath)
add(/^in addition, if an? \[?necrons character\]? is leading your unit, until the end of the phase, improve the armour penetration characteristic of melee weapons equipped by models in your unit by 1\. \(this is not cumulative with any other modifiers that improve armour penetration\)\.?$/i, () => [{ k: 'atk.mod', scope: 'melee', stat: 'ap', n: 1, noCum: true, self: { led: ['NECRONS', 'CHARACTER'] } }]);   // Protocol Of The Hungry Void
add(/^in addition, if an? \[?necrons character\]? is leading your unit, until the end of the phase, you can re-roll advance rolls made for your unit\.?$/i, () => [{ k: 'unit.advReroll', ledKw: ['NECRONS', 'CHARACTER'] }]);   // Protocol Of The Sudden Storm
add(/^select one unravelling enemy unit visible to your unit\.?$/i, () => [{ k: 'select', who: 'enemy', vis: true, unravelling: true }]);   // Molecular Erosion
add(/^when doing so, subtract 1 from the result\.?$/i, () => [{ k: 'bs.minusNext' }]);   // Molecular Erosion
add(/^if that test is failed, that enemy unit suffers (D3\+\d|D6\+\d|D6|D3|\d+) \[?mortal wounds?\]?\.?$/i, m => [{ k: 'sel.mortalExpr', dice: /^\d+$/.test(m[1]) ? +m[1] : m[1].toUpperCase(), ifBsFailed: true }]);
add(/^each time you use this stratagem, you can remove one aspect shrine token your unit has \(see datasheets\)\.?$/i, () => [{ k: 'shrine.remove' }]);   // Preternatural Precision / To Their Final Breath
add(/^then, select one of the following abilities, or select two of the following abilities if you removed an aspect shrine token during this usage of this stratagem: \[?ignores cover\]?, \[?lethal hits\]?, \[?sustained hits 1\]?\.?$/i, () => [{ k: 'pp.select' }]);
add(/^until the end of the phase, ranged weapons equipped by models in your unit have the selected abilities\.?$/i, () => []);   // (aplicado por pp.select)
add(/^then, until the end of the phase, each time a model in your unit is destroyed, if that model has not fought this phase, roll one d6, adding 1 to the result if you removed an aspect shrine token during this usage of this stratagem\. on a 4\+, do not remove the destroyed model from play; it can fight after the attacking unit has finished making its attacks, and is then removed from play\.?$/i, () => [{ k: 'ttfb.arm' }]);
add(/^until the end of the phase, each time a model in your unit makes an attack, you can ignore any or all modifiers to that attack['’]s ballistic skill, weapon skill, strength, armour penetration and damage characteristics and\/or any or all modifiers to the \[?hit roll\]?\.?$/i, () => [{ k: 'atk.ignoreMods', scope: 'all', skill: true, hit: true, ap: true, chars: true }]);   // Warrior Focus
add(/^select one enemy unit visible to your \[?psyker\]? model\.?$/i, () => [{ k: 'se.select' }]);   // Seer's Eye
add(/^until the end of the phase, each time a model in your \[?wraith construct\]? unit makes an attack that targets that enemy unit, you can ignore any or all modifiers to the armour penetration and\/or damage characteristics of that attack\.?$/i, () => [{ k: 'atk.ignoreMods', scope: 'all', ap: true, dmg: true, onlySel: true }]);
add(/^until the start of your next command phase, your \[?wraithblades\]?, \[?wraithguard\]? or \[?wraithlord\]? unit is considered to be within 12["”] of your \[?psyker\]? model for the purposes of the psychic guidance and spirit guides abilities\.?$/i, () => [{ k: 'sb.on' }]);   // Soul Bridge
add(/^if that unit is below \[?starting strength\]?, return all destroyed models \(excluding \[?character\]? models\) to that unit\.?$/i, () => [{ k: 'returnModels', all: true, excl: 'CHARACTER', belowStart: true, reserves: true }]);   // Withdraw And Reinforce
add(/^if your unit is not within \[?engagement range\]? of one or more enemy units, remove it from the battlefield and place it into \[?strategic reserves\]?\.?$/i, () => [{ k: 'reserves', unengaged: true }]);   // Cost Of Victory (1/2)
add(/^when doing so, return every destroyed \[?guardians\]? model to your unit\.?$/i, () => [{ k: 'returnModels', all: true, reserves: true, needReserved: true }]);   // Cost Of Victory (2/2)
add(/^if it is an \[?anhrathe\]? unit, also select one enemy unit your unit was within \[?engagement range\]? of at the start of the phase, and roll six d6: for each 4\+, that enemy unit suffers 1 \[?mortal wound\]?\.?$/i, () => [{ k: 'lr.mw' }]);   // Lethal Ruse
add(/^after your unit has shot, if it is not within \[?engagement range\]? of one or more enemy units, it can make a \[?normal move\]? of up to (\d+)["”]\.?$/i, m => [{ k: 'move', type: 'normal', dist: m[1], deferShoot: true, ifUnengaged: true }]);   // Venomous Wrath
add(/^until the end of the phase, when setting up your unit on the battlefield from reserves, it can be set up anywhere on the battlefield that is more than 6["”] horizontally away from all enemy units\.?$/i, () => [{ k: 'unit.flag', flag: 'ingressAway6If8', val: true }]);   // Daring Riders (1/2)
add(/^when doing so, if your unit is set up within 8["”] horizontally of one or more enemy units, until the end of the turn, it is not eligible to \[?declare a charge\]?\.?$/i, () => []);   // Daring Riders (2/2): aplicado por noChargeIfWithin en phase_adv
add(/^your unit can \[?embark\]? within that \[?transport\]?\.?$/i, () => [{ k: 'embark', dist: 3 }]);   // Combat Embarkation (1/2)
add(/^if it does, your opponent can select new targets for that charge\.?$/i, () => [{ k: 'charge.reselect' }]);   // Combat Embarkation (2/2)
add(/^until the end of the phase, each time a model in your unit makes a \[?pile-in\]? or \[?consolidation move\]?, it can move up to (\d)" instead of up to (\d)"\.?$/i, m => [{ k: 'unit.pileDist', n: +m[1] }]);   // Sweeping Ambush (1/2)
add(/^in addition, when making a \[?consolidation move\]?, that model can end that move within \[?engagement range\]? of the closest enemy unit that was not \[?visible\]? to its unit when it started that move\.?$/i, () => [{ k: 'unit.flag', flag: 'sweepAmbush' }]);   // Sweeping Ambush (2/2): las reglas de Consolidation (12.08) no exigen visibilidad para terminar enganchado; el motor tampoco la comprueba, así que la cláusula se cumple por defecto
add(/^all models in that enemy unit must take a \[?desperate escape test\]?\.?$/i, () => [{ k: 'mover.mustDesperate' }]);   // Khaine's Vengeance
add(/^select one enemy unit hit by those ranged attacks\.?$/i, () => [{ k: 'select', who: 'enemy', hitBy: true }]);   // Eldritch Suppression
add(/^that enemy unit makes a battle-shock roll, with -1 to that battle-shock roll if a model in that enemy unit was destroyed by those attacks\.?$/i, () => [{ k: 'sel.battleshock', mod: 0, killedMod: -1 }]);
add(/^if it does, your unit cannot \[?declare a charge\]? this turn\.?$/i, () => [{ k: 'unit.noChargeTurn', ifMoved: true }]);   // The Torchstar Gambit
add(/^after your unit has resolved its attacks this phase, select one enemy unit that was hit by one or more of those attacks\.?$/i, () => [{ k: 'tw.watch' }]);   // A Trap Well Laid
add(/^until the end of the phase, each time a \[?kroot\]? model from your army makes an attack that targets that enemy unit, unless the attacking unit is battle-shocked, improve the armour penetration characteristic of that attack by 1\.?$/i, () => [{ k: 'tw.apply' }]);
add(/^until the end of the phase, worsen the weapon skill and ballistic skill characteristics of that enemy \[?vehicle\]? unit['’]s weapons by 1\.?$/i, () => [{ k: 'state', onSel: true, name: 'WS/BS −1', dur: 'phase', ops: [{ k: 'atk.mod', scope: 'ranged', stat: 'bs', n: -1 }, { k: 'atk.mod', scope: 'melee', stat: 'ws', n: -1 }] }]);   // Emp Grenades
add(/^until the end of the phase, each time a model in either of your units makes an attack, it can only target that enemy unit \(and only if it is an eligible target for that attack\), and when resolving that attack, improve the armour penetration characteristic by 1\.?$/i, () => [{ k: 'duo.select', mode: 'any', other: 'SAME' }, { k: 'duo.lock' }, { k: 'duo.mod', ops: [{ k: 'atk.mod', scope: 'all', stat: 'ap', n: 1, onlySel: true }] }]);   // Focused Fire
add(/^you cannot use this stratagem during the fourth or fifth \[?battle rounds?\]?\.?$/i, () => []);
add(/^select one enemy unit within 9["”] of and \[?visible\]? to your unit and roll one d6: on a 2\+, until the start of your next shooting phase, halve the move characteristic of models in that enemy unit and halve \[?advance\]? and \[?charge rolls\]? made for it\.?$/i, () => [{ k: 'tb.apply' }]);   // Tanglebomb Bolas
add(/^until the end of the phase, each time a model in your unit makes an attack that targets their spotted unit, improve the ballistic skill characteristic of that attack by 1 and, if your unit has the \[?markerlight\]? keyword, that attack has the \[?ignores cover\]? ability\.?$/i, () => [{ k: 'atk.mod', scope: 'all', stat: 'bs', n: 1, cond: { fn: (g, att, m, tg) => !!(tg && tg._spotted && tg._spotted.by === att) } }, { k: 'atk.abil', scope: 'all', abil: 'IGNORES COVER', needKw: 'MARKERLIGHT', cond: { fn: (g, att, m, tg) => !!(tg && tg._spotted && tg._spotted.by === att) } }]);   // Coordinate To Engage
add(/^your unit can shoot as if it were your shooting phase, but when doing so, models in your unit can only target that enemy unit \(and only if it is an eligible target\) and, each time a model in your unit makes an attack, an unmodified hit roll of 5\+ is required to score a hit\.?$/i, () => [{ k: 'fl.shoot', min: 5 }]);   // Firing Line
add(/^if that attack targets an enemy unit that contains 11 or more models, it has the \[?sustained hits 2\]? ability instead\.?$/i, () => [{ k: 'atk.sustainedBig', scope: 'all', min: 11, n: 2 }]);   // The Arro’Kon Protocol
add(/^restriction: you cannot target a unit that is within \[?engagement range\]? of one or more enemy units\.?$/i, () => []);   // Photon Grenades
add(/^in addition, each time a model in your unit makes an attack, on a \[?critical wound\]?, improve the armour penetration characteristic of that attack by an additional 1\.?$/i, () => [{ k: 'atk.apCrit', scope: 'all', n: 1 }]);   // Boarding Blades
add(/^\[restriction\]: you cannot select \[?saint celestine\]? as the target of this stratagem\.?$/i, () => []);
add(/^you cannot select the same \[?character\]? as the target of this stratagem more than once per battle\.?$/i, () => []);
add(/^until the end of the turn, your unit is blessed\.?$/i, () => [{ k: 'atk.ignoreMods', scope: 'all', skill: true, hit: true, wound: true }, { k: 'unit.flag', flag: 'ignoreAllMods' }, { k: 'unit.flag', flag: 'ignoreNegMods' }]);   // Light Of The Emperor
add(/^while a unit is blessed, it can ignore any or all modifiers to the following: .*excluding modifiers to \[?saving throws\]? ?\)\.?$/i, () => []);
add(/^if your unit has the \[?jump pack\]? keyword, until the end of the turn, while a friendly \[?adepta sororitas\]? unit is within 3["”] of your unit, that friendly unit is also blessed\.?$/i, () => [{ k: 'blessed.aura', needKw: 'JUMP PACK' }]);
add(/^if you targeted an \[?adepta sororitas jump pack\]? unit from your army with this stratagem, then until the end of the phase, while a friendly \[?adepta sororitas\]? unit is unit is within 3["”] of your unit, models in that unit have the \[?feel no pain 5\+\]? ability against mortal wounds\.?$/i, () => [{ k: 'fnp.aura', needKw: 'JUMP PACK' }]);   // Shield Of Faith
add(/^if you targeted an \[?adepta sororitas jump pack\]? unit from your army with this stratagem, then until the end of the phase, while a friendly \[?adepta sororitas infantry\]? unit is unit is within 3["”] of your unit, each time an attack targets that unit, subtract 1 from the \[?hit roll\]?\.?$/i, () => [{ k: 'hit.aura', needKw: 'JUMP PACK' }]);   // Blinding Radiance
add(/^when doing so, if your unit is \[?righteous\]?, it does not need to end that move closer to the closest enemy model, provided it ends that move as close as possible to the closest enemy unit\.?$/i, () => [{ k: 'unit.looseCloser', moves: ['pilein', 'consolidate'], strict: true, needState: 'righteous' }]);   // Path Of The Righteous
add(/^in addition, if your unit is \[?righteous\]?, you can select one other \[?celestian sacresants\]? unit from your army that is not \[?battle-shocked\]? and is within 6["”] of your unit\.?$/i, () => [{ k: 'bastion.select', needState: 'righteous' }]);   // Bastion Of Faith
add(/^until the end of the phase, each time an attack targets that \[?celestian sacresants\]? unit, subtract 1 from the hit roll as well\.?$/i, () => [{ k: 'bastion.apply' }]);
add(/^if one or more enemy models are \[?destroyed\]? as the result of attacks made by those weapons this phase, select one of those destroyed models; that destroyed model['’]s unit must take a \[?battle-shock test\]?\.?$/i, () => [{ k: 'rb.watch' }]);   // Righteous Blows
add(/^select one friendly battle-shocked adepta sororitas unit within 6["”] of your unit\.?$/i, () => [{ k: 'canticles.select' }]);   // Inspirational Battle Canticles
add(/^select one unit \[?visible\]? to and within 9["”] of a friendly \[?adepta sororitas infantry fly\]? unit\.?$/i, () => [{ k: 'he.select' }]);   // Harmonised Exorcism
add(/^you can discard 1-3 miracle dice\.?$/i, () => [{ k: 'divine.int' }]);   // Divine Intervention
add(/^at the end of the phase, set up that model on the battlefield, unengaged and as close as possible to where it was destroyed\.?$/i, () => []);
add(/^that model is not part of an attached unit and its unit has a starting strength of 1\.?$/i, () => []);
add(/^roll one d3, adding 1 to the result for each miracle dice you discarded\.?$/i, () => []);
add(/^that model has that number of wounds remaining \(up to its starting number of wounds\)\.?$/i, () => []);
add(/^until the end of the phase, each time an enemy model within \[?engagement range\]? of your unit selects its targets, it must select your unit as the target of its attacks\.?$/i, () => [{ k: 'unit.taunt', mode: 'must' }]);   // Suffering And Sacrifice
add(/^your unit can shoot as if it were your shooting phase, but it must target only that enemy unit when doing so, and can only do so if that enemy unit is an eligible target\.?$/i, () => [{ k: 'shootNow', onlyAttacker: true }]);   // Praise The Fallen
add(/^until the end of the phase, each time a \[?penitent\]? model in your unit makes a melee attack, a successful unmodified hit roll of 5\+ scores a critical hit\.?$/i, () => [{ k: 'atk.crit', scope: 'melee', what: 'hit', n: 5 }]);   // Passion Of The Penitent
add(/^if your unit has the \[?penitent engines\]? keyword, do not make an advance roll for it; instead, until the end of the phase, add 6["”] to the move characteristic of models in your unit\.?$/i, () => [{ k: 'unit.noAdvRoll', needKw: 'PENITENT ENGINES' }, { k: 'unit.moveBonus', n: 6, needKw: 'PENITENT ENGINES' }]);   // Lash Of Guilt
add(/^if your unit has the \[?penitent\]? keyword, it is eligible to shoot and declare a charge in a turn in which it fell back instead\.?$/i, () => [{ k: 'unit.elig', do: 'shoot', after: 'fellback', needKw: 'PENITENT' }, { k: 'unit.elig', do: 'declare a charge', after: 'fellback', needKw: 'PENITENT' }]);   // Boundless Zeal
add(/^your unit can make a surge move of up to d6["”]{1,2}\.?$/i, () => [{ k: 'move', type: 'surge', dist: 'D6' }]);   // Devout Fanaticism
add(/^when a \[?killer\]? model in your unit is \[?destroyed\]?, if your unit has not been \[?selected to fight\]? this phase, roll one d6: on a 1, that enemy unit suffers 1 \[?mortal wounds?\]?\.?\s*on a 2\+, do not remove that model from the battlefield\.?$/i, () => [{ k: 'unit.lingerKiller' }]);   // Loyal To The End
add(/^when your unit has \[?fought\]?, or at the end of the phase \(whichever comes first\), that model is removed from the battlefield\.?$/i, () => []);
add(/^in addition, it does not need to end that move closer to the closest enemy model, provided it ends it as close as possible to the closest enemy unit\.?$/i, () => [{ k: 'unit.looseCloser', moves: ['pilein', 'consolidate'], strict: true }]);   // Hyper-Metabolic Vigour
add(/^until the start of your next \[?command phase\]?, increase the range of your unit['’]s catalyst ability by 3["”]\.?$/i, () => [{ k: 'state', name: 'Catalyst +3"', dur: 'nextCommand', ops: [{ k: 'unit.flag', flag: 'catalystPlus', val: 3 }] }]);   // Psi Surge
add(/^if that character model is an? \[?abominant\]? or \[?patriarch\]?, that enemy unit suffers 2d3 \[?mortal wounds?\]? instead\.?$/i, () => [{ k: 'rollTable.up', kws: ['ABOMINANT', 'PATRIARCH'], dice: '2D3' }]);   // Saintly Paroxysm
add(/^until the end of the battle, each time a friendly \[?acolyte hybrids\]?, \[?hybrid metamorphs\]? or \[?neophyte hybrids\]? model makes an attack that targets that enemy unit, re-roll a \[?hit roll\]? of 1\.?$/i, () => [{ k: 'sel.aura', kw: 'GENESTEALER CULTS', range: null, ops: [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1, cond: { fn: (g, att) => !!att && ['ACOLYTE HYBRIDS', 'HYBRID METAMORPHS', 'NEOPHYTE HYBRIDS'].some(k => U.unitKeywords(att).has(k)) } }] }]);   // Vengeance For The Martyr!
add(/^if the \[?destroyed\]? model was a \[?magus\]?, \[?primus\]? or \[?acolyte iconward\]?, you can re-roll the \[?hit roll\]? instead\.?$/i, () => [{ k: 'sel.auraStrong', kws: ['MAGUS', 'PRIMUS', 'ACOLYTE ICONWARD'] }]);
add(/^until the end of the turn, that enemy unit cannot be targeted with the \[?fire overwatch\]? stratagem and each time a \[?genestealer cults\]? unit from your army selects that enemy unit as a target of a \[?charge\]?, you can re-roll the \[?charge roll\]?\.?$/i, () => [{ k: 'sel.suppress' }]);   // Suppress And Overwhelm
add(/^select one enemy unit within \[?engagement range\]? of one or more \[?genestealer cults\]? units from your army\.?$/i, () => [{ k: 'al.select' }]);   // Acceptable Losses
add(/^until the end of the phase, your unit can \[?make ranged attacks\]? that target that enemy unit\.?$/i, () => [{ k: 'al.engTarget' }]);
add(/^if it does, after it has resolved those attacks, roll one d6 for each of those \[?genestealer cults\]? units: on a 5\+, the unit being rolled for suffers d3\+1 \[?mortal wounds?\]?\.?$/i, () => [{ k: 'al.after' }]);
add(/^until the end of the phase, each time an enemy unit within 9["”] of your unit is selected to shoot, it must take a \[?leadership test\]?, subtracting 1 from the result\.?$/i, () => [{ k: 'bh.start' }]);   // Bio-Horror Revelation
add(/^if that test is failed, until the end of the phase, each time a model in that enemy unit makes an attack that targets your unit, subtract 1 from the \[?hit roll\]?\.?$/i, () => []);
add(/^your unit can make a move of up to d6["”]?,? but .*closest enemy unit.*engagement range\]? of that enemy unit\.?$/i, () => [{ k: 'move', type: 'surge', dist: 'D6' }]);   // The Path Of Anguish
add(/^select one enemy unit that is \[?visible\]? to both of those selected units and within range of at least one ranged weapon from each of those units\.?$/i, () => [{ k: 'duo.select', mode: 'vis', other: 'AM_GSC' }]);   // Symbiotic Destruction
add(/^until the end of the phase, models in those units can only make attacks that target that enemy unit \(and only if it is an eligible target\)\.?$/i, () => [{ k: 'duo.lock' }]);
add(/^when doing so, each time such a model makes an attack, re-roll a \[?wound roll\]? of 1\.?$/i, () => [{ k: 'duo.mod', ops: [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 1, onlySel: true }] }]);
add(/^select one enemy unit \(if this stratagem is used in the fight phase, that enemy unit must be within \[?engagement range\]? of both of your units\)\.?$/i, () => [{ k: 'duo.select', mode: 'trap', other: 'GSC' }]);   // Coordinated Trap
add(/^until the end of the phase, each time a model in either of your units makes an attack, it can only target that enemy unit \(and only if it is an eligible target for that attack\), and when resolving that attack, add 1 to the \[?wound roll\]?\.?$/i, () => [{ k: 'duo.lock' }, { k: 'duo.mod', ops: [{ k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, onlySel: true }] }]);
add(/^if your unit made an? \[?advance\]? ?\/ ?\[?fall-back move\]? this turn, that advance ?\/ ?fall-back move does not prevent your unit from being \[?eligible to declare a charge\]?\.?$/i, () => [{ k: 'unit.elig', do: 'declare a charge', after: 'advanced' }, { k: 'unit.elig', do: 'declare a charge', after: 'fellback' }]);   // Tireless Fervour
add(/^when your unit \[?declares a charge\]?, you can use this part of this stratagem\.?$/i, () => [{ k: 'unit.flag', flag: 'tfOffer', val: true }]);
add(/^if you do:?\s*your unit can re-roll \[?charge rolls?\]?\.?$/i, () => []);
add(/^your unit must end that \[?charge move\]? \[?engaged\]? with an enemy unit engaged with a friendly \[?character\]? unit\.?$/i, () => []);
add(/^that enemy unit must take a leadership test, subtracting 1 from the result: if failed, that enemy unit does not perform that tactical manoeuvre and it cannot perform another ?tactical manoeuvre this turn \(but can otherwise act normally\)\.?$/i, () => [{ k: 'sel.tmLdTest', mod: -1 }]);   // Growing Dread (BA)
add(/^your unit can make a normal move of up to 3["”], provided at least one of its models ends that move on the opposite side of that hatchway from when your unit opened it\.?$/i, () => [{ k: 'move', type: 'normal', dist: '3', hatchHop: true }]);   // Hunting Grounds (BA)
add(/^after that enemy unit ends that fall back move, if your unit is not within engagement range of one or more enemy units, your unit can make a normal move\.?$/i, () => [{ k: 'afterFB.move' }]);   // Shambling Onslaught (BA)
add(/^for each enemy unit within 3["”″] of that hatchway, if that hatchway is visible to that unit and that unit is wholly on the opposite side of it from your unit, that unit must take a leadership test, subtracting 2 from the result: if failed, until the end of the phase, that enemy unit cannot fire overwatch\.?$/i, () => [{ k: 'hatch.ambush', mod: -2 }]);   // Terrifying Ambush (BA)
add(/^your unit can make an? (?:enraged rush|bestial surge) move\.?$/i, () => [{ k: 'enragedRush' }]);   // Enraged Rush (BA)
add(/^to do so, roll one d6: your unit can be moved a distance in inches up to the result, but must end that move as close as possible to the attacking unit\.?$/i, () => []);   // Enraged Rush (BA): lo resuelve enragedRush
add(/^when doing so, those models can be moved within engagement range of that enemy unit, but only that enemy unit\.?$/i, () => []);   // Enraged Rush (BA): lo resuelve enragedRush
add(/^your unit can make a swarm move\.?$/i, () => []);   // Living Avalanche (BA): lo resuelve hatchMove
add(/^to do so, your unit can be moved up to 3["”], but at least one model from your unit must end that move on the opposite side of that hatchway from the one it started the phase on\.?$/i, () => [{ k: 'hatchMove', dist: 3, hop: true }]);   // Living Avalanche (BA)
add(/^when doing so, those models can be moved within engagement range of enemy units\.?$/i, () => []);   // Living Avalanche (BA)
add(/^your unit can make a pounce move\.?$/i, () => []);   // Predatory Pounce (BA)
add(/^to do so, your unit can be moved up to 3["”], but must end that move as close as possible to that hatchway\.?$/i, () => [{ k: 'hatchMove', dist: 3, erOnly: true }]);   // Predatory Pounce (BA)
add(/^if this stratagem is used in your movement phase, at least one model from your unit must end that move on the opposite side of the hatchway from the one it started the phase on\.?$/i, () => [{ k: 'move.hopMod' }]);   // Next Prize (BA)
add(/^select one enemy unit visible to your model\.?$/i, () => [{ k: 'select', who: 'enemy', vis: true }]);   // Invisible Assailants (BA)
add(/^that unit must take a leadership test, subtracting 1 from the result: if failed, until the start of your opponent['’]s next movement phase, subtract 2["”] from the move characteristic of models in that unit and subtract 2 from advance and charge rolls made for it; if passed, subtract 1["”] from the move characteristic of models in that unit and subtract 1 from advance and charge rolls made for it\.?$/i, () => [{ k: 'sel.ldBranch', mod: -1, fail: -2, pass: -1 }]);   // Invisible Assailants (BA)
add(/^until the end of the phase, each time an enemy unit is selected to fire overwatch, it must take a leadership test, subtracting 1 from the result: if failed, that enemy unit cannot fire overwatch at your unit this phase\.?$/i, () => [{ k: 'def.owLd', mod: -1 }]);   // Shocking Onslaught (BA)
add(/^select one enemy unit below its starting strength that is within engagement range of your unit\.?$/i, () => [{ k: 'select', who: 'enemy', engaged: true, belowStart: true }]);   // Fell Sacrifice (BA)
add(/^that enemy unit must take a battle-shock test\.?$/i, () => [{ k: 'sel.battleshock', mod: 0, belowHalfMod: -1, noRepeat: true }]);   // Fell Sacrifice (BA): −1 si además está Below Half-strength (siguiente frase); noRepeat evita un segundo test en la misma fase
add(/^if that enemy unit is also below half-strength, subtract 1 from that test\.?$/i, () => []);   // Fell Sacrifice (BA): lo resuelve belowHalfMod
add(/^this enhancement cannot cause a unit to take two battle-shock tests in the same phase\.?$/i, () => []);   // Fell Sacrifice (BA): lo resuelve noRepeat (la unidad no repite el test en el paso de Battle-shock de esa fase)
add(/^until the end of the battle, your unit is slick with gore\.?$/i, () => [{ k: 'ba.slick' }]);   // Slick with Gore (BA)
add(/^in the battle-shock step of your opponent['’]s command phase, if an enemy unit that is below its starting strength is within 6["”] of and visible to a unit from your army that is slick with gore, that enemy unit must take a battle-shock test\.?$/i, () => []);   // lo resuelve ba.slick (hook bsExtraFns)
add(/^this cannot cause a unit to take two battle-shock tests in the same phase\.?$/i, () => []);   // lo resuelve game.js (bsFXTurn)
add(/^select one enemy unit that is visible to your synapse unit\.?$/i, () => [{ k: 'hiveSight' }]);   // Hive Sight (BA)
add(/^until the end of the phase, each time your other unit declares a charge, it can include that enemy unit as a target of that charge, even if it is not visible to it, and when doing so, add 1 to the charge roll\.?$/i, () => []);   // lo resuelve hiveSight + phase_fight (u.flags.baHiveSight)
add(/^until the end of the phase, models in your unit have the deep strike ability and, when setting them upon the battlefield using that ability, they can be set up anywhere on the battlefield that is more than 6["”″] horizontally away from all enemy units, provided they are also within synapse range of your army\.?$/i, () => [{ k: 'sq.arm' }]);   // Squirming Masses (BA)
add(/^your unit can fight as if it were the fight phase, but when doing so, models in your unit can only target that enemy unit \(and only if it is an eligible target\) and each time a model in your unit makes an attack, an unmodified hit roll of 6 is required to score a hit\.?$/i, () => [{ k: 'fight.out6' }]);   // Cornered and Krumped (BA)
add(/^if your unit is not within engagement range of one or more enemy units, until the end of the phase, each time your unit consolidates, models in your unit can end that move as close as possible to the nearest hatchway instead of the nearest visible enemy unit\.?$/i, () => [{ k: 'unit.flagPhase', flag: 'baMonstMom' }]);   // Monstrous Momentum (BA)
add(/^your unit can then attempt to operate that hatchway\.?$/i, () => []);   // lo resuelve consolidate (phase_fight.js)
add(/^select one objective marker that your unit or the destroyed unit was within range of at the start of the phase\.?$/i, () => [{ k: 'obj.secureStartPhase' }]);   // Bathed in Blood / Blood Rite (BA)
add(/^that objective marker is secured by your army\.?$/i, () => []);   // lo resuelve obj.secureStartPhase
add(/^select one objective marker secured by your opponent['’]s army that is within 6["”″] of and visible to your model, then roll one d6: on a 2\+, that objective marker is no longer considered secured by your opponent['’]s army\.?$/i, () => [{ k: 'obj.unsecure', dist: 6, need: 2 }]);   // Empyric Desecration (BA)
add(/^roll one d6: on a 5\+, until the end of your next turn, that objective marker remains secured by your army and you are considered to control it, regardless of how many enemy models are within range of it\.?$/i, () => [{ k: 'obj.hold', roll: 5 }]);   // Infestation (BA)
add(/^until the end of your next turn, while you have one or more drukhari units within range of that objective marker \(excluding battle-shocked units\), that objective marker remains secured by your army and cannot be seized by enemy units\.?$/i, () => [{ k: 'obj.hold', kw: 'DRUKHARI' }]);   // Horrifying Form (BA)
add(/^until the end of the phase, each time your unit takes a leadership test for the dark pacts ability, subtract 1 from the result and, if passed, select one objective marker within 6["”″] of your unit\.?$/i, () => [{ k: 'dp.malign' }]);   // Malign Will (BA)
add(/^if there are no enemy units within range of that objective marker \(excluding battle-shocked units[\])]*\)?, that objective marker is secured by your army\.?$/i, () => []);   // lo resuelve dp.malign
add(/^until the end of the phase, arbites shotpistols equipped by models in your unit have an attacks characteristic of 2 and the \[?lethal hits\]? ability, and models in your unit can target enemy units that are not within engagement range of them \(provided they are otherwise eligible targets\)\.?$/i, () => [{ k: 'wep.setA', scope: 'ranged', wname: '^arbites shotpistols?$', n: 2 }, { k: 'wep.edit', has: '^arbites shotpistols?$', nameRe: true, add: 'LETHAL HITS' }, { k: 'wep.edit', rangedOnly: true, add: 'PISTOL' }]);   // Arbitrary Execution (BA): el objetivo no enganchado se resuelve como Strategic Vision (PISTOL en armas a distancia)
add(/^select one objective marker within 9["”″] of and visible to your unit\.?$/i, () => [{ k: 'obj.sanctic', dist: 9 }]);   // Sanctic Circle (BA)
add(/^if that objective marker does not have any enemy models within range of it \(excluding battle-shocked models\), your unit must take a leadership test, subtracting 1 from the result if that objective marker is secured by your opponent['’]s army\.?$/i, () => []);   // lo resuelve obj.sanctic
add(/^if that test is passed, that objective marker is no longer considered secured by your opponent['’]s army and is secured by your army\.?$/i, () => []);   // lo resuelve obj.sanctic
add(/^until the end of the turn, each time a model in your unit makes an attack, if that model is on the opposite side of the hatchway from the side it started the turn on, add 1 to the hit roll and add 1 to the wound roll\.?$/i, () => [{ k: 'ba.breachClear' }]);   // Breach and Clear (BA)
add(/^select one order your model can issue\.?$/i, () => [{ k: 'orders.coord' }]);   // Coordinated Strike (BA)
add(/^every astra militarum unit from your army is issued that order \(regardless of any keywords those units are normally required to have\)\.?$/i, () => []);   // lo resuelve orders.coord
add(/^select one closed hatchway within 1["”″] of your unit\.?$/i, () => [{ k: 'hatch.slaughter' }]);   // Unstoppable Slaughterers (BA)
add(/^until the end of the phase, your unit is eligible to be selected to fight as if that hatchway was open\.?$/i, () => []);   // lo resuelve hatch.slaughter
add(/^when doing so, that unit can select targets as if that hatchway was open \(that hatchway is only considered to be open for your unit, not for any other units\)\.?$/i, () => []);   // lo resuelve hatch.slaughter
add(/^select one enemy unit within engagement range of one or more friendly genestealer cults units\.?$/i, () => [{ k: 'al.select' }]);   // For the Brood (BA)
add(/^if it does, after your unit has finished making those attacks, roll one d6 for each of those friendly units: on a 2-4, that friendly unit suffers 1 mortal wound; on a 5\+, that friendly unit suffers 2 mortal wounds\.?$/i, () => [{ k: 'al.broodFlag' }]);   // For the Brood (BA): 2-4 → 1 herida mortal, 5+ → 2
add(/^select one objective marker you do not control that is visible to your unit\.?$/i, () => [{ k: 'obj.pickVisUncontrolled' }]);   // Opportunistic Thieves (BA)
add(/^your unit can make a normal move of up to d6["”], but if it does, every model in that unit must end that move as close as possible to that objective marker\.?$/i, () => [{ k: 'move', type: 'normal', dist: 'D6' }, { k: 'move.toObjective' }]);   // Opportunistic Thieves (BA)
add(/^when doing so, your unit must end that move as close as possible to the closest objective marker\.?$/i, () => [{ k: 'move.toObjective' }]);   // Cogitated Need
add(/^each time you use this stratagem, you can spend any number of yp\.?$/i, () => [{ k: 'res.spend', name: 'YP', n: 999, upTo: true }]);   // Adaptable Avarice
add(/^once you have done so, if you have 6 or fewer yp, until the start of your next turn, units from your army have \[?hostile acquisition\]? instead\.?$/i, () => [{ k: 'votann.hostile', max: 6 }]);
add(/^until the end of the phase, each time a model in your unit makes an attack, if you spent yp during this use of this stratagem and\/or if that attack targets an \[?assailed unit\]?, you can re-roll the \[?wound roll\]?\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 'all', gate: 'spent' }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 'all', cond: { fn: (g, att, mod, tg) => !!(tg && tg._assailed) } }]);   // Exposed Flaws
add(/^until the end of the phase, each time a model in your unit makes an attack, if that attack targets an \[?assailed unit\]? and\/or if your unit has the \[?hernkyn\]? keyword, you can re-roll the \[?hit roll\]?\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all', cond: { fn: (g, att, mod, tg) => !!(att && U.unitKeywords(att).has('HERNKYN')) || !!(tg && tg._assailed) } }]);   // Ranger Tactics
add(/^select one friendly \[?kapricus\]? or \[?sagitaur\]? unit within 6["”] of your \[?infantry\]? unit\.?$/i, () => [{ k: 'vf.select', kws: ['KAPRICUS', 'SAGITAUR'] }]);   // Vengeance Flare
add(/^if you spent yp during this use of this stratagem, you can select one friendly \[?hekaton land fortress\]? unit within 6["”] of your \[?infantry\]? unit instead\.?$/i, () => [{ k: 'vf.select', kws: ['HEKATON LAND FORTRESS'], gate: 'spent' }]);
add(/^the selected unit can shoot as if it were your shooting phase\.? ?(?:when doing so, )?models in the selected unit can only target that enemy unit \(and only if it is an eligible target\)\.?$/i, () => [{ k: 'vf.shoot' }]);
add(/^the selected unit can shoot as if it were your shooting phase\.?$/i, () => [{ k: 'vf.shoot' }]);
add(/^when doing so, models in the selected unit can only target that enemy unit \(and only if it is an eligible target\)\.?$/i, () => []);
add(/^until the end of the phase, your unit has the \[?stealth\]? ability and each time a ranged attack targets your unit, models in your unit have the \[?benefit of cover\]? against that attack\.?$/i, () => [{ k: 'unit.abil', abil: 'STEALTH' }, { k: 'unit.flag', flag: 'benefitCover' }]);   // Dispersed Formation
add(/^if you spend \[?1 ?yp\]?, \[?sustained hits 1\]?\.?$/i, () => [{ k: 'res.spend', name: 'YP', n: 1 }, { k: 'atk.abil', scope: 'ranged', abil: 'SUSTAINED HITS 1', gate: 'spent' }]);   // Fury Of The Hearth (Hearthguard Covenant)
add(/^if you spend 1 ?yp, until the end of the phase, ranged weapons equipped by models in that unit have the \[?sustained hits 1\]? ability as well\.?$/i, () => [{ k: 'res.spend', name: 'YP', n: 1 }, { k: 'atk.abil', scope: 'ranged', abil: 'SUSTAINED HITS 1', gate: 'spent' }]);   // Fury Of The Hearth (Hearthband)
add(/^when doing so, models in that unit can be set up anywhere on the battlefield wholly within (\d+)["”] of your \[?transport\]?\.?$/i, m => [{ k: 'disembark.set', dist: +m[1], engaged: false }]);   // Secure Positions
add(/^that unit cannot \[?declare a charge\]? in the same turn, but can otherwise act normally in the remainder of the turn\.?$/i, () => [{ k: 'disembark.noCharge' }]);
add(/^until the end of the phase, each time your unit \[?piles in\]? or \[?consolidates\]?, each model in that unit can move up to 6["”] instead of up to 3["”]\.?$/i, () => [{ k: 'unit.consolDist', n: 6 }, { k: 'unit.flag', flag: 'pileDist', val: 6 }]);   // Unstoppable Force
add(/^until the end of the phase, when your unit is set up on the battlefield using the deep strike ability, it can be set up anywhere on the battlefield that is more than 6["”] horizontally away from all enemy units\.?$/i, () => [{ k: 'unit.flag', flag: 'ingressMinDist', val: 6 }]);   // Materialisation Matrices (Hearthband)
add(/^your unit can be set up anywhere on the battlefield that is more than 6["”] horizontally from all enemy units, even if that is within your opponent['’]s deployment zone\.?$/i, () => [{ k: 'unit.flag', flag: 'ingressAway6', val: true }]);   // Materialisation Matrices (Hearthguard Covenant)
add(/^your unit is not \[?eligible to declare a charge\]? until the end of the turn\.?$/i, () => [{ k: 'unit.flag', flag: 'ingressNoCharge', val: true }, { k: 'unit.noChargeTurn' }]);
add(/^if your unit was set up on the battlefield this turn, it can perform a tactical manoeuvre this phase as if it was not set up on the battlefield this turn\.?$/i, () => [{ k: 'unit.flag', flag: 'baSeedOK', val: true }]);   // Seed of Corruption (BA)
add(/^select one enemy unit hit by one or more of your unit['’]s attacks this phase \(excluding those made with pistols\)\.?$/i, () => [{ k: 'select', who: 'enemy', hitBy: true, hitNoPistol: true }]);   // Take Them Alive (BA)
add(/^that enemy unit must take a battle-shock test, subtracting 1 from the result if your unit is within 6["”] of it\.?$/i, () => [{ k: 'sel.battleshock', mod: 0, nearMod: { d: 6, n: -1 } }]);   // Take Them Alive (BA)
add(/^select one enemy unit hit by one or more of your unit['’]s attacks this phase\.?$/i, () => [{ k: 'select', who: 'enemy', hitBy: true }]);   // Tectonic Fracture
add(/^until the start of your next shooting phase, subtract 2 from the move characteristic of models in that enemy unit, and subtract 2 from advance and charge rolls made for it\.?$/i, () => [{ k: 'state', onSel: true, name: '−2 Movimiento, Advance y carga', dur: 'nextShoot', ops: [{ k: 'unit.stat', stat: 'M', n: -2 }, { k: 'unit.advBonus', n: -2 }, { k: 'unit.chargeMod', n: -2 }] }]);   // Fire-Pattern Hurricanus (BA)
add(/^until the end of the phase, each time your unit makes a normal, advance or fall back move, models in your unit can move through other models as if they were not there\.?$/i, () => [{ k: 'unit.mtm', types: ['normal', 'advance', 'fallback'], models: true, enemyOnly: false, excl: [], terrain: false }]);   // Breaching Behemoths (BA)
add(/^in addition, any desperate escape tests taken for models in your unit are automatically passed\.?$/i, () => [{ k: 'unit.flag', flag: 'desperateAuto', val: true }]);   // Breaching Behemoths (BA)
add(/^until the end of the turn, your unit is eligible to declare a charge in a turn in which it advanced and each time your unit advances, do not make an advance roll; instead, until the end of the phase, add 6["”] to the move characteristic of models in your unit\.?$/i, () => [{ k: 'unit.elig', do: 'declare a charge', after: 'advanced' }, { k: 'unit.noAdvRoll' }, { k: 'unit.stat', stat: 'M', n: 6 }]);   // Ramboyz Rampage (BA)
add(/^until the start of your next shooting phase, subtract 2 from that unit['’]s move characteristic and, if you spent yp during this use of this stratagem, subtract 2 from \[?charge rolls\]? made for that unit\.?$/i, () => [{ k: 'state', onSel: true, name: '−2 Movimiento', dur: 'nextShoot', ops: [{ k: 'unit.stat', stat: 'M', n: -2 }] }, { k: 'state', onSel: true, gate: 'spent', name: '−2 a las tiradas de carga', dur: 'nextShoot', ops: [{ k: 'unit.chargeMod', n: -2 }] }]);
add(/^select one enemy unit hit by one or more of those attacks\. until the end of the phase, each time a \[?leagues of votann infantry\]? model from your army makes an attack that targets that enemy unit, re-roll a \[?hit roll\]? of 1\.?$/i, () => []);
add(/^until the end of the phase, each time a \[?leagues of votann infantry\]? model from your army makes an attack that targets that enemy unit, re-roll a \[?hit roll\]? of 1\.?$/i, () => [{ k: 'sel.aura', kw: 'LEAGUES OF VOTANN', range: null, ops: [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1, cond: { fn: (g, att, mod) => !!mod && (mod.keywords || []).includes('INFANTRY') } }] }]);   // Illuminated Priority
add(/^your unit can shoot as if it were your shooting phase, can only target that enemy unit when doing so, and can only do so if that enemy unit is an eligible target\.?$/i, () => [{ k: 'shootNow', onlyAttacker: true }]);   // Reactive Reprisal
add(/^your unit can shoot as if it were your \[?shooting phase\]?\. when doing so, models in your unit can only target that enemy unit \(and only if it is an eligible target\) and each time a model in your unit makes an attack, subtract 1 from the \[?hit roll\]?\.?$/i, () => [{ k: 'atk.mod', scope: 'ranged', stat: 'to hit', n: -1 }, { k: 'shootNow', onlyAttacker: true }]);   // Preventative Purge
add(/^your unit can shoot as if it were your \[?shooting phase\]?\.$/i, () => [{ k: 'shootNow', onlyAttacker: true }]);
add(/^when doing so, models in your unit can only target that enemy unit \(and only if it is an eligible target\) and each time a model in your unit makes an attack, subtract 1 from the \[?hit roll\]?\.?$/i, () => [{ k: 'atk.mod', scope: 'ranged', stat: 'to hit', n: -1 }]);
add(/^your units each make an \[?ingress move\]?\.?$/i, () => [{ k: 'setUpAway', dist: null }]);   // Outflanking Armour
add(/^until the end of the phase, your unit has the \[?feel no pain 6\+\]? ability, and each time an enemy model makes an attack, if your unit is the closest eligible target, subtract 1 from the \[?hit roll\]?\.?$/i, () => [{ k: 'unit.fnp', x: 6, vs: 'all' }, { k: 'def.mod', stat: 'to hit', n: -1, closestElig: true }]);   // Courageous Diversion
add(/^your unit['’]s hot-shot lascarbines, hot-shot lasguns, hot-shot laspistols, hot-shot marksman rifles, hot-shot volley guns and sentry hot-shot volley guns weapons that targeted an enemy unit within 12["”] have \+1 s and ap\.?$/i, () => { const cond = { fn: (g, att, mod, tg, w) => !!mod && !!w && /^(?:sentry )?hot-shot (?:lascarbines?|lasguns?|laspistols?|marksman rifles?|volley guns?)\b/i.test(String(w.name || '')) && U.alive(tg).some(t => require('./geom').hdist(mod, t) <= 12 + 1e-9) }; return [{ k: 'atk.mod', scope: 'ranged', stat: 's', n: 1, cond }, { k: 'atk.mod', scope: 'ranged', stat: 'ap', n: 1, cond }]; });   // Firing Hot
add(/^select one enemy unit\.?$/i, () => [{ k: 'select', who: 'enemy', any: true }]);   // Fields Of Fire
add(/^until the end of the phase, each time your selected \[?regiment\]? and \[?squadron\]? units make an attack that targets that enemy unit, improve the armour penetration characteristic of that attack by 1\.?$/i, () => [{ k: 'pair.apply', ops: [{ k: 'atk.mod', scope: 'all', stat: 'ap', n: 1, onlySel: true }] }]);
add(/^until the end of the phase, that enemy unit cannot have the \[?benefit of cover\]?, and each time an \[?armoured skirmisher\]? unit from your army makes an attack that targets that unit, improve the strength characteristic of that attack by 2\.?$/i, () => [{ k: 'sel.noCover' }, { k: 'sel.aura', kw: 'ARMOURED SKIRMISHER', range: null, ops: [{ k: 'atk.mod', scope: 'all', stat: 's', n: 2 }] }]);   // Combined Fire
add(/^until the end of the battle round, ranged weapons equipped by models in your unit \(excluding \[?one shot\]? weapons\) have the \[?hazardous\]? ability, and each time a model in your unit makes a ranged attack, you can ignore any or all modifiers to that attack['’]s ballistic skill characteristic and to the \[?hit roll\]?\.?$/i, () => [{ k: 'atk.abil', scope: 'ranged', abil: 'HAZARDOUS', cond: { noWAbil: 'ONE SHOT' } }, { k: 'atk.ignoreMods', scope: 'ranged', skill: true, hit: true }]);   // Final Hour
add(/^select one enemy unit within \[?engagement range\]? of your unit\.?$/i, () => [{ k: 'select', who: 'enemy', engaged: true }]);   // Engine Of Wrath
add(/^until the end of the phase, add 6 to the attacks characteristic of melee weapons equipped by models in your unit, improve the armour penetration characteristic of those weapons by 2, and each time a model in your unit fights, it can only target that enemy unit\.?$/i, () => [{ k: 'wep.A', scope: 'melee', n: 6 }, { k: 'atk.mod', scope: 'melee', stat: 'ap', n: 2 }, { k: 'sel.fightOnly' }]);
add(/^when an attack targets either your unit, or a unit that is not \[?fully visible\]? to the attacking model because of one or more models in your unit, the target has the \[?benefit of cover\]? against that attack\.?$/i, () => [{ k: 'cover.blocker', selfForce: true }]);   // Sump-Smog Screen
add(/^until the end of the phase, each time a ranged attack is allocated to an \[?infantry\]? model from your army, if that model is not fully \[?visible\]? to every model in the attacking unit because of your \[?vehicle\]?, that model has the \[?benefit of cover\]? against that attack\.?$/i, () => [{ k: 'cover.blocker', tgtKw: 'INFANTRY' }]);   // Stalwart Protector
add(/^until the end of the phase, each time an enemy unit ends a \[?charge move\]? within \[?engagement range\]? of your unit, roll one d6 for each model in that enemy unit: for each 5\+, that enemy unit suffers 1 \[?mortal wound\]? \(to a maximum of 6 \[?mortal wounds\]?\)\.?$/i, () => [{ k: 'charge.mines' }]);   // Minefield
add(/^set up your unit on the battlefield, wholly within 8["”] of the battlefield edge and more than 6["”] horizontally away from all enemy units\.?$/i, () => [{ k: 'setup.edge', dist: 8, away: 6 }]);   // Imposing Arrival
add(/^if your unit is within range of an objective marker you control, that objective marker remains under your control, even if you have no models within range of it, until your opponent controls it at the start or end of a phase\.?$/i, () => [{ k: 'obj.pickUnit' }, { k: 'obj.secure' }]);   // No Retreat!
add(/^select one or more friendly \[?astra militarum\]? units within 6["”] of your unit; until the end of the phase, you can re-roll \[?advance rolls\]? made for those units\.?$/i, () => [{ k: 'multi.apply', kw: 'ASTRA MILITARUM', within: 6, ops: [{ k: 'unit.advReroll' }] }]);   // Order The Advance
add(/^until the end of the phase, your officers can \[?issue orders\]? to \[?regiment\]? units and \[?squadron\]? units\.?$/i, () => [{ k: 'orders.ext', kws: ['REGIMENT', 'SQUADRON'] }]);   // Flexible Command
add(/^until the end of the phase, when your model issues the \[?move! move! move!\]? order, it can issue that order to any number of eligible friendly \[?infantry regiment\]? units, regardless of range to your model\.?$/i, () => [{ k: 'orders.ext', overTop: true }]);   // Over The Top
add(/^until the end of the phase, \[?orders\]? affecting one of your units affect the other, and vice versa\.?$/i, () => [{ k: 'orders.link' }]);   // Coordinated Action
add(/^until the end of the phase, your unit can \[?issue orders\]? even though it is not on the battlefield, and it can issue orders to \[?astra militarum transport\]? units from your army \[?excluding \[?titanic\]? units\) regardless of the distance to and from your unit['’]s \[?transport\]?\.?$/i, () => [{ k: 'orders.vox' }]);   // Vox-Relay
add(/^when doing so: it can move within \[?engagement range\]? of enemy models, but cannot end that move within \[?engagement range\]? of them\.?$/i, () => []);   // Untrammelled Ferocity (cubierto por unit.mtm models:true)
add(/^it can also move through sections of \[?terrain features\]? that are more than 4["”] in height, but if it does, after its unit has moved, roll one d6: on a 1, your unit is \[?battle-shocked\]?\.?$/i, () => [{ k: 'unit.mtmTall' }]);
add(/^if your unit is within \[?synapse range\]? of your army and not within \[?engagement range\]? of any enemy units, instead of making that \[?consolidation move\]?, it can make a \[?normal move\]? of up to 6["”]\.?$/i, () => [{ k: 'unit.flag', flag: 'consolNormal6', val: true }]);   // Overrun
add(/^select one \[?hyper-adaptation\]?\.?$/i, () => [{ k: 'ha.select' }]);   // Predatory Imperative
add(/^until the start of your next command phase, that hyper-adaptation is active for those selected units in addition to any other that may be active for your army\.?$/i, () => []);
add(/^you cannot select the same hyper-adaptation you selected at the start of the first \[?battle round\]?\.?$/i, () => []);
add(/^select one synaptic imperative, even if you have already selected that imperative this battle\.?$/i, () => [{ k: 'imp.select' }]);   // Imperative Dominance
add(/^until the start of your next command phase, that synaptic imperative is active for your unit instead of any other synaptic imperative that is active for your army\.?$/i, () => [{ k: 'imp.apply' }]);
add(/^that enemy unit must take a \[?battle-shock test\]? and, until the end of the phase, each time a model in that enemy unit makes an attack that targets your unit, subtract 1 from the \[?hit roll\]?\.?$/i, () => [{ k: 'sel.battleshock', mod: 0 }, { k: 'state', onSel: true, name: '−1 a impactar contra la unidad objetivo', dur: 'phase', ops: [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: -1, onlyVsSrc: true }] }]);   // Savage Roar
add(/^if that battle-shock test was failed, subtract 1 from the wound roll as well\.?$/i, () => [{ k: 'state', onSel: true, gate: 'bsFailed', name: '−1 a herir contra la unidad objetivo', dur: 'phase', ops: [{ k: 'atk.mod', scope: 'all', stat: 'to wound', n: -1, onlyVsSrc: true }] }]);
add(/^select one enemy unit that was selected as the target of one or more of your unit['’]s attacks\.?$/i, () => [{ k: 'sel.own' }]);   // Surprise Assault
add(/^if the battle-shock test was failed, add 1 to the wound roll as well\.?$/i, () => [{ k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, cond: {}, onlySel: true, needBsFailed: true }]);
add(/^until the end of the phase, each time a friendly \[?tyranids\]? model makes an attack that targets that enemy unit, if the attacking model['’]s unit is within 6["”] of your \[?synapse\]? unit, re-roll a hit roll of 1 and re-roll a wound roll of 1\.?$/i, () => [{ k: 'select', who: 'enemy', vis: true, within: 24 }, { k: 'sel.aura', kw: 'TYRANIDS', range: 6, ops: [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1 }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 1 }] }]);   // Irresistible Will
add(/^until the end of the phase, your unit can only be selected as the target of a ranged attack if the attacking model is within (\d+)["”] or, if your unit has the lone operative ability, if the attacking model is within (\d+)["”]\.?$/i, m => [{ k: 'def.rangeLimit', dist: +m[1], loneDist: +m[2] }]);   // Unseen Lurkers
add(/^your opponent can select new targets for the attacking unit['’]s attacks\.?$/i, () => []);   // (la reselección la aplica combat.resolveEntries)
add(/^until the end of the phase, for the purposes of setting up those selected units on the battlefield, treat the current battle round number as being one higher than it actually is\.?$/i, () => [{ k: 'unit.flag', flag: 'roundPlus1', val: true }]);   // Seeded Broods
add(/^remove the targeted units from the battlefield and place them into strategic reserves\.?$/i, () => [{ k: 'reserves' }]);   // Invisible Hunter
add(/^the targeted units must be more than 3["”] away from all enemy units\.?$/i, () => [{ k: 'note' }]);
add(/^until the end of the phase, friendly \[?tyranids\]? units within 6["”] of your unit can re-roll \[?charge rolls?\]?\.?$/i, () => [{ k: 'aura.rrCharge', kw: 'TYRANIDS', range: 6 }]);   // Swarming Assault
add(/^until the end of the phase, your unit is treated as containing fewer than five models for the purpose of the \[?blast\]? ability\.?$/i, () => [{ k: 'unit.flag', flag: 'blastFewer', val: true }]);   // Preservation Imperative
add(/^if your unit is a \[?([A-Z ]+?)\]? unit, each time a model in that unit makes a melee attack, a successful unmodified \[?hit roll\]? of (\d)\+ scores a critical hit as well\.?$/i, m => [{ k: 'atk.crit', scope: 'melee', what: 'hit', n: +m[2], cond: { selfKw: [m[1].trim().toUpperCase()] } }]);   // Secure Biomass
add(/^when making that surge move, you can re-roll the d6 to determine how far your unit moves, and your unit can end that move as close as possible to the closest objective marker \(instead of as close as possible to the closest enemy unit\)\.?$/i, () => [{ k: 'unit.flag', flag: 'surgeObjective', val: true }, { k: 'unit.flag', flag: 'surgeRR', val: true }]);   // Synaptic Goading
add(/^all other rules for making surge moves still apply\.?$/i, () => []);
add(/^your unit is eligible to shoot and declare a charge this turn\.?$/i, () => [{ k: 'unit.elig', do: 'shoot and declare a charge', after: 'fellback' }]);   // Override Instincts
add(/^until the end of the turn, while a friendly \[?tyranids\]? unit is within 9["”] of the selected unit, that unit is within synapse range of your army\.?$/i, () => [{ k: 'synapse.channel', range: 9 }]);   // Synaptic Channelling
add(/^select one friendly \[?(world eaters|blood legions)\]? unit within 6["”] of your unit\.?$/i, m => [{ k: 'pal.select', kw: m[1].toUpperCase(), within: 6 }]);   // Daemonic Fury, Daemontide
add(/^until the end of the turn, melee weapons equipped by models in your \[?world eaters\]? unit have the \[?lance\]? ability\.?$/i, () => [{ k: 'pal.apply', dur: 'turn', ops: [{ k: 'atk.abil', scope: 'melee', abil: 'LANCE' }] }]);
add(/^if the daemonic rage ability is active for your army, then until the end of the phase those melee weapons also have the \[?twin-linked\]? ability\.?$/i, () => [{ k: 'pal.apply', dur: 'phase', needs: 'Daemonic Rage', ops: [{ k: 'atk.abil', scope: 'melee', abil: 'TWIN-LINKED' }] }]);
add(/^until the end of the phase, models in your \[?world eaters\]? unit have a 5\+ invulnerable save\.?$/i, () => [{ k: 'pal.select', kw: 'WORLD EATERS', within: 6, fromTargets: true }, { k: 'pal.apply', dur: 'phase', ops: [{ k: 'unit.inv', x: 5 }] }]);   // Blessing Of Burning Blood
add(/^if the boon of blood ability is active for your army, then until the end of the phase, models in your \[?world eaters\]? unit have a 4\+ invulnerable save\.?$/i, () => [{ k: 'pal.apply', dur: 'phase', needs: 'Boon of Blood', ops: [{ k: 'unit.inv', x: 4 }] }]);
add(/^one destroyed \[?mounted\]? model, up to d3 destroyed \[?beast\]? models, or up to d6 destroyed \[?infantry\]? models are returned to that \[?blood legions\]? unit with their full wounds remaining\.?$/i, () => [{ k: 'pal.return' }]);   // Daemontide
add(/^this stratagem cannot be used to return destroyed \[?character\]? models to attached units\.?$/i, () => []);
add(/^you gain d3 ?\[?btp\]? and you can then spend one or more \[?btp\]? you have to activate one of the blood tithe abilities\.?$/i, () => [{ k: 'khorne.worthy' }]);   // A Worthy Skull
add(/^your unit['’]s ranged attacks \(excluding \[?devastating wounds\]? attacks\) have \[?(anti-[a-z\- ]+ \d\+)\]?\.?$/i, m => [{ k: 'atk.abil', scope: 'ranged', abil: m[1].toUpperCase(), cond: { noWAbil: 'DEVASTATING' } }]);
add(new RegExp(`^(?:until the end of the (?:phase|turn),? )?your unit's (ranged|melee) (?:attacks|weapons) have \\[?(${ABIL})\\]?\\.?$`, 'i'), m => [{ k: 'atk.abil', scope: sc(m[1]), abil: m[2].toUpperCase() }]);
add(new RegExp(`^(?:until the end of the (?:phase|turn),? )?(?:melee|ranged) weapons? .*?have the \\[?(${ABIL})\\]? ability\\.?$`, 'i'), m => null);
// --- mods de característica de los ataques propios ---
add(/^(?:until the end of the (?:phase|turn),? )?your unit's (ranged |melee )?attacks have:?\s*((?:[+-]\d+ (?:BS|WS|S|AP|A|D|to hit|to wound)\.? ?)+)$/i, m => [...m[2].matchAll(/([+-]\d+) (BS|WS|S|AP|A|D|to hit|to wound)/gi)].map(x => ({ k: 'atk.mod', scope: sc(m[1] || ''), stat: x[2].toLowerCase(), n: +x[1] })));
add(/^(?:until the end of the (?:phase|turn),? )?each time a model in your unit makes an attack, add (\d+) to the (Hit|Wound) roll\.?$/i, m => [{ k: 'atk.mod', scope: 'all', stat: m[2].toLowerCase() === 'hit' ? 'to hit' : 'to wound', n: +m[1] }]);
add(/^(?:until the end of the (?:phase|turn),? )?each time a model in your unit makes an attack, you can re-roll the (Hit|Wound|Damage) roll\.?$/i, m => [{ k: 'reroll', what: m[1].toLowerCase(), cond: 'all' }]);
add(/^(?:until the end of the (?:phase|turn),? )?each time a model in your unit makes an attack, you can re-roll a Hit roll of 1\.?$/i, m => [{ k: 'reroll', what: 'hit', cond: 'one' }]);
// --- defensivos: ataques contra tu unidad ---
add(/^(?:until the end of the (?:phase|turn),? )?each time an attack targets your unit, subtract (\d) from the (Hit|Wound) roll\.?$/i, m => [{ k: 'def.mod', stat: m[2].toLowerCase() === 'hit' ? 'to hit' : 'to wound', n: -m[1] }]);
add(/^(?:until [a-z ,'’]+?,? )?each time an attack targets your unit, worsen the Armour Penetration characteristic of that attack by (\d)\.?$/i, m => [{ k: 'def.ap', n: +m[1] }]);
add(/^attacks that target your unit have -(\d) AP(?: until .*)?\.?$/i, m => [{ k: 'def.ap', n: +m[1] }]);
add(/^(?:until the end of the (?:phase|turn),? )?each time an attack is allocated to a model in your unit, subtract (\d) from the Damage characteristic of that attack\.?$/i, m => [{ k: 'def.dmg', n: -m[1] }]);
add(/^your unit has \[?Feel No Pain (\d)\+\]?(?: against mortal wounds)?\.?$/i, m => [{ k: 'unit.fnp', x: +m[1], vs: /mortal/i.test(m[0]) ? 'mortal' : 'all' }]);
add(/^(?:until the end of the (?:phase|turn),? )?models in your unit have the \[?Feel No Pain (\d)\+\]? ability(?: against mortal wounds)?\.?$/i, m => [{ k: 'unit.fnp', x: +m[1], vs: /mortal/i.test(m[0]) ? 'mortal' : 'all' }]);
add(/^(?:until the end of the (?:phase|turn),? )?your unit has an? (\d)\+ invulnerable save\.?$/i, m => [{ k: 'unit.inv', x: +m[1] }]);
add(/^(?:until the end of the (?:phase|turn),? )?add (\d) to the attacks characteristic of your unit['’]s ([a-z0-9' \-]+?) weapons?\.?$/i, m => [{ k: 'wep.A', scope: 'all', n: +m[1], wname: m[2].replace(/s$/i, '') }]);
add(/^your unit has (?:an |the )?invulnerable save of (\d)\+(?: until .*)?\.?$/i, m => [{ k: 'unit.inv', x: +m[1] }]);
add(/^your unit has \+(\d) to charge rolls\.?$/i, m => [{ k: 'unit.chargeMod', n: +m[1] }]);
add(/^until the start of (?:the next|your next) command phase, add (\d) to the objective control characteristic of models in your unit\.?$/i, m => [{ k: 'unit.stat', stat: 'OC', n: +m[1] }]);
add(/^improve the attacks characteristic of rapid fire weapons equipped by models in (?:this|your) unit by (\d)\.?$/i, m => [{ k: 'wep.A', scope: 'ranged', has: 'RAPID FIRE', n: +m[1] }]);   // Hardened Killers (opción)
add(/^improve the ballistic skill characteristic of ranged weapons equipped by models in (?:this|your) unit by (\d)\.?$/i, m => [{ k: 'atk.mod', scope: 'ranged', stat: 'bs', n: +m[1] }]);
add(/^improve the save characteristic of models in (?:this|your) unit by (\d)\.?$/i, m => [{ k: 'unit.stat', stat: 'Sv', n: -(+m[1]) }]);   // Hardened Killers (opción)
add(/^your unit['’]s ranged attacks that target that enemy unit have \[?ignores cover\]?\.?$/i, () => [{ k: 'atk.abil', scope: 'ranged', abil: 'IGNORES COVER', onlySel: true }]);   // Defect Scrutiny
add(/^until the end of the phase, models in those units from your army have an? (\d)\+ invulnerable save\.?$/i, m => [{ k: 'unit.inv', x: +m[1] }]);   // Bulwark Imperative
add(/^until the end of the turn, double the objective control characteristic of models in your unit, but it must remain stationary this turn\.?$/i, () => [{ k: 'unit.stat', stat: 'OC', mul: 2 }, { k: 'unit.flag', flag: 'mustRemainStationary', val: true }]);   // Not One Backwards Step
add(/^your unit has \+(\d) OC(?: until .*)?\.?$/i, m => [{ k: 'unit.stat', stat: 'OC', n: +m[1] }]);
add(/^(?:until the end of the (?:phase|turn),? )?your unit has \+(\d) OC\.?$/i, m => [{ k: 'unit.stat', stat: 'OC', n: +m[1] }]);
// --- elegibilidad ---
add(/^until the end of the (?:phase|turn), your (?:unit|model) is eligible to (shoot|declare a charge|shoot and declare a charge) in a turn in which it (Advanced|Fell Back|Fell back|advanced)\.?$/i, m => [{ k: 'unit.elig', do: m[1].toLowerCase(), after: m[2].toLowerCase().replace('fell back', 'fellback') }]);
add(/^until the end of the (?:phase|turn), your unit is eligible to (shoot|declare a charge) and (shoot|declare a charge) in a turn in which it (Advanced|Fell Back|Fell back)\.?$/i, m => [{ k: 'unit.elig', do: m[1].toLowerCase() + '+' + m[2].toLowerCase(), after: m[3].toLowerCase().replace('fell back', 'fellback') }]);

// ===== familia 2: movimientos, reservas, habilidades, críticos, características =====
const NM = '(?:normal|Normal)';
add(/^your unit can make an? (normal|surge) move of(?: up to|:)?\s*(?:up to )?(D6\+\d|D6|D3\+\d|D3|\d+)"?\.?$/i, m => [{ k: 'move', type: m[1].toLowerCase(), dist: m[2].toUpperCase() }]);
add(/^until the end of the phase, models in your unit have the \[?stealth\]? ability and your unit can only be selected as the target of a ranged attack if the attacking model is within (\d+)"\.?$/i, m => [{ k: 'unit.abil', abil: 'STEALTH' }, { k: 'def.rangeLimit', dist: +m[1], kw: null }]);   // Cloak And Shadow (Aeldari)
add(/^if your unit is not within \[?engagement range\]? of one or more enemy units, you can remove it from the battlefield and place it into \[?strategic reserves\]?\.?$/i, () => [{ k: 'reserves', unengaged: true }]);   // Skyward Lunge (Harlequins)
add(/^until the end of the phase, your model['’]s ([a-z' \-]+?) ranged weapon has a range characteristic of (\d+)" and a damage characteristic of (\d+)\.?$/i, m => [{ k: 'wep.setStat', wname: m[1], range: +m[2], D: +m[3] }]);   // Doom Inescapable (Wailing Doom)
add(/^your unit can be set up more than (\d+)" horizontally from all enemy units \(instead of more than (\d+)"\)\.?$/i, m => [{ k: 'unit.ingressMinDist', n: +m[1] }]);   // Relic Teleportarium (Space Marines)
add(/^your unit is not eligible to declare a charge until the end of this turn\.?$/i, () => [{ k: 'unit.noChargeTurn' }]);
add(/^if that enemy unit was \[?unravelling\]? at the start of the phase, your friendly unit['’]s \[?reanimation protocols\]? activate\.?$/i, () => [{ k: 'reanimateIfUnravelled' }]);   // Mass Transmogrification (Necrons)
const inRangeOf = (game, who, key, t) => { const pl = game.players[who]; const os = !pl ? [] : key === 'acq' ? (pl.acquisition && pl.acquisition.all ? pl.acquisition.all() : [pl.acquisition && pl.acquisition.obj].filter(Boolean)) : [pl.trapObj].filter(Boolean); return !!(t && os.some(o => U.alive(t).some(x => require('./terrain').inRange(x, o, game.scenario)))); };
add(/^until the end of the phase, each time a model in your unit makes a ranged attack that targets an enemy unit within range of your acquisition objective marker, add 1 to the \[?wound roll\]?\.?$/i, () => [{ k: 'atk.mod', scope: 'ranged', stat: 'to wound', n: 1, cond: { fn: (g, att, m, tgt) => !!att && inRangeOf(g, att.owner, 'acq', tgt) } }]);   // Auto-Oracular Retrieval (AdMech)
add(/^until the end of the phase, each time a model in your unit makes a ranged attack that targets an enemy unit within range of your trap objective marker, add 1 to the \[?wound roll\]?\.?$/i, () => [{ k: 'trapSelect' }, { k: 'atk.mod', scope: 'ranged', stat: 'to wound', n: 1, cond: { fn: (g, att, m, tgt) => !!att && inRangeOf(g, att.owner, 'trap', tgt) } }]);   // A Tempting Trap (T'au)
add(/^until the end of the phase, each time a model in your unit makes a consolidation move, it can move up to (\d+)" instead of up to (\d+)", provided your unit ends that consolidation move within range of your acquisition objective marker\.?$/i, m => [{ k: 'unit.flag', flag: 'consolDist', val: +m[1] }, { k: 'unit.flag', flag: 'consolReqAcq', val: true }]);   // Priority Reclamation (AdMech)
add(/^at the end of the phase, set your model back up on the battlefield as close as possible to where it was destroyed and not within \[?engagement range\]? of any enemy units, with half of its starting number of wounds remaining\.?$/i, () => [{ k: 'reviveAtPhaseEnd', half: true }]);   // Staged Death (Harlequins)
add(/^until the end of the phase, when using your unit['’]s dance of death ability, you can select three of the abilities for your unit to gain, instead of one\.?$/i, () => [{ k: 'unit.flag', flag: 'danceThree', val: true }]);   // Fangs Of The Brood (Harlequins)
add(/^after that enemy unit has finished making its attacks, your unit can shoot as if it were your shooting phase, but when resolving those attacks, it can only target that enemy unit \(and only if it is an eligible target\)\.?$/i, () => [{ k: 'shootNow', after: true, onlyAttacker: true }]);   // Vaul's Vengeance (Aeldari)
add(/^(?:place your unit in|remove your unit from the battlefield and place it into) strategic reserves\.?$/i, m => [{ k: 'reserves' }]);
add(/^(?:until the end of the (?:phase|turn),? )?(?:your unit has|models in your unit have) (?:the )?\[?(Stealth|Fights First|Lone Operative|Deep Strike|Infiltrators|Scouts \d+"?|Hover|Fire Overwatch|Lethal Hits|Sustained Hits \d|Devastating Wounds|Precision)\]?(?: ability)?\.?$/i, m => [{ k: 'unit.abil', abil: m[1].toUpperCase() }]);
add(/^until the end of the (?:phase|turn), (?:your unit has|models in your unit have) the \[?(Stealth|Fights First|Lone Operative|Hover)\]? ability\.?$/i, m => [{ k: 'unit.abil', abil: m[1].toUpperCase() }]);
add(/^your unit has fights first and must be the next unit you select to fight\.?$/i, m => [{ k: 'unit.abil', abil: 'FIGHTS FIRST' }, { k: 'fight.next' }]);
add(/^until the end of the (?:phase|turn), each time a model in your unit makes an attack, an unmodified (Hit|Wound) roll of (\d)\+ scores a Critical (?:Hit|Wound)\.?$/i, m => [{ k: 'atk.crit', what: m[1].toLowerCase(), n: +m[2] }]);
add(/^until the end of the (?:phase|turn), add (\d) to the (Toughness|Leadership) characteristic of models in your unit\.?$/i, m => [{ k: 'unit.stat', stat: m[2][0] === 'T' ? 'T' : 'Ld', n: m[2][0] === 'T' ? +m[1] : -m[1] }]);
add(/^instead, until the end of the (?:phase|turn), add (\d)" to the Move characteristic of (?:models in )?your unit\.?$/i, m => [{ k: 'unit.stat', stat: 'M', n: +m[1] }]);
add(/^until the end of the (?:phase|turn), models in your unit(?:['’]s unit)? have an? (\d)\+ invulnerable save\.?$/i, m => [{ k: 'unit.inv', x: +m[1] }]);
add(/^until the end of the (?:phase|turn), add (\d) to the attacks characteristic of (melee|ranged) weapons equipped by (?:your unit|this model|models in your unit) and those weapons have the \[?([A-Z][A-Z\- ]*?)\]? ability\.?$/i, m => [{ k: 'wep.A', scope: m[2].toLowerCase(), n: +m[1] }, { k: 'atk.abil', scope: m[2].toLowerCase(), abil: m[3].toUpperCase() }]);
add(/^until the end of the (?:phase|turn), models in your unit have an? (\d)\+ invulnerable save\.?$/i, m => [{ k: 'unit.inv', x: +m[1] }]);
add(/^until the end of the (?:phase|turn), models in your unit have an? invulnerable save of (\d)\+\.?$/i, m => [{ k: 'unit.inv', x: +m[1] }]);
add(/^attacks that target your unit with a s greater than your unit's t have -(\d) to wound rolls\.?$/i, m => [{ k: 'def.mod', stat: 'to wound', n: -m[1], cond: 'S>T' }]);
add(/^until the end of the (?:phase|turn), each time an attack targets your unit, if the strength characteristic of that attack is greater than the toughness characteristic of your unit, subtract (\d) from the wound roll\.?$/i, m => [{ k: 'def.mod', stat: 'to wound', n: -m[1], cond: 'S>T' }]);
add(/^until the end of the (?:phase|turn), if your unit advances, do not make an advance roll for it\.?$/i, m => [{ k: 'unit.noAdvRoll' }]);
add(/^instead, until the end of the (?:phase|turn), add (\d)" to the move characteristic of models in your unit, or (\d)" instead if your unit is an? \[?([A-Z]+)\]? or \[?([A-Z]+)\]? unit\.?$/i, m => [{ k: 'unit.advBonus', n: +m[1], alt: { kw: [m[3].toUpperCase(), m[4].toUpperCase()], n: +m[2] } }]);
add(/^until the end of the (?:phase|turn), each time a model in your unit makes a move, it can move through terrain features\.?$/i, m => [{ k: 'unit.moveThrough' }]);
add(/^in addition, if your unit is an? \[?heavy transport\]?, when making this move, your unit can move through enemy models \(excluding \[?monsters?\]? and \[?vehicles?\]? ?\) and can move within \[?engagement range\]? of such models, but cannot end that move within \[?engagement range\]? of them, and any \[?desperate escape test\]? is automatically passed\.?$/i, () => [{ k: 'unit.mtm', types: ['normal', 'advance'], models: true, enemyOnly: true, excl: ['MONSTER', 'VEHICLE'], terrain: null, reqKw: 'HEAVY TRANSPORT', autoDesp: true, merge: true }]);   // Ceramite Sledgehammer (parte 2)
add(/^your unit can make a normal or fall back move before its deadly demise ability is resolved, and before any embarked units perform an emergency disembarkation\.?$/i, () => []);   // Machine Wrath (parte 1: la ejecuta la op de la parte 2)
add(/^when making this move, your unit can move through enemy models \(excluding \[?monsters?\]? and \[?vehicles?\]? ?\) and can move within \[?engagement range\]? of such models, but cannot end that move within \[?engagement range\]? of them, and any \[?desperate escape test\]? is automatically passed\.?$/i, () => [{ k: 'unit.mtm', types: ['normal', 'fallback'], models: true, enemyOnly: true, excl: ['MONSTER', 'VEHICLE'], terrain: null, autoDesp: true }, { k: 'move', type: 'normal', dist: 'M', revive: true }]);   // Machine Wrath (parte 2)
add(/^until the end of the phase, each time your unit makes a charge move, models in your unit can move through models \(when doing so, its models can move within \[?engagement range\]? of enemy models, but they can only end that move within \[?engagement range\]? of enemy models if those enemy models belong to a unit that your unit \[?declared a charge\]? against this turn\)\.?$/i, () => [{ k: 'unit.mtm', types: ['charge'], models: true, enemyOnly: true, excl: [], terrain: null }]);   // Focused Hatred (la carga ya solo termina en Engagement Range de los objetivos declarados)
add(/^until the end of the (?:phase|turn), each time your unit makes a (?:normal|advance|charge)(?:, advance)?(?: or charge)? move, it can move horizontally through terrain features\.?$/i, m => [{ k: 'unit.moveThrough' }]);
add(/^one model in your unit regains up to (D3) lost wounds\.?$/i, m => [{ k: 'heal', nExpr: m[1].toUpperCase() }]);
add(/^add (\d) to the objective control characteristic\.?$/i, m => [{ k: 'unit.stat', stat: 'OC', n: +m[1] }]);
add(/^(?:until the end of the (?:phase|turn),\s*)?improve the armour penetration characteristic of those weapons by 1\.?$/i, () => [{ k: 'atk.mod', scope: '$prev', stat: 'ap', n: 1 }]);
// --- lote estratagemas D
add(/^until the end of the phase, ranged weapons equipped by models in your unit have the \[?ignores cover\]? and \[?rapid fire 1\]? abilities, and until the end of the phase, improve the armour penetration characteristic of those weapons by 1\.?$/i, () => [{ k: 'atk.abil', scope: 'ranged', abil: 'IGNORES COVER' }, { k: 'atk.abil', scope: 'ranged', abil: 'RAPID FIRE 1' }, { k: 'atk.mod', scope: 'ranged', stat: 'ap', n: 1 }]);   // Outcast Ambush
// --- lote estratagemas C
add(/^until the end of the phase, each time an attack targets (?:your unit|a model in your unit), if the strength characteristic of that attack is greater ?than (?:the toughness characteristic of (?:your|that) unit|your unit['’]s toughness characteristic), subtract (\d) from the \[?wound roll\]?\.?$/i, m => [{ k: 'def.mod', stat: 'to wound', n: -m[1], cond: 'S>T' }]);   // Unmatched Fortitude, Lancebreaker, Flawless Construction, Unyielding Forms
add(/^until the end of the phase, each time an attack targets your unit, subtract 1 from the hit roll and subtract 1 from the wound roll\.?$/i, () => [{ k: 'def.mod', stat: 'to hit', n: -1 }, { k: 'def.mod', stat: 'to wound', n: -1 }]);   // Forewarned
// --- lote estratagemas B
add(/^until the end of the phase, each time a model in your unit makes an attack that targets an enemy unit within range of one or more objective markers, you can re-roll the \[?wound roll\]?\.?$/i, () => [{ k: 'atk.rr', what: 'wound', v: 'all', scope: 'all', cond: { tgtObj: true } }]);   // Warding Salvoes
add(/^until the end of the phase, each time a model in your unit makes an attack that targets an enemy unit, re-roll a \[?wound roll\]? of 1\. if one or more friendly \[?([a-z ]+?)\]? units are within (\d)" of that enemy unit, you can re-roll the wound roll instead\.?$/i, m => [{ k: 'atk.rr', what: 'wound', v: 1, scope: 'all' }, { k: 'atk.rr', what: 'wound', v: 'all', scope: 'all', cond: { friendNear: { dist: +m[2], kw: [m[1].toUpperCase()] } } }]);   // Hyperferocity
add(/^until the end of the phase, each time a model in your unit makes a ranged attack that targets a unit within (\d+)", improve the strength and armour penetration characteristics of that attack by 1\.?$/i, m => { const R = +m[1]; const cond = { fn: (g, att, mod, tg) => !!mod && U.alive(tg).some(tm => require('./geom').hdist(mod, tm) <= R + 1e-9) }; return [{ k: 'atk.mod', scope: 'ranged', stat: 's', n: 1, cond }, { k: 'atk.mod', scope: 'ranged', stat: 'ap', n: 1, cond }]; });   // Close-Quarters Barrage
// --- lote estratagemas A: repeticiones condicionadas por el estado del objetivo/atacante
add(/^until the end of the phase, each time a model in your unit makes an attack that targets a \[?monster\]? or \[?vehicle\]? unit, re-roll a \[?wound roll\]? of 1\. if the target unit is below its \[?starting strength\]?, you can re-roll the \[?wound roll\]? instead\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 1, cond: { kw: ['MONSTER', 'VEHICLE'] } }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 'all', cond: { kw: ['MONSTER', 'VEHICLE'], start: true } }]);   // Kill Shot
add(/^until the end of the phase, each time a model in your unit makes an attack that targets a unit that is below its \[?starting strength\]?, you can re-roll the \[?hit roll\]?\. if the target is below half-strength, you can re-roll the \[?wound roll\]? as well\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all', cond: { start: true } }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 'all', cond: { half: true } }]);   // Pick Them Off
add(/^until the end of the phase, each time a model in your unit makes a melee attack, you can re-roll the \[?hit roll\]? and, if your unit is below half-strength, you can re-roll the \[?wound roll\]? as well\.?$/i, () => [{ k: 'atk.rr', scope: 'melee', what: 'hit', v: 'all' }, { k: 'atk.rr', scope: 'melee', what: 'wound', v: 'all', cond: { fn: (g, att) => !!att && U.strengthState(att).belowHalf } }]);   // Righteous Vengeance
add(/^(?:until the end of the phase, )?each time (?:a model in )?your unit makes an attack that targets an enemy unit, re-roll a hit roll of 1 and, if (?:that|your) unit is within range of an objective marker you do not control, you can re-roll the hit roll instead\.?$/i, () => [{ k: 'atk.rr', what: 'hit', v: 1, scope: 'all' }, { k: 'atk.rr', what: 'hit', v: 'all', scope: 'all', cond: { tgtObjNotMine: true } }]);
add(/^(?:until the end of the phase, )?each time a model in your unit makes an attack, re-roll a hit roll of 1[.;] if the target of that attack is within range of an objective marker, you can re-roll the hit roll instead\.?$/i, () => [{ k: 'atk.rr', what: 'hit', v: 1, scope: 'all' }, { k: 'atk.rr', what: 'hit', v: 'all', scope: 'all', cond: { tgtObj: true } }]);
add(/^until the end of the phase, each time a model in your unit makes an attack that targets an enemy unit within range of an objective marker, you can re-roll the wound roll\.?$/i, () => [{ k: 'atk.rr', what: 'wound', v: 'all', scope: 'all', cond: { tgtObj: true } }]);
add(/^one model in your unit regains up to (\d) lost wounds\.?$/i, m => [{ k: 'heal', n: +m[1] }]);
// selección de unidad enemiga y consecuencias
const kwWords = s => ((s || '').replace(/[\[\]]/g, '').match(/[A-Z]{3,}/g) || []).filter(w => !/^(AND|OR|UNITS?|THE)$/.test(w)).map(w => w.replace(/S$/, ''));
add(/^select one enemy (?:\[?([A-Z][A-Z ]*?)\]? )?unit(?: \(excluding (.+?)\s*\))?(?: that is| that is not within engagement range of one or more units from your army and is)? ?(?:within (\d+)" ?(?:of and|and)? ?(visible)?(?: to your unit| to your \[?[A-Z]+\]? model)?|(engaged) with your unit)(?:: that unit must take a \[?battle-shock test\]?(?:, subtracting (\d) from the result)?)?\.?$/i, m => [{ k: 'select', who: 'enemy', within: m[3] ? +m[3] : null, vis: !!m[4], engaged: !!m[5], exclKw: kwWords(m[2]).length ? kwWords(m[2]) : undefined, reqKw: m[1] ? m[1].toUpperCase() : undefined, notEngaged: /not within engagement range/i.test(m[0]) || undefined }].concat(/must take a/i.test(m[0]) ? [{ k: 'sel.battleshock', mod: m[6] ? -m[6] : 0 }] : []));
add(/^select one (visible )?enemy unit(?: engaged with your unit)?(?: within (\d+)" of your unit)?\.?$/i, m => [{ k: 'select', who: 'enemy', visible: !!m[1], within: m[2] ? +m[2] : null, engaged: /engaged with your unit/i.test(m[0]) }]);
add(/^select one enemy unit \(excluding \[?monsters\]? and \[?vehicles\]? ?\) hit by (?:one or more of )?(?:those|these) attacks\.?$/i, () => [{ k: 'select', who: 'enemy', hitBy: true, exclKw: ['MONSTER', 'VEHICLE'] }]);
add(/^select one enemy unit hit by (?:one or more of )?(?:those|these) attacks\.?$/i, m => [{ k: 'select', who: 'enemy', hitBy: true }]);
add(/^that enemy unit is tethered until the start of your next command phase: while a unit is tethered, that unit has -(\d)"? m\.?$/i, m => [{ k: 'sel.moveMod', n: -m[1], dur: 'nextCommand' }]);
add(/^until the start of your next shooting phase, each time that enemy unit makes a normal, advance or fall back move, roll one d6 for each model in that unit: for each 1, that unit suffers 1 mortal wound \(to a maximum of 6 mortal wounds\)\.?$/i, () => [{ k: 'sel.moveMW', dur: 'nextShoot' }]);
add(/^until the end of the phase, (?:that enemy unit|models in that unit) cannot have the benefit of cover\.?$/i, () => [{ k: 'sel.noCover' }]);
add(/^after your unit has (?:shot|finished making its attacks|fought)(?: this phase)?, select one enemy unit hit by one or more of those attacks[;.]?(?: that enemy unit must take a battle-shock test\.?)?$/i, m => [{ k: 'select', who: 'enemy', hitBy: true }].concat(/battle-shock/i.test(m[0]) ? [{ k: 'sel.battleshock', mod: 0 }] : []));
add(/^that enemy unit must take a battle-shock test, subtracting (\d) from that test\.?$/i, m => [{ k: 'sel.battleshock', mod: -m[1] }]);
add(/^select one enemy unit hit by (?:one or more of )?those (?:ranged|melee) attacks\.?$/i, () => [{ k: 'select', who: 'enemy', hitBy: true }]);
add(/^your unit['’]s ranged attacks that target that enemy unit can re-roll hit rolls\.?$/i, () => [{ k: 'atk.rr', scope: 'ranged', what: 'hit', v: 'all', onlySel: true }]);
add(/^that enemy unit must take a battle-shock test\.?$/i, m => [{ k: 'sel.battleshock', mod: 0 }]);
add(/^that enemy unit makes a battle-shock (?:roll|test), with -(\d) to that battle-shock (?:roll|test)\.?$/i, m => [{ k: 'sel.battleshock', mod: -m[1] }]);
add(/^that enemy unit has -(\d) to charge rolls\.?$/i, m => [{ k: 'sel.chargeMod', n: -m[1] }]);
add(/^until the end of the phase, subtract (\d) from charge rolls made for that enemy unit\.?$/i, m => [{ k: 'sel.chargeMod', n: -m[1] }]);
add(/^that enemy unit must immediately take a battle-shock test(?:, and until the end of the phase, subtract (\d) from charge rolls made for that enemy unit)?\.?$/i, m => [{ k: 'sel.battleshock', mod: 0 }, ...(m[1] ? [{ k: 'sel.chargeMod', n: -m[1] }] : [])]);
add(/^when that enemy unit declares a charge, that enemy unit has -(\d) to charge rolls\.?$/i, m => [{ k: 'sel.chargeMod', n: -m[1] }]);
add(/^enemy units affected by this stratagem do not need to take any other battle-shock tests in the same phase\.?$/i, m => [{ k: 'note' }]);


// ---- movimientos libres con condiciones/alternativas ----
function parseMove(s) {
  s = s.replace(/^your unit can then make /i, 'your unit can make ');
  let t = s.replace(/^if your unit is (?:unengaged|not within engagement range of one or more enemy units),? (?:your unit|it) /i, m => 'COND_UNENGAGED ');
  const unengaged = /^COND_UNENGAGED/.test(t); t = t.replace(/^COND_UNENGAGED /, '');
  { const d = /^your unit can make an? (normal) move of up to (D6|\d+)"?,?\s*(?:or|ora)\s*(?:a normal move of )?up to (\d+)"? instead if it is under the effects of the (devastator|tactical|assault) doctrine\.?$/i.exec(t); if (d) return [{ k: 'move', type: 'normal', dist: d[2].toUpperCase(), unengaged, altDoctrine: { d: d[4].toLowerCase(), dist: d[3] } }]; }
  { const w = /^your unit can make an? normal move of up to (D6|\d+)"?,?\s*(?:or|ora)\s*(?:a )?normal move of up to (\d+)"? instead if it is wholly within (\d+)" of one or more friendly ([A-Z][A-Z' ’]+?) units\.?$/i.exec(t.replace(/\[|\]/g, '')); if (w) return [{ k: 'move', type: 'normal', dist: w[1].toUpperCase(), unengaged, alt: { dist: w[2], whollyNear: { d: +w[3], kw: w[4].toUpperCase().replace(/’/g, "'") } } }]; }
  let m = /^(?:your (?:unit|model|\[?[A-Z ]+\]? unit) )?can make an? (normal|surge) move(?: of up to|: up to| up to)? ?(D6|D3|\d+)?"?(\+\d)?(?:,? (?:or|ora) (?:a normal move of )?up to (D6|\d+)"? instead if it is an? \[?([A-Z ]+)\]?(?: or \[?([A-Z ]+)\]?)? unit)?(?:, but must end that move as close as possible to that enemy unit)?(?:,? and must end that move within range of an objective)?\.?$/i.exec(t);
  if (!m) return null;
  const op = { k: 'move', type: m[1].toLowerCase(), dist: m[2] ? m[2] + (m[3] || '') : (m[1].toLowerCase() === 'normal' ? 'M' : '6'), unengaged };   // «Normal move» sin distancia = hasta su característica de Movimiento
  if (m[4] && m[5]) op.alt = { kw: [m[5].toUpperCase(), m[6] && m[6].toUpperCase()].filter(Boolean), dist: m[4] };
  if (/as close as possible to that enemy unit/i.test(t)) op.towardSel = true;
  if (/within range of an objective/i.test(t)) op.endOnObjective = true;
  return [op];
}


// ---- ataques condicionales: "each time a model in your unit makes a [ranged|melee] attack [that targets X], <cláusulas>" ----
function parseCondAttack(s) {
  const t = s.replace(/^until (?:the end of the (?:phase|turn)|the start of your next command phase),? /i, '').replace(/\)\s+(you can)/i, '), $1');
  { const alt = /^each time an? (ranged |melee )?attack made by (?:a model in )?your unit targets (.+?), (.+)$/i.exec(t);   // «Each time a ranged attack made by this model targets X, <cláusulas>»
    if (alt) { const tg = targetCond(alt[2]); if (!tg) return null; const sc = alt[1] ? alt[1].trim().toLowerCase() : 'all'; const selOnly = !!tg.selected; if (selOnly) delete tg.selected; const o = parseCondRest(alt[3].trim().replace(/\.$/, ''), sc, tg); return o && selOnly ? o.map(op => Object.assign(op, { onlySel: true })) : o; } }
  const pre = /^each time (?:a model in )?your unit makes an? (ranged |melee )?attack(?: (that targets ))?/i.exec(t);
  if (!pre) return null;
  const scope = pre[1] ? pre[1].trim().toLowerCase() : 'all'; const body = t.slice(pre[0].length);
  const commas = []; for (let k = 0; k < body.length; k++) if (body[k] === ',') commas.push(k);
  if (!pre[2]) { if (body[0] !== ',') return null; const o = parseCondRest(body.slice(1).trim().replace(/\.$/, ''), scope, {}); return o; }
  for (const c of commas) { const tg = targetCond(body.slice(0, c)); if (!tg) continue; const selOnly = !!tg.selected; if (selOnly) delete tg.selected; const o = parseCondRest(body.slice(c + 1).trim().replace(/\.$/, ''), scope, tg); if (o) return selOnly ? o.map(op => Object.assign(op, { onlySel: true, _gen: true })) : o; }
  return null;
}
function condFromText(t) {
  t = t.trim().replace(/\.$/, ''); let x;
  if (/^(?:the target of that attack|the target unit) is within range of (?:one or more|an?) objective markers?$/i.test(t)) return { t: { obj: true } };
  if ((x = /^there are no other enemy units within (\d+)" of the unit targeted by that attack$/i.exec(t))) return { t: { isolated: +x[1] } };
  if ((x = /^there are no other friendly units within (\d+)" of your unit$/i.exec(t))) return { s: { noFriendNear: +x[1] } };
  if ((x = /^(?:it|your unit) disembarked from an? \[?(HEAVY )?TRANSPORT\]? this turn$/i.exec(t))) return { s: { disembarked: x[1] ? 'HEAVY' : true } };
  if ((x = /^that attack targets the closest eligible target within (\d+)"$/i.exec(t))) return { t: { closest: +x[1] } };
  return null;
}
function parseCondRest(rest0, scope, tgt) {
  { const m0 = /^if (.+?), (?!and )(.+)$/i.exec(rest0); if (m0) { const cf = condFromText(m0[1]); if (cf) { const o = parseCondRest(m0[2], scope, Object.assign({}, tgt, cf.t || {})); if (o && cf.s) o.forEach(op => { op.self = cf.s; }); return o; } } }
  const ops = []; let rest = rest0.replace(/ballistic skill and armour penetration/i, 'ballistic skill & armour penetration');
  let paren = null; { const pm = /^(.*?) \(if (.+?), (add \d to the (?:hit|wound) roll) as well\)$/i.exec(rest); if (pm) { const cf = condFromText(pm[2]); if (cf && cf.s) { rest = pm[1]; paren = { s: cf.s, rest: pm[3] }; } } }
  let self = null; let sm = /^(.*?)\.\s*[il]f your unit is (below half-strength|below its starting strength|below starting strength), (.+?) as well$/i.exec(rest) || /^(.*?),? and if your unit is (below half-strength|below its starting strength|below starting strength),? (.+?) as well$/i.exec(rest);
  if (sm) { rest = sm[1]; self = { cond: /half/i.test(sm[2]) ? 'half' : 'start', rest: sm[3] }; }
  for (const c of rest.split(/,? and |,\s*(?=you can|re-roll|add|improve)/i).map(x => x.trim()).filter(Boolean)) {
    let x;
    if ((x = /^(?:you can )?re-roll (?:a |the )?(hit|wound) roll(?: of (\d))?$/i.exec(c))) ops.push({ k: 'atk.rr', what: x[1].toLowerCase(), v: x[2] ? +x[2] : 'all' });
    else if ((x = /^you can re-roll the (hit|wound) roll$/i.exec(c))) ops.push({ k: 'atk.rr', what: x[1].toLowerCase(), v: 'all' });
    else if ((x = /^add (\d) to the (hit|wound) roll$/i.exec(c))) ops.push({ k: 'atk.mod', scope, stat: x[2].toLowerCase() === 'hit' ? 'to hit' : 'to wound', n: +x[1] });
    else if ((x = /^improve the armour penetration characteristic of that attack by (\d)$/i.exec(c))) ops.push({ k: 'atk.mod', scope, stat: 'ap', n: +x[1] });
    else if ((x = /^improve the strength characteristic of that attack by (\d)$/i.exec(c))) ops.push({ k: 'atk.mod', scope, stat: 's', n: +x[1] });
    else if ((x = /^improve the ballistic skill & armour penetration characteristics of that attack by (\d)$/i.exec(c))) { ops.push({ k: 'atk.mod', scope, stat: 'bs', n: +x[1] }, { k: 'atk.mod', scope, stat: 'ap', n: +x[1] }); }
    else if ((x = /^when making such an attack, if the attacking model is an? \[?([A-Z][A-Z\- ]*?)\]?, a successful unmodified \[?(hit|wound)\]? roll of (\d)\+ scores a critical (?:hit|wound)$/i.exec(c))) ops.push({ k: 'atk.crit', what: x[2].toLowerCase(), n: +x[3], selfKw: x[1].toUpperCase() });
    else if ((x = /^a successful unmodified (hit|wound) roll of (\d)\+ scores a critical (?:hit|wound)$/i.exec(c))) ops.push({ k: 'atk.crit', what: x[1].toLowerCase(), n: +x[2] });
    else if ((x = /^that attack has the \[?([A-Z\- ]+?)( \d)?\]? ability$/i.exec(c))) ops.push({ k: 'atk.abil', scope, abil: (x[1] + (x[2] || '')).toUpperCase() });
    else return null;
  }
  const out = ops.map(o => Object.assign(o, { scope, cond: tgt }));
  if (paren) { const x = /^add (\d) to the (hit|wound) roll$/i.exec(paren.rest); if (!x) return null; out.push({ k: 'atk.mod', scope, stat: x[2].toLowerCase() === 'hit' ? 'to hit' : 'to wound', n: +x[1], cond: tgt, self: paren.s }); }
  if (self) { const rr = /^you can re-roll the (hit|wound) roll$/i.exec(self.rest.trim()); if (rr) out.push({ k: 'atk.rr', what: rr[1].toLowerCase(), v: 'all', scope, cond: tgt, self: self.cond }); else { const x = /^add (\d) to the (hit|wound) roll$/i.exec(self.rest.trim()); if (!x) return null; out.push({ k: 'atk.mod', scope, stat: x[2].toLowerCase() === 'hit' ? 'to hit' : 'to wound', n: +x[1], cond: tgt, self: self.cond }); } }
  return out;
}
// «Your unit's [ranged|melee] attacks [that target X] have +N to hit rolls / +N S / +N AP»
function parseUnitAttacks(s) {
  const t = s.replace(/^until (?:the end of the (?:phase|turn)|the start of your next command phase),? /i, '').replace(/\.$/, '');
  const m = /^your unit[’']s (ranged |melee )?attacks(?: that target (.+?))? have \+(\d) (?:to (hit|wound) rolls?|(S|AP))$/i.exec(t); if (!m) return null;
  let tg = {}; if (m[2]) {
    let x2 = m[2].trim(); const ex = /^an? unit \(excluding ([A-Z\/ ]+?) units?\)$/.exec(x2);
    if (ex) tg = { notKw: ex[1].split('/').map(k => k.trim()) };
    else if ((x2 = /^an? unit within (\d+)"( of your unit)?$/i.exec(m[2].trim()))) tg = { within: +x2[1] };
    else if (/^an? unit not below half-strength$/i.test(m[2].trim())) tg = { notHalf: true };
    else { tg = targetCond(m[2]); if (!tg) return null; } }
  const scope = m[1] ? m[1].trim().toLowerCase() : 'all'; const stat = m[4] ? (m[4].toLowerCase() === 'hit' ? 'to hit' : 'to wound') : (m[5].toUpperCase() === 'S' ? 's' : 'ap');
  const op = { k: 'atk.mod', scope, stat, n: +m[3] }; if (Object.keys(tg).length) op.cond = tg; return [op];
}
function targetCond(s) {
  s = s.trim();
  if (/^a unit that is battle-shocked and\/or below half-strength$/i.test(s)) return { bs: true, half: true, or: true };
  if (/^that enemy unit$/i.test(s)) return { selected: true };   // la unidad enemiga elegida con la estratagema
  if (/^an? (?:enemy )?afflicted unit$/i.test(s)) return { afflicted: true };
  if (/^their spotted unit$/i.test(s)) return { spotted: true };
  if (/^your contract unit$/i.test(s)) return { contract: true };
  if (/^an? assailed unit$/i.test(s)) return { assailed: true };
  if (/^a unit that is below half-strength$/i.test(s)) return { half: true };
  if (/^a unit that is below its starting strength$/i.test(s)) return { start: true };
  if (/^a unit that is battle-shocked$/i.test(s)) return { bs: true };
  if (/^an enemy unit that is battle-shocked$/i.test(s)) return { bs: true };
  { const nk = /^an? \[?([A-Z]+)\]?(?: or \[?([A-Z]+)\]?)?$/.exec(s); if (nk && !/^(?:UNIT|ENEMY)$/.test(nk[1])) return { kw: [nk[1], nk[2]].filter(Boolean) }; }
  if (/^an? (?:enemy )?unit that can fly$/i.test(s)) return { kw: ['FLY'] };
  if (/^an? (?:enemy )?unit that cannot fly$/i.test(s)) return { notKw: ['FLY'] };
  { const nk2 = /^an? (?:enemy )?\[?([A-Z][A-Z\-]*(?: [A-Z][A-Z\-]*)*)\]?(?: or \[?([A-Z][A-Z\-]*(?: [A-Z][A-Z\-]*)*)\]?)? units?$/.exec(s); if (nk2 && !/^(?:UNIT|ENEMY)$/.test(nk2[1])) return { kw: [nk2[1], nk2[2]].filter(Boolean) }; }
  if (/^(?:an enemy unit|a unit)$/i.test(s)) return {};
  { const cl = /^the closest eligible target within (\d+)"$/i.exec(s); if (cl) return { closest: +cl[1] }; const wn = /^an? (?:enemy )?unit within (\d+)"$/i.exec(s); if (wn) return { within: +wn[1] }; }
  { const fx = /^an enemy unit that is more than (\d+)"\s*away$/i.exec(s); if (fx) return { far: +fx[1] }; }
  { const ex = /^an enemy unit \(excluding \[?([A-Z ]+?)\]?(?: and \[?([A-Z ]+?)\]?)?\s*\)$/i.exec(s); if (ex) return { notKw: [ex[1], ex[2]].filter(Boolean).map(k => k.toUpperCase().replace(/S$/, '')) }; }
  if (/^a unit within range of an objective marker$/i.test(s)) return { obj: true };
  { const ek = /^an enemy unit that is within \[?engagement range\]? of one or more \[?([A-Z ]+?)\]? units from your army$/i.exec(s); if (ek) return { engKw: ek[1].toUpperCase().split(' ') }; }
  { const wo = /^an? (?:enemy )?unit within (\d+)"\s+that is also within range of an objective marker$/i.exec(s); if (wo) return { within: +wo[1], obj: true }; }
  let x = /^an? \[?([A-Z ]+?)\]?(?:, \[?([A-Z ]+?)\]?)?(?:,? or \[?([A-Z ]+?)\]?)? unit$/.exec(s);
  if (x) return { kw: [x[1], x[2], x[3]].filter(Boolean) };
  x = /^a visible (MONSTER)(?: or \[?([A-Z ]+)\]?)? unit$/.exec(s); if (x) return { kw: [x[1], x[2]].filter(Boolean) };
  { const ci = /^an? ([A-Za-z\-]+(?:(?:\/| or )[A-Za-z\-]+)*) units?$/.exec(s); if (ci && !/^(?:enemy|unit)$/i.test(ci[1])) return { kw: ci[1].split(/\/| or /).map(k => k.trim().toUpperCase()) }; }   // «a Character unit», «a Monster or Vehicle unit», «a MONSTER/VEHICLE unit»
  { const cm = /^the closest eligible ([A-Za-z\-]+(?:(?:\/| or )[A-Za-z\-]+)*) units?$/.exec(s); if (cm) return { closest: 9999, kw: cm[1].split(/\/| or /).map(k => k.trim().toUpperCase()) }; }
  return null;
}
function blNear(game, u) { if (!u) return false; const G = require('./geom'), U0 = require('./unit'); if (U0.unitKeywords(u).has('BATTLELINE')) return true; return game.units.some(f => f !== u && f.owner === u.owner && f.location === 'battlefield' && U0.alive(f).length && U0.unitKeywords(f).has('BATTLELINE') && U0.unitKeywords(f).has('ADEPTUS MECHANICUS') && U0.alive(f).some(fm => U0.alive(u).some(um => G.hdist(um, fm) <= 6 + 1e-9))); }
function condOk(game, c, target, model, w, attacker) {
  if (!c || !Object.keys(c).length) return true;
  if (c.oath && !(game.oathTarget && attacker && game.oathTarget[attacker.owner] === target)) return false;
  if (c.afflicted && !target._affl) return false;
  if (c.spotted && !target._spotted) return false;
  if (c.contract && !target._contract) return false;
  if (c.assailed && !target._assailed) return false;
  if (c.unitIs && target !== c.unitIs) return false;
  if (c.minModels != null && U.alive(target).length < c.minModels) return false;
  if (c.zoneT && !(game.unitWithin && game.areaPred && game.unitWithin(U.alive(target), game.areaPred('zone', target.owner)))) return false;
  if (c.baFn && !c.baFn(game, target, model, w, attacker)) return false;   // condición programática (Breach and Clear)
  if (c.synapseSelf && !(game.synapseRange && attacker && game.synapseRange(attacker))) return false;
  if (c.blNearSelf && !blNear(game, attacker)) return false;
  if (c.wAbil && !(w && require('./weapons').has(w, c.wAbil).length)) return false;
  if (c.wName && !(w && String(w.name || '').toLowerCase().includes(c.wName))) return false;
  if (c.noWName && w && String(w.name || '').toLowerCase().includes(c.noWName)) return false;
  if (c.noWAbil && w && require('./weapons').has(w, c.noWAbil).length) return false;
  if (c.tgtTHigher && !(model && model.prof && U.alive(target).some(t => (t.prof.T || 0) > (model.prof.T || 0)))) return false;
  if (c.tgtPsyOrShocked && !(U.unitKeywords(target).has('PSYKER') || target.battleShocked)) return false;
  if (c.embKw && !(attacker && (attacker.embarked || []).some(e => U.unitKeywords(e).has(c.embKw)))) return false;
  if (c.embarkedSelf && !(attacker && (attacker.embarked || []).length)) return false;
  if (c.notWep && w && c.notWep.test(String(w.name || ''))) return false;
  if (c.tgtObjNotMine && !(attacker && (game.scenario.objectives || []).some(o => o.controller !== attacker.owner && U.alive(target).some(m => T.inRange(m, o, game.scenario))))) return false;
  if (c.selfObjMine && !(attacker && (game.scenario.objectives || []).some(o => o.controller === attacker.owner && U.alive(attacker).some(m => T.inRange(m, o, game.scenario))))) return false;
  if (c.tgtWarlord && !(U.alive(target).some(x => x.warlord || U.modelKw(x).includes('WARLORD')) || target.warlord || (game.players && game.players[target.owner] && game.players[target.owner].warlordUnit === target))) return false;
  if (c.tgtObj && !(game.inObjectiveRange && game.inObjectiveRange(target))) return false;
  if (c.lootEither) { const lo = game._loot && attacker && game._loot[attacker.owner]; if (!(lo && ((U.alive(attacker).some(m => T.inRange(m, lo, game.scenario))) || U.alive(target).some(m => T.inRange(m, lo, game.scenario))))) return false; }
  if (c.lootTgt) { const lo = game._loot && attacker && game._loot[attacker.owner]; if (!(lo && U.alive(target).some(m => T.inRange(m, lo, game.scenario)))) return false; }
  if (c.objEither && !(game.inObjectiveRange && ((attacker && game.inObjectiveRange(attacker)) || game.inObjectiveRange(target)))) return false;
  if (c.vis && model && game.env && !U.alive(target).some(tt => T.visible(model, tt, game.env()))) return false;
  if (c.within != null) { if (!model) return false; const G = require('./geom'); if (!U.alive(target).some(t => G.hdist(model, t) <= c.within + 1e-9)) return false; }
  if (c.far != null) { if (!model) return false; const G = require('./geom'); if (U.alive(target).some(t => G.hdist(model, t) <= c.far + 1e-9)) return false; }
  const st = U.strengthState(target), tests = [];
  if (c.bs) tests.push(!!target.battleShocked); if (c.half) tests.push(st.belowHalf); if (c.start) tests.push(st.belowStart);
  if (c.notHalf && st.belowHalf) return false;
  if (c.or) return tests.some(Boolean); if (tests.length && !tests.every(Boolean)) return false;
  if (c.obj && !(game.inObjectiveRange && game.inObjectiveRange(target))) return false;
  if (c.kw) { const uk = U.unitKeywords(target); if (!c.kw.some(k => uk.has(k))) return false; }
  if (c.isolated != null) { const G = require('./geom'); if (game.units.some(e => e !== target && e.owner === target.owner && e.location === 'battlefield' && U.alive(e).some(em => U.alive(target).some(tm => G.hdist(em, tm) <= c.isolated + 1e-9)))) return false; }
  if (c.closest != null) { if (!model) return false; const G = require('./geom'); const dist = u2 => Math.min(...U.alive(u2).map(t => G.hdist(model, t))); const dt = dist(target); if (dt > c.closest + 1e-9) return false; if (game.units.some(e => e !== target && e.owner === target.owner && e.location === 'battlefield' && U.alive(e).length && dist(e) < dt - 1e-9 && !(attacker && w && game.targetError && game.targetError(attacker, model, w, e, { kind: /^melee$/i.test(String(w.range)) ? 'fight' : 'normal' })))) return false; }
  if (c.engKw) { if (!game.engagedWith(target).some(e => { const uk = U.unitKeywords(e); return c.engKw.every(k => uk.has(k)); })) return false; }
  if (c.charged && !(game.tf && attacker && game.tf(attacker).charged)) return false;
  if (c.notKw) { const uk = U.unitKeywords(target); if (c.notKw.some(k => uk.has(k))) return false; }
  if (c.fn && !c.fn(game, attacker, model, target, w)) return false;
  if (c.tgtMin && U.alive(target).length < c.tgtMin) return false;
  if (c.tflag) { const want = c.tflagVal === 'self' ? (attacker && attacker.owner) : c.tflagVal; if (!target.flags || target.flags[c.tflag] === undefined || (want !== undefined && target.flags[c.tflag] !== want)) return false; }
  if (c.modelKw) { if (!model || !attacker) return false; const comps = attacker.components || [], cc = comps.find(x => x.unit && x.unit.models && x.unit.models.includes(model)), su = cc ? cc.unit : attacker, mk = new Set([...U.unitKeywords(su), ...U.modelKw(model)]); if (!c.modelKw.every(k => mk.has(k))) return false; }   // «un modelo [CHARACTER]» (la unidad o el líder adjunto al que pertenece)
  if (c.selfKw) { if (!attacker) return false; const ak = U.unitKeywords(attacker); if (!c.selfKw.every(k => ak.has(k))) return false; }
  if (c.friendNear) { const G = require('./geom'); if (!game.units.some(f => f !== target && f.owner !== target.owner && f.location === 'battlefield' && U.alive(f).length && c.friendNear.kw.some(k => U.unitKeywords(f).has(k)) && U.alive(f).some(fm => U.alive(target).some(tm => G.hdist(fm, tm) <= c.friendNear.dist + 1e-9)))) return false; }
  if (c.halfRange) { if (!model || !w || !w.range) return false; const G = require('./geom'); if (!U.alive(target).some(t => G.hdist(model, t) <= w.range / 2 + 1e-9)) return false; }
  return true;
}


add(/^your unit['’]s attacks have: \[?(sustained hits \d|lethal hits)(?::| against) (non-)?monster\/vehicle\]?\.?$/i, m => [{ k: 'atk.abil', scope: 'all', abil: m[1].toUpperCase(), cond: m[2] ? { notKw: ['MONSTER', 'VEHICLE'] } : { kw: ['MONSTER', 'VEHICLE'] } }]);
add(/^\[?(sustained hits \d|lethal hits): (non-)?monster\/vehicle\]?\.?$/i, m => [{ k: 'atk.abil', scope: 'all', abil: m[1].toUpperCase(), cond: m[2] ? { notKw: ['MONSTER', 'VEHICLE'] } : { kw: ['MONSTER', 'VEHICLE'] } }]);
// ===== 11e: forma genérica «ataques [que apunten a un [no-]KW] tienen [HABILIDAD[: [no-]KW/KW]]» =====
add(/^(?:until the end of the (?:phase|turn), )?your unit['’]s (ranged |melee )?attacks(?: that target an? (non-)?\[?(?!battle-shocked)([A-Z][A-Z\/ -]*?)\]? units?,?)? have:? ?\[?(lethal hits|sustained hits \d|devastating wounds|ignores cover|precision|anti-[a-z]+ \d\+|assault|heavy|torrent|twin-linked|lance|blast|melta \d|rapid fire \d|hazardous)(?::\s*(non-)?([A-Za-z]+(?:\/[A-Za-z]+)*))?\]?\.?$/i, m => {
  let cond = null;
  if (m[3]) { const kws = m[3].toUpperCase().split(/\s*\/\s*/).map(x => x.trim()); cond = m[2] ? { notKw: kws } : { kw: kws }; }
  else if (m[6]) { const l = m[6].toUpperCase().split('/'); cond = m[5] ? { notKw: l } : { kw: l }; }
  const op = { k: 'atk.abil', scope: (m[1] || 'all').trim().toLowerCase(), abil: m[4].toUpperCase() }; if (cond) op.cond = cond; return [op];
});
add(/^(?:until the end of the (?:phase|turn), )?your unit['’]s (melee |ranged )?attacks can ignore modifiers to hit rolls and wound rolls\.?$/i, m => [{ k: 'atk.ignoreMods', scope: (m[1] || 'all').trim().toLowerCase(), hit: true, wound: true }]);
add(/^your unit['’]s ranged attacks that target an enemy unit within (\d+)" of your unit have \+1 (?:S|strength)\.?$/i, m => [{ k: 'atk.mod', scope: 'ranged', stat: 's', n: 1, cond: { within: +m[1] } }]);
// ===== 11e: reglas simples =====
add(/^(?:until the end of the (?:phase|turn), )?your unit has \[?feel no pain (\d)\+\]? against \[?psychic\]? attacks\.?$/i, m => [{ k: 'unit.fnp', x: +m[1], vs: 'psychic' }]);
add(/^you can re-roll battle-shock tests for your unit\.?$/i, () => [{ k: 'unit.flag', flag: 'rrLeadership', val: true }]);
// ===== familia 3 =====
add(/^your unit has \[?feel no pain (\d)\+\]?( against \[?mortal wounds\]?)?\.?$/i, m => [{ k: 'unit.fnp', x: +m[1], vs: m[2] ? 'mortal' : 'all' }]);
add(/^(?:until the end of the (?:phase|turn),? )?(?:models in )?your unit (?:has|have) (?:the )?\[?feel no pain (\d)\+\]?(?: ability)?( against \[?mortal wounds\]?)?\.?$/i, m => [{ k: 'unit.fnp', x: +m[1], vs: m[2] ? 'mortal' : 'all' }]);
add(/^your unit has \+(\d) sv against ranged attacks\.?$/i, m => [{ k: 'unit.flag', flag: 'svRangedBonus', val: +m[1] }]);
add(/^your unit has \[?(stealth|mobile|fights first|lone operative)\]?\.?$/i, m => [{ k: 'unit.abil', abil: m[1].toUpperCase() }]);
add(/^(?:until the end of the (?:phase|turn),? )?your unit is eligible to shoot in ?a turn in which it (fell back|advanced)\.?$/i, m => [{ k: 'unit.elig', do: 'shoot', after: m[1].toLowerCase() === 'fell back' ? 'fellback' : 'advanced' }]);
add(/^(?:until the end of the (?:phase|turn),? )?your unit is eligible to shoot and declare a charge in ?a turn in which it (fell back|advanced)\.?$/i, m => [{ k: 'unit.elig', do: 'shoot', after: m[1].toLowerCase() === 'fell back' ? 'fellback' : 'advanced' }, { k: 'unit.elig', do: 'declare a charge', after: m[1].toLowerCase() === 'fell back' ? 'fellback' : 'advanced' }]);
add(/^(?:until the end of the (?:phase|turn),? )?your unit is eligible to (?:either )?shoot or declare a charge in ?a turn in which it (fell back|advanced)\.?$/i, m => [{ k: 'unit.elig', do: 'shoot+declare a charge', after: m[1].toLowerCase() === 'fell back' ? 'fellback' : 'advanced', either: true }]);
add(/^if your unit is wholly within your army['’]s \[?flow of magic\]? when it is targeted with this stratagem, then until the end of the turn, your unit is eligible to shoot and declare a charge in a turn in which it fell back\.?$/i, () => [{ k: 'unit.elig', do: 'shoot and declare a charge', after: 'fellback', needFlow: true }]);
add(/^(?:until the end of the (?:phase|turn),? )?each time a model in your unit is destroyed, if that model has not fought this phase, do not remove it from play\.?$/i, m => [{ k: 'fightOnDeath', roll: 0 }]);
add(/^on an? (\d)\+, do not remove the destroyed model from play; it can fight after the attacking unit has finished making its attacks, and is then removed from play\.?$/i, m => [{ k: 'fightOnDeath', roll: +m[1] }]);
// variantes de 'fightOnDeath': tirada con modificador condicionado a palabra clave / comparación con la ronda
const FOD_PRE = String.raw`(?:until the end of the (?:phase|turn),? )?each time a model in your unit is destroyed, if that model has not fought this phase, roll one d6`;
const FOD_MOD = String.raw`(?:, (adding|subtracting) (\d) (?:to|from) the result if (?:it|that model|your unit) (?:is an? |has the )?\[?([A-Z][A-Z\- ]*?)\]?(?: unit| model| keyword)?)?`;
const FOD_TAIL = String.raw`(?:(?:: |\.? )on an? (\d)\+,? do not remove (?:it|the destroyed model) from play(?:(?:;|\.) (?:it|the destroyed model) can fight after the attacking (?:model's )?unit has finished making its attacks(?: \(when doing so, [^)]*1 wound remaining\))?, and is then removed from play)?)?`;
add(new RegExp('^' + FOD_PRE + FOD_MOD + FOD_TAIL + '\\.?$', 'i'), m => {
  if (m[4] === undefined && !/:|\.$/.test(m[0])) return null;
  const ops = []; if (m[1]) ops.push({ k: 'fodMod', n: (/sub/i.test(m[1]) ? -1 : 1) * +m[2], kw: m[3].toUpperCase() });
  if (m[4]) ops.push({ k: 'fightOnDeath', roll: +m[4] }); else ops.push({ k: 'fodRoll' });
  return ops; });
add(/^each time a model in your unit is destroyed, if that model has not fought this phase, roll one d6: if the result is greater than the current \[?battle round\]? number, do not remove the destroyed model from play; it can fight after the attacking unit has finished making its attacks, and is then removed from play\.?$/i, m => [{ k: 'fightOnDeath', roll: 0, vsRound: true }]);
add(/^until the end of the phase, each time a model in your unit is destroyed, if that model has not fought this phase, roll one d6\. if the result is greater than the current \[?battle round\]? number, do not remove the destroyed model from play; it can fight after the attacking unit has finished making its attacks, and is then removed from play\.?$/i, m => [{ k: 'fightOnDeath', roll: 0, vsRound: true }]);
add(/^until the end of the phase, each time a model in your unit is destroyed, if that model has not shot or fought this phase, roll one d6\. on an? (\d)\+, do not remove the destroyed model from play; it can shoot or fight after the attacking unit has finished making its attacks, and is then removed from play\.?$/i, m => [{ k: 'fightOnDeath', roll: +m[1], shoot: true }]);
add(/^on an? (\d)\+, do not remove it from play; the destroyed model can fight after the attacking unit has finished making its attacks \(when doing so, [^)]*1 wound remaining\), and is then removed from play\.?$/i, m => [{ k: 'fightOnDeath', roll: +m[1] }]);
add(/^on an? (\d)\+, do not remove it from play; the destroyed model can fight after the attacking unit has finished making its attacks, and is then removed from play\.?$/i, m => [{ k: 'fightOnDeath', roll: +m[1] }]);
add(/^if the result is greater than the current \[?battle round\]? number, do not remove the destroyed model from play; it can fight after the attacking unit has finished making its attacks, and is then removed from play\.?$/i, m => [{ k: 'fightOnDeath', roll: 0, vsRound: true }]);
add(/^(?:the |that )?destroyed model can fight after the attacking (?:model's )?unit has finished making its attacks \(when doing so, [^)]*1 wound remaining\), and is then removed from play\.?$/i, m => [{ k: 'note' }]);
add(/^(?:the |that )destroyed model can fight after the attacking (?:model's )?unit has finished making its attacks, and is then removed from play\.?$/i, m => [{ k: 'note' }]);
add(/^when a model in your unit is \[?destroyed\]?, if your unit has not been \[?selected to fight\]? this phase, roll one d6, with \+(\d) to that roll if the \[?(devastator|tactical|assault) doctrine\]? is active for your unit: on an? (\d)\+, do not remove that model from the battlefield\.?$/i, m => [{ k: 'unit.lingerOnDeath', need: +m[3], bonus: +m[1], doctrine: m[2].toLowerCase() }]);
add(/^when your unit has fought, or at the end of the phase \(whichever comes first\), that model is removed from the battlefield\.?$/i, m => [{ k: 'note' }]);
add(/^(?:until the end of the (?:phase|turn),? )?each time a model in your unit makes a (?:pile-in|consolidation|pile-in or consolidation) move, it can move up to (\d)" instead of up to (\d)"\.?$/i, m => [{ k: 'unit.pileDist', n: +m[1] }]);
add(/^(?:until the end of the (?:phase|turn),? )?each time a model in your unit makes a pile-in or consolidation move, it can move up to (\d)" instead of up to (\d)"\.?$/i, m => [{ k: 'unit.pileDist', n: +m[1] }]);


add(/^until the end of the phase, each time a model in your unit makes a ranged attack that targets an Afflicted unit, you can re-roll the Hit roll and you can re-roll the Wound roll\.?$/i, () => [{ k: 'atk.rr', scope: 'ranged', what: 'hit', v: 'all', cond: { afflicted: true } }, { k: 'atk.rr', scope: 'ranged', what: 'wound', v: 'all', cond: { afflicted: true } }]);
add(/^until the end of the phase, each time a model in your unit makes an attack that targets your Contract unit, an unmodified Hit roll of 5\+ scores a Critical Hit\.?$/i, () => [{ k: 'atk.crit', what: 'hit', n: 5, cond: { contract: true } }]);
// ===== familia 4: objetivos =====
add(/^select one objective marker (?:that )?(?:you control )?(?:that )?(?:your (?:unit|\[?transport\]?) is within range of)?(?: ?that you control)?\.?$/i, m => [{ k: 'selectObj', mine: /you control/i.test(m[0]), near: /within range of/i.test(m[0]) }]);
// selección de objetivo con varias condiciones (frases consecutivas): filtro diferido hasta 'obj.secure'
add(/^select one objective:? that no enemy units(?: \(excluding \[?([A-Z ]+?)\]? units\))? are within range of\.?$/i, m => [{ k: 'objFilter', noEnemy: true, exclKw: m[1] ? m[1].toUpperCase() : null }]);
add(/^that your unit was \[?controlling\]? at the end of the previous phase\.?$/i, m => [{ k: 'objFilter', wasControlling: true }]);
add(/^select one of those objective markers\.?$/i, m => [{ k: 'selectObj', mine: false, near: false, fromCtx: true }]);
add(/^that objective marker is mutated, and remains under your control until your opponent['’]s level of control over that objective marker is greater than yours at the end of a phase\.?$/i, () => [{ k: 'obj.secure' }, { k: 'obj.mutate' }]);
add(/^while an objective marker is mutated and under your control, each time an enemy unit ends a \[?normal\]?, \[?advance\]?, \[?fall back\]? or \[?charge move\]? within range of that objective marker, roll one d6: on a 4\+, that enemy unit suffers d3 \[?mortal wounds\]?\.?$/i, () => [{ k: 'noop' }]);
add(/^(?:that objective marker (?:is mutated, and )?)?remains under your control until your opponent['’]s level of control over that objective marker is greater than yours at the end of a phase\.?$/i, m => [{ k: 'obj.secure' }]);
add(/^that objective (?:marker )?is secured\.?$/i, m => [{ k: 'obj.secure' }]);


// ===== familia 5: elección de habilidad =====
add(/^until the end of the phase, weapons equipped by models in your unit have this ability in a turn in which they disembarked from an? \[?([A-Z ]+?)\]? or while targeting an enemy unit within (\d+)"\.?$/i, m => { const kw = m[1].toUpperCase(), d = +m[2]; return [{ k: 'atk.abil', scope: 'all', abil: '$SEL', cond: { fn: (g, att, model, tg) => { const f = g.tf(att); return (f.disembarked && (f.disembarkedKw || []).includes(kw)) || (!!model && !!tg && U.alive(tg).some(tm => require('./geom').hdist(model, tm) <= d + 1e-9)); } } }]; });   // Auto-sense Coordination (Orbital Assault Force)
add(/^if your unit is within range of your vowed objective marker, you can re-roll the wound roll instead\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 'all', cond: { fn: (g, att) => { const ob = g.vowedObj && g.vowedObj[att.owner]; return !!ob && U.alive(att).some(m => require('./terrain').inRange(m, ob, g.scenario)); } } }]);   // Martial Mastery (Inner Circle Task Force)
add(/^declare a charge with your unit: when making the charge roll, if the result is greater than 6 \(after modifiers\), change it to 6\.?$/i, () => [{ k: 'chargeNow', within: 6, cap6: true }]);   // Selfless Service (Emissaries Imperatus)
add(/^when selecting charge targets, you can select any enemy units that are within 6" of your unit and within the maximum distance\.?$/i, () => []);
add(/^it will arrive back on the battlefield in the reinforcements step of your next movement phase using the deep strike ability\.?$/i, () => [{ k: 'reserves.arrive', must: true, ds: true }]);   // Orbital Teleportarium (1st Company Task Force)
add(/^if your unit has kill team, your unit has deep strike until the end of your next movement phase\.?$/i, () => [{ k: 'reserves.arrive', must: false, ds: true, needKw: 'KILL TEAM' }]);   // Site-to-Site Teleportation (Black Spear Task Force)
add(/^if your unit is wholly within your army.s flow of magic, your unit has -(\d)"? detection range\.?$/i, m => [{ k: 'unit.detection', n: -m[1], needFlow: true }]);   // Kaleidoscopic Tempest (Thousand Sons)
add(/^that enemy unit makes a battle-shock roll, with -1 to that battle-shock roll if that enemy unit is at or below half-strength\.?$/i, () => [{ k: 'sel.battleshock', mod: 0, halfMod: -1 }]);   // Chilling Howl (Legends of Saga and Song)
add(/^when doing so, if your unit has the ([a-z ]+?) or ([a-z ]+?) keyword, subtract 1 from the result\.?$/i, m => [{ k: 'bs.modKw', kw: [m[1].toUpperCase(), m[2].toUpperCase()], n: -1 }]);   // Overpowering Exaction (Lions Blade)
add(/^when doing so, subtract 1 from that test and, if that test is failed, until the start of your next turn, that enemy unit is suppressed\.?$/i, () => [{ k: 'bs.modKw', kw: null, n: -1 }, { k: 'state', name: 'suprimida (−1 a impactar)', dur: 'nextCommand', onSel: true, gate: 'bsFailed', ops: [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: -1 }] }]);   // Suppression Strafing (Orbital Assault Force)
add(/^while a unit is suppressed, each time a model in that unit makes an attack, subtract 1 from the hit roll\.?$/i, () => []);
add(/^in addition, if one or more adeptus astartes units from your army are currently battle-shocked, until the end of the phase, each time a model in your unit makes an attack, a successful unmodified hit roll of 5\+ scores a critical hit\.?$/i, () => [{ k: 'atk.crit', what: 'hit', n: 5, cond: { fn: (g, att) => g.units.some(x => x.owner === att.owner && U.unitHas(x, 'ADEPTUS ASTARTES') && x.battleShocked && U.alive(x).length) } }]);   // Unforgiven Fury (Unforgiven Task Force)
add(/^until the start of your next command phase, your unit can ignore modifiers to your unit.s: m\.?$/i, () => [{ k: 'unit.flag', flag: 'ignoreMoveMods', val: true }]);   // Might Of The Machine Spirit (Ironstorm Spearhead): ignora modificadores de movimiento (bonos/penalizaciones de moveBonus)
add(/^your unit can shoot as if it were your shooting phase, but it must target the enemy unit that just attacked it, and can only do so if that enemy unit is an eligible target\.?$/i, () => [{ k: 'shootReact', needVisible: false }]);   // Grim Retribution (Unforgiven Task Force)
add(/^your unit shoots using: snap shooting\.?$/i, () => [{ k: 'shootChoice' }]);
add(/^while doing so your unit can only target that enemy unit\.?$/i, () => []);   // Power Of The Machine Spirit (Medusa's Wrath)
const engKw = (g, att, kw) => g.engagedWith(att).some(x => x.owner !== att.owner && U.unitHas(x, kw));
add(/^if that enemy unit is within engagement range of one or more \[?ravenw\/?ing\]? units from your army, until the end of the phase, each time a model in that enemy unit makes an attack, subtract 1 from the hit roll\.?$/i, () => [{ k: 'state', name: 'Strength In Unity (RAVENWING)', dur: 'phase', onSel: true, gateKw: 'RAVENWING', ops: [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: -1 }] }]);   // Strength In Unity (Lions Blade): se evalúa al atacar
add(/^if that enemy unit is within engagement range of one or more \[?deathwing\]? units from your army, until the end of the phase, each time a model in that enemy unit makes an attack, if the strength characteristic of that attack is greater than the toughness characteristic of the target, subtract 1 from the wound roll\.?$/i, () => [{ k: 'state', name: 'Strength In Unity (DEATHWING)', dur: 'phase', onSel: true, gateKw: 'DEATHWING', ops: [{ k: 'atk.mod', scope: 'all', stat: 'to wound', n: -1, cond: { fn: (g, att, m, t, w) => Number(w && w.S) > (g.targetToughness ? g.targetToughness(t) : 99) } }] }]);
add(/^until the end of the phase, each time a model in your unit is destroyed, if that model has not fought this phase, roll one d6, adding 1 to the result if your unit is within 12" of one or more friendly chaplain models; on a 4\+, do not remove it from play\.?$/i, () => [{ k: 'fodMod', n: 1, fn: (g, u2) => g.units.some(x => x.owner === u2.owner && x.location === 'battlefield' && U.unitHas(x, 'CHAPLAIN') && g.unitDist(u2, x) <= 12 + 1e-9) }, { k: 'fightOnDeath', roll: 4 }]);   // Final Retribution (The Lost Brethren)
add(/^the destroyed model can fight after the attacking unit has finished making its attacks, and is then removed from play\.?$/i, () => []);
add(/^if one or more enemy models are destroyed as the result of any of those attacks, select one of those destroyed models; that destroyed model.s unit must take a battle-shock test\.?$/i, () => [{ k: 'unit.flag', flag: 'onslaughtFire', val: true }]);   // Onslaught Of Fire (Firestorm Assault Force)
add(/^until the end of the phase, after your unit has shot, select one enemy character, monster, or vehicle unit hit by one or more of those attacks\.?$/i, () => [{ k: 'unit.flag', flag: 'pinningFire', val: true }]);   // Pinning Fire (Saga of the Beastslayer)
add(/^until the start of your next shooting phase, that unit is pinned\.?$/i, () => []);
add(/^while a unit is pinned, subtract 2"? from its move characteristic and subtract 2 from charge rolls made for it\.?$/i, () => []);
add(/^select (?:either )?the \[?([A-Z\- ]+?(?: \d)?)\]? or \[?([A-Z\- ]+?(?: \d)?)\]? abilit(?:y|ies)\.?$/i, m => [{ k: 'selectAbil', options: [m[1].toUpperCase(), m[2].toUpperCase()] }]);
add(/^until the end of the (?:phase|turn), (ranged |melee )?weapons equipped by models in your unit have the selected ability\.?$/i, m => [{ k: 'atk.abil', scope: m[1] ? m[1].trim().toLowerCase() : 'all', abil: '$SEL' }]);


// ===== familia 6 =====
add(/^select one objective(?: marker)? your unit is controlling\.?$/i, m => [{ k: 'selectObj', mine: true, near: true }]);
add(/^that objective marker remains under your control,? even if you have no models within range of it, until your opponent controls it at the start or end of any (phase|turn)\.?$/i, m => [{ k: m[1].toLowerCase() === 'turn' ? 'obj.secureTurn' : 'obj.secure' }]);   // «al inicio o al final de cualquier turno» (securedTurn, lo comprueba armyrules)
add(new RegExp(`^(?:until the end of the (?:phase|turn),? )?(ranged |melee )?weapons equipped by models in your unit have the \\[?(${ABIL})\\]? and \\[?(${ABIL})\\]? abilities\\.?$`, 'i'), m => [m[2], m[3]].map(a => ({ k: 'atk.abil', scope: m[1] ? m[1].trim().toLowerCase() : 'all', abil: a.toUpperCase() })));
add(/^your unit can declare a charge\.?$/i, m => [{ k: 'unit.elig', do: 'declare a charge', after: 'any' }]);
add(/^each enemy unit within engagement range of your unit must take a battle-shock test, subtracting (\d) from that test\.?$/i, m => [{ k: 'engaged.battleshock', mod: -m[1] }]);
add(/^remove those units from the battlefield and place them into strategic reserves\.?$/i, m => [{ k: 'note' }]);


// ===== Desperate Pact y cláusulas condicionales (gate) =====
add(/^your unit can make a desperate pact\.?$/i, m => [{ k: 'pact' }]);
function parsePactClause(s0) {
  const s = s0.replace(/\[|\]/g, '').trim();
  const m = /^if it does,\s*(.+)$/i.exec(s); if (!m) return null;
  let rest = m[1]; const ops = [];
  const split = rest.split(/,?\s*(?:and )?if your unit did not fail the resulting leadership test when making that desperate pact,\s*/i);
  const mainTxt = split[0].replace(/,\s*and\s*$/i, ''), okTxt = split[1];
  const mw = /^your unit suffers (D3|D6|\d+) mortal wounds \(in addition to any suffered for failing the resulting leadership test\s*\),?\s*and\s*(.*)$/i.exec(mainTxt);
  const parts = [];
  if (mw) { ops.push({ k: 'pact.mortal', dice: mw[1].toUpperCase(), gate: 'pact' }); parts.push(mw[2]); } else parts.push(mainTxt);
  const sub = (txt, gate) => { for (const piece of txt.split(/,?\s*and\s+(?=until the end|each time)/i)) {
    const t = piece.replace(/\.$/, '').trim(); let x;
    if ((x = /^(?:until the end of the (?:phase|turn),\s*)?add (\d) to the attacks characteristic of the (melee|ranged) weapons equipped by models in your unit$/i.exec(t))) ops.push({ k: 'wep.A', scope: x[2].toLowerCase(), n: +x[1], gate });
    else if ((x = /^(?:until the end of the (?:phase|turn),\s*)?improve the strength characteristic of those weapons by (\d)(?: as well)?$/i.exec(t))) ops.push({ k: 'atk.mod', scope: 'melee', stat: 's', n: +x[1], gate });
    else if ((x = /^(?:until the end of the (?:phase|turn),\s*)?each time a model in your unit makes an attack, you can re-roll the hit roll$/i.exec(t))) ops.push({ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all', gate });
    else if ((x = /^you can re-roll the wound roll(?: as well)?$/i.exec(t))) ops.push({ k: 'atk.rr', scope: 'all', what: 'wound', v: 'all', gate });
    else if ((x = /^(?:until the end of the (?:phase|turn),\s*)?each time a model in your unit makes an attack, improve the armour penetration characteristic of that attack by (\d)$/i.exec(t))) ops.push({ k: 'atk.mod', scope: 'all', stat: 'ap', n: +x[1], gate });
    else if ((x = /^improve the strength characteristic of that attack by (\d)(?: as well)?$/i.exec(t))) ops.push({ k: 'atk.mod', scope: 'all', stat: 's', n: +x[1], gate });
    else return false; } return true; };
  for (const p of parts) if (!sub(p, 'pact')) return null;
  if (okTxt && !sub(okTxt, 'pactOk')) return null;
  return ops;
}


// ===== Relentless Assault / Red Thirst =====
const CHARK = { strength: 's', 'armour penetration': 'ap', attacks: 'a' };
add(/^select either the (strength|attacks|armour penetration) or (strength|attacks|armour penetration) characteristic of (melee|ranged) weapons(?: equipped by models in your unit)?\.?$/i, m => [{ k: 'pick', kind: 'char', scope: m[3].toLowerCase(), opts: [m[1].toLowerCase(), m[2].toLowerCase()] }]);
add(/^until the end of the (?:phase|turn), add (\d) to the selected characteristic\.?$/i, m => [{ k: 'pick.apply', n: +m[1] }]);
add(/^(?:until the end of the (?:phase|turn),? )?your unit is eligible to either shoot or declare a charge,? (?:even though it|in a turn in which it) (advanced|fell back)\.?$/i, m => [{ k: 'unit.elig', do: 'shoot+declare a charge', after: m[1].toLowerCase() === 'fell back' ? 'fellback' : 'advanced', either: true, unlessRT: true }]);
add(/^(?:until the end of the (?:phase|turn),? )?your unit is eligible to shoot and declare a charge in a turn in which it (advanced|fell back)\.?$/i, m => [{ k: 'unit.elig', do: 'shoot', after: m[1].toLowerCase() === 'fell back' ? 'fellback' : 'advanced' }, { k: 'unit.elig', do: 'declare a charge', after: m[1].toLowerCase() === 'fell back' ? 'fellback' : 'advanced' }]);
add(/^(?:until the end of the (?:phase|turn),? )?add (\d) to the (strength|attacks)(?: and (strength|attacks|armour penetration))? characteristics of (melee|ranged) weapons equipped by models in your unit\.?$/i, m => {
  const sc = m[4].toLowerCase(), ops = []; for (const c of [m[2], m[3]].filter(Boolean)) { const st = c.toLowerCase(); ops.push(st === 'attacks' ? { k: 'wep.A', scope: sc, n: +m[1] } : { k: 'atk.mod', scope: sc, stat: st === 'strength' ? 's' : 'ap', n: +m[1] }); } return ops; });
add(/^until the end of the (?:phase|turn), your unit is eligible to both shoot and declare a charge, even though it (advanced|fell back)\.?$/i, m => [{ k: 'unit.elig', do: 'shoot', after: m[1].toLowerCase() === 'fell back' ? 'fellback' : 'advanced' }, { k: 'unit.elig', do: 'declare a charge', after: m[1].toLowerCase() === 'fell back' ? 'fellback' : 'advanced' }]);
add(/^you can instead choose for your unit to give in to the red thirst; if it does,(?: then)? it becomes battle-shocked \(but the effects of this stratagem still apply to it\),? and until the end of the (phase|turn), (.+?)\.?$/i, m => {
  const r = parseEffect('Until the end of the ' + m[1] + ', ' + m[2] + '.'); if (!r.ops.length || r.unparsed.length) return null;
  return [{ k: 'redThirst', generic: true }, ...r.ops.map(o => Object.assign(o, { gate: 'redThirst' }))]; });
add(/^until the end of the (?:phase|turn), your unit is eligible to either shoot or declare a charge even though it fell back\.?$/i, m => [{ k: 'unit.elig', do: 'shoot+declare a charge', after: 'fellback', either: true, unlessRT: true }]);
add(/^you can instead choose for your unit to give in to the red thirst; if it does, it becomes battle-shocked \(but the effects of this stratagem still apply to it\) and until the end of the (?:phase|turn), your unit is eligible to both shoot and declare a charge, even though it fell back\.?$/i, m => [{ k: 'redThirst' }]);


// ===== selección de enemigo enganchado + tirada de dados por modelo → heridas mortales =====
function parseRollMW(s0) {
  const s = s0.replace(/\[|\]/g, '').replace(/\s+/g, ' ').trim();
  let m = /^(?:when your unit ends a charge move, you can )?select one enemy unit (?:within engagement range of|engaged with) your unit\.?(?:,? then)?\s*(.*)$/i.exec(s);
  const ops = [];
  let rest = s;
  if (m) { ops.push({ k: 'selEngaged' }); rest = m[1]; if (!rest) return ops; }
  rest = rest.replace(/^(?:if you do, )/i, '');
  const r = /^(?:then )?roll one d6 for each model in your unit (?:that is )?(?:within engagement range of|engaged with) that enemy unit(?:, or roll (six|\d+) d6 instead if your unit is an? ([A-Z ]+?) unit)?:\s*for each (\d)\+, that enemy unit suffers 1 mortal wound(?: \(to a maximum of (\d+) mortal wounds\))?\.?$/i.exec(rest);
  if (!r) return null;
  const W = { six: 6 }; ops.push({ k: 'rollMW', need: +r[3], cap: r[4] ? +r[4] : null, alt: r[1] ? { n: W[r[1].toLowerCase()] || +r[1], kw: r[2].toUpperCase() } : null });
  return ops;
}


// ===== Doctrinas de combate (estado por unidad) y condiciones "si la doctrina X está activa" =====
const DOCT = ['devastator', 'tactical', 'assault'];
add(/^select one combat doctrine\.?$/i, m => [{ k: 'doctrine.select', options: DOCT }]);
add(/^that combat doctrine is active for your unit until the start of your next command phase\.?$/i, m => [{ k: 'doctrine.on' }]);
add(/^the (devastator|tactical|assault) doctrine is active for your unit in addition to any other combat doctrine,? until the start of your next command phase\.?$/i, m => [{ k: 'doctrine.on', d: m[1].toLowerCase(), extra: true }]);
add(/^the (devastator|tactical|assault) doctrine or (devastator|tactical|assault) doctrine is active for your unit,? until the start of your next command phase\.?$/i, m => [{ k: 'doctrine.select', options: [m[1].toLowerCase(), m[2].toLowerCase()] }, { k: 'doctrine.on' }]);
add(/^if your unit is under the effects of the (devastator|tactical|assault) doctrine, until the end of the (?:phase|turn), improve the armour penetration characteristic of such weapons by (\d) as well\.?$/i, m => [{ k: 'atk.mod', scope: /devastator/i.test(m[1]) ? 'ranged' : /assault/i.test(m[1]) ? 'melee' : 'all', stat: 'ap', n: +m[2], gate: 'doctrine:' + m[1].toLowerCase() }]);


// ===== disparar fuera de fase (reacción) =====
add(/^(?:after the attacking unit has shot, )?your unit can shoot as if it were your shooting phase, but (?:must target only that enemy unit when doing so|when resolving those attacks it can only target that enemy unit \(and only if it is an eligible target\)),?(?: and can only do so if that enemy unit is (?:\[?visible\]? and )?an eligible target)?\.?$/i, m => [{ k: 'shootReact', needVisible: /visible/i.test(m[0]) }]);


add(/^if your unit has the deep strike ability, it can be placed into strategic reserves\.?$/i, m => [{ k: 'reserves', needDeepStrike: true }]);


// ===== embarque por estratagema =====
add(/^if your \[?([A-Z' ]+?)\]? unit is wholly within (\d+)["”] of that \[?(?:HEAVY )?TRANSPORT\]?, it can \[?embark\]? within it\.?$/i, m => [{ k: 'embark', dist: +m[2] }]);
add(/^your (?:\[?INFANTRY\]? )?unit can embark within that \[?TRANSPORT\]? in a turn (?:it|in which it) disembarked from (?:a|that) \[?TRANSPORT\]?\.?$/i, m => [{ k: 'embark.afterDisembark' }]);
add(/^your \[?INFANTRY\]? unit can embark within that \[?TRANSPORT\]?\.?$/i, m => [{ k: 'embark', dist: 3 }]);


add(/^your model can use that \(?once per battle, per unit\)? datasheet ability one additional time, but not in the same phase\.?$/i, () => [{ k: 'opb.extra' }]);   // Gilded Champion
add(/^your model can use its once per battle'? ability one additional time during this battle \(but not in the same phase\)\.?$/i, () => [{ k: 'opb.extra' }]);   // Superhuman Reserves
add(/^(?:•\s*)?your unit['’]s ranged attacks have \[?assault\]? until the end of the turn\.?$/i, () => [{ k: 'atk.abil', scope: 'ranged', abil: 'ASSAULT' }]);   // Unceasing Onslaught
add(/^until the end of the phase, each time an? \[?character\]? model in either of your units makes an attack that targets an? \[?monster\]? or \[?vehicle\]? unit, you can re-roll the \[?hit roll\]? and you can re-roll the \[?wound roll\]?\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all', cond: { kw: ['MONSTER', 'VEHICLE'], modelKw: ['CHARACTER'] } }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 'all', cond: { kw: ['MONSTER', 'VEHICLE'], modelKw: ['CHARACTER'] } }]);   // Earning Of A Name
add(/^when a model in your unit is \[?destroyed\]?, if your unit has not been \[?selected to fight\]? this phase, roll one d6, with \+1 to that roll if that model is an? \[?character\]? model: on an? (\d)\+, do not remove that model from the battlefield\.?$/i, m => [{ k: 'unit.lingerOnDeath', need: +m[1], charBonus: true }]);   // Duty Unto Death (Auric Champions)
add(/^your unit['’]s ballistus grenade launcher weapons have d3\+3 a\.?$/i, () => [{ k: 'wep.setA', scope: 'ranged', wname: 'ballistus grenade launcher', n: 'D3+3' }]);   // Electroexorcist Saturation
add(/^your unit has the following ability: honoured interred \(aura\): friendly \[?adeptus custodes\]? units within 6["”] of this unit can re-roll hit rolls of 1\.?$/i, () => [{ k: 'unit.auraOps', kw: 'ADEPTUS CUSTODES', range: 6, ops: [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1 }] }]);   // Honoured Interred
add(/^your unit is split into separate units, each containing one model\.?$/i, () => [{ k: 'unit.splitAll' }]);   // Unleash The Lions
add(/^your (?:unit|war dog units) (?:has|have) mobile\.?$/i, () => [{ k: 'unit.abil', abil: 'MOBILE' }]);   // Untrammelled Ferocity / Flush The Quarry (v1.7)
add(/^your unit['’]s attacks can ignore modifiers to bs and hit rolls and, if you spend 1yp, to wound rolls\.?$/i, () => [{ k: 'atk.ignoreMods', scope: 'all', skill: true, hit: true }, { k: 'ypWound' }]);   // Unwavering Accuracy (v1.7)
add(/^your unit['’]s ranged attacks that target an enemy unit within 18" have: \[?lethal hits\]? and \[?sustained hits 1\]?\.?$/i, () => [{ k: 'atk.abil', scope: 'ranged', abil: 'LETHAL HITS', cond: { within: 18 } }, { k: 'atk.abil', scope: 'ranged', abil: 'SUSTAINED HITS 1', cond: { within: 18 } }]);   // Close-Range Shoot-Out (v1.7)
add(/^one model remains in your unit \(that model must be a \[?character\]? model if your unit is an attached unit\), and the remaining models in your unit are split into separate new units, each containing one model\.?$/i, () => [{ k: 'unit.splitAll' }]);   // Unleash The Lions (v1.7)
add(/^these units \(including your original unit\) each have a starting strength of 1\.?$/i, () => []);
add(/^any [‘'’]?once per battle[‘'’]? abilities your original unit has already used cannot be used again by the new units\.?$/i, () => []);
add(/^the new units do not have any of the persisting effects of your original unit.*$/i, () => []);
add(/^models from your original unit that had lost any wounds do not regain any lost wounds, models with enhancements still have those enhancements, and if one of those models was your warlord, that model is still your warlord\.?$/i, () => []);
add(/^these new units each have a starting strength of 1\.?$/i, () => []);   // Unleash The Lions (el starting strength de cada nueva unidad es 1 al crearse)
add(/^select one objective that: your unit was \[?controlling\]? when it was destroyed\.?$/i, () => [{ k: 'objFilter', wasControlling: true }]);   // Victory Before Death
add(/^has no enemy units \(excluding \[?aircraft\]? units\) within range of it\.?$/i, () => [{ k: 'objFilter', noEnemy: true, exclKw: 'AIRCRAFT' }]);
add(/^that unit is prosecuted until the end of the turn: attacks that target a prosecuted unit have \+1 ap\.?$/i, () => [{ k: 'sel.prosecuted', n: 1 }]);   // Psy-Chaff Volley
add(/^select one enemy unit on the battlefield,? until the start of your next command phase, each time an? \[?adeptus custodes character\]? model from your army makes an attack that targets? that enemy unit, add 1 to the \[?wound roll\]?\.? in addition, if the destroyed unit was a \[?character\]? unit, gain 1 ?cp\.?$/i, () => [{ k: 'select', who: 'enemy' }, { k: 'army.units', kw: ['ADEPTUS CUSTODES', 'CHARACTER'], ops: [{ k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, onlySel: true, cond: { modelKw: ['ADEPTUS CUSTODES', 'CHARACTER'] } }] }, { k: 'cp.gainIfDestroyedKw', kw: 'CHARACTER', n: 1 }]);   // Slayer Of Champions
add(/^make a \[?blessings of khorne roll\]? and use the results to activate one blessing of khorne\.?$/i, () => [{ k: 'blessings.roll', max: 1 }]);   // Skulls For The Skull Throne!
add(/^until the end of the \[?battle round\]?, that blessing of khorne is active in addition to any other blessings of khorne that are currently active\.?$/i, () => []);
add(/^select the idol of infinite rage, idol of burning wrath or idol of blessed blood\.?$/i, () => [{ k: 'idol.select' }]);   // Brazen Idol
add(/^until the start of your next command phase, that \[?idols of khorne\]? ability is active for your unit instead of any other idols of khorne ability that is active for your army, even if you have already selected that ability this battle\.?$/i, () => [{ k: 'idol.apply' }]);
add(/^one \[?([A-Z ]+?)\]? unit embarked within your model can make a \[?disembark move\]? and then make a \[?surge move\]? of up to (D6\+2)["”]\.?$/i, m => [{ k: 'disembark', kw: m[1].trim().toUpperCase(), thenSurge: m[2].toUpperCase() }]);   // Fury Unleashed
add(/^restriction: a unit cannot be targeted by this stratagem and the [a-z' ]+ stratagem in the same phase\.?$/i, () => []);   // (la exclusión mutua la aplica strat.js)
add(/^set your unit up anywhere on the battlefield wholly within 9["”] of that destroyed model and more than 6["”] horizontally away from all enemy units, then remove the destroyed model from play\.?$/i, () => [{ k: 'setup.summon', dist: 9, away: 6 }]);   // Summoned By Slaughter
add(/^your \[?adeptus astartes\]? unit can: make a \[?disembark move\]?\.?$/i, () => [{ k: 'disembark.self' }]);   // Burning Vengeance (Forgefathers Seekers) parte 1
add(/^shoot using \[?normal shooting\]?, but when doing so your unit can only target that enemy unit\.?$/i, () => [{ k: 'disembark.shoot' }]);   // parte 2
add(/^one unit embarked within (?:your|that) \[?TRANSPORT\]? can \[?disembark\]? as if it were your \[?movement phase\]?,? and can then shoot as if it were your shooting phase, but must target only that enemy unit when doing so, and can only do so if that enemy unit is an eligible target\.?$/i, m => [{ k: 'disembark', thenShoot: true }]);
add(/^one (?:\[?([A-Z' ’]+?)\]? )?unit embarked within (?:your|that) \[?([A-Z ]+?)\]?(?: model)? can \[?disembark\]?\.?$/i, m => [{ k: 'disembark', thenShoot: false, kw: m[1] ? m[1].toUpperCase().replace(/’/g, "'") : null }]);
add(/^when doing so, models in that unit can be set up anywhere on the battlefield wholly within (\d+)" of (?:that|your) \[?[A-Z ]+?\]?(?: and (not )?(?:can be set up )?within \[?engagement range\]? of one or more enemy units)\.?$/i, m => [{ k: 'disembark.set', dist: +m[1], engaged: !m[2] && /can be set up within/i.test(m[0]) }]);


// ===== familia 7: detection range, escape desesperado forzado, mejoras de armas, S>T a distancia =====
add(/^that enemy unit has \+(\d)"? \[?detection range\]?\.?$/i, m => [{ k: 'sel.detection', n: +m[1] }]);
add(/^your unit has -(\d)"? \[?detection range\]? until the end of the (?:phase|turn)\.?$/i, m => [{ k: 'unit.detection', n: -m[1] }]);
add(/^when an enemy unit engaged with your unit is selected to make a fall-back move, that enemy unit must use the desperate escape mode\.?$/i, m => [{ k: 'unit.forceDesperate' }]);
add(/^if that enemy unit is battle-shocked, -1 from those hazard rolls\.?$/i, m => [{ k: 'unit.hazMinus' }]);
add(/^when an enemy unit engaged with your unit is selected to make a fall-back move, that enemy unit must use the desperate escape mode, with -1 to those hazard rolls if that enemy unit is battle-shocked\.?$/i, m => [{ k: 'unit.forceDesperate', hazMinus: true }]);
add(/^(ranged|melee) attacks that target your unit with an? s(?:trength)? greater than your unit's t(?:oughness)? have -(\d) to wound rolls\.?$/i, m => [{ k: 'def.mod', stat: 'to wound', n: -m[2], cond: 'S>T', scope: m[1].toLowerCase() }]);
add(/^your unit's (ranged|melee) attacks have \[?([A-Z\- ]+?(?: \d)?)\]? until the end of the (?:phase|turn)\.?$/i, m => [{ k: 'atk.abil', scope: m[1].toLowerCase(), abil: m[2].toUpperCase() }]);
add(/^(?:until the end of the (?:phase|turn),? )?improve the armour penetration characteristic of (melee|ranged) weapons equipped by models in your unit by (\d)\.?$/i, m => [{ k: 'atk.mod', scope: m[1].toLowerCase(), stat: 'ap', n: +m[2] }]);


// ===== familia 8: tiradas de N dados fijos y tablas de resultado → heridas mortales =====
const NUMW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
add(/^roll (one|two|three|four|five|six) d6: for each (\d)\+, that enemy unit suffers 1 \[?mortal wound\]?\.?$/i, m => [{ k: 'rollMW', count: NUMW[m[1].toLowerCase()], need: +m[2], cap: null, alt: null }]);
add(/^that enemy unit must then take a \[?battle-shock test\]?\.?$/i, m => [{ k: 'sel.battleshock', mod: 0 }]);
// seleccionar enemigo a X" y visible de tu unidad (+ filtro de palabras clave) → test de battle-shock
add(/^(?:then )?select one enemy \[?([A-Z ]+?)\]?(?: or \[?([A-Z ]+?)\]?)? unit within (\d+)"(?: of and| of) \[?visible\]?(?: to your unit)?: that unit must take a \[?battle-shock test\]?\.?$/i, m => [{ k: 'selVisible', kws: [m[1], m[2]].filter(Boolean).map(x => x.toUpperCase()), dist: +m[3] }, { k: 'sel.battleshock', mod: 0 }]);
add(/^roll one d6: on an? (\d)(?:-(\d))?\+?, that enemy unit suffers (\d|D3|D6) \[?mortal wounds?\]?\.(?: on an? (\d)(?:-(\d))?\+?, that enemy unit suffers (\d|D3|D6) \[?mortal wounds?\]?\.)*(?: on an? (\d)(?:-(\d))?\+?, that enemy unit suffers (\d|D3|D6) \[?mortal wounds?\]?\.?)?$/i, m => null);
function parseRollTable(s0) {
  const s = s0.replace(/\[|\]/g, '').replace(/\s+/g, ' ').trim();
  const head = /^(?:when [^,]+, )?roll one d6: (.*)$/i.exec(s); if (!head) return null;
  const rows = []; for (const part of head[1].split(/[.;]\s*/).filter(Boolean)) {
    const x = /^on an? (\d)(?:-(\d)|(\+))?,? that enemy unit suffers (\d|\dD[36]|D3|D6) mortal wounds?$/i.exec(part); if (!x) return null;
    rows.push({ lo: +x[1], hi: x[3] ? 6 : x[2] ? +x[2] : +x[1], dice: x[4].toUpperCase() }); }
  return rows.length ? [{ k: 'rollTable', rows }] : null;
}


// ===== colocación por estratagema desde reservas =====
add(/^(?:your unit can be set up|set your unit up) anywhere on the battlefield that is more than (\d+)" horizontally (?:away )?from all enemy (?:models|units)(?:, even if that is within your opponent[’']s deployment zone)?(?:, or anywhere on the battlefield that is more than (\d+)" horizontally away from all enemy units if it is an? \[?([A-Z]+)\]? unit)?(, but until the end of the turn, it is not eligible to \[?declare a charge\]?)?\.?$/i, m => [{ k: 'setUpAway', dist: +m[1], altDist: m[2] ? +m[2] : null, altKw: m[3] ? m[3].toUpperCase() : null, noCharge: !!m[4] }]);
add(/^in either case, until the end of the turn, it is not eligible to \[?declare a charge\]?\.?$/i, m => [{ k: 'setUpAway.noCharge' }]);


add(/^your unit now declares a charge that only targets one or more of those enemy units, and you resolve that charge\.?$/i, m => [{ k: 'chargeNow', within: 6 }]);
add(/^note that even if this charge is successful, your unit does not receive any charge bonus this turn\.?$/i, m => [{ k: 'chargeNow.noBonus' }]);


// ===== Hidden / acciones (efectos que evitan perder la elegibilidad) =====
add(/^until the end of the (?:phase|turn), improve the (?:attacks and strength|strength and attacks) characteristics of (melee|ranged) weapons equipped by (?:models in )?your unit by (\d)\.?$/i, m => [{ k: 'wep.A', scope: m[1].toLowerCase(), n: +m[2] }, { k: 'atk.mod', scope: m[1].toLowerCase(), stat: 's', n: +m[2] }]);
add(/^until the end of the (?:phase|turn), add (\d) to the attacks characteristic of (melee|ranged) weapons equipped by models in your unit\.?$/i, m => [{ k: 'wep.A', scope: m[2].toLowerCase(), n: +m[1] }]);
add(/^until the end of the (?:phase|turn), add (\d) to charge rolls made for your unit and add (\d) to the attacks characteristic of (melee|ranged) weapons equipped by models in your unit\.?$/i, m => [{ k: 'unit.chargeMod', n: +m[1] }, { k: 'wep.A', scope: m[3].toLowerCase(), n: +m[2] }]);
add(/^(?:until the end of the (?:phase|turn),? )?(?:your unit can:?|you can) re-roll \[?charge rolls?\]?(?: made for your unit)?\.?$/i, () => [{ k: 'unit.rrCharge' }]);
add(/^until the end of the (?:phase|turn), add (\d) to charge rolls made for your unit\.?$/i, m => [{ k: 'unit.chargeMod', n: +m[1] }]);
add(/^(?:until the end of the (?:phase|turn), )?(?:in addition, if your unit is an? \[?([A-Z ]+?)\]? unit, )?your unit can only be selected as the target of a ranged attack if the attacking model is within (\d+)"\.?$/i, m => [{ k: 'def.rangeLimit', dist: +m[2], kw: m[1] ? m[1].toUpperCase() : null }]);
add(/^in addition, if your unit is an? \[?([A-Z ]+?)\]? unit, it can only be selected as the target of a ranged attack if the attacking model is within (\d+)"\.?$/i, m => [{ k: 'def.rangeLimit', dist: +m[2], kw: m[1].toUpperCase() }]);
add(/^until the end of the (?:phase|turn), (ranged |melee )?weapons equipped by models in (?:your|that|your selected) units? have the ((?:\[?[A-Z][A-Z\- ]*?(?: \d)?\]?(?:, | and |, and ))*\[?[A-Z][A-Z\- ]*?(?: \d)?\]?) abilit(?:y|ies)(?: and improve the armour penetration characteristic of such weapons by (\d))?\.?$/i, m => {
  const sc = m[1] ? m[1].trim().toLowerCase() : 'all';
  const ops = m[2].replace(/\[|\]/g, '').split(/, and |, | and /).map(x => x.trim().toUpperCase()).filter(Boolean).map(a => ({ k: 'atk.abil', scope: sc, abil: a }));
  if (m[3]) ops.push({ k: 'atk.mod', scope: sc, stat: 'ap', n: +m[3] }); return ops; });
add(/^add a new unit to your army identical to your destroyed unit, in \[?strategic reserves\]?, at its \[?starting strength\]?(?: and with (?:all of )?its full wounds remaining| and with all of its wounds remaining)?\.?$/i, m => [{ k: 'cloneUnit' }]);
add(/^if one or more enemy models are destroyed as (?:a|the) result of those attacks, select one of those destroyed models; that destroyed model[’']s unit must take a \[?battle-shock test\]?\.?$/i, m => [{ k: 'unit.bsOnKill' }]);
add(/^until the end of the phase, enemy units are not considered to be within engagement range of your unit for the purposes of selecting targets (?:for, and resolving attacks with,|of),? ranged weapons\.?$/i, m => [{ k: 'unit.noEngRange' }]);
add(/^until the end of the phase, each time an enemy model (is destroyed|loses a wound),? (?:while (?:its|that model[’']s) unit is within \[?engagement range\]? of your unit,? )?roll one d6: on an? (\d)\+, (your unit suffers 1 \[?mortal wound\]?|one model from your unit is destroyed) after the attacking unit has finished making its attacks\.?$/i,
  m => [{ k: 'unit.retaliate', trig: /destroyed/i.test(m[1]) ? 'destroyed' : 'wound', need: +m[2], res: /mortal/i.test(m[3]) ? 'mw' : 'model' }]);
add(/^select one (?:other )?friendly (?:\[?([A-Z' ]+?)\]? )?unit \(excluding .+?[)\]]\s*within 2" horizontally and 5" vertically of your (?:unit|model) that (?:your (?:unit|model)|it) (?:can|could) lead(?: \(as described in the leader section of its \[?datasheet\]?\s*[)\]])?\.?$/i, m => [{ k: 'selLeadTarget', kw: m[1] ? m[1].toUpperCase() : null }]);
add(/^your (?:unit|model) attaches to that unit as a leader\.?$/i, m => [{ k: 'attachLeader' }]);
add(/^change that unit[’']s \[?starting strength\]? accordingly\.?$/i, m => [{ k: 'note' }]);
add(/^your unit[’']s (melee |ranged )?attacks(?::| have:?) ?(?:have )?\[?([A-Z][A-Z\- ]*?(?: \d)?)\]?\.?$/i, m => [{ k: 'atk.abil', scope: m[1] ? m[1].trim().toLowerCase() : 'all', abil: m[2].toUpperCase() }]);
add(/^(ranged|melee) attacks that target your unit have -(\d) to hit rolls\.?$/i, m => [{ k: 'def.mod', stat: 'to hit', n: -m[2], scope: m[1].toLowerCase() }]);
add(/^your unit has:? \[?(stealth|mobile|fights first|lone operative)\]?\.?$/i, m => [{ k: 'unit.abil', abil: m[1].toUpperCase() }]);
add(/^-(\d)"? \[?detection range\]?\.?$/i, m => [{ k: 'unit.detection', n: -m[1] }]);
add(/^until the end of the (?:phase|turn), models in your unit have the \[?feel no pain (\d)\+\]? ability, and the \[?feel no pain (\d)\+\]? ability against \[?mortal wounds\]?\.?$/i, m => [{ k: 'unit.fnp', x: +m[1], vs: 'all' }, { k: 'unit.fnp', x: +m[2], vs: 'mortal' }]);
add(/^until the end of the (?:phase|turn), (ranged |melee )?weapons equipped by models in your unit have the \[?([A-Z][A-Z\- ]*?)\]? ability, and change the attacks characteristic of \[?torrent\]? weapons equipped by models in your unit to (\d)\.?$/i, m => [{ k: 'atk.abil', scope: m[1] ? m[1].trim().toLowerCase() : 'all', abil: m[2].toUpperCase() }, { k: 'wep.setA', abil: 'TORRENT', n: +m[3] }]);
add(/^until the end of the phase, each time your unit consolidates, models in it can move an additional 3["”] as long as your unit can end that move within \[?engagement range\]? of one or more enemy units\.?$/i, () => [{ k: 'unit.consolDist', n: 6, needEngage: true }]);   // Trophy Hunter (Lords of Dread): 3" + 3"
add(/^until the end of the (?:phase|turn), each time a model in your unit makes a consolidation move, it can move up to (\d)" instead of up to (\d)", provided your unit ends that consolidation move within \[?engagement range\]? of one or more enemy units\.?$/i, m => [{ k: 'unit.consolDist', n: +m[1], needEngage: true }]);
add(/^until the end of the phase, each time a model in your unit makes a \[?consolidation move\]?, it does not need to end that move closer to the closest enemy model(?: \(or the closest enemy unit if the \[?[^\]]+\]? Vow is active for it\))?\.?$/i, () => [{ k: 'unit.looseCloser', moves: ['consolidate'], strict: false }]);
add(/^until the end of the phase, each time a model in your unit makes a \[?pile-in\]? or \[?consolidation move\]?, it can move up to (\d)" instead of up to (\d)"\. when doing so, it does not need to end that move closer to the closest enemy model, provided it ends that move as close as possible to the closest enemy unit\.?$/i, m => [{ k: 'unit.pileDist', n: +m[1] }, { k: 'unit.looseCloser', moves: ['pilein', 'consolidate'], strict: true }]);
add(/^when doing so, it does not need to end that move closer to the closest enemy model, provided it ends that move as close as possible to the closest enemy unit\.?$/i, () => [{ k: 'unit.looseCloser', moves: ['pilein', 'consolidate'], strict: true }]);
add(/^your unit['’]s \[?([A-Z][A-Z\- ]*?)\]? weapons: do not have \[?([A-Z][A-Z\- ]*?)\]?\.?$/i, m => [{ k: 'wep.edit', has: m[1].toUpperCase(), remove: m[2].toUpperCase() }]);
add(/^your unit['’]s \[?([A-Z][A-Z\- ]*?)\]? weapons: have \[?([A-Z][A-Z\- ]*?)\]?\.?$/i, m => [{ k: 'wep.edit', has: m[1].toUpperCase(), add: m[2].toUpperCase() }]);
add(/^your unit['’]s \[?([A-Z][A-Z\- ]*?)\]? weapons: have \+(\d) A\.?$/i, m => [{ k: 'wep.A', scope: 'all', n: +m[2], has: m[1].toUpperCase() }]);
add(/^until the end of the (?:phase|turn), each time a model in your unit makes an attack, you can ignore any or all modifiers to the following: that attack['’]s ballistic skill or weapon skill characteristic; the \[?hit roll\]?; the \[?wound roll\]?\.?$/i, () => [{ k: 'atk.ignoreMods', scope: 'all', skill: true, hit: true, wound: true }]);
add(/^until the end of the phase, each time a model in your unit makes an attack, you can ignore any or all modifiers to the following: that attack['’]s ballistic skill or weapon skill characteristic; the \[?hit roll\]?\.?$/i, () => [{ k: 'atk.ignoreMods', scope: 'all', skill: true, hit: true }]);
add(/^until the end of the phase, each time a model in your unit makes an attack, you can ignore any or all modifiers to that attack['’]s ballistic skill characteristic and\/or any or all modifiers to the \[?hit roll\]?\.?$/i, () => [{ k: 'atk.ignoreMods', scope: 'all', skill: true, hit: true }]);
add(/^until the end of the phase, weapons equipped by models in your unit have the \[?([A-Z][A-Z\- ]*?)\]? ability and each time a model in your unit makes an attack that targets an? \[?([A-Z ]+?)\]? unit, add (\d) to the \[?hit roll\]?\.?$/i, m => [{ k: 'atk.abil', scope: 'all', abil: m[1].toUpperCase() }, { k: 'atk.mod', scope: 'all', stat: 'to hit', n: +m[3], cond: { kw: [m[2].toUpperCase()] } }]);
add(/^until the end of the phase, ranged weapons equipped by models in your unit have the \[*([A-Z][A-Z\- ]*?)\]* ability(?: and|, and until the end of the phase,) each time a model in your unit makes an attack, you can ignore any or all modifiers to (?:the following: that attack['’]s ballistic skill or weapon skill characteristic; the \[?hit roll\]?|that attack['’]s ballistic skill characteristic and\/or any or all modifiers to the \[?hit roll\]?)\.?$/i, m => [{ k: 'atk.abil', scope: 'ranged', abil: m[1].toUpperCase() }, { k: 'atk.ignoreMods', scope: 'all', skill: true, hit: true }]);
add(/^each enemy unit within (\d+)" of and \[?visible\]? to your unit \(excluding \[?([A-Z ]+?)\]? and \[?([A-Z ]+?)\]? units\) must take a \[?battle-shock test\]?\.?$/i, m => [{ k: 'allVisibleBS', dist: +m[1], excl: [m[2].toUpperCase(), m[3].toUpperCase()] }]);
add(/^until the end of the (?:phase|turn), add (\d+) to the move characteristic of models in your unit, and add (\d+) to the attacks and strength characteristics of melee weapons equipped by models in your unit\.?$/i, m => [{ k: 'unit.moveBonus', n: +m[1] }, { k: 'wep.A', scope: 'melee', n: +m[2] }, { k: 'atk.mod', scope: 'melee', stat: 's', n: +m[2] }]);
add(/^until the end of the battle, your unit has the \[?([A-Z][A-Z\- ]*?)\]? keyword\.?$/i, m => [{ k: 'unit.addKw', kw: m[1].toUpperCase() }]);
add(/^until the end of the phase, each time your unit makes a \[?normal move\]?, add (\d+)" to the move characteristic of models in your unit\.?$/i, m => [{ k: 'unit.normalMoveBonus', n: +m[1] }]);
add(/^when rolling to determine whether \[?mortal wounds\]? are inflicted by your unit['’]s \[?deadly demise\]? ability, that model['’]s deadly demise ability inflicts mortal wounds on a d6 roll of a (\d)\+ instead of on ?a 6\.?$/i, m => [{ k: 'unit.ddThreshold', n: +m[1] }]);
add(/^until the end of the phase, ranged weapons equipped by \[?([A-Z]+)\]? models in your unit have the \[?([A-Z][A-Z\- ]*?)\]? ability and each time an attack is made with such a weapon, add (\d) to the \[?wound roll\]?\.?$/i, m => [{ k: 'atk.abil', scope: 'ranged', abil: m[2].toUpperCase(), selfKw: m[1].toUpperCase() }, { k: 'atk.mod', scope: 'ranged', stat: 'to wound', n: +m[3], selfKw: m[1].toUpperCase() }]);
add(/^return up to (\d+) \[?destroyed\]? model to your unit \(excluding \[?([A-Z]+)\]? models\) or up to (D3(?:\+\d)?) destroyed models instead \(excluding \[?[A-Z]+\]? models\) if your unit is an? \[?([A-Z]+)\]? unit, with their \[?full wounds remaining\]?\.?$/i, m => [{ k: 'returnModels', n: m[1], excl: m[2].toUpperCase(), alt: { n: m[3].toUpperCase(), kw: m[4].toUpperCase() } }]);
add(/^return up to (D3(?:\+\d)?) \[?destroyed\]? models \(excluding \[?([A-Z]+?)S?\]? ?\) to your \[?([A-Z]+)\]? unit\.?$/i, m => [{ k: 'returnModels', n: m[1].toUpperCase(), excl: m[2].toUpperCase(), ifKw: m[3].toUpperCase().replace(/S$/, '') }]);
add(/^in addition, if your unit is an? \[?([A-Z]+)\]? unit below its \[?starting strength\]?, one \[?destroyed\]? model \(excluding \[?([A-Z]+)\]? models\) is returned to your unit with its full wounds remaining\.?$/i, m => [{ k: 'returnModels', n: '1', excl: m[2].toUpperCase(), ifKw: m[1].toUpperCase(), belowStart: true }]);
add(/^in addition, if your unit has the \[?([A-Z]+)\]? keyword, return up to (one|\d+) \[?destroyed\]? model \(excluding \[?([A-Z]+)\]? models\) to your unit with its full wounds remaining\.?$/i, m => [{ k: 'returnModels', n: m[2].toLowerCase() === 'one' ? '1' : m[2], excl: m[3].toUpperCase(), ifKw: m[1].toUpperCase() }]);
add(/^if your unit is an? \[?([A-Z]+)\]? unit, one model in your unit regains up to (D3\+\d) lost wounds instead\.?$/i, m => [{ k: 'heal', nExpr: m[2].toUpperCase(), ifKw: m[1].toUpperCase(), instead: true }]);
add(/^until the end of the phase, if your unit advances, do not make an advance roll\.?$/i, () => [{ k: 'unit.noAdvRoll' }]);
add(/^until the end of the phase, each time your unit advances, do not make an advance roll\.?$/i, () => [{ k: 'unit.noAdvRoll' }]);
add(/^do not make an advance roll for your unit\.?$/i, () => [{ k: 'unit.noAdvRoll' }]);
add(/^instead, until the end of the phase,? add (\d+)" to the move characteristic of models in your unit\.?$/i, m => [{ k: 'unit.moveBonus', n: +m[1] }]);
add(/^until the end of the phase, each time your unit makes (?:an? )?([a-z, ]+?) move, it can move horizontally through terrain features(?: as if they were not there)?\.?$/i, m => [{ k: 'unit.mtm', types: (m[1].toLowerCase().match(/normal|advance|fall back|charge/g) || []).map(x => MV_T[x]), models: false, enemyOnly: false, excl: [], terrain: true }]);
add(/^each enemy unit within (\d+)" of your unit must take a \[?battle-shock test\]?(?:, subtracting (\d) from (?:the result|that test)( if they are below half-strength)?)?\.?$/i, m => [{ k: 'allVisibleBS', dist: +m[1], excl: [], noVis: true, mod: m[2] && !m[3] ? -m[2] : 0, ...(m[3] ? { halfMod: -m[2] } : {}) }]);
add(/^until the end of the phase, improve the armour penetration characteristic of melee weapons equipped by your model by (\d)\.?$/i, m => [{ k: 'atk.mod', scope: 'melee', stat: 'ap', n: +m[1] }]);
add(/^each friendly \[?([A-Z ]+?)\]? unit that is within (\d+)" of your unit and is battle-shocked must take a leadership test; if that test is passed, that unit is no longer battle-shocked\.?$/i, m => [{ k: 'ldUnshock', kws: m[1].toUpperCase().split(' '), dist: +m[2] }]);
add(/^until the end of the phase, each time your unit is selected to fight, when determining which models in it are eligible to fight, any models in your unit that are within (\d)" of one or more enemy models are eligible to fight\.?$/i, m => [{ k: 'unit.fightReach', n: +m[1] }]);
add(/^when resolving those attacks, such models can target one of those enemy units that is within (\d)" of them and within \[?engagement range\]? of their unit\.?$/i, () => [{ k: 'note' }]);
add(/^until the end of the phase, each time a model in your unit makes a \[?pile-in\]? or \[?consolidation move\]?, it can move up to (\d)" instead of up to (\d)", and when determining which models in it are eligible to fight, any models in it that are within (\d)" of one or more enemy models are eligible to fight\.?$/i, m => [{ k: 'unit.pileDist', n: +m[1] }, { k: 'unit.fightReach', n: +m[3] }]);
add(/^until the end of the phase, each time a model in your unit is destroyed by a melee attack, if that model has not fought this phase, roll one d6: on an? (\d)\+, do not remove the destroyed model from play; it can fight after the attacking unit has finished making its attacks, and is then removed from play\.?$/i, m => [{ k: 'fightOnDeath', roll: +m[1], meleeOnly: true }]);
const ADIS = String.raw`(?:\(core rules, \[?18\.0[67]\]?\s*\) )?`;
add(new RegExp(String.raw`^until the end of the (?:phase|turn), each time an? \[?([A-Z ]+?)\]? unit \[?disembarks\]? from that model after it has made a \[?normal move\]?, that unit makes an \[?assault disembark move\]? ` + ADIS + String.raw`for that disembarkation\.?$`, 'i'), m => [{ k: 'transport.disembarkAs', mode: 'assault', kw: m[1].toUpperCase(), after: 'normal', forced: true }]);
add(new RegExp(String.raw`^your \[?([A-Z ’']+?)\]? unit is treated as having made an assault disembark move ` + ADIS + String.raw`for that disembarkation\.?$`, 'i'), () => [{ k: 'unit.disembarkRetro', mode: 'assault' }]);
add(new RegExp(String.raw`^your unit makes an \[?assault disembark move\]? ` + ADIS + String.raw`for that disembarkation\.?$`, 'i'), () => [{ k: 'unit.disembarkRetro', mode: 'assault' }]);
add(new RegExp(String.raw`^until the end of the (?:phase|turn), units can \[?disembark\]? from your \[?transport\]? after it has \[?advanced\]?\.?$`, 'i'), () => [{ k: 'transport.disembarkAs', mode: 'shock', kw: null, after: 'advance', forced: true }]);
add(/^units can \[?disembark\]? from your \[?transport\]? after it has \[?advanced\]?\.?$/i, () => [{ k: 'transport.disembarkAs', mode: 'shock', kw: null, after: 'advance', forced: true }]);
add(/^units that do so make an? \[?shock disembark move\]? \(core rules, \[?18\.07\]?\s*\) for that disembarkation\.?$/i, () => [{ k: 'note' }]);
add(/^(?:until the end of the (?:phase|turn),? )?add (\d) to the objective control characteristic of models in your unit\.?$/i, m => [{ k: 'unit.stat', stat: 'OC', n: +m[1] }]);
add(/^(?:until the end of the (?:phase|turn),? )?models in your unit have the \[?feel no pain (\d)\+\]? ability against \[?psychic\]? attacks\.?$/i, m => [{ k: 'unit.fnp', x: +m[1], vs: 'psychic' }]);
add(new RegExp(String.raw`^each time a unit \[?disembarks\]? from your unit after it has made a \[?normal move\]?, your unit makes an \[?assault disembark move\]? ` + ADIS + String.raw`for that disembarkation\.?$`, 'i'), () => [{ k: 'transport.disembarkAs', mode: 'assault', kw: null, after: 'normal', forced: true }]);
add(/^each time a unit \[?disembarks\]? from your unit after it has made a \[?normal move\]?, your unit is still eligible to declare a charge this turn\.?\s*®?$/i, () => [{ k: 'note' }]);
const UPX = String.raw`(?:until the end of the (?:phase|turn),? )?`;
add(new RegExp('^' + UPX + String.raw`each time your unit makes a ranged attack that targets a unit that (can|cannot) \[?fly\]?, add (\d) to the hit roll\.?$`, 'i'), m => [{ k: 'atk.mod', scope: 'ranged', stat: 'to hit', n: +m[2], cond: m[1].toLowerCase() === 'can' ? { kw: ['FLY'] } : { notKw: ['FLY'] } }]);
add(new RegExp('^' + UPX + String.raw`attacks allocated to your unit have -(\d) d\.?$`, 'i'), m => [{ k: 'def.dmg', n: -m[1] }]);
add(new RegExp('^' + UPX + String.raw`your unit has \+(\d) to charge rolls\.?$`, 'i'), m => [{ k: 'unit.chargeMod', n: +m[1] }]);
add(new RegExp('^' + UPX + String.raw`your unit['’]s (ranged |melee )?attacks have \[?(sustained hits \d|lethal hits|devastating wounds|ignores cover)\]?\.?$`, 'i'), m => [{ k: 'atk.abil', scope: sc(m[1] || ''), abil: m[2].toUpperCase() }]);
add(new RegExp('^' + UPX + String.raw`your unit['’]s (ranged |melee )?attacks have \[?(sustained hits \d|lethal hits|devastating wounds|ignores cover|assault|heavy|torrent|twin-linked|precision)\]?,? and \[?(sustained hits \d|lethal hits|devastating wounds|ignores cover|assault|heavy|torrent|twin-linked|precision)\]?\.?$`, 'i'), m => [{ k: 'atk.abil', scope: sc(m[1] || ''), abil: m[2].toUpperCase() }, { k: 'atk.abil', scope: sc(m[1] || ''), abil: m[3].toUpperCase() }]);   // «ataques tienen [A] y [B]»
add(new RegExp('^' + UPX + String.raw`your unit['’]s (ranged |melee )?attacks have: \[?(sustained hits \d|lethal hits|devastating wounds|ignores cover)\]?\.?$`, 'i'), m => [{ k: 'atk.abil', scope: sc(m[1] || ''), abil: m[2].toUpperCase() }]);
add(new RegExp('^' + UPX + String.raw`your unit['’]s (ranged |melee )?attacks can:? re-roll (hit|wound) rolls of 1\.?$`, 'i'), m => [{ k: 'atk.rr', scope: sc(m[1] || ''), what: m[2].toLowerCase(), v: 1 }]);
add(new RegExp('^' + UPX + String.raw`your unit cannot have the benefit of cover\.?$`, 'i'), () => [{ k: 'unit.flag', flag: 'noCover' }]);
add(new RegExp('^' + UPX + String.raw`you can re-roll advance and charge rolls made for your unit\.?$`, 'i'), () => [{ k: 'unit.advReroll' }, { k: 'unit.flag', flag: 'rrCharge' }]);
add(/^until the end of the phase, models in your unit have the feel no pain (\d)\+ ability, and the feel no pain (\d)\+ ability against attacks made by battle-shocked models\.?$/i, m => [{ k: 'unit.fnp', x: +m[1], vs: 'all' }, { k: 'unit.fnp', x: +m[2], vs: 'bs' }]);
add(/^when doing so, it can move within engagement range of such models but, unless it made a charge move, cannot end that move within engagement range of them, and any desperate escape test is automatically passed \(the super-heavy walker ability does not apply while using this stratagem\)\.?$/i, () => [{ k: 'unit.imperious' }]);   // Imperious Advance (Chaos Knights): el final de movimiento ya lo impone cada tipo de movimiento
add(/^until the end of the phase, each time a model in one of your units makes a normal, advance, fall back or charge move, it can move through models and terrain features\.?$/i, () => [{ k: 'unit.mtm', types: null, models: true, enemyOnly: false, excl: [], terrain: true }]);
add(/^until the attacking unit has finished making its attacks, each time an attack targets a model in your unit, worsen the armour penetration characteristic of that attack by (\d)\.?$/i, m => [{ k: 'def.ap', n: +m[1] }]);
add(/^until the end of the phase, each time an attack made by a model in your unit is allocated to an enemy model, if your unit has the \[?eightbound\]? keyword and that enemy model is not a \[?monster\]? or \[?vehicle\]?, add 1 to the damage characteristic of that attack; if your unit has the \[?exalted eightbound\]? keyword and that enemy model is an? \[?monster\]? or \[?vehicle\]?, add 1 to the damage characteristic of that attack instead\.?$/i, () => [{ k: 'atk.mod', scope: 'all', stat: 'd', n: 1, cond: { selfKw: ['EIGHTBOUND'], notKw: ['MONSTER', 'VEHICLE'] } }, { k: 'atk.mod', scope: 'all', stat: 'd', n: 1, cond: { selfKw: ['EXALTED EIGHTBOUND'], kw: ['MONSTER', 'VEHICLE'] } }]);
add(new RegExp('^' + UPX + String.raw`add (\d) to advance and charge rolls made for your unit\.?$`, 'i'), m => [{ k: 'unit.flag', flag: 'advRollBonus', val: +m[1] }, { k: 'unit.chargeMod', n: +m[1] }]);
add(new RegExp('^' + UPX + String.raw`(?:models in )?your unit has the \[?feel no pain (\d)\+\]? ability against \[?psychic\]? attacks? and mortal wounds\.?$`, 'i'), m => [{ k: 'unit.fnp', x: +m[1], vs: 'psychic' }, { k: 'unit.fnp', x: +m[1], vs: 'mortal' }]);
add(new RegExp('^' + UPX + String.raw`models in your unit have the \[?feel no pain (\d)\+\]? ability against \[?psychic\]? attacks? and mortal wounds\.?$`, 'i'), m => [{ k: 'unit.fnp', x: +m[1], vs: 'psychic' }, { k: 'unit.fnp', x: +m[1], vs: 'mortal' }]);
add(new RegExp('^' + UPX + String.raw`models in your unit have the benefit of cover\.?$`, 'i'), () => [{ k: 'unit.flag', flag: 'benefitCover' }]);
add(/^until the end of the phase, melee weapons equipped by models in your unit have the \[?lance\]? ability and, if your unit made a \[?charge move\]? this turn, until the end of the phase, add 1 to the damage characteristic of those weapons\.?$/i, () => [{ k: 'atk.abil', scope: 'melee', abil: 'LANCE' }, { k: 'atk.mod', scope: 'melee', stat: 'd', n: 1, cond: { charged: true } }]);   // Ded Killy Construction
add(/^until the end of the phase, your unit has the \[?benefit of cover\]?\.?$/i, () => [{ k: 'unit.flag', flag: 'benefitCover' }]);   // Dust Trails
add(/^until the end of the turn, your unit is eligible to shoot and declare a charge in a turn in which it \[?fell back\]? or \[?advanced\]? \(unless it used its turbo this turn\)\.?$/i, () => [{ k: 'unit.elig', do: 'shoot and declare a charge', after: 'fellback' }, { k: 'unit.elig', do: 'shoot and declare a charge', after: 'advanced', noTurbo: true }]);   // On Da Move
add(/^until the end of the phase, ranged weapons equipped by models in your unit \(excluding \[?torrent\]? weapons\) have the (\[?anti-[a-z\-]+ \d\+\]?) and (\[?anti-[a-z\-]+ \d\+\]?) abilities\.?$/i, m => [m[1], m[2]].map(a => ({ k: 'atk.abil', scope: 'ranged', abil: a.replace(/[\[\]]/g, '').toUpperCase(), cond: { noWAbil: 'TORRENT' } })));   // Speshul Ammo
add(/^your unit[’']s ranged attacks \(excluding attacks made by weapons selected with \[?firing deck\]?\) have \[?rapid fire x\]?, where x is that attack[’']s a\.?$/i, () => [{ k: 'atk.abil', scope: 'ranged', abil: 'RAPID FIRE A', cond: { noWAbil: 'FIRING DECK' } }]);   // Brutal Broadside
add(/^until the end of the phase, each time a model in your unit targets an \[?infantry\]? unit with a ranged weapon, that weapon has the \[?blast\]? ability\.?$/i, () => [{ k: 'atk.abil', scope: 'ranged', abil: 'BLAST', cond: { kw: ['INFANTRY'] } }]);   // Deck Fraggers
add(/^until the end of the phase, each time a model in your unit makes an attack that targets an enemy unit within range of the loot objective, you can re-roll the \[?wound roll\]?\.?$/i, () => [{ k: 'atk.rr', what: 'wound', v: 'all', scope: 'all', cond: { lootTgt: true } }]);   // Bash And Grab
add(/^until the start of your next command phase, the \[?waaagh!?\]? is active for your unit, even if you have already called a waaagh! this battle\.?$/i, () => [{ k: 'unit.flag', flag: 'riledUp' }]);   // Grab And Bash

add(new RegExp('^' + UPX + String.raw`each time an attack is allocated to your unit, halve the damage characteristic of that attack\.?$`, 'i'), () => [{ k: 'def.dmgHalve' }]);
add(new RegExp('^' + UPX + String.raw`each time your unit advances, do not make an advance roll for it\. instead, until the end of the phase, add (\d)" to the move characteristic of your unit\.?$`, 'i'), m => [{ k: 'unit.noAdvRoll' }, { k: 'unit.stat', stat: 'M', n: +m[1] }]);
add(/^until the end of the phase, each time a model in an? \[?emperor['’]s children character\]? unit from your army that is not your army['’]s favoured champions makes an attack, add 1 to the strength characteristic of that attack\.?$/i, () => [{ k: 'ecJealous' }]);
add(/^until the end of the phase, each time a model in your unit is destroyed, if that model has not fought this phase, roll one d6, adding 1 to the result if your unit is your army['’]s \[?favoured champions\]?\. on an? (\d)\+, do not remove the destroyed model from play; it can fight after the attacking unit has finished making its attacks, and is then removed from play\.?$/i, m => [{ k: 'fodMod', n: 1, fav: true }, { k: 'fightOnDeath', roll: +m[1] }]);
add(/^if your unit is not your army['’]s \[?favoured champions\]?, you can re-roll the dice to determine the distance of that surge move\.?$/i, () => [{ k: 'move.rrNotFav' }]);
add(/^until the end of the phase, each time your unit makes an attack that targets your \[?vendetta\]? target, add 1 to the wound roll\.?$/i, () => [{ k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, cond: { tflag: 'vendettaOf', tflagVal: 'self' } }]);
add(/^until the end of the phase, each time a model in your unit is destroyed, if that model has not fought this phase, roll one d6, adding 1 to the result if your unit is wholly within your army['’]s \[?flow of magic\]?: on an? (\d)\+, do not remove it from play; that destroyed model can fight after the attacking unit has finished making its attacks, and is then removed from play\.?$/i, m => [{ k: 'fodMod', n: 1, flow: true }, { k: 'fightOnDeath', roll: +m[1] }]);
add(/^each unit on the battlefield that is within your army['’]s \[?shadow of chaos\]? must take a battle-shock test, subtracting 1 from that test if they are \[?below half-strength\]?\.?$/i, () => [{ k: 'shadowBS' }]);
add(/^designer['’]s note: this stratagem forces all friendly and enemy units alike within your army['’]s \[?shadow of chaos\]? to take a battle-shock test\. this can allow a chaos daemons player to heal units from their army through the \[?daemonic manifestation\]? army rule, at the risk of causing some of their own units to become battle-shocked\.?$/i, () => [{ k: 'noop' }]);
add(/^select no man['’]s land or your opponent['’]s deployment zone, or spend one \[?flux token\]? and select both; until the end of the phase, the selected areas of the battlefield are within your army['’]s \[?shadow of chaos\]?\.?$/i, () => [{ k: 'shadowAreas' }]);
add(/^this can allow a chaos daemons player to heal units from their army through the \[?daemonic manifestation\]? army rule, at the risk of causing some of their own units to become battle-shocked\.?$/i, () => [{ k: 'noop' }]);
add(/^until the end of the phase, after an enemy unit takes a \[?battle-shock test\]? as a result of the \[?melancholic miasma\]? detachment rule, select one other enemy unit within (\d+)" of your unit; that enemy unit must take a \[?battle-shock test\]?\.?$/i, m => [{ k: 'plagueWoes', dist: +m[1] }]);
add(/^that objective marker is said to be \[?corrupted\]? and remains under your control, even if you have no models within range of it, until your opponent controls it at the start or end of any turn\.?$/i, () => [{ k: 'obj.corrupt' }]);
add(/^in addition, while an objective marker is \[?corrupted\]? and under your control, the area of the battlefield within (\d+)" of that objective marker is considered to be within your army['’]s \[?shadow of chaos\]?\.?$/i, m => [{ k: 'obj.corruptShadow', dist: +m[1] }]);
add(new RegExp(String.raw`^units that do so make an? \[?shock disembark move\]? ` + ADIS + String.raw`for that disembarkation\.?$`, 'i'), () => [{ k: 'note' }]);
add(new RegExp(String.raw`^until the end of the (?:phase|turn), you can re-roll advance rolls made for your \[?transport\]?, and units can \[?disembark\]? from your \[?transport\]? even though it \[?advanced\]?\.?$`, 'i'), () => [{ k: 'unit.advReroll' }, { k: 'transport.disembarkAs', mode: 'shock', kw: null, after: 'advance', forced: true }]);
add(/^units embarked within your unit can make an \[?assault disembark move\]?\.?$/i, () => [{ k: 'transport.disembarkAs', mode: 'assault', kw: null, after: 'normal', forced: false }]);
add(/^your unit['’]s attacks that target an? \[?battle-shocked\]? unit have \[?([A-Z][A-Z\- ]*?)\]?\.?$/i, m => [{ k: 'atk.abil', scope: 'all', abil: m[1].toUpperCase(), cond: { bs: true } }]);
add(/^your unit has (\d)\+ \[?insv\]?\.?$/i, m => [{ k: 'unit.inv', x: +m[1] }]);
add(/^your unit has \+(\d) to advance rolls\.?$/i, m => [{ k: 'unit.advRollBonus', n: +m[1] }]);
add(/^(?:until the end of the (?:phase|turn),? )?each time an attack is allocated to your unit, subtract (\d) from the damage characteristic of that attack\.?$/i, m => [{ k: 'def.dmg', n: -m[1] }]);
add(/^ranged attacks that target your unit fail on an unmodified \[?hit roll\]? of 1-(\d)\.?$/i, m => [{ k: 'def.failHit', max: +m[1], scope: 'ranged' }]);
add(/^until the end of the turn, your unit is eligible to shoot and \[?declare a charge\]?\.?$/i, () => [{ k: 'unit.elig', do: 'shoot', after: 'fellback' }, { k: 'unit.elig', do: 'declare a charge', after: 'fellback' }]);
add(/^your unit has:? \[?stealth\]?\. -(\d)"? \[?detection range\]?\.?$/i, m => [{ k: 'unit.abil', abil: 'STEALTH' }, { k: 'unit.detection', n: -m[1] }]);
add(/^when a model in your unit is \[?destroyed\]?, if your unit has not been \[?selected to fight\]? this phase, roll one d6, with \+1 to that roll if your unit is \[?engaged\]? with an enemy unit within range of your vowed objective: on an? (\d)\+, do not remove that model from the battlefield\.?$/i, m => [{ k: 'unit.lingerOnDeath', need: +m[1], vowed: true }]);   // Duty Unto Death
add(/^when your unit has fought, or at the end of the phase \(whichever comes first\), that model is removed from the battlefield\.?$/i, () => []);   // Duty Unto Death (el motor retira el modelo al luchar la unidad o al acabar la fase)
add(/^when a model in your unit is \[?destroyed\]?, if your unit has not been \[?selected to fight\]? this phase, roll one d6: on an? (\d)\+, do not remove that model from the battlefield\.?$/i, m => [{ k: 'unit.lingerOnDeath', need: +m[1] }]);
add(/^when your unit has fought, or at the end of the phase \(whichever comes first\), that model is removed from the battlefield\.?$/i, m => [{ k: 'note' }]);
add(/^until the end of the phase, each time an enemy model within \[?engagement range\]? of your unit selects targets(?: for its attacks)?, it must select your unit as the target of its attacks\.?$/i, m => [{ k: 'unit.taunt', mode: 'must' }]);
add(/^until the end of the phase, each time an enemy model within \[?engagement range\]? of your unit selects targets for its attacks, it can only target your unit if there are no eligible \[?([A-Z ]+?)\]? targets for those attacks\.?$/i, m => [{ k: 'unit.taunt', mode: 'unlessKw', kw: m[1].toUpperCase() }]);
add(/^until the end of the (?:phase|turn), enemy units that are set up on the battlefield as reinforcements cannot be set up within (\d+)" of your unit\.?$/i, m => [{ k: 'unit.noEnemySetup', dist: +m[1] }]);
add(/^until the end of the (?:phase|turn), your unit is eligible to shoot ?in ?a turn in which it advanced or fell back\.?$/i, m => [{ k: 'unit.elig', do: 'shoot', after: 'advanced' }, { k: 'unit.elig', do: 'shoot', after: 'fellback' }]);
add(/^until the end of the (?:phase|turn), your unit is eligible to shoot and declare a charge in a turn in which it advanced or fell back\.?$/i, m => ['advanced', 'fellback'].flatMap(a => [{ k: 'unit.elig', do: 'shoot', after: a }, { k: 'unit.elig', do: 'declare a charge', after: a }]));
const MV_T = { normal: 'normal', advance: 'advance', 'fall back': 'fallback', charge: 'charge' };
add(/^until the end of the (?:phase|turn), each time a model in your unit makes (?:a move|an? ([a-z, ]+?) move), it can move (horizontally )?through (enemy )?(models|terrain features)(?: \(excluding \[?([A-Z]+?)S?\]?(?: and \[?([A-Z]+?)S?\]?)?(?: models)?\s*\))?(?: and sections of \[?terrain features\]? that are (\d+)" or less in height)?\.?$/i, m => {
  const types = m[1] ? (m[1].toLowerCase().match(/normal|advance|fall back|charge/g) || []).map(x => MV_T[x]) : []; const isTerr = /terrain/i.test(m[4]);
  return [{ k: 'unit.mtm', types: types.length ? types : null, models: !isTerr, enemyOnly: !!m[3], excl: [m[5], m[6]].filter(Boolean).map(x => x.toUpperCase()), terrain: isTerr ? true : (m[7] ? +m[7] : null) }]; });
add(/^until the end of the phase, each time (?:a model in )?your unit makes an? ([a-z, ]+?) move, it can move through models \(excluding \[?([A-Z]+?)S?\]? models\) and terrain features\.?$/i, m => [{ k: 'unit.mtm', types: (m[1].toLowerCase().match(/normal|advance|fall back|charge/g) || []).map(x => MV_T[x]), models: true, enemyOnly: false, excl: [m[2].toUpperCase()], terrain: true }]);
add(/^until the end of the phase, each time (?:a model in )?your unit makes an? ([a-z, ]+?) move, it can move (?:through|over) friendly ([A-Z]+) and ([A-Z]+) models(?: and sections of terrain features that are (\d+)" or less in height| and terrain features that are (\d+)" or less in height as if they were not there)\.?$/i, m => [{ k: 'unit.mtm', types: (m[1].toLowerCase().match(/normal|advance|fall back|charge/g) || []).map(x => MV_T[x]), models: false, enemyOnly: false, excl: [], terrain: +(m[4] || m[5]) }]);
add(/^you can ignore any or all modifiers to (?:your unit['’]s|this model['’]s|its) move characteristic and to advance and charge rolls made for (?:it|your unit)\.?$/i, () => [{ k: 'unit.flag', flag: 'ignoreNegMods' }]);
add(/^(?:until the end of the phase, )?models in your unit have a leadership characteristic of (\d)\+ and each time a model in your unit makes an attack, add 1 to the hit roll\.?$/i, m => [{ k: 'unit.stat', stat: 'Ld', set: +m[1] }, { k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1 }]);
add(/^(?:until the end of the phase, )?models in your unit have a leadership characteristic of (\d)\+\.?$/i, m => [{ k: 'unit.stat', stat: 'Ld', set: +m[1] }]);
add(/^(?:until the end of the phase, )?the objective control characteristic of models in your unit is (\d)\.?$/i, m => [{ k: 'unit.stat', stat: 'OC', set: +m[1] }]);
add(/^(?:until the end of the phase, )?each time a model in your unit makes an attack, re-roll a wound roll of 1\. while your unit is within range of an objective marker you control, you can re-roll the wound roll instead\.?$/i, () => [{ k: 'atk.rr', what: 'wound', v: 1, scope: 'all' }, { k: 'atk.rr', what: 'wound', v: 'all', scope: 'all', cond: { selfObjMine: true } }]);
add(/^each time you target (?:this|your) unit with the fire overwatch stratagem, hits are scored on unmodified hit rolls of (\d)\+ when resolving that stratagem\.?$/i, m => [{ k: 'unit.flag', flag: 'snapMinHit', val: +m[1] }]);
add(/^each time the bearer['’]s unit makes a normal, advance, fall back or charge move, ignore any vertical distance when determining the total distance the bearer can be moved during that move\.?$/i, () => [{ k: 'unit.flag', flag: 'ignoreVert' }]);
add(/^(?:until the end of the (?:phase|turn), )?your unit can: re-roll advance rolls\.?$/i, () => [{ k: 'unit.advReroll' }]);
add(/^re-roll charge rolls\.?$/i, () => [{ k: 'unit.rrCharge' }]);
add(/^(?:until the end of the (?:phase|turn), )?each time an attack is allocated to your unit, subtract (\d) from that attack['’]s damage characteristic\.?$/i, m => [{ k: 'def.dmg', n: -m[1] }]);
add(/^(?:until the end of the (?:phase|turn), )?your unit has \[?feel no pain (\d)\+\]? against \[?psychic\]? attacks and mortal wounds\.?$/i, m => [{ k: 'unit.fnp', x: +m[1], vs: 'psychic' }, { k: 'unit.fnp', x: +m[1], vs: 'mortal' }]);
add(/^(?:until the end of the (?:phase|turn), )?your unit['’]s attacks that target an? ([A-Z]+) unit can: re-roll hit rolls of 1 re-roll wound rolls of 1\.?$/i, m => [{ k: 'atk.rr', what: 'hit', v: 1, scope: 'all', cond: { kw: [m[1]] } }, { k: 'atk.rr', what: 'wound', v: 1, scope: 'all', cond: { kw: [m[1]] } }]);
add(/^until the end of the (?:phase|turn), all models in your unit(?:['’]s unit)? have an? (\d)\+ invulnerable save\.?$/i, m => [{ k: 'unit.inv', x: +m[1] }]);
add(/^(?:until the end of the phase, )?your unit: can re-roll advance rolls\.?$/i, () => [{ k: 'unit.advReroll' }]);
add(/^can re-roll charge rolls\.?$/i, () => [{ k: 'unit.rrCharge' }]);
add(/^when your unit is selected to make an advance move, that advance move does not prevent your unit from being eligible to declare a charge\.?$/i, () => [{ k: 'unit.elig', do: 'declare a charge', after: 'advanced' }]);
add(/^when your unit is selected to make a fall-back move, that fall-back move does not prevent your unit from being eligible to shoot and eligible to declare a charge\.?$/i, () => [{ k: 'unit.elig', do: 'shoot', after: 'fellback' }, { k: 'unit.elig', do: 'declare a charge', after: 'fellback' }]);
add(/^when doing so, it can move within \[?engagement range\]? of (?:such|enemy) models,? but,? (?:unless (?:that move was|it is making) a charge move, )?(?:it )?cannot end that move within \[?engagement range\]? of them(, and any \[?desperate escape test\]? is automatically passed)?\.?$/i, m => m[1] ? [{ k: 'unit.mtmDesp' }] : [{ k: 'note' }]);
add(/^if your unit is within 12" of one or more friendly \[?chaplain\]? models, or if it is below \[?starting strength\]?, it can move up to 6" instead\.?$/i, () => []);   // Furious Onslaught (parte 2: se evalúa en cada pile-in con flags.pileFO)
add(/^in either case, it can only do so provided your unit ends that pile-in move in \[?unit coherency\]? and within \[?engagement range\]? of one or more enemy units\.?$/i, () => []);   // Furious Onslaught (parte 3: comprobada en pileIn)
add(/^until the end of the phase, each time a model in your unit makes a pile-in move, it can move up to d3\+3" instead of up to 3"\.?$/i, () => [{ k: 'unit.flag', flag: 'pileFO' }]);   // Furious Onslaught (parte 1)
add(/^until the end of the phase, each time a model in your unit makes a pile-in move, it can move up to d3\+(\d)" instead of up to (\d)"\.?$/i, m => [{ k: 'unit.pileD3', n: +m[1] }]);
add(/^your unit['’]s (ranged |melee )?(?:attacks|weapons):\s*have \+(\d+)(?:")? ?(s|a|r)\.?$/i, m => { const sc = m[1] ? m[1].trim().toLowerCase() : 'all', n = +m[2], st = m[3].toLowerCase();
  return [st === 's' ? { k: 'atk.mod', scope: sc, stat: 's', n } : st === 'a' ? { k: 'wep.A', scope: sc, n } : { k: 'wep.R', scope: sc, n }]; });
add(/^until the end of the (?:phase|turn), add (\d+)" to the move characteristic of your models and add (\d+) to \[?advance rolls\]? made for those model[’']s units\.?$/i, m => [{ k: 'unit.moveBonus', n: +m[1] }, { k: 'unit.advRollBonus', n: +m[2] }]);
add(/^that (?:fall-back |advance )?move does not prevent your unit from being \[?eligible to shoot\]? and \[?eligible to declare a charge\]?\.?$/i, () => [{ k: 'unit.elig', do: 'shoot', after: 'any' }, { k: 'unit.elig', do: 'declare a charge', after: 'any' }]);
add(/^that (?:fall-back |advance )?move does not prevent your unit from being \[?eligible to (shoot|declare a charge)\]?(?: ?\/ ?\[?(shoot|declare a charge)\]?)?\.?$/i, m => [m[1], m[2]].filter(Boolean).map(d => ({ k: 'unit.elig', do: d.toLowerCase(), after: 'any' })));
add(/^that action does not prevent your unit from being \[?eligible to shoot\]?\.?$/i, m => [{ k: 'unit.shootAfterAction' }]);
add(/^(?:those|that) (?:ranged )?(?:attacks?) (?:does|do) not prevent your unit from being \[?hidden\]?\.?$/i, m => [{ k: 'unit.keepHidden' }]);
add(/^(?:those|that) (?:ranged )?attacks? (?:does|do) not prevent your unit from being \[?eligible to start an action\]?\.?$/i, m => [{ k: 'unit.actionAfterShoot' }]);
add(/^(?:in a turn your unit made an? (?:advance|fall-back)(?:\/(?:advance|fall-back))? move, )?that move does not prevent your unit from being \[?eligible to start an action\]?\.?$/i, m => [{ k: 'unit.actionAfterMove' }]);

function splitSentences(t) { return clean(t).replace(/(re-roll a hit roll of 1)\.\s+(if the target of that attack is within range of an objective marker, you can re-roll the hit roll instead)/i, '$1; $2').replace(/(and select both)\.\s+(until the end of the phase, the selected areas)/i, '$1; $2').replace(/(flow of magic\]?: on an? \d\+, do not remove it from play)\.\s+(that destroyed model can fight)/i, '$1; $2').replace(/(not a \[?monster\]? or \[?vehicle\]?, add 1 to the damage characteristic of that attack)\.\s+(if your unit has the \[?exalted eightbound\]? keyword and that enemy model is )a\[? ?(monster\]? or)/i, '$1; $2a [$3').replace(/(\(excluding blast attacks\) have: close-quarters)\.\s+(ignores cover)/i, '$1 and $2').replace(/(add 1 to the attacks)\.\s+(strength and damage characteristics of that character model['’]s melee weapons)/i, '$1, $2').replace(/(not within engagement range of one or more enemy units, it can make a normal move of up to 6"[^.]*? if it is a \[?mounted\]? unit)\.\s+(otherwise, your unit can make a fall back move)/i, '$1; $2').replace(/(when your unit uses the \[?dark pacts\]? ability, your unit['’]s \[?ranged attacks\]? have: \[?lethal hits\]?)\.\s+\[?sustained hits 1\]?/i, '$1 and sustained hits 1').replace(/(select one enemy unit within 3["”] of your model)\.\s+(roll a number of d6 equal to the number of wounds your model has lost)/i, '$1 and $2').replace(/(is (marked|hated) until the end of the battle)[.:]\s+(?:while a unit is \w+,\s*)?(friendly )/i, '$1: while a unit is $2, $3').replace(/(attacks that target) an? (?:marked|hated) unit/i, '$1 that unit').replace(/(within range of an \[?objective\]? can: re-roll \[?hit rolls\]? of 1)\.\s+(re-roll \[?wound rolls\]? of 1)/i, '$1 and $2').replace(/\. lf (?!your unit is)/g, ". If ").replace(/(each time a model in your unit makes[^]*?)\. If your unit is (\[?below[^,]*?, [^.]*? as well)/gi, '$1. lf your unit is $2').split(/(?<=[.])\s+(?!\[?On an? \d)(?=[A-Z\[])/).map(s => s.trim()).filter(Boolean); }
// ---- Estados de unidad definidos en el propio texto ("While a unit is pinned, subtract 2" from its Move ...") ----
const STATE_DUR = t => /start of your next (?:command phase|turn)/i.test(t) ? 'nextCommand' : /start of your next shooting phase/i.test(t) ? 'nextShoot' : /end of your opponent['’]s next turn/i.test(t) ? 'endOppTurn' : /end of the turn/i.test(t) ? 'turn' : /end of the phase/i.test(t) ? 'phase' : null;
function stateOpsOf(def) {
  const t = def.replace(/\[|\]/g, ''), ops = []; let x, rest = t;
  if ((x = /subtract (\d)"? from (?:its|that unit['’]s) move characteristic/i.exec(t))) { ops.push({ k: 'unit.moveBonus', n: -x[1] }); rest = rest.replace(x[0], ''); }
  if ((x = /subtract (\d) from (advance and )?charge rolls made for (?:it|that unit)/i.exec(t))) { if (x[2]) ops.push({ k: 'unit.advRollBonus', n: -x[1] }); ops.push({ k: 'unit.chargeMod', n: -x[1] }); rest = rest.replace(x[0], ''); }
  else if ((x = /subtract (\d) from advance and charge rolls made for (?:it|that unit)/i.exec(t))) { ops.push({ k: 'unit.advRollBonus', n: -x[1] }, { k: 'unit.chargeMod', n: -x[1] }); rest = rest.replace(x[0], ''); }
  if ((x = /(?:each time a model in that unit makes an? (ranged )?attack, subtract (\d) from the hit roll|that unit['’]s attacks have -(\d) to hit rolls)/i.exec(t))) { ops.push({ k: 'atk.mod', scope: x[1] ? 'ranged' : 'all', stat: 'to hit', n: -(x[2] || x[3]) }); rest = rest.replace(x[0], ''); }
  if ((x = /that unit has -(\d)"? m(?:ove)?\b/i.exec(t))) { ops.push({ k: 'unit.moveBonus', n: -x[1] }); rest = rest.replace(x[0], ''); }
  return rest.replace(/[\s,.]+|and/gi, '') ? null : ops;     // si queda texto sin interpretar, no se automatiza
}
function stateDefsOf(text) {
  const defs = {}; const t = (text || '').replace(/\n/g, ' ');
  for (const m of t.matchAll(/while an? unit is (\w+),\s+([^]*?)(?:\.\s|\.?$)/gi)) { const o = stateOpsOf(m[2]); if (o && o.length) defs[m[1].toLowerCase()] = o; }
  return defs;
}
const STATE_AT = '(the start of your next (?:command phase|turn|shooting phase)|the end of your opponent[’\']s next turn|the end of the (?:phase|turn))';
// Fragmento de lista tras 'can:'/'have:' (sin sujeto propio): hereda la cabecera
const isListFrag = t => !/^or:?\b/i.test(t.replace(/\[|\]/g, '')) && (!/\b(?:your|enemy|unit|units|model|models|until|if|each|when|while|that|select|roll|then|opponent|this|it|they)\b/i.test(t.replace(/\[|\]/g, '')) || /^re-roll /i.test(t.replace(/\[|\]/g, '')) && !/\b(?:your|enemy|unit|until|if)\b/i.test(t));

// ===== DRUKHARI Pain (Empowered) =====
add(/^until the end of the phase, add 1 to the attacks and strength characteristics of (?:your unit['’]s|melee weapons equipped by models in your unit's) melee weapons\.?$/i, () => [{ k: 'wep.A', scope: 'melee', n: 1 }, { k: 'atk.mod', scope: 'melee', stat: 's', n: 1 }]);
add(/^until the end of the phase, each time a model in your unit makes a melee attack, improve the strength and armour penetration characteristics of that attack by 1\.?$/i, () => [{ k: 'atk.mod', scope: 'melee', stat: 's', n: 1 }, { k: 'atk.mod', scope: 'melee', stat: 'ap', n: 1 }]);
add(/^until the end of the phase, each time a model in your unit makes an attack, re-roll a wound roll of 1\. if the target is within range of an objective marker, you can re-roll the wound roll instead\.?$/i, () => [{ k: 'atk.rr', what: 'wound', v: 1, scope: 'all', cond: {} }, { k: 'atk.rr', what: 'wound', v: 'all', scope: 'all', cond: { tgtObj: true } }]);
add(/^until the end of the phase, your unit is eligible to declare a charge in a turn in which it advanced or fell back\.?$/i, () => [{ k: 'unit.elig', do: 'declare a charge', after: 'advanced' }, { k: 'unit.elig', do: 'declare a charge', after: 'fellback' }]);
add(/^until the end of the phase, weapons equipped by models in your unit \(excluding [^)]*\) have the \[?lethal hits\]? and \[?precision\]? abilities\.?$/i, () => [{ k: 'atk.abil', scope: 'all', abil: 'LETHAL HITS', cond: { notWep: /blast pistol|blaster|dark lance/i } }, { k: 'atk.abil', scope: 'all', abil: 'PRECISION', cond: { notWep: /blast pistol|blaster|dark lance/i } }]);
add(/^your unit['’]s attacks that target a unit within range of an \[?objective\]? can: re-roll \[?hit rolls\]? of 1(?: and re-roll \[?wound rolls\]? of 1)?\.?$/i, m => [{ k: 'atk.rr', what: 'hit', v: 1, scope: 'all', cond: { tgtObj: true } }].concat(/wound/i.test(m[0]) ? [{ k: 'atk.rr', what: 'wound', v: 1, scope: 'all', cond: { tgtObj: true } }] : []));
add(/^until the end of the phase, models in (?:that|your) unit have the \[?deep strike\]? ability\.?$/i, () => [{ k: 'unit.abil', abil: 'DEEP STRIKE' }]);
add(/^until the end of the phase, each time (?:one of those units|your unit) advances, do not make an advance roll for it\.?$/i, () => [{ k: 'unit.noAdvRoll' }]);
add(/^until the end of the phase, \[?psychic\]? weapons equipped by models in your unit have the \[?(devastating wounds|lethal hits|sustained hits \d|hazardous)\]? ability\.?$/i, m => [{ k: 'atk.abil', scope: 'all', abil: m[1].toUpperCase(), cond: { wAbil: 'PSYCHIC' } }]);
add(/^until the end of the phase, \[?([A-Z][A-Z ]+?)\]? models in your unit have a (\d)\+ invulnerable save\.?$/i, m => [{ k: 'unit.inv', x: +m[2], mkw: m[1].toUpperCase() }]);
add(/^until the end of the phase, each time a \[?([A-Z][A-Z ]+?)\]? model in your unit makes a (melee|ranged) attack, add 1 to the wound roll\.?$/i, m => [{ k: 'atk.mod', scope: m[2].toLowerCase(), stat: 'to wound', n: 1, selfKw: m[1].toUpperCase() }]);
add(/^until the end of the phase, each time a model in (?:one of )?(?:those|your) units? makes an attack, add 1 to the wound roll\.?$/i, () => [{ k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1 }]);
add(/^until the end of the phase, each time your unit makes an attack that targets a visible enemy unit within (\d+)", you can re-roll the hit roll\.?$/i, m => [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all', cond: { within: +m[1], vis: true } }]);
add(/^until the end of the phase, each time an? \[?([A-Z][A-Z ’']+?)\]? model in your unit makes an attack that targets an eligible unit within (\d+)", improve the strength and armour penetration characteristics of that attack by 1\.?$/i, m => [{ k: 'atk.mod', scope: 'all', stat: 's', n: 1, selfKw: m[1].toUpperCase(), cond: { within: +m[2] } }, { k: 'atk.mod', scope: 'all', stat: 'ap', n: 1, selfKw: m[1].toUpperCase(), cond: { within: +m[2] } }]);
add(/^until the end of the phase, if the target is within range of an objective marker, you can re-roll the wound roll instead\.?$/i, () => [{ k: 'atk.rr', what: 'wound', v: 'all', scope: 'all', cond: { tgtObj: true } }]);
add(/^until the end of the phase, you can re-roll advance and charge rolls made for your unit\.?$/i, () => [{ k: 'unit.advReroll' }, { k: 'unit.flag', flag: 'rrCharge' }]);
// Correcciones de OCR en las cartas de estratagema (‘ina’ → ‘in a’, ‘|GNORES’ → ‘IGNORES’, ‘aCULEXUS’ → ‘a CULEXUS’)
function fixOcr(t) { return String(t || '').replace(/\|GNORES/g, 'IGNORES').replace(/\b(model|shoot|ina|turn|unit|in)(?= ina\b)/g, '$1').replace(/\bina\b/g, 'in a').replace(/\b(a|an|the) ?(CULEXUS|CALLIDUS|EVERSOR|VINDICARE)\b/g, '$1 $2').replace(/\ba(?=[A-Z]{4,}\b)/g, 'a '); }
// Normaliza «your VEHICLE unit» / «that ARMIGER unit» / «Your TRANSPORT» → «your unit» (el filtro de palabras clave ya lo aplica la selección de objetivo de la estratagema)
function fixSubj(t) { return t.replace(/\b(your|that|those|the|this) ((?:[A-Z][A-Z'’\-]*(?: [A-Z][A-Z'’\-]*)*)|TRANSPORT) (unit|units|model|models)\b/g, (m, a, k, n) => a + ' ' + n).replace(/\b([Yy]our) TRANSPORT\b/g, '$1 unit'); }
// ¿el modelo tiene la palabra clave? Propia del modelo (p. ej. un CHARACTER agregado) o, si es modelo corriente, la de su unidad
function mHas(u, m, kw) { return U.modelKw(m).includes(kw) || (!U.modelKw(m).length ? U.unitKeywords(u).has(kw) && !U.alive(u).some(x => U.modelKw(x).includes(kw)) || (U.unitKeywords(u).has(kw) && !U.alive(u).some(x => U.modelKw(x).length)) : false); }
function parseEffect(text) {   // si con corchetes quedan frases sin parsear, reintenta sin ellos (los textos oficiales marcan palabras clave con [ ]) y se queda con el mejor resultado
  const r1 = parseEffect0(text); if (!r1.unparsed.length || typeof text !== 'string' || !/[\[\]]/.test(text)) return r1;
  const r2 = parseEffect0(text.replace(/\[|\]/g, '')); return r2.unparsed.length < r1.unparsed.length ? r2 : r1;
}
function parseEffect0(text) {
  text = fixOcr(text); if (typeof text === 'string') text = text.replace(/(:)\s*\n\s*•\s*/g, '$1 ').replace(/\n\s*•\s*/g, '\n'); if (typeof text === 'string') text = text.replace(/weapons equipped by your unit\b/gi, 'weapons equipped by models in your unit');
  let listHdr = null, listRaw = ''; const sdefs = stateDefsOf(text);
  const ops = [], unparsed = []; let duration = durationOf(text || '');
  let hdr = null;   // cabecera "Your unit's ranged attacks: Have X." → los fragmentos "Have Y." siguientes heredan su ámbito
  let lastStart = 0, lastEnd = 0, curStart = 0;
  for (const s0 of splitSentences(text || '')) {
    lastStart = curStart; lastEnd = ops.length; curStart = ops.length;
    { const hm = /^(your unit['’]s (?:ranged |melee |torrent )?(?:attacks|weapons)):\s*/i.exec(s0.replace(/\[|\]/g, '')); if (hm) hdr = hm[1]; }
    { const lm = /^(.*?\b(?:can|have)(?: ignore modifiers to(?: your unit['’]s)?)?):\s+\S/i.exec(s0.replace(/\[|\]/g, '')); if (lm && /\b(?:your|enemy|that|this)\b/i.test(lm[1])) { listHdr = lm[1]; listRaw = s0.slice(0, s0.indexOf(':')); } else if (!isListFrag(s0)) listHdr = null; }
    const frag = hdr && /^(?:do not )?have /i.test(s0.replace(/\[|\]/g, '')) ? hdr + ': ' + s0 : (listHdr && !(typeof process !== "undefined" ? process.env : {}).NOLIST && isListFrag(s0) ? listRaw + ': ' + s0 : s0);
    const s = frag.replace(/^(?:until the end of the (?:phase|turn),? )/i, m => m);
    let done = false;
    { const sg = /^(?:in addition, |when doing so, )?if your unit is (riled up|righteous),? (.+?)(?:,? (as well|instead))?\.?$/i.exec(s0.replace(/\[|\]/g, '')); if (sg) { const sub = parseEffect(sg[2]); if (sub.ops.length && !sub.unparsed.length) { if (sg[3] && /instead/i.test(sg[3]) && !sub.ops.some(o => o.cond)) for (let i = lastStart; i < lastEnd; i++) ops[i] = { ...ops[i], notState: sg[1].toLowerCase() }; ops.push(...sub.ops.map(o => ({ ...o, needState: sg[1].toLowerCase() }))); continue; } } }
    { const sc = s0.replace(/\[|\]/g, '').replace(/\s*:\s*while a unit is.*$/i, '');   // "X is suppressed until ...: While a unit is suppressed, ..." → parte de aplicación
      const dm = /^while an? unit is (\w+),/i.exec(sc); if (dm && sdefs[dm[1].toLowerCase()]) continue;                       // definición ya consumida
      let sm = new RegExp('^(?:until ' + STATE_AT + ',? )?(?:that enemy unit|that unit|it) is (\\w+?)(?: until ' + STATE_AT + ')?\\.?$', 'i').exec(sc);
      if (sm && sdefs[sm[2].toLowerCase()]) { ops.push({ k: 'state', name: sm[2].toLowerCase(), dur: STATE_DUR(sm[1] || sm[3] || ''), ops: sdefs[sm[2].toLowerCase()].map(o => ({ ...o })), onSel: !/^(?:until [^,]*,? )?it is /i.test(sc) }); continue; }
      sm = new RegExp('^that enemy unit (?:must take|takes) a battle-shock test;? if the test is failed, until ' + STATE_AT + ',? it is (\\w+)\\.?$', 'i').exec(sc);
      if (sm && sdefs[sm[2].toLowerCase()]) { ops.push({ k: 'sel.battleshock', mod: 0 }, { k: 'state', name: sm[2].toLowerCase(), dur: STATE_DUR(sm[1]), ops: sdefs[sm[2].toLowerCase()].map(o => ({ ...o })), onSel: true, gate: 'bsFailed' }); continue; } }
    { const om = /^if your unit is within range of (?:an|one or more) objective markers?( you control)?,\s*(.+?)\.?$/i.exec(s0.replace(/\[|\]/g, ''));
      if (om) { const sub = parseEffect(om[2]); if (sub.ops.length && !sub.unparsed.length) { ops.push(...sub.ops.map(o => ({ ...o, needObj: om[1] ? 'control' : 'range' }))); if (!duration && sub.duration) duration = sub.duration; lastStart = lastEnd = ops.length; continue; } } }
    { const km = /^(?:in addition, )?if (?:your unit|it) (?:has the|is an?) ([A-Z][A-Z' ’\/]*?(?: or [A-Z][A-Z' ’\/]*?)*) (?:keywords?|unit),\s*(?:then )?(.+?)(?:,? (as well|instead))?\.?$/i.exec(s0.replace(/\[|\]/g, '').replace(/a(?=[A-Z]{3})/g, 'a '));
      if (km && !/if your unit has the \S+ keyword, (?:one model|it can)/i.test('') ) { const sub = parseEffect(km[2].replace(/^it can /i, 'Your unit can ').replace(/^it has /i, 'Your unit has ').replace(/^it suffers /i, 'Your unit suffers ')); if (sub.ops.length && !sub.unparsed.length) {
        const kws = km[1].replace(/’/g, "'").toUpperCase(); if (km[3] && /instead/i.test(km[3]) && !sub.ops.some(o => o.cond)) for (let i = lastStart; i < lastEnd; i++) ops[i] = { ...ops[i], notKw: kws };
        { const ps = [...ops].reverse().find(o => /^atk\./.test(o.k) && o.scope && o.scope !== '$prev'); ops.push(...sub.ops.map(o => ({ ...o, needKw: kws, ...(o.scope === '$prev' ? { scope: ps ? ps.scope : 'all' } : {}) }))); } if (!duration && sub.duration) duration = sub.duration; lastStart = lastEnd = ops.length; continue; } } }
    { const ua = parseUnitAttacks(s); if (ua) { ops.push(...ua); continue; } }
    let ca = /^(?:until (?:the end of the (?:phase|turn)|the start of your next command phase),? )?each time (?:a model in )?your unit makes an? |^each time an? (?:ranged |melee )?attack made by (?:a model in )?your unit targets /i.test(s) ? parseCondAttack(s) : null; if (ca && ca.some(o => o._gen) && P.some(([re]) => re.test(s))) ca = null; if (ca) { ca.forEach(o => { delete o._gen; }); ops.push(...ca); continue; }
    const pc = /^if it does,/i.test(s.replace(/\[|\]/g, '')) ? parsePactClause(s) : null; if (pc) { ops.push(...pc); continue; }
    const rm = /(?:select one enemy unit (?:\[?within engagement range of\]?|\[?engaged\]? with) your unit|^(?:if you do, )?roll one d6 for each model in your unit)/i.test(s.replace(/\[|\]/g, '')) ? parseRollMW(s) : null; if (rm) { ops.push(...rm); continue; }
    const rt0 = /^(?:when [^,]+, )?roll one d6: on an? \d/i.test(s.replace(/\[|\]/g, '')) ? parseRollTable(s) : null; if (rt0) { ops.push(...rt0); continue; }
    const mv = /can (?:then )?make an? (?:normal|surge) move/i.test(s) ? parseMove(s) : null; if (mv) { ops.push(...mv); continue; }
    for (const [re, f] of P) { const m = re.exec(s); if (m) { const o = f(m); if (o) { ops.push(...o); done = true; break; } } }
    if (!done && /^(designer's note|or:?)/i.test(s)) done = true;
    if (!done) unparsed.push(s0);
  }
  if (!duration && ops.some(o => o.k === 'unit.ddThreshold' || o.k === 'transport.disembarkAs')) duration = 'phase';
  if (!duration) { const d = ops.find(o => o.dur); if (d) duration = d.dur; }
  { const bi = ops.findIndex(o => o.k === 'bs.minusNext'); if (bi > 0) { const bj = ops.slice(0, bi).map(o => o.k).lastIndexOf('sel.battleshock'); if (bj >= 0) ops[bj] = { ...ops[bj], mod: (ops[bj].mod || 0) - 1 }; ops.splice(bi, 1); } }
  if (ops.some(o => o.k === 'mover.mustDesperate')) for (let i = 0; i < ops.length; i++) if (ops[i].k === 'unit.forceDesperate' && ops[i].hazMinus) ops[i] = { k: 'mover.hazMinus' };   // «When doing so, if that enemy unit is Battle-shocked, subtract 1…» tras «All models in that enemy unit must take a Desperate Escape test» (Khaine's Vengeance)
  { const ai = ops.findIndex(o => o.k === 'move.altIf'); if (ai > 0) { const mi = ops.slice(0, ai).map(o => o.k).lastIndexOf('move'); if (mi >= 0) ops[mi] = { ...ops[mi], altIf: { flag: ops[ai].flag, dist: ops[ai].dist } }; ops.splice(ai, 1); } }
  { const ti = ops.findIndex(o => o.k === 'selectAbil.triple'); if (ti >= 0) { ops.splice(ti, 1); const sa = ops.find(o => o.k === 'selectAbil'); if (sa) { sa.options = sa.options.concat(['SUSTAINED HITS 1 + LETHAL HITS + HAZARDOUS']); } } }
  { const ci = ops.findIndex(o => o.k === 'choose.mark'); if (ci >= 0) { const lab = o => o.k === 'atk.mod' ? 'Ballistic Skill +1 (armas a distancia)' : o.k === 'wep.A' ? 'Attacks +1 en armas RAPID FIRE' : o.k === 'unit.stat' && o.stat === 'Sv' ? 'Save +1' : o.k; const rest = ops.slice(ci + 1); ops.splice(ci, ops.length - ci, { k: 'choose', opts: rest.map(o => ({ label: lab(o), ops: [o] })) }); } }   // «Select one of the following effects»
  if (ops.some(o => o.k === 'sp.arm')) for (let i = ops.length - 1; i >= 0; i--) if (ops[i].k === 'sel.battleshock') ops.splice(i, 1);   // Specimens For The Spider: el test lo hace el gancho posterior a la lucha
  return { ops, unparsed, duration, auto: unparsed.length === 0 && ops.length > 0 };
}
// ---- aplicación ----
const U = require('./unit');
const FLAGOF = { 'riled up': 'riledUp', righteous: 'righteous' };
const hasState = (game, unit, name) => !!(unit.flags && unit.flags[FLAGOF[name] || name]);
const kwOk = (u, s) => { const ks = U.unitKeywords(u); return String(s).split(/\s+or\s+/i).some(a => ks.has(a.trim()) || a.trim().split(' ').every(w => ks.has(w))); };
function gateStates(game, eff) { if (eff.ops.some(o => o.needObj)) { const inr = game.inObjectiveRange ? game.inObjectiveRange(eff.target) : true; const ctl = (game.scenario.objectives || []).some(o => o.controller === eff.player && U.alive(eff.target).some(m => require('./terrain').inRange ? require('./terrain').inRange(m, o, game.scenario) : false)); eff.ops = eff.ops.filter(o => !o.needObj || (o.needObj === 'control' ? ctl : inr)); }
  if (eff.ops.some(o => o.nearModel)) { const G = require('./geom'), t = eff.target; const ok = o => { const nm = o.nearModel; return (nm.orBelowStart && U.strengthState(t).belowStart) || game.units.some(f => f.owner === eff.player && f.location === 'battlefield' && U.alive(f).some(fm => mHas(f, fm, nm.kw) && U.alive(t).some(am => G.hdist(am, fm) <= nm.d + 1e-9))); }; eff.ops = eff.ops.filter(o => !o.nearModel || (o.nearModel.not ? !ok(o) : ok(o))); }   // «a ≤N" de un modelo amigo X» / «a menos que…»
  if (eff.ops.some(o => o.needSyn)) { const sy = !!(game.synapseRange && game.synapseRange(eff.target)); eff.ops = eff.ops.filter(o => !o.needSyn || sy); }   // «si tu unidad está a alcance de Synapse»
  if (eff.ops.some(o => o.notState)) eff.ops = eff.ops.filter(o => !o.notState || !hasState(game, eff.target, o.notState));
  if (eff.ops.some(o => o.needKw || o.notKw)) eff.ops = eff.ops.filter(o => (!o.needKw || kwOk(eff.target, o.needKw)) && (!o.notKw || !kwOk(eff.target, o.notKw)));
  if (eff.ops.some(o => o.needState)) eff.ops = eff.ops.filter(o => !o.needState || hasState(game, eff.target, o.needState));
  if (eff.ops.some(o => o.needNear)) { const G = require('./geom'), t = eff.target; eff.ops = eff.ops.filter(o => !o.needNear || o.needNear.some(nr => game.units.some(f => f !== t && f.owner === eff.player && f.location === 'battlefield' && nr.kw.every(k => U.unitKeywords(f).has(k)) && U.alive(f).some(fm => U.alive(t).some(am => G.hdist(am, fm) <= nr.d + 1e-9))))); } }
// Límites de características tras aplicar modificadores (Rules Appendix 2): M ≥ 1, T ≥ 1, Sv/InSv no mejor que 2+, Ld entre 5+ y 8+, OC ≥ 0, A/S/D ≥ 1 (R ≥ 1)
function clampChar(stat, v) { if (typeof v !== 'number') return v; switch (stat) { case 'M': case 'T': case 'A': case 'S': case 'D': return Math.max(1, v); case 'Sv': case 'InSv': return Math.max(2, v); case 'Ld': return Math.min(8, Math.max(5, v)); case 'OC': return Math.max(0, v); default: return v; } }

// ---- Regenerate / recuperar modelos (Tyranids): ayudas compartidas por estratagemas ----
async function regenHeal(game, p, q, n) { const wnd = U.alive(q).filter(m => m.wounds < m.prof.W); if (!wnd.length) return 0; const m = wnd[0]; const g = Math.min(m.prof.W - m.wounds, n); m.wounds += g; await game.notify(`${q.name}: un modelo recupera ${g} herida(s).`, p); return g; }
async function returnDead(game, p, q, n, opts = {}) { const dead = q.models.filter(m => m.destroyed && !U.modelKw(m).includes('CHARACTER') && (!opts.w1 || (m.prof && m.prof.W === 1)) && (opts.anyKw || U.unitKeywords(q).has('INFANTRY'))); let back = 0; for (const m of dead) { if (back >= n) break; const pos = returnSlot(game, q, m); if (!pos) break; m.x = pos.x; m.y = pos.y; m.destroyed = false; m.wounds = m.prof.W; m.onBattlefield = true; m.pendingRemoval = false; back++; } await game.notify(back ? `${q.name}: ${back} modelo(s) destruido(s) vuelven con todas sus heridas.` : `${q.name}: no hay modelos destruidos que devolver.`, p); return back; }
async function regenerate(game, p, q, o = {}) {   // Regenerate (Feed the Swarm): una opción a elegir
  const wnd = U.alive(q).filter(m => m.wounds < m.prof.W), dead = q.models.filter(m => m.destroyed && !U.modelKw(m).includes('CHARACTER') && U.unitKeywords(q).has('INFANTRY'));
  const opts = []; if (wnd.length) opts.push('Un modelo recupera heridas'); if (dead.length) opts.push(U.unitKeywords(q).has('ENDLESS MULTITUDE') ? 'Devolver hasta 3 modelos destruidos' : 'Devolver 1 modelo destruido'); if (!opts.length) { await game.notify(`${q.name}: nada que regenerar.`, p); return; }
  const c = opts.length === 1 ? opts[0] : await game.ask('chooseAbilityOption', p, { unit: q, ability: 'Regenerate', options: opts }, () => opts[0]); const pick = opts.includes(c) ? c : opts[0];
  if (/recupera/.test(pick)) await regenHeal(game, p, q, o.fixed != null ? o.fixed : game.dice.expr('D3') + 1); else await returnDead(game, p, q, U.unitKeywords(q).has('ENDLESS MULTITUDE') ? 3 : 1);
}
function applyOps(game, eff) {
  const u = eff.target; if (!u) return; gateStates(game, eff);
  for (const op of eff.ops) {
    if (op.k === 'imp.both' && game._IMP) { const sub = { ops: [].concat(game._IMP['Conqueror Imperative'], game._IMP['Protector Imperative']).map(o => ({ ...o })), target: u, player: eff.player, stratagem: eff.stratagem, undo: [], duration: eff.duration, turn: eff.turn, phase: eff.phase, round: eff.round }; (game.activeEffects ||= []).push(sub); applyOps(game, sub); eff.undo.push(() => { sub.undo.slice().reverse().forEach(f => f()); sub.undo = []; sub.ended = true; game.activeEffects = (game.activeEffects || []).filter(z => z !== sub); }); }
    if (op.k === 'unit.fnp') for (const m of u.models) { if (op.mkw && !mHas(u, m, op.mkw)) continue; if (op.models && !op.models.includes(m)) continue; const key = op.vs === 'bs' ? 'fnpBS' : op.vs === 'psychic' ? 'fnpPsy' : op.vs === 'mortal' ? 'fnpMortal' : op.vs === 'd1' ? 'fnpD1' : 'fnp'; const old = m.mods[key]; if (!old || op.x < old) { m.mods[key] = op.x; eff.undo.push(() => { if (old) m.mods[key] = old; else delete m.mods[key]; }); } }
    if (op.k === 'unit.inv') for (const m of u.models) { if (op.needKw && !U.unitKeywords(u).has(op.needKw)) continue; if (op.mkw && !mHas(u, m, op.mkw)) continue; if (op.ranged) { const oR = m.prof.InSvR; if (oR == null || op.x < oR) { m.prof.InSvR = op.x; eff.undo.push(() => { if (oR == null) delete m.prof.InSvR; else m.prof.InSvR = oR; }); } continue; } if (op.models && !op.models.includes(m)) continue; const old = m.prof.InSv; if (old == null || op.x < old) { m.prof.InSv = op.x; eff.undo.push(() => { m.prof.InSv = old; }); } }
    if (op.k === 'unit.stat') for (const m of u.models) { const old = m.prof[op.stat]; if (old != null && typeof old === 'number') {
        // «When Modifying Characteristics» (Rules Appendix 2): se acumula el valor sin límites y se limita al leerlo: M ≥ 1, T ≥ 1, Sv ≥ 2+, InSv ≥ 2+, Ld 5+..8+, OC ≥ 0
        const raw = (m.rawProf ||= {}); const base = raw[op.stat] != null && clampChar(op.stat, raw[op.stat]) === old ? raw[op.stat] : old;
        const nv = op.half ? Math.ceil(base / 2) : op.mul != null ? base * op.mul : op.set != null ? op.set : (op.min != null ? Math.max(Math.min(base, op.min), base + op.n) : base + op.n);
        raw[op.stat] = nv; m.prof[op.stat] = op.set != null || op.half ? nv : clampChar(op.stat, nv);
        eff.undo.push(() => { raw[op.stat] = base; m.prof[op.stat] = old; }); } else if (old != null) { m.prof[op.stat] = op.half ? Math.ceil(old / 2) : op.set != null ? op.set : (op.min != null ? Math.max(Math.min(old, op.min), old + op.n) : old + op.n); eff.undo.push(() => { m.prof[op.stat] = old; }); } }
    if (op.k === 'unit.abil') {
      const A = op.abil; const ms = u.models;
      if (A === 'FIGHTS FIRST') ms.forEach(m => { const o = m.mods.fightsFirst; m.mods.fightsFirst = true; eff.undo.push(() => { m.mods.fightsFirst = o; }); });
      else if (A === 'STEALTH' || A === 'LONE OPERATIVE' || A === 'HOVER' || A === 'DEEP STRIKE' || A === 'MOBILE') ms.forEach(m => { if (!U.modelKw(m).includes(A)) { m.keywords.push(A); eff.undo.push(() => { m.keywords = m.keywords.filter(k => k !== A); }); } });
      else { u.flags.abils = u.flags.abils || []; u.flags.abils.push(A); eff.undo.push(() => { u.flags.abils = u.flags.abils.filter(x => x !== A); }); }
    }
    if (op.k === 'unit.advBonus') { const uk = U.unitKeywords(u); const n = op.alt && op.alt.kw.some(k => uk.has(k)) ? op.alt.n : op.n; u.flags.advBonus = n; eff.undo.push(() => { u.flags.advBonus = 0; }); }
    if (op.k === 'ready') { u.flags.readied = true; }
    if (op.k === 'freeRr') { if (!eff._frrSaved) { eff._frrSaved = true; const prev = u.flags.freeRr; eff.undo.push(() => { u.flags.freeRr = prev || null; }); u.flags.freeRr = { hit: 0, wound: 0, dmg: 0 }; } for (const k of ['hit', 'wound', 'dmg']) if (op[k]) u.flags.freeRr[k] = op[k]; }   // varias frases del mismo efecto se acumulan (Soulsight, Prime Target)
    if (op.k === 'unit.pileDist') { u.flags.pileDist = op.expr && game.dice ? game.dice.expr(op.expr) : op.n; eff.undo.push(() => { u.flags.pileDist = 0; }); }
    if (op.k === 'fightOnDeath') { u.flags.fightOnDeath = op.roll; if (op.onlyModel) u.flags.fodOnly = op.onlyModel; if (op.modelKw) u.flags.fodModelKw = op.modelKw; if (op.exclKw) u.flags.fodExclKw = op.exclKw; if (op.shoot) u.flags.sofOnDeath = op.roll; if (op.meleeOnly) u.flags.fodMelee = true; if (op.vsRound) u.flags.fodRound = true; eff.undo.push(() => { u.flags.fodMelee = false; u.flags.sofOnDeath = undefined; u.flags.fightOnDeath = undefined; u.flags.fodOnly = undefined; u.flags.fodRound = false; u.flags.fodMods = undefined; u.flags.fodModelKw = undefined; }); }
    if (op.k === 'fodRoll') { eff.undo.push(() => { u.flags.fodMods = undefined; }); }
    if (op.k === 'fodMod') { (u.flags.fodMods = u.flags.fodMods || []).push({ n: op.n, kw: op.kw, flag: op.flag, attackerFlag: op.attackerFlag, fav: op.fav, flow: op.flow, fn: op.fn }); }
    if (op.k === 'unit.detection' && op.needFlow && !(game.flowOfMagic && game.flowOfMagic[eff.player] && game.flowOfMagic[eff.player].wholly(u))) continue;   // sin Flow of Magic no hay efecto
    if (op.k === 'unit.detection') for (const m of u.models) { const old = m.mods.detectionRange; m.mods.detectionRange = (old ?? 15) + op.n; eff.undo.push(() => { m.mods.detectionRange = old; }); }
    if (op.k === 'sb.on') { u.flags.soulBridge = true; if (u.flags._psyRefresh) u.flags._psyRefresh(); eff.undo.push(() => { delete u.flags.soulBridge; if (u.flags._psyRefresh) u.flags._psyRefresh(); }); }
    if (op.k === 'unit.extraHazard') { u.flags.extraHazardVs = { n: op.n, kws: op.kws, forKw: op.forKw, minusShocked: op.minusShocked }; eff.undo.push(() => { delete u.flags.extraHazardVs; }); }
    if (op.k === 'fh.noDD') { for (const m of u.models) m.noDeadlyDemise = true; }
    if (op.k === 'unit.hazMinus') { u.flags.hazardMinusShocked = true; eff.undo.push(() => { u.flags.hazardMinusShocked = false; }); }
    if (op.k === 'unit.forceDesperate') { u.flags.forceDesperateOnEnemies = true; if (op.excl) u.flags.forceDesperateExcl = op.excl; if (op.hazMinus) u.flags.hazardMinusShocked = true; eff.undo.push(() => { u.flags.forceDesperateOnEnemies = false; u.flags.hazardMinusShocked = false; delete u.flags.forceDesperateExcl; }); }
    if (op.k === 'unit.advReroll' && op.ledKw && !(u.components || []).some(c => c.role === 'leader' && U.alive(c.unit).length && op.ledKw.every(k => (c.keywords || []).includes(k) || U.unitKeywords(c.unit).has(k)))) { /* sin líder NECRONS CHARACTER: no aplica */ }
    else if (op.k === 'unit.advReroll') { const had = u.flags.advReroll; u.flags.advReroll = true; eff.undo.push(() => { if (!had) delete u.flags.advReroll; }); }
    if (op.k === 'unit.rrCharge') { u.flags.rrCharge = (u.flags.rrCharge || 0) + 1; eff.undo.push(() => { u.flags.rrCharge -= 1; }); }
    if (op.k === 'unit.chargeMod') { u.flags.chargeMod = (u.flags.chargeMod || 0) + op.n; eff.undo.push(() => { u.flags.chargeMod -= op.n; }); }
    if (op.k === 'unit.bsOnKill') { u.flags.bsOnKill = true; eff.undo.push(() => { u.flags.bsOnKill = false; }); }
    if (op.k === 'unit.noEngRange') { u.flags.noEngRange = true; eff.undo.push(() => { u.flags.noEngRange = false; }); }
    if (op.k === 'unit.retaliate') { (u.flags.retaliate ||= []).push(op); eff.undo.push(() => { u.flags.retaliate = (u.flags.retaliate || []).filter(x => x !== op); }); }
    if (op.k === 'contagionBonus') {
      const st = game.players[eff.player].nurgle; if (!st) continue; const dur = op.n;
      if (op.army) { st.armyBonus = (st.armyBonus || 0) + dur; eff.undo.push(() => { st.armyBonus -= dur; st.refresh && st.refresh(); }); }
      else { u.flags.contagionBonus = (u.flags.contagionBonus || 0) + dur; eff.undo.push(() => { u.flags.contagionBonus -= dur; st.refresh && st.refresh(); }); }
      st.refresh && st.refresh(); continue;
    }
    if (op.k === 'unit.ingressMinDist') { u.flags.ingressMinDist = op.n; }   // se borra al colocar la unidad (phase_adv)
    if (op.k === 'unit.noChargeTurn') { game.tf(u).noCharge = true; }
    if (op.k === 'wep.setStat') { const seen = new Set(); for (const m of u.models) for (const w of (m.weapons || [])) { if (seen.has(w) || w.range === 'Melee' || !new RegExp('^(?:the )?' + String(op.wname).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i').test(String(w.name || '').trim())) continue; seen.add(w); const o = { range: w.range, D: w.D }; if (op.range != null) w.range = op.range; if (op.D != null) w.D = op.D; eff.undo.push(() => { w.range = o.range; w.D = o.D; }); } }
    if (op.k === 'wep.edit') { const Wp = require('./weapons'), seen = new Set(); for (const m of u.models) for (const w of (m.weapons || [])) { if (seen.has(w) || (op.has && !(op.nameRe ? new RegExp(op.has, 'i').test(w.name || '') : Wp.has(w, op.has).length)) || (op.notHas && Wp.has(w, op.notHas).length) || (op.rangedOnly && w.range === 'Melee') || (op.meleeOnly && w.range !== 'Melee')) continue; seen.add(w); const old = w.abilities; const nm = x => Wp.parseAbility(x).name; let ab = (old || []).slice(); if (op.remove) ab = ab.filter(x => nm(x) !== nm(op.remove)); if (op.add && !ab.some(x => nm(x) === nm(op.add))) ab.push(op.add); w.abilities = ab; const oS = w.S; if (op.setS != null) w.S = op.setS; eff.undo.push(() => { w.abilities = old; if (op.setS != null) w.S = oS; }); } }
    if (op.k === 'unit.addKw') { const adds = []; for (const m of u.models) if (!U.modelKw(m).includes(op.kw)) { (m.keywords ||= []).push(op.kw); adds.push(m); } const addedU = !!(u.keywords && !u.keywords.includes(op.kw)); if (addedU) u.keywords.push(op.kw); eff.undo.push(() => { for (const m of adds) m.keywords = U.modelKw(m).filter(k => k !== op.kw); if (addedU && u.keywords) u.keywords = u.keywords.filter(k => k !== op.kw); }); }
    if (op.k === 'unit.normalMoveBonus') { u.flags.normalMoveBonus = (u.flags.normalMoveBonus || 0) + op.n; eff.undo.push(() => { u.flags.normalMoveBonus -= op.n; }); }
    if (op.k === 'unit.ddThreshold') { const o = u.flags.ddThreshold; u.flags.ddThreshold = op.n; eff.undo.push(() => { u.flags.ddThreshold = o; }); }
    if (op.k === 'unit.fightReach') { const o = u.flags.fightReach; u.flags.fightReach = op.n; eff.undo.push(() => { u.flags.fightReach = o; }); }
    if (op.k === 'transport.disembarkAs') { const l = (u.flags.disembarkAs ||= []); const e = { mode: op.mode, kw: op.kw, after: op.after, forced: op.forced }; l.push(e); eff.undo.push(() => { const k = l.indexOf(e); if (k >= 0) l.splice(k, 1); }); }
    if (op.k === 'unit.advReroll' && op.ledKw) continue;
    if (op.k === 'unit.advReroll') { u.flags.advReroll = (u.flags.advReroll || 0) + 1; eff.undo.push(() => { u.flags.advReroll -= 1; }); }
    if (op.k === 'unit.disembarkRetro') { const tf = game.tf(u); if (tf.disembarked === 'rapid') { tf.disembarked = 'assault'; tf.noCharge = false; tf.disembarkedRetro = true; } }
    if (op.k === 'model.ddAuto') { const m = (eff.ctx && eff.ctx.model) || U.alive(u)[0] || u.models[0]; if (m) { m.mods.ddAuto = true; eff.undo.push(() => { delete m.mods.ddAuto; }); } }
    if (op.k === 'model.failSafe') { const m = (eff.ctx && eff.ctx.model) || U.alive(u)[0] || u.models[0]; if (m) { m.mods.failSafe = true; eff.undo.push(() => { delete m.mods.failSafe; }); } }
    if (op.k === 'unit.killHeal') {   // Glut Of Souls: cada ataque de la unidad que destruye un modelo enemigo → D6; con op.need+ recupera 1 herida DESPUÉS de resolver todos sus ataques (máx. op.cap por efecto); requiere haber invocado el contrato
      let healed = 0, pending = 0;
      const hook = async (g, m) => { const a = m.killedByAtk; if (!a || a.attackerUnit !== u || m.unit.owner === u.owner || healed + pending >= op.cap) return;
        if (op.contract && u.flags.contractInv !== g.round + ':' + g.turn + ':' + g.phase) return;
        const r = g.dice.d6(); if (r < op.need) { await g.notify(`${eff.stratagem || 'Efecto'}: ${u.name} tira ${r} — sin curación.`, u.owner); return; }
        pending++; await g.notify(`${eff.stratagem || 'Efecto'}: ${u.name} tira ${r}: recuperará 1 herida cuando resuelva todos sus ataques (${healed + pending}/${op.cap}).`, u.owner); };
      const flush = async (g, su) => { if (su !== u || !pending) return; while (pending > 0) { pending--; const wnd = U.alive(u).filter(x => x.wounds < x.prof.W); if (!wnd.length) { pending = 0; break; } wnd[0].wounds += 1; healed++; } await g.notify(`${eff.stratagem || 'Efecto'}: ${u.name} recupera heridas tras resolver sus ataques (${healed}/${op.cap}).`, u.owner); };
      (game.hooks.modelDestroyed ||= []).push(hook); game.on('unitAttacksDone', flush); game.on('afterFight', flush);
      eff.undo.push(() => { for (const [ev, f] of [['modelDestroyed', hook], ['unitAttacksDone', flush], ['afterFight', flush]]) { const arr = game.hooks[ev] || [], i = arr.indexOf(f); if (i >= 0) arr.splice(i, 1); } }); }
    if (op.k === 'unit.shieldAll') { const key = game.round + ':' + game.turn + ':' + game.phase; const had = u.flags.shieldAll; u.flags.shieldAll = key; eff.undo.push(() => { u.flags.shieldAll = had; }); }
    if (op.k === 'unit.chargeOk') { game.tf(u).noCharge = false; }
    if (op.k === 'unit.flag' && op.needKw && !U.unitKeywords(u).has(op.needKw)) continue;
    if (op.k === 'unit.flag') { const had = u.flags[op.flag]; u.flags[op.flag] = op.val ?? true; eff.undo.push(() => { if (!had) delete u.flags[op.flag]; }); }
    if (op.k === 'unit.flag' && op.flag === 'riledUp' && !op.child) {   // Waaagh!: "While a unit is riled up: 5+ InSv; ranged attacks have [ASSAULT]; advance move doesn't prevent declaring a charge."
      const ch = { ops: [{ k: 'unit.inv', x: 5 }, { k: 'atk.abil', scope: 'ranged', abil: 'ASSAULT' }, { k: 'unit.elig', do: 'declare a charge', after: 'advanced' }], target: eff.target, player: eff.player, stratagem: (eff.stratagem || '') + ' (riled up)', undo: [], duration: 'manual', turn: game.turn };
      game.activeEffects = game.activeEffects || []; game.activeEffects.push(ch); applyOps(game, ch); eff.undo.push(() => { ch.undo.slice().reverse().forEach(f => f()); ch.undo = []; ch.ended = true; }); }
    if (op.k === 'unit.looseCloser') { u.flags.looseCloser = { moves: op.moves, strict: op.strict }; eff.undo.push(() => { delete u.flags.looseCloser; }); }
    if (op.k === 'unit.pileDist') { const o = u.flags.pileDist; u.flags.pileDist = op.n; eff.undo.push(() => { u.flags.pileDist = o; }); }
    if (op.k === 'unit.consolDist') { const cd = op.expr ? game.dice.expr(op.expr) : op.n; u.flags.consolDist = cd; u.flags.consolEngage = !!op.needEngage; eff.undo.push(() => { u.flags.consolDist = 0; u.flags.consolEngage = false; }); }
    if (op.k === 'unit.lingerOnDeath' && op.modelKw) { u.flags.lingerOnDeath = op.need; u.flags.lingerBonus = null; u.flags.lingerModelFn = m => U.modelKw(m).includes(op.modelKw); eff.undo.push(() => { u.flags.lingerOnDeath = undefined; u.flags.lingerModelFn = null; }); continue; }
    if (op.k === 'unit.lingerOnDeath' && op.charBonus) { u.flags.lingerOnDeath = op.need; u.flags.lingerBonus = null; u.flags.lingerBonusFn = m => { const comps = u.components || [], cc = comps.find(x => x.unit && x.unit.models && x.unit.models.includes(m)), su = cc ? cc.unit : u; return (U.unitKeywords(su).has('CHARACTER') || U.modelKw(m).includes('CHARACTER')) ? 1 : 0; }; eff.undo.push(() => { u.flags.lingerOnDeath = undefined; u.flags.lingerBonusFn = null; }); }
    else if (op.k === 'unit.lingerOnDeath' && op.kwBonus) { u.flags.lingerOnDeath = op.need; u.flags.lingerBonus = null; u.flags.lingerBonusFn = () => U.unitKeywords(u).has(op.kwBonus.kw) ? op.kwBonus.n : 0; eff.undo.push(() => { u.flags.lingerOnDeath = undefined; u.flags.lingerBonusFn = null; }); }
    else if (op.k === 'unit.lingerOnDeath') { u.flags.lingerOnDeath = op.need; u.flags.lingerBonus = op.bonus ? { n: op.bonus, doctrine: op.doctrine } : null; if (op.vowed) { const T = require('./terrain'); u.flags.lingerBonusFn = m => { const vo = (game.vowedObj || {})[u.owner]; if (!vo) return 0; const was = m && m.destroyed; if (m) m.destroyed = false; try { return game.engagedWith(u).some(e => U.alive(e).some(em => T.inRange(em, vo, game.scenario))) ? 1 : 0; } finally { if (m) m.destroyed = was; } }; eff.undo.push(() => { u.flags.lingerBonusFn = null; }); } eff.undo.push(() => { u.flags.lingerOnDeath = undefined; u.flags.lingerBonus = null; }); }
    if (op.k === 'game.bsEnemyMinus') { const hk = { game, mod: x => x.owner !== eff.player ? -op.n : 0, ld: x => x.owner !== eff.player ? -op.n : 0 }; U.bsHooks.push(hk); eff.undo.push(() => { const i = U.bsHooks.indexOf(hk); if (i >= 0) U.bsHooks.splice(i, 1); }); }
    if (op.k === 'unit.chargeDyn') { const f = (g, x) => { const n = g.units.filter(y => y !== x && y.owner === x.owner && U.unitKeywords(y).has(op.kw) && g.tf(y).charged).length; return Math.min(op.max, n); }; u.flags.chargeDyn = f; eff.undo.push(() => { if (u.flags.chargeDyn === f) delete u.flags.chargeDyn; }); }
    if (op.k === 'unit.chargePenalty') { const old = u.flags.chargePenalty || 0; u.flags.chargePenalty = Math.max(old, op.n); eff.undo.push(() => { u.flags.chargePenalty = old; }); }   // «no acumulativo»: se toma la mayor penalización
    if (op.k === 'unit.chargeFriendEng') { u.flags.chargeFriendEngBonus = (u.flags.chargeFriendEngBonus || 0) + op.n; eff.undo.push(() => { u.flags.chargeFriendEngBonus -= op.n; }); }
    if (op.k === 'unit.taunt') { u.flags.taunt = op; eff.undo.push(() => { if (u.flags.taunt === op) u.flags.taunt = null; }); }
    if (op.k === 'unit.noEnemySetup') { const ban = { owner: eff.player != null ? eff.player : u.owner, unit: u, dist: op.dist }; if (op.charModels) ban.models = () => { const al = U.alive(u), cm = al.filter(m => U.isChar(m)); return cm.length ? cm : al; }; (game.setupBans ||= []).push(ban); eff.undo.push(() => { game.setupBans = (game.setupBans || []).filter(b => b !== ban); }); }
    if (op.k === 'unit.pileD3') { u.flags.pileD3 = op.n; eff.undo.push(() => { u.flags.pileD3 = undefined; }); }
    if (op.k === 'unit.mtm' && op.reqKw && !U.unitKeywords(u).has(op.reqKw)) { /* condición «if your unit is a [X]» no cumplida */ }
    else if (op.k === 'unit.mtm') { const prev = op.merge ? u.flags.mtm : null; u.flags.mtm = Object.assign({}, prev || {}, op, prev && prev.terrain != null && op.terrain == null ? { terrain: prev.terrain } : {}); eff.undo.push(() => { u.flags.mtm = null; }); }
    if (op.k === 'unit.mtmTall') { if (u.flags.mtm) { u.flags.mtm.tallRisk = true; eff.undo.push(() => { if (u.flags.mtm) u.flags.mtm.tallRisk = false; }); } }
    if (op.k === 'unit.mtmDesp') { if (u.flags.mtm) u.flags.mtm.autoDesp = true; }
    if (op.k === 'unit.moveBonus') { u.flags.moveBonus = (u.flags.moveBonus || 0) + op.n; eff.undo.push(() => { u.flags.moveBonus -= op.n; }); }
    if (op.k === 'unit.advRollBonus') { u.flags.advRollBonus = (u.flags.advRollBonus || 0) + op.n; eff.undo.push(() => { u.flags.advRollBonus -= op.n; }); }
    if (op.k === 'unit.shootAfterAction') { game.tf(u).noShootAction = false; }
    if (op.k === 'unit.keepHidden') { u.flags.keepHidden = true; eff.undo.push(() => { u.flags.keepHidden = false; }); }
    if (op.k === 'unit.actionAfterShoot') { u.flags.actionAfterShoot = true; eff.undo.push(() => { u.flags.actionAfterShoot = false; }); }
    if (op.k === 'unit.actionAfterMove') { u.flags.actionAfterMove = true; eff.undo.push(() => { u.flags.actionAfterMove = false; }); }
    if (op.k === 'unit.noAdvRoll') { u.flags.noAdvRoll = true; eff.undo.push(() => { u.flags.noAdvRoll = false; }); }
    if (op.k === 'unit.imperious') { const o1 = u.flags.imperiousAdvance, o2 = u.flags.desperateAuto; u.flags.imperiousAdvance = true; u.flags.desperateAuto = true; eff.undo.push(() => { u.flags.imperiousAdvance = o1; u.flags.desperateAuto = o2; }); }
    if (op.k === 'unit.moveThrough') { u.flags.moveThrough = true; eff.undo.push(() => { u.flags.moveThrough = false; }); }
    if (op.k === 'fight.next') { game.mustFightNext = u; }
    if (op.k === 'unit.elig' && op.needFlow && !(game.flowOfMagic && game.flowOfMagic[eff.player] && game.flowOfMagic[eff.player].wholly(u))) continue;
    if (op.k === 'unit.elig') { u.flags.elig = u.flags.elig || []; Object.defineProperty(op, '_e', { value: eff, enumerable: false, configurable: true }); u.flags.elig.push(op); eff.undo.push(() => { u.flags.elig = u.flags.elig.filter(x => x !== op); }); }
  }
}
const gateOk = (e, o) => (!o.needFn || !!o.needFn()) && (!o.gate || (typeof o.gate === 'string' && o.gate.startsWith('doctrine:') ? !!(e.target && e.target.flags.doctrines && e.target.flags.doctrines.includes(o.gate.slice(9))) : o.gate === 'pact' ? !!(e.pact && e.pact.made) : o.gate === 'noRedThirst' ? !e.rt : o.gate === 'redThirst' ? !!e.rt : o.gate === 'spent' ? !!(e.spent > 0) : o.gate === 'notSpent' ? !(e.spent > 0) : o.gate === 'pactOk' ? !!(e.pact && e.pact.made && !e.pact.failed) : true));
const viaLeader = (e, unit) => !!(e.target && e.target !== unit && e.target._proxyHost === unit);   // efecto de una habilidad propia de un líder adjuntado: actúa sobre la unidad combinada, pero solo con los modelos del líder
const effectsOn = (game, unit, kind) => (game.activeEffects || []).filter(e => (e.target === unit || viaLeader(e, unit)) && !e.ended && (!e.alive || e.alive())).flatMap(e => e.ops.filter(o => o.k.startsWith(kind) && gateOk(e, o)).map(o => { if (viaLeader(e, unit)) { const lm = e.target.models; const c = Object.create(o); c._eff = e; c._leaderModels = lm; if (!o.onlyModel && lm.length === 1 && /^(atk|wep)\./.test(o.k)) c.onlyModel = lm[0]; return c; } o._eff = e; return o; }));
function grantedAbilities(game, unit, melee, model, w, tgt) { const W = require('./weapons'), out = []; for (const op of effectsOn(game, unit, 'atk.abil')) { if (op.nonChar && model && U.modelKw(model).includes('CHARACTER')) continue; if ((op.onlyModel && op.onlyModel !== model) || (op.rounds && (game.round < op.rounds[0] || game.round > op.rounds[1])) || (op.cond && !(tgt && condOk(game, op.cond, tgt, model, w, unit))) || (op.self && op.self.flag && !(unit.flags && unit.flags[op.self.flag])) || (op.selfKw && !(model && [].concat(op.selfKw).some(k => U.modelKw(model).includes(k)))) || (op.onlySel && !(op._eff && op._eff.selected === tgt)) || op.abil === '$SEL' || !(op.scope === 'all' || (op.scope === 'melee') === melee)) continue; out.push(op.abil === 'RAPID FIRE +1' ? { name: 'RAPID FIRE', x: 1, plus: true, kw: null } : W.parseAbility(op.abil)); } return out; }
function rangeBonus(game, unit, w) { let n = 0; for (const op of effectsOn(game, unit, 'wep.R')) if (!(op.ledBy && !(U.alive(op.ledBy).length && (unit.components || []).some(c => c.unit === op.ledBy))) && (op.scope === 'all' || op.scope === 'ranged') && !(op.self && op.self.flag && !(unit.flags && unit.flags[op.self.flag])) && !(op.cond && op.cond.wAbil && !(w && require('./weapons').has(w, op.cond.wAbil).length))) n += op.n; return n; }
function attacksSet(game, unit, w, model) { const W = require('./weapons'); let v = null; for (const op of effectsOn(game, unit, 'wep.setA')) { if (op.onlyModel && op.onlyModel !== model) continue; if (op.abil && !W.has(w, op.abil).length) continue; if (op.wname && !new RegExp(op.wname, 'i').test(w.name || '')) continue; if (op.scope && op.scope !== 'all' && (op.scope === 'melee') !== (w.range === 'Melee')) continue; if (op.nonChar && model && U.modelKw(model).includes('CHARACTER')) continue; v = op.n; } return v; }
function attacksBonus(game, unit, w, model, tgt) {
  if (!unit) return 0; const melee = w.range === 'Melee'; let n = 0;
  for (const op of effectsOn(game, unit, 'wep.A')) if (!(op.onlyModel && op.onlyModel !== model) && !(op.excl && model && op.excl.includes(model)) && ((op.scope === 'all' || (op.scope === 'melee') === melee) && (!op.wname || new RegExp(op.wname.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i').test(String(w.name || ''))) && (!op.has || require('./weapons').has(w, op.has).length))) { const v = op.nFn ? op.nFn(game, unit, model, w, tgt) : op.n; n += (v < 0 && unit.flags && unit.flags.ignoreAllMods) ? 0 : v; }   // Machine Superiority: se ignoran los modificadores que reducen A
  return n;
}
// Ajusta el ataque (attackParams): ataques de la unidad atacante + ataques contra la unidad objetivo.
function modifyAttack(game, attacker, target, w, atk, melee, model) {
  atk._apOther = 0; atk._apNoCum = 0;
  if (atk.baseAP === undefined) atk.baseAP = atk.AP;
  if (atk.baseD === undefined) atk.baseD = atk.D;
  if (atk.baseS === undefined) atk.baseS = atk.S;
  const inScope = op => op.scope === 'all' || (op.scope === 'melee') === melee;
  for (const op of effectsOn(game, attacker, 'atk.')) {
    if (!inScope(op)) continue;
    if (op.onlyModel && op.onlyModel !== model) continue;
    if (op.excl && model && op.excl.includes(model)) continue;
    if (op.rounds && (game.round < op.rounds[0] || game.round > op.rounds[1])) continue;
    if (op.onlySel && !(op._eff && op._eff.selected === target)) continue;
    if (op.onlyVsSrc && !(op._eff && op._eff.vs === target)) continue;
    if (op.needBsFailed && !(op._eff && op._eff.bsFailed)) continue;
    if (op.selfKw && !(model && [].concat(op.selfKw).some(k => U.modelKw(model).includes(k)))) continue;
    if (op.wname && !(w && new RegExp(op.wname, 'i').test(w.name || ''))) continue;
    if (op.cond && !condOk(game, op.cond, target, model, w, attacker)) continue;
    if (op.cond && op.cond.sLtT && !(atk.S < (game.targetToughness ? game.targetToughness(target) : 0))) continue;
    if (op.cond && op.cond.sLeT && !(atk.S <= (game.targetToughness ? game.targetToughness(target) : 0))) continue;
    if (op.self) { const st = U.strengthState(attacker), sf = op.self;
      if (sf === 'half' && !st.belowHalf) continue; if (sf === 'start' && !st.belowStart) continue;
      if (typeof sf === 'object') { if (sf.flag && !attacker.flags[sf.flag]) continue; if (sf.unitKw && !sf.unitKw.some(k => U.unitKeywords(attacker).has(k))) continue; if (sf.led && !(attacker.components || []).some(c => c.role === 'leader' && sf.led.every(k => (c.keywords || []).includes(k)))) continue;
        if (sf.near && !sf.near.some(nr => game.units.some(f => f !== attacker && f.owner === attacker.owner && f.location === 'battlefield' && nr.kw.every(k => U.unitKeywords(f).has(k)) && U.alive(f).some(fm => U.alive(attacker).some(am => require('./geom').hdist(am, fm) <= nr.d + 1e-9))))) continue;
        if (sf.objCtl && !(game.scenario.objectives || []).some(o => o.controller === attacker.owner && U.alive(attacker).some(m => T.inRange(m, o, game.scenario)))) continue;
        if (sf.noFriendNear != null && game.units.some(f => f !== attacker && f.owner === attacker.owner && f.location === 'battlefield' && U.alive(f).some(fm => U.alive(attacker).some(am => require('./geom').hdist(am, fm) <= sf.noFriendNear + 1e-9)))) continue;
        if (sf.disembarked) { const tfl = game.tf(attacker); if (!tfl.disembarked || (sf.disembarked !== true && !(tfl.disembarkedKw || []).includes(sf.disembarked))) continue; } } }
    if (op.k === 'atk.mwOnCrit') { atk.mwOnCrit = { n: op.n, exclKw: op.exclKw }; continue; }
    if (op.k === 'atk.mwWound') { atk.mwWound = (atk.mwWound || 0) + (op.n || 1); continue; }
    if (op.k === 'atk.rr') { if (op.what === 'hit') atk.rrHit = op.v; else if (op.what === 'damage') { atk.rrDmg = op.v; if (op.modelKw) atk.rrDmgModelKw = op.modelKw; } else atk.rrWound = op.v; continue; }
    if (op.k === 'atk.setSkill') { atk.skill = op.v; continue; }
    if (op.k === 'atk.mod') {
      if (op.stat === 'to hit') atk.hitMod = (atk.hitMod || 0) + op.n; else if (op.stat === 'to wound') atk.woundMod = (atk.woundMod || 0) + op.n;
      else if (op.stat === 'bs' || op.stat === 'ws') atk.skill = Math.max(2, atk.skill - op.n);
      else { const nn = op.nFn ? op.nFn(game, attacker, model, target) : op.n; if (op.stat === 's') atk.S += nn; else if (op.stat === 'ap') { if (op.noCum && nn > 0) atk._apNoCum = Math.max(atk._apNoCum || 0, nn); else { atk.AP -= nn; if (nn > 0) atk._apOther = (atk._apOther || 0) + nn; } } else if (op.stat === 'dset') atk.D = nn; else if (op.stat === 'd') atk.D = addD(atk.D, nn); }
    }
    if (op.k === 'atk.devCap') { atk.devastating = true; atk.devCap = op.n; }   // DEVASTATING WOUNDS limitado a N heridas por turno y unidad (Black Crusade)
    if (op.k === 'atk.sustainedBig' && target && U.alive(target).length >= op.min) atk.sustained = Math.max(atk.sustained || 0, op.n);   // The Arro’Kon Protocol
    if (op.k === 'atk.apCrit') atk.apBonusOnCrit = (atk.apBonusOnCrit || 0) + (op.n || 1);   // «on a Critical Wound, improve the AP of that attack by N»
    if (op.k === 'atk.crit') { const cn = op.n === 'skill' ? Math.max(2, atk.skill || 6) : op.n; if (op.what === 'hit') atk.critHit = Math.min(atk.critHit || 6, cn); else atk.critWound = Math.min(atk.critWound || 6, cn); }
    if (op.k === 'atk.abil') {
      const a = op.abil;
      if (/^LETHAL HITS/.test(a)) atk.lethal = true; else if (/^SUSTAINED HITS (\d+)/.test(a)) atk.sustained = Math.max(atk.sustained || 0, +/(\d+)$/.exec(a)[1]);
      else if (/^DEVASTATING WOUNDS/.test(a)) atk.devastating = true; else if (a === 'TWIN-LINKED') atk.twinLinked = true; else if (a === 'PRECISION') atk.precision = true; else if (a === 'PRECISION ON CRITICAL WOUND') atk.precisionOnCrit = true; else if (/^AP-\d ON CRITICAL WOUND$/.test(a)) atk.apOnCrit = +/^AP-(\d)/.exec(a)[1]; else if (a === 'PRECISION ON CRITICAL HIT') atk.precisionOnCritHit = true; else if (a === 'TORRENT') atk.autoHit = true;
      else if (/^ANTI-([A-Z\- ]+?) (\d)\+$/.test(a)) { const x = /^ANTI-([A-Z\- ]+?) (\d)\+$/.exec(a); const tk = U.unitKeywords(target); const hit = /^NON-/.test(x[1]) ? !tk.has(x[1].slice(4)) : tk.has(x[1]); if (hit) atk.critWound = Math.min(atk.critWound || 6, +x[2]); }
      else if (/^MELTA (\d+)/.test(a)) { /* requiere mitad de alcance: lo resuelve attackParams vía w.abilities */ }
    }
  }
  for (const op of effectsOn(game, target, 'def.')) {
    if (op.scope && op.scope !== 'all' && (op.scope === 'melee') !== melee) continue;                  // p.ej. solo ataques a distancia
    if (op.k === 'def.atk') { if (!(attacker && op._eff && attacker.owner === op._eff.player && (!op.byKw || kwOk(attacker, op.byKw)))) continue;
      if (op.byAllKw && !op.byAllKw.every(k2 => U.unitKeywords(attacker).has(k2))) continue; if (op.byNotKw && op.byNotKw.some(k2 => U.unitKeywords(attacker).has(k2))) continue; if (op.dmg) atk.damageMod = (atk.damageMod || 0) + op.dmg;
      if (op.mod) { if (op.mod.stat === 'to hit') atk.hitMod = (atk.hitMod || 0) + op.mod.n; else if (op.mod.stat === 'ap') atk.AP = (atk.AP || 0) - op.mod.n; else atk.woundMod = (atk.woundMod || 0) + op.mod.n; }
      if (op.rr) { if (op.rr.what === 'hit') atk.rrHit = op.rr.v; else atk.rrWound = op.rr.v; }
      if (op.abil === 'LETHAL HITS') atk.lethal = true; continue; }
    if (op.k === 'def.mod' && op.closestElig && !condOk(game, { closest: 9999 }, target, model, w, attacker)) continue;   // «si tu unidad es el objetivo elegible más cercano»
    if (op.k === 'def.mod' && op.cond === 'blNear' && !blNear(game, target)) continue;
    if (op.k === 'def.mod' && op.defLed && !(target.components || []).some(c => c.role === 'leader' && op.defLed.every(k => (c.keywords || []).includes(k)) && U.alive(c.unit || c).length)) continue;
    if (op.k === 'def.mod' && op.cond === 'psyker' && !U.unitKeywords(target).has('PSYKER')) continue;
    if (op.k === 'def.mod' && op.cond === 'attackerShocked' && !(attacker && attacker.battleShocked)) continue;   // Nightmare Hunt: el atacante está en battle-shock
    if (op.k === 'def.mod' && op.cond === 'attackerWeak' && !(attacker && (attacker.battleShocked || U.strengthState(attacker).belowHalf))) continue;   // Murdertalon Raiders: el atacante está en battle-shock o a la mitad o menos de fuerza
    if (op.k === 'def.mod' && op.fn && !op.fn(game, attacker, atk, target)) continue;   // condición libre (Reclamation Force)
    if (op.k === 'def.mod' && op.objRange && !(game.inObjectiveRange && game.inObjectiveRange(target))) continue;
    if (op.k === 'def.mod' && op.exclKw && op.exclKw.some(k => U.unitKeywords(target).has(k))) continue;
    if (op.k === 'def.mod' && op.cond === 'S>T' && !(atk.S > (game.targetToughness ? game.targetToughness(target) : 0))) continue;
    if (op.k === 'def.mod' && op.cond === 'S>=T' && !(atk.S >= (game.targetToughness ? game.targetToughness(target) : 0))) continue;
    if (op.k === 'def.mod' && op.psyOnly && !(w && require('./weapons').has(w, 'PSYCHIC').length)) continue;   // solo contra ataques Psychic
    if (op.k === 'def.mod' && op.maxDistAtk && !(model && U.alive(target).some(tm => require('./geom').hdist(model, tm) <= op.maxDistAtk + 1e-9))) continue;   // atacante a N" o menos
    if (op.k === 'def.mod' && op.minDistAtk && model && U.alive(target).some(tm => require('./geom').hdist(model, tm) <= op.minDistAtk + 1e-9)) continue;   // atacante a mas de N pulgadas (Harker)
    if (op.k === 'def.mod') { if (op.stat === 'to hit') atk.hitMod = (atk.hitMod || 0) + op.n; else if (op.stat === 'ap') atk.AP = (atk.AP || 0) - op.n; else if (op.stat === 's') atk.S += op.n; else atk.woundMod = (atk.woundMod || 0) + op.n; }
    if (op.k === 'def.ap' && op.objRange && !(game.inObjectiveRange && game.inObjectiveRange(target))) continue;   // solo si el objetivo está en alcance de un objetivo
    if (op.k === 'def.ap') atk.AP = Math.min(0, atk.AP + op.n) === 0 && atk.AP + op.n > 0 ? 0 : atk.AP + op.n;   // worsen: AP -2 → -1 (nunca por encima de 0)
    if (op.k === 'def.dmg' && op.onlyModel) (atk.damageModEx ||= []).push({ n: op.n, only: op.onlyModel });   // solo si el ataque se asigna al portador
    else if (op.k === 'def.dmg' && op.excl) (atk.damageModEx ||= []).push({ n: op.n, excl: op.excl });   // por modelo asignado (p. ej. excluye PSYKER)
    else if (op.k === 'def.dmg') atk.damageMod = (atk.damageMod || 0) + op.n;
    if (op.k === 'def.dmgHalve') atk.dmgHalve = true;
    if (op.k === 'def.dmgSet') atk.dmgSet = op.n;
    if (op.k === 'def.failHit') atk.failHitMax = Math.max(atk.failHitMax || 0, op.max);
  }
  if (atk._apNoCum) { atk.AP -= Math.max(0, atk._apNoCum - (atk._apOther || 0)); atk._apNoCum = 0; atk._apOther = 0; }   // «this is not cumulative with any other modifiers that improve Armour Penetration»: solo cuenta la mayor mejora
  for (const op of effectsOn(game, attacker, 'atk.ignoreMods')) {   // el jugador puede ignorar cualquier modificador: se ignoran los que perjudican
    if (!inScope(op)) continue;
    if (op.onlySel && !(op._eff && op._eff.selected === target)) continue;
    if (op.cond && !condOk(game, op.cond, target, model, w, attacker)) continue;
    if (op.dmg && typeof atk.D === 'number' && typeof atk.baseD === 'number' && atk.D < atk.baseD) atk.D = atk.baseD;
    if (op.hit && (atk.hitMod || 0) < 0) atk.hitMod = 0; if (op.wound && (atk.woundMod || 0) < 0) atk.woundMod = 0; if (op.skill && atk.baseSkill != null && atk.skill > atk.baseSkill) atk.skill = atk.baseSkill; if (op.ap && atk.AP < atk.baseAP) atk.AP = atk.baseAP; if (op.chars) { if (typeof atk.S === 'number' && atk.baseS != null && atk.S < atk.baseS) atk.S = atk.baseS; if (typeof atk.D === 'number' && typeof atk.baseD === 'number' && atk.D < atk.baseD) atk.D = atk.baseD; }
  }
  // Rules Appendix 2 «When Modifying Characteristics» (tras aplicar todos los modificadores): S ≥ 1, AP no peor que 0, D ≥ 1
  if (typeof atk.S === 'number' && atk.S < 1) atk.S = 1; if (typeof atk.AP === 'number' && atk.AP > 0) atk.AP = 0; if (typeof atk.D === 'number' && atk.D < 1) atk.D = 1;
}
function refreshNurgle(game) { for (const pl of (Array.isArray(game.players) ? game.players : [])) if (pl.nurgle && pl.nurgle.refresh) pl.nurgle.refresh(); }
function expire(game, when, player) {
  try { return expire0(game, when, player); } finally { refreshNurgle(game); }
}
function expire0(game, when, player) {   // when: 'phase' | 'turn' | 'round' | 'nextCommand' | 'attacker'
  for (const e of game.activeEffects || []) {
    if (e.ended) continue;
    if (e.duration === 'endNextTurn') { if (when === 'turn' && e.turn !== game.turn) { e.undo.slice().reverse().forEach(f => f()); e.ended = true; } continue; }
    if (when === 'nextMovement') { if (e.duration === 'nextMovement' && e.player === player && e.turn !== game.turn) { e.undo.slice().reverse().forEach(f => f()); e.ended = true; } continue; }
    if (when === 'nextShoot') { if (e.duration === 'nextShoot' && e.player === player && e.turn !== game.turn) { e.undo.slice().reverse().forEach(f => f()); e.ended = true; } continue; }
    if (when === 'endOppTurn') { if (e.duration === 'endOppTurn' && e.player !== player && e.turn !== game.turn) { e.undo.slice().reverse().forEach(f => f()); e.ended = true; } continue; }
    if (when === 'nextAnyCommand') { if (e.duration === 'nextAnyCommand' && e.turn !== game.turn) { e.undo.slice().reverse().forEach(f => f()); e.ended = true; } continue; }
    if (when === 'endOppCommand') { if (e.duration === 'endOppCommand' && e.player !== player && e.turn !== game.turn) { e.undo.slice().reverse().forEach(f => f()); e.ended = true; } continue; }
    if (when === 'endNextCommand') { if (e.duration === 'endNextCommand' && e.player === player && e.turn !== game.turn) { e.undo.slice().reverse().forEach(f => f()); e.ended = true; } continue; }
    if (when === 'nextCommand') { if (e.duration === 'nextCommand' && e.player === player && e.turn !== game.turn) { e.undo.slice().reverse().forEach(f => f()); e.ended = true; } continue; }
    if (e.duration === when || (when === 'turn' && e.duration === 'phase') || (when === 'round' && ['turn', 'phase'].includes(e.duration))) { e.undo.slice().reverse().forEach(f => f()); e.ended = true; }
  }
  game.activeEffects = (game.activeEffects || []).filter(e => !e.ended);
}

// ---- lote Xenos 3 ----
add(/^your unit['’]s ranged attacks that target a unit within (\d+)" of a friendly \[?([A-Z\/ ]+?)\]? unit have \[?(LETHAL HITS|SUSTAINED HITS \d|DEVASTATING WOUNDS)\]?\.?$/i, m => [{ k: 'atk.abil', scope: 'ranged', abil: m[3].toUpperCase(), cond: { friendNear: { dist: +m[1], kw: m[2].toUpperCase().split('/').map(x => x.trim()) } } }]);
add(/^until the end of the phase, ranged weapons equipped by models in your unit have the \[?SUSTAINED HITS (\d)\]? ability, or the \[?SUSTAINED HITS (\d)\]? ability if your unit is an? \[?([A-Z ]+?)\]? or \[?([A-Z ]+?)\]? unit\.?$/i, m => [{ k: 'atk.abil', scope: 'ranged', abil: 'SUSTAINED HITS ' + m[1] }, { k: 'atk.abil', scope: 'ranged', abil: 'SUSTAINED HITS ' + m[2], self: { unitKw: [m[3].toUpperCase(), m[4].toUpperCase()] } }]);
add(/^until the end of the phase, each time a model in your unit makes an attack that targets a unit within half range, re-roll a hit roll of 1\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1, cond: { halfRange: true } }]);
add(/^(?:if|lf) an? \[?([A-Z ]+?)\]? is leading your unit, until the end of the phase, you can re-roll the hit roll for that attack instead\.?$/i, m => [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all', cond: { halfRange: true }, self: { led: m[1].toUpperCase().split(' ') } }]);
// "can ignore modifiers to: BS. WS. Hit rolls and wound rolls." (cada ítem por separado)
const IGN = '^(?:until the (?:end of the (?:phase|turn)|start of (?:the next|your next) command phase),? )?your unit(?:[\'’]s attacks)? can ignore modifiers to(?: your unit[\'’]s)?:? ';
add(new RegExp(IGN + '(BS|ballistic skill)( and (?:WS|weapon skill))?\\.?$', 'i'), m => m[2] ? [{ k: 'atk.ignoreMods', scope: 'all', skill: true }] : [{ k: 'atk.ignoreMods', scope: 'ranged', skill: true }]);
add(new RegExp(IGN + '(WS|weapon skill)\\.?$', 'i'), () => [{ k: 'atk.ignoreMods', scope: 'melee', skill: true }]);
add(new RegExp(IGN + 'hit rolls? and wound rolls?\\.?$', 'i'), () => [{ k: 'atk.ignoreMods', scope: 'all', hit: true, wound: true }]);
add(new RegExp(IGN + 'hit rolls?\\.?$', 'i'), () => [{ k: 'atk.ignoreMods', scope: 'all', hit: true }]);
// Listas "Your unit's [ranged|melee] attacks [that target that (enemy) unit] can/have: X." (X = re-roll / habilidad de arma); cada ítem llega por separado
add(/^your units?['’]s? (ranged |melee )?attacks( that target that (?:enemy )?unit)? can:? re-roll (hit|wound) rolls?( of (\d))?\.?$/i, m => [{ k: 'atk.rr', scope: (m[1] || 'all').trim().toLowerCase() === 'all' ? 'all' : m[1].trim().toLowerCase(), what: m[3].toLowerCase(), v: m[5] ? +m[5] : 'all', ...(m[2] ? { onlySel: true } : {}) }]);
add(/^your units?['’]s? (ranged |melee )?attacks( that target that (?:enemy )?unit)? have:? \[?(LETHAL HITS|DEVASTATING WOUNDS|SUSTAINED HITS \d)\]?\.?$/i, m => [{ k: 'atk.abil', scope: (m[1] || 'all').trim().toLowerCase() === 'all' ? 'all' : m[1].trim().toLowerCase(), abil: m[3].toUpperCase(), ...(m[2] ? { onlySel: true } : {}) }]);
add(/^your unit['’]s attacks can: re-roll \[?hit rolls?\]? of 1\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1 }]);
add(/^if your unit is \[?riled up\]?, re-roll \[?hit rolls?\]?\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all', self: { flag: 'riledUp' } }]);
add(/^your unit is \[?riled up\]? until the start of your next (?:turn|command phase)\.?$/i, () => [{ k: 'unit.flag', flag: 'riledUp' }]);
add(/^when your unit['’]s ranged attacks target an? \[?([A-Z]+)\]? unit, those attacks can re-roll \[?hit rolls?\]?\.?$/i, m => [{ k: 'atk.rr', scope: 'ranged', what: 'hit', v: 'all', cond: { kw: [m[1].toUpperCase()] } }]);
add(/^until the end of the phase, melee weapons equipped by models in your unit have the \[?LETHAL HITS\]? ability\.?$/i, () => [{ k: 'atk.abil', scope: 'melee', abil: 'LETHAL HITS' }]);
add(/^if your unit is an? \[?([A-Z]+)\]? unit, until the end of the phase, improve the armour penetration characteristic of melee weapons equipped by models in your unit by (\d) as well\.?$/i, m => [{ k: 'atk.mod', scope: 'melee', stat: 'ap', n: +m[2], self: { unitKw: [m[1].toUpperCase()] } }]);
add(/^after your unit has resolved all of its shooting attacks, it can make an? \[?normal move\]? of up to (D6|\d+)(\+\d)?"\.?$/i, m => [{ k: 'move', type: 'normal', dist: m[1].toUpperCase() + (m[2] || ''), deferShoot: true }]);
add(/^if your unit \[?remained stationary\]? in your \[?movement phase\]? this turn, it can make an? \[?normal move\]?\.?$/i, () => [{ k: 'move', type: 'normal', dist: 'M', deferShoot: false, needStationary: true }]);

add(/^select one enemy unit within (\d+)["”] of and \[?visible\]? to your unit\.?$/i, m => [{ k: 'select', who: 'enemy', visible: true, within: +m[1] }]);
add(/^select one enemy unit \(excluding \[?([A-Z]+)\]? units\) \[?visible\]? to and within (\d+)" of your unit\.?$/i, m => [{ k: 'select', who: 'enemy', visible: true, within: +m[2], exclKw: m[1].toUpperCase() }]);
add(/^until the end of the phase, each time that enemy unit \[?declares a charge\]?, subtract (\d) from the \[?charge roll\]? \(this is not cumulative[^)]*\)\.?$/i, m => [{ k: 'sel.chargeMod', n: -m[1], noStack: true }]);
add(/^if your unit is not within \[?engagement range\]? of one or more enemy units, remove it from the battlefield and place it into \[?strategic reserves\]?\.?$/i, () => [{ k: 'reserves', unengaged: true }]);
add(/^remove your units from the battlefield and place them into \[?strategic reserves\]?\.?$/i, () => [{ k: 'reserves' }]);
add(/^your unit can shoot as if it were your shooting phase\.?$/i, () => [{ k: 'shootNow' }]);
add(/^after the attacking unit has resolved its attacks, your unit can shoot as if it were your shooting phase, but it must target only that enemy unit when doing so, and can only do so if that enemy unit is an eligible target\.?$/i, () => [{ k: 'shootNow', after: true, onlyAttacker: true }]);
add(/^that enemy unit must immediately take an? \[?battle-shock test\]? and you must roll one d6 for each model in that enemy unit: for each 6, that enemy unit suffers (\d) \[?mortal wounds?\]?\.?$/i, m => [{ k: 'sel.battleshock', mod: 0 }, { k: 'sel.sixesMortal', n: +m[1] }]);
add(/^before removing your model from play, if it has the \[?deadly demise\]? ability, do not roll for that ability; instead, you can choose whether the result of that roll is a 1 or a 6\.?$/i, () => [{ k: 'model.failSafe' }]);
add(/^if your model does not have the \[?deadly demise\]? ability, roll one d6 for each unit within 6" of it: on a 4\+, that unit suffers d3 \[?mortal wounds\]?\.?$/i, () => [{ k: 'note' }]);
add(/^until the end of the phase, weapons equipped by models in the attacking unit have the \[?hazardous\]? ability\.?$/i, () => [{ k: 'sel.hazardous' }]);
add(/^\[?declare a charge\]? with your unit\.?$/i, () => [{ k: 'declareCharge' }]);
add(/^when selecting \[?charge targets\]?, you can only select enemy units that made a \[?fall-back move\]? this phase and are within the maximum distance\.?$/i, () => [{ k: 'declareCharge', onlyFellBack: true, merge: true }]);
// ---- recursos de ejército (YP, Pain tokens, ...): gasto opcional por uso de estratagema ----
const RESN = { YP: 'YP', 'PAIN TOKEN': 'PAIN', 'PAIN TOKENS': 'PAIN' };
add(/^each time you use this stratagem, you can spend up to (\d+) ?YP\.?$/i, m => [{ k: 'res.spend', name: 'YP', n: +m[1], upTo: true }]);
add(/^each time you use this stratagem, you can spend (\d+) ?YP\.?$/i, m => [{ k: 'res.spend', name: 'YP', n: +m[1] }]);
add(/^you can spend (\d+) \[?(pain token)s?\]?\.?$/i, m => [{ k: 'res.spend', name: 'PAIN', n: +m[1] }]);
add(/^until the end of the phase, ranged weapons equipped by models in your unit have the \[?SUSTAINED HITS (\d)\]? ability\.?$/i, m => [{ k: 'atk.abil', scope: 'ranged', abil: 'SUSTAINED HITS ' + m[1] }]);
add(/^if you spent yp during this (?:use|usage) of this stratagem, until the end of the phase, those weapons have the \[?SUSTAINED HITS (\d)\]? ability instead\.?$/i, m => [{ k: 'atk.abil', scope: 'ranged', abil: 'SUSTAINED HITS ' + m[1], gate: 'spent' }]);
add(/^until the end of the phase, each time a model in your unit makes an attack, re-roll a \[?hit roll\]? of 1 and re-roll a \[?wound roll\]? of 1\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1 }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 1 }]);
add(/^if you spent yp during this (?:use|usage) of this stratagem, you can re-roll the hit roll and re-roll a wound roll of 1 instead\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all', gate: 'spent' }]);
add(/^if you spent yp during this (?:use|usage) of this stratagem, you can re-roll a hit roll of 1 and re-roll the wound roll instead\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 'all', gate: 'spent' }]);
add(/^until the end of the phase, each time a model in your unit makes an attack, re-roll a \[?wound roll\]? of 1\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 1 }]);
add(/^if you spent yp during this (?:use|usage) of this stratagem, you can re-roll the wound roll instead\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 'all', gate: 'spent' }]);
add(/^until the end of the phase, each time a model in each of those units makes an attack that targets an enemy unit that is \[?below half-strength\]?, add 1 to the \[?hit roll\]?\.?$/i, () => [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1, cond: { half: true } }]);
add(/^if you spent 1 \[?pain token\]?, add 1 to the \[?wound roll\]? as well\.?$/i, () => [{ k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, cond: { half: true }, gate: 'spent' }]);
add(/^select one enemy unit \(excluding \[?monsters\]? and \[?vehicles\]? ?\) within \[?engagement range\]? of your unit and roll one d6 for each model in your unit, rolling two additional d6 if you spent yp during this use of this stratagem: for each 4\+, that enemy unit suffers 1 \[?mortal wound\]? \(to a maximum of 6 mortal wounds\)\.?$/i, () => [{ k: 'rollMWModels', need: 4, cap: 6, extra: 2, exclKw: ['MONSTER', 'VEHICLE'] }]);
add(/^until the end of the phase, each time a model in your unit makes an attack, you can ignore any or all modifiers to the following: that attack['’]s ballistic skill characteristic; the \[?hit roll\]?; the \[?wound roll\]?; that attack['’]s armour penetration characteristic\.?$/i, () => [{ k: 'atk.ignoreMods', scope: 'all', skill: true, hit: true, wound: true, ap: true }]);
add(/^until the end of the turn, add x" to the move characteristic of models in your unit, where x is the number of yp you spent during this use of this stratagem, and your unit is eligible to \[?declare a charge\]? in a turn in which it \[?advanced\]?\.?$/i, () => [{ k: 'unit.moveBonusSpent' }, { k: 'unit.elig', do: 'declare a charge', after: 'advanced' }]);
add(/^if you spent yp during this use of this stratagem, your unit can make a \[?normal move\]? of up to (\d+)" instead\.?$/i, m => [{ k: 'move.upgradeIfSpent', dist: m[1] }]);
add(/^spend 1 \[?pain token\]?\.?$/i, () => [{ k: 'res.spend', name: 'PAIN', n: 1, mandatory: true }]);
add(/^at the end of the phase, if your unit is still on the battlefield and it is an? \[?([A-Z ]+?)\]? unit, you gain (\d) pain tokens?\.?$/i, m => [{ k: 'res.gainEnd', name: 'PAIN', n: +m[2], kw: m[1].toUpperCase() }]);
add(/^until the end of the phase, each time a model in your unit makes a melee attack that targets that enemy unit, improve the armour penetration characteristic of that attack by 1\.?$/i, () => [{ k: 'atk.mod', scope: 'melee', stat: 'ap', n: 1, onlySel: true, gate: 'notSpent' }]);
add(/^if you spent yp during this use of this stratagem, improve the armour penetration characteristic of that attack by 2 instead\.?$/i, () => [{ k: 'atk.mod', scope: 'melee', stat: 'ap', n: 2, onlySel: true, gate: 'spent' }]);
add(/^your unit['’]s ranged attacks that target a unit \(excluding \[?([A-Z]+)\]? \/ \[?([A-Z]+)\]? units\) have \+1 to \[?wound rolls\]?\.?$/i, m => [{ k: 'atk.mod', scope: 'ranged', stat: 'to wound', n: 1, cond: { notKw: [m[1].toUpperCase(), m[2].toUpperCase()] } }]);
add(/^until the end of the phase, each time a model in your unit makes an attack, add 1 to the damage characteristic of that attack\.?$/i, () => [{ k: 'atk.mod', scope: 'all', stat: 'd', n: 1 }]);
add(/^attacks made by \[?([A-Z]+)\]? models in your unit have \[?devastating wounds\]?\.?$/i, m => [{ k: 'atk.abil', scope: 'all', abil: 'DEVASTATING WOUNDS', selfKw: m[1].toUpperCase() }]);
add(/^until the end of the phase, each time a model in your unit makes an attack that targets the closest enemy unit, you can re-roll the \[?wound roll\]?\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 'all', cond: { closest: 1e9 } }]);
add(/^do not roll one d6 to determine whether \[?mortal wounds\]? are inflicted by your model['’]s deadly demise ability\.?$/i, () => [{ k: 'model.ddAuto' }]);
add(/^instead, mortal wounds are automatically inflicted\.?$/i, () => [{ k: 'note' }]);
add(/^if your unit is below its \[?starting strength\]?, you can re-roll the hit roll instead\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all', self: 'start' }]);
add(/^your unit is not (?:\[?eligible to declare a charge\]?|eligible to declare a charge) or embark within a \[?transport\]? until the end of the turn\.?$/i, () => [{ k: 'unit.noCharge' }, { k: 'unit.flag', flag: 'noEmbark' }]);
add(/^your unit is not \[?eligible to declare a charge\]? until the end of the turn\.?$/i, () => [{ k: 'unit.noCharge' }]);
add(/^select one enemy ([A-Za-z\/ ]+?) unit engaged with your unit and roll (one|two|three|four|five|six) d6: for each (\d)\+, that enemy unit suffers 1 \[?mortal wounds?\]?\.?$/i, m => [{ k: 'rollMWFixed', count: NUMW[m[2].toLowerCase()], need: +m[3], kw: m[1].toUpperCase().split('/').map(x => x.trim()), whole: true }]);
add(/^select one enemy unit within \[?engagement range\]? of your model and roll (one|two|three|four|five|six) d6: for each (\d)\+, that enemy unit suffers 1 \[?mortal wound\]?\.?$/i, m => [{ k: 'rollMWFixed', count: NUMW[m[1].toLowerCase()], need: +m[2] }]);
add(/^your unit['’]s melee attacks have: \[?cleave 1\]?\. or: if that attack already has \[?cleave\]?, \+1 to the value of that \[?cleave\]? \(e\.g\. \[?cleave 1\]? becomes \[?cleave 2\]? ?\)\.?$/i, () => [{ k: 'atk.cleaveBonus' }]);
add(/^roll one d3: your unit suffers a number of \[?mortal wounds\]? equal to the result\.?$/i, () => [{ k: 'self.mortalExpr', dice: 'D3' }]);
add(/^your unit is no longer \[?battle-shocked\]?\.?$/i, () => [{ k: 'self.unshock' }]);
add(/^select one enemy unit within \[?engagement range\]? of your unit and roll one d6 for each \[?([A-Z]+)\]? model in your unit, or roll (four) d6 if your unit has the \[?([A-Z]+)\]? keyword, or roll (six) d6 if your unit has the \[?([A-Z]+)\]? keyword: for each (\d)\+, that enemy unit suffers 1 \[?mortal wound\]?\.?$/i, m => [{ k: 'rollMWKw', need: +m[6], perModel: m[1].toUpperCase(), alt: [{ kw: m[3].toUpperCase(), n: NUMW[m[2]] }, { kw: m[5].toUpperCase(), n: NUMW[m[4]] }] }]);
add(/^or: if that attack already has \[?cleave\]?, \+1 to the value of that \[?cleave\]? \(e\.g\.?.*$/i, () => [{ k: 'atk.cleaveBonus' }]);
add(/^\[?cleave 1\]? becomes \[?cleave 2\]? ?\)\.?$/i, () => [{ k: 'note' }]);
add(/^when a model in your unit is destroyed, if your unit has not been selected to fight this phase, roll one d6, with \+(\d) to that roll if your unit is \[?(riled up)\]?: on an? (\d)\+, do not remove that model from the battlefield\.?$/i, m => [{ k: 'fodMod', n: +m[1], flag: 'riledUp' }, { k: 'fightOnDeath', roll: +m[3] }]);
add(/^when your unit has fought, or at the end of the phase \(whichever comes first\), that model is removed from the battlefield\.?$/i, () => [{ k: 'note' }]);
add(/^until the end of the phase, each time a model in your unit is destroyed, if that model has not fought this phase, roll one d6, adding (\d) if the attacking unit is \[?unravelling\]?: on an? (\d)\+, do not remove the destroyed model from play; it can fight after the attacking unit has finished making its attacks, and is then removed from play\.?$/i, m => [{ k: 'fodMod', n: +m[1], attackerFlag: 'unravelling' }, { k: 'fightOnDeath', roll: +m[2] }]);
add(/^until the end of the phase, each time a model in your unit is destroyed, if that model has not fought this phase, roll one d6, adding (\d) to the result if that unit is \[?losing the wager\]?: on an? (\d)\+, do not remove it from play\.?$/i, m => [{ k: 'fodMod', n: +m[1], flag: 'losingWager' }, { k: 'fightOnDeath', roll: +m[2] }]);
add(/^that destroyed model can fight after the attacking model['’]s unit has finished making its attacks, and is then removed from play\.?$/i, () => [{ k: 'note' }]);
function applyRuntime(game, eff) { /* acciones inmediatas (async): move, reserves, heal, select, battleshock */ }

// Posición automática para un modelo devuelto: a ≤2" de un modelo vivo de la unidad, sin solaparse y fuera de engagement range.
function reviveSpot(game, u, m) {
  const G = require('./geom'), B = (game.scenario.board) || { w: 60, h: 44 }; const foes = game.enemies(u.owner).flatMap(e => U.alive(e).filter(o => o.onBattlefield)); const all = game.units.flatMap(x => U.alive(x).filter(o => o.onBattlefield));
  for (let ring = 0; ring < 40; ring++) for (let k = 0; k < 24; k++) {
    const ang = k * Math.PI / 12, d = ring * 0.5, x = m.x + Math.cos(ang) * d, y = m.y + Math.sin(ang) * d; const t = { ...m, x, y };
    if (x < m.r || y < m.r || x > B.w - m.r || y > B.h - m.r) continue;
    if (all.some(q => q !== m && Math.hypot(q.x - x, q.y - y) < q.r + m.r)) continue;
    if (foes.some(f => G.within(t, f, 2, 5))) continue;
    return { x, y }; }
  return null; }
function validReturn(game, u, m, pos) {   // posición elegida por el jugador: en el tablero, sin solapar peanas y en coherencia (≤2") con un modelo vivo de la unidad
  if (!pos || typeof pos.x !== 'number' || typeof pos.y !== 'number') return false; const B = (game.scenario.board) || { w: 60, h: 44 };
  if (pos.x < m.r || pos.y < m.r || pos.x > B.w - m.r || pos.y > B.h - m.r) return false;
  if (game.units.flatMap(x => U.alive(x).filter(o => o.onBattlefield)).some(q => q !== m && Math.hypot(q.x - pos.x, q.y - pos.y) < q.r + m.r)) return false;
  return U.alive(u).filter(o => o.onBattlefield && o !== m).some(o => Math.hypot(o.x - pos.x, o.y - pos.y) - o.r - m.r <= 2);
}
function returnSlot(game, u, m) {
  const G = require('./geom'), B = (game.scenario.board) || { w: 60, h: 44 }; const live = U.alive(u).filter(o => o.onBattlefield); const foes = game.enemies(u.owner).flatMap(e => U.alive(e));
  const all = game.units.flatMap(x => U.alive(x).filter(o => o.onBattlefield));
  for (let ring = 0; ring < 6; ring++) for (const o of live) for (let k = 0; k < 16; k++) {
    const ang = k * Math.PI / 8, d = o.r + m.r + 0.1 + ring * 0.3, x = o.x + Math.cos(ang) * d, y = o.y + Math.sin(ang) * d; const t = { ...m, x, y };
    if (x < m.r || y < m.r || x > B.w - m.r || y > B.h - m.r) continue;
    if (all.some(q => q !== m && Math.hypot(q.x - x, q.y - y) < q.r + m.r)) continue;
    if (foes.some(f => G.within(t, f, 2, 5))) continue;
    if (!live.some(q => G.within(t, q, 2, 5))) continue;
    return { x, y };
  }
  return null;
}
async function runPostMove(game, j) {
  const u = j.unit, p = j.player; if (!U.alive(u).length || u.location !== 'battlefield') return;
  if (game.engaged(u)) { await game.notify(`${j.name}: ${u.name} está dentro del Engagement Range de una unidad enemiga; no puede hacer el movimiento.`, p); return; }
  const yes = await game.ask('useUnitAbility', p, { unit: u, ability: j.name, text: `Hacer un movimiento Normal de hasta ${j.dist}"${j.noFly ? '' : ' (como si tuvieran FLY)'}` }, () => true); if (!yes) return;
  const f = game.tf(u), keep = { moved: f.moved, advanced: f.advanced, fellBack: f.fellBack };
  await game.runMove(u, p, 'normal', { maxFor: () => j.dist, fly: () => !j.noFly, passMVEnemies: !j.noFly, after: () => (game.engagedNoAir && game.engagedNoAir(u).length) ? 'Tras mover, la unidad debe estar sin enganchar' : null }, {});
  Object.assign(game.tf(u), keep); await game.notify(`${j.name}: ${u.name} resuelve su movimiento Normal de hasta ${j.dist}".`, p);
}
async function runShootNow(game, job) {
  const { unit: u, player: p } = job; if (!U.alive(u).length || u.location !== 'battlefield') return;
  if (job.onlyTarget && !(U.alive(job.onlyTarget).length)) return;
  const types = game.shootingTypes(u); if (!types.length) { await game.notify(`${u.name}: no puede disparar.`, p); return; }
  const type = await game.ask('selectShootingType', p, { unit: u, types }, () => types[0]);
  await game.shoot(u, types.includes(type) ? type : types[0], { ...(job.onlyTarget ? { onlyTarget: job.onlyTarget } : {}), ...(job.only ? { only: job.only } : {}), ...(job.onlyWeapon ? { onlyWeapon: job.onlyWeapon } : {}) });
}
// Cogitated Need: «must end that move as close as possible to the closest objective marker» (objetivo más cercano al inicio del movimiento; cada modelo termina lo más cerca posible)
function towardWhile(game, u, dist, tgt) {   // «must end that move as close as possible to that enemy unit»: cada modelo termina lo más cerca posible (tolerancia de 1" como el surge)
  if (!tgt || !U.alive(tgt).length) return undefined; const G = require('./geom');
  return saved => { for (const m of U.alive(u)) { const s = saved.get(m.id); if (!s) continue; const st = { ...s, r: m.r, len: m.len, h: m.h }, maxD = dist == null ? m.prof.M : dist;
      const d0 = Math.min(...U.alive(tgt).map(o => G.hdist(st, o))), d1 = Math.min(...U.alive(tgt).map(o => G.hdist(m, o)));
      if (d1 > Math.max(2, d0 - maxD) + 1 + 1e-9) return 'Cada modelo debe terminar el movimiento lo más cerca posible de la unidad enemiga'; } return null; };
}
function objWhile(game, u, dist, selOb) {
  const al = U.alive(u); if (!al.length) return undefined;
  const cx = al.reduce((s, m) => s + m.x, 0) / al.length, cy = al.reduce((s, m) => s + m.y, 0) / al.length;
  const objs = ((game.scenario && game.scenario.objectives) || []).slice().sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy)); const ob = selOb || objs[0]; if (!ob) return undefined;
  return saved => { for (const m of U.alive(u)) { const s0 = saved.get(m.id); if (!s0) continue; const maxD = dist == null ? m.prof.M : dist;
    const d0 = Math.max(0, Math.hypot(s0.x - ob.x, s0.y - ob.y) - m.r), d1 = Math.max(0, Math.hypot(m.x - ob.x, m.y - ob.y) - m.r);
    if (d1 > d0 - Math.min(maxD, d0) + 1 + 1e-9) return 'Cada modelo debe terminar el movimiento lo más cerca posible del objetivo más cercano'; } return null; };
}

// Vengeance For The Martyr!: si el modelo destruido era MAGUS/PRIMUS/ACOLYTE ICONWARD, la repetición pasa a ser de cualquier tirada de impacto
function strongV(eff) { const st = eff.ops.find(o => o.k === 'sel.auraStrong'); const m = eff.ctx && eff.ctx.model; if (!st || !m) return false; return st.kws.some(k => U.modelKw(m).includes(k) || U.unitKeywords(m.unit || {}).has(k)); }

async function applyAsync(game, eff) {
  const u = eff.target, p = eff.player; if (!u) return; gateStates(game, eff);
  const noteOps = ['note'];
  let sel = null; const cx = eff.ctx || {}; const ctxEnemy = cx.mover || cx.attacker || cx.enemy || null;
  for (const op of eff.ops) {
    if (op.needMir && !eff.mirD) continue;   // «If you discarded a Miracle dice…»
    if (!sel && (op.k.startsWith('sel.') || (op.k === 'state' && op.onSel)) && ctxEnemy && ctxEnemy.owner !== p && U.alive(ctxEnemy).length) { sel = ctxEnemy; eff.selected = sel; }
    if (op.k === 'army.units') {   // efecto hijo sobre cada unidad del ejército que cumpla las palabras clave (mismo objetivo seleccionado y misma duración)
      for (const x of game.units.filter(y => y.owner === p && y.location === 'battlefield' && U.alive(y).length && op.kw.every(k => U.unitKeywords(y).has(k)))) { const ef = { ctx: eff.ctx, stratagem: eff.stratagem, player: p, target: x, round: game.round, turn: game.turn, phase: game.phase, ops: op.ops.map(o2 => ({ ...o2 })), duration: eff.duration || 'phase', selected: eff.selected, undo: [] }; (game.activeEffects ||= []).push(ef); applyOps(game, ef); }
      continue; }
    if (op.k === 'cp.gainIfDestroyedKw') { const d = eff.ctx && eff.ctx.unit; const ks = d ? new Set([...(d.keywords || []), ...d.models.flatMap(m => m.keywords || [])]) : new Set(); if (ks.has(op.kw)) { game.players[p].cp += op.n; await game.notify(`${eff.stratagem}: la unidad destruida era ${op.kw}; ganas ${op.n} CP.`, p); } continue; }
    if (op.k === 'unit.auraOps') {   // «Your unit has the following ability: X (Aura)…»: efecto dinámico sobre las unidades amigas a ≤N" de esta unidad
      const src = u, within = x => U.alive(src).length && (x === src || game.unitDist(src, x) <= op.range + (game.auraBonus ? game.auraBonus(src) : 0) + 1e-9);
      for (const x of game.units.filter(y => y.owner === p && (U.unitKeywords(y).has(op.kw)))) { const ef = { ctx: eff.ctx, stratagem: eff.stratagem, player: p, target: x, round: game.round, turn: game.turn, phase: game.phase, ops: op.ops.map(o2 => ({ ...o2, cond: { ...(o2.cond || {}), fn: (g2, att) => within(att) } })), duration: eff.duration || 'phase', undo: [] }; (game.activeEffects ||= []).push(ef); applyOps(game, ef); }
      await game.notify(`${eff.stratagem}: ${u.name} tiene el aura Honoured Interred hasta el final de la fase.`, p); continue; }
    if (op.k === 'unit.splitAll') {
      const al = U.alive(u); if (al.length < 2) { await game.notify(`${u.name}: no puede dividirse.`, p); continue; }
      const news = []; for (const m of al.slice(1)) { const nu = game.splitUnitBy(u, x => x === m); news.push(nu); } require('./unitabil').install(game, news);
      await game.notify(`${eff.stratagem}: ${u.name} se divide en ${al.length} unidades de un modelo.`, p); continue; }
    if (op.k === 'sel.prosecuted') {   // la unidad seleccionada está «prosecuted» hasta el final del turno: los ataques contra ella tienen +1 AP
      const t = eff.selected; if (!t) { await game.notify(`${eff.stratagem}: no hay unidad enemiga seleccionada.`, p); continue; }
      const ef = { ctx: eff.ctx, stratagem: eff.stratagem, player: p, target: t, round: game.round, turn: game.turn, phase: game.phase, ops: [{ k: 'def.ap', n: -op.n }], duration: 'turn', undo: [] }; (game.activeEffects ||= []).push(ef); applyOps(game, ef);
      await game.notify(`${eff.stratagem}: ${t.name} está prosecuted hasta el final del turno (los ataques contra ella tienen +1 AP).`, p); continue; }
    if (op.k === 'blessings.roll') { if (game.blessingsRoll) await game.blessingsRoll(op.max, eff.stratagem); else await game.notify(`${eff.stratagem}: tu ejército no tiene Blessings of Khorne.`, p); continue; }
    if (op.k === 'idol.select') { const IDOLS = ['Idol of Infinite Rage', 'Idol of Burning Wrath', 'Idol of Blessed Blood']; const c = await game.ask('chooseAbilityOption', p, { ability: eff.stratagem, options: IDOLS }, () => IDOLS[0]); eff.idol = IDOLS.includes(c) ? c : (typeof c === 'number' ? IDOLS[c] || IDOLS[0] : IDOLS[0]); continue; }
    if (op.k === 'idol.apply') { if (game.idolOverride && eff.idol) { game.idolOverride(u, eff.idol); await game.notify(`${eff.stratagem}: ${eff.idol} está activo para ${u.name} hasta el inicio de tu próxima fase de Mando (en lugar de cualquier otro Idol activo).`, p); } else await game.notify(`${eff.stratagem}: tu ejército no tiene Idols of Khorne.`, p); continue; }
    if (op.k === 'setup.summon') {   // colocar la unidad (en Reservas) a ≤N" del modelo destruido y a más de M" de todo enemigo
      const dm = eff.ctx && eff.ctx.model; if (!dm) { await game.notify(`${eff.stratagem}: no se pudo determinar el modelo destruido; colócala manualmente.`, p); continue; }
      const G0 = require('./geom'), foes = game.enemies(p).filter(x => x.location === 'battlefield' && U.alive(x).length), prev = u.location; u.location = 'battlefield'; let ok = false;
      const o2 = { wholly: m => G0.hdist(m, dm) + 2 * m.r <= op.dist + 1e-9, each: m => foes.some(f => U.alive(f).some(fm => G0.hdist(m, fm) <= op.away + 1e-9)) ? `Un modelo está a ${op.away}" o menos de una unidad enemiga` : null, allowEngaged: false, info: { mode: 'summon', dist: op.dist, from: dm, away: op.away } };
      for (let i = 0; i < 5 && !ok; i++) { const plan = await game.ask('setUpUnit', p, { unit: u, kind: 'summon', ...o2.info }, () => null); if (!plan) break; const r = game.validateSetUp(u, plan, o2); if (r.ok) ok = true; else await game.notify('Colocación no válida: ' + r.errors.join('; '), p); }
      if (!ok) { u.location = prev; U.alive(u).forEach(m => { m.onBattlefield = false; }); await game.notify(`${eff.stratagem}: no se pudo colocar la unidad; sigue en Reservas.`, p); } else { u.location = 'battlefield'; await game.notify(`${eff.stratagem}: ${u.name} aparece a ${op.dist}" de ${dm.unit ? dm.unit.name : 'la unidad destruida'}.`, p); }
      continue; }
    if (op.k === 'pal.select') {   // unidad amiga asociada (Daemonic Fury / Daemontide / Blessing Of Burning Blood)
      const pool = (op.fromTargets && eff.ctx && eff.ctx.targets ? eff.ctx.targets.filter(x => x.owner === p) : game.units.filter(x => x.owner === p)).filter(x => x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has(op.kw) && game.unitDist(u, x) <= op.within + 1e-9);
      eff.pal = null; if (!pool.length) await game.notify(`${eff.stratagem}: no hay ninguna unidad ${op.kw} amiga a ${op.within}" de ${u.name}.`, p);
      else { const c = pool.length > 1 ? await game.ask('selectFriendlyUnit', p, { units: pool, reason: eff.stratagem }, () => pool[0]) : pool[0]; eff.pal = pool.includes(c) ? c : pool[0]; }
      continue; }
    if (op.k === 'pal.apply') { if (!eff.pal) continue; if (op.needs && !(game.khorne && game.khorne.active(op.needs))) { await game.notify(`${eff.stratagem}: ${op.needs} no está activa para tu ejército; no se aplica.`, p); continue; }
      const ef = { ctx: eff.ctx, stratagem: eff.stratagem, player: p, target: eff.pal, round: game.round, turn: game.turn, phase: game.phase, ops: op.ops.map(o2 => ({ ...o2 })), duration: op.dur, undo: [] }; (game.activeEffects ||= []).push(ef); applyOps(game, ef);
      await game.notify(`${eff.stratagem}: ${eff.pal.name} recibe el efecto hasta el final de ${op.dur === 'turn' ? 'el turno' : 'la fase'}.`, p); continue; }
    if (op.k === 'pal.return') { const q = eff.pal; if (!q) continue; const kws = U.unitKeywords(q); const n = kws.has('MOUNTED') ? 1 : kws.has('BEAST') ? game.dice.expr('D3') : kws.has('INFANTRY') ? game.dice.expr('D6') : 0;
      if (!n) await game.notify(`${q.name}: no es MOUNTED, BEAST ni INFANTRY.`, p); else await returnDead(game, p, q, n, { anyKw: true }); continue; }
    if (op.k === 'khorne.worthy') { if (!game.khorne) { await game.notify(`${eff.stratagem}: tu ejército no usa Blood Tithe.`, p); continue; } await game.khorne.gain(game.dice.expr('D3'), eff.stratagem); await game.khorne.spend(); continue; }
    if (op.k === 'aura.rrCharge') { const src = u; const fn = x => !eff.ended && x.owner === p && U.alive(src).length && U.unitKeywords(x).has(op.kw) && (x === src || game.unitDist(src, x) <= op.range + (game.auraBonus ? game.auraBonus(src) : 0) + 1e-9);
      (game.rrChargeFns ||= []).push(fn); eff.undo.push(() => { game.rrChargeFns = (game.rrChargeFns || []).filter(f => f !== fn); }); await game.notify(`${eff.stratagem}: las unidades ${op.kw} a ${op.range}" de ${u.name} pueden repetir tiradas de carga hasta el final de la fase.`, p); continue; }
    if (op.k === 'synapse.channel') { const src = u; const fn = x => !eff.ended && x.owner === p && x.location === 'battlefield' && U.alive(src).length && U.unitKeywords(x).has('TYRANIDS') && (x === src || game.unitDist(src, x) <= op.range + 1e-9);
      (game.synapseExt ||= []).push(fn); eff.undo.push(() => { game.synapseExt = (game.synapseExt || []).filter(f => f !== fn); }); await game.notify(`${eff.stratagem}: mientras una unidad TYRANIDS amiga esté a ${op.range}" de ${u.name}, cuenta como dentro del Synapse Range de tu ejército hasta el final del turno.`, p); continue; }
    if (op.k === 'sel.own') {   // Surprise Assault: enemigo elegido como objetivo de los ataques de tu unidad
      const pool = (cx.enemyTargets || cx.targets || []).filter(x => x.owner !== p && U.alive(x).length); sel = null;
      if (!pool.length) await game.notify(`${eff.stratagem}: no hay ninguna unidad enemiga elegida como objetivo.`, p);
      else { const c = pool.length > 1 ? await game.ask('selectEnemyUnit', p, { units: pool, reason: eff.stratagem }, () => pool[0]) : pool[0]; sel = pool.includes(c) ? c : pool[0]; eff.selected = sel; }
      continue; }
    if (op.k === 'sel.aura') { if (!sel) continue; const src = u; const within = x => op.range == null || U.alive(src).length && (x === src || game.unitDist(src, x) <= op.range + (game.auraBonus ? game.auraBonus(src) : 0) + 1e-9);
      for (const x of game.units.filter(y => y.owner === p && y.location === 'battlefield' && U.alive(y).length && U.unitKeywords(y).has(op.kw))) { const ef = { ctx: eff.ctx, stratagem: eff.stratagem, player: p, target: x, round: game.round, turn: game.turn, phase: game.phase, ops: op.ops.map(o2 => ({ ...o2, ...(strongV(eff) ? { v: 'all' } : {}), onlySel: true, cond: { ...(o2.cond || {}), fn: (g2, att, ...r2) => within(att) && (!o2.cond || !o2.cond.fn || o2.cond.fn(g2, att, ...r2)) } })), duration: eff.duration || 'phase', selected: sel, undo: [] }; (game.activeEffects ||= []).push(ef); applyOps(game, ef); }
      await game.notify(op.range == null ? `${eff.stratagem}: las unidades ${op.kw} de tu ejército obtienen el efecto contra ${sel.name} hasta el final de la fase.` : `${eff.stratagem}: contra ${sel.name}, las unidades ${op.kw} a ${op.range}" de ${u.name} repiten impactos y heridas de 1 hasta el final de la fase.`, p); continue; }
    if (op.k === 'ha.select') { const H = game.hyperAdapt; if (!H) { await game.notify(`${eff.stratagem}: tu ejército no usa Hyper-adaptations.`, p); continue; }
      if (!eff.haChoice) { const opts = H.names.filter(n => n !== H.first()); const c = await game.ask('chooseAbilityOption', p, { ability: eff.stratagem + ': Hyper-adaptation', options: opts }, () => opts[0]); eff.haChoice = opts.includes(c) ? c : opts[0]; }
      H.apply(u, eff.haChoice, 'nextCommand'); await game.notify(`${eff.stratagem}: ${eff.haChoice} está activa para ${u.name} hasta el inicio de tu próxima fase de Mando.`, p); continue; }
    if (op.k === 'imp.select') { const I = game.synImp; if (!I) { await game.notify(`${eff.stratagem}: tu ejército no usa Synaptic Imperatives.`, p); continue; } const c = await game.ask('chooseAbilityOption', p, { ability: eff.stratagem + ': Synaptic Imperative', options: I.names }, () => I.names[0]); eff.impChoice = I.names.includes(c) ? c : I.names[0]; continue; }
    if (op.k === 'imp.apply') { const I = game.synImp; if (I && eff.impChoice) { I.override(u, eff.impChoice); await game.notify(`${eff.stratagem}: ${eff.impChoice} está activo para ${u.name} en lugar de cualquier otro Imperative, hasta el inicio de tu próxima fase de Mando.`, p); } continue; }
    if (op.k === 'sel.noCover') { if (sel) { sel.flags.noCover = true; eff.undo.push(() => { sel.flags.noCover = false; }); await game.notify(`${eff.stratagem}: ${sel.name} no puede tener el Benefit of Cover hasta el final de la fase.`, p); } continue; }
    if (op.k === 'sel.fightOnly') { if (sel) { u.flags.fightOnly = sel; eff.undo.push(() => { delete u.flags.fightOnly; }); await game.notify(`${eff.stratagem}: los modelos de ${u.name} solo pueden atacar a ${sel.name} hasta el final de la fase.`, p); } continue; }
    if (op.k === 'pair.apply') {   // Fields Of Fire: la unidad REGIMENT y la SQUADRON elegidas atacan a la unidad enemiga seleccionada
      if (!sel) continue; const need = U.unitKeywords(u).has('REGIMENT') ? 'SQUADRON' : 'REGIMENT'; const pool = game.units.filter(x => x !== u && x.owner === p && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has(need) && !game.tf(x).shot);
      let other = null; if (pool.length) { const c = await game.ask('selectFriendlyUnit', p, { units: pool, reason: eff.stratagem + ' (' + need + ')' }, () => pool[0]); other = pool.includes(c) ? c : pool[0]; }
      for (const x of [u, other].filter(Boolean)) { const ef = { ctx: eff.ctx, stratagem: eff.stratagem, player: p, target: x, round: game.round, turn: game.turn, phase: game.phase, ops: op.ops.map(o2 => ({ ...o2 })), duration: eff.duration || 'phase', selected: sel, undo: [] }; (game.activeEffects ||= []).push(ef); applyOps(game, ef); }
      await game.notify(`${eff.stratagem}: ${[u, other].filter(Boolean).map(x => x.name).join(' y ')} mejoran el AP en 1 contra ${sel.name} hasta el final de la fase.`, p); continue; }
    if (op.k === 'multi.apply') {   // «una o más unidades amigas X a ≤N" de tu unidad»
      const pool = game.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && [].concat(op.kw).every(k => U.unitKeywords(x).has(k)) && (x === u || game.unitDist(u, x) <= op.within + 1e-9)); const chosen = [];
      for (let k = 0; k < pool.length; k++) { const rest = pool.filter(x => !chosen.includes(x)); if (!rest.length) break; const none = { id: 'none', name: chosen.length ? '— ninguna más —' : '— ninguna —', _none: true };
        const c = await game.ask('selectFriendlyUnit', p, { units: [...rest, none], reason: eff.stratagem + (chosen.length ? ' (otra unidad)' : '') }, () => (chosen.length ? none : rest[0])); if (!c || c._none || !rest.includes(c)) break; chosen.push(c); }
      for (const x of chosen) { const ef = { ctx: eff.ctx, stratagem: eff.stratagem, player: p, target: x, round: game.round, turn: game.turn, phase: game.phase, ops: op.ops.map(o2 => ({ ...o2 })), duration: eff.duration || 'phase', undo: [] }; (game.activeEffects ||= []).push(ef); applyOps(game, ef); if (op.asyncOps) await applyAsync(game, ef); }
      await game.notify(chosen.length ? `${eff.stratagem}: ${chosen.map(x => x.name).join(', ')} ${op.label || 'pueden repetir tiradas de Advance hasta el final de la fase'}.` : `${eff.stratagem}: no se eligió ninguna unidad.`, p); continue; }
    if (op.k === 'cover.blocker') { const src = u; const b = { eff, src, owner: p, tgtKw: op.tgtKw || null, selfForce: !!op.selfForce }; (game.coverBlockers ||= []).push(b); eff.undo.push(() => { game.coverBlockers = (game.coverBlockers || []).filter(x => x !== b); }); await game.notify(`${eff.stratagem}: ${u.name} otorga cobertura según el texto de la estratagema hasta el final de la fase.`, p); continue; }
    if (op.k === 'charge.mines') { const m = { eff, src: u, owner: p }; (game._mines ||= []).push(m); eff.undo.push(() => { game._mines = (game._mines || []).filter(x => x !== m); });
      if (!game._minesOn) { game._minesOn = true; game.on('chargeMoveEnded', async (g, cu) => { for (const mn of (g._mines || []).filter(x => !x.eff.ended && cu.owner !== x.owner && U.alive(cu).length && U.alive(x.src).length && g.engagedWith(cu).includes(x.src))) { const dice = U.alive(cu).map(() => g.dice.d6()), n = Math.min(6, dice.filter(r => r >= 5).length); await g.notify(`${mn.eff.stratagem}: ${cu.name} termina su carga en Engagement Range de ${mn.src.name}; ${dice.length} D6 (${dice.join(',')}) → ${n} herida(s) mortal(es).`, mn.owner); if (n) { await require('./attack').mortalWoundsA(g.ctx(), cu, n); await g.flushDestroyed(); } } }); }
      continue; }
    if (op.k === 'setup.edge') {   // Imposing Arrival: ≤N" del borde del campo y >M" de todo enemigo
      const B = game.scenario.board || { w: 60, h: 44 }, foes = game.enemies(p).filter(x => x.location === 'battlefield' && U.alive(x).length), G0 = require('./geom'), prev = u.location; u.location = 'battlefield'; let ok = false;
      const edge = m => Math.min(m.x - m.r, B.w - m.x - m.r, m.y - m.r, B.h - m.y - m.r);
      const o2 = { wholly: m => edge(m) <= op.dist + 1e-9, each: m => foes.some(f => U.alive(f).some(fm => G0.hdist(m, fm) <= op.away + 1e-9)) ? `Un modelo está a ${op.away}" o menos de una unidad enemiga` : null, allowEngaged: false, info: { mode: 'edge', dist: op.dist, away: op.away } };
      for (let k = 0; k < 5 && !ok; k++) { const plan = await game.ask('setUpUnit', p, { unit: u, kind: 'edge', ...o2.info }, () => null); if (!plan) break; const r = game.validateSetUp(u, plan, o2); if (r.ok) ok = true; else await game.notify('Colocación no válida: ' + r.errors.join('; '), p); }
      if (!ok) { u.location = prev; U.alive(u).forEach(m => { m.onBattlefield = false; }); await game.notify(`${eff.stratagem}: no se pudo colocar la unidad; sigue en Reservas.`, p); } else { u.location = 'battlefield'; game.tf(u).setUp = true; game.tf(u).ingressDone = true; await game.notify(`${eff.stratagem}: ${u.name} aparece a ${op.dist}" o menos del borde del campo.`, p); }
      continue; }
    if (op.k === 'sel.tmLdTest') {   // Growing Dread: test de Liderazgo −1 de la unidad enemiga; si falla, no realiza esa Tactical Manoeuvre ni otra este turno
      const foe = (eff.ctx && eff.ctx.mover) || sel; if (!foe) continue; const d = game.dice.twoD6() + op.mod; const r = U.leadershipRoll(foe, { twoD6: () => d });
      await game.notify(`${eff.stratagem}: test de Liderazgo de ${foe.name} ${r.roll} → ${r.success ? 'superado' : 'fallado'}.`, p);
      if (!r.success) { game.tf(foe).baTMBlocked = true; await game.notify(`${foe.name} no realiza esa Tactical Manoeuvre y no puede realizar otra este turno (puede actuar con normalidad).`, p); } continue; }
    if (op.k === 'afterFB.move') { const foe = eff.ctx && eff.ctx.mover; if (!foe) continue; (game.pendingAfterFB ||= []).push({ unit: u, player: p, foe, name: eff.stratagem }); await game.notify(`${eff.stratagem}: cuando ${foe.name} termine su movimiento de retirada, ${u.name} podrá hacer un movimiento normal si no está en Engagement Range de unidades enemigas.`, p); continue; }
    if (op.k === 'obj.pickVisUncontrolled') {   // Opportunistic Thieves: «Select one objective marker you do not control that is visible to your unit»
      const T9 = require('./terrain'), sc = game.scenario; if (game.updateObjectives) game.updateObjectives(); const env = game.env();
      const obs = (sc.objectives || []).filter(o => o.controller !== p && U.alive(u).some(m => { try { return T9.visible(m, { x: o.x, y: o.y, r: o.r || 0.79, h: 0.2, z: 0, destroyed: false, unit: null }, env); } catch (er) { return false; } })); eff.selObj = null;
      if (!obs.length) await game.notify(`${eff.stratagem}: ningún objetivo que no controlas es visible para ${u.name}.`, p); else { const c = obs.length > 1 ? await game.ask('selectObjective', p, { options: obs, reason: eff.stratagem }, () => obs[0]) : obs[0]; eff.selObj = obs.includes(c) ? c : obs[0]; } continue; }
    if (op.k === 'obj.pickUnit') { const sc = game.scenario; if (game.updateObjectives) game.updateObjectives(); const obs = (sc.objectives || []).filter(o => o.controller === p && U.alive(u).some(m => T.inRange(m, o, sc))); eff.selObj = null;
      if (!obs.length) await game.notify(`${eff.stratagem}: ${u.name} no está al alcance de ningún objetivo que controlas.`, p); else { const c = obs.length > 1 ? await game.ask('selectObjective', p, { options: obs, reason: eff.stratagem }, () => obs[0]) : obs[0]; eff.selObj = obs.includes(c) ? c : obs[0]; } continue; }
    if (op.k === 'orders.ext' || op.k === 'orders.link' || op.k === 'orders.vox' || op.k === 'orders.coord') { if (game.orderApi) await game.orderApi[op.k](eff, u, op); else await game.notify(`${eff.stratagem}: tu ejército no emite Órdenes.`, p); continue; }
    if (op.k === 'unit.noChargeTurn') { if (op.ifMoved && !(eff._pos0 && U.alive(u).some((m, k) => eff._pos0[k] && (eff._pos0[k][0] !== m.x || eff._pos0[k][1] !== m.y)))) continue; game.tf(u).noCharge = true; continue; }
    if (op.k === 'votann.hostile') { const st = game.players[p].votann; if (!st) continue; const yp = (game.players[p].res || {}).YP || 0; if (yp <= op.max) { await st.setMode('Hostile Acquisition'); await game.notify(`${eff.stratagem}: te quedan ${yp} YP (≤${op.max}); tus unidades tienen Hostile Acquisition hasta el inicio de tu siguiente turno.`, p); } else await game.notify(`${eff.stratagem}: te quedan ${yp} YP (>${op.max}); sigues con Fortify Takeover.`, p); continue; }
    if (op.k === 'vf.select') { const spentOk = !op.gate || eff.spent > 0; if (!spentOk) continue; const near = x => U.alive(x).some(m => U.alive(u).some(um => require('./geom').hdist(m, um) <= 6 + 1e-9));
      const pool = game.units.filter(x => x.owner === p && x !== u && x.location === 'battlefield' && U.alive(x).length && op.kws.some(k => U.unitKeywords(x).has(k)) && near(x)); eff.pal = null;
      if (!pool.length) await game.notify(`${eff.stratagem}: no hay ninguna unidad ${op.kws.join('/')} a 6" de ${u.name}.`, p); else { const c = pool.length > 1 ? await game.ask('selectFriendlyUnit', p, { units: pool, reason: eff.stratagem }, () => pool[0]) : pool[0]; eff.pal = pool.includes(c) ? c : pool[0]; } continue; }
    if (op.k === 'vf.shoot') { const q = eff.pal, at = eff.ctx && eff.ctx.attacker; if (!q || !at || !U.alive(at).length) continue; await runShootNow(game, { unit: q, player: p, onlyTarget: at, name: eff.stratagem }); continue; }
    if (op.k === 'unit.lingerKiller') { u.flags.lingerOnDeath = 2; u.flags.lingerBonus = null; u.flags.lingerMW = true; u.flags.lingerModelFn = m => U.modelKw(m).includes('KILLER') || U.unitKeywords(m.unit || u).has('KILLER'); eff.undo.push(() => { u.flags.lingerOnDeath = undefined; u.flags.lingerMW = false; u.flags.lingerModelFn = null; }); continue; }
    if (op.k === 'sel.suppress') { if (!sel) continue; const old = sel.flags.noOverwatchTurn; sel.flags.noOverwatchTurn = game.turn; sel.flags.chargeRR = { owner: p, turn: game.turn, kw: 'GENESTEALER CULTS' }; eff.undo.push(() => { sel.flags.noOverwatchTurn = old; delete sel.flags.chargeRR; }); await game.notify(`${eff.stratagem}: ${sel.name} no puede ser objetivo de Fire Overwatch y las cargas GENESTEALER CULTS contra ella pueden repetir la tirada de carga este turno.`, p); continue; }
    if (op.k === 'sel.auraStrong') continue;
    if (op.k === 'al.select') { const gsc = game.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('GENESTEALER CULTS'));
      const foes = game.enemies(p).filter(e => e.location === 'battlefield' && U.alive(e).length && gsc.some(g2 => game.engagedWith(g2).includes(e)));
      eff.alEnemy = null; if (!foes.length) { await game.notify(`${eff.stratagem}: no hay unidades enemigas en Engagement Range de unidades GENESTEALER CULTS.`, p); continue; }
      const c = foes.length > 1 ? await game.ask('selectEnemyUnit', p, { units: foes, reason: eff.stratagem }, () => foes[0]) : foes[0]; eff.alEnemy = foes.includes(c) ? c : foes[0]; continue; }
    if (op.k === 'al.engTarget') { const e = eff.alEnemy; if (!e) continue; u.flags.engTarget = e; u.flags.alAfter = { enemy: e, shot: false, ef: eff.stratagem, brood: eff.ops.some(o2 => o2.k === 'al.broodFlag') };
      if (!game._alHook) { game._alHook = true;
        game.on('attacksResolved', async (g, su, tgt) => { if (su.flags.alAfter && tgt === su.flags.alAfter.enemy) su.flags.alAfter.shot = true; });
        game.on('unitAttacksDone', async (g, su) => { const a = su.flags.alAfter; if (!a) return; delete su.flags.alAfter; delete su.flags.engTarget; if (!a.shot) return;
          const gsc = g.units.filter(x => x.owner === su.owner && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('GENESTEALER CULTS') && g.engagedWith(x).includes(a.enemy));
          for (const x of gsc) { const r = g.dice.d6();
            if (a.brood) { const n = r >= 5 ? 2 : r >= 2 ? 1 : 0; await g.notify(`${a.ef}: ${x.name} tira ${r}${n ? ' → sufre ' + n + ' herida(s) mortal(es)' : ' → sin efecto'}.`, su.owner); if (n) { await require('./attack').mortalWoundsA(g.ctx(), x, n, false); await g.flushDestroyed(); } continue; }   // For the Brood: 2-4 → 1 herida mortal; 5+ → 2
            await g.notify(`${a.ef}: ${x.name} tira ${r}${r >= 5 ? ' → sufre D3+1 heridas mortales' : ' → sin efecto'}.`, su.owner); if (r >= 5) { const n = g.dice.expr('D3') + 1; await require('./attack').mortalWoundsA(g.ctx(), x, n, false); await g.flushDestroyed(); } } }); }
      await game.notify(`${eff.stratagem}: ${u.name} puede disparar a ${e.name} aunque esté enganchada.`, p); continue; }
    if (op.k === 'al.after' || op.k === 'al.broodFlag') continue;
    if (op.k === 'bh.start') { eff.bhOn = true; eff.undo.push(() => { eff.bhOn = false; });
      if (!game._bhHook) { game._bhHook = true; game.on('unitSelectedToShoot', async (g, su) => { for (const e2 of (g.activeEffects || []).filter(x => x.bhOn && x.target && U.alive(x.target).length && su.owner !== x.player)) {
        if (g.unitDist(su, e2.target) > 9 + 1e-9) continue; const roll = g.dice.twoD6() - 1; const lds = U.alive(su).map(m => m.prof.Ld).filter(v => v != null); const ok = lds.some(l => roll >= l);
        await g.notify(`${e2.stratagem}: ${su.name} hace un test de Liderazgo con −1: ${roll} → ${ok ? 'superado' : 'fallado; −1 a impactar contra ' + e2.target.name}.`, su.owner);
        if (!ok) { const ch = { target: su, player: e2.player, turn: g.turn, round: g.round, phase: g.phase, stratagem: e2.stratagem + ' (−1 a impactar)', ops: [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: -1, onlyVsSrc: true }], vs: e2.target, duration: 'phase', undo: [], text: '−1 a impactar' }; (g.activeEffects ||= []).push(ch); applyOps(g, ch); } } }); }
      await game.notify(`${eff.stratagem}: las unidades enemigas a ≤9" de ${u.name} que sean elegidas para disparar harán un test de Liderazgo con −1.`, p); continue; }
    if (op.k === 'duo.select') { eff.duo = null; const need = op.other === 'AM_GSC' ? (U.unitKeywords(u).has('ASTRA MILITARUM') ? 'GENESTEALER CULTS' : 'ASTRA MILITARUM') : op.other === 'SAME' ? 'T’AU EMPIRE' : 'GENESTEALER CULTS'; const hasNeed = x => op.other === 'SAME' ? ['T’AU EMPIRE', 'TAU EMPIRE', 'T\'AU EMPIRE'].some(k => U.unitKeywords(x).has(k)) : U.unitKeywords(x).has(need);
      const pool = game.units.filter(x => x !== u && x.owner === p && x.location === 'battlefield' && U.alive(x).length && hasNeed(x) && !game.tf(x).shot && !game.tf(x).fought);
      if (!pool.length) { await game.notify(`${eff.stratagem}: no hay una segunda unidad ${need} elegible.`, p); continue; }
      const c = await game.ask('selectFriendlyUnit', p, { units: pool, reason: eff.stratagem + ' (' + need + ')' }, () => pool[0]); const other = pool.includes(c) ? c : pool[0];
      const canShoot = (x, e) => U.alive(x).some(m => (m.weapons || []).some(w => w.range !== 'Melee' && !game.targetError(x, m, w, e, { kind: 'shoot' })));
      const foes = game.enemies(p).filter(e => e.location === 'battlefield' && U.alive(e).length && (op.mode === 'any' ? true : op.mode === 'vis' ? canShoot(u, e) && canShoot(other, e) : (game.phase === 'fight' ? game.engagedWith(u).includes(e) && game.engagedWith(other).includes(e) : true)));
      if (!foes.length) { await game.notify(`${eff.stratagem}: no hay ninguna unidad enemiga válida.`, p); continue; }
      const c2 = await game.ask('selectEnemyUnit', p, { units: foes, reason: eff.stratagem }, () => foes[0]); const en = foes.includes(c2) ? c2 : foes[0]; eff.duo = { units: [u, other], enemy: en }; sel = en; eff.selected = en; continue; }
    if (op.k === 'duo.lock') { const d = eff.duo; if (!d) continue; for (const x of d.units) { if (game.phase === 'fight') { x.flags.fightOnly = d.enemy; eff.undo.push(() => { delete x.flags.fightOnly; }); } else { x.flags.shootOnly = d.enemy; eff.undo.push(() => { delete x.flags.shootOnly; }); } } await game.notify(`${eff.stratagem}: ${d.units.map(x => x.name).join(' y ')} solo pueden atacar a ${d.enemy.name} hasta el final de la fase.`, p); continue; }
    if (op.k === 'duo.mod') { const d = eff.duo; if (!d) continue; for (const x of d.units) { const ef = { ctx: eff.ctx, stratagem: eff.stratagem, player: p, target: x, round: game.round, turn: game.turn, phase: game.phase, ops: op.ops.map(o2 => ({ ...o2 })), duration: eff.duration || 'phase', selected: d.enemy, undo: [] }; (game.activeEffects ||= []).push(ef); applyOps(game, ef); } continue; }
    if (op.k === 'blessed.aura') { const src = u; const within = x => U.alive(src).length && game.unitDist(src, x) <= 3 + 1e-9;
      for (const x of game.units.filter(y => y !== src && y.owner === p && U.unitKeywords(y).has('ADEPTA SORORITAS'))) { const ef = { ctx: eff.ctx, stratagem: eff.stratagem, player: p, target: x, round: game.round, turn: game.turn, phase: game.phase, ops: [{ k: 'atk.ignoreMods', scope: 'all', skill: true, hit: true, wound: true, cond: { fn: (g2, att) => within(att) } }], duration: eff.duration || 'turn', undo: [] }; (game.activeEffects ||= []).push(ef); applyOps(game, ef);
        for (const fl of ['ignoreAllMods', 'ignoreNegMods']) { const old = Object.getOwnPropertyDescriptor(x.flags, fl); Object.defineProperty(x.flags, fl, { configurable: true, enumerable: true, get: () => (old && (old.get ? old.get() : old.value)) || within(x), set: v => { if (old && !old.get) old.value = v; } }); ef.undo.push(() => { if (old) Object.defineProperty(x.flags, fl, old); else delete x.flags[fl]; }); } }
      await game.notify(`${eff.stratagem}: las unidades ADEPTA SORORITAS a ≤3" de ${u.name} también están blessed mientras sigan a esa distancia.`, p); continue; }
    if (op.k === 'fnp.aura') { const src = u; const within = x => U.alive(src).length && game.unitDist(src, x) <= 3 + 1e-9;
      for (const x of game.units.filter(y => y !== src && y.owner === p && U.unitKeywords(y).has('ADEPTA SORORITAS'))) for (const m of x.models) { const old = Object.getOwnPropertyDescriptor(m.mods, 'fnpMortal'); const base = () => old ? (old.get ? old.get() : old.value) : undefined; Object.defineProperty(m.mods, 'fnpMortal', { configurable: true, enumerable: true, get: () => { const b = base(); return within(x) ? (b ? Math.min(b, 5) : 5) : b; }, set: v => { if (old && !old.get) old.value = v; } }); eff.undo.push(() => { if (old) Object.defineProperty(m.mods, 'fnpMortal', old); else delete m.mods.fnpMortal; }); }
      await game.notify(`${eff.stratagem}: las unidades ADEPTA SORORITAS a ≤3" de ${u.name} tienen Feel No Pain 5+ contra heridas mortales mientras sigan a esa distancia.`, p); continue; }
    if (op.k === 'hit.aura') { const src = u; const within = x => U.alive(src).length && game.unitDist(src, x) <= 3 + 1e-9;
      for (const x of game.units.filter(y => y !== src && y.owner === p && U.unitKeywords(y).has('ADEPTA SORORITAS') && U.unitKeywords(y).has('INFANTRY'))) { const ef = { ctx: eff.ctx, stratagem: eff.stratagem, player: p, target: x, round: game.round, turn: game.turn, phase: game.phase, ops: [{ k: 'def.mod', stat: 'to hit', n: -1, cond: { fn: (g2, att, m2, tg) => within(tg) } }], duration: eff.duration || 'phase', undo: [] }; (game.activeEffects ||= []).push(ef); applyOps(game, ef); }
      await game.notify(`${eff.stratagem}: las unidades ADEPTA SORORITAS INFANTRY a ≤3" de ${u.name} restan 1 a los impactos que reciben mientras sigan a esa distancia.`, p); continue; }
    if (op.k === 'shrine.remove') { const pool = u.flags.shrinePool; eff.shrineRemoved = false;   // «you can remove one Aspect Shrine token your unit has»
      if (pool && pool.n > 0) { const yes = await game.ask('useUnitAbility', p, { unit: u, ability: 'Aspect Shrine Token', text: `${u.name}: ¿retirar 1 ficha Aspect Shrine (quedan ${pool.n}) al usar ${eff.stratagem}?` }, () => true); if (yes) { pool.n--; eff.shrineRemoved = true; await game.notify(`${u.name}: retira 1 ficha Aspect Shrine (quedan ${pool.n}).`, p); } }
      continue; }
    if (op.k === 'pp.select') {   // Preternatural Precision
      const all = ['IGNORES COVER', 'LETHAL HITS', 'SUSTAINED HITS 1'], chosen = [], nSel = eff.shrineRemoved ? 2 : 1;
      for (let i = 0; i < nSel; i++) { const opts = all.filter(x => !chosen.includes(x)); const c = await game.ask('chooseAbilityOption', p, { ability: eff.stratagem, options: opts }, () => opts[0]); chosen.push(opts.includes(c) ? c : (typeof c === 'number' && opts[c]) ? opts[c] : opts[0]); }
      const ef = { ctx: eff.ctx, stratagem: eff.stratagem, player: p, target: u, round: game.round, turn: game.turn, phase: game.phase, ops: chosen.map(a2 => ({ k: 'atk.abil', scope: 'ranged', abil: a2 })), duration: 'phase', undo: [] }; (game.activeEffects ||= []).push(ef); applyOps(game, ef);
      await game.notify(`${eff.stratagem}: las armas a distancia de ${u.name} tienen ${chosen.join(' y ')} hasta el final de la fase.`, p); continue; }
    if (op.k === 'ttfb.arm') { const bonus = eff.shrineRemoved ? 1 : 0; u.flags.lingerOnDeath = 4; u.flags.lingerBonus = null; u.flags.lingerBonusFn = () => bonus; eff.undo.push(() => { u.flags.lingerOnDeath = undefined; u.flags.lingerBonusFn = null; }); await game.notify(`${eff.stratagem}: cada modelo de ${u.name} destruido que no haya luchado tira un D6${bonus ? ' (+1)' : ''}; con 4+ no se retira y puede luchar tras la unidad atacante.`, p); continue; }
    if (op.k === 'se.select') {   // Seer's Eye: enemigo visible para el modelo PSYKER
      const G = require('./geom'), T = require('./terrain'), env = game.env ? game.env() : null;
      const psy = game.units.filter(f => f.owner === p && f.location === 'battlefield' && U.alive(f).length && U.unitKeywords(f).has('AELDARI') && U.unitKeywords(f).has('PSYKER') && U.alive(f).some(fm => U.alive(u).some(um => G.hdist(um, fm) <= 12 + 1e-9)));
      if (!psy.length) { await game.notify(`${eff.stratagem}: no hay modelo PSYKER a ≤12".`, p); continue; }
      const pu = psy.length === 1 ? psy[0] : (psy.includes(await game.ask('selectFriendlyUnit', p, { units: psy, reason: eff.stratagem + ': modelo PSYKER' }, () => psy[0])) ? null : psy[0]) || psy[0];
      const cand = game.enemies(p).filter(x => x.location === 'battlefield' && U.alive(x).length && U.alive(pu).some(m => U.alive(x).some(o => T.visible(m, o, env))));
      if (!cand.length) { await game.notify(`${eff.stratagem}: ningún enemigo visible para el PSYKER.`, p); continue; }
      const c = cand.length === 1 ? cand[0] : await game.ask('selectEnemyUnit', p, { units: cand, reason: eff.stratagem }, () => cand[0]); eff.selected = cand.includes(c) ? c : cand[0];
      await game.notify(`${eff.stratagem}: ${eff.selected.name} es el objetivo; ${u.name} ignora modificadores de AP y Daño contra él.`, p); continue; }
    if (op.k === 'lr.mw') {   // Lethal Ruse (ANHRATHE)
      if (!U.unitKeywords(u).has('ANHRATHE')) continue;
      const st = game.tf(u).engagedAtMoveStart || new Set(), foes = [...st].filter(x => x.owner !== p && U.alive(x).length && x.location === 'battlefield');
      if (!foes.length) { await game.notify(`${eff.stratagem}: ${u.name} no estaba a Engagement Range de ninguna unidad enemiga al inicio de la fase.`, p); continue; }
      const c = foes.length === 1 ? foes[0] : await game.ask('selectEnemyUnit', p, { units: foes, reason: eff.stratagem }, () => foes[0]); const t = foes.includes(c) ? c : foes[0];
      const rolls = Array.from({ length: 6 }, () => game.dice.d6()), n = rolls.filter(r => r >= 4).length;
      await game.notify(`${eff.stratagem}: 6D6 contra ${t.name}: ${rolls.join(',')} → ${n} heridas mortales.`, p); if (n) { await require('./attack').mortalWoundsA(game.ctx(), t, n); await game.flushDestroyed(); } continue; }
    if (op.k === 'curse.mark') { const m0 = u.models.find(mm => mm.destroyed && mm.killedAt === game.turn + ':' + game.phase && U.modelKw(mm).includes('CRYPTEK') && !(mm.flags && mm.flags.curseCrypt)); if (m0) (m0.flags ||= {}).curseCrypt = true; continue; }
    if (op.k === 'eternal.rev') { const mdl = eff.ctx && eff.ctx.model; if (!mdl || (mdl.flags && mdl.flags.eternalRev)) { await game.notify(`${eff.stratagem}: no se puede usar con ese modelo (ya se usó con él en esta batalla).`, p); eff.undo.slice().reverse().forEach(f => f()); eff.ended = true; return; }
      const w = Math.ceil((mdl.prof.W || 1) / 2); (mdl.flags ||= {}).eternalRev = true; await game.notify(`${eff.stratagem}: ${mdl.name || u.name} volverá al final de la fase, sin enganchar y lo más cerca posible de donde cayó, con ${w} herida(s) (la mitad de las iniciales).`, p);
      (game.endPhaseGains ||= []).push({ revive: mdl, unit: mdl.unit || u, player: p, name: eff.stratagem, wounds: w }); continue; }
    if (op.k === 'syn.select') {   // Synergistic Empowerment
      const G = require('./geom'), cry = U.alive(u).filter(m => U.modelKw(m).includes('CRYPTEK') || U.unitKeywords(u).has('CRYPTEK'));
      const cands = game.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('NECRONS')).flatMap(x => U.alive(x).filter(m => !U.modelKw(m).includes('MONSTER') && !U.modelKw(m).includes('VEHICLE') && !U.modelKw(m).includes('CRYPTEK') && cry.some(c => G.hdist(c, m) <= 12 + 1e-9)));
      if (!cands.length) { await game.notify(`${eff.stratagem}: no hay modelo NECRONS elegible a ≤12".`, p); continue; }
      const c = await game.ask('selectModel', p, { group: { models: cands } }, () => cands[0]); const mdl = cands.includes(c) ? c : cands[0]; (mdl.keywords ||= []).push('CRYPTEK');
      const ef = { ctx: eff.ctx, stratagem: eff.stratagem, player: p, target: mdl.unit || u, round: game.round, turn: game.turn, phase: game.phase, ops: [{ k: 'atk.abil', scope: 'ranged', abil: 'ASSAULT', onlyModel: mdl }], duration: 'phase', undo: [() => { const i = mdl.keywords.lastIndexOf('CRYPTEK'); if (i >= 0) mdl.keywords.splice(i, 1); }] }; (game.activeEffects ||= []).push(ef); applyOps(game, ef);
      await game.notify(`${eff.stratagem}: un modelo de ${(mdl.unit || u).name} tiene la palabra clave CRYPTEK hasta el final de la fase (Technosorcerous Augmentations le afectará).`, p); continue; }
    if (op.k === 'sp.select') {   // Solar Pulse
      const T = require('./terrain'), cm = U.alive(u).filter(m => U.modelKw(m).includes('CRYPTEK') || U.unitKeywords(u).has('CRYPTEK')), objs = ((game.scenario && game.scenario.objectives) || []).filter(ob => cm.some(m => Math.hypot(m.x - ob.x, m.y - ob.y) - m.r - 0.79 <= 18 + 1e-9));
      if (!objs.length) { await game.notify(`${eff.stratagem}: no hay marcador de objetivo a ≤18" del modelo CRYPTEK.`, p); continue; }
      const c = objs.length === 1 ? objs[0] : await game.ask('selectObjective', p, { options: objs, reason: eff.stratagem }, () => objs[0]); const ob = objs.includes(c) ? c : objs[0];
      for (const x of game.units.filter(y => y.owner === p && y.location === 'battlefield' && U.alive(y).length && U.unitKeywords(y).has('NECRONS'))) { const ef = { ctx: eff.ctx, stratagem: eff.stratagem, player: p, target: x, round: game.round, turn: game.turn, phase: game.phase, ops: [{ k: 'atk.abil', scope: 'all', abil: 'IGNORES COVER', cond: { fn: (g2, att, m2, tgt) => !!tgt && U.alive(tgt).some(tm => T.inRange(tm, ob, g2.scenario)) } }], duration: 'phase', undo: [] }; (game.activeEffects ||= []).push(ef); applyOps(game, ef); }
      await game.notify(`${eff.stratagem}: las armas de tus unidades NECRONS tienen IGNORES COVER contra unidades en alcance de ese objetivo hasta el final de la fase.`, p); continue; }
    if (op.k === 'gs.arm') { const at = eff.ctx && eff.ctx.attacker, tg = (eff.ctx && eff.ctx.targets || []).filter(x => x.owner === p && U.unitKeywords(x).has('ORKS') && !U.unitKeywords(x).has('GRETCHIN')); if (!at || !tg.length) continue;
      const sh = { name: eff.stratagem, owner: p, shield: u, attacker: at, targets: tg, ended: false }; (game.hitShields ||= []).push(sh); eff.undo.push(() => { sh.ended = true; game.hitShields = (game.hitShields || []).filter(z => z !== sh); }); await game.notify(`${eff.stratagem}: ${u.name} absorberá los impactos de ${at.name} contra ${tg.map(x => x.name).join(', ')} hasta el final de la fase.`, p); continue; }
    if (op.k === 'mm.select') { const T = require('./terrain'), env = game.env ? game.env() : null; const pool = game.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('ORKS') && (x === u || game.unitDist(u, x) <= 12 + 1e-9) && (x === u || U.alive(u).some(m => U.alive(x).some(o => T.visible(m, o, env)))));
      eff.mmSel = null; if (!pool.length) { await game.notify(`${eff.stratagem}: no hay unidad ORKS visible a ≤12".`, p); continue; }
      const c = pool.length === 1 ? pool[0] : await game.ask('selectFriendlyUnit', p, { units: pool, reason: eff.stratagem }, () => pool[0]); eff.mmSel = pool.includes(c) ? c : pool[0]; continue; }
    if (op.k === 'mm.flag') { const x = eff.mmSel; if (!x) continue; x.flags.autoBS = true; eff.undo.push(() => { delete x.flags.autoBS; }); await game.notify(`${eff.stratagem}: los tests de battle-shock de ${x.name} se superan automáticamente.`, p); continue; }
    if (op.k === 'mt.arm') { const at = eff.ctx && eff.ctx.attacker; if (!at) continue; const T = require('./terrain'), env = game.env();
      const dp = game.units.filter(x => x.owner === p && x !== u && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('DAMNED') && game.unitDist(u, x) <= 3 + 1e-9 && U.alive(u).some(m => U.alive(x).some(o => T.visible(m, o, env))) && U.alive(at).some(m => U.alive(x).some(o => T.visible(m, o, env))));
      if (!dp.length) { await game.notify(`${eff.stratagem}: no hay unidad DAMNED a ≤3" visible para ambas unidades.`, p); continue; }
      const c = dp.length === 1 ? dp[0] : await game.ask('selectFriendlyUnit', p, { units: dp, reason: eff.stratagem }, () => dp[0]); const dm = dp.includes(c) ? c : dp[0];
      const sh = { name: eff.stratagem, owner: p, target: u, damned: dm, attacker: at, ended: false }; (game.woundShields ||= []).push(sh); eff.undo.push(() => { sh.ended = true; game.woundShields = (game.woundShields || []).filter(z => z !== sh); });
      await game.notify(`${eff.stratagem}: los ataques de ${at.name} contra ${u.name} que cumplan la condición no tirarán para herir; ${dm.name} sufrirá heridas mortales.`, p); continue; }
    if (op.k === 'aug.select') { const AUG = module.exports.AUGMENTATIONS, names = AUG.map(a2 => a2[0]); const c = await game.ask('chooseAbilityOption', p, { ability: 'Experimental Augmentations', options: names }, () => 0); let ix = typeof c === 'number' ? c : names.indexOf(c); if (ix < 0 || ix >= names.length) ix = 0;
      if (u.flags.augs && u.flags.augs.has(names[ix])) { await game.notify(`${u.name}: ${names[ix]} ya está activa; las augmentations duplicadas no tienen efecto adicional.`, p); continue; }
      const ef = { ctx: eff.ctx, stratagem: eff.stratagem, player: p, target: u, round: game.round, turn: game.turn, phase: game.phase, ops: AUG[ix][1], duration: eff.duration || 'nextCommand', undo: [] }; (game.activeEffects ||= []).push(ef); applyOps(game, ef);
      (u.flags.augs ||= new Set()).add(names[ix]); eff.undo.push(() => { u.flags.augs.delete(names[ix]); }); await game.notify(`${u.name}: ${names[ix]} hasta el inicio de tu próxima fase de mando.`, p); continue; }
    if (op.k === 'choose') { const labels = op.opts.map(o2 => o2.label); const c = await game.ask('chooseAbilityOption', p, { ability: eff.stratagem, options: labels }, () => 0); let ix = typeof c === 'number' ? c : labels.indexOf(c); if (ix < 0 || ix >= labels.length) ix = 0;
      const ef = { ctx: eff.ctx, stratagem: eff.stratagem, player: p, target: u, round: game.round, turn: game.turn, phase: game.phase, ops: op.opts[ix].ops, duration: eff.duration || 'turn', undo: [] }; (game.activeEffects ||= []).push(ef); applyOps(game, ef); await game.notify(`${u.name}: ${labels[ix]}.`, p); continue; }
    if (op.k === 'dd.auto') { const dm = eff.ctx && eff.ctx.model; if (!dm) continue; dm.mods.ddAuto = true; await game.notify(`${eff.stratagem}: Deadly Demise de ${dm.unit.name} inflige las heridas mortales automáticamente (sin tirada para determinarlo).`, p); continue; }
    if (op.k === 'sp.arm') { const rec = { player: p }; u.flags.spider = rec; eff.undo.push(() => { if (u.flags.spider === rec) delete u.flags.spider; });
      if (!game._spiderHook) { game._spiderHook = true; game.on('afterFight', async (g, f) => { if (!f.flags.spider) return; const key = g.turn + ':' + g.phase, killed = [];
        for (const x of g.units) if (x.owner !== f.owner) for (const m of x.models) if (m.destroyed && m.killedAt === key && m.killedByAtk && m.killedByAtk.attackerUnit === f && !m._spCnt && U.modelKw(m).includes('CHARACTER')) { m._spCnt = true; killed.push(m); }
        if (!killed.length) return; const wl = killed.some(m => g.players[m.unit.owner].warlord === m); const near = g.enemies(f.owner).filter(x => x.location === 'battlefield' && U.alive(x).length && g.unitDist(f, x) <= 6 + 1e-9); if (!near.length) return;
        let vs; if (wl) vs = near; else { const c2 = near.length === 1 ? near[0] : await g.ask('selectEnemyUnit', f.owner, { units: near, reason: 'Specimens For The Spider' }, () => near[0]); vs = [near.includes(c2) ? c2 : near[0]]; }
        for (const v of vs) { const roll = g.dice.twoD6(); const lds = U.alive(v).map(m => m.prof.Ld).filter(y => y != null); const ok = lds.some(l => roll >= l); if (!ok) { v.battleShocked = true; await g.trigger('battleShockFailed', v); } await g.notify(`Specimens For The Spider: ${v.name} test de battle-shock ${roll} → ${ok ? 'superado' : 'fallado'}.`, f.owner); } }); }
      continue; }
    if (op.k === 'ba.arm') { const rec = { counts: new Map() }; u.flags.brutalAttr = rec; eff.undo.push(() => { if (u.flags.brutalAttr === rec) delete u.flags.brutalAttr; });
      if (!game._brutalHook) { game._brutalHook = true; game.on('afterFight', async (g, f) => { for (const x of g.units) { const b = x.flags.brutalAttr; if (!b || !b.counts.has(f)) continue; const n = Math.min(b.counts.get(f), 6); b.counts.delete(f); if (!U.alive(f).length) continue;
          const rolls = g.dice.rollN(n); const k = rolls.filter(r => r >= 4).length; await g.notify(`Brutal Attrition: ${x.name} tira ${n} D6 (${rolls.join(',')}) → ${f.name} sufre ${k} herida(s) mortal(es).`, x.owner); if (k) { await require('./attack').mortalWoundsA(g.ctx(), f, k); await g.flushDestroyed(); } } }); }
      continue; }
    if (op.k === 'ps.second') { if (!U.unitKeywords(u).has('BATTLELINE')) continue; const T = require('./terrain');
      const cand = game.units.filter(x => x.owner === p && x !== u && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('SKITARII') && !U.unitKeywords(x).has('BATTLELINE') && game.unitDist(u, x) <= 6 + 1e-9);
      if (!cand.length) continue; const c = await game.ask('selectFriendlyUnit', p, { units: cand.concat([null]), reason: eff.stratagem + ' (segunda unidad, opcional)', optional: true }, () => null); if (!c || !cand.includes(c)) continue;
      const ef = { ctx: eff.ctx, stratagem: eff.stratagem, player: p, target: c, round: game.round, turn: game.turn, phase: game.phase, ops: eff.ops.filter(o2 => o2.k === 'atk.rr').map(o2 => ({ ...o2 })), duration: eff.duration || 'phase', undo: [] }; (game.activeEffects ||= []).push(ef); applyOps(game, ef); await game.notify(`${eff.stratagem}: ${c.name} también repite tiradas de impacto contra objetivos en la zona de despliegue rival.`, p); continue; }
    if (op.k === 'selectAbil.triple') continue;
    if (op.k === 'ov.select') { const OV = module.exports.OVERRIDES, names = Object.keys(OV); const c = await game.ask('chooseAbilityOption', p, { ability: 'Override', options: names }, () => names[0]); const n = names.includes(c) ? c : names[0];
      if ((game.activeEffects || []).some(x => !x.ended && x.target === u && x.stratagem === n)) { await game.notify(`${u.name}: la Override «${n}» ya está activa.`, p); continue; }
      const ef = { ctx: eff.ctx, stratagem: n, player: p, target: u, round: game.round, turn: game.turn, phase: game.phase, ops: OV[n].map(o2 => ({ ...o2 })), duration: eff.duration || 'nextCommand', undo: [] }; (game.activeEffects ||= []).push(ef); applyOps(game, ef);
      await game.notify(`${u.name}: Override «${n}» activa hasta el inicio de tu próxima fase de Mando.`, p); continue; }
    if (op.k === 'po.arm') { u.flags.precOns = true; eff.undo.push(() => { delete u.flags.precOns; });
      if (!game._precOnsHook) { game._precOnsHook = true; const G = require('./geom'); game.on('chargeMoveEnded', async (g, cu) => { if (!cu.flags.precOns || !U.alive(cu).length) return; const foes = g.engagedWith(cu).filter(x => U.alive(x).length); if (!foes.length) return;
          const c2 = foes.length === 1 ? foes[0] : await g.ask('selectEnemyUnit', cu.owner, { units: foes, reason: 'Precision Onslaught' }, () => foes[0]); const v = foes.includes(c2) ? c2 : foes[0];
          const n = U.alive(cu).filter(m => U.alive(v).some(o => G.within(m, o, 2, 5))).length; const rolls = g.dice.rollN(n); const k = rolls.filter(r => r >= 4).length;
          await g.notify(`Precision Onslaught: ${n} D6 (${rolls.join(',')}) → ${v.name} sufre ${k} herida(s) mortal(es).`, cu.owner); if (k) { await require('./attack').mortalWoundsA(g.ctx(), v, k); await g.flushDestroyed(); } }); }
      continue; }
    if (op.k === 'is.select') { const st = game.players[p].acquisition; if (!st) { await game.notify(`${eff.stratagem}: no hay Acquisition objective marker en juego.`, p); continue; }
      const cm = U.alive(u).filter(m => U.modelKw(m).includes('TECH-PRIEST') || U.unitKeywords(u).has('TECH-PRIEST')), objs = ((game.scenario && game.scenario.objectives) || []).filter(ob => ob !== st.obj && cm.some(m => objNear(m, ob, 24)));
      if (!objs.length) { await game.notify(`${eff.stratagem}: no hay marcador de objetivo (distinto del de adquisición) a ≤24" del modelo TECH-PRIEST.`, p); continue; }
      const c = objs.length === 1 ? objs[0] : await game.ask('selectObjective', p, { options: objs, reason: eff.stratagem }, () => objs[0]); const ob = objs.includes(c) ? c : objs[0];
      (st.extra ||= []).push(ob); eff.undo.push(() => { st.extra = (st.extra || []).filter(z => z !== ob); }); await game.notify(`${eff.stratagem}: el objetivo ${ob.id ?? ''} también cuenta como Acquisition objective marker hasta tu próxima fase de Mando.`, p); continue; }
    if (op.k === 'adt.select') { const objs = (game.scenario && game.scenario.objectives) || []; if (!objs.length) continue;
      const c = objs.length === 1 ? objs[0] : await game.ask('selectObjective', p, { options: objs, reason: eff.stratagem }, () => objs[0]); const ob = objs.includes(c) ? c : objs[0]; const T = require('./terrain');
      const ef = { ctx: eff.ctx, stratagem: eff.stratagem, player: p, target: u, round: game.round, turn: game.turn, phase: game.phase, ops: [{ k: 'atk.setSkill', scope: 'ranged', v: 3 }, { k: 'atk.abil', scope: 'ranged', abil: 'IGNORES COVER' }], duration: eff.duration || 'nextCommand', undo: [] }; (game.activeEffects ||= []).push(ef); applyOps(game, ef);
      const ban = (fu, t, kind, cx) => fu === u && kind === 'shoot' && !(cx && cx.kind === 'fight') && !ef.ended && !U.alive(t).some(tm => T.inRange(tm, ob, game.scenario)); (game.targetBans ||= []).push(ban); eff.undo.push(() => { game.targetBans = (game.targetBans || []).filter(z => z !== ban); });
      await game.notify(`${eff.stratagem}: las armas a distancia de ${u.name} tienen BS 3+ e IGNORES COVER, pero solo pueden apuntar a unidades al alcance del objetivo ${ob.id ?? 'elegido'}.`, p); continue; }
    if (op.k === 'bs.engaged') { for (const v of game.engagedWith(u).filter(x => x.owner !== u.owner)) await bsTest(game, v, eff.stratagem, op.n || 0); continue; }   // BA: cada unidad enemiga en Engagement Range hace un test de Battle-shock
    if (op.k === 'eo.select') { const T = require('./terrain'), cm = U.alive(u).filter(m => U.modelKw(m).includes('TECH-PRIEST') || U.unitKeywords(u).has('TECH-PRIEST')), objs = ((game.scenario && game.scenario.objectives) || []).filter(ob => cm.some(m => objNear(m, ob, 24)));
      if (!objs.length) { await game.notify(`${eff.stratagem}: no hay marcador de objetivo a ≤24" del modelo TECH-PRIEST.`, p); continue; }
      const c = objs.length === 1 ? objs[0] : await game.ask('selectObjective', p, { options: objs, reason: eff.stratagem }, () => objs[0]); const ob = objs.includes(c) ? c : objs[0];
      const foes = game.enemies(p).filter(x => x.location === 'battlefield' && U.alive(x).length && U.alive(x).some(m => T.inRange(m, ob, game.scenario)));
      for (const v of foes) { const r = game.dice.d6(); await game.notify(`${eff.stratagem}: ${v.name} tirada ${r}${r >= 4 ? ' → 1 herida mortal y test de battle-shock' : ' → sin efecto'}.`, p); if (r >= 4) { await require('./attack').mortalWoundsA(game.ctx(), v, 1); await game.flushDestroyed(); if (U.alive(v).length) await bsTest(game, v, eff.stratagem); } } continue; }
    if (op.k === 'move.altIf') continue;
    if (op.k === 'poison.mark') { if (!sel) continue; sel.flags.poisoned = true; eff.undo.length; await game.notify(`${eff.stratagem}: ${sel.name} queda envenenada hasta el final de la batalla.`, p);
      if (!game._poisonHook) { game._poisonHook = true; game.on('startOfCommand', async g => { for (const v of g.units.filter(x => x.flags.poisoned && x.location === 'battlefield' && U.alive(x).length)) { const r = g.dice.d6(); await g.notify(`Veneno: ${v.name} tirada ${r}${r >= 4 ? ' → D3 heridas mortales' : ' → sin efecto'}.`, v.owner); if (r >= 4) { await require('./attack').mortalWoundsA(g.ctx(), v, g.dice.d3()); await g.flushDestroyed(); } } }); }
      continue; }
    if (op.k === 'ewn.select') { const st = game.players[p].contract; if (!st || !st.adopt) { await game.notify(`${eff.stratagem}: no hay Murderous Agenda en juego.`, p); continue; }
      const c = await game.ask('selectContract', p, { options: st.names }, () => st.names[0]); const name = st.names.includes(c) ? c : st.names[0]; const ok = await st.adopt(name); if (!ok) await game.notify(`${eff.stratagem}: no hay unidad enemiga en el campo que cumpla el Contrato «${name}».`, p); continue; }
    if (op.k === 'pa.mtm') { const ef = { ctx: eff.ctx, stratagem: eff.stratagem, player: p, target: u, round: game.round, turn: game.turn, phase: game.phase, ops: [{ k: 'unit.mtm', types: ['normal', 'advance', 'charge'], models: true, enemyOnly: false, excl: [], terrain: null }], duration: 'turn', undo: [] }; (game.activeEffects ||= []).push(ef); applyOps(game, ef); continue; }
    if (op.k === 'unit.advMoveBonus') { const rec = { n: op.n, skip: op.skipAbil, applied: false }; u.flags.advMoveBonus = rec; eff.undo.push(() => { if (rec.applied) u.flags.moveBonus = (u.flags.moveBonus || 0) - rec.n; delete u.flags.advMoveBonus; });
      if (!game._advMoveHook) { game._advMoveHook = true; game.on('unitAdvancing', async (g, au) => { const r2 = au.flags.advMoveBonus; if (!r2 || r2.applied) return; if (r2.skip && (au.components ? au.components.map(c => c.unit.sheet) : [au.sheet]).some(s2 => ((s2 && s2.rules && s2.rules.abilities) || []).some(a2 => a2.name === r2.skip))) return; r2.applied = true; au.flags.moveBonus = (au.flags.moveBonus || 0) + r2.n; await g.notify(`${au.name}: sin tirada de Advance; +${r2.n}" a su Move hasta el final de la fase.`, au.owner); }); }
      continue; }
    if (op.k === 'wr.move') { const G = require('./geom'); const wyches = U.unitKeywords(u).has('WYCHES'); const eng = game.engaged(u);
      const c = await game.ask('chooseAbilityOption', p, { ability: eff.stratagem, options: ['Normal move', 'Fall Back move'] }, () => (eng ? 1 : 0)); const fb = c === 1 || c === 'Fall Back move'; const ign = eff.ops.some(o2 => o2.k === 'embark.afterDisembark');
      const tr = () => game.units.filter(t => t.owner === p && t.location === 'battlefield' && t !== u && U.alive(t).length && t.capacity && U.unitKeywords(t).has('DRUKHARI') && U.unitKeywords(t).has('TRANSPORT') && game.canEmbark(u, t, { dist: 3, ignoreSetUp: ign }));
      if (!wyches && !game.units.some(t => t.owner === p && t.location === 'battlefield' && U.alive(t).length && t.capacity && U.unitKeywords(t).has('DRUKHARI') && U.unitKeywords(t).has('TRANSPORT'))) { await game.notify(`${u.name}: no hay DRUKHARI TRANSPORT amigo; no puede hacer ese movimiento.`, p); continue; }
      const spec = fb ? { maxFor: m => m.prof.M, fly: () => false, passEnemy: () => false, passMVEnemies: true } : { maxFor: m => m.prof.M, passMVEnemies: true };
      spec.after = () => wyches ? (fb && game.engagedNoAir(u).length ? 'Tras mover, la unidad debe estar sin enganchar' : null) : (tr().length ? null : 'Debe terminar el movimiento completamente a ≤3" horizontal y ≤5" vertical de un DRUKHARI TRANSPORT amigo en el que pueda embarcar');
      const ok = await game.runMove(u, p, fb ? 'fallback' : 'normal', spec, fb ? { mode: 'normal', skies: false } : undefined);
      if (ok && !wyches) { const ts = tr(); if (ts.length) { const c2 = ts.length === 1 ? ts[0] : await game.ask('selectTransport', p, { unit: u, options: ts, reason: eff.stratagem }, () => ts[0]); const t = ts.includes(c2) ? c2 : ts[0]; await game.embark(u, t); await game.notify(`${u.name} embarca en ${t.name}.`, p); } }
      continue; }
    if (op.k === 'dc.arm') { const pool = game.units.filter(x => x.owner === p && x !== u && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('DRUKHARI') && !U.unitKeywords(x).has('VEHICLE')); const at = eff.ctx && eff.ctx.attacker;
      if (!pool.length) { await game.notify(`${eff.stratagem}: no hay otra unidad DRUKHARI (no VEHICLE) en el campo.`, p); continue; }
      const near = at ? pool.filter(x => game.unitDist(x, at) <= 2 + 1e-9) : []; const opts = near.length ? near : pool; const c = opts.length === 1 ? opts[0] : await game.ask('selectFriendlyUnit', p, { units: opts, reason: eff.stratagem }, () => opts[0]); const dk = opts.includes(c) ? c : opts[0];
      const sh = { name: eff.stratagem, owner: p, target: u, drukhari: dk, ended: false }; (game.saveShields ||= []).push(sh); eff.undo.push(() => { sh.ended = true; game.saveShields = (game.saveShields || []).filter(z => z !== sh); }); await game.notify(`${eff.stratagem}: los ataques contra ${u.name} desde modelos a ≤ Engagement Range de ${dk.name} no tendrán salvación; ${dk.name} sufrirá heridas mortales.`, p); continue; }
    if (op.k === 'vb.arm') { const rec = { targets: ((eff.ctx && eff.ctx.enemyTargets) || []).slice() }; u.flags.viciousBlades = rec; eff.undo.push(() => { if (u.flags.viciousBlades === rec) delete u.flags.viciousBlades; });
      if (!game._vbHook) { game._vbHook = true; game.on('afterFight', async (g, tu) => { const r2 = tu.flags.viciousBlades; if (!r2) return; delete tu.flags.viciousBlades; const foes = r2.targets.filter(x => U.alive(x).length); if (!foes.length) return;
          const c2 = foes.length === 1 ? foes[0] : await g.ask('selectEnemyUnit', tu.owner, { units: foes, reason: 'Vicious Blades' }, () => foes[0]); const v = foes.includes(c2) ? c2 : foes[0];
          const ms = (tu.embarked || []).flatMap(eu => U.alive(eu)); if (!ms.length) { await g.notify(`Vicious Blades: no hay modelos embarcados en ${tu.name}.`, tu.owner); return; }
          const rolls = g.dice.rollN(ms.length); let k = 0; ms.forEach((m, i) => { const wr = U.modelKw(m).includes('WRACKS') || U.unitKeywords(m.unit || {}).has('WRACKS'); if (rolls[i] + (wr ? 1 : 0) >= 5) k++; }); k = Math.min(k, 6);
          await g.notify(`Vicious Blades: ${ms.length} D6 (${rolls.join(',')}) → ${v.name} sufre ${k} herida(s) mortal(es).`, tu.owner); if (k) { await require('./attack').mortalWoundsA(g.ctx(), v, k); await g.flushDestroyed(); } }); }
      continue; }
    if (op.k === 'ta.arm') { const rec = { player: p }; u.flags.takenAlive = rec; eff.undo.push(() => { if (u.flags.takenAlive === rec) delete u.flags.takenAlive; });
      if (!game._taHook) { game._taHook = true; game.on('afterFight', async (g, f) => { const r2 = f.flags.takenAlive; if (!r2) return; delete f.flags.takenAlive; const st = g.players[f.owner].contract; const cu = st && st.unit; if (!cu || U.alive(cu).length) return; const key = g.turn + ':' + g.phase;
          if (!cu.models.some(m => m.destroyed && m.killedAt === key && m.killedByAtk && m.killedByAtk.attackerUnit === f)) return;
          await g.notify(`Taken Alive: tu unidad Contract ha sido destruida; todas las unidades del ejército rival hacen test de battle-shock (máx. 3 Pain tokens por ello).`, f.owner);
          g._painCap = { n: 3 }; try { for (const v of g.units.filter(x => x.owner !== f.owner && x.location !== 'gone' && U.alive(x).length)) await bsTest(g, v, 'Taken Alive'); } finally { g._painCap = null; } }); }
      continue; }
    if (op.k === 'pbb.hook') { if (!game._pbbHook) { game._pbbHook = true; game.on('afterShooting', async (g, sh) => { const n = sh && sh.flags && sh.flags._blastMW; if (!n) return; sh.flags._blastMW = 0; if (!U.alive(sh).length) return; await g.notify(`Point Blank Barrage: ${n} tirada(s) de impacto sin modificar de 1 con BLAST → ${sh.name} sufre ${n} herida(s) mortal(es).`, sh.owner); await require('./attack').mortalWoundsA(g.ctx(), sh, n); await g.flushDestroyed(); }); } continue; }
    if (op.k === 'ew.arm') { const s0 = eff.selected || sel; if (!s0) continue; let nU = 0;
      for (const x of game.units.filter(y => y.owner === p && y.location === 'battlefield' && U.alive(y).some(m => U.modelKw(m).includes('ARMIGER')) || (y.owner === p && U.unitKeywords(y).has('ARMIGER') && y.location === 'battlefield' && U.alive(y).length))) { const ef = { ctx: eff.ctx, stratagem: eff.stratagem, player: p, target: x, round: game.round, turn: game.turn, phase: game.phase, ops: [{ k: 'atk.mod', scope: 'all', stat: 'ap', n: 1, selfKw: ['ARMIGER'], onlySel: true }], duration: eff.duration || 'phase', undo: [], selected: s0 }; (game.activeEffects ||= []).push(ef); applyOps(game, ef); nU++; }
      await game.notify(`${eff.stratagem}: los modelos ARMIGER mejoran en 1 el AP contra ${s0.name} hasta el final de la fase (${nU} unidad(es)).`, p); continue; }
    if (op.k === 'hc.range') { u.flags.bondsmanRange = op.n; eff.undo.push(() => { delete u.flags.bondsmanRange; }); await game.notify(`${eff.stratagem}: ${u.name} puede elegir un ARMIGER a ≤${op.n}" para su Bondsman.`, p); continue; }
    if (op.k === 'foi.arm') { u.flags.fortressIntimidation = true; eff.undo.push(() => { delete u.flags.fortressIntimidation; });
      if (!game._foiHook) { game._foiHook = true; game.on('chargeTargetsSelected', async (g, cu, targets) => { for (const t of targets || []) if (t.flags.fortressIntimidation && U.alive(cu).length) { await g.notify(`Fortress Of Intimidation: ${cu.name} ha elegido como objetivo de carga a ${t.name}; debe hacer un test de battle-shock con -1.`, cu.owner); await bsTest(g, cu, 'Fortress Of Intimidation', -1); } }); }
      continue; }
    if (op.k === 'nl.select') { const pl = game.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && x.battleShocked && U.unitKeywords(x).has('ARMIGER') && (x === u || game.unitDist(u, x) <= 12 + 1e-9));
      if (!pl.length) { await game.notify(`${eff.stratagem}: no hay unidad ARMIGER en battle-shock a ≤12".`, p); continue; }
      const c = pl.length === 1 ? pl[0] : await game.ask('selectFriendlyUnit', p, { units: pl, reason: eff.stratagem }, () => pl[0]); const v = pl.includes(c) ? c : pl[0]; v.battleShocked = false; await game.notify(`${eff.stratagem}: ${v.name} ya no está en battle-shock.`, p); continue; }
    if (op.k === 'ht.arm') { const T = require('./terrain'), obs = (game.scenario.objectives || []).filter(o => o.controller === p && U.alive(u).some(m => T.inRange(m, o, game.scenario)));
      if (!obs.length) { await game.notify(`${eff.stratagem}: no hay objetivo bajo tu control al alcance.`, p); continue; }
      const c = obs.length === 1 ? obs[0] : await game.ask('selectObjective', p, { options: obs, reason: eff.stratagem }, () => obs[0]); const o = obs.includes(c) ? c : obs[0]; o.locBoost = { owner: p, n: 5 }; await game.notify(`${eff.stratagem}: tu Level of Control sobre ese objetivo es 5 (salvo que sea mayor) hasta que el rival te supere al final de una fase.`, p); continue; }
    if (op.k === 'sq.run') { const G = require('./geom'); let n = 0; const edge = m => Math.min(m.x - m.r, 60 - m.x - m.r, m.y - m.r, 44 - m.y - m.r);
      for (const x of game.units.filter(y => y.owner === p && y.location === 'battlefield' && U.alive(y).length && U.alive(y).every(m => U.modelKw(m).includes('ARMIGER') || U.unitKeywords(y).has('ARMIGER')))) {
        const foes = game.enemies(p).filter(f => f.location === 'battlefield' && U.alive(f).length);
        if (!U.alive(x).every(m => edge(m) <= 9 + 1e-9 && !foes.some(f => U.alive(f).some(o => G.within(m, o, 2, 5))))) continue;
        x.location = 'reserves'; U.alive(x).forEach(m => { m.onBattlefield = false; }); n++; await game.notify(`${x.name} pasa a Reservas Estratégicas.`, p); }
      if (!n) await game.notify(`${eff.stratagem}: ningún ARMIGER cumple las condiciones.`, p); continue; }
    if (op.k === 'sa.run') { const ds = U.unitHas(u, 'DEEP STRIKE'); let c = 0;
      if (ds) { const o = ['Movimiento normal de hasta 6"', 'Reservas Estratégicas']; const r = await game.ask('chooseAbilityOption', p, { ability: eff.stratagem, options: o }, () => 0); c = typeof r === 'number' ? r : Math.max(0, o.indexOf(r)); }
      if (c === 1) { u.location = 'reserves'; U.alive(u).forEach(m => { m.onBattlefield = false; }); await game.notify(`${u.name} pasa a Reservas Estratégicas.`, p); }
      else await applyAsync(game, { ctx: eff.ctx, stratagem: eff.stratagem, player: p, target: u, round: game.round, turn: game.turn, phase: game.phase, ops: [{ k: 'move', type: 'normal', dist: '6' }], duration: eff.duration || 'phase', undo: [] });
      continue; }
    if (op.k === 'reserves.allDS') { if (!U.alive(u).every(m => U.modelKw(m).includes('DEEP STRIKE') || (m.mods && m.mods.deepStrike))) { await game.notify(`${eff.stratagem}: no todos los modelos de ${u.name} tienen Deep Strike; no pasa a Reservas.`, p); continue; } u.location = 'reserves'; U.alive(u).forEach(m => { m.onBattlefield = false; }); await game.notify(`${u.name} pasa a Reservas Estratégicas.`, p); continue; }
    if (op.k === 'spi.select') { const hs = [...((u.flags.hitUnits) || [])].filter(x => x.owner !== p && U.alive(x).length && x.battleShocked);
      if (!hs.length) { await game.notify(`${eff.stratagem}: ninguna unidad enemiga en battle-shock fue impactada.`, p); sel = null; eff.selected = null; eff.abort = true; continue; }
      const c = hs.length > 1 ? await game.ask('selectEnemyUnit', p, { units: hs, reason: eff.stratagem }, () => hs[0]) : hs[0]; sel = hs.includes(c) ? c : hs[0]; eff.selected = sel; continue; }
    if (op.k === 'foc.arm') { const rec = { unit: u, player: p, turn: game.turn, phase: game.phase }; (game._fires ||= []).push(rec); eff.undo.push(() => { game._fires = (game._fires || []).filter(r => r !== rec); });
      if (!game._focHook) { game._focHook = true; const react = async (g, e) => { for (const r of (g._fires || []).slice()) { if (r.turn !== g.turn || r.phase !== g.phase || e.owner === r.player || !U.alive(e).length || e.location !== 'battlefield' || !U.alive(r.unit).length || r.unit.location !== 'battlefield' || g.unitDist(e, r.unit) > 6 + 1e-9) continue;
          const hg = g.players[r.player].areaWholly && g.players[r.player].areaWholly(r.unit); const d = g.dice.d6(), tot = d + (hg ? 2 : 0); const ok = tot >= 4;
          await g.notify(`Fires Of Covenant: ${e.name} a ≤6" de ${r.unit.name}: D6 = ${d}${hg ? ' +2 (Hallowed Ground)' : ''} = ${tot} → ${ok ? 'sufre D3 heridas mortales' : 'sin efecto'}.`, r.player);
          if (ok) { const n = g.dice.expr('D3'); await g.notify(`${e.name} sufre ${n} herida(s) mortal(es).`, r.player); await require('./attack').mortalWoundsA(g.ctx(), e, n); await g.flushDestroyed(); } } };
        game.on('unitSetUp', async (g, e) => react(g, e)); game.on('unitMoved', async (g, e, type) => { if (['normal', 'advance', 'fallback'].includes(type)) await react(g, e); }); }
      continue; }
    if (op.k === 'av.arm') { const at = eff.ctx && eff.ctx.attacker; if (!at) continue; at.flags.hazardMelee = true; eff.undo.push(() => { delete at.flags.hazardMelee; }); await game.notify(`${eff.stratagem}: los ataques cuerpo a cuerpo de ${at.name} tienen [HAZARDOUS] hasta el final de la fase.`, p); continue; }
    if (op.k === 'gk.inv') { const f0 = game.players[p].areaWhollyM; const ms = f0 ? U.alive(u).filter(m => f0(m)) : []; await game.notify(`${eff.stratagem}: ${ms.length} modelo(s) de ${u.name} dentro de tu Hallowed Ground tienen invulnerable 4+.`, p); for (const m of ms) { const old = m.prof.InSv; if (old == null || 4 < old) { m.prof.InSv = 4; eff.undo.push(() => { if (old == null) delete m.prof.InSv; else m.prof.InSv = old; }); } } continue; }
    if (op.k === 'rs.arm') { const rec = { turn: game.turn, fn: t => { const w = game.players[p].areaWholly && game.players[p].areaWholly(t); return w ? 2 : 1; } }; u.flags.repellingSphere = rec; eff.undo.push(() => { if (u.flags.repellingSphere === rec) delete u.flags.repellingSphere; }); continue; }
    if (op.k === 'hx.run') { const tag = game.turn + ':' + game.phase, log = (u.flags.mwLog || []).filter(r => r.k === tag), tot = log.reduce((x, r) => x + r.n, 0);
      const srcs = [...new Set(log.map(r => r.src).filter(s => s && s.owner !== p && s.location === 'battlefield' && U.alive(s).length))];
      if (!srcs.length) { await game.notify(`${eff.stratagem}: ninguna unidad enemiga viva infligió heridas mortales a ${u.name} en esta fase.`, p); continue; }
      const c = srcs.length > 1 ? await game.ask('selectEnemyUnit', p, { units: srcs, reason: eff.stratagem }, () => srcs[0]) : srcs[0]; const t = srcs.includes(c) ? c : srcs[0];
      const rolls = game.dice.rollN(tot); const k = Math.min(6, rolls.filter(r => r >= 2).length);
      await game.notify(`${eff.stratagem}: ${u.name} sufrió ${tot} herida(s) mortal(es) en esta fase; ${tot} dado(s): ${rolls.join(', ')} → ${k} herida(s) mortal(es) (Psychic Attacks) para ${t.name}.`, p);
      if (k) { await require('./attack').mortalWoundsA(game.ctx(), t, k, true); await game.flushDestroyed(); } continue; }
    if (op.k === 'ego.run') { const ks = game.players[p].kindred; if (!ks) { await game.notify(`${eff.stratagem}: tu ejército no usa Kindred Sorcery.`, p); continue; }
      const r = await game.ask('chooseAbilityOption', p, { ability: eff.stratagem, options: ks.N }, () => 0); const ix = typeof r === 'number' ? r : Math.max(0, ks.N.indexOf(r)); const n = ks.N[ix] || ks.N[0];
      ks.clear(u); ks.apply(u, n); await game.notify(`${eff.stratagem}: ${n} se aplica a ${u.name} en lugar de cualquier otra habilidad de Kindred Sorcery hasta el inicio de tu siguiente fase de mando.`, p); continue; }
    if (op.k === 'tv.rubric') { if (!U.unitKeywords(u).has('RUBRIC MARINES')) continue; const ms = U.alive(u).filter(m => !(m.mods && m.mods.deepStrike)); ms.forEach(m => { m.mods.deepStrike = true; }); eff.undo.push(() => { ms.forEach(m => { delete m.mods.deepStrike; }); }); await game.notify(`${eff.stratagem}: ${u.name} tiene Deep Strike hasta el final de la fase.`, p); continue; }
    if (op.k === 'tv.scarab') { if (!/scarab occult terminator/i.test(u.name) && !U.unitKeywords(u).has('SCARAB OCCULT TERMINATORS')) continue; u.flags.ingressFlow = true; eff.undo.push(() => { delete u.flags.ingressFlow; }); await game.notify(`${eff.stratagem}: ${u.name} podrá aparecer con Deep Strike totalmente dentro de tu Flow of Magic y a más de 6" horizontales de todo modelo enemigo.`, p); continue; }
    if (op.k === 'af.redo') { if (game._rt) { game._rt.redo = true; await game.notify(`${eff.stratagem}: se repetirán todos los D6 del test Psíquico (incluido el D6 adicional por Channel the Warp).`, p); } continue; }
    if (op.k === 'dbf.arm') { const m = eff.ctx && eff.ctx.model; if (m) game._dzNext = { model: m }; continue; }
    if (op.k === 'pd.arm') { const tag = game.turn + ':' + game.phase; u.flags.psyDominion = tag; eff.undo.push(() => { if (u.flags.psyDominion === tag) delete u.flags.psyDominion; }); await game.notify(`${eff.stratagem}: los ataques con armas Psychic contra ${u.name} tienen [HAZARDOUS] hasta el final de la fase.`, p); continue; }
    if (op.k === 'rr.arm') { const en = eff.ctx && eff.ctx.attacker; if (!en) continue; (game._rrQ ||= []).push({ unit: u, enemy: en, player: p, name: eff.stratagem });
      if (!game._rrHook) { game._rrHook = true; game.on('afterShooting', async (g, sh) => { const q = (g._rrQ || []).filter(r => r.enemy === sh); if (!q.length) return; g._rrQ = g._rrQ.filter(r => r.enemy !== sh);
        for (const r of q) { if (!U.alive(r.unit).length || r.unit.location !== 'battlefield') continue; await g.notify(`${r.name}: ${r.unit.name} dispara como si fuese tu fase de disparo, solo contra ${sh.name}.`, r.player); await runShootNow(g, { unit: r.unit, player: r.player, onlyTarget: sh, name: r.name }); } }); }
      await game.notify(`${eff.stratagem}: ${u.name} disparará contra ${en.name} cuando termine de disparar.`, p); continue; }
    if (op.k === 'goc.arm') { const m = eff.ctx && eff.ctx.model; if (!m) continue; (game._gocQ ||= []).push({ owner: p, x: m.x, y: m.y, name: eff.stratagem });
      if (!game._gocHook) { game._gocHook = true; game.on('endOfPhase', async g => { const q = g._gocQ || []; g._gocQ = [];
        for (const r of q) { const R0 = require('./roster'), G0 = require('./geom'), db = R0.loadDB(); const sh = db.find(d => /^chaos spawn$/i.test(d.name) && (d.keywords || []).map(k => String(k).toUpperCase()).includes('TZEENTCH')); if (!sh) { await g.notify(`${r.name}: no se encuentra la ficha Tzeentch Chaos Spawn.`, r.owner); continue; }
          const nu = R0.makeUnit(db, sh, { owner: r.owner }); while (nu.models.length > 1) nu.models.pop(); nu.startingStrength = 1; nu.location = 'setup'; nu.models.forEach(x => { x.onBattlefield = false; });
          const foes = () => g.units.filter(x => x.owner !== r.owner && x.location === 'battlefield' && U.alive(x).length), B = g.scenario.board || { w: 60, h: 44 };
          const each = mm => foes().some(f => U.alive(f).some(o => G0.within(mm, o, 2, 5))) ? 'No puede estar en Engagement Range de unidades enemigas' : null;
          g.units.push(nu); let ok = false;
          outer: for (let rad = 0; rad <= 44; rad += 0.5) for (let k = 0; k < (rad === 0 ? 1 : 24); k++) { const ang = k * Math.PI / 12, x = r.x + Math.cos(ang) * rad, y = r.y + Math.sin(ang) * rad; const pm = nu.models[0]; if (x < pm.r || y < pm.r || x > B.w - pm.r || y > B.h - pm.r) continue;
            const plan = { models: [{ id: pm.id, x, y, z: 0, rot: 0 }] }; const v = g.validateSetUp(nu, plan, { each, allowEngaged: false }); if (v.ok) { ok = true; break outer; } }
          if (!ok) { g.units.splice(g.units.indexOf(nu), 1); await g.notify(`${r.name}: no hay hueco válido para el Tzeentch Chaos Spawn.`, r.owner); continue; }
          nu.location = 'battlefield'; await g.notify(`${r.name}: se añade ${nu.name} (1 modelo) a tu ejército lo más cerca posible de donde fue destruido el modelo.`, r.owner); } }); }
      await game.notify(`${eff.stratagem}: al final de la fase se añadirá un Tzeentch Chaos Spawn donde fue destruido ${m.name || 'el modelo'}.`, p); continue; }
    if (op.k === 'ps.run') { const mf = game.players[p].malefic; if (!mf) { await game.notify(`${eff.stratagem}: tu ejército no usa Malefic Surge.`, p); continue; } await mf.surge(game, u); continue; }
    if (op.k === 'cfdg.arm') { const o = eff.selObj; if (!o) continue; o.locBoost = { owner: p, n: 5 }; await game.notify(`${eff.stratagem}: ese objetivo permanece bajo tu control con Level of Control 5 (salvo que sea mayor) hasta que el rival te supere al final de una fase.`, p); continue; }
    if (op.k === 'ar.run') { const en = eff.ctx && eff.ctx.attacker; if (!en || !U.alive(en).length || en.location !== 'battlefield') { await game.notify(`${eff.stratagem}: la unidad enemiga ya no está en el campo.`, p); continue; }
      const ms = u.models.filter(m => m.destroyed && m.pendingRemoval); ms.forEach(m => { m.destroyed = false; });
      try { const opts = []; if (game.shootingTypes(u).length) opts.push('Disparar'); if (game.engagedWith(u).includes(en)) opts.push('Luchar'); if (!opts.length) { await game.notify(`${eff.stratagem}: ${u.name} no puede disparar ni luchar contra ${en.name}.`, p); continue; }
        const r = opts.length === 1 ? 0 : await game.ask('chooseAbilityOption', p, { ability: eff.stratagem, options: opts }, () => 0); const ix = typeof r === 'number' ? r : Math.max(0, opts.indexOf(r));
        if (opts[ix] === 'Disparar') await runShootNow(game, { unit: u, player: p, onlyTarget: en, name: eff.stratagem });
        else { u.flags.fightOnly = en; try { await game.fightUnit(u, p); } finally { delete u.flags.fightOnly; } if (U.alive(u).length && await game.ask('consolidate?', p, { unit: u }, () => false)) await game.consolidate(u, p); }
      } finally { ms.forEach(m => { m.destroyed = true; }); }
      await game.notify(`${eff.stratagem}: ahora se resuelve el Deadly Demise de ${u.name}.`, p); continue; }
    if (op.k === 'ua.run') { const api = game.players[p].pledgeApi; const n = api ? api.inc() : null; await game.notify(n == null ? `${eff.stratagem}: no has hecho ninguna promesa a Slaanesh esta ronda.` : `${eff.stratagem}: tu promesa a Slaanesh aumenta en 1 (ahora ${n}).`, p); continue; }
    if (op.k === 'da.arm') { u.flags.ingressDark = { turn: game.turn + 1 }; eff.undo.push(() => { }); await game.notify(`${eff.stratagem}: si ${u.name} llega con Deep Strike en la fase de movimiento de tu próximo turno, puede colocarse a más de 6" horizontales de todo enemigo y totalmente a 8" o menos de una unidad EMPEROR'S CHILDREN amiga.`, p); continue; }
    if (op.k === 'sba.select') { const pl = game.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('LEGIONS OF EXCESS') && game.unitDist(u, x) <= 6 + 1e-9); eff.sbaUnit = null;
      if (!pl.length) { await game.notify(`${eff.stratagem}: no hay unidad LEGIONS OF EXCESS a 6".`, p); continue; }
      const c = pl.length === 1 ? pl[0] : await game.ask('selectFriendlyUnit', p, { units: pl, reason: eff.stratagem }, () => pl[0]); eff.sbaUnit = pl.includes(c) ? c : pl[0]; continue; }
    if (op.k === 'sba.run') { const t = eff.sbaUnit; if (!t) continue;
      if (U.unitKeywords(t).has('DAEMONETTES')) { const n = game.dice.expr('D3') + 3; const body = t.models.filter(m => m.destroyed); let back = 0;
        for (const m of body) { if (back >= n) break; const pos = returnSlot(game, t, m); if (!pos) break; m.x = pos.x; m.y = pos.y; m.destroyed = false; m.wounds = m.prof.W; m.onBattlefield = true; m.pendingRemoval = false; back++; }
        await game.notify(`${eff.stratagem}: ${t.name} recupera ${back} modelo(s) destruido(s) (hasta D3+3 = ${n}).`, p); continue; }
      const hurt = U.alive(t).filter(m => m.wounds < m.prof.W); if (!hurt.length) { await game.notify(`${eff.stratagem}: ningún modelo de ${t.name} ha perdido heridas.`, p); continue; }
      const mc = hurt.length === 1 ? hurt[0] : await game.ask('selectModel', p, { group: { models: hurt }, reason: eff.stratagem }, () => hurt[0]); const mm = hurt.includes(mc) ? mc : hurt[0]; const h = Math.min(3, mm.prof.W - mm.wounds); mm.wounds += h;
      await game.notify(`${eff.stratagem}: un modelo de ${t.name} recupera ${h} herida(s).`, p); continue; }
    if (op.k === 'ss.arm') { const a = { k: 'unit.elig', do: 'declare a charge', after: 'advanced' }, b = { k: 'unit.elig', do: 'declare a charge', after: 'fellback' }; u.flags.elig = u.flags.elig || []; u.flags.elig.push(a, b); u.flags.surgeElig = { turn: game.turn, a, b };
      eff.undo.push(() => { u.flags.elig = (u.flags.elig || []).filter(o => o !== a && o !== b); if (u.flags.surgeElig && u.flags.surgeElig.a === a) delete u.flags.surgeElig; }); await game.notify(`${eff.stratagem}: ${u.name} puede declarar una carga tras Advance o Fall Back si al menos un objetivo está en Engagement Range de una unidad EMPEROR'S CHILDREN.`, p); continue; }
    if (op.k === 'fr.run') { let r = game.dice.d6(); await game.notify(`${eff.stratagem}: tirada de D6 = ${r}.`, p); const pl = game.players[p]; pl.res ||= {};
      if ((pl.res.FLUX || 0) > 0 && await game.ask('useUnitAbility', p, { unit: u, ability: 'Flux token', text: `Gastar una ficha de Flux para repetir la tirada (${r}); el rival recibe esa ficha.` }, () => false)) { pl.res.FLUX--; const oq = game.players[1 - p]; oq.res ||= {}; oq.res.FLUX = (oq.res.FLUX || 0) + 1; r = game.dice.d6(); await game.notify(`${eff.stratagem}: ficha de Flux gastada; nueva tirada = ${r}.`, p); }
      const key = game.turn + ':' + game.phase; u.flags.hitStop = { key, v: r }; eff.undo.push(() => { if (u.flags.hitStop && u.flags.hitStop.key === key) delete u.flags.hitStop; });
      await game.notify(`${eff.stratagem}: hasta el final de la fase, cada ataque contra ${u.name} con tirada de impactar sin modificar de ${r} termina la secuencia de ataque (sin impacto ni efectos de Critical Hit).`, p); continue; }
    if (op.k === 'sd.run') { const m = eff.ctx && eff.ctx.model; if (!m) continue; const G9 = require('./geom'); const foes = game.enemies(p).filter(x => x.location === 'battlefield' && U.alive(x).some(o => G9.within(m, o, 2, 5)));
      if (!foes.length) { await game.notify(`${eff.stratagem}: ninguna unidad enemiga en Engagement Range del último modelo.`, p); continue; }
      const sl = U.unitKeywords(u).has('SLAANESH') ? 2 : 0;
      for (const f of foes) { const d = game.dice.d6(), t = d + sl; const n = t >= 6 ? 3 : t >= 4 ? game.dice.expr('D3') : 0; await game.notify(`${eff.stratagem}: ${f.name}: D6 = ${d}${sl ? ' +2 (SLAANESH)' : ''} = ${t} → ${n ? n + ' herida(s) mortal(es)' : 'sin efecto'}.`, p); if (n) { await require('./attack').mortalWoundsA(game.ctx(), f, n); } }
      await game.flushDestroyed(); continue; }
    if (op.k === 'dd.afflict') { const dm = eff.ctx && eff.ctx.model; if (dm) { dm.mods.ddAfflict = { player: p, stratagem: eff.stratagem }; eff.undo.push(() => { delete dm.mods.ddAfflict; }); } continue; }
    if (op.k === 'gripPox.count') { eff.gripCount = true; continue; }
    if (op.k === 'gripPox') {
      const gp = { on: true, n: 0, att: eff.attacker || (eff.ctx && eff.ctx.attacker) || game.curAttacker || null };
      game.on('modelDestroyed', async (g, m) => { if (gp.on && m.unit && m.unit === u) gp.n++; });
      game.on('unitAttacksDone', async (g, a) => {
        if (!gp.on || (gp.att && a !== gp.att)) return; gp.on = false;
        const rolls = Array.from({ length: gp.n }, () => g.dice.d6()), mw = rolls.filter(r => r === 6).length;
        await g.notify(`${eff.stratagem}: ${gp.n} modelo(s) de ${u.name} destruido(s); D6 = ${rolls.join(',') || '—'} → ${mw} herida(s) mortal(es) a ${a.name}.`, p);
        if (!mw || !U.alive(a).length) return;
        const m0 = U.alive(u)[0] || null; g._gripKill = (eff.gripCount && U.alive(u).length) ? { unit: u, model: U.alive(u).find(x => /poxwalker/i.test(String(x.label || x.name || ''))) || m0 } : null;
        try { await require('./attack').mortalWoundsA(g.ctx(), a, mw); await g.flushDestroyed(); } finally { g._gripKill = null; }
        if (eff.gripCount && U.alive(u).length && u.flags.poxFin) await u.flags.poxFin(g);
      });
      eff.undo.push(() => { gp.on = false; }); continue;
    }
    if (op.k === 'postShootMove') { (game.pendingPostMoves ||= []).push({ unit: u, player: p, dist: op.dist, att: eff.attacker || (eff.ctx && eff.ctx.attacker) || game.curAttacker || null, name: eff.stratagem, turn: game.turn, phase: game.phase }); await game.notify(`${u.name}: podrá hacer un movimiento Normal de hasta ${op.dist}" (como si tuviera FLY) tras resolver el atacante sus ataques, si no está enganchada.`, p); continue; }
    if (op.k === 'disembark.near') { u.flags.disembarkNear = true; eff.undo.push(() => { delete u.flags.disembarkNear; }); await game.notify(`${eff.stratagem}: ${u.name} puede colocarse a (no necesariamente totalmente dentro de) la distancia de despliegue del TRANSPORTE.`, p); continue; }
    if (op.k === 'hatch.mortal') {
      const hw = eff.ctx && eff.ctx.hatchway, B = require('./boarding'); if (!hw) continue;
      const ts = game.units.filter(x => x.owner !== p && x.location === 'battlefield' && U.alive(x).length && U.alive(x).some(m => B.dist(m, hw) <= 3 + 1e-9) && B.hatchVisibleTo(x, hw, game.scenario) && B.unitsWhollyOpposite(x, u, hw));
      for (const t of ts) { const r = game.dice.d6(), n = r >= 5 ? 2 : r >= 2 ? 1 : 0; await game.notify(`${eff.stratagem}: ${t.name} tira D6 = ${r} → ${n} herida(s) mortal(es).`, p); if (n) { await require('./attack').mortalWoundsA(game.ctx(), t, n); await game.flushDestroyed(); } }
      if (!ts.length) await game.notify(`${eff.stratagem}: ninguna unidad enemiga cumple las condiciones.`, p); continue;
    }
    if (op.k === 'enragedRush') {   // Enraged Rush: D6" hacia la unidad atacante, lo más cerca posible; puede entrar en Engagement Range solo de esa unidad
      const att = (eff.ctx && (eff.ctx.attacker || eff.ctx.mover || eff.ctx.enemy)) || null, G9 = require('./geom'); if (!att || !U.alive(att).length) { await game.notify(`${eff.stratagem}: no se pudo determinar la unidad atacante.`, p); continue; }
      const d = game.dice.d6(), all = game.units.filter(x => x.location === 'battlefield' && U.alive(x).length); await game.notify(`${eff.stratagem}: tirada ${d} → ${u.name} se mueve hasta ${d}" hacia ${att.name}.`, p);
      const spec = { maxFor: () => d, passMVEnemies: true,
        while: saved => { for (const m of U.alive(u)) { const s0 = saved.get(m.id); if (!s0) continue; const st = { ...s0, r: m.r, len: m.len, h: m.h };
          if (U.alive(att).some(o => G9.within(m, o, 2, 5))) continue; const d0 = Math.min(...U.alive(att).map(o => G9.hdist(st, o))), d1 = Math.min(...U.alive(att).map(o => G9.hdist(m, o)));
          if (d1 > Math.max(2, d0 - d) + 1 + 1e-9) return 'Debe terminar el movimiento lo más cerca posible de la unidad atacante'; } return null; },
        after: () => { const e = U.enemiesEngagedWith(u, all); return e.some(x => x !== att) ? 'Solo puede quedar enganchada con la unidad atacante' : null; } };
      await game.runMove(u, p, 'surge', spec, { target: att }); continue; }
    if (op.k === 'hatchMove') {   // Living Avalanche / Predatory Pounce: movimiento de hasta N" respecto al Hatchway del contexto
      const hw = eff.ctx && eff.ctx.hatchway, B9 = require('./boarding'), op0 = op; if (!hw) { await game.notify(`${eff.stratagem}: no se pudo determinar el Hatchway.`, p); continue; }
      const foe = (eff.ctx && eff.ctx.unit && eff.ctx.unit.owner !== p) ? eff.ctx.unit : null, all = game.units.filter(x => x.location === 'battlefield' && U.alive(x).length);
      await game.notify(`${eff.stratagem}: ${u.name} hace un movimiento de hasta ${op0.dist}".`, p);
      const spec = { maxFor: () => op0.dist, passMVEnemies: true,
        while: saved => { if (op0.hop) return U.alive(u).some(m => { const s0 = saved.get(m.id); return s0 && B9.side(m, hw) !== B9.side(s0, hw); }) ? null : 'Al menos un modelo debe acabar el movimiento al otro lado del Hatchway';
          for (const m of U.alive(u)) { const s0 = saved.get(m.id); if (!s0) continue; const d0 = B9.dist({ ...s0, r: m.r }, hw), d1 = B9.dist(m, hw); if (d1 > Math.max(0, d0 - op0.dist) + 1 + 1e-9) return 'Cada modelo debe terminar el movimiento lo más cerca posible del Hatchway'; } return null; },
        after: () => { if (!op0.erOnly || !foe) return null; const e = U.enemiesEngagedWith(u, all); return e.some(x => x !== foe) ? 'Solo puede quedar enganchada con esa unidad enemiga' : null; } };
      await game.runMove(u, p, 'surge', spec, { target: foe || undefined }); continue; }
    if (op.k === 'sel.ldBranch') {   // Invisible Assailants: test de Liderazgo −1; si falla −2 (Move, Advance, carga); si pasa −1; hasta el inicio del próximo Movement phase de su dueño
      if (!sel) continue; const d = game.dice.twoD6() + op.mod, r = U.leadershipRoll(sel, { twoD6: () => d }), n = r.success ? op.pass : op.fail;
      await game.notify(`${eff.stratagem}: test de Liderazgo de ${sel.name} ${r.roll} → ${r.success ? 'superado' : 'fallado'}: ${n}" de Move y ${n} a las tiradas de Advance y de carga hasta el inicio de su próximo Movement phase.`, p);
      const child = { target: sel, player: sel.owner, turn: game.turn, round: game.round, phase: game.phase, stratagem: eff.stratagem + ' (Liderazgo)', ops: [{ k: 'unit.stat', stat: 'M', n }, { k: 'unit.advBonus', n }, { k: 'unit.chargeMod', n }], duration: 'nextMovement', undo: [] }; (game.activeEffects ||= []).push(child); applyOps(game, child); continue; }
    if (op.k === 'ba.slick') {   // Slick with Gore: «if an enemy unit below its Starting Strength is within 6" of and visible to a unit slick with gore → Battle-shock test (−1 si Below Half-strength)»
      const T = require('./terrain'); u.flags.baSlick = true; const fl = new Set();
      (game.bsExtraFns ||= []).push(act => { fl.clear(); if (act === u.owner || u.location !== 'battlefield' || !U.alive(u).length || !u.flags.baSlick) return []; const env = game.env ? game.env() : null;
        const r = game.units.filter(e => e.owner === act && e.location === 'battlefield' && U.alive(e).length && U.strengthState(e).belowStart && game.unitDist(u, e) <= 6 + 1e-9 && U.alive(u).some(m => U.alive(e).some(o => T.visible(m, o, env)))); for (const e of r) fl.add(e); return r; });
      (game.bsModFns ||= []).push(e => (fl.has(e) && U.strengthState(e).belowHalf) ? -1 : 0);
      continue; }
    if (op.k === 'hatch.ambush') {   // Terrifying Ambush: por cada unidad enemiga a ≤3" del Hatchway, para la que es visible y que está totalmente al otro lado: Ld −2; si falla, no puede disparar Overwatch hasta el final de la fase
      const hw = eff.ctx && eff.ctx.hatchway, B = require('./boarding'); if (!hw) continue;
      const ts = game.units.filter(x => x.owner !== p && x.location === 'battlefield' && U.alive(x).length && U.alive(x).some(m => B.dist(m, hw) <= 3 + 1e-9) && B.hatchVisibleTo(x, hw, game.scenario) && B.unitsWhollyOpposite(x, u, hw));
      for (const t of ts) { const d = game.dice.twoD6() + op.mod, r = U.leadershipRoll(t, { twoD6: () => d }); await game.notify(`${eff.stratagem}: test de Liderazgo de ${t.name} ${r.roll} → ${r.success ? 'superado' : 'fallado'}.`, p);
        if (!r.success) { const child = { target: t, player: p, turn: game.turn, round: game.round, phase: game.phase, stratagem: eff.stratagem + ' (sin Overwatch)', ops: [{ k: 'unit.flag', flag: 'baNoFireOW', val: true }], duration: 'phase', undo: [] }; (game.activeEffects ||= []).push(child); applyOps(game, child); await game.notify(`${t.name} no puede disparar Overwatch hasta el final de la fase.`, p); } }
      if (!ts.length) await game.notify(`${eff.stratagem}: ninguna unidad enemiga cumple las condiciones.`, p); continue;
    }
    if (op.k === 'hatch.crit') {
      const hw = eff.ctx && eff.ctx.hatchway, B = require('./boarding'); if (!hw) continue;
      const e2 = { ops: [{ k: 'atk.crit', what: 'hit', n: 5, scope: 'ranged', cond: { fn: (g, a, m, t) => !!t && !!m && U.alive(t).length > 0 && U.alive(t).every(o => B.opposite(m, o, hw)) } }], target: u, player: p, stratagem: eff.stratagem, undo: [], duration: 'turn', turn: game.turn, round: game.round, phase: game.phase };
      (game.activeEffects ||= []).push(e2); applyOps(game, e2); await game.notify(`${eff.stratagem}: los ataques a distancia de ${u.name} contra unidades enemigas totalmente al otro lado del Hatchway causan Impacto Crítico con 5+ sin modificar.`, p); continue;
    }
    if (op.k === 'ha.operate') {   // Access Overrides / Idle Hands / Crude Sabotage / Path of Pestilence: operar un Hatchway cerrado a ≤1"
      const hs = game.hatchesNear(u, 1).filter(h => !h.open); if (!hs.length) { await game.notify(`${eff.stratagem}: no hay ningún Hatchway cerrado a 1" de ${u.name}.`, p); continue; }
      let h = hs[0]; if (hs.length > 1) { const names = hs.map((x, i) => 'Hatchway ' + (x.id ?? i)), c = await game.ask('selectAbilityMode', p, { options: names, reason: eff.stratagem }, () => names[0]); h = hs[Math.max(0, names.indexOf(c))]; }
      await game.operateHatchway(u, p, h); continue; }
    if (op.k === 'ha.lockdown') {   // Lockdown: tras acabar un movimiento, cerrar un Hatchway abierto atravesado
      const fn = async (gg, mu, mp, type, starts) => { if (mu !== u || gg.phase !== 'movement') return; const hs2 = gg.baHatchesMovedThrough(u, starts); if (!hs2.length) return;
        const names = ['No cerrar'].concat(hs2.map((x, i) => 'Hatchway ' + (x.id ?? i))), c = await gg.ask('selectAbilityMode', p, { options: names, reason: eff.stratagem }, () => names[1]); const i = names.indexOf(c); if (i > 0) await gg.closeHatch(hs2[i - 1], p); };
      (game.baAfterMoveFns ||= []).push(fn); eff.undo.push(() => { game.baAfterMoveFns = (game.baAfterMoveFns || []).filter(z => z !== fn); }); continue; }
    if (op.k === 'va.roll') {   // Voidship Gladiators: D6, con 2+ los enemigos no pueden disparar Overwatch a la unidad hasta final del turno
      const r = game.dice.d6(); await game.notify(`${eff.stratagem}: tirada ${r}.`, p); if (r < 2) continue;
      const e2 = { ops: [{ k: 'unit.flag', flag: 'baNoOverwatchAt', val: true }], target: u, player: p, stratagem: eff.stratagem, undo: [], duration: 'turn', turn: game.turn, round: game.round, phase: game.phase };
      (game.activeEffects ||= []).push(e2); applyOps(game, e2); continue; }
    if (op.k === 'gi.move') {   // Gleeful Invasion: movimiento Normal o Fall Back de hasta D6"
      if (u.location !== 'battlefield' || !U.alive(u).length) continue; const mx = game.dice.d6(), type = game.engaged(u) ? 'fallback' : 'normal';
      await game.notify(`${eff.stratagem}: ${u.name} hace un movimiento ${type === 'normal' ? 'Normal' : 'de retirada'} de hasta ${mx}" (D6).`, p); await game.runMove(u, p, type, { maxFor: () => mx, passMVEnemies: false }, {}); continue; }
    if (op.k === 'pd.arm') {   // Pervasive Dread: en la siguiente Command phase del rival, cada unidad enemiga en el campo hace un test de Battle-shock (−1)
      let on = true; const fn = async (g, pl) => { if (!on || pl === p) return; on = false; for (const v of g.units.filter(x => x.owner === pl && x.location === 'battlefield' && U.alive(x).length)) { if (v.flags.bsTestedPhase === g.phaseKey()) continue; v.flags.bsTestedPhase = g.phaseKey(); await bsTest(g, v, eff.stratagem, -1); } };
      game.on('startOfCommand', fn); eff.undo.push(() => { on = false; }); continue; }
    if (op.k === 'hw.arm') {   // Hexbane Wards: las armas cuerpo a cuerpo de la unidad enemiga atacante tienen [HAZARDOUS] hasta final de la fase
      const att = ctxEnemy; if (!att || !U.alive(att).length) { await game.notify(`${eff.stratagem}: no hay unidad enemiga atacante a la que aplicar el efecto.`, p); continue; }
      const e2 = { ops: [{ k: 'atk.abil', scope: 'melee', abil: 'HAZARDOUS' }], target: att, player: p, stratagem: eff.stratagem, undo: [], duration: 'phase', turn: game.turn, round: game.round, phase: game.phase };
      (game.activeEffects ||= []).push(e2); applyOps(game, e2); await game.notify(`${eff.stratagem}: las armas cuerpo a cuerpo de ${att.name} tienen [HAZARDOUS] hasta el final de la fase.`, p); continue; }
    if (op.k === 'fr.mw') {   // Fighting Retreat: enemigo en Engagement Range, D6: 2-4 → 1 herida mortal, 5+ → 2
      const foes = game.engagedWith(u).filter(x => x.owner !== p && U.alive(x).length); if (!foes.length) { await game.notify(`${eff.stratagem}: ${u.name} no tiene unidades enemigas en Engagement Range.`, p); continue; }
      const c = foes.length > 1 ? await game.ask('selectEnemyUnit', p, { units: foes, reason: eff.stratagem }, () => foes[0]) : foes[0]; const t = foes.includes(c) ? c : foes[0]; const r = game.dice.d6(), n = r >= 5 ? 2 : r >= 2 ? 1 : 0;
      await game.notify(`${eff.stratagem}: tirada ${r} → ${t.name} sufre ${n} herida(s) mortal(es).`, p); if (n) { await require('./attack').mortalWoundsA(game.ctx(), t, n); await game.flushDestroyed(); } continue; }
    if (op.k === 'ad.move') {   // Eager to Fight: la unidad puede hacer un movimiento de Advance
      if (u.location !== 'battlefield' || !U.alive(u).length) continue; await game.notify(`${eff.stratagem}: ${u.name} hace un movimiento de Advance.`, p); await game.moveAdvance(u, p); continue; }
    if (op.k === 'iw.hook') {   // Integrative Withdrawal: tras disparar, si está a ≤1" de un Hatchway abierto y no está en Engagement Range, puede cerrarlo
      const fn = async (g, sh) => { if (sh !== u || eff.ended || !U.alive(u).length || g.engaged(u)) return; const hs = g.hatchesNear(u, 1).filter(h => h.open); if (!hs.length) return;
        const names = ['No cerrar'].concat(hs.map((x, i) => 'Hatchway ' + (x.id ?? i))), c = await g.ask('selectAbilityMode', p, { options: names, reason: eff.stratagem }, () => names[1]); const i = names.indexOf(c); if (i > 0) await g.closeHatch(hs[i - 1], p); };
      game.on('afterShooting', fn); eff.undo.push(() => { eff.ended = true; }); continue; }
    if (op.k === 'ra.mw') {   // Rapid Ambush: la unidad enemiga a ≤9" y visible: D6, 2-5 → 1 herida mortal, 6 → 2; si sufre alguna, tu unidad hace un movimiento Normal de hasta D6"
      const T = require('./terrain'), en = ctxEnemy; eff.raHit = false; if (!en || !U.alive(en).length || !U.alive(en).some(m => U.alive(u).some(o => require('./geom').hdist(m, o) <= 9 + 1e-9 && T.visible(o, m, game.env())))) { await game.notify(`${eff.stratagem}: la unidad enemiga no está a ≤9" y visible.`, p); continue; }
      const r = game.dice.d6(), n = r === 6 ? 2 : r >= 2 ? 1 : 0; await game.notify(`${eff.stratagem}: tirada ${r} → ${en.name} sufre ${n} herida(s) mortal(es).`, p); if (n) { await require('./attack').mortalWoundsA(game.ctx(), en, n); await game.flushDestroyed(); eff.raHit = true; } continue; }
    if (op.k === 'ra.move') { if (!eff.raHit || u.location !== 'battlefield' || !U.alive(u).length) continue; const mx = game.dice.d6(); await game.notify(`${eff.stratagem}: ${u.name} hace un movimiento Normal de hasta ${mx}" (D6).`, p); await game.runMove(u, p, game.engaged(u) ? 'fallback' : 'normal', { maxFor: () => mx, passMVEnemies: false }, {}); continue; }
    if (op.k === 'pg.test') {   // Phantasm Grenades: test de Battle-shock (−1) a la unidad enemiga; si falla, no puede disparar Overwatch hasta final del turno
      const en = ctxEnemy; if (!en || !U.alive(en).length) { await game.notify(`${eff.stratagem}: no hay unidad enemiga a la que aplicar el efecto.`, p); continue; }
      const ok = await bsTest(game, en, eff.stratagem, -1); if (!ok) { en.flags.baNoOwTurn = game.turn; await game.notify(`${eff.stratagem}: ${en.name} no puede disparar Overwatch hasta el final del turno.`, p); } continue; }
    if (op.k === 'sec.contagion') {   // Corrosive Curse: marcador de objetivo dentro de Contagion Range y visible (no cruza Walls ni Hatchways cerrados)
      const sc = game.scenario, BAm = require('./boarding'), cf = game.contagionFns && game.contagionFns[p], rng = cf ? cf({ unit: u }) : 6;
      const obs = ((sc && sc.objectives) || []).filter(o => U.alive(u).some(m => objNear(m, o, rng) && !BAm.blocks([m.x, m.y], [o.x, o.y], sc))); eff.selObj = null;
      if (!obs.length) { await game.notify(`${eff.stratagem}: no hay ningún marcador de objetivo a ${rng}" y visible.`, p); continue; }
      const c = obs.length > 1 ? await game.ask('selectObjective', p, { options: obs, reason: eff.stratagem }, () => obs[0]) : obs[0]; eff.selObj = obs.includes(c) ? c : obs[0]; continue; }
    if (op.k === 'sec.sel') {   // «That objective marker is Secured by your army.» (marcador elegido antes)
      const ob = eff.selObj; if (!ob) continue; ob.secured = p; await game.notify(`${eff.stratagem}: ${ob.name || ob.id || 'el marcador'} queda Secured por tu ejército.`, p); continue; }
    if (op.k === 'sec.mw') {   // Sickly Contaminants: D3 heridas mortales (1 si PLAGUEBEARERS) y el marcador queda Secured
      const ob = eff.selObj; const n = U.unitKeywords(u).has('PLAGUEBEARERS') ? 1 : game.dice.d3(); await game.notify(`${eff.stratagem}: ${u.name} sufre ${n} herida(s) mortal(es).`, p); await require('./attack').mortalWoundsA(game.ctx(), u, n); await game.flushDestroyed();
      if (ob) { ob.secured = p; await game.notify(`${eff.stratagem}: ${ob.name || ob.id || 'el marcador'} queda Secured por tu ejército.`, p); } continue; }
    if (op.k === 'sec.endTurn') {   // Critical Capture: al final de tu turno, marcador que controlas y al alcance de la unidad queda Secured
      const sc = game.scenario, T2 = require('./terrain'); let on = true; const fn = async (g, pl) => { if (!on || pl !== p) return; on = false; if (!U.alive(u).length) return; if (g.updateObjectives) g.updateObjectives();
        const obs = ((sc && sc.objectives) || []).filter(o => o.controller === p && U.alive(u).some(m => T2.inRange(m, o, sc))); if (!obs.length) return; const c = obs.length > 1 ? await g.ask('selectObjective', p, { options: obs, reason: eff.stratagem }, () => obs[0]) : obs[0]; const ob = obs.includes(c) ? c : obs[0]; ob.secured = p; await g.notify(`${eff.stratagem}: ${ob.name || ob.id || 'el marcador'} queda Secured por tu ejército.`, p); };
      game.on('endOfTurn', fn); eff.undo.push(() => { on = false; }); continue; }
    if (op.k === 'mir.discard') {   // Sororitas: «You can discard 1 Miracle dice.»
      const pl = game.players[p]; eff.mirD = false; if (!pl || !pl.miracle || !pl.miracle.length) { await game.notify(`${eff.stratagem}: no tienes dados de milagro que descartar.`, p); continue; }
      const names = ['No descartar'].concat(pl.miracle.map((v, i) => `Descartar el dado de milagro ${i + 1} (valor ${v})`)), c = await game.ask('selectAbilityMode', p, { options: names, reason: eff.stratagem + ': ¿descartar 1 dado de milagro?' }, () => 'No descartar'); const i = names.indexOf(c);
      if (i > 0) { const v = pl.miracle.splice(i - 1, 1)[0]; eff.mirD = true; await game.notify(`${eff.stratagem}: descartas un dado de milagro (${v}). Reserva: ${pl.miracle.join(', ') || '—'}.`, p); } continue; }
    if (op.k === 'mir.rrHit') {   // Prayer of Precision: si descartaste un dado de milagro, repites la tirada de impactar (cualquier valor)
      if (!eff.mirD) continue; const e2 = { ops: [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all' }], target: u, player: p, stratagem: eff.stratagem, undo: [], duration: eff.duration || 'phase', turn: game.turn, round: game.round, phase: game.phase };
      (game.activeEffects ||= []).push(e2); applyOps(game, e2); continue; }
    if (op.k === 'mir.fod') {   // Final Testament: 4+ (3+ si descartaste el dado, que suma 1)
      const old = u.flags.fightOnDeath; u.flags.fightOnDeath = eff.mirD ? 3 : 4; eff.undo.push(() => { u.flags.fightOnDeath = old; }); continue; }
    if (op.k === 'fod.grot') {   // Unfeeling Abominations: 4+ (3+ si la unidad tiene GROTESQUES, que suma 1)
      const old = u.flags.fightOnDeath; u.flags.fightOnDeath = U.unitKeywords(u).has('GROTESQUES') ? 3 : 4; eff.undo.push(() => { u.flags.fightOnDeath = old; }); continue; }
    if (op.k === 'brute.arm') {   // Unstoppable Brutes: atraviesa un solo Hatchway cerrado (queda abierto para siempre); puede cargar a unidades no visibles a ≤1" del Hatchway y totalmente al otro lado
      const B = require('./boarding'), prevH = u.flags.baHuntFn, prevB = u.flags.baBreak; u.flags.baBreak = { h: null };
      u.flags.baHuntFn = e2 => (prevH ? prevH(e2) : false) || (U.alive(e2).length > 0 && (game.scenario.hatchways || []).some(h => !h.open && U.alive(e2).every(t => B.dist(t, h) <= 1 + 1e-9) && U.alive(e2).every(t => U.alive(u).every(m => B.opposite(m, t, h)))));
      eff.undo.push(() => { u.flags.baHuntFn = prevH; u.flags.baBreak = prevB; }); await game.notify(`${eff.stratagem}: ${u.name} puede atravesar un Hatchway cerrado (quedará abierto para siempre).`, p); continue; }
    if (op.k === 'sc.mw') {   // Seeping Corrosion: enemigo a ≤1" y al otro lado del Hatchway; D6: 2-4 → 1 mortal; 5+ → 2
      const B = require('./boarding'), h = cx && cx.hatchway; const pool = game.units.filter(e => e.owner !== p && e.location === 'battlefield' && U.alive(e).length && h && U.alive(e).some(m => B.dist(m, h) <= 1 + 1e-9) && U.alive(e).some(m => U.alive(u).some(o => B.opposite(m, o, h))));
      if (!pool.length) { await game.notify(`${eff.stratagem}: no hay unidades enemigas a ≤1" y al otro lado del Hatchway.`, p); continue; }
      const t0 = pool.length > 1 ? await game.ask('selectEnemyUnit', p, { options: pool, reason: eff.stratagem }, () => pool[0]) : pool[0], tg = pool.includes(t0) ? t0 : pool[0]; const r = game.dice.d6(), n = r >= 5 ? 2 : r >= 2 ? 1 : 0;
      await game.notify(`${eff.stratagem}: D6 = ${r} → ${tg.name} sufre ${n} herida(s) mortal(es).`, p); if (n) { await require('./attack').mortalWoundsA(game.ctx(), tg, n); await game.flushDestroyed(); } continue; }
    if (op.k === 'sc.rr') { if (!cx || !cx.hatchway) continue; (game.baHatchReroll ||= {})[p] = { h: cx.hatchway, turn: game.turn }; eff.undo.push(() => { if (game.baHatchReroll && game.baHatchReroll[p] && game.baHatchReroll[p].h === cx.hatchway) delete game.baHatchReroll[p]; }); continue; }
    if (op.k === 'ta.test') {   // Terrifying Aura: la unidad atacante hace un test de Liderazgo (−1 si está a ≤3"); si falla, solo impacta con 6 sin modificar contra tu unidad hasta final de la fase
      const at = cx.attacker; if (!at || !U.alive(at).length) continue; const mod = game.unitDist(at, u) <= 3 + 1e-9 ? -1 : 0, roll = game.dice.twoD6() + mod, lds = U.alive(at).map(m => m.prof.Ld).filter(v => v != null), ok = lds.some(l => roll >= l);
      await game.notify(`${eff.stratagem}: ${at.name} hace un test de Liderazgo${mod ? ' con −1' : ''}: ${roll} → ${ok ? 'superado' : 'fallado; solo impacta con 6 sin modificar contra ' + u.name}.`, p);
      if (!ok) { (at.flags.hitOnly6Vs ||= new Set()).add(u); eff.undo.push(() => { if (at.flags.hitOnly6Vs) at.flags.hitOnly6Vs.delete(u); }); } continue; }
    if (op.k === 'mm.cfg') continue;
    if (op.k === 'mm.sel') {   // Imperious Advance / Ceramite Bulwark / Moulded Musculature: elige cualquier número de modelos; +A/+S/+AP en cuerpo a cuerpo y solo pueden atacar a unidades totalmente al otro lado de un Hatchway
      const cfg = eff.ops.find(o => o.k === 'mm.cfg') || {}, B = require('./boarding'); const models = U.alive(u);
      const picked = await game.ask('selectModelSubset', p, { models, reason: eff.stratagem }, () => models); const sel = (picked || []).filter(m => models.includes(m));
      if (!sel.length) { await game.notify(`${eff.stratagem}: no se ha seleccionado ningún modelo.`, p); continue; }
      const ops2 = []; for (const m of sel) { if (cfg.a) ops2.push({ k: 'wep.A', scope: 'melee', n: cfg.a, onlyModel: m }); if (cfg.s) ops2.push({ k: 'atk.mod', scope: 'melee', stat: 's', n: cfg.s, cond: { fn: (g, a, mm) => mm === m } }); if (cfg.ap) ops2.push({ k: 'atk.mod', scope: 'melee', stat: 'ap', n: cfg.ap, cond: { fn: (g, a, mm) => mm === m } }); }
      const e2 = { ops: ops2, target: u, player: p, stratagem: eff.stratagem, undo: [], duration: 'phase', turn: game.turn, round: game.round, phase: game.phase }; (game.activeEffects ||= []).push(e2); applyOps(game, e2);
      const S = (game.baMustOpp ||= new Set()); sel.forEach(m => S.add(m)); eff.undo.push(() => { sel.forEach(m => S.delete(m)); });
      await game.notify(`${eff.stratagem}: ${sel.length} modelo(s) de ${u.name} mejoran sus armas cuerpo a cuerpo y solo pueden atacar a unidades totalmente al otro lado de un Hatchway.`, p); continue; }
    if (op.k === 'hatch.force') {   // Overcharged Breach (Space Marines) / D-Strike: abre un Hatchway cerrado visible y a alcance; no puede cerrarse en el resto de la batalla
      const B = require('./boarding'), sc = game.scenario; const rng = op.range;
      const cands = ((sc && sc.hatchways) || []).filter(h => !h.open && B.hatchVisibleTo(u, h, sc) && (op.weapons ? U.alive(u).some(m => (m.weapons || []).some(w => w.type !== 'melee' && typeof w.range === 'number' && B.dist(m, h) <= w.range + 1e-9)) : U.alive(u).some(m => B.dist(m, h) <= rng + 1e-9)));
      if (!cands.length) { await game.notify(`${eff.stratagem}: no hay ningún Hatchway cerrado visible y a alcance.`, p); continue; }
      let h = cands[0]; if (cands.length > 1) { const names = cands.map((x, i) => 'Hatchway ' + (x.id ?? i)), c = await game.ask('selectAbilityMode', p, { options: names, reason: eff.stratagem }, () => names[0]); h = cands[Math.max(0, names.indexOf(c))]; }
      h.noClose = true; eff.hatch = h; await game.openHatch(h, p, u); continue; }
    if (op.k === 'hatch.noClose') { const h = cx && cx.hatchway; if (h) { h.noClose = true; await game.notify(`${eff.stratagem}: el Hatchway ${h.id || ''} no podrá cerrarse el resto de la batalla.`, p); } continue; }
    if (op.k === 'hatch.openNear') {   // Psychic Ingress: abre todos los Hatchways a ≤3" de tu modelo (ignorando Walls y Hatchways cerrados al medir)
      const B = require('./boarding'), sc = game.scenario; const near = ((sc && sc.hatchways) || []).filter(h => !h.open && U.alive(u).some(m => B.dist(m, h) <= 3 + 1e-9)); if (!near.length) { await game.notify(`${eff.stratagem}: no hay Hatchways cerrados a ≤3".`, p); continue; }
      for (const h of near) await game.openHatch(h, p, u); continue; }
    if (op.k === 'gd.bs') {   // Grotesque Demise: una unidad enemiga a la que esta unidad ha destruido modelos con esos ataques hace un test de battle-shock
      const key = game.turn + ':' + game.phase, pool = game.units.filter(e => e.owner !== p && e.location === 'battlefield' && U.alive(e).length && e.models.some(m => m.destroyed && m.killedAt === key && m.killedByAtk && m.killedByAtk.attackerUnit === u));
      if (!pool.length) { await game.notify(`${eff.stratagem}: ${u.name} no ha destruido modelos enemigos con esos ataques.`, p); continue; }
      const c = pool.length > 1 ? await game.ask('selectEnemyUnit', p, { units: pool, options: pool, reason: eff.stratagem }, () => pool[0]) : pool[0], tg = pool.includes(c) ? c : pool[0];
      sel = tg; eff.selected = tg; continue; }
    if (op.k === 'tt.secure') {   // Talon-Tip Swarm: tras el movimiento, si la unidad está al alcance de un marcador y no hay unidades enemigas a su alcance, queda Secured por tu ejército
      const sc = game.scenario, T2 = require('./terrain'); if (!U.alive(u).length) continue; if (game.updateObjectives) game.updateObjectives();
      const obs = ((sc && sc.objectives) || []).filter(o => U.alive(u).some(m => T2.inRange(m, o, sc)) && !game.units.some(e => e.owner !== p && e.location === 'battlefield' && U.alive(e).some(m => T2.inRange(m, o, sc))));
      for (const ob of obs) { ob.secured = p; await game.notify(`${eff.stratagem}: ${ob.name || ob.id || 'el marcador'} queda Secured por tu ejército.`, p); } continue; }
    if (op.k === 'ee.arm') {   // Enhanced Efficiency: al ser seleccionada para un movimiento Normal o de Avance, puede intentar operar un Hatchway a ≤1" al inicio o al final de ese movimiento (una vez por turno)
      let on = true, pendEnd = false; const sc = game.scenario;
      const attempt = async () => {
        const used = (game._hatchUsed ||= {}), key = game.round + ':' + game.turn; if (used._k !== key) { for (const k of Object.keys(used)) delete used[k]; used._k = key; }
        if (used[u.id] || !U.alive(u).length || game.engaged(u)) { await game.notify(`${eff.stratagem}: ${u.name} no puede intentar operar un Hatchway (ya lo ha intentado este turno o está en Engagement Range).`, p); return; }
        const hs2 = ((sc && sc.hatchways) || []).filter(h => !(game.baHatchError && game.baHatchError(h, u, p)) && U.alive(u).some(m => require('./boarding').dist(m, h) <= 1 + 1e-9)); if (!hs2.length) { await game.notify(`${eff.stratagem}: no hay Hatchways a ≤1" de ${u.name}.`, p); return; }
        let h = hs2[0]; if (hs2.length > 1) { const names = hs2.map((x, i) => 'Hatchway ' + (x.id ?? i)), c = await game.ask('selectAbilityMode', p, { options: names, reason: eff.stratagem }, () => names[0]); h = hs2[Math.max(0, names.indexOf(c))]; }
        used[u.id] = 1; await game.operateHatchway(u, p, h); };
      game.on('unitSelectedToMove', async (g, mu, type, mp) => { if (!on || mu !== u || !['normal', 'advance'].includes(type)) return; const c = await g.ask('selectAbilityMode', p, { options: ['No intentar', 'Intentar operar un Hatchway al inicio del movimiento', 'Intentar operar un Hatchway al final del movimiento'], reason: eff.stratagem }, () => 'No intentar');
        if (String(c).includes('inicio')) await attempt(); else if (String(c).includes('final')) pendEnd = true; });
      (game.baAfterMoveFns ||= []).push(async (g, mu, mp, type) => { if (on && pendEnd && mu === u) { pendEnd = false; await attempt(); } });
      eff.undo.push(() => { on = false; }); await game.notify(`${eff.stratagem}: ${u.name} podrá intentar operar un Hatchway al inicio o al final de cada movimiento Normal o de Avance de esta fase.`, p); continue; }
    if (op.k === 'cb.arm') {   // Costly Blessing: al final de la fase sufre D3 heridas mortales
      let done = false; const h = async g => { if (done) return; done = true; g.off && g.off('endOfPhase', h); if (!U.alive(u).length) return; const d = g.dice.d3(); await g.notify(`${eff.stratagem}: ${u.name} sufre D3 = ${d} herida(s) mortal(es) al final de la fase.`, p); await require('./attack').mortalWoundsA(g.ctx(), u, d); await g.flushDestroyed(); };
      game.on('endOfPhase', h); await game.notify(`${eff.stratagem}: ${u.name} sufrirá D3 heridas mortales al final de la fase.`, p); continue; }
    if (op.k === 'ip.test') {   // Infernal Patrons: la unidad enemiga hace un test de Liderazgo; si falla, ese uso de la estratagema no tiene efecto y no puede volver a usarse esta fase
      const e = cx.enemyUnit, def = cx.stratDef; if (!e || !def) continue; const roll = game.dice.twoD6(), lds = U.alive(e).map(m => m.prof.Ld).filter(v => v != null), ok = lds.some(l => roll >= l);
      await game.notify(`${eff.stratagem}: ${e.name} hace un test de Liderazgo: ${roll} → ${ok ? 'superado' : 'fallado; el uso de ' + def.name + ' no tiene efecto'}.`, p);
      if (!ok) { cx.stratCancel = true; (game._stratBlock ||= []).push({ player: cx.stratUser, name: def.name, key: game.turn + ':' + game.phase }); } continue; }
    if (op.k === 'vis.own') {   // «models in your unit can ignore other models in their unit for the purposes of determining visibility»
      const f = (A, c) => !!A.unit && A.unit === u && c.unit === u && c !== A; (game.baIgnoreVisFns ||= []).push(f);
      eff.undo.push(() => { game.baIgnoreVisFns = (game.baIgnoreVisFns || []).filter(x => x !== f); }); await game.notify(`${eff.stratagem}: ${u.name} ignora a los demás modelos de su unidad para determinar la visibilidad hasta el final de la fase.`, p); continue; }
    if (op.k === 'fight.out6') {   // Cornered and Krumped: lucha como en la fase de Combate, solo contra la unidad enemiga elegida y solo impacta con 6 sin modificar
      const foe = eff.ctx && eff.ctx.mover; if (!foe || !U.alive(foe).length || !U.alive(u).length) continue;
      const prevOnly = u.flags.fightOnly; u.flags.fightOnly = foe; (u.flags.hitOnly6Vs ||= new Set()).add(foe);
      await game.notify(`${eff.stratagem}: ${u.name} lucha contra ${foe.name} (solo impacta con 6 sin modificar).`, p);
      try { await game.fight(u, p, {}); } finally { u.flags.fightOnly = prevOnly; u.flags.hitOnly6Vs.delete(foe); }
      await game.flushDestroyed(); continue; }
    if (op.k === 'unit.flagPhase') { u.flags[op.flag] = { tag: game.turn + ':' + game.phase }; eff.undo.push(() => { delete u.flags[op.flag]; }); continue; }
    if (op.k === 'obj.secureStartPhase') {   // «Select one objective marker that your unit or the destroyed unit was within range of at the start of the phase. That objective marker is Secured by your army.»
      const snap = game._baObjSnap || new Map(), dead = eff.ctx && eff.ctx.dead; const objs = [...new Set([...(snap.get(u.id) || []), ...(dead ? (snap.get(dead.id) || []) : [])])];
      if (!objs.length) { await game.notify(`${eff.stratagem}: ni ${u.name} ni la unidad destruida estaban al alcance de un objetivo al inicio de la fase; sin efecto.`, p); continue; }
      const o = objs.length > 1 ? await game.ask('selectObjective', p, { unit: u, options: objs }, () => objs[0]) : objs[0]; const ob = objs.includes(o) ? o : objs[0];
      ob.secured = p; await game.notify(`${eff.stratagem}: ${ob.name || 'el objetivo'} queda Secured por tu ejército.`, p); continue; }
    if (op.k === 'obj.unsecure') {   // Empyric Desecration: objetivo Secured por el oponente a ≤6" y visible para el modelo; D6 2+ → deja de estar Secured
      const T = require('./terrain'), env = game.env ? game.env() : null, G0 = require('./geom');
      const objs = (game.scenario.objectives || []).filter(o => o.secured === 1 - p && U.alive(u).some(m => G0.hdist(m, { x: o.x, y: o.y, r: 0 }) <= op.dist + 1e-9 && T.visible(m, { x: o.x, y: o.y, z: 0, h: 0, r: 0.8, len: 0, keywords: [] }, env)));
      if (!objs.length) { await game.notify(`${eff.stratagem}: no hay objetivo Secured por el oponente a ≤${op.dist}" y visible; sin efecto.`, p); continue; }
      const c = objs.length > 1 ? await game.ask('selectObjective', p, { unit: u, options: objs }, () => objs[0]) : objs[0]; const ob = objs.includes(c) ? c : objs[0];
      const r = game.dice.d6(); await game.notify(`${eff.stratagem}: D6 = ${r}${r >= op.need ? ' → el objetivo deja de estar Secured por el oponente' : ' → sin efecto'}.`, p); if (r >= op.need) ob.secured = null; continue; }
    if (op.k === 'obj.hold') {   // Infestation / Horrifying Form: el objetivo sigue Secured (y bajo control) hasta el final de tu próximo turno
      const ob = eff.ctx && eff.ctx.obj; if (!ob || ob.secured !== p) continue;
      if (op.roll) { const r = game.dice.d6(); await game.notify(`${eff.stratagem}: D6 = ${r}${r >= op.roll ? ' → el objetivo seguirá Secured y bajo tu control' : ' → sin efecto'}.`, p); if (r < op.roll) continue; }
      const exp = game.active === p ? game.turn + 2 : game.turn + 1, T = require('./terrain'), G0 = require('./geom');
      ob.secureHold = { owner: p, valid: o2 => game.turn <= exp && (!op.kw || game.units.some(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && !x.battleShocked && U.unitKeywords(x).has(op.kw) && U.alive(x).some(m => T.inRange(m, o2, game.scenario)))) };
      await game.notify(`${eff.stratagem}: el objetivo sigue Secured por tu ejército hasta el final de tu próximo turno.`, p); continue; }
    if (op.k === 'dp.malign') {   // Malign Will: Dark Pacts −1 al resultado; si se supera, objetivo a ≤6" sin enemigos (no Battle-shocked) al alcance queda Secured
      u.flags.baMalign = game.turn + ':' + game.phase; eff.undo.push(() => { delete u.flags.baMalign; });
      if (!game._baMalignReg) { game._baMalignReg = true;
        (game.pactInvokeFns ||= []).push(async x => (x.flags.baMalign === game.turn + ':' + game.phase) ? { ldMod: -1 } : null);
        game.on('darkPactMade', async (g, x) => { if (x.flags.baMalign !== g.turn + ':' + g.phase || !x.flags.pactOk) return; const T = require('./terrain'), G0 = require('./geom'), pp = x.owner;
          const objs = (g.scenario.objectives || []).filter(o => U.alive(x).some(m => G0.hdist(m, { x: o.x, y: o.y, r: 0 }) <= 6 + 1e-9)); if (!objs.length) { await g.notify('Malign Will: no hay objetivo a ≤6".', pp); return; }
          const c = objs.length > 1 ? await g.ask('selectObjective', pp, { unit: x, options: objs }, () => objs[0]) : objs[0]; const ob = objs.includes(c) ? c : objs[0];
          const enemyIn = g.enemies(pp).some(en => en.location === 'battlefield' && !en.battleShocked && U.alive(en).some(m => T.inRange(m, ob, g.scenario)));
          if (enemyIn) await g.notify('Malign Will: hay unidades enemigas (no Battle-shocked) al alcance del objetivo; no queda Secured.', pp); else { ob.secured = pp; await g.notify(`Malign Will: ${ob.name || 'el objetivo'} queda Secured por tu ejército.`, pp); } }); }
      await game.notify(`${eff.stratagem}: los tests de Dark Pacts de ${u.name} restan 1 hasta el final de la fase.`, p); continue; }
    if (op.k === 'obj.sanctic') {   // Sanctic Circle: objetivo a ≤9" y visible; sin enemigos (no Battle-shocked) al alcance → test de Liderazgo (−1 si Secured por el oponente); superado → Secured por tu ejército
      const T = require('./terrain'), G0 = require('./geom'), env = game.env ? game.env() : null;
      const objs = (game.scenario.objectives || []).filter(o => U.alive(u).some(m => G0.hdist(m, { x: o.x, y: o.y, r: 0 }) <= op.dist + 1e-9 && T.visible(m, { x: o.x, y: o.y, z: 0, h: 0, r: 0.8, len: 0, keywords: [] }, env)));
      if (!objs.length) { await game.notify(`${eff.stratagem}: no hay objetivo a ≤${op.dist}" y visible; sin efecto.`, p); continue; }
      const c = objs.length > 1 ? await game.ask('selectObjective', p, { unit: u, options: objs }, () => objs[0]) : objs[0]; const ob = objs.includes(c) ? c : objs[0];
      if (game.enemies(p).some(en => en.location === 'battlefield' && U.alive(en).some(m => !m.battleShocked && !en.battleShocked && T.inRange(m, ob, game.scenario)))) { await game.notify(`${eff.stratagem}: hay modelos enemigos (no Battle-shocked) al alcance del objetivo; sin efecto.`, p); continue; }
      const mod = ob.secured === 1 - p ? -1 : 0, d = game.dice.twoD6() + mod, r = U.leadershipRoll(u, { twoD6: () => d });
      await game.notify(`${eff.stratagem}: test de Liderazgo de ${u.name}${mod ? ' (−1)' : ''}: ${r.roll} → ${r.success ? 'superado; el objetivo queda Secured por tu ejército' : 'fallado'}.`, p);
      if (r.success) ob.secured = p; continue; }
    if (op.k === 'ba.breachClear') {   // Breach and Clear: modelo al otro lado del Hatchway respecto al lado con el que empezó el turno → +1 impactar y +1 herir
      const hh = eff.ctx && eff.ctx.hatchway; if (!hh) continue;
      const fn = (g, tg, m) => { const s0 = g._baTurnPos && g._baTurnPos.get(m.id); if (!s0 || !g.baHatchSide) return false; const a = g.baHatchSide(s0, hh), b = g.baHatchSide(m, hh); return a !== 0 && b !== 0 && a !== b; };
      const child = { target: u, player: p, turn: game.turn, round: game.round, phase: game.phase, stratagem: eff.stratagem + ' (lado opuesto)', ops: [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1, cond: { baFn: fn } }, { k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, cond: { baFn: fn } }], duration: 'turn', undo: [] };
      (game.activeEffects ||= []).push(child); applyOps(game, child); await game.notify(`${eff.stratagem}: los modelos de ${u.name} que estén al otro lado del Hatchway respecto a su lado al inicio del turno suman +1 a impactar y a herir.`, p); continue; }
    if (op.k === 'hatch.slaughter') {   // Unstoppable Slaughterers: Hatchway cerrado a ≤1" cuenta como abierto solo para esta unidad (enganche / selección de objetivos de combate) hasta el final de la fase
      const hs0 = (game.hatchesNear ? game.hatchesNear(u, 1) : []).filter(x => !x.open); if (!hs0.length) { await game.notify(`${eff.stratagem}: no hay ningún Hatchway cerrado a ≤1" de ${u.name}; sin efecto.`, p); continue; }
      const names = hs0.map((x, i) => 'Hatchway ' + (x.id ?? i)); const c = hs0.length > 1 ? await game.ask('selectAbilityMode', p, { options: names, reason: 'Hatchway que cuenta como abierto' }, () => names[0]) : names[0]; const hh = hs0[Math.max(0, names.indexOf(c))];
      u.flags.baSlaughter = { h: hh, tag: game.turn + ':' + game.phase }; eff.undo.push(() => { delete u.flags.baSlaughter; });
      const sc = game.scenario; if (!sc._baSlaughterWrap) { sc._baSlaughterWrap = true; const prev = sc.baCross; const G0 = require('./geom');
        sc.baCross = (m, o, probe) => { if (prev && prev(m, o, probe)) return true; const s = m && m.unit && m.unit.flags && m.unit.flags.baSlaughter; if (!s || !o || probe) return false; return s.tag === game.turn + ':' + game.phase && !s.h.open && game.baOpposite(m, o, s.h) && G0.hdist(m, o) <= 2 + 1e-9; }; }
      await game.notify(`${eff.stratagem}: ${hh.name || names[0]} cuenta como abierto para ${u.name} (solo para esta unidad) hasta el final de la fase.`, p); continue; }
    if (op.k === 'sq.arm') {   // Squirming Masses: Deep Strike +6" de todo enemigo, dentro de Synapse Range del ejército
      const had = U.alive(u).map(m => [m, m.mods && m.mods.deepStrike]); for (const m of U.alive(u)) { m.mods = m.mods || {}; m.mods.deepStrike = true; }
      u.flags.ingressFocus = true; u.flags.ingressSquirm = true;
      eff.undo.push(() => { delete u.flags.ingressFocus; delete u.flags.ingressSquirm; for (const [m, v] of had) { if (!v) delete m.mods.deepStrike; } });
      await game.notify(`${eff.stratagem}: ${u.name} gana Deep Strike y podrá llegar a más de 6" horizontales de todas las unidades enemigas, dentro de Synapse Range del ejército, hasta el final de la fase.`, p); continue; }
    if (op.k === 'fs.arm') { u.flags.ingressFocus = true; eff.undo.push(() => { delete u.flags.ingressFocus; }); await game.notify(`${eff.stratagem}: ${u.name} podrá llegar por Deep Strike a más de 6" horizontales de todos los modelos enemigos hasta el final de la fase.`, p); continue; }
    if (op.k === 'ds.stun') {   // D-Strike: cada unidad enemiga a ≤3" del Hatchway y totalmente al otro lado queda «stunned» (−1 a impactar) hasta el inicio de tu próxima fase de disparo
      const h = eff.hatch || cx.hatchway, B = require('./boarding'); if (!h) continue;
      const foes = game.units.filter(e => e.owner !== p && e.location === 'battlefield' && U.alive(e).length && U.alive(e).some(m => B.dist(m, h) <= 3 + 1e-9) && U.alive(e).every(m => U.alive(u).some(o => B.opposite(o, m, h))));
      for (const e of foes) { const child = { target: e, player: p, turn: game.turn, round: game.round, phase: game.phase, stratagem: eff.stratagem, ops: [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: -1 }], duration: op.until === 'move' ? 'nextMovement' : 'nextShoot', undo: [], text: 'Stunned: −1 a impactar' }; (game.activeEffects ||= []).push(child); applyOps(game, child); }
      await game.notify(`${eff.stratagem}: ${foes.length ? foes.map(e => e.name).join(', ') + ' queda(n) stunned (−1 a impactar) hasta el inicio de tu próxima fase de disparo' : 'ninguna unidad enemiga queda stunned'}.`, p); continue; }
    if (op.k === 'sw.arm') {   // Ship's Watch: hasta dos unidades VOIDSMEN-AT-ARMS; Overwatch impacta con 5+ sin modificar, ignoran modelos propios para visibilidad al disparar Overwatch y, con un modelo CANID, 5+ sin modificar es Critical Hit
      const pool = game.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && x !== u && U.unitKeywords(x).has('VOIDSMEN-AT-ARMS') && !(x.flags && x.flags.overwatchedTurn === game.turn));
      const group = [u]; if (pool.length) { const c = await game.ask('selectFriendlyUnit', p, { units: pool, reason: `${eff.stratagem}: segunda unidad VOIDSMEN-AT-ARMS (opcional)` }, () => null); if (c && pool.includes(c)) group.push(c); }
      for (const g2 of group) {
        const old = g2.flags.baOwHit5; g2.flags.baOwHit5 = true; eff.undo.push(() => { if (old) g2.flags.baOwHit5 = old; else delete g2.flags.baOwHit5; });
        const f = (A, c) => !!A.unit && A.unit === g2 && c.unit === g2 && c !== A && game._owNow === g2; (game.baIgnoreVisFns ||= []).push(f); eff.undo.push(() => { game.baIgnoreVisFns = (game.baIgnoreVisFns || []).filter(x => x !== f); });
        if (U.alive(g2).some(m => U.modelKw(m).includes('CANID'))) { const child = { target: g2, player: p, turn: game.turn, round: game.round, phase: game.phase, stratagem: eff.stratagem, ops: [{ k: 'atk.crit', scope: 'all', what: 'hit', n: 5 }], duration: eff.duration, undo: [], text: 'Canid: 5+ sin modificar es Critical Hit' }; (game.activeEffects ||= []).push(child); applyOps(game, child); eff.undo.push(() => { child.undo.slice().reverse().forEach(x => x()); child.ended = true; }); } }
      await game.notify(`${eff.stratagem}: ${group.map(x => x.name).join(' y ')} impactan con 5+ sin modificar al disparar Overwatch hasta el final de la fase.`, p); continue; }
    if (op.k === 'vr.bs') {   // Vox-Amplified Roar: cada objetivo de esa carga hace un test de Battle-shock
      for (const t of (cx.targets || []).filter(x => U.alive(x).length)) { const r = U.battleShockRoll(t, game.dice, 0); await game.notify(`${eff.stratagem}: ${t.name} hace un test de Battle-shock: ${r.roll} → ${r.success ? 'superado' : 'fallado'}.`, p); if (!r.success) await game.trigger('battleShockFailed', t); } continue; }
    if (op.k === 'nv.close') {   // Nanoscarab Virus: puedes cerrar cada Hatchway abierto a ≤3" de tu unidad
      const B = require('./boarding'), sc = game.scenario; const hs2 = ((sc && sc.hatchways) || []).filter(h => h.open && U.alive(u).some(m => B.dist(m, h) <= 3 + 1e-9));
      if (!hs2.length) { await game.notify(`${eff.stratagem}: no hay Hatchways abiertos a ≤3".`, p); continue; }
      for (const h of hs2) { const nm = 'Hatchway ' + (h.id ?? ''), c = await game.ask('selectAbilityMode', p, { options: ['No cerrar', 'Cerrar ' + nm], reason: eff.stratagem }, () => 'Cerrar ' + nm); if (String(c).startsWith('Cerrar')) await game.closeHatch(h, p); } continue; }
    if (op.k === 'vis.enemy') {   // Phantasmic Munitions: los modelos de tu unidad ignoran los modelos enemigos para determinar la visibilidad
      const f = (A, c) => !!A.unit && A.unit === u && !!c.unit && c.unit.owner !== u.owner; (game.baIgnoreVisFns ||= []).push(f);
      eff.undo.push(() => { game.baIgnoreVisFns = (game.baIgnoreVisFns || []).filter(x => x !== f); }); await game.notify(`${eff.stratagem}: ${u.name} ignora los modelos enemigos para determinar la visibilidad hasta el final de la fase.`, p); continue; }
    if (op.k === 'iv.arm') { u.flags.baPileVisAll = true; eff.undo.push(() => { delete u.flags.baPileVisAll; }); await game.notify(`${eff.stratagem}: los modelos de ${u.name} ignoran Walls y otros modelos para saber qué enemigos son visibles en Pile-in y Consolidación hasta el final de la fase.`, p); continue; }
    if (op.k === 'ss.arm') { u.flags.baSerpent = true; eff.undo.push(() => { delete u.flags.baSerpent; }); await game.notify(`${eff.stratagem}: ${u.name} consolidará hasta D3+3" y podrá hacerlo en cualquier dirección si no puede acabar enganchada con enemigos visibles, hasta el final de la fase.`, p); continue; }
    if (op.k === 'noob.arm') {   // No Obstacle: puede declarar una carga contra unidades no visibles totalmente al otro lado del Hatchway que abrió este turno
      const oh = u.flags.baOpenedHatch; if (!oh || oh.turn !== game.turn) { await game.notify(`${eff.stratagem}: ${u.name} no ha abierto ningún Hatchway este turno.`, p); continue; }
      const B = require('./boarding'), prev = u.flags.baHuntFn; u.flags.baHuntFn = e2 => (prev ? prev(e2) : false) || (U.alive(e2).length > 0 && U.alive(e2).every(t => U.alive(u).every(m => B.opposite(m, t, oh.h))));
      eff.undo.push(() => { u.flags.baHuntFn = prev; }); await game.notify(`${eff.stratagem}: ${u.name} puede declarar cargas contra unidades no visibles que estén totalmente al otro lado del Hatchway.`, p); continue; }
    if (op.k === 'bastion.select') { const pool = game.units.filter(x => x !== u && x.owner === p && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('CELESTIAN SACRESANTS') && !x.battleShocked && game.unitDist(u, x) <= 6 + 1e-9); eff.bastion = null;
      if (!pool.length) { await game.notify(`${eff.stratagem}: no hay otra unidad CELESTIAN SACRESANTS elegible a ≤6".`, p); continue; }
      const c = await game.ask('selectFriendlyUnit', p, { units: pool, reason: eff.stratagem }, () => pool[0]); eff.bastion = pool.includes(c) ? c : pool[0]; continue; }
    if (op.k === 'bastion.apply') { const x = eff.bastion; if (!x) continue; const ef = { ctx: eff.ctx, stratagem: eff.stratagem, player: p, target: x, round: game.round, turn: game.turn, phase: game.phase, ops: [{ k: 'def.mod', stat: 'to hit', n: -1 }], duration: eff.duration || 'phase', undo: [] }; (game.activeEffects ||= []).push(ef); applyOps(game, ef); await game.notify(`${eff.stratagem}: ${x.name} también resta 1 a los impactos que recibe hasta el final de la fase.`, p); continue; }
    if (op.k === 'rb.watch') { u.flags.rbWatch = { phase: game.turn + ':' + game.phase, ef: eff.stratagem }; eff.undo.push(() => { delete u.flags.rbWatch; });
      if (!game._rbHook) { game._rbHook = true; game.on('unitAttacksDone', async (g, su) => { const w = su.flags.rbWatch; if (!w || w.phase !== g.turn + ':' + g.phase) return;
        const dead = g.enemies(su.owner).flatMap(e => e.models.filter(m => m.destroyed && m.killedByAtk && m.killedByAtk.attackerUnit === su && m.killedByAtk.melee && !m.rbDone && U.alive(e).length).map(m => ({ m, e })));
        if (!dead.length) return; dead.forEach(d => { d.m.rbDone = true; }); const units = [...new Set(dead.map(d => d.e))]; let tgt = units[0];
        if (units.length > 1) { const c = await g.ask('selectEnemyUnit', su.owner, { units, reason: w.ef }, () => units[0]); tgt = units.includes(c) ? c : units[0]; }
        const r = U.battleShockRoll(tgt, { twoD6: () => g.dice.twoD6() }); await g.notify(`${w.ef}: ${tgt.name} hace un test de battle-shock: ${r.roll} → ${r.success ? 'superado' : 'fallado'}.`, su.owner); if (!r.success) { tgt.battleShocked = true; await g.trigger('battleShockFailed', tgt); } }); }
      await game.notify(`${eff.stratagem}: si las armas cuerpo a cuerpo de ${u.name} destruyen modelos esta fase, una de esas unidades hará un test de battle-shock.`, p); continue; }
    if (op.k === 'canticles.select') { const pool = game.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && x.battleShocked && U.unitKeywords(x).has('ADEPTA SORORITAS') && game.unitDist(u, x) <= 6 + 1e-9); eff.canticle = null;
      if (!pool.length) { await game.notify(`${eff.stratagem}: no hay ninguna unidad ADEPTA SORORITAS en battle-shock a ≤6".`, p); eff.noUnshock = true; continue; }
      const c = pool.length > 1 ? await game.ask('selectFriendlyUnit', p, { units: pool, reason: eff.stratagem }, () => pool[0]) : pool[0]; eff.canticle = pool.includes(c) ? c : pool[0]; continue; }
    if (op.k === 'he.select') { const G2 = require('./geom'); const src = game.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('ADEPTA SORORITAS') && U.unitKeywords(x).has('INFANTRY') && U.unitKeywords(x).has('FLY'));
      const foes = game.enemies(p).filter(e => e.location === 'battlefield' && U.alive(e).length && src.some(x => U.alive(x).some(m => U.alive(e).some(o => G2.hdist(m, o) <= 9 + 1e-9 && require('./terrain').visible(m, o, game.env())))));
      if (!foes.length) { await game.notify(`${eff.stratagem}: no hay unidad enemiga visible y a ≤9" de una unidad ADEPTA SORORITAS INFANTRY FLY.`, p); continue; }
      const c = await game.ask('selectEnemyUnit', p, { units: foes, reason: eff.stratagem }, () => foes[0]); sel = foes.includes(c) ? c : foes[0]; eff.selected = sel; continue; }
    if (op.k === 'divine.int') { const mdl = eff.ctx && eff.ctx.model; const pl = game.players[p]; const pool = pl.miracle || [];
      if (!mdl || !pool.length || /saint celestine/i.test(String(mdl.name || (mdl.unit && mdl.unit.name) || '')) || (mdl.flags && mdl.flags.divineInt)) { await game.notify(`${eff.stratagem}: no se puede usar (sin dados de milagro, Saint Celestine o ya usada con ese personaje).`, p); eff.undo.slice().reverse().forEach(f => f()); eff.ended = true; return; }
      let n = await game.ask('spendResource', p, { name: 'Miracle dice', min: 1, max: Math.min(3, pool.length), stratagem: eff.stratagem }, () => 1); n = Math.max(1, Math.min(+n || 1, Math.min(3, pool.length)));
      for (let k = 0; k < n; k++) { const idx = await game.ask('actOfFaith', p, { kind: 'discard', unit: u, pool: pool.slice(), options: pool.map((v, i) => i), groupSize: 1 }, () => pool.indexOf(Math.min(...pool))); const j = (idx !== null && idx !== undefined && pool[idx] !== undefined) ? idx : pool.indexOf(Math.min(...pool)); pool.splice(j, 1); }
      const d3 = game.dice.d3(); const w = d3 + n; (mdl.flags ||= {}).divineInt = true; await game.notify(`${eff.stratagem}: descartas ${n} dado(s) de milagro; D3 = ${d3} + ${n} → volverá con ${Math.min(w, mdl.prof.W)} herida(s) al final de la fase.`, p);
      (game.endPhaseGains ||= []).push({ revive: mdl, unit: mdl.unit || u, player: p, name: eff.stratagem, wounds: w }); continue; }
    if (op.k === 'tw.watch') { u.flags.twWatch = { eff, phase: game.turn + ':' + game.phase, done: false };
      if (!game._twHook) { game._twHook = true; const fin = async (g, su) => { const w = su.flags.twWatch; if (!w || w.done || w.phase !== g.turn + ':' + g.phase) return; w.done = true; const hit = [...(su.flags.hitUnits || [])].filter(t => t.owner !== su.owner && U.alive(t).length); if (!hit.length) return;
          const c = hit.length > 1 ? await g.ask('selectEnemyUnit', su.owner, { units: hit, reason: w.eff.stratagem }, () => hit[0]) : hit[0]; const en = hit.includes(c) ? c : hit[0];
          for (const x of g.units.filter(y => y.owner === su.owner && U.unitKeywords(y).has('KROOT'))) { const ef = { ctx: w.eff.ctx, stratagem: w.eff.stratagem, player: su.owner, target: x, round: g.round, turn: g.turn, phase: g.phase, ops: [{ k: 'atk.mod', scope: 'all', stat: 'ap', n: 1, onlySel: true, cond: { fn: (g2, att) => !att.battleShocked } }], duration: 'phase', selected: en, undo: [] }; (g.activeEffects ||= []).push(ef); applyOps(g, ef); }
          await g.notify(`${w.eff.stratagem}: los ataques de las unidades KROOT contra ${en.name} mejoran su AP en 1 hasta el final de la fase (salvo unidades en battle-shock).`, su.owner); };
        game.on('afterShooting', fin); game.on('afterFight', fin); }
      await game.notify(`${eff.stratagem}: cuando ${u.name} resuelva sus ataques elegirás una unidad enemiga impactada.`, p); continue; }
    if (op.k === 'tw.apply') continue;
    if (op.k === 'tb.apply') { const G2 = require('./geom'); const foes = game.enemies(p).filter(e => e.location === 'battlefield' && U.alive(e).length && game.unitDist(u, e) <= 9 + 1e-9 && U.alive(u).some(m => U.alive(e).some(o => require('./terrain').visible(m, o, game.env()))));
      if (!foes.length) { await game.notify(`${eff.stratagem}: no hay unidad enemiga visible a ≤9".`, p); continue; }
      const c = await game.ask('selectEnemyUnit', p, { units: foes, reason: eff.stratagem }, () => foes[0]); const en = foes.includes(c) ? c : foes[0]; const r = game.dice.d6();
      if (r >= 2) { const child = { target: en, player: p, turn: game.turn, round: game.round, phase: game.phase, stratagem: eff.stratagem, ops: [{ k: 'unit.flag', flag: 'moveHalf', val: true }, { k: 'unit.flag', flag: 'halveRolls', val: true }], duration: 'nextShoot', undo: [], text: 'Move y Advance/Charge a la mitad' }; (game.activeEffects ||= []).push(child); applyOps(game, child); }
      await game.notify(`${eff.stratagem}: tirada ${r} → ${r >= 2 ? en.name + ' tiene la mitad de Move y de sus tiradas de Advance y Charge hasta el inicio de tu próxima fase de disparo' : 'sin efecto'}.`, p); continue; }
    if (op.k === 'fl.shoot') { const at = eff.ctx && eff.ctx.attacker; if (!at || !U.alive(at).length) continue; u.flags.hitMinN = op.min; try { await runShootNow(game, { unit: u, player: p, onlyTarget: at, name: eff.stratagem }); } finally { delete u.flags.hitMinN; } continue; }
    if (op.k === 'opb.extra') { const o = eff.ctx && eff.ctx.opb; if (o) { game.opbGrantExtra(o.key); await game.notify(`${eff.stratagem}: ${u.name} podrá usar «${o.name}» una vez más (no en esta fase).`, p); } else await game.notify(`${eff.stratagem}: no se pudo determinar la habilidad; aplícalo manualmente.`, p); continue; }
    if (op.k === 'move' && op.revive) {   // Machine Wrath: Normal o Fall Back de la unidad recién destruida (sus modelos siguen en el campo hasta resolver Deadly Demise)
      const opts = ['Normal', 'Fall Back']; const c = await game.ask('chooseAbilityOption', p, { ability: 'Machine Wrath', options: opts }, () => opts[0]); const fb = c === 'Fall Back';
      const ms = u.models.filter(m => m.destroyed && m.pendingRemoval); ms.forEach(m => { m.destroyed = false; }); const f = game.tf(u), keep = { moved: f.moved, advanced: f.advanced, fellBack: f.fellBack };
      try { if (fb) await game.moveFallback(u, p); else await game.runMove(u, p, 'normal', { maxFor: m => m.prof.M, passMVEnemies: true, after: () => game.engagedNoAir && game.engagedNoAir(u).length ? 'Tras mover, la unidad debe estar sin enganchar' : null }); } finally { ms.forEach(m => { m.destroyed = true; }); Object.assign(f, keep); }
      await game.notify(`${u.name}: Machine Wrath — movimiento ${fb ? 'Fall Back' : 'Normal'} antes de resolver Deadly Demise.`, p); continue;
    }
    if (op.k === 'move' && op.deferShoot) { u.flags.afterShootMove = { op: { ...op, deferShoot: false }, stratagem: eff.stratagem, turn: game.turn }; await game.notify(`${u.name}: al terminar de disparar podrá hacer un movimiento normal de hasta ${op.dist}".`, p); continue; }
    if (op.k === 'move' && op.needStationary && !game.tf(u).stationary) { await game.notify(`${u.name}: no permaneció inmóvil en tu fase de movimiento; no puede hacer el movimiento.`, p); continue; }
    if (op.k === 'move') {
      eff._pos0 = U.alive(u).map(m => [m.x, m.y]);
      if (eff.ops.some(o2 => o2.k === 'noEmbarkIfDisembarked') && game.tf(u).disembarked) { u.flags.noEmbark = true; eff.undo.push(() => { delete u.flags.noEmbark; }); }
      let ds = op.dist; if (op.altIf && u.flags[op.altIf.flag]) ds = op.altIf.dist; { const up = eff.ops.find(o => o.k === 'move.upgradeIfSpent'); if (up && eff.spent > 0) ds = up.dist; } if (op.altDoctrine && (u.flags.doctrines || []).includes(op.altDoctrine.d)) ds = op.altDoctrine.dist; if (op.alt && op.alt.whollyNear) { const wn = op.alt.whollyNear, G0 = require('./geom'); const fr = game.units.filter(f => f !== u && f.owner === p && f.location === 'battlefield' && U.alive(f).length && U.unitKeywords(f).has(wn.kw)); if (fr.length && U.alive(u).every(m => fr.some(f => U.alive(f).some(o => G0.hdist(m, o) <= wn.d + 1e-9)))) ds = op.alt.dist; }
      if (op.alt && op.alt.kw) { const uk = U.unitKeywords(u); if (op.alt.kw.some(k => uk.has(k))) ds = op.alt.dist; } if (op.unengaged && game.engaged(u)) continue; if (op.engagedOnly && !game.engaged(u)) continue; const dist = ds === 'M' ? null : /D/.test(ds) ? game.dice.expr(ds) : +ds; const f = game.tf(u), keep = { moved: f.moved, advanced: f.advanced, fellBack: f.fellBack };
      let dist2 = dist; if (op.type === 'surge' && dist != null && /D/.test(ds) && ((eff.ops.some(o2 => o2.k === 'move.rrNotFav') && !(game.isFavoured && game.isFavoured(u))) || (eff.ops.some(o2 => o2.k === 'move.rrRiled') && u.flags.riledUp))) { if (await game.ask('rerollSurge', p, { unit: u, value: dist }, () => dist <= 3)) { dist2 = game.dice.expr(ds); await game.notify(`${u.name}: repite la distancia del movimiento de oleada: ${dist} → ${dist2}.`, p); } }
      game._noEndMoveAbil = /^reactive subroutines$/i.test(String(eff.stratagem || '')) ? u : null;   // FAQ v1.7: el movimiento de Reactive Subroutines NO activa Wraith Form
      if (op.type === 'surge') await game.surgeMove(u, p, dist2);
      else if (op.type === 'fallback' && dist == null) await game.moveFallback(u, p);
      else if (op.type === 'fallback') await game.runMove(u, p, 'fallback', { maxFor: m => dist, fly: () => false, passEnemy: () => false, passMVEnemies: true, after: () => game.engagedNoAir(u).length ? 'Tras mover, la unidad debe estar sin enganchar' : null }, { mode: 'normal', skies: false });
      else await game.runMove(u, p, 'normal', { maxFor: m => dist == null ? m.prof.M : dist, passMVEnemies: true, while: (op.hatchHop || (eff.ops.some(o3 => o3.k === 'move.hopMod') && game.phase === 'movement')) ? (saved => { const hw = eff.ctx && eff.ctx.hatchway; if (!hw) return null; const B9 = require('./boarding'); return U.alive(u).some(m => { const s0 = saved.get(m.id); return s0 && B9.side(m, hw) !== B9.side(s0, hw); }) ? null : 'Al menos un modelo debe acabar el movimiento al otro lado del Hatchway'; }) : eff.ops.some(o2 => o2.k === 'move.toObjective') ? objWhile(game, u, dist, eff.selObj) : op.towardSel ? towardWhile(game, u, dist, eff.selected || (eff.ctx && (eff.ctx.mover || eff.ctx.attacker || eff.ctx.enemy))) : undefined, after: () => { if (game.engagedNoAir && game.engagedNoAir(u).length) return 'Tras mover, la unidad debe estar sin enganchar'; if (op.endNear) { const G0 = require('./geom'), fr = game.units.filter(f => f !== u && f.owner === p && f.location === 'battlefield' && U.alive(f).length && U.unitKeywords(f).has(op.endNear.kw)); if (!U.alive(u).every(m => fr.some(f => U.alive(f).some(o => G0.hdist(m, o) <= op.endNear.d + 1e-9)))) return `Tras mover, todos los modelos deben estar a ${op.endNear.d}" o menos de una unidad amiga ${op.endNear.kw}`; } return null; } }, {});
      game._noEndMoveAbil = null;
      Object.assign(game.tf(u), keep);                                              // "that move does not prevent your unit from being eligible…"
      await game.notify(`${u.name}: movimiento ${op.type} de hasta ${dist == null ? 'su Move' : dist + '"'} resuelto.`, p);
    }
    if (op.k === 'reserves' && op.needDeepStrike && !U.unitHas(u, 'DEEP STRIKE') && !(u.flags.abils || []).includes('DEEP STRIKE')) { await game.notify(`${u.name}: no tiene Deep Strike; no puede ir a Reservas.`, p); continue; }
    if (op.k === 'cloneUnit') {
      const models = u.models.map(m => { const c = { ...m }; delete c.id; delete c.unit; return U.mkModel({ ...c, prof: { ...m.prof }, keywords: [...U.modelKw(m)], weapons: (m.weapons || []).map(w => ({ ...w, oneShotUsed: false })), mods: {}, wounds: undefined, destroyed: false, onBattlefield: false }); });
      const nu = U.mkUnit({ owner: u.owner, name: u.name, keywords: [...(u.keywords || [])], models, startingStrength: u.startingStrength, location: 'reserves', flags: {} });
      game.units.push(nu); await game.notify(`${u.name}: se añade una unidad idéntica a Reservas Estratégicas con su Starting Strength y todas sus heridas.`, p);
    }
    if (op.k === 'self.mortalExpr') { await game.notify(`${u.name}: va a sufrir ${op.dice} heridas mortales (automático).`, p); const n = game.dice.expr(op.dice); await game.notify(`${u.name}: sufre ${n} heridas mortales.`, p); await require('./attack').mortalWoundsA(game.ctx(), u, n); await game.flushDestroyed(); continue; }
    if (op.k === 'unit.unshockNear') { const T = require('./terrain'); const hit = game.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && x.battleShocked && U.unitKeywords(x).has(op.kw) && game.unitDist(u, x) <= op.range + 1e-9 && U.alive(x).some(xm => { try { return T.unitVisible(xm, u, game.env()); } catch (er) { return true; } })); for (const x of hit) x.battleShocked = false; await game.notify(hit.length ? `Unidades que dejan de estar en battle-shock: ${hit.map(x => x.name).join(', ')}.` : 'Ninguna unidad visible en battle-shock dentro del alcance.', p); continue; }
    if (op.k === 'army.revenge') {   // «hasta el final de la batalla, cada modelo [KW] de tu ejército que ataque a esa unidad enemiga…»
      const foe = eff.ctx && eff.ctx.attacker; if (!foe) { await game.notify('No se pudo determinar la unidad enemiga; aplica el efecto manualmente.', p); continue; }
      const only = x => ({ ...x, cond: { ...(x.cond || {}), fn: (g, att, model, tgt) => tgt === foe } });
      for (const x of game.units.filter(y => y.owner === p && y.location === 'battlefield' && U.alive(y).length && [].concat(op.kw).some(k => U.unitKeywords(y).has(k)) && !(op.exclKw && U.unitKeywords(y).has(op.exclKw)))) { const ef = { ctx: eff.ctx, stratagem: eff.stratagem, player: p, target: x, round: game.round, turn: game.turn, phase: game.phase, ops: op.ops.map(only), duration: 'battle', undo: [] }; (game.activeEffects ||= []).push(ef); applyOps(game, ef); }
      await game.notify(`${eff.stratagem}: las unidades ${op.kw} atacan con ventaja a ${foe.name} hasta el final de la batalla.`, p); continue; }
    if (op.k === 'noop') continue;
    if (op.k === 'unit.regen') { await regenerate(game, p, u, { fixed: op.harvFixed != null && U.unitKeywords(u).has('HARVESTER') ? op.harvFixed : undefined }); continue; }
    if (op.k === 'unit.regenNear') { const pool = game.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('TYRANIDS') && game.unitDist(u, x) <= op.range + 1e-9); if (!pool.length) continue; const q = pool.length === 1 ? pool[0] : await game.ask('selectFriendlyUnit', p, { units: pool, reason: 'Elige la unidad TYRANIDS que Regenera', optional: false }, () => pool[0]); await regenerate(game, p, q || pool[0]); continue; }
    if (op.k === 'unit.returnDead') { await returnDead(game, p, u, game.dice.expr(op.expr), { w1: !!op.w1 }); continue; }
    if (op.k === 'unit.healOrReturn') { const n = game.dice.expr(op.expr); const wnd = U.alive(u).some(m => m.wounds < m.prof.W), dead = u.models.some(m => m.destroyed && m.prof && m.prof.W === 1); const opts = []; if (wnd) opts.push(`Un modelo recupera hasta ${n} heridas`); if (dead) opts.push(`Devolver hasta ${n} modelos destruidos de 1 herida`); if (!opts.length) { await game.notify(`${u.name}: nada que recuperar.`, p); continue; } const c = opts.length === 1 ? opts[0] : await game.ask('chooseAbilityOption', p, { unit: u, ability: 'Replenishing Swarms', options: opts }, () => opts[0]); if (/recupera/.test(c || opts[0])) await regenHeal(game, p, u, n); else await returnDead(game, p, u, n, { w1: true, anyKw: true }); continue; }
    if (op.k === 'self.unshock') { const tg0 = eff.canticle || u; tg0.battleShocked = false; await game.notify(`${tg0.name} ya no está en battle-shock.`, p); continue; }
    if (op.k === 'rollMWKw') {
      const foes = game.enemies(p).filter(x => x.location === 'battlefield' && U.alive(x).length && game.engagedWith(u).includes(x));
      if (!foes.length) { await game.notify(`${eff.stratagem}: no hay unidad enemiga enganchada.`, p); continue; }
      const c = await game.ask('selectEnemyUnit', p, { units: foes, reason: eff.stratagem }, () => foes[0]); const t = foes.includes(c) ? c : foes[0];
      const uk = U.unitKeywords(u); const alt = op.alt.find(a => uk.has(a.kw)); const nd = alt ? alt.n : U.alive(u).filter(m => U.modelKw(m).includes(op.perModel) || uk.has(op.perModel) && !alt).length;
      await game.notify(`${eff.stratagem}: tiras ${nd} dado(s) contra ${t.name}; cada ${op.need}+ causa 1 herida mortal.`, p); const rolls = Array.from({ length: nd }, () => game.dice.d6()); const n = rolls.filter(r => r >= op.need).length;
      await game.notify(`${eff.stratagem}: ${rolls.join(',')} → ${n} heridas mortales a ${t.name}.`, p); if (n) { await require('./attack').mortalWoundsA(game.ctx(), t, n); await game.flushDestroyed(); } continue;
    }
    if (op.k === 'unit.noCharge') { game.tf(u).noCharge = true; continue; }
    if (op.k === 'ypWound') { const pl = game.players[p]; if (((pl.res || {}).YP || 0) >= 1) { const yes = await game.ask('useYpWound', p, { unit: u }, () => false); if (yes) { pl.res.YP -= 1; eff.ops.push({ k: 'atk.ignoreMods', scope: 'all', wound: true }); await game.notify(`${eff.stratagem}: gastas 1 YP; ${u.name} también puede ignorar modificadores a las tiradas para herir.`, p); } } continue; }
    if (op.k === 'rollMWFixed') {
      const G = require('./geom'), mdl = (eff.ctx && eff.ctx.model) || U.alive(u)[0] || u.models[0];
      const mm = op.whole ? U.alive(u) : [mdl];
      const foes = game.enemies(p).filter(x => x.location === 'battlefield' && U.alive(x).some(o => mm.some(q => q && G.within(q, o, 2, 5))) && (!op.kw || op.kw.some(k => U.unitKeywords(x).has(k))));
      if (!foes.length) { await game.notify(`${eff.stratagem}: no hay unidad enemiga a Engagement Range.`, p); continue; }
      const c = await game.ask('selectEnemyUnit', p, { units: foes, reason: eff.stratagem }, () => foes[0]); const t = foes.includes(c) ? c : foes[0];
      await game.notify(`${eff.stratagem}: tiras ${op.count} dado(s) contra ${t.name}; cada ${op.need}+ causa 1 herida mortal.`, p); const rolls = Array.from({ length: op.count }, () => game.dice.d6()); const n = rolls.filter(r => r >= op.need).length;
      await game.notify(`${eff.stratagem}: ${rolls.join(',')} → ${n} heridas mortales a ${t.name}.`, p); if (n) { await require('./attack').mortalWoundsA(game.ctx(), t, n); await game.flushDestroyed(); } continue;
    }
    if (op.k === 'eyeOfGods') {
      const cm = U.alive(u).filter(m => U.modelKw(m).includes('CHARACTER')); if (!cm.length) continue;
      const c = cm.length > 1 ? await game.ask('selectModel', p, { group: { models: cm } }, () => cm[0]) : cm[0]; const m = cm.includes(c) ? c : cm[0];
      const inc = v => typeof v === 'number' ? v + 1 : /^\d+$/.test(String(v)) ? String(+v + 1) : /^\d+\+$/.test(String(v)) ? v : (String(v) + '+1');
      m.prof = Object.assign({}, m.prof); if (m.prof.M != null) m.prof.M += 1; if (m.prof.T != null) m.prof.T += 1; if (m.prof.W != null) { m.prof.W += 1; m.wounds += 1; }
      m.weapons = (m.weapons || []).map(w => w.range === 'Melee' ? Object.assign({}, w, { A: inc(w.A), S: inc(w.S), D: inc(w.D) }) : w);
      await game.notify(`${eff.stratagem}: ${m.unit.name} (modelo CHARACTER) obtiene +1 a M, T, H, A, F y D de sus armas cuerpo a cuerpo hasta el final de la batalla.`, p); continue;
    }
    if (op.k === 'miracleOnKill') {
      const pl = game.players[p]; if (!pl.gainMiracle) continue; let killed = false, done = false;
      const h1 = async (g, mdl) => { if (!done && mdl && mdl.unit && mdl.unit.owner !== p && mdl.unit.lastAttackerUnit === u) killed = true; };
      const h2 = async (g, ph) => { if (done) return; done = true; if (killed) await pl.gainMiracle(eff.stratagem); };
      game.on('modelDestroyed', h1); game.on('endOfPhase', h2);
      eff.undo.push(() => { done = true; }); continue;
    }
    if (op.k === 'nearRrCharge') {
      let on = true; const had = new Set();
      game.on('beforeChargeRoll', async (g, cu, pl) => { if (!on || pl !== p || cu === u || !U.alive(u).length || !U.unitKeywords(cu).has(op.kw) || g.unitDist(cu, u) > op.within + 1e-9) return; if (!cu.flags.rrCharge) { cu.flags.rrCharge = true; had.add(cu); } });
      game.on('chargeMoveEnded', async (g, cu) => { if (had.has(cu)) { delete cu.flags.rrCharge; had.delete(cu); } });
      eff.undo.push(() => { on = false; for (const cu of had) delete cu.flags.rrCharge; had.clear(); }); continue;
    }
    if (op.k === 'sel.allPlagues') {
      const st = game.players[p].nurgle; if (!sel || !st) { await game.notify(`${eff.stratagem}: no hay unidad enemiga elegida.`, p); continue; }
      sel.flags.allPlagues = true; st.refresh && st.refresh(); eff.undo.push(() => { delete sel.flags.allPlagues; st.refresh && st.refresh(); });
      await game.notify(`${eff.stratagem}: ${sel.name} sufre el efecto de todas las Plagas.`, p); continue;
    }
    if (op.k === 'sel.mortalExpr' && op.ifBsFailed && !eff.bsFailed) { await game.notify(`${eff.stratagem}: el test de battle-shock se superó; sin heridas mortales.`, p); continue; }
    if (op.k === 'sel.mortalExpr') { if (!sel) { await game.notify(`${eff.stratagem}: no hay unidad enemiga seleccionada.`, p); continue; } await game.notify(`${eff.stratagem}: ${sel.name} va a sufrir ${op.dice} heridas mortales (automático).`, p); const n = game.dice.expr(op.dice); await game.notify(`${eff.stratagem}: ${sel.name} sufre ${n} heridas mortales.`, p); await require('./attack').mortalWoundsA(game.ctx(), sel, n); await game.flushDestroyed(); continue; }
    if (op.k === 'bsArea') {
      const T = require('./terrain'), env = game.env ? game.env() : null;
      const foes = game.enemies(p).filter(x => x.location === 'battlefield' && U.alive(x).length && (!op.engaged || game.engagedWith(u).includes(x)) && (op.within == null || game.unitDist(u, x) <= op.within) && (!op.vis || U.alive(u).some(m => U.alive(x).some(o => T.visible(m, o, env)))));
      if (!foes.length) { await game.notify(`${eff.stratagem}: no hay unidades enemigas afectadas.`, p); continue; }
      for (const t of foes) { await game.notify(`${eff.stratagem}: ${t.name} debe hacer un test de battle-shock (2D6${op.mod ? (op.mod > 0 ? '+' : '') + op.mod : ''}); necesita igualar o superar su Liderazgo.`, p); const roll = game.dice.twoD6() + op.mod; const lds = U.alive(t).map(m => m.prof.Ld).filter(x => x != null); const ok = lds.some(l => roll >= l); if (!ok) { t.battleShocked = true; await game.trigger('battleShockFailed', t); } await game.notify(`${t.name}: test de battle-shock ${roll} → ${ok ? 'superado' : 'fallado'}.`, p); }
      continue;
    }
    if (op.k === 'reanimate') { if (game.reanimate) await game.reanimate(u, p, { charBonus: op.charBonus, fixed: op.fixed }); continue; }
    if (op.k === 'selflessDemise') {
      const sd = { on: true, mw: 0, att: game.curAttacker || null };
      game.on('modelDestroyed', async (g, m) => { if (!sd.on || !m.unit || m.unit !== u) return; sd.att ||= g.curAttacker; const r = g.dice.d6(); await g.notify(`${eff.stratagem}: modelo destruido, D6 = ${r}${r === 6 ? ' → 1 herida mortal pendiente al atacante' : ''}.`, p); if (r === 6) sd.mw++; });
      game.on('unitAttacksDone', async (g, a) => { if (!sd.on || (sd.att && a !== sd.att)) return; sd.on = false; if (sd.mw && U.alive(a).length) { await g.notify(`${eff.stratagem}: ${a.name} sufre ${sd.mw} herida(s) mortal(es).`, p); await require('./attack').mortalWoundsA(g.ctx(), a, sd.mw); await g.flushDestroyed(); } });
      eff.undo.push(() => { sd.on = false; }); continue;
    }
    if (op.k === 'leechspore') {
      const mods = U.alive(u).filter(m => (m.prof.W || 0) - m.wounds > 0); const mm = mods.sort((a, b) => ((b.prof.W - b.wounds) - (a.prof.W - a.wounds)))[0];
      if (!mm) { await game.notify(`${eff.stratagem}: ningún modelo ha perdido heridas.`, p); continue; }
      const G = require('./geom'); const foes = game.enemies(p).filter(x => x.location === 'battlefield' && U.alive(x).length && U.alive(x).some(e => G.hdist(mm, e) <= 3 + 1e-9));
      if (!foes.length) { await game.notify(`${eff.stratagem}: no hay unidad enemiga a 3" del modelo.`, p); continue; }
      const c = await game.ask('selectEnemyUnit', p, { units: foes, reason: eff.stratagem }, () => foes[0]); const t = foes.includes(c) ? c : foes[0];
      const lost = mm.prof.W - mm.wounds; await game.notify(`${eff.stratagem}: tiras ${lost} dado(s) contra ${t.name}; cada 5+ causa 1 herida mortal (máx. 6) y el modelo recupera 1 herida por cada una.`, p); const rolls = Array.from({ length: lost }, () => game.dice.d6()); const k = rolls.filter(r => r >= 5).length; const mw = Math.min(6, k), heal = Math.min(6, k, lost);
      await game.notify(`${eff.stratagem}: ${rolls.join(',')} → ${mw} heridas mortales a ${t.name}; el modelo recupera ${heal} herida(s).`, p);
      if (mw) { await require('./attack').mortalWoundsA(game.ctx(), t, mw); await game.flushDestroyed(); } mm.wounds = Math.min(mm.prof.W, mm.wounds + heal); continue;
    }
    if (op.k === 'terrifyHalf') { if (eff.terr) eff.terr.half = true; continue; }
    if (op.k === 'terrify') {
      const terr = eff.terr = { on: true, half: false, turn: game.turn };
      game.on('startOfCommand', async (g, pl) => {
        if (!terr.on || pl === p || g.turn === terr.turn && false) return; terr.on = false;
        const G = require('./geom'); const src = U.alive(u).length ? u : null; if (!src) return;
        for (const t of g.units.filter(x => x.owner === pl && x.location === 'battlefield' && U.alive(x).length && U.alive(x).some(m => U.alive(src).some(o => G.hdist(m, o) <= 6 + 1e-9)))) {
          const mod = terr.half && U.strengthState(t).belowHalf ? -1 : 0; const roll = g.dice.twoD6() + mod; const lds = U.alive(t).map(m => m.prof.Ld).filter(x => x != null); const ok = lds.some(l => roll >= l);
          if (!ok) { t.battleShocked = true; await g.trigger('battleShockFailed', t); } await g.notify(`${eff.stratagem}: ${t.name} hace test de battle-shock ${roll}${mod ? ' (-1, por debajo de la mitad)' : ''} → ${ok ? 'superado' : 'fallido'}.`, pl);
        }
      });
      eff.undo.push(() => {}); continue;
    }
    if (op.k === 'darkPactBoth') {
      const key = game.turn + ':' + game.phase;
      if (u.flags.pactMade === key) { const e2 = { ops: [{ k: 'atk.abil', scope: op.all ? 'all' : 'ranged', abil: 'LETHAL HITS' }, { k: 'atk.abil', scope: op.all ? 'all' : 'ranged', abil: 'SUSTAINED HITS 1' }], target: u, player: p, stratagem: eff.stratagem, undo: [], duration: 'phase', turn: game.turn }; game.activeEffects.push(e2); applyOps(game, e2); await game.notify(`${eff.stratagem}: ${u.name} ganan [LETHAL HITS] y [SUSTAINED HITS 1] en sus ataques a distancia.`, p); }
      else { u.flags.darkPactBoth = key; if (op.all) u.flags.darkPactBothAll = key; eff.undo.push(() => { delete u.flags.darkPactBoth; delete u.flags.darkPactBothAll; }); }
      continue;
    }
    if (op.k === 'shamblingWall') {
      const pox = game.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('POXWALKERS'));
      if (!pox.length) { await game.notify(`${eff.stratagem}: no tienes unidad POXWALKERS en el campo.`, p); continue; }
      const c = pox.length === 1 ? pox[0] : await game.ask('selectFriendlyUnit', p, { units: pox, reason: eff.stratagem }, () => pox[0]); const pu = pox.includes(c) ? c : pox[0];
      u.flags.shamblingWall = { unit: pu }; eff.undo.push(() => { delete u.flags.shamblingWall; }); await game.notify(`${eff.stratagem}: los ataques contra ${u.name} destruirán Poxwalkers de ${pu.name} en lugar de hacer tiradas de salvación (si son visibles para el atacante).`, p); continue;
    }
    if (op.k === 'afflictNear') {
      const st = game.players[p].nurgle; if (!st) { await game.notify(`${eff.stratagem}: no hay regla Nurgle’s Gift activa.`, p); continue; }
      const ent = { unit: u, range: op.range }; st.extra.push(ent); st.refresh && st.refresh();
      eff.undo.push(() => { st.extra = st.extra.filter(x => x !== ent); st.refresh && st.refresh(); }); await game.notify(`${eff.stratagem}: las unidades enemigas a ${op.range}" de ${u.name} están Afflicted hasta el final de la fase.`, p); continue;
    }
    if (op.k === 'bsAfterKills') {
      const st = { on: true, kills: 0 };
      game.on('unitDestroyed', async (g, dead) => { if (st.on && g.curAttacker === u && dead.owner !== p) st.kills++; });
      game.on('unitAttacksDone', async (g, a) => { if (!st.on || a !== u) return; st.on = false; if (!st.kills || !U.alive(u).length) return;
        const G = require('./geom');
        for (const t of g.enemies(p).filter(x => x.location === 'battlefield' && U.alive(x).length && U.alive(x).some(m => U.alive(u).some(o => G.hdist(m, o) <= op.range + 1e-9)))) {
          const roll = g.dice.twoD6(); const lds = U.alive(t).map(m => m.prof.Ld).filter(x => x != null); const ok = lds.some(l => roll >= l); if (!ok) { t.battleShocked = true; await g.trigger('battleShockFailed', t); }
          await g.notify(`${eff.stratagem}: ${t.name} hace test de battle-shock ${roll} → ${ok ? 'superado' : 'fallido'}.`, p); } });
      eff.undo.push(() => { st.on = false; }); continue;
    }
    if (op.k === 'chargeEngageOne') {
      const set = game.enemies(p).filter(x => x.location === 'battlefield' && U.alive(x).length && game.unitDist(u, x) <= 12 + 1e-9 && game.engagedWith(x).some(f => f.owner === p));
      u.flags.chargeEngageOne = set; eff.undo.push(() => { delete u.flags.chargeEngageOne; }); continue;
    }
    if (op.k === 'declareChargeSel') {
      const only = eff.ops.some(o2 => o2.k === 'chargeSel.only'), nb0 = 0, nb = eff.ops.some(o2 => o2.k === 'chargeSel.noBonus' || o2.k === 'chargeNow.noBonus');
      if (op.mover || op.within) {
        const mv = eff.ctx && eff.ctx.mover; const foes = op.mover ? (mv && U.alive(mv).length ? [mv] : []) : game.enemies(p).filter(x => x.location === 'battlefield' && U.alive(x).length && game.unitDist(u, x) <= op.within + 1e-9);
        if (!foes.length) { await game.notify(`${eff.stratagem}: no hay unidad enemiga válida como objetivo de carga.`, p); continue; }
        await game.resolveCharge(u, p, { onlyTargets: foes, mustTargetAll: !!op.mover, noBonus: nb || !!op.noBonus }); continue;
      }
      if (only && !eff.selected) { await game.notify(`${eff.stratagem}: no hay unidad enemiga elegida; no se puede declarar la carga.`, p); continue; }
      await game.resolveCharge(u, p, { onlyTargets: only ? [eff.selected] : undefined, noBonus: nb }); continue;
    }
    if (op.k === 'spendPainRevive') {
      const mdl = eff.ctx && eff.ctx.model; const pl = game.players[p]; pl.res ||= {}; const avail = pl.res.PAIN || 0;
      if (!mdl || avail < 1 || (mdl.flags && mdl.flags.postmortality)) { await game.notify(`${eff.stratagem}: no se puede usar (sin fichas de Pain o ya usada con ese modelo).`, p); eff.undo.slice().reverse().forEach(f => f()); eff.ended = true; return; }
      let n = await game.ask('spendResource', p, { name: 'PAIN', max: Math.min(3, avail), stratagem: eff.stratagem }, () => 1); n = Math.max(1, Math.min(+n || 1, Math.min(3, avail))); pl.res.PAIN = avail - n; (mdl.flags ||= {}).postmortality = true;
      await game.notify(`${eff.stratagem}: gastas ${n} fichas de Pain (quedan ${pl.res.PAIN}); el modelo volverá con ${n} herida(s).`, p);
      (game.endPhaseGains ||= []).push({ revive: mdl, unit: u, player: p, name: eff.stratagem, wounds: n }); continue;
    }
    if (op.k === 'reviveEnd') {
      const mdl = eff.ctx && eff.ctx.model; if (!mdl) { await game.notify(`${eff.stratagem}: no se conoce el modelo destruido.`, p); continue; }
      (game.endPhaseGains ||= []).push({ revive: mdl, unit: u, player: p, name: eff.stratagem }); await game.notify(`${eff.stratagem}: al final de la fase el modelo volverá a colocarse.`, p); continue;
    }
    if (op.k === 'selectFriend') {
      const G = require('./geom'), T = require('./terrain'), env = game.env ? game.env() : null;
      const fr = game.units.filter(x => x !== u && x.owner === p && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has(op.kw.replace(/S$/, '')) || x !== u && x.owner === p && x.location === 'battlefield' && U.alive(x).length && op.kw.split(' ').every(w => U.unitKeywords(x).has(w))).filter(x => game.unitDist(u, x) <= op.within + 1e-9 && (!op.vis || U.alive(u).some(a => U.alive(x).some(b => T.visible(a, b, env)))));
      if (!fr.length) { await game.notify(`${eff.stratagem}: no hay unidad amiga válida.`, p); eff.friendSel = null; continue; }
      const c = await game.ask('selectFriendlyUnit', p, { units: fr, reason: eff.stratagem }, () => fr[0]); eff.friendSel = fr.includes(c) ? c : fr[0]; continue;
    }
    if (op.k === 'woundRedirect') {
      const fs = eff.friendSel; if (!fs) continue; u.flags.woundRedirect = fs; eff.undo.push(() => { delete u.flags.woundRedirect; }); await game.notify(`${eff.stratagem}: cada herida que perdería un modelo de ${u.name} se convierte en 1 herida mortal para ${fs.name}.`, p); continue;
    }
    if (op.k === 'selectObjective') {
      const T = require('./terrain'), sc = game.scenario, env = game.env ? game.env() : null;
      const os = (sc.objectives || []).filter(o => (op.within == null || U.alive(u).some(m => Math.hypot(m.x - o.x, m.y - o.y) <= op.within + 1e-9)) && (!op.vis || U.alive(u).some(m => T.visible(m, { x: o.x, y: o.y, z: 0, h: 0, r: 0.8, len: 0, keywords: [] }, env))));
      if (!os.length) { await game.notify(`${eff.stratagem}: no hay marcador de objetivo válido.`, p); eff.objSel = null; continue; }
      const c = await game.ask('selectObjective', p, { options: os, reason: eff.stratagem }, () => os[0]); eff.objSel = os.includes(c) ? c : os[0]; await game.notify(`${eff.stratagem}: marcador de objetivo elegido ${eff.objSel.id || ''}.`, p); continue;
    }
    if (op.k === 'afflictObjective') {
      const st = game.players[p].nurgle, o = eff.objSel; if (!st || !o) continue; const T = require('./terrain'), sc = game.scenario;
      const ent = { pred: t => U.alive(t).some(m => T.inRange(m, o, sc)) }; st.extra.push(ent); st.refresh && st.refresh();
      eff.undo.push(() => { st.extra = st.extra.filter(x => x !== ent); st.refresh && st.refresh(); }); await game.notify(`${eff.stratagem}: las unidades enemigas al alcance de ese marcador están Afflicted.`, p); continue;
    }
    if (op.k === 'bsAfflictedObjective') {
      const o = eff.objSel; if (!o) continue; const T = require('./terrain'), sc = game.scenario;
      for (const t of game.enemies(p).filter(x => x.location === 'battlefield' && U.alive(x).length && x._affl && U.alive(x).some(m => T.inRange(m, o, sc)))) {
        const roll = game.dice.twoD6(); const lds = U.alive(t).map(m => m.prof.Ld).filter(x => x != null); const ok = lds.some(l => roll >= l); if (!ok) { t.battleShocked = true; await game.trigger('battleShockFailed', t); }
        await game.notify(`${eff.stratagem}: ${t.name} hace test de battle-shock ${roll} → ${ok ? 'superado' : 'fallido'}.`, p); } continue;
    }
    if (op.k === 'selectTerrain' || op.k === 'afflictTerrain') {
      const T = require('./terrain'), env = game.env ? game.env() : null; const segD = (pt, a, b) => { const abx = b[0] - a[0], aby = b[1] - a[1], L = abx * abx + aby * aby; let t = L ? ((pt[0] - a[0]) * abx + (pt[1] - a[1]) * aby) / L : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(pt[0] - (a[0] + abx * t), pt[1] - (a[1] + aby * t)); };
      const dPoly = (m, poly) => T.pip([m.x, m.y], poly) ? 0 : Math.max(0, Math.min(...poly.map((q, i) => segD([m.x, m.y], q, poly[(i + 1) % poly.length]))) - (m.r || 0));
      if (op.k === 'selectTerrain') {
        const fs = []; for (const ar of (game.scenario.areas || [])) for (const f of (ar.features || [])) fs.push(f);
        const ok = fs.filter(f => U.alive(u).some(m => dPoly(m, f.poly) <= op.within + 1e-9) && (!op.vis || U.alive(u).some(m => [...f.poly, [f.poly.reduce((a, q) => a + q[0], 0) / f.poly.length, f.poly.reduce((a, q) => a + q[1], 0) / f.poly.length]].some(q => T.visible(m, { x: q[0], y: q[1], z: 0, h: 0, r: 0.1, len: 0, keywords: [] }, env)))));
        if (!ok.length) { await game.notify(`${eff.stratagem}: no hay elemento de terreno válido.`, p); eff.terrSel = null; continue; }
        const c = await game.ask('selectTerrain', p, { features: ok, reason: eff.stratagem }, () => ok[0]); eff.terrSel = ok.includes(c) ? c : ok[0]; await game.notify(`${eff.stratagem}: terreno elegido ${eff.terrSel.id || ''}.`, p); continue;
      }
      const st = game.players[p].nurgle, f = eff.terrSel; if (!st || !f) continue;
      const ent = { pred: t => U.alive(t).some(m => dPoly(m, f.poly) <= op.range + 1e-9) }; st.extra.push(ent); st.refresh && st.refresh();
      eff.undo.push(() => { st.extra = st.extra.filter(x => x !== ent); st.refresh && st.refresh(); }); await game.notify(`${eff.stratagem}: las unidades enemigas a ${op.range}" de ese terreno están Afflicted.`, p); continue;
    }
    if (op.k === 'mover.mustDesperate' || op.k === 'mover.hazMinus') {
      const mv = eff.ctx && eff.ctx.mover; if (!mv) continue; const fl = op.k === 'mover.mustDesperate' ? 'mustDesperate' : 'hazMinusSelf'; mv.flags[fl] = true; eff.undo.push(() => { delete mv.flags[fl]; }); continue;
    }
    if (op.k === 'rollMWOver') {
      const foes = (u.flags.movedOver || []).filter(x => x.location === 'battlefield' && U.alive(x).length && !op.excl.some(k => U.unitKeywords(x).has(k)));
      if (!foes.length) { await game.notify(`${eff.stratagem}: ninguna unidad enemiga elegible sobre la que haya pasado el movimiento.`, p); continue; }
      const c = await game.ask('selectEnemyUnit', p, { units: foes, reason: eff.stratagem }, () => foes[0]); const t = foes.includes(c) ? c : foes[0];
      await game.notify(`${eff.stratagem}: tiras ${op.count} dado(s) contra ${t.name}; cada ${op.need}+ causa 1 herida mortal.`, p); const rolls = Array.from({ length: op.count }, () => game.dice.d6()); const n = rolls.filter(r => r >= op.need).length; const before = U.alive(t).length;
      await game.notify(`${eff.stratagem}: ${rolls.join(',')} → ${n} heridas mortales a ${t.name}.`, p); if (n) { await require('./attack').mortalWoundsA(game.ctx(), t, n); await game.flushDestroyed(); }
      eff.lastMW = { unit: t, killed: before - U.alive(t).length }; continue;
    }
    if (op.k === 'bsAfterKill') {
      const t = eff.lastMW && eff.lastMW.unit; if (t && eff.lastMW.killed > 0 && U.alive(t).length) { const roll = game.dice.twoD6(); const lds = U.alive(t).map(m => m.prof.Ld).filter(x => x != null); const ok = lds.some(l => roll >= l); if (!ok) { t.battleShocked = true; await game.trigger('battleShockFailed', t); } await game.notify(`${t.name}: test de battle-shock ${roll} → ${ok ? 'superado' : 'fallido'}.`, p); }
      continue;
    }
    if (op.k === 'rollMWSel' || op.k === 'bsSel') {
      const G = require('./geom'), T = require('./terrain'), env = game.env ? game.env() : null;
      const foes = game.enemies(p).filter(x => x.location === 'battlefield' && U.alive(x).length && !(op.excl || []).some(k => U.unitKeywords(x).has(k)) && (op.range == null || (U.alive(u).length ? game.unitDist(u, x) <= op.range : u.models.some(m => U.alive(x).some(o => G.hdist(m, o) <= op.range + 1e-9)))) && (!op.vis || U.alive(u).some(m => U.alive(x).some(o => T.visible(m, o, env)))));
      if (!foes.length) { await game.notify(`${eff.stratagem}: no hay unidad enemiga elegible.`, p); continue; }
      const c = await game.ask('selectEnemyUnit', p, { units: foes, reason: eff.stratagem }, () => foes[0]); const t = foes.includes(c) ? c : foes[0];
      if (op.k === 'bsSel') { const roll = game.dice.twoD6() + op.mod; const lds = U.alive(t).map(m => m.prof.Ld).filter(x => x != null); const ok = lds.some(l => roll >= l); if (!ok) { t.battleShocked = true; await game.trigger('battleShockFailed', t); } await game.notify(`${t.name}: test de battle-shock ${roll} → ${ok ? 'superado' : 'fallado'}.`, p); continue; }
      await game.notify(`${eff.stratagem}: tiras ${op.count} dado(s) contra ${t.name}; cada ${op.need}+ causa 1 herida mortal.`, p); const rolls = Array.from({ length: op.count }, () => game.dice.d6()); const n = rolls.filter(r => r >= op.need).length;
      await game.notify(`${eff.stratagem}: ${rolls.join(',')} → ${n} heridas mortales a ${t.name}.`, p); if (n) { await require('./attack').mortalWoundsA(game.ctx(), t, n); await game.flushDestroyed(); } continue;
    }
    if (op.k === 'rollMWModels') {
      const foes = game.enemies(p).filter(x => x.location === 'battlefield' && U.alive(x).length && game.engagedWith(u).includes(x) && !op.exclKw.some(k => U.unitKeywords(x).has(k)));
      if (!foes.length) { await game.notify(`${eff.stratagem}: no hay unidad enemiga elegible.`, p); continue; }
      const c = await game.ask('selectEnemyUnit', p, { units: foes, reason: eff.stratagem }, () => foes[0]); const t = foes.includes(c) ? c : foes[0];
      const nd = U.alive(u).length + (eff.spent > 0 ? op.extra : 0); const rolls = Array.from({ length: nd }, () => game.dice.d6()); const n = Math.min(op.cap, rolls.filter(r => r >= op.need).length);
      await game.notify(`${eff.stratagem}: ${rolls.join(',')} → ${n} heridas mortales a ${t.name}.`, p); if (n) { await require('./attack').mortalWoundsA(game.ctx(), t, n); await game.flushDestroyed(); } continue;
    }
    if (op.k === 'unit.moveBonusSpent') { const n = eff.spent || 0; if (n) { u.flags.moveBonus = (u.flags.moveBonus || 0) + n; eff.undo.push(() => { u.flags.moveBonus -= n; }); } continue; }
    if (op.k === 'res.gainEnd') { const kw = op.kw; game.endPhaseGains ||= []; game.endPhaseGains.push({ unit: u, player: p, name: op.name, n: op.n, kw, key: game.phaseKey ? game.phaseKey() : null }); continue; }
    if (op.k === 'res.spend') {
      const pl = game.players[p]; pl.res ||= {}; const avail = pl.res[op.name] || 0; eff.spent = 0;
      if (op.mandatory) { if (avail < op.n) { await game.notify(`${eff.stratagem}: no tienes ${op.n} ${op.name}; el efecto no se aplica.`, p); eff.undo.slice().reverse().forEach(f => f()); eff.ended = true; return; } pl.res[op.name] = avail - op.n; eff.spent = op.n; await game.notify(`${eff.stratagem}: gastas ${op.n} ${op.name} (quedan ${pl.res[op.name]}).`, p); continue; }
      if (avail >= (op.upTo ? 1 : op.n)) {
        let n = op.upTo ? await game.ask('spendResource', p, { name: op.name, max: Math.min(op.n, avail), stratagem: eff.stratagem }, () => 0) : (await game.ask('spendResource', p, { name: op.name, max: op.n, exact: true, stratagem: eff.stratagem }, () => 0)) ? op.n : 0;
        n = Math.max(0, Math.min(+n || 0, op.upTo ? Math.min(op.n, avail) : op.n)); pl.res[op.name] = avail - n; eff.spent = n; if (op.name === 'FLUX' && n) { const oq = game.players[1 - p]; oq.res ||= {}; oq.res.FLUX = (oq.res.FLUX || 0) + n; }
        if (n) await game.notify(`${eff.stratagem}: gastas ${n} ${op.name} (quedan ${pl.res[op.name]}).`, p);
      }
      continue;
    }
    if (op.k === 'declareCharge') { if (op.merge) continue; const nx = eff.ops.find(o => o.k === 'declareCharge' && o.merge); await game.resolveCharge(u, p, { onlyFellBack: !!nx && nx.onlyFellBack }); continue; }
    if (op.k === 'shootNow') {
      const job = { unit: u, player: p, onlyTarget: op.onlyAttacker ? (eff.attacker || (eff.ctx && eff.ctx.attacker) || null) : null, name: eff.stratagem };
      if (op.after) { (game.pendingShoots ||= []).push(job); await game.notify(`${u.name}: disparará tras resolver el atacante sus ataques.`, p); }
      else await runShootNow(game, job);
      continue;
    }
    if (op.k === 'reserves' && op.unengaged && game.engaged(u)) { await game.notify(`${u.name}: está enganchada; no puede pasar a Reservas Estratégicas.`, p); continue; }
    if (op.k === 'reserves.arrive') {   // llegada desde Reservas en tu próxima fase de Movimiento (+ Deep Strike hasta su final)
      if (u.location === 'reserves' && (!op.needKw || U.unitKeywords(u).has(op.needKw))) { u.flags.ingressRound1 = true; if (op.must) u.flags.mustIngress = true; if (op.ds) { u.flags.dsUntilMove = game.turn; for (const m of u.models) { (m.mods ||= {}).deepStrike = true; } } await game.notify(`${u.name}: ${op.must ? 'llegará' : 'puede llegar'} en tu próxima fase de Movimiento${op.ds ? ' usando Deep Strike' : ''}.`, p); }
      continue; }
    if (op.k === 'reserves') { u.location = 'reserves'; U.alive(u).forEach(m => m.onBattlefield = false); await game.notify(`${u.name} pasa a Reservas Estratégicas.`, p); }
    if (op.k === 'shadowBS') {   // Sensory Excruciation
      const sh = game.shadowOfChaos && game.shadowOfChaos[p]; if (!sh) continue;
      const ts = game.units.filter(f => f.location === 'battlefield' && U.alive(f).length && sh.within(f)); await game.notify(`${eff.stratagem}: ${ts.length} unidad(es) dentro de tu Shadow of Chaos deben hacer test de Battle-shock.`, p);
      for (const t of ts) { const bh = U.strengthState(t).belowHalf; const r = U.battleShockRoll(t, game.dice, bh ? -1 : 0); await game.notify(`${t.name}: test de Battle-shock ${r.roll}${bh ? ' (−1, por debajo de la mitad de su fuerza)' : ''} → ${r.success ? 'superado' : 'fallado'}.`, t.owner); if (!r.success) await game.trigger('battleShockFailed', t); }
      continue; }
    if (op.k === 'shadowAreas') {   // Impossible Eclipse
      const sh = game.shadowOfChaos && game.shadowOfChaos[p]; if (!sh || !game.areaPred) continue; const pl = game.players[p]; pl.res ||= {}; const flux = pl.res.FLUX || 0;
      const opts = ['NML', 'OPP'].concat(flux > 0 ? ['BOTH'] : []); const pick = await game.ask('selectShadowAreas', p, { options: opts, reason: eff.stratagem }, () => opts[0]); const ch = opts.includes(pick) ? pick : opts[0];
      if (ch === 'BOTH') pl.res.FLUX = flux - 1;
      const pz = game.areaPred('zone', p), oz = game.areaPred('zone', 1 - p);
      const fn = (u2) => { if (u2.location !== 'battlefield') return false; const ms = U.alive(u2); return ((ch === 'NML' || ch === 'BOTH') && game.unitWithin(ms, (x, y) => !pz(x, y) && !oz(x, y))) || ((ch === 'OPP' || ch === 'BOTH') && game.unitWithin(ms, oz)); };
      sh.ext.push(fn); eff.undo.push(() => { const k = sh.ext.indexOf(fn); if (k >= 0) sh.ext.splice(k, 1); });
      await game.notify(`${eff.stratagem}: ${ch === 'NML' ? 'No Man’s Land' : ch === 'OPP' ? 'la zona de despliegue rival' : 'No Man’s Land y la zona rival (1 Flux)'} dentro de tu Shadow of Chaos hasta el final de la fase.`, p); continue; }
    if (op.k === 'plagueWoes') { const pl = game.players[p]; pl.plagueWoes = { unit: u, dist: op.dist }; eff.undo.push(() => { if (pl.plagueWoes && pl.plagueWoes.unit === u) pl.plagueWoes = null; }); await game.notify(`${eff.stratagem}: tras el test de Melancholic Miasma, otra unidad enemiga a ${op.dist}" de ${u.name} hará también un test de Battle-shock.`, p); continue; }
    if (op.k === 'ecJealous') {   // Heightened Jealousy: +1 S a los CHARACTER de EMPEROR'S CHILDREN que no son los Favoured Champions
      for (const t of game.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('CHARACTER') && (U.unitKeywords(x).has('EMPEROR’S CHILDREN') || U.unitKeywords(x).has("EMPEROR'S CHILDREN")) && !(game.isFavoured && game.isFavoured(x)))) {
        const e2 = { ...eff, target: t, ops: [{ k: 'atk.mod', scope: 'all', stat: 's', n: 1 }], undo: [] }; (game.activeEffects ||= []).push(e2); E.applyOps(game, e2); }
      await game.notify(`${eff.stratagem}: +1 a la Fuerza de tus CHARACTER de EMPEROR’S CHILDREN que no son Favoured Champions.`, p); continue; }
    if (op.k === 'darkSacrifice') {
      const G2 = require('./geom'); const ms = game.units.filter(x => x.owner === p && x.location === 'battlefield' && U.unitKeywords(x).has('CHAOS KNIGHTS')).flatMap(x => U.alive(x).filter(m => U.alive(u).some(t => G2.hdist(m, t) <= op.within + 1e-9)));
      if (!ms.length) { await game.notify(`${eff.stratagem}: no hay modelo CHAOS KNIGHTS válido.`, p); continue; }
      const c = await game.ask('selectModel', p, { group: { models: ms } }, () => ms.find(m => m.wounds < m.prof.W) || ms[0]); const km = ms.includes(c) ? c : ms[0];
      const n = game.dice.expr('D3') + 3; await game.notify(`${eff.stratagem}: ${u.name} sufre ${n} heridas mortales y ${km.unit.name} recupera hasta ${n} heridas.`, p);
      await require('./attack').mortalWoundsA(game.ctx(), u, n); await game.flushDestroyed(); km.wounds = Math.min(km.prof.W, km.wounds + n); continue;
    }
    if (op.k === 'heal' && op.ifKw && !U.unitKeywords(u).has(op.ifKw)) continue;
    if (op.k === 'heal' && op.unitHeal) {   // 02.02.04: la unidad cura herida a herida; si todos los modelos están enteros, revive un modelo destruido (no CHARACTER) con 1 herida
      const hn = op.nExpr ? game.dice.expr(op.nExpr) : op.n; let revived = 0, healed = 0;
      for (let i = 0; i < hn; i++) {
        const ms = U.alive(u).filter(m => m.wounds < m.prof.W);
        if (ms.length) { const m = await game.ask('selectModel', p, { group: { models: ms } }, () => ms[0]); const mm = ms.includes(m) ? m : ms[0]; mm.wounds++; healed++; continue; }
        const dead = u.models.filter(m => m.destroyed && !U.modelKw(m).includes('CHARACTER')); if (!dead.length) break;
        const m = dead[0], pk = await game.ask('placeReturnedModel', p, { unit: u, model: m }, () => null), pos = (validReturn(game, u, m, pk) ? pk : null) || returnSlot(game, u, m); if (!pos) break;
        m.x = pos.x; m.y = pos.y; m.destroyed = false; m.wounds = 1; m.onBattlefield = true; m.pendingRemoval = false; revived++; }
      await game.notify(`${u.name}: cura ${healed} herida(s)${revived ? ' y revive ' + revived + ' modelo(s) con 1 herida' : ''}.`, p); continue; }
    if (op.k === 'heal') { const hn = op.nExpr ? game.dice.expr(op.nExpr) : op.n; const ms = U.alive(u).filter(m => m.wounds < m.prof.W); if (ms.length) { const m = await game.ask('selectModel', p, { group: { models: ms } }, () => ms[0]); const mm = ms.includes(m) ? m : ms[0]; mm.wounds = Math.min(mm.prof.W, mm.wounds + hn); } }
    if (op.k === 'select') {
      const foes = game.enemies(p).filter(x => x.location === 'battlefield' && U.alive(x).length && (!op.within || game.unitDist(u, x) <= op.within) && (!op.engaged || game.engagedWith(u).includes(x)) && (!op.recon || game.units.some(f => f.owner === p && f.location === 'battlefield' && U.alive(f).length && RECON_AUGURY(f) && U.alive(f).some(fm => U.alive(x).some(o => require('./geom').hdist(fm, o) <= 12 + 1e-9)))) && (!op.vis || U.alive(u).some(m => U.alive(x).some(o => require('./terrain').visible(m, o, game.env())))) && (!op.exclKw || ![].concat(op.exclKw).some(k => U.unitKeywords(x).has(k))) && (!op.reqKw || U.unitKeywords(x).has(op.reqKw)) && (!op.anyKw || op.anyKw.some(k => U.unitKeywords(x).has(k))) && (!op.fellBackTurn || game.tf(x).fellBack) && (!op.contagion || (game.players[p].nurgle && game.unitDist(u, x) <= game.players[p].nurgle.range() + 1e-9)) && (!op.attackedMe || (u.flags.attackedBy && u.flags.attackedBy.get(x) === game.turn + ':' + game.phase)) && (!op.notEngaged || !game.engagedWith(x).some(f => f.owner === p)) && (!op.hitBy || (u.flags.hitUnits && u.flags.hitUnits.has(x))) && (!op.belowStart || U.strengthState(x).belowStart) && (!op.hitNoPistol || [...((u.flags.hitWeps && u.flags.hitWeps.get(x)) || [])].some(n => { const w = u.models.flatMap(m => m.weapons || []).find(z => z.name === n); return !(w && require('./weapons').has(w, 'PISTOL').length); })) && (!op.unravelling || x.flags.unravelling) && (!op.hitWepRe || [...((u.flags.hitWeps && u.flags.hitWeps.get(x)) || [])].some(n => n.toLowerCase().includes(op.hitWepRe))) && (!op.visible || !game.env || U.alive(x).some(t => U.alive(u).some(m => require('./terrain').visible(m, t, game.env())))));
      if (foes.length) { const c = await game.ask('selectEnemyUnit', p, { units: foes, reason: eff.stratagem }, () => foes[0]); sel = foes.includes(c) ? c : foes[0]; eff.selected = sel; }
    }




    if (op.k === 'selLeadTarget') {
      const G = require('./geom'); const norm = x => String(x).replace(/[|]/g, '').trim().toUpperCase(); const leads = (u.sheet && u.sheet.leads || []).map(norm).filter(Boolean);
      const cands = game.units.filter(b => b !== u && b.owner === p && b.location === 'battlefield' && U.alive(b).length && !b.battleShocked && (!op.kw || U.unitKeywords(b).has(op.kw) || op.kw.split(' ').every(w => U.unitKeywords(b).has(w)))
        && !(b.components && b.components.filter(c => c.role === 'leader').length >= 2)
        && (!leads.length || leads.some(l => norm(b.name).includes(l) || l.includes(norm(b.name)) || U.unitKeywords(b).has(l)))
        && U.alive(b).some(bm => U.alive(u).some(um => G.hdist(um, bm) <= 2 + 1e-9 && G.vdist(um, bm) <= 5 + 1e-9)));
      eff.leadTarget = null; if (cands.length) { const c = await game.ask('selectFriendlyUnit', p, { units: cands, reason: eff.stratagem }, () => cands[0]); eff.leadTarget = cands.includes(c) ? c : cands[0]; }
      else await game.notify('No hay ninguna unidad a la que tu unidad pueda adjuntarse.', p);
    }
    if (op.k === 'attachLeader' && eff.leadTarget) { game.attachUnits(eff.leadTarget, u); await game.notify(`${u.name} se adjunta a ${eff.leadTarget.name} como Líder; su Starting Strength pasa a ${eff.leadTarget.startingStrength}.`, p); }
    if (op.k === 'pick') {
      const c = await game.ask('selectOption', p, { options: op.opts, reason: eff.stratagem }, () => op.opts[0]); eff.picked = op.opts.includes(c) ? c : op.opts[0]; eff.pickOp = op;
    }
    if (op.k === 'pick.apply' && eff.picked) {
      const po = eff.pickOp, sc = po.scope || op.scope || 'all';
      const nu = po.kind === 'abil' ? { k: 'atk.abil', scope: sc, abil: eff.picked } : eff.picked === 'attacks' ? { k: 'wep.A', scope: sc, n: op.n } : { k: 'atk.mod', scope: sc, stat: CHARK[eff.picked], n: op.n };
      nu.gate = 'noRedThirst'; eff.ops.push(nu); await game.notify(`${u.name}: elige ${eff.picked}.`, p);
    }
    if (op.k === 'redThirst') {
      const yes = await game.ask('giveInRedThirst', p, { unit: u, reason: eff.stratagem }, () => false);
      if (yes) { u.battleShocked = true; eff.rt = true; for (const o2 of eff.ops) if (o2.unlessRT) o2.either = false;
        if (op.generic) { await game.notify(`${u.name} cede a la Sed Roja: queda Battle-shocked y obtiene el efecto adicional del estratagema.`, p); continue; }
        await game.notify(`${u.name} cede a la Sed Roja: queda Battle-shocked y puede disparar y declarar carga aunque se haya retirado.`, p); }
    }
    if (op.k === 'pact') {
      const yes = await game.ask('desperatePact', p, { unit: u, reason: eff.stratagem }, () => true);
      eff.pact = { made: !!yes, failed: false };
      if (yes) { const r = U.leadershipRoll(u, game.dice); eff.pact.failed = !r.success; eff.pact.roll = r.roll;
        await game.notify(`${u.name}: Desperate Pact — test de Liderazgo ${r.roll} → ${r.success ? 'superado' : 'fallado'}.`, p); }
      else await game.notify(`${u.name}: no hace el Desperate Pact.`, p);
    }
    if (op.k === 'pact.mortal' && eff.pact && eff.pact.made) { const n = game.dice.expr(op.dice); await require('./attack').mortalWoundsA(game.ctx(), u, n); await game.flushDestroyed(); await game.notify(`${u.name} sufre ${n} heridas mortales por el Desperate Pact.`, p); }


    if (op.k === 'shootReact') {
      const at = eff.ctx && eff.ctx.attacker;
      if (!at || !U.alive(at).length) { await game.notify(`${u.name}: no hay unidad enemiga contra la que disparar.`, p); }
      else {
        const types = game.shootingTypes(u);
        const t = types.length ? await game.ask('selectShootingType', p, { unit: u, types }, () => types[0]) : null; const type = types.includes(t) ? t : types[0];
        if (!type) await game.notify(`${u.name}: no puede disparar ahora.`, p);
        else { await game.notify(`${u.name} dispara como en tu fase de Disparo, solo contra ${at.name}.`, p); await game.shoot(u, type, { onlyTarget: at, needVisible: op.needVisible }); }
      }
    }
    if (op.k === 'shootChoice') {   // snap shooting, o disparo normal si la unidad está a la mitad de efectivos o menos
      const half = U.atOrBelowHalf(u); let mode = 'Snap shooting';
      if (half) { const o2 = ['Snap shooting', 'Normal shooting']; const c2 = await game.ask('chooseAbilityOption', p, { unit: u, ability: eff.stratagem, options: o2 }, () => o2[1]); mode = o2.includes(c2) ? c2 : o2[1]; }
      await applyAsync(game, { ...eff, ops: [{ k: mode === 'Snap shooting' ? 'snapReact' : 'shootReact', needVisible: false }] }); continue; }
    if (op.k === 'snapReact') {
      const at = eff.ctx && eff.ctx.attacker;
      if (!at || !U.alive(at).length) await game.notify(`${u.name}: no hay unidad enemiga contra la que disparar.`, p);
      else { await game.notify(`${u.name} dispara con snap shooting, solo contra ${at.name}.`, p); await game.snapShoot(u, p, { onlyTarget: at }); }
    }
    if (op.k === 'tacticChoice') {
      const st = game.players[p].tactics; if (!st || !st.T) { await game.notify('Adaptive Tactics: no hay Deathwatch Mission Tactics activas en este ejército; aplícalo a mano.', p); continue; }
      const DR = require('./detrules'), opts = Object.keys(st.T), c = await game.ask('chooseAbilityOption', p, { unit: u, ability: 'Adaptive Tactics', options: opts }, () => opts[0]), n = opts.includes(c) ? c : opts[0];
      for (const e of st.effs.filter(e => e.target === u)) DR.endEff(e); st.effs = st.effs.filter(e => e.target !== u); game.activeEffects = (game.activeEffects || []).filter(e => !e.ended);
      st.effs.push(DR.mkEff(game, p, n, u, st.T[n], 'battle')); await game.notify(`Adaptive Tactics: ${n} activa para ${u.name} hasta tu próxima fase de Mando (sustituye a cualquier otra).`, p); continue;
    }
    if (op.k === 'abilChoice') {
      const c = await game.ask('chooseAbilityOption', p, { unit: u, ability: eff.stratagem, options: op.opts }, () => 0); const k = typeof c === 'number' ? c : op.opts.indexOf(c); const abil = op.opts[k >= 0 ? k : 0];
      const e2 = { ops: [{ k: 'atk.abil', scope: op.scope, abil }], target: u, player: p, stratagem: eff.stratagem, undo: [], duration: eff.duration || 'phase', turn: game.turn, round: game.round, phase: game.phase }; (game.activeEffects ||= []).push(e2); applyOps(game, e2);
      await game.notify(`${eff.stratagem}: ${u.name} obtiene [${abil}] en sus ataques ${op.scope === 'melee' ? 'cuerpo a cuerpo' : 'a distancia'} hasta el final de la fase.`, p);
    }
    if (op.k === 'displacerMove') { let done = false; const ph = game.phase, tn = game.turn;
      game.on('afterShooting', async (g, su) => { if (done || g.turn !== tn || su.owner === p || !U.alive(u).length || u.location !== 'battlefield') return; done = true;
        if (g.engaged(u)) { await g.notify(`${eff.stratagem}: ${u.name} está enganchada; no puede mover.`, p); return; }
        const prev = u.flags.mtm; u.flags.mtm = { models: true, terrain: true, types: ['normal'] };
        await g.notify(`${eff.stratagem}: ${u.name} puede hacer un movimiento normal de hasta ${op.n}" como si tuviera FLY.`, p);
        try { await g.runMove(u, p, 'normal', { maxFor: () => op.n, passMVEnemies: false }, {}); } finally { u.flags.mtm = prev; } }); }
    if (op.k === 'mastersVoid') { for (const f of game.units.filter(x => x.owner === p && U.alive(x).length && U.unitKeywords(x).has('AGENTS OF THE IMPERIUM'))) { const e2 = { ops: [{ k: 'unit.flag', flag: 'outflank' }], target: f, player: p, stratagem: eff.stratagem, undo: [], duration: 'turn', turn: game.turn, round: game.round, phase: game.phase }; (game.activeEffects ||= []).push(e2); applyOps(game, e2); } await game.notify(`${eff.stratagem}: las unidades AGENTS OF THE IMPERIUM que lleguen de Reservas estratégicas este turno pueden colocarse en la zona de despliegue enemiga (el resto de restricciones siguen).`, p); }
    if (op.k === 'objWard') { const o = eff.selObj; if (o) { const pseudo = { name: 'objetivo protegido', models: [{ x: o.x, y: o.y, r: 0, wounds: 1, destroyed: false, onBattlefield: true, keywords: [], prof: { W: 1 } }], owner: p }; (game.setupBans ||= []).push({ owner: p, unit: pseudo, dist: op.dist, kw: op.kw, when: () => o.secured === p }); await game.notify(`${eff.stratagem}: las unidades ${op.kw} enemigas no pueden colocarse a ${op.dist}" o menos de ese objetivo mientras siga protegido.`, p); } }
    if (op.k === 'sel.defMod') { if (sel) { const e2 = { ops: [{ k: 'def.mod', stat: op.stat, n: op.n }], target: sel, player: p, stratagem: eff.stratagem, undo: [], duration: eff.duration || 'turn', turn: game.turn, round: game.round, phase: game.phase }; (game.activeEffects ||= []).push(e2); applyOps(game, e2); await game.notify(`${eff.stratagem}: ${sel.name} sufre ${op.n > 0 ? '+' : ''}${op.n} ${op.stat === 'ap' ? 'AP' : op.stat} en los ataques que la apuntan hasta el final del turno.`, p); } }
    if (op.k === 'honouredInterred') { const G = require('./geom');
      for (const f of game.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('ADEPTUS CUSTODES'))) { const e2 = { ops: [{ k: 'atk.rr', what: 'hit', v: 1, scope: 'all', cond: { fn: (gg, a) => a === f && U.alive(a).some(m => U.alive(u).some(b => G.hdist(m, b) <= 6 + 1e-9)) } }], target: f, player: p, stratagem: eff.stratagem, undo: [], duration: 'phase', turn: game.turn, round: game.round, phase: game.phase }; (game.activeEffects ||= []).push(e2); applyOps(game, e2); }
      await game.notify(`${eff.stratagem}: mientras una unidad ADEPTUS CUSTODES esté a 6" de ${u.name}, repite impactos de 1 hasta el final de la fase.`, p); }
    if (op.k === 'gildedChampion') { const used = [...(game._abilUsed || [])].filter(k => String(k).includes(':' + u.id + ':') && !/^cpred|^strRule|^strd|^stcost/.test(String(k)));
      const opts = ['Ninguna', ...used.map(k => String(k))]; if (used.length) { const c = await game.ask('chooseAbilityOption', p, { unit: u, ability: eff.stratagem, options: opts }, () => 0), k = typeof c === 'number' ? c : opts.indexOf(c); if (k > 0) { game._abilUsed.delete(used[k - 1]); await game.notify(`${eff.stratagem}: ${u.name} puede volver a usar su habilidad de una vez por batalla (no en la misma fase).`, p); } }
      else await game.notify(`${eff.stratagem}: ${u.name} no ha usado ninguna habilidad de una vez por batalla registrada; aplica el efecto a mano si procede.`, p); }
    if (op.k === 'splitAll') { const al0 = U.alive(u); if (al0.length < 2) continue; const nus = [];
      const keep = al0.find(m => U.modelKw(m).includes('CHARACTER')) || al0[0], al = [keep, ...al0.filter(m => m !== keep)];   // v1.7: si es unidad adjunta, el modelo que queda es el CHARACTER
      for (const m of al.slice(1)) { const nu = game.splitUnitBy(u, x => x === m); nu.startingStrength = 1; nus.push(nu);
        for (const k of [...(game._abilUsed || [])]) if (String(k).includes(':' + u.id + ':') && !/^cpred|^strRule|^strd|^stcost/.test(String(k))) game._abilUsed.add(String(k).split(':' + u.id + ':').join(':' + nu.id + ':')); }   // habilidades de una vez por batalla ya usadas no se reutilizan
      u.startingStrength = 1; require('./unitabil').install(game, nus); await game.notify(`${u.name}: se divide en ${nus.length + 1} unidades de un modelo (Starting Strength 1).`, p); }
    if (op.k === 'rtrelocate') {
      if (game.engaged(u)) { await game.notify(`${u.name}: está enganchada; no puede usar ${eff.stratagem}.`, p); continue; }
      u.location = 'reserves'; U.alive(u).forEach(m => { m.onBattlefield = false; }); u.flags.ingressRound1 = true; let done = false; const turn0 = game.turn;
      await game.notify(`${eff.stratagem}: ${u.name} sale del campo; en el paso de Refuerzos de tu próxima fase de Movimiento se colocará a más de 8" horizontales de todos los enemigos.`, p);
      game.on('startOfMovement', async (g, who) => { if (done || who !== p || g.turn === turn0 || u.location !== 'reserves' || !U.alive(u).length) return; done = true; await g.ingressMove(u, p, { awayDist: 8 }); u.flags.ingressRound1 = false; });
    }
    if (op.k === 'ritesExorcism') {
      if (sel && eff.bsFailed) { for (const f of game.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('AGENTS OF THE IMPERIUM'))) { const e2 = { ops: [{ k: 'atk.abil', scope: 'all', abil: 'DEVASTATING WOUNDS', cond: { fn: (gg, a, m, tg) => tg === sel } }], target: f, player: p, stratagem: eff.stratagem, undo: [], duration: 'phase', turn: game.turn, round: game.round, phase: game.phase }; (game.activeEffects ||= []).push(e2); applyOps(game, e2); }
        await game.notify(`${eff.stratagem}: ${sel.name} falla el battle-shock; los ataques de tus unidades AGENTS OF THE IMPERIUM contra ella tienen [DEVASTATING WOUNDS] hasta el final de la fase.`, p); }
      else await game.notify(`${eff.stratagem}: ${sel ? sel.name + ' supera el battle-shock; sin efecto adicional.' : 'sin objetivo.'}`, p);
    }
    if (op.k === 'shieldHonour') {
      const G = require('./geom');
      for (const e of game.enemies(p).filter(x => x.location === 'battlefield' && U.alive(x).length)) {
        const cond = { fn: (gg, a, m, tg) => tg !== u && m && U.alive(u).some(um => G.hdist(m, um) <= 1 + 1e-9) };
        const e2 = { ops: [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: -1, cond }, { k: 'atk.mod', scope: 'all', stat: 'to wound', n: -1, cond }], target: e, player: p, stratagem: eff.stratagem, undo: [], duration: 'phase', turn: game.turn, round: game.round, phase: game.phase }; (game.activeEffects ||= []).push(e2);
      }
      await game.notify(`${eff.stratagem}: los modelos enemigos en Engagement Range de ${u.name} que ataquen a otra unidad tienen −1 a impactar y −1 a herir hasta el final de la fase.`, p);
    }
    if (op.k === 'dakkastorm') {
      const W = require('./weapons'), wps = U.alive(u).flatMap(m => m.weapons || []);
      const hit = [...(u.flags.hitUnits || [])].filter(t => t.owner !== p && U.alive(t).length && [...((u.flags.hitWeps && u.flags.hitWeps.get(t)) || [])].some(n => { const w = wps.find(x => String(x.name || '') === n); return !(w && W.has(w, 'INDIRECT FIRE').length); }));
      if (!hit.length) await game.notify(`${eff.stratagem}: ninguna unidad enemiga recibió impactos válidos (sin Indirect Fire).`, p);
      else { const t0 = hit.length === 1 ? hit[0] : await game.ask('selectSnapTarget', p, { unit: u, options: hit, reason: eff.stratagem }, () => hit[0]); const t = hit.includes(t0) ? t0 : hit[0];
        for (const x of game.units.filter(y => y.owner === p && y.location === 'battlefield' && U.alive(y).length && (U.unitKeywords(y).has('SPEED FREEKS') || U.unitKeywords(y).has('TRUKK')))) { const e2 = { ops: [{ k: 'atk.mod', scope: 'all', stat: 's', n: op.n, cond: { unitIs: t } }], target: x, player: p, stratagem: eff.stratagem, undo: [], duration: 'phase', turn: game.turn }; (game.activeEffects ||= []).push(e2); applyOps(game, e2); }
        await game.notify(`${eff.stratagem}: las unidades SPEED FREEKS / TRUKK suman +${op.n} a la Fuerza de sus ataques contra ${t.name} hasta el final de la fase.`, p); }
    }
    if (op.k === 'doctrine.select') {
      const c = await game.ask('selectDoctrine', p, { unit: u, options: op.options, reason: eff.stratagem }, () => op.options[0]); eff.doctrine = op.options.includes(c) ? c : op.options[0];
    }
    if (op.k === 'doctrine.on') {
      const d = op.d || eff.doctrine; if (d && u.flags.doctrineLock && d !== u.flags.doctrineLock) { /* Wrath of the Doomed */ } else if (d) { u.flags.doctrines = op.extra ? [...(u.flags.doctrines || []), d] : [d];
        eff.undo.push(() => { u.flags.doctrines = (u.flags.doctrines || []).filter(x => x !== d); });
        await game.notify(`${u.name}: doctrina ${d} activa hasta el inicio de tu próxima fase de Mando.`, p); }
    }
    if (op.k === 'selectAbil') {
      const c = await game.ask('selectAbility', p, { options: op.options, reason: eff.stratagem }, () => op.options[0]); const ch = op.options.includes(c) ? c : op.options[0];
      if (/ \+ /.test(ch)) { const sel = eff.ops.find(o2 => o2.abil === '$SEL'); sel.abil = 'SUSTAINED HITS 1'; eff.ops.push({ ...sel, abil: 'LETHAL HITS' }); const had = u.flags.hazardAll; u.flags.hazardAll = true; eff.undo.push(() => { if (!had) delete u.flags.hazardAll; }); }
      else for (const o2 of eff.ops) if (o2.abil === '$SEL') o2.abil = ch; await game.notify(`${u.name}: habilidad elegida ${ch}.`, p);
    }

    if (op.k === 'engaged.battleshock') {
      for (const f of game.engagedWith(u)) { const roll = game.dice.twoD6() + op.mod; const ok = U.alive(f).some(m => m.prof.Ld != null && roll >= m.prof.Ld); if (!ok) { f.battleShocked = true; await game.trigger('battleShockFailed', f); } await game.notify(`${f.name}: test de battle-shock ${roll} → ${ok ? 'superado' : 'fallado'}.`, f.owner); }
    }

    if (op.k === 'selVisible') {
      const G = require('./geom'), T = require('./terrain'); const env = game.env();
      const foes = game.enemies(p).filter(e => U.alive(e).length && (!op.kws.length || op.kws.some(k => U.unitKeywords(e).has(k))) &&
        U.alive(e).some(t => U.alive(u).some(m => G.hdist(m, t) <= op.dist && T.visible(m, t, env))));
      sel = null; if (foes.length) { const c = await game.ask('selectEnemyUnit', p, { units: foes, reason: eff.stratagem }, () => foes[0]); sel = foes.includes(c) ? c : foes[0]; eff.selected = sel; }
    }
    if (op.k === 'allVisibleBS') {
      const G = require('./geom'), T = require('./terrain'); const env = game.env();
      for (const e of game.enemies(p).filter(e => U.alive(e).length && !op.excl.some(k => U.unitKeywords(e).has(k)) && U.alive(e).some(t => U.alive(u).some(m => G.hdist(m, t) <= op.dist + 1e-9 && (op.noVis || T.visible(m, t, env)))))) {
        const roll = game.dice.twoD6() + (op.mod || 0) + (op.halfMod && U.strengthState(e).belowHalf ? op.halfMod : 0); const lds = U.alive(e).map(m => m.prof.Ld).filter(x => x != null); const ok = !lds.length || lds.some(l => roll >= l); if (!ok) { e.battleShocked = true; await game.trigger('battleShockFailed', e); } await game.notify(`${e.name}: test de battle-shock ${roll} → ${ok ? 'superado' : 'fallado'}.`, e.owner); }
    }
    if (op.k === 'returnModels') {
      const uk = U.unitKeywords(u); if (eff.ops.some(o2 => o2.k === 'heal' && o2.instead && uk.has(o2.ifKw))) continue;
      if (op.ifKw && !(uk.has(op.ifKw) || [...uk].some(k => k.startsWith(op.ifKw)))) continue;
      if (op.belowStart && !U.strengthState(u).belowStart) continue;
      let ne = op.n; if (op.alt && uk.has(op.alt.kw)) ne = op.alt.n; const cnt = op.all ? 999 : Math.min(game.dice.expr(String(ne)), 99);
      if (op.needReserved && u.location !== 'reserves') continue;
      const dead = u.models.filter(m => m.destroyed && !U.modelKw(m).includes(op.excl) && (!op.only || new RegExp(op.only, 'i').test(String(m.label || m.name || m.model || m.kind || '')))); let back = 0;
      if (op.reserves) { let back = 0; for (const m of dead.slice(0, cnt)) { m.destroyed = false; m.wounds = m.prof.W; m.onBattlefield = false; m.pendingRemoval = false; back++; } await game.notify(`${u.name}: vuelven ${back} modelos destruidos (la unidad está en Strategic Reserves).`, p); continue; }
      for (const m of dead.slice(0, cnt)) { const pk = await game.ask('placeReturnedModel', p, { unit: u, model: m }, () => null), pos = (validReturn(game, u, m, pk) ? pk : null) || returnSlot(game, u, m); if (!pos) continue;
        m.x = pos.x; m.y = pos.y; m.destroyed = false; m.wounds = m.prof.W; m.onBattlefield = true; m.pendingRemoval = false; back++; }
      await game.notify(`${u.name}: vuelven ${back} modelos destruidos con todas sus heridas.`, p);
    }
    if (op.k === 'ldUnshock') {
      const G = require('./geom');
      for (const f of game.units.filter(f => f !== u && f.owner === p && f.location === 'battlefield' && f.battleShocked && U.alive(f).length && op.kws.every(k => U.unitKeywords(f).has(k)) && U.alive(f).some(m => U.alive(u).some(o => G.hdist(m, o) <= op.dist + 1e-9)))) {
        const roll = game.dice.twoD6(); const lds = U.alive(f).map(m => m.prof.Ld).filter(x => x != null); const ok = lds.some(l => roll >= l); if (ok) f.battleShocked = false;
        await game.notify(`${f.name}: test de liderazgo ${roll} → ${ok ? 'superado: ya no está en battle-shock' : 'fallado'}.`, p); }
    }
    if (op.k === 'selEngaged') {
      const foes = game.engagedWith(u).filter(x => U.alive(x).length);
      if (foes.length) { const c = await game.ask('selectEnemyUnit', p, { units: foes, reason: eff.stratagem }, () => foes[0]); sel = foes.includes(c) ? c : foes[0]; eff.selected = sel; }
    }
    if (op.k === 'rollTable') {
      const tgt = sel || (eff.ctx && (eff.ctx.mover || (eff.ctx.attacker && eff.ctx.attacker.owner !== p ? eff.ctx.attacker : null)));
      if (tgt && U.alive(tgt).length) { const r = game.dice.d6(); const row = op.rows.find(x => r >= x.lo && r <= x.hi); const up = eff.ops.find(o2 => o2.k === 'rollTable.up'); const mm = eff.ctx && eff.ctx.model; const dice = row && up && mm && up.kws.some(k => U.modelKw(mm).includes(k) || U.unitKeywords(mm.unit || {}).has(k)) ? up.dice : (row && row.dice); const n = row ? game.dice.expr(dice) : 0;
        await game.notify(`${u.name}: tirada ${r} → ${n} heridas mortales a ${tgt.name}.`, p); if (n) { await require('./attack').mortalWoundsA(game.ctx(), tgt, n, eff.ops.some(o2 => o2.k === 'psyMW')); await game.flushDestroyed(); } }
    }
    if (op.k === 'hiveSight') {   // Hive Sight: enemigo visible para la unidad SYNAPSE (objetivo); otra unidad TYRANIDS que no ha declarado carga puede incluirlo como objetivo aunque no lo vea y +1 a la tirada de carga
      const T = require('./terrain'), env = game.env ? game.env() : null;
      const foes = game.enemies(p).filter(x => x.location === 'battlefield' && U.alive(x).length && U.alive(u).some(m => U.alive(x).some(o => T.visible(m, o, env))));
      const pool = game.units.filter(x => x !== u && x.owner === p && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('TYRANIDS') && !game.tf(x).declaredCharge);
      if (!foes.length || !pool.length) { await game.notify('Hive Sight: no hay enemigo visible para la unidad SYNAPSE o unidad TYRANIDS elegible; sin efecto.', p); continue; }
      const c = foes.length > 1 ? await game.ask('selectEnemyUnit', p, { units: foes, reason: 'Hive Sight' }, () => foes[0]) : foes[0]; const e = foes.includes(c) ? c : foes[0];
      const c2 = pool.length > 1 ? await game.ask('selectFriendlyUnit', p, { units: pool, reason: 'Hive Sight (otra unidad)' }, () => pool[0]) : pool[0]; const o2 = pool.includes(c2) ? c2 : pool[0];
      o2.flags.baHiveSight = { enemy: e, tag: game.turn + ':' + game.phase }; eff.undo.push(() => { delete o2.flags.baHiveSight; });
      await game.notify(`Hive Sight: ${o2.name} puede incluir a ${e.name} como objetivo de su carga aunque no lo vea, con +1 a la tirada de carga (hasta el final de la fase).`, p); continue; }
    if (op.k === 'divineImperative') {   // Divine Imperative: se elige ahora una unidad enemiga en Engagement Range de una unidad TYRANIDS propia; la carga contra ella da +1 y repetición
      const foes = game.units.filter(y => y.owner !== p && y.location === 'battlefield' && U.alive(y).length && game.units.some(t => t.owner === p && t.location === 'battlefield' && U.alive(t).length && U.unitKeywords(t).has('TYRANIDS') && game.engagedWith(t).includes(y)));
      if (!foes.length) await game.notify('Divine Imperative: no hay unidades enemigas en Engagement Range de unidades TYRANIDS propias; sin efecto.', p);
      else { const c = await game.ask('selectEnemyUnit', p, { units: foes, reason: 'Divine Imperative' }, () => foes[0]); const e = foes.includes(c) ? c : foes[0]; u.flags.divImp = { enemy: e, tag: game.turn + ':' + game.phase }; await game.notify(`Divine Imperative: ${u.name} cargará con +1 y repetición si ${e.name} es objetivo de la carga (hasta el final de la fase).`, p); }
    }
    if (op.k === 'reanimateIfUnravelled') { if (eff.ctx && eff.ctx.wasUnravelling && game.reanimate) { await game.notify(`${eff.stratagem}: la unidad enemiga estaba unravelling al inicio de la fase; Reanimation Protocols de ${u.name} se activa.`, p); await game.reanimate(u, p, {}); } else await game.notify(`${eff.stratagem}: la unidad enemiga no estaba unravelling al inicio de la fase; sin efecto.`, p); }
    if (op.k === 'trapSelect') { const pl = game.players[p]; if (!pl.trapObj) { const all = (game.scenario.objectives || []).filter(o => o.role !== 'home' + (1 - p)); if (all.length) { const c = await game.ask('selectObjective', p, { options: all, reason: 'A Tempting Trap: tu Trap objective marker (hasta el final de la batalla)' }, () => all[0]); pl.trapObj = all.includes(c) ? c : all[0]; await game.notify(`A Tempting Trap: ${pl.trapObj.id ?? 'el objetivo elegido'} es tu Trap objective marker hasta el final de la batalla.`, p); } } }
    if (op.k === 'reviveAtPhaseEnd') {   // Staged Death: al final de la fase, el modelo destruido vuelve lo más cerca posible de donde cayó, fuera de Engagement Range, con la mitad de sus heridas iniciales
      const G = require('./geom'); const dead = u; const ms = dead.models.filter(m => m.destroyed); const key = '_revive' + game.turn + game.phase;
      if (!dead[key]) { dead[key] = true; const h = async g => { g.off && g.off('endOfPhase', h); if (dead._revived) return; dead._revived = true; const B = (g.scenario.board) || { w: 60, h: 44 }; const foes = g.enemies(dead.owner).filter(e => e.location === 'battlefield').flatMap(e => U.alive(e)); const others = g.units.filter(x => x !== dead && x.location === 'battlefield').flatMap(x => U.alive(x));
        let back = 0; for (const m of ms) { const x0 = m.x, y0 = m.y; let pos = null; for (let ring = 0; ring < 60 && !pos; ring++) for (let k = 0; k < 24 && !pos; k++) { const ang = k * Math.PI / 12, d = ring * 0.5, x = x0 + Math.cos(ang) * d, y = y0 + Math.sin(ang) * d, t = { ...m, x, y }; if (x < m.r || y < m.r || x > B.w - m.r || y > B.h - m.r) continue; if (others.some(q => Math.hypot(q.x - x, q.y - y) < q.r + m.r)) continue; if (foes.some(f => G.within(t, f, 2, 5))) continue; pos = { x, y }; }
          if (!pos) continue; m.x = pos.x; m.y = pos.y; m.destroyed = false; m.wounds = Math.max(1, Math.floor(m.prof.W / 2)); m.onBattlefield = true; m.pendingRemoval = false; back++; }
        if (back) { dead.destroyed = false; dead.destroyedFired = false; dead.destroyWindowOffered = false; dead.location = 'battlefield'; await g.notify(`${eff.stratagem || 'Staged Death'}: ${dead.name} vuelve al campo de batalla con la mitad de sus heridas iniciales.`, p); } else await g.notify(`${eff.stratagem || 'Staged Death'}: no hay sitio para colocar a ${dead.name}; no vuelve.`, p); };
        game.on('endOfPhase', h); } }
    if (op.k === 'enemyBS') {   // Symphony Of Suffering: cada unidad enemiga a ≤9" y visible para tu unidad hace un test de Battle-shock (−1 si tu unidad tiene op.kw)
      const env = game.env ? game.env() : null; const mod = op.kw && U.unitHas(u, op.kw) ? -1 : 0;
      for (const x of game.units.filter(y => y.owner !== p && y.location === 'battlefield' && U.alive(y).length && game.unitDist(u, y) <= op.range + 1e-9 && U.alive(u).some(m => { try { return T.unitVisible(m, y, env); } catch (er) { return true; } }))) {
        const roll = game.dice.twoD6() + mod; const ok = U.alive(x).map(m => m.prof.Ld).filter(l => l != null).some(l => roll >= l);
        if (!ok) { x.battleShocked = true; await game.trigger('battleShockFailed', x); }
        await game.notify(`${eff.stratagem || 'Estratagema'}: ${x.name} — test de battle-shock ${roll} → ${ok ? 'superado' : 'fallado'}.`, p);
      } }
    if (op.k === 'enemyD6MW') {   // Litany Of The Electromancer: D6 por cada unidad enemiga a ≤6" de modelos op.kw de tu unidad (+1 si es ELECTRO-PRIEST); con op.need+ sufre op.dmg MW
      { const G = require('./geom');
        const kwOf = m => { const c = (u.components || []).find(cc => (cc.models || []).includes(m)); return U.unitKeywords(c && c.unit ? c.unit : u); };   // palabras clave del modelo = las de su ficha (en una unidad adjunta, la del componente al que pertenece)
        const srcMs = U.alive(u).filter(m => kwOf(m).has(op.kw));
        for (const x of game.units.filter(y => y.owner !== p && y.location === 'battlefield' && U.alive(y).length && srcMs.some(m => U.alive(y).some(o => G.within(m, o, op.range, 5))))) {
          const bonus = op.bonusKw && srcMs.some(m => (kwOf(m).has(op.bonusKw) || kwOf(m).has(op.bonusKw + 'S')) && U.alive(x).some(o => G.within(m, o, op.range, 5))) ? 1 : 0;   // «adding 1 if that model is an ELECTRO-PRIEST»: el modelo CULT MECHANICUS a ≤ alcance de esa unidad
          const d = game.dice.d6(); const tot = d + bonus; let n = 0; if (tot >= op.need) n = op.dmg === 'D3' ? Math.ceil(game.dice.d6() / 2) : +op.dmg;
          await game.notify(`${eff.stratagem || 'Estratagema'}: ${x.name} — D6 ${d}${bonus ? '+1' : ''} → ${n ? n + ' heridas mortales' : 'sin efecto'}.`, p);
          if (n) { await require('./attack').mortalWoundsA(game.ctx(), x, n); await game.flushDestroyed(); } } } }
    if (op.k === 'rollMW' && !sel && eff.ctx && eff.ctx.mover) sel = eff.ctx.mover;
    if (op.k === 'rollMW' && sel) {
      const mine = U.alive(u).filter(m => U.alive(sel).some(o => require('./geom').within(m, o, 2, 5)));
      let n = op.count ?? mine.length; if (op.alt && U.unitKeywords(u).has(op.alt.kw)) n = op.alt.n;
      const rolls = []; let hits = 0; for (let i = 0; i < n; i++) { const r = game.dice.d6(); rolls.push(r); if (r >= op.need) hits++; }
      if (op.cap != null) hits = Math.min(hits, op.cap);
      await game.notify(`${u.name}: ${n} dados (${rolls.join(',')}) — ${hits} heridas mortales a ${sel.name}.`, p); if (op.healPer) for (let i = 0; i < hits; i++) { const ms = U.alive(u).filter(m => m.wounds < m.prof.W); if (!ms.length) break; const m = await game.ask('selectModel', p, { group: { models: ms } }, () => ms[0]); const mm = ms.includes(m) ? m : ms[0]; mm.wounds = Math.min(mm.prof.W, mm.wounds + op.healPer); }
      if (hits) { await require('./attack').mortalWoundsA(game.ctx(), sel, hits); await game.flushDestroyed(); }
    }

    if (op.k === 'embark') {
      const ign = eff.ops.some(o2 => o2.k === 'embark.afterDisembark');
      const ts = game.units.filter(t => t.owner === p && t.location === 'battlefield' && t !== u && U.alive(t).length && t.capacity && (!op.tkw || op.tkw.split(' ').every(w => U.unitKeywords(t).has(w))) && (!op.noEngaged || !game.engaged(u)) && game.canEmbark(u, t, { dist: op.dist, ignoreSetUp: ign }));
      if (!ts.length) await game.notify(`${u.name}: no hay ningún transporte donde pueda embarcar.`, p);
      else { const c = await game.ask('selectTransport', p, { unit: u, options: ts, reason: eff.stratagem }, () => ts[0]); const t = ts.includes(c) ? c : ts[0]; await game.embark(u, t); eff.embarked = true; await game.notify(`${u.name} embarca en ${t.name}.`, p); }
    }
    if (op.k === 'charge.reselect') { const at = eff.ctx && eff.ctx.attacker; if (eff.embarked && at) { at.flags.reselectTargets = true; await game.notify(`${at.name}: el rival puede seleccionar nuevos objetivos para esa carga.`, 1 - p); } continue; }

    if (op.k === 'disembark.self') { game.tf(u.embarkedIn || u).advanced = false; const ok = await game.disembarkMove(u, p, {}); eff.disembarked = ok; if (!ok) await game.notify(`${u.name}: no pudo desembarcar.`, p); continue; }
    if (op.k === 'disembark.shoot') {
      const at = eff.ctx && eff.ctx.attacker;
      if (!eff.disembarked) { await game.notify(`${u.name}: sin desembarco no puede disparar.`, p); continue; }
      if (!at || !U.alive(at).length) { await game.notify(`${u.name}: no hay unidad enemiga contra la que disparar.`, p); continue; }
      const types = game.shootingTypes(u); const t = types.length ? await game.ask('selectShootingType', p, { unit: u, types }, () => types[0]) : null; const type = types.includes(t) ? t : types[0];
      if (type) { await game.notify(`${u.name} dispara con disparo normal, solo contra ${at.name}.`, p); await game.shoot(u, type, { onlyTarget: at }); } else await game.notify(`${u.name}: no puede disparar.`, p); continue;
    }
    if (op.k === 'disembark') {
      const ds = eff.ops.find(o2 => o2.k === 'disembark.set');
      const cands = (u.embarked || []).filter(x => U.alive(x).length && (!op.kw || op.kw.split(' ').every(w => U.unitKeywords(x).has(w)) || U.unitKeywords(x).has(op.kw)));
      if (!cands.length) await game.notify(`${u.name}: no lleva ninguna unidad embarcada.`, p);
      else {
        const c = await game.ask('selectEmbarkedUnit', p, { transport: u, options: cands, reason: eff.stratagem }, () => cands[0]); const du = cands.includes(c) ? c : cands[0];
        game.tf(u).advanced = false; game.tf(u).fellBack = false;                          // "como si fuera tu fase de Movimiento"
        const ok = await game.disembarkMove(du, p, ds ? { dist: ds.dist, allowEngaged: ds.engaged } : {});
        if (ok && eff.ops.some(o2 => o2.k === 'disembark.noCharge')) { game.tf(du).noCharge = true; await game.notify(`${du.name}: no puede declarar una carga este turno.`, p); }
        if (ok && op.thenSurge) { await game.notify(`${du.name}: tras desembarcar hace un movimiento de oleada (surge) de hasta ${op.thenSurge}".`, p); await game.surgeMove(du, p, game.dice.expr(op.thenSurge)); }
        if (ok && op.thenShoot) {
          const at = eff.ctx && eff.ctx.attacker;
          if (at && U.alive(at).length) { const types = game.shootingTypes(du); const t = types.length ? await game.ask('selectShootingType', p, { unit: du, types }, () => types[0]) : null; const type = types.includes(t) ? t : types[0];
            if (type) { await game.notify(`${du.name} desembarca y dispara solo contra ${at.name}.`, p); await game.shoot(du, type, { onlyTarget: at }); } else await game.notify(`${du.name}: no puede disparar tras desembarcar.`, p); }
        }
      }
    }

    if (op.k === 'setUpAway') {
      const nc = op.noCharge || eff.ops.some(o2 => o2.k === 'setUpAway.noCharge');
      if (u.location !== 'reserves') await game.notify(`${u.name}: no está en reservas.`, p);
      else { const ok = await game.ingressMove(u, p, { awayDist: op.dist, altDist: op.altDist, altKw: op.altKw, noCharge: nc }); await game.notify(ok ? `${u.name} llega desde reservas por estratagema.` : `${u.name}: no se pudo colocar.`, p); }
    }

    if (op.k === 'issueOrderNow') { if (game.issueOrderNow && (await game.issueOrderNow(u, op.n || 1))) {} else await game.notify(`${u.name}: no hay ningún OFFICER que pueda emitir una Orden.`, p); }
    if (op.k === 'chargeNow') {
      const foes = game.enemies(p).filter(x => x.location === 'battlefield' && U.alive(x).length && game.unitDist(u, x) <= op.within && (!op.onlyFellBack || (game.tf(x) && game.tf(x).fellBack)));
      if (!foes.length) await game.notify(`${u.name}: no hay enemigos a ${op.within}" para cargar.`, p);
      else await game.resolveCharge(u, p, { onlyTargets: foes, targetRange: op.within, cap6: !!op.cap6, noBonus: eff.ops.some(o2 => o2.k === 'chargeNow.noBonus') });
    }
    if (op.k === 'selectObj') {
      const sc = game.scenario, obs = (sc.objectives || []).filter(o => (!op.mine || o.controller === p) && (!op.near || U.alive(u).some(m => T.inRange(m, o, sc))));
      if (obs.length) { const c = await game.ask('selectObjective', p, { options: obs, reason: eff.stratagem }, () => obs[0]); eff.selObj = obs.includes(c) ? c : obs[0]; }
    }
    if (op.k === 'objFilter') { eff.objFilter = Object.assign(eff.objFilter || {}, op); delete eff.objFilter.k; }
    if (op.k === 'obj.secure' && !eff.selObj && eff.objFilter) {
      const sc = game.scenario, f = eff.objFilter, subj = (eff.ctx && eff.ctx.unit) || u;
      const obs = (sc.objectives || []).filter(o => (!f.noEnemy || !game.enemies(p).some(e => e.location === 'battlefield' && U.alive(e).some(m => (!f.exclKw || !U.unitKeywords(e).has(f.exclKw)) && T.inRange(m, o, sc)))) && (!f.wasControlling || (o.controlling || []).includes(subj)));
      if (obs.length) { const c = await game.ask('selectObjective', p, { options: obs, reason: eff.stratagem }, () => obs[0]); eff.selObj = obs.includes(c) ? c : obs[0]; }
      else await game.notify('No hay ningún objetivo que cumpla las condiciones: el efecto no tiene lugar.', p);
    }
    if (op.k === 'obj.corrupt') {
      const sc = game.scenario; let o = eff.selObj; if (!o) { const obs = (sc.objectives || []).filter(x => x.controller === p && U.alive(u).some(m => T.inRange(m, x, sc))); if (!obs.length) { await game.notify(`${eff.stratagem}: no hay ningún objetivo bajo tu control a su alcance.`, p); continue; } const c = await game.ask('selectObjective', p, { options: obs, reason: eff.stratagem }, () => obs[0]); o = obs.includes(c) ? c : obs[0]; }
      o.corrupted = p; await game.notify(`${eff.stratagem}: el marcador de objetivo queda Corrupted (sigue bajo tu control hasta que el rival lo controle al inicio o final de un turno).`, p);
      if (!game._corruptHook) { game._corruptHook = true; for (const ev of ['startOfTurn', 'endOfTurn']) game.on(ev, async () => { for (const ob of (game.scenario.objectives || [])) if (ob.corrupted != null) ob.corruptCheck = true; game.updateObjectives(); for (const ob of (game.scenario.objectives || [])) { ob.corruptCheck = false; } }); }
      continue; }
    if (op.k === 'obj.corruptShadow') {
      const sh = game.shadowOfChaos && game.shadowOfChaos[p]; if (!sh || sh._corrupt) continue; const G = require('./geom');
      sh._corrupt = true; sh.ext.push(u2 => (game.scenario.objectives || []).some(ob => ob.corrupted === p && ob.controller === p && U.alive(u2).some(m => G.hdist(m, { x: ob.x, y: ob.y }) <= op.dist + 1e-9))); continue; }
    if (op.k === 'obj.mutate' && eff.selObj) {
      eff.selObj.mutated = p; await game.notify(`${eff.stratagem}: el marcador de objetivo queda mutado.`, p);
      if (!game._mutHook) { game._mutHook = true; const T2 = require('./terrain');
        const chk = async (g, e) => { if (!e || e.location !== 'battlefield') return; for (const o of (g.scenario.objectives || [])) { if (o.mutated == null || o.controller !== o.mutated || e.owner === o.mutated) continue; if (!U.alive(e).some(m => T2.inRange(m, o, g.scenario))) continue; const r = g.dice.d6 ? g.dice.d6() : g.dice.expr('D6'); await g.notify(`Mutate Landscape: ${e.name} termina su movimiento junto al objetivo mutado, tirada ${r}.`, o.mutated); if (r >= 4) { const n = g.dice.expr('D3'); await g.notify(`${e.name} sufre ${n} heridas mortales.`, o.mutated); await require('./attack').mortalWoundsA(g.ctx(), e, n); await g.flushDestroyed(); } } };
        game.on('unitMoved', async (g, e, type) => { if (['normal', 'advance', 'fallback'].includes(type)) await chk(g, e); });
        game.on('chargeMoveEnded', async (g, e) => chk(g, e));
        game.on('endOfPhase', async () => { for (const o of (game.scenario.objectives || [])) if (o.mutated != null && o.secured == null && o.controller !== o.mutated) o.mutated = null; }); }
    }
    if (op.k === 'obj.secureTurn' && !eff.selObj) {   // sin frase previa de selección: un objetivo bajo tu control al alcance de la unidad
      const sc = game.scenario, obs = (sc.objectives || []).filter(o => o.controller === p && U.alive(u).some(m => T.inRange(m, o, sc)));
      if (obs.length) { const c = await game.ask('selectObjective', p, { options: obs, reason: eff.stratagem }, () => obs[0]); eff.selObj = obs.includes(c) ? c : obs[0]; } else await game.notify(`${eff.stratagem}: no hay ningún objetivo bajo tu control a su alcance.`, p);
    }
    if (op.k === 'obj.secureTurn' && eff.selObj) { eff.selObj.securedTurn = p; eff.selObj.controller = p; await game.notify(`Objetivo bajo tu control hasta que el rival lo controle al inicio o al final de cualquier turno.`, p); }
    if (op.k === 'obj.secure' && eff.selObj) { eff.selObj.secured = p; eff.selObj.controller = p; await game.notify(`Objetivo asegurado para el jugador ${p + 1} hasta que el rival tenga mayor Nivel de Control al final de una fase.`, p); }

    if (op.k === 'sel.detection' && sel) for (const m of sel.models) { const old = m.mods.detectionRange; m.mods.detectionRange = (old ?? 15) + op.n; eff.undo.push(() => { m.mods.detectionRange = old; }); }
    if (op.k === 'sel.moveMod' && sel) { sel.flags.moveBonus = (sel.flags.moveBonus || 0) + op.n; eff.undo.push(() => { sel.flags.moveBonus -= op.n; }); }
    if (op.k === 'sel.moveMW' && sel) { sel.flags.moveMW = (sel.flags.moveMW || 0) + 1; eff.undo.push(() => { sel.flags.moveMW -= 1; }); }
    if (op.k === 'sel.noCover' && sel) { sel.flags.noCover = (sel.flags.noCover || 0) + 1; eff.undo.push(() => { sel.flags.noCover -= 1; }); }
    if (op.k === 'state' && op.scannedBy) {   // «When an enemy unit is auspex scanned as a result of those attacks this turn»: unidades escaneadas este turno por la unidad objetivo de la estratagema
      for (const tg of game.units.filter(x => x.owner !== p && x.location === 'battlefield' && U.alive(x).length && x.flags && x.flags.auspexBy && x.flags.auspexBy.unit === u && x.flags.auspexBy.turn === game.turn && !(op.notKw && op.notKw.some(k => U.unitKeywords(x).has(k))))) {
        const child = { vs: u, target: tg, player: eff.player, turn: game.turn, round: game.round, phase: game.phase, stratagem: eff.stratagem + ' (' + op.name + ')', ops: op.ops.map(o => ({ ...o })), duration: op.dur || 'phase', undo: [], text: op.name }; (game.activeEffects ||= []).push(child); applyOps(game, child); await game.notify(`${tg.name} está ${op.name}.`, p); } }
    else if (op.k === 'state') { const tg = op.onSel ? sel : u; if (tg && (op.gate !== 'bsFailed' || eff.bsFailed) && (op.gate !== 'spent' || eff.spent > 0) && (!op.gateKw || engKw(game, tg, op.gateKw))) { const child = { target: tg, player: eff.player, turn: game.turn, round: game.round, phase: game.phase, stratagem: eff.stratagem + ' (' + op.name + ')', ops: op.ops.map(o => ({ ...o })), duration: op.dur || 'phase', undo: [], text: op.name }; (game.activeEffects ||= []).push(child); applyOps(game, child); refreshNurgle(game); await game.notify(`${tg.name} está ${op.name}.`, p); await game.trigger('stateApplied', tg, op.name, u, child); } }
    if (op.k === 'sel.hazardous' && sel) { const key = op.psychic ? 'hazardPsychic' : 'hazardAll'; sel.flags[key] = true; eff.undo.push(() => { delete sel.flags[key]; }); }
    if (op.k === 'sel.sixesMortal' && sel) { const rolls = U.alive(sel).map(() => game.dice.d6()); const hits = rolls.filter(r => r === 6).length * op.n; await game.notify(`${eff.stratagem}: ${rolls.join(',')} → ${hits} heridas mortales a ${sel.name}.`, p); if (hits) { await require('./attack').mortalWoundsA(game.ctx(), sel, hits); await game.flushDestroyed(); } }
    if (op.k === 'mwEach') {
      const foes = game.enemies(p).filter(x => x.location === 'battlefield' && U.alive(x).length && (op.within ? game.unitDist(u, x) <= op.within : game.engagedWith(u).includes(x)));
      const bn = op.bonus && (U.unitKeywords(u).has(op.bonus.kw) || String(u.name || '').toUpperCase().includes(op.bonus.kw) || (u.components || []).some(c => String(c.name || '').toUpperCase().includes(op.bonus.kw)) || U.alive(u).some(m => String(m.name || '').toUpperCase().includes(op.bonus.kw))) ? op.bonus.n : 0;
      for (const x of foes) { const r = game.dice.d6() + bn; const n = r >= op.need ? game.dice.expr(op.dice) : 0; await game.notify(`${eff.stratagem}: ${x.name} tira ${r} → ${n} heridas mortales.`, p); if (n) { await require('./attack').mortalWoundsA(game.ctx(), x, n); await game.flushDestroyed(); } }
    }
    if (op.k === 'sel.ldRoll' && sel) { const roll = game.dice.twoD6(); const lds = U.alive(sel).map(m => m.prof.Ld).filter(x => x != null); const ok = lds.some(l => roll >= l); eff.bsFailed = !ok; await game.notify(`${sel.name}: tirada de liderazgo ${roll} → ${ok ? 'superada' : 'fallada'}.`, 1 - sel.owner === p ? p : sel.owner); }
    if (op.k === 'sel.battleshock' && sel) { const dice = game.dice; const extra = eff.ops.filter(o2 => o2.k === 'bs.modKw' && (!o2.kw || o2.kw.some(k => U.unitHas(u, k)))).reduce((a2, o2) => a2 + o2.n, 0) + (op.halfMod && U.atOrBelowHalf(sel) ? op.halfMod : 0) + (op.killedMod && u.flags.killedUnits && u.flags.killedUnits.has(sel) ? op.killedMod : 0); const roll = dice.twoD6() + op.mod + extra + (op.belowHalfMod && U.strengthState(sel).belowHalf ? op.belowHalfMod : 0) + (op.noRepeat ? (sel.flags.bsFXTurn = game.turn, 0) : 0) + (op.nearMod && game.unitDist(u, sel) <= op.nearMod.d + 1e-9 ? op.nearMod.n : 0); const lds = U.alive(sel).map(m => m.prof.Ld).filter(x => x != null); const ok = lds.some(l => roll >= l); if (!ok) { sel.battleShocked = true; await game.trigger('battleShockFailed', sel); } eff.bsFailed = !ok; await game.notify(`${sel.name}: test de battle-shock ${roll} → ${ok ? 'superado' : 'fallado'}.`, 1 - sel.owner === p ? p : sel.owner); }
    if (op.k === 'sel.chargeMod' && ((op.ifSelfKw && !U.unitHas(u, op.ifSelfKw)) || (op.unlessSelfKw && U.unitHas(u, op.unlessSelfKw)))) { /* no aplica a esta unidad */ }
    else if (op.k === 'sel.chargeMod' && sel && op.noStack) { const old = sel.flags.chargeMod || 0; if (op.n < old) { sel.flags.chargeMod = op.n; eff.undo.push(() => { sel.flags.chargeMod = old; }); } }
    else if (op.k === 'sel.chargeMod' && sel) { sel.flags.chargeMod = (sel.flags.chargeMod || 0) + op.n; eff.undo.push(() => { sel.flags.chargeMod -= op.n; }); }
  }
}

const eligible = (u, action, after) => (u.flags.elig || []).some(o => {
  if (o._e && !gateOk(o._e, o)) return false;
  if (o.needFn && !o.needFn()) return false;   // condición dinámica (p. ej. Celerity: disciplina activa)
  if (!(o.after === after || o.after === 'any')) return false;
  const acts = o.do === 'shoot and declare a charge' ? ['shoot', 'declare a charge'] : o.do.split('+');
  if (!acts.includes(action)) return false;
  if (o.either) { const t = u.turn || {}; if (action === 'shoot' && t.declaredCharge) return false; if (action === 'declare a charge' && t.shot) return false; }
  return true;
});
async function processEndGains(game) {
  const list = (game.endPhaseGains || []).splice(0);
  for (const g of list.filter(x => x.revive)) { const m = g.revive; if (!m.destroyed) continue; if (g.th) { const r0 = game.dice.d6(); await game.notify(`${g.name}: ${m.unit.name} tira D6 para volver al campo: ${r0} (necesita ${g.th}+).`, g.player); if (r0 < g.th) continue; } if (g.wExpr) g.wounds = game.dice.expr(g.wExpr); const pos = reviveSpot(game, g.unit, m);
    if (!pos) { await game.notify(`${g.name}: no hay sitio para volver a colocar el modelo fuera de Engagement Range.`, g.player); continue; }
    m.x = pos.x; m.y = pos.y; m.destroyed = false; m.wounds = g.wounds ? Math.min(g.wounds, m.prof.W) : m.prof.W; m.onBattlefield = true; m.pendingRemoval = false; if (g.unit.location !== 'battlefield') g.unit.location = 'battlefield'; await game.notify(`${g.name}: ${g.unit.name} vuelve a colocarse con todas sus heridas.`, g.player); }
  for (const g of list.filter(x => !x.revive)) { if (g.unit.location !== 'battlefield' || !U.alive(g.unit).length || (g.kw && !U.unitKeywords(g.unit).has(g.kw))) continue; const pl = game.players[g.player]; pl.res ||= {}; pl.res[g.name] = (pl.res[g.name] || 0) + g.n; await game.notify(`${g.unit.name}: ganas ${g.n} ${g.name} (total ${pl.res[g.name]}).`, g.player); }
}

// ===== familia 4: ataques condicionales (frase a frase) =====
const UP = 'until the end of the (?:phase|turn),? ';
add(new RegExp('^' + UP + '(ranged |melee )?weapons equipped by models in your units have the \\[?(' + ABIL + ')\\]? ability\\.?$', 'i'), m => [{ k: 'atk.abil', scope: m[1] ? m[1].trim().toLowerCase() : 'all', abil: m[2].toUpperCase() }]);
add(/^until the end of the phase, each time a model in your unit makes an attack that targets a visible enemy unit \(excluding \[?AIRCRAFT\]? ?\) within your opponent's deployment zone, you can re-roll the Hit roll\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all', cond: { notKw: ['AIRCRAFT'], zoneT: true } }]);
add(/^until the end of the phase, each time a model in your unit makes an attack, if that model's unit is within range of one or more objective markers or the target unit is within range of one or more objective markers, improve the Armour Penetration characteristic of that attack by 1\.?$/i, () => [{ k: 'atk.mod', scope: 'all', stat: 'ap', n: 1, cond: { objEither: true } }]);
add(/^until the end of the phase, each time a model in your unit makes an attack that targets a \[?(MONSTER|VEHICLE)\]? or \[?(MONSTER|VEHICLE)\]? unit, add 1 to the Damage characteristic of that attack\.?$/i, m => [{ k: 'atk.mod', scope: 'all', stat: 'd', n: 1, cond: { kw: [m[1].toUpperCase(), m[2].toUpperCase()] } }]);
add(/^until the end of the phase, each time a model in your unit makes an attack that targets an enemy unit that contains (\d+) or more models, that attack has the \[?(SUSTAINED HITS \d)\]? ability\.?$/i, m => [{ k: 'atk.abil', scope: 'all', abil: m[2].toUpperCase(), cond: { minModels: +m[1] } }]);
add(new RegExp('^' + UP + '(ranged )weapons equipped by models in your unit have the \\[?(' + ABIL + ')\\]? ability while targeting an enemy unit within (\\d+)"\\.?$', 'i'), m => [{ k: 'atk.abil', scope: 'ranged', abil: m[2].toUpperCase(), cond: { within: +m[3] } }]);
add(/^until the end of the phase, each time a model in your unit makes an attack, a Critical Hit is scored on an unmodified Hit roll of 5\+, instead of only a 6\.?$/i, () => [{ k: 'atk.crit', what: 'hit', n: 5 }]);
add(/^until the end of the phase, each time a model in your unit makes an attack, if the Strength characteristic of that attack is less than the highest Toughness characteristic of models in the target unit, add 1 to the Wound roll\.?$/i, () => [{ k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, cond: { sLtT: true } }]);
add(/^until the end of the phase, each time a model in your unit makes an attack, re-roll a Wound roll of 1, or, re-roll the Wound roll instead if your unit is an? \[?([A-Z ]+?)\]?\.?$/i, m => [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 1 }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 'all', self: { unitKw: [m[1].toUpperCase()] } }]);
add(/^until the end of the phase, each time a model in your unit makes an attack, re-roll a Wound roll of 1, and, if it ?is an? \[?([A-Z ]+?)\]? unit, re-roll a Hit roll of 1\.?$/i, m => [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 1 }, { k: 'atk.rr', scope: 'all', what: 'hit', v: 1, self: { unitKw: [m[1].toUpperCase()] } }]);


add(/^until the end of the phase, the attacks characteristic of any armoured feet melee weapons equipped by your model is (\d+), the attacks characteristic of any titanic feet melee weapons equipped by your model is (\d+), and improve the armour penetration characteristic of those weapons by (\d)\.?$/i, m => [   // Thunderstomp (Valourstrike Lance)
  { k: 'wep.setA', scope: 'melee', wname: '^armoured feet$', n: +m[1] }, { k: 'wep.setA', scope: 'melee', wname: '^titanic feet$', n: +m[2] },
  { k: 'atk.mod', scope: 'melee', stat: 'ap', n: +m[3], cond: { fn: (g, att, model, tgt, w) => /^(armoured|titanic) feet$/i.test(String((w && w.name) || '')) } }]);
add(/^until the end of the turn, your unit is eligible to shoot in a turn in which it advanced or fell back, and bolt pistols, boltguns and combi-bolters equipped by models in your unit have the \[?devastating wounds\]? ability while your unit has not already inflicted (\d+) wounds this turn using that ability\.?$/i, m => [   // Black Crusade (Veterans of the Long War)
  { k: 'unit.elig', do: 'shoot', after: 'advanced' }, { k: 'unit.elig', do: 'shoot', after: 'fellback' },
  { k: 'atk.devCap', n: +m[1], scope: 'ranged', cond: { fn: (g, att, model, tgt, w) => /^(bolt pistol|boltgun|combi-bolter)$/i.test(String((w && w.name) || '')) } }]);
add(/^until the end of the phase, each time an enemy unit \(excluding \[?monsters\]? and \[?vehicles\]?\) that is within engagement range of your unit falls back, all models in that enemy unit must take a desperate escape test\.?$/i, () => [{ k: 'unit.forceDesperate', excl: ['MONSTER', 'VEHICLE'], hazMinus: true }]);   // Feeding Frenzy (Soulforged Warpack)
add(/^when doing so, if that enemy unit is battle-shocked, subs?tract 1 from each of those tests\.?$/i, () => [{ k: 'unit.forceDesperate', excl: ['MONSTER', 'VEHICLE'], hazMinus: true }]);
add(/^until the end of the phase, add 1 to the attacks characteristic of ranged weapons equipped by models in your unit while targeting an enemy unit within half range\.?$/i, () => [{ k: 'wep.A', scope: 'ranged', n: 1, nFn: (g, u, model, w, tgt) => { const r = parseFloat(String(w && w.range)); return !!(model && tgt && r > 0 && U.alive(tgt).some(tm => require('./geom').hdist(model, tm) <= r / 2 + 1e-9)) ? 1 : 0; } }]);   // Furious Fusillade (Siege Regiment)
add(/^until the end of the phase, ranged weapons equipped by your \[?armiger\]? models have the \[?rapid fire 1\]? ability\.?$/i, () => [{ k: 'atk.abil', scope: 'ranged', abil: 'RAPID FIRE 1', selfKw: 'ARMIGER' }]);   // Thin Their Ranks (Spearhead-At-Arms)
add(/^until the end of the phase, your \[?armiger\]? models are eligible to shoot in a turn in which they \[?fell back\]?\.?$/i, () => [{ k: 'unit.elig', do: 'shoot', after: 'fellback' }]);   // Mantle Of The Mentor (Spearhead-At-Arms)
add(/^your unit['’]s \[?torrent ranged attacks\]? have \[?blast 1\]?\.?$/i, () => [{ k: 'atk.abil', scope: 'ranged', abil: 'BLAST 1', cond: { fn: (g, att, model, tgt, w) => !!(w && require('./weapons').has(w, 'TORRENT').length) } }]);   // Synchronised Inferno (Silent Hunters)
add(/^your unit['’]s boltgun weapons have: \[?rapid fire 2\]?\. \+1 ap\.?$/i, () => { const cond = { fn: (g, att, model, tgt, w) => /^boltgun$/i.test(String((w && w.name) || '')) }; return [{ k: 'atk.abil', scope: 'ranged', abil: 'RAPID FIRE 2', cond }, { k: 'atk.mod', scope: 'ranged', stat: 'ap', n: 1, cond }]; });   // Umbral Prosecution (Silent Hunters)
add(/^until the end of the phase, each time a model in any of those selected units makes an attack, an unmodified \[?hit roll\]? of 5\+ scores a critical hit\.?$/i, () => [{ k: 'atk.crit', what: 'hit', n: 5 }]);   // Adrenal Surge (Invasion Fleet)
add(/^until the end of the phase, each time an enemy model within \[?engagement range\]? of your unit selects its targets, it must select your unit as the target of all of its attacks\.?$/i, () => [{ k: 'unit.taunt', mode: 'must' }]);   // Angel's Sacrifice (The Angelic Host)
add(/^until the end of the phase, each time your model makes a \[?normal\]? or \[?advance move\]?, it can move horizontally through \[?terrain features\]?\.?$/i, () => [{ k: 'unit.mtm', types: ['normal', 'advance'], models: false, enemyOnly: false, excl: [], terrain: true }]);   // Gauntlet Of The God-Emperor (Godhammer Assault Force)
add(/^until the end of the phase, models in your unit can move horizontally through models and \[?terrain features\]?\.?$/i, () => [{ k: 'unit.moveThrough' }, { k: 'unit.mtm', types: ['normal', 'advance', 'fallback', 'charge'], models: true, enemyOnly: false, excl: [], terrain: true }]);   // Dimensional Tunnel (Starshatter Arsenal)
add(/^until the end of your next fight phase, weapons equipped by models in your unit have the \[?sustained hits 1\]? and \[?ignores cover\]? abilities\.?$/i, () => [{ k: 'atk.abil', scope: 'all', abil: 'SUSTAINED HITS 1' }, { k: 'atk.abil', scope: 'all', abil: 'IGNORES COVER' }]);   // Enfilading Emergence (Subterranean Assault)
add(/^until the end of the battle, each time an enemy unit takes a \[?battle-shock\]? or \[?leadership test\]?, subtract 1 from the result\.?$/i, () => [{ k: 'game.bsEnemyMinus', n: 1 }]);   // Your Time Is Nigh (Obeisance Phalanx)
add(/^your \[?transport\]? can make a \[?normal move\]? of up to (\d+)["”]\.?$/i, m => [{ k: 'move', type: 'normal', dist: +m[1], unengaged: false }]);   // Swift Interception (Mechanised Assault)
add(/^until the end of the phase, each time an attack targets one of those units from your army, subtract 1 from the wound roll\.?$/i, () => [{ k: 'def.mod', stat: 'to wound', n: -1 }]);   // Baleful Halo (Rad-Zone Corps)
add(/^until the end of the phase, both of those units have the \[?stealth\]? ability and the \[?benefit of cover\]?\.?$/i, () => [{ k: 'unit.abil', abil: 'STEALTH' }, { k: 'unit.flag', flag: 'benefitCover' }]);   // Incense Exhausts (Explorator Maniple)
add(/^each \[?visible\]? friendly \[?battle-shocked ([A-Z ]+?)\]? unit within (\d+)["”] of your unit is no longer battle-shocked\.?$/i, m => [{ k: 'unit.unshockNear', kw: m[1].trim(), range: +m[2] }]);   // Living Up To Legend (Heroes of the Uprising)
add(/^until the end of the turn, attacks that target your unit with a s greater than your unit['’]s t have -(\d) to wound rolls\.?$/i, m => [{ k: 'def.mod', stat: 'to wound', n: -m[1], cond: 'S>T' }]);   // Unwavering Phalanx (Rubricae Phalanx)
add(/^your unit['’]s \[?character\]? models['’] \[?melee attacks\]? have: \+1 a\. \+2 s\.?$/i, () => { const ch = m => !!(m && U.modelKw(m).includes('CHARACTER')); return [{ k: 'wep.A', scope: 'melee', n: 1, nFn: (g, u, model) => ch(model) ? 1 : 0 }, { k: 'atk.mod', scope: 'melee', stat: 's', n: 2, cond: { fn: (g, att, model) => ch(model) } }]; });   // Aspire To Infamy (Vessels of Wrath)
add(/^until the end of the phase, each time an attack is allocated to a model in your unit \(excluding \[?psyker\]? models\), subtract (\d) from the damage characteristic of that attack\.?$/i, m => [{ k: 'def.dmg', n: -m[1], excl: 'PSYKER' }]);   // Implacable Guardians (Rubricae Phalanx)
add(/^until the end of the phase, add 1 to charge rolls made for your unit for each other \[?([A-Z ]+?)\]? unit from your army that made a charge move this phase \(to a maximum of \+(\d)\)\.?$/i, m => [{ k: 'unit.chargeDyn', kw: m[1].trim(), max: +m[2] }]);   // From All Sides (Deceptors)
add(/^until the end of the phase, each time an enemy unit selects your unit as a target of a charge, subtract (\d) from the \[?charge roll\]? \(this is not cumulative with any other negative modifiers to that charge roll\)\.?$/i, m => [{ k: 'unit.chargePenalty', n: +m[1] }]);   // Siegecraft (Fellhammer Siege-host)
add(/^until the end of the phase, each time your unit declares a charge, if one or more targets of that charge are within \[?engagement range\]? of one or more friendly units, add (\d) to the \[?charge roll\]?\.?$/i, m => [{ k: 'unit.chargeFriendEng', n: +m[1] }]);   // Spreading Madness (Cursed Legion)
add(/^your unit['’]s ranged attacks have: have \+(\d+)["”]r\.?$/i, m => [{ k: 'wep.R', scope: 'ranged', n: +m[1] }]);   // Kraken Rounds (Deathwatch Support)
add(/^(?:your unit['’]s ranged attacks have: )?have \+(\d) s\.?$/i, m => [{ k: 'atk.mod', scope: 'ranged', stat: 's', n: +m[1] }]);
add(/^that enemy unit must make a battle-shock roll, with -(\d) to that battle-shock roll\.?$/i, m => [{ k: 'sel.battleshock', mod: -m[1] }]);   // Dread Crusaders (Vow-sworn Crusaders)
add(/^when making that pile-in\/consolidation move, your unit can move up to d3\+3["”]\.?$/i, () => [{ k: 'unit.pileDist', expr: 'D3+3' }]);   // Devout Push (Vow-sworn Crusaders)
add(/^those selected units can each make a \[?normal move\]? of up to (\d+)["”]\.?$/i, m => [{ k: 'move', type: 'normal', dist: +m[1], unengaged: false }]);   // Hypersensory Scillia (Vanguard Onslaught)
add(/^until the end of the phase, weapons equipped by models in your unit have the \[?sustained hits 1\]? ability, and if your unit contains (\d+) or more models, each time a model in your unit makes an attack, an unmodified \[?hit roll\]? of 5\+ scores a critical hit\.?$/i, m => [{ k: 'atk.abil', scope: 'all', abil: 'SUSTAINED HITS 1' }, { k: 'atk.crit', what: 'hit', n: 5, cond: { fn: (g, att) => !!att && U.alive(att).length >= +m[1] } }]);   // Swarming Masses (Unending Swarm)
add(/^your unit immediately regenerates \(see \[?feed the swarm\]? ?\)\.?$/i, () => [{ k: 'unit.regen', harvFixed: 3 }]);   // Rapacious Hunger (Assimilation Swarm): la 2.ª frase fija 3 heridas si es HARVESTER
add(/^when doing so, if your unit is a \[?harvester\]? unit and you choose for one model to regain up to d3 lost wounds, that model regains up to 3 lost wounds instead\.?$/i, () => [{ k: 'noop' }]);
add(/^regenerate one friendly \[?tyranids\]? unit within (\d+)["”] of your \[?harvester\]? unit \(see \[?feed the swarm\]? \)\.?$/i, m => [{ k: 'unit.regenNear', range: +m[1] }]);   // Reclaim Biomass (Assimilation Swarm)
add(/^you can return up to (d3\+3) \[?destroyed\]? models to each of the selected units\.?$/i, m => [{ k: 'unit.returnDead', expr: m[1].toUpperCase() }]);   // Endless Swarm (Invasion Fleet)
add(/^one model in your unit regains up to (d3\+1) lost wounds, or you can return up to d3\+1 destroyed models with a wounds characteristic of 1 to your unit, with their full wounds remaining, instead\.?$/i, m => [{ k: 'unit.healOrReturn', expr: m[1].toUpperCase() }]);   // Replenishing Swarms (Subterranean Assault)
add(/^your unit['’]s melee attacks \(excluding those made by \[?character\]? models\) have \+2 a\.?$/i, () => [{ k: 'wep.A', scope: 'melee', n: 2, nFn: (g, u, model) => model && U.modelKw(model).includes('CHARACTER') ? 0 : 2 }]);   // Avenge The Fallen (Honoured Companions)
add(/^your unit['’]s melee attacks that target a unit with a t greater than this unit['’]s t have \+1 to wound rolls\.?$/i, () => [{ k: 'atk.mod', scope: 'melee', stat: 'to wound', n: 1, cond: { fn: (g, att, model, tgt) => !!(att && tgt && U.alive(tgt).length && U.alive(att).length && Math.max(...U.alive(tgt).map(m => m.prof.T)) > Math.max(...U.alive(att).map(m => m.prof.T))) } }]);   // Slayers Of Nightmares (Emissaries Imperatus)
add(/^when making that pile-in move, your unit can move up to d3\+3["”]\.?$/i, () => [{ k: 'unit.pileDist', expr: 'D3+3' }]);   // Lightning Wrath (Dread Host)
add(/^until the end of the turn, your unit can ignore modifiers to your unit['’]s:? ?m\.? ?advance rolls and charge rolls\.?$/i, () => [{ k: 'unit.flag', flag: 'ignoreNegMods' }]);   // Inexorable (Solar Watch)
add(/^until the end of the turn, your unit can ignore any or all modifiers to its move characteristic and to advance rolls made for it, and ranged weapons equipped by models in your unit have the \[?assault\]? ability\.?$/i, () => [{ k: 'unit.flag', flag: 'ignoreNegMods' }, { k: 'atk.abil', scope: 'ranged', abil: 'ASSAULT' }]);   // Inexorable Advance (Rubricae Phalanx)
add(/^until the end of the turn, your unit can ignore modifiers to your unit['’]s:\s*(?:m\.?)?$/i, () => [{ k: 'unit.flag', flag: 'ignoreNegMods' }]);   // Inexorable (Solar Watch): cabecera de las viñetas
add(/^m\.?$/i, () => [{ k: 'noop' }]);
add(/^(?:until the end of the turn, your unit can ignore modifiers to your unit['’]s:\s*)?advance rolls and charge rolls\.?$/i, () => [{ k: 'noop' }]);
add(/^until the end of the phase, improve the attacks and weapon skill characteristics of melee weapons equipped by models \(excluding \[?characters?\]? ?\) in your unit by 1 and those weapons have the \[?hazardous\]? ability\.?$/i, () => { const nc = m => !(m && U.modelKw(m).includes('CHARACTER')); return [{ k: 'wep.A', scope: 'melee', n: 1, nFn: (g, u, model) => nc(model) ? 1 : 0 }, { k: 'atk.mod', scope: 'melee', stat: 'ws', n: 1, cond: { fn: (g, att, model) => nc(model) } }, { k: 'atk.abil', scope: 'melee', abil: 'HAZARDOUS', cond: { fn: (g, att, model) => nc(model) } }]; });   // Frenzied Devotion (Xenocreed Congregation)
add(/^until the end of the battle, each time a \[?genestealer cults\]? model from your army makes an attack that targets that enemy unit, add 1 to the \[?hit roll\]? and add 1 to the \[?wound roll\]?\.?$/i, () => [{ k: 'army.revenge', kw: 'GENESTEALER CULTS', ops: [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1 }, { k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1 }] }]);   // Avenge The Star Children (Final Day)
add(/^until the end of the battle, each time a friendly \[?sanguinary guard\]? unit makes an attack that targets the enemy unit that just destroyed your unit, you can re-roll the \[?hit roll\]? and you can re-roll the \[?wound roll\]?\.?$/i, () => [{ k: 'army.revenge', kw: 'SANGUINARY GUARD', ops: [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all' }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 'all' }] }]);   // Unbridled Ardour (Angelic Host)
add(/^until the end of the battle, each time a friendly \[?necrons\]? model makes an attack that targets the attacking unit, you can re-roll the \[?hit roll\]?\.?$/i, () => [{ k: 'army.revenge', kw: 'NECRONS', ops: [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all' }] }]);   // Animus Curse (Cryptek Conclave)
add(/^until the end of the battle, each time a friendly \[?tyranids\]? model makes an attack that targets the enemy unit that just destroyed your \[?harvester\]? unit, add 1 to the \[?wound roll\]?\.?$/i, () => [{ k: 'army.revenge', kw: 'TYRANIDS', ops: [{ k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1 }] }]);   // Broodguard Impulse (Assimilation Swarm)
add(/^until the end of the battle, each time a model in a \[?jakhals\]? or \[?goremongers\]? unit from your army makes an attack that targets the enemy unit that just destroyed your unit, you can re-roll the hit roll\.?$/i, () => [{ k: 'army.revenge', kw: ['JAKHALS', 'GOREMONGERS'], ops: [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all' }] }]);   // Bloody Vengeance (Cult of Blood)
add(/^until the end of the phase, each time an attack targets your unit, subtract 1 from the \[?wound roll\]?\.?$/i, () => [{ k: 'def.mod', stat: 'to wound', n: -1 }]);   // Shield Nodes (Guardian Battlehost; la condición de objetivo la añade el prefijo «If your unit is within range…»)
add(/^until the end of the battle, each time a \[?t['’]au empire\]? unit \(excluding \[?kroot\]? units\) from your army makes an attack that targets the enemy unit that just destroyed your unit, you can re-roll the hit roll\.?$/i, () => [{ k: 'army.revenge', kw: 'T’AU EMPIRE', exclKw: 'KROOT', ops: [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all' }] }]);   // Pinpoint Counter-Offensive (Mont'ka)
add(/^until the end of the phase, improve the ballistic skill and armour penetration characteristics of ranged weapons equipped by models in your unit by 1\.?$/i, () => [{ k: 'atk.mod', scope: 'ranged', stat: 'bs', n: 1 }, { k: 'atk.mod', scope: 'ranged', stat: 'ap', n: 1 }]);   // Making A Point (Kabalite Cartel)
add(/^each of those units can make a \[?normal move\]? of up to (\d+)["”]\.?$/i, m => [{ k: 'move', type: 'normal', dist: +m[1], unengaged: false }]);   // Raid And Fade (Realspace Raiders)
add(/^until the end of the phase, melee weapons equipped by models in each of those units have the \[?lethal hits\]? ability\.?$/i, () => [{ k: 'atk.abil', scope: 'melee', abil: 'LETHAL HITS' }]);   // Dark Harvest (Realspace Raiders)
const _chk = (g, att, model, tgt) => !!tgt && U.unitKeywords(tgt).has('CHARACTER');
add(/^your unit['’]s attacks that target a \[?character\]? unit can: re-roll hit rolls of 1\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1, cond: { fn: _chk } }]);   // Prioritised Victim (Kabalite Agonysts), 1.ª frase
add(/^(?:your unit['’]s attacks that target a \[?character\]? unit can:\s*)?re-roll wound rolls of 1\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 1, cond: { fn: _chk } }]);   // Prioritised Victim, 2.ª frase
add(/^until the end of the phase, each time a model in your unit makes an attack while firing overwatch, an unmodified \[?hit roll\]? of (\d)\+ is required to score a hit, instead of an unmodified 6\.?$/i, m => [{ k: 'unit.flag', flag: 'snapMinHit', val: +m[1] }]);   // Pulse Barrage (Aeldari)
add(/^until the end of the turn, enemy units cannot use the \[?fire overwatch\]? stratagem to shoot at your unit\.?$/i, () => [{ k: 'unit.flag', flag: 'noOverwatch', val: true }]);   // Scintillating Tempo (Drukhari/Harlequins)
add(/^until the end of the turn, your unit is eligible to shoot in a turn in which it fell back and you can ignore any or all modifiers to its characteristics and\/or to any roll or test made for it \(excluding modifiers to saving throws\)\.?$/i, () => [{ k: 'unit.elig', do: 'shoot', after: 'fellback' }, { k: 'atk.ignoreMods', scope: 'all', skill: true, hit: true, wound: true, ap: true, chars: true }, { k: 'unit.flag', flag: 'ignoreAllMods' }, { k: 'unit.flag', flag: 'ignoreNegMods' }]);   // Machine Superiority (AdMech): mods a características (M, T, Ld, OC, S, AP, D, A) y a tiradas/tests (impacto, herida, avance, carga, Battle-shock); salvaciones excluidas
add(/^select one enemy unit within \[?engagement range\]? of one or more \[?tyranids\]? units from your army\.?$/i, () => [{ k: 'divineImperative' }]);   // Divine Imperative (GSC Final Day; Faction Pack 22-10): selección
add(/^until the end of the phase, each time your \[?genestealer cults\]? unit declares a charge, if that enemy unit is one of the targets of that charge, add 1 to \[?charge rolls\]? made for your unit and you can re-roll the \[?charge roll\]?\.?$/i, () => [{ k: 'noop' }]);   // (la bonificación la aplica phase_fight.resolveCharge)
add(/^each enemy unit within (\d+)["”] of and \[?visible\]? to your unit must take a \[?battle-shock test\]?, subtracting 1 from that test if your unit is a \[?haemonculus covens\]? unit\.?$/i, m => [{ k: 'enemyBS', range: +m[1], kw: 'HAEMONCULUS COVENS' }]);   // Symphony Of Suffering (Drukhari)
add(/^roll one d6 for each enemy unit within (\d+)["”] of one or more \[?cult mechanicus\]? models in your unit, adding 1 to the result if that model is an \[?electro-priest\]?\. on a (\d)\+, that enemy unit suffers (d3|\d) \[?mortal wounds\]?\.?$/i, m => [{ k: 'enemyD6MW', range: +m[1], kw: 'CULT MECHANICUS', bonusKw: 'ELECTRO-PRIEST', need: +m[2], dmg: m[3].toUpperCase() }]);   // Litany Of The Electromancer (AdMech; +1 por palabra clave de la unidad)
const _FRR = { hit: 'hit', wound: 'wound', damage: 'dmg' };
add(/^your unit['’]s (?:ranged )?attacks can(?: re-roll)?:\s*(?:re-roll )?one \[?(hit|wound|damage) rolls?\]?\.?$/i, m => [{ k: 'freeRr', [_FRR[m[1].toLowerCase()]]: 1 }]);   // Soulsight / Prime Target (Custodes), 1.ª frase
add(/^(?:re-roll )?one \[?(hit|wound|damage) rolls?\]?\.?$/i, m => [{ k: 'freeRr', [_FRR[m[1].toLowerCase()]]: 1 }]);   // 2.ª y 3.ª frases
add(/^when an enemy model engaged with your unit selects targets, if that enemy model does not select your unit as the target of all of its attacks, that enemy model['’]s attacks have: -1 to hit rolls\. -1 to wound rolls\.?$/i, () => [{ k: 'unit.shieldAll' }]);   // Shield Of Honour (Custodes)
// ---- Lote LR: backlog de Space Marines / Necrons / Tyranids / GSC / Custodes
add(/^until the end of the phase, each time a model in your unit makes an attack that targets a \[?monster\]? or \[?vehicle\]? unit, re-roll a \[?wound roll\]? of 1\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 1, cond: { kw: ['MONSTER', 'VEHICLE'] } }]);   // Kill Shot (SM)
add(/^if the target unit is below its \[?starting strength\]?, you can re-roll the \[?wound roll\]? instead\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 'all', cond: { kw: ['MONSTER', 'VEHICLE'], start: true } }]);   // Kill Shot, 2.ª frase
add(/^until the end of the phase, ranged weapons equipped by models in your unit have the \[?ignores cover\]? ability, and until the end of the phase each time a model in your unit makes an attack, you can ignore any or all modifiers to that model['’]s ballistic skill characteristic and any or all modifiers to the \[?hit roll\]?\.?$/i, () => [{ k: 'atk.abil', scope: 'ranged', abil: 'IGNORES COVER' }, { k: 'atk.ignoreMods', scope: 'all', skill: true, hit: true }]);   // Swarm-Guided Salvoes (Tyranids)
add(/^until the end of the phase, models in your unit have the \[?feel no pain 6\+\]? ability\.?$/i, () => [{ k: 'unit.fnp', x: 6, vs: 'all' }]);   // Rapid Regeneration, 1.ª frase
add(/^if your unit is within \[?synapse range\]? of your army, models in your unit have the feel no pain 5\+ ability instead\.?$/i, () => [{ k: 'unit.fnp', x: 5, vs: 'all', needSyn: true }]);   // Rapid Regeneration, 2.ª frase
add(/^until the end of the phase, models in your unit have the \[?feel no pain 5\+\]? ability\.?$/i, () => [{ k: 'unit.fnp', x: 5, vs: 'all' }]);   // Ablative Carapace, 1.ª frase
add(/^if your unit is within range of an objective marker you control, until the end of the phase models in your unit have the feel no pain 4\+ ability instead\.?$/i, () => [{ k: 'unit.fnp', x: 4, vs: 'all', needObj: 'control' }]);   // Ablative Carapace, 2.ª frase
add(/^until the end of the phase, your model['’]s deadly demise ability inflicts \[?mortal wounds\]? on a d6 roll of (\d)\+ instead of on a ?6\.?$/i, m => [{ k: 'unit.ddThreshold', n: +m[1] }]);   // Disharmonisation Cascade (Necrons)
add(/^your unit['’]s tesla sphere weapons have \+(\d) ap\.?$/i, m => [{ k: 'atk.mod', scope: 'all', stat: 'ap', n: +m[1], cond: { wName: 'tesla sphere' } }]);   // Cosmic Storm (Necrons)
add(/^until the end of the phase, each time a model in your unit makes an attack, you can ignore any or all modifiers to the following: that attack['’]s ballistic skill or weapon skill characteristic; the \[?hit roll\]?\. if your unit has the \[?cryptek\]? keyword, you can also ignore any or all modifiers to the \[?wound roll\]?\.?$/i, () => [{ k: 'atk.ignoreMods', scope: 'all', skill: true, hit: true }, { k: 'atk.ignoreMods', scope: 'all', wound: true, cond: { fn: (g, att) => !!(att && U.unitKeywords(att).has('CRYPTEK')) } }]);   // Molecular Targeting (Necrons)
add(/^until the end of the phase, each time a model from your unit makes an attack that targets a unit below \[?starting strength\]?, add 1 to the \[?hit roll\]?\.?$/i, () => [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1, cond: { start: true } }]);   // The Spoor Of Frailty, 1.ª frase
add(/^if the target is \[?below half-strength\]?, add 1 to the \[?wound roll\]? as well\.?$/i, () => [{ k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, cond: { half: true } }]);   // The Spoor Of Frailty, 2.ª frase
add(/^until the end of the phase, each time a model in your unit makes an attack, you can ignore any or all modifiers to the following: that attack['’]s ballistic skill or weapon skill characteristic; the \[?hit roll\]?\.?$/i, () => [{ k: 'atk.ignoreMods', scope: 'all', skill: true, hit: true }]);
add(/^your unit['’]s \[?melee attacks\]? have \[?lance\]?\.?$/i, () => [{ k: 'atk.abil', scope: 'melee', abil: 'LANCE' }]);   // Deathsong Scythes, 1.ª frase
add(/^your unit['’]s melee attacks that target a \[?psyker\]? unit have \+1 a\.?$/i, () => [{ k: 'wep.A', scope: 'melee', n: 1, nFn: (g, u, model, w, tgt) => !!(tgt && U.unitKeywords(tgt).has('PSYKER')) }]);   // Deathsong Scythes, 2.ª frase
add(/^if your unit has the \[?cryptek\]? keyword, you can also ignore any or all modifiers to the \[?wound roll\]?\.?$/i, () => [{ k: 'atk.ignoreMods', scope: 'all', wound: true, cond: { fn: (g, att) => !!(att && U.unitKeywords(att).has('CRYPTEK')) } }]);   // Molecular Targeting, 2.ª frase
// ---- Lote LS
add(/^if your unit remained stationary this turn, then until the end of the phase, each time a model in your unit makes a ranged attack, a successful unmodified \[?hit roll\]? of 5\+ scores a critical hit\.?$/i, () => [{ k: 'atk.crit', what: 'hit', n: 5, cond: { fn: (g, att, m, tgt, w) => !!(att && g.tf(att).stationary && w && !/melee/i.test(String(w.range || ''))) } }]);   // Battle Drill Recall (SM)
add(/^if your unit is below half-strength, until the end of the phase, add 2 to the attacks characteristic of those melee weapons instead\.?$/i, () => [{ k: 'wep.A', scope: 'melee', n: 1, nFn: (g, u) => !!(u && U.strengthState(u).belowHalf) }]);   // Avenge The Fallen (Custodes): +1 de la 1.ª frase y +1 aquí = +2
add(/^if one or more friendly \[?tyranids\]? units are within 6["”] of that enemy unit, you can re-roll the wound roll instead\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 'all', cond: { fn: (g, att, m, tgt) => !!(tgt && att && g.units.some(f => f.owner === att.owner && f.location === 'battlefield' && U.alive(f).length && U.unitKeywords(f).has('TYRANIDS') && g.unitDist(f, tgt) <= 6 + 1e-9)) } }]);   // Hyperferocity (GSC)
add(/^if the target of that attack is unravelling, re-roll a wound roll of 1 as well\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 1, cond: { fn: (g, att, m, tgt) => !!(tgt && tgt.flags && tgt.flags.unravelling) } }]);   // Entrophasic Aura Targeting (Necrons)
add(/^secondary effect: if your unit is a \[?vehicle\]? unit, have \+1 to wound rolls\.?$/i, () => [{ k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, cond: { fn: (g, att) => !!(att && U.unitKeywords(att).has('VEHICLE')) } }]);   // Methodical Brutality (SM)
// ---- Lote LT
add(/^until the end of the phase, improve the attacks, stength and armour penetration characteristics of melee weapons equipped by models in your unit by 1 and, unless your unit is within 12["”] of one or more friendly \[?chaplain\]? models, until the end of the phase, those weapons have the \[?hazardous\]? ability\.?$/i, () => [{ k: 'wep.A', scope: 'melee', n: 1 }, { k: 'atk.mod', scope: 'melee', stat: 's', n: 1 }, { k: 'atk.mod', scope: 'melee', stat: 'ap', n: 1 }, { k: 'atk.abil', scope: 'melee', abil: 'HAZARDOUS', nearModel: { kw: 'CHAPLAIN', d: 12, not: true } }]);   // Lost To Rage (SM)
add(/^if your unit is within 12["”] of one or more friendly \[?chaplain\]? models, or it is below its \[?starting strength\]?, until the end of the turn, your unit is eligible to shoot and declare a charge in a turn in which it advanced\.?$/i, () => [{ k: 'unit.elig', do: 'shoot', after: 'advanced', nearModel: { kw: 'CHAPLAIN', d: 12, orBelowStart: true } }, { k: 'unit.elig', do: 'declare a charge', after: 'advanced', nearModel: { kw: 'CHAPLAIN', d: 12, orBelowStart: true } }]);   // Wrathful Rampage (SM), 2.ª frase
add(/^your unit is \[?eligible to charge\]? this phase\.?$/i, () => [{ k: 'unit.chargeOk' }]);   // Dimensional Corridor (Necrons)
add(/^attacks that target your unit have -1 to hit rolls\.?$/i, () => [{ k: 'def.mod', stat: 'to hit', n: -1 }]);   // Golden Light Of The Moiraides (Custodes), 1.ª parte
add(/^enemy units cannot target your unit with snap shooting attacks\.?$/i, () => [{ k: 'unit.flag', flag: 'noSnapTarget', val: true }]);   // Golden Light, 2.ª parte
add(/^if it is a \[?cryptek\]? unit, it reanimates an additional 1 wound\.?$/i, () => [{ k: 'reanimate', fixed: 1, needKw: 'CRYPTEK' }]);   // Potentiality Syphon (Necrons), 2.ª frase
add(/^restriction: you cannot select a unit that is within \[?engagement range\]? of one or more enemy units\.?$/i, () => [{ k: 'noop' }]);   // Calculated Feint (SM): la restricción se aplica al filtrar objetivos en strat_catalog.js
add(/^until the end of the phase, if your unit invokes its contract, each time it makes an attack that destroys an enemy model, roll one d6: on (\d)\+, your unit regains 1 lost wound after all of its attacks have been resolved \(to a maximum of (\d+) wounds?\)\.?$/i, m => [{ k: 'unit.killHeal', need: +m[1], cap: +m[2], contract: true }]);   // Glut Of Souls (Soulforged Warpack)
add(/^until the end of the phase, models in your units have the \[?stealth\]? ability and each time a ranged attack targets one of your units, models in that unit have the \[?benefit of cover\]? against that attack\.?$/i, () => [{ k: 'unit.abil', abil: 'STEALTH' }, { k: 'unit.flag', flag: 'benefitCover' }]);   // Blind Screen (Orbital Assault Force)
add(/^until the end of the phase, if your unit invokes its contract, each time it makes an attack, improve the armour penetration characteristic of that attack by (\d)\.?$/i, m => [   // Desperate Pledge (Soulforged Warpack)
  { k: 'atk.mod', scope: 'all', stat: 'ap', n: +m[1], cond: { fn: (g, att) => !!(att && att.flags && att.flags.contractInv === g.round + ':' + g.turn + ':' + g.phase) } }]);
add(/^until the end of the phase, improve the Armour Penetration characteristic of weapons equipped by models in (?:that unit|both of your units) by (\d)\.?$/i, m => [{ k: 'atk.mod', scope: 'all', stat: 'ap', n: +m[1] }]);
add(/^until the end of the phase, improve the Armour Penetration characteristic of ranged weapons equipped by models in your unit by (\d) and improve the Range characteristic of those weapons by (\d+)"\.?$/i, m => [{ k: 'atk.mod', scope: 'ranged', stat: 'ap', n: +m[1] }, { k: 'wep.R', scope: 'ranged', n: +m[2] }]);
add(/^re-roll wound rolls of 1\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 1 }]);
add(/^instead, until the end of the phase, add (\d+)" to the Move characteristic of models in that unit\.?$/i, m => [{ k: 'unit.moveBonus', n: +m[1] }]);
add(/^until the end of the phase, models in your unit have the Feel No Pain (\d)\+ ability against attacks with an unmodified Damage characteristic of 1\.?$/i, m => [{ k: 'unit.fnp', x: +m[1], vs: 'd1' }]);


// ---- Lote: frases cortas (long tail) ----
add(/^your unit has \+(\d) T\.?$/i, m => [{ k: 'unit.stat', stat: 'T', n: +m[1] }]);
add(/^your unit has \+(\d)" M\.?$/i, m => [{ k: 'unit.stat', stat: 'M', n: +m[1] }]);
add(/^your unit heals (\d+|D3(?:\+\d)?) wounds\.?$/i, m => [{ k: 'heal', unitHeal: true, nExpr: /^\d+$/.test(m[1]) ? undefined : m[1].toUpperCase(), n: /^\d+$/.test(m[1]) ? +m[1] : undefined }]);
add(/^that unit is no longer battle-shocked\.?$/i, () => [{ k: 'self.unshock' }]);
add(/^your unit suffers (D3|D6|\d+) mortal wounds\.?$/i, m => [{ k: 'self.mortalExpr', dice: /^\d+$/.test(m[1]) ? m[1] : m[1].toUpperCase() }]);
add(/^then, your unit suffers 3D3 mortal wounds\.?$/i, () => [{ k: 'self.mortalExpr', dice: '3D3' }]);
add(/^your unit's melee attacks have \+1 A and S\.?$/i, () => [{ k: 'wep.A', scope: 'melee', n: 1 }, { k: 'atk.mod', scope: 'melee', stat: 'S', n: 1 }]);

add(/^until the end of the (?:phase|turn), each time an? (melee|ranged) attack targets your unit, subtract (\d) from the (Hit|Wound) roll\.?$/i, m => [{ k: 'def.mod', stat: m[3].toLowerCase() === 'hit' ? 'to hit' : 'to wound', n: -m[2], scope: m[1].toLowerCase() }]);
add(/^until the end of the (?:phase|turn), each time an attack targets your unit, subtract (\d) from the Damage characteristic of that attack\.?$/i, m => [{ k: 'def.dmg', n: -m[1] }]);
add(/^until the end of the (?:phase|turn), each time a model in (?:your|this|that) unit makes an attack, an unmodified (Hit|Wound) roll of (\d)\+ scores a Critical (?:Hit|Wound)\.?$/i, m => [{ k: 'atk.crit', what: m[1].toLowerCase(), n: +m[2] }]);
add(/^until the end of the (?:phase|turn), each time a model in (?:your|this|that) unit makes a (ranged|melee) attack, improve the Armour Penetration of that attack by (\d)\.?$/i, m => [{ k: 'atk.mod', scope: m[1].toLowerCase(), stat: 'ap', n: +m[2] }]);
add(/^until the end of the (?:phase|turn), each time a model in (?:your|this|that) unit makes an? (ranged|melee) attack, add (\d) to the (Hit|Wound) roll\.?$/i, m => [{ k: 'atk.mod', scope: m[1].toLowerCase(), stat: m[3].toLowerCase() === 'hit' ? 'to hit' : 'to wound', n: +m[2], cond: {} }]);

add(/^your transport can make a normal move of up to (D6|\d+)"\.?$/i, m => [{ k: 'move', type: 'normal', dist: m[1].toUpperCase() }]);
add(/^that enemy unit makes a leadership roll: if that leadership roll fails, that enemy unit['’]s attacks have -1 to hit rolls until the end of the turn\.?$/i, () => [{ k: 'sel.ldRoll' }, { k: 'state', name: '−1 a impactar', dur: 'turn', onSel: true, gate: 'bsFailed', ops: [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: -1 }] }]);
add(/^if that test is failed, until (the end of the phase|the end of the turn|the start of your next command phase), each time a model in that (?:enemy )?unit makes an attack, subtract 1 from the hit roll\.?$/i, m => [{ k: 'state', name: '−1 a impactar', dur: STATE_DUR(m[1]), onSel: true, gate: 'bsFailed', ops: [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: -1 }] }]);
const STAT_ITEM = (it) => { it = it.trim().replace(/\.$/, ''); let m;
  if ((m = /^\+(\d)"? ?M$/i.exec(it))) return [{ k: 'unit.moveBonus', n: +m[1] }];
  if ((m = /^\+(\d) T$/i.exec(it))) return [{ k: 'unit.stat', stat: 'T', n: +m[1] }];
  if ((m = /^\+(\d) Ld$/i.exec(it))) return [{ k: 'unit.stat', stat: 'Ld', n: -(+m[1]) }];
  if ((m = /^\+(\d) OC$/i.exec(it))) return [{ k: 'unit.stat', stat: 'OC', n: +m[1] }];
  if ((m = /^\+(\d) to hit rolls$/i.exec(it))) return [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: +m[1] }];
  if ((m = /^\+(\d) to wound rolls$/i.exec(it))) return [{ k: 'atk.mod', scope: 'all', stat: 'to wound', n: +m[1] }];
  return null; };
add(/^until the (?:start of your next command phase|end of the (?:phase|turn)), your unit has: (.+)$/i, m => { const items = m[1].split(/\.\s*/).filter(Boolean); const out = []; for (const it of items) { const o = STAT_ITEM(it); if (!o) return null; out.push(...o); } return out.length ? out : null; });
add(/^until the start of your next command phase, add (\d+)" to the move characteristic of models in your unit and add (\d+) to advance and charge rolls made for it\.?$/i, m => [{ k: 'unit.moveBonus', n: +m[1] }, { k: 'unit.advRollBonus', n: +m[2] }, { k: 'unit.chargeMod', n: +m[2] }]);
add(/^(?:until the (?:start of your next command phase|end of the (?:phase|turn)), )?models in your unit have the feel no pain (\d)\+ ability, which is improved to feel no pain (\d)\+ against mortal wounds\.?$/i, m => [{ k: 'unit.fnp', x: +m[1], vs: 'all' }, { k: 'unit.fnp', x: +m[2], vs: 'mortal' }]);
add(/^roll one d6 for each enemy unit (engaged with your unit|within (\d+)" of your unit|within engagement range of your unit)(?:, adding (\d) to the result if your unit (?:has the|includes) \[?([A-Z][A-Z \-’']+?)\]?(?: keyword)?)?:? ?on an? (\d)\+,? that enemy unit suffers (D3|D6|\d) mortal wounds?\.?$/i, m => [{ k: 'mwEach', engaged: !/within (\d+)"/.test(m[1]), within: m[2] ? +m[2] : null, bonus: m[3] ? { n: +m[3], kw: m[4].toUpperCase().replace(/’/g, "'") } : null, need: +m[5], dice: m[6].toUpperCase() }]);
const kwL2 = s => String(s).replace(/[\[\]]/g, '').split(/\s*(?:,|\bor\b|\/)\s*/i).map(x => x.trim().toUpperCase()).filter(Boolean);
const NUMOP = (stat, n) => /^s$/i.test(stat) ? [{ k: 'atk.mod', stat: 's', n }] : /^ap$/i.test(stat) ? [{ k: 'atk.mod', stat: 'ap', n }] : /^to hit rolls$/i.test(stat) ? [{ k: 'atk.mod', stat: 'to hit', n }] : /^to wound rolls$/i.test(stat) ? [{ k: 'atk.mod', stat: 'to wound', n }] : null;
add(/^your unit['’]s (ranged |melee )?attacks(?: that target (?:an? (\[?[A-Za-z\/ ,\]\[]+?\]?) unit|(that (?:enemy )?unit)|a unit within (\d+)"),?)? have (?:\+(\d) (S|AP|to hit rolls|to wound rolls)|\+(\d) (?:S and AP|AP and S))\.?$/i, m => { const sc = (m[1] || 'all').trim().toLowerCase(); const cond = m[2] ? { kw: kwL2(m[2]) } : m[4] ? { within: +m[4] } : {}; const base = m[7] ? [...NUMOP('S', +m[7]), ...NUMOP('AP', +m[7])] : NUMOP(m[6], +m[5]); if (!base) return null; return base.map(o => ({ ...o, scope: sc, cond, ...(m[3] ? { onlySel: true } : {}) })); });
add(/^your unit['’]s attacks can re-roll (hit|wound) rolls of 1 and 2\.?$/i, m => [{ k: 'atk.rr', what: m[1].toLowerCase(), v: [1, 2], scope: 'all' }]);
add(/^your unit['’]s (melee|ranged) attacks can re-roll hit rolls of 1 and wound rolls of 1\.?$/i, m => [{ k: 'atk.rr', what: 'hit', v: 1, scope: m[1].toLowerCase() }, { k: 'atk.rr', what: 'wound', v: 1, scope: m[1].toLowerCase() }]);
add(/^your unit['’]s ranged attacks have: have \+(\d)" r\.?$/i, m => [{ k: 'wep.R', scope: 'ranged', n: +m[1] }]);
add(/^your unit['’]s ranged attacks have (lethal hits): ([A-Za-z\/ ]+)\.?$/i, m => [{ k: 'atk.abil', scope: 'ranged', abil: 'LETHAL HITS', cond: { kw: kwL2(m[2]) } }]);
add(/^that enemy unit is (marked|hated) until the end of the battle: while a unit is \1, friendly \[?([A-Z][A-Z' ’]+?)\]? units['’] attacks that target that unit (?:have \+1 to wound rolls|can re-roll wound rolls|have \[?lethal hits\]?)\.?$/i, m => { const kw = m[2].toUpperCase().replace(/’/g, "'"); const tail = m[0].replace(/^.*target that unit /i, ''); const op = /\+1 to wound/i.test(tail) ? { k: 'def.atk', byKw: kw, mod: { stat: 'to wound', n: 1 } } : /re-roll/i.test(tail) ? { k: 'def.atk', byKw: kw, rr: { what: 'wound', v: 'all' } } : { k: 'def.atk', byKw: kw, abil: 'LETHAL HITS' }; return [{ k: 'state', name: m[1].toLowerCase(), dur: 'battle', onSel: true, ops: [op] }]; });
add(/^select one enemy unit hit by your unit['’]s (plasma) ranged attacks\.?$/i, m => [{ k: 'select', who: 'enemy', hitBy: true, hitWepRe: m[1].toLowerCase() }]);
add(/^your unit can make an ingress move\.?$/i, () => [{ k: 'setUpAway', dist: null }]);
add(/^(?:in addition, )?until the end of the phase, each time such a weapon targets a unit that is battle-shocked, you can re-roll the wound roll\.?$/i, () => [{ k: 'atk.rr', what: 'wound', v: 'all', scope: 'all', cond: { bs: true } }]);
add(/^[il]f such a weapon already has this ability, until the end of the phase, that weapon has the \[?sustained hits 1\]? ability as well\.?$/i, () => [{ k: 'atk.abil', scope: 'ranged', abil: 'SUSTAINED HITS 1', cond: { wAbil: 'ASSAULT' } }]);
add(/^until the end of the phase, ranged weapons equipped by models in your unit have the sustained hits 1 ability while targeting an enemy unit within (\d+)"\.?$/i, m => [{ k: 'atk.abil', scope: 'ranged', abil: 'SUSTAINED HITS 1', cond: { within: +m[1] } }]);
add(/^[il]f such a weapon already has that ability, until the end of the phase, each time an attack is made with that weapon, an unmodified hit roll of 5\+ scores a critical hit\.?$/i, () => [{ k: 'atk.crit', what: 'hit', n: 5, scope: 'ranged', cond: { within: 12, wAbil: 'SUSTAINED' } }]);
add(/^roll (one|two|three|four|five|six) d6: for each (\d)\+, that enemy unit suffers 1 \[?mortal wound\]? and one model in your unit regains up to (\d) lost wounds?\.?$/i, m => [{ k: 'rollMW', count: NUMW[m[1].toLowerCase()], need: +m[2], cap: null, alt: null, healPer: +m[3] }]);
const isScanned = (g, t) => !!(t && t.flags && (t.flags.auspexScanned || []).includes(g.turn));   // «auspex scanned» (Bastion Task Force): hasta el final del turno
add(/^if it does, every target of that charge and every target of those attacks must be an auspex scanned unit\.?$/i, () => [{ k: 'unit.flag', flag: 'scannedOnlyAfterMove', val: true }]);   // Heresy Undone
add(/^if that target is auspex scanned, re-roll a wound roll of 1 as well\.?$/i, () => [{ k: 'atk.rr', what: 'wound', v: 1, scope: 'all', cond: { fn: (g, att, mod, tg) => isScanned(g, tg) } }]);   // Codex Discipline
add(/^until the end of the phase, weapons equipped by models in your unit have that ability while targeting an auspex scanned unit or if the bearer has the \[?battleline\]? keyword\.?$/i, () => [{ k: 'atk.abil', scope: 'all', abil: '$SEL', cond: { fn: (g, att, mod, tg) => isScanned(g, tg) || U.unitHas(att, 'BATTLELINE') } }]);   // Light Of Vengeance
add(/^when an enemy unit is auspex scanned as a result of those attacks this turn, until the start of your next turn, it is suppressed\.?$/i, () => [{ k: 'state', name: 'suppressed (−1 a impactar)', dur: 'nextCommand', scannedBy: true, ops: [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: -1 }] }]);   // Shock Bombardment
add(/^when an enemy unit is auspex scanned as a result of those attacks this turn, if that enemy unit does not have the \[?monster\]? or \[?vehicle\]? keywords, until the start of your next turn, it is pinned\.?$/i, () => [{ k: 'state', name: 'pinned (−2" M, −2 a la carga)', dur: 'nextCommand', scannedBy: true, notKw: ['MONSTER', 'VEHICLE'], ops: [{ k: 'unit.moveBonus', n: -2 }, { k: 'unit.chargeMod', n: -2 }] }]);   // Guided Disruption
add(/^until the start of your next \[?command phase\]?, that enemy unit is considered to be your focus of hatred\.?$/i, () => [{ k: 'state', name: 'focus of hatred', dur: 'nextCommand', onSel: true, ops: [{ k: 'def.atk', byKw: 'HERETIC ASTARTES', byNotKw: ['DAMNED'], rr: { what: 'hit', v: 'all' } }] }]);   // Endless Ire (Veterans of the Long War)
add(/^until the start of your next (?:turn|command phase), that enemy unit is suppressed\.?$/i, () => [{ k: 'state', name: 'suppressed (−1 a impactar)', dur: 'nextCommand', onSel: true, ops: [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: -1 }] }]);   // «While a unit is suppressed, each time a model in that unit makes an attack, subtract 1 from the Hit roll.»
add(/^until the end of the phase, each time a model in that enemy unit makes an attack, subtract 1 from the hit roll\.?$/i, () => [{ k: 'state', name: '−1 a impactar', dur: 'phase', onSel: true, ops: [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: -1 }] }]);
add(/^until the end of the phase, each time one of your \[?([A-Z][A-Z ]+?)\]? models makes an attack that targets that enemy unit, add 1 to the hit roll\.?$/i, m => [{ k: 'state', name: 'objetivo marcado', dur: 'phase', onSel: true, ops: [{ k: 'def.atk', byKw: m[1].toUpperCase(), mod: { stat: 'to hit', n: 1 } }] }]);   // Virtue Of Courage
add(/^until the end of the battle, each time an? \[?([A-Z][A-Z ]+?)\]? model from your army makes an attack that targets that enemy unit, add 1 to the hit roll\.?$/i, m => [{ k: 'state', name: 'objetivo marcado', dur: 'battle', onSel: true, ops: [{ k: 'def.atk', byKw: m[1].toUpperCase(), mod: { stat: 'to hit', n: 1 } }] }]);   // Reclaim Our Honour!
add(/^friendly \[?([A-Z][A-Z ]+?)\]?(?: ([A-Z]+))? units['’] (?:ranged )?attacks that target that enemy unit have \[?ignores cover\]?\.?$/i, m => [{ k: 'state', name: 'objetivo marcado', dur: 'phase', onSel: true, ops: [{ k: 'def.atk', byKw: (m[2] ? m[1] + ' ' + m[2] : m[1]).toUpperCase(), abil: 'IGNORES COVER' }] }]);   // Servo Designators / Scornful Analysis
add(/^until the end of the phase, each time a friendly \[?([A-Z][A-Z ]+?)\]? unit makes an attack that targets that enemy unit, add 1 to the wound roll\.?$/i, m => [{ k: 'state', name: 'objetivo marcado', dur: 'phase', onSel: true, ops: [{ k: 'def.atk', byKw: m[1].toUpperCase(), mod: { stat: 'to wound', n: 1 } }] }]);
add(/^until the end of the phase, \[?([A-Z][A-Z ]+?)\]? models in your unit have the feel no pain (\d)\+ ability\.?$/i, m => [{ k: 'unit.fnp', x: +m[2], vs: 'all', mkw: m[1].toUpperCase() }]);
add(/^your unit['’]s (plasma) ranged attacks have \+1 to hit rolls\.?$/i, m => [{ k: 'atk.mod', scope: 'ranged', stat: 'to hit', n: 1, cond: { wName: m[1].toLowerCase() } }]);
add(/^your unit['’]s \[?hazardous\]? (plasma) ranged attacks have \+1 ss?\.?$/i, m => [{ k: 'atk.mod', scope: 'ranged', stat: 's', n: 1, cond: { wName: m[1].toLowerCase(), wAbil: 'HAZARDOUS' } }]);
add(/^your unit can change its advance rolls? to a 6\.?$/i, () => [{ k: 'unit.flag', flag: 'advSix' }]);
add(/^that unit must take a battle-shock test\.?$/i, () => [{ k: 'sel.battleshock', mod: 0 }]);
add(/^that enemy unit must take a battle-shock test and, until the end of the phase, each time a model in that unit makes an attack, subtract 1 from the hit roll\.?$/i, () => [{ k: 'sel.battleshock', mod: 0 }, { k: 'state', name: '−1 a impactar', dur: 'phase', onSel: true, ops: [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: -1 }] }]);
add(/^that enemy unit (?:takes a|must take a) battle-shock test(?:, subtracting (\d) from the result)?\.?$/i, m => [{ k: 'sel.battleshock', mod: m[1] ? -m[1] : 0 }]);

add(/^(ranged |melee )?attacks that target your unit have -(\d) (AP|D|to wound rolls|to hit rolls)(?: until that (?:enemy )?unit has attacked)?\.?$/i, m => { const sc = (m[1] || 'all').trim().toLowerCase(), w = m[3].toLowerCase(), n = +m[2];
  return [w === 'ap' ? { k: 'def.ap', n, scope: sc } : w === 'd' ? { k: 'def.dmg', n: -n, scope: sc } : { k: 'def.mod', stat: w === 'to hit rolls' ? 'to hit' : 'to wound', n: -n, scope: sc }]; });

const kwList = t => t.replace(/[\[\]]/g, '').split(/\s*(?:,|\bor\b|\/)\s*/i).map(x => x.trim().toUpperCase()).filter(Boolean);
add(/^until the end of the (?:phase|turn), each time your model makes an attack that targets an? ([A-Za-z\[][A-Za-z\[\], \/]*?) unit, add 1 to the Hit roll and add 1 to the Wound roll\.?$/i, m => [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1, cond: { kw: kwList(m[1]) } }, { k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, cond: { kw: kwList(m[1]) } }]);
add(/^your unit's (ranged |melee )?attacks that target an? ([A-Z][A-Z, \/]*?) unit,? have \+1 to wound rolls\.?$/i, m => [{ k: 'atk.mod', scope: (m[1] || 'all').trim().toLowerCase(), stat: 'to wound', n: 1, cond: { kw: kwList(m[2]) } }]);

const W_NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const selEnemyOp = (excl, range, vis) => ({ excl: (excl || '').split(/\s*(?:,|\bor\b|\band\b|\/)\s*/i).map(x => x.replace(/S$/i, '').trim().toUpperCase()).filter(x => x && x !== 'UNIT' && x !== 'UNITS'), range: range ? +range : null, vis: !!vis });
add(/^select one (?:visible )?enemy unit(?: \(excluding ([A-Za-z ,\/]+?)\s*(?:units)?\s*\))? within (\d+)["”] of(?: and visible to)? your unit and roll (one|two|three|four|five|six|seven|eight|nine|ten) d6: for each (\d)\+, that enemy unit suffers 1 \[?mortal wound\]?\.?$/i,
  m => [{ k: 'rollMWSel', count: W_NUM[m[3].toLowerCase()], need: +m[4], ...selEnemyOp(m[1], m[2], /visible/i.test(m[0])) }]);
add(/^until the attacking unit has resolved all of its attacks, each time a model in your unit is destroyed, roll one d6 on a 6, the attacking unit suffers 1 mortal wound after all of its attacks have been resolved\.?$/i, m => [{ k: 'selflessDemise' }]);
add(/^select one enemy unit within 3["”] of your model and roll a number of d6 equal to the number of wounds your model has lost: for each 5\+, that enemy unit suffers one mortal wound \(to a maximum of 6 mortal wounds\) and your model regains 1 lost wound \(to a maximum of 6 lost wounds\)\.?$/i, m => [{ k: 'leechspore' }]);
add(/^in your opponent['’]s next command phase, each enemy unit within 6["”] of your unit must take a battle-shock test\.?$/i, m => [{ k: 'terrify' }]);
add(/^if the unit taking that test is below half-strength, subtract 1 from that test\.?$/i, m => [{ k: 'terrifyHalf' }]);
add(/^until the end of the phase, add 2 to the strength characteristic of weapons equipped by models in your unit, or spend one flux token and add 3 to the strength characteristic of those weapons and improve the armour penetration characteristic of those weapons by 1 instead\.?$/i, () => [{ k: 'res.spend', name: 'FLUX', n: 1, upTo: true }, { k: 'atk.mod', scope: 'all', stat: 's', n: 2, gate: 'notSpent' }, { k: 'atk.mod', scope: 'all', stat: 's', n: 3, gate: 'spent' }, { k: 'atk.mod', scope: 'all', stat: 'ap', n: 1, gate: 'spent' }]);
add(/^until the end of the phase, add 9["”] to the range characteristic of \[?psychic\]? weapons equipped by models in your unit, and each time a model in your unit makes an attack with a \[?psychic\]? weapon, you can re-roll the hit roll and you can re-roll the wound roll\.?$/i, () => [{ k: 'wep.R', scope: 'all', n: 9, cond: { wAbil: 'PSYCHIC' } }, { k: 'atk.rr', scope: 'all', what: 'hit', v: 'all', cond: { wAbil: 'PSYCHIC' } }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 'all', cond: { wAbil: 'PSYCHIC' } }]);
add(/^when your unit uses the dark pacts ability, your unit['’]s ranged attacks have: \[?lethal hits\]? and sustained hits 1\.?$/i, () => [{ k: 'darkPactBoth' }]);
add(/^\[?sustained hits 1\]?\.?$/i, () => [{ k: 'noop' }]);
add(/^if that model['’]s unit is within 6["”] of one or more friendly \[?world eaters monster\]? units, or within 9["”] of one or more friendly \[?world eaters titanic\]? units, you can re-roll the hit roll instead\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all', self: { near: [{ kw: ['WORLD EATERS', 'MONSTER'], d: 6 }, { kw: ['WORLD EATERS', 'TITANIC'], d: 9 }] } }]);
add(/^select one enemy unit that made one or more attacks that targeted your unit this phase\.?$/i, () => [{ k: 'select', who: 'enemy', attackedMe: true }]);
add(/^until the end of the phase, each time you would allocate an attack to a model in your \[?death guard\]? unit, if your \[?poxwalkers\]? unit is visible to the attacking model and is an eligible target for that attack, no \[?saving throw\]? is made for that attack; instead a number of \[?poxwalkers\]? from your \[?poxwalkers\]? unit equal to the damage characteristic of that attack are destroyed\.?$/i, () => [{ k: 'shamblingWall' }]);
add(/^when an enemy unit is making attacks, at the end of the wound rolls step, if those attacks target that \[?death guard\]? unit and if your \[?poxwalkers\]? unit is visible to the attacking unit, your opponent does the following: select one wound\.?$/i, () => [{ k: 'shamblingWall' }]);   // Shambling Wall v1.7 (el bucle lo resuelve attack.js)
add(/^a number of models in your \[?poxwalkers\]? unit equal to that attack['’]s d are destroyed\.?$/i, () => []);
add(/^your opponent repeats these steps until there are no wounds to resolve, or until your \[?poxwalkers\]? unit is destroyed \(whichever happens first\)\.?$/i, () => []);
add(/^when your \[?poxwalkers\]? unit is destroyed, the attack sequence continues for any remaining attacks\.?$/i, () => []);
add(/^until the end of the phase, while an enemy unit is within (\d+)["”] of your unit, that enemy unit is afflicted\.?$/i, m => [{ k: 'afflictNear', range: +m[1] }]);
add(/^if your unit is within 6["”] of one or more friendly \[?world eaters monster\]? units, or within 9["”] of one or more friendly \[?world eaters titanic\]? units, your unit has the \[?feel no pain 5\+\]? ability instead\.?$/i, () => [{ k: 'unit.fnp', x: 5, vs: 'all', needNear: [{ kw: ['WORLD EATERS', 'MONSTER'], d: 6 }, { kw: ['WORLD EATERS', 'TITANIC'], d: 9 }] }]);
add(/^do not roll a d6 to determine how far models in your unit can move when they make a surge move\.?$/i, () => [{ k: 'noop' }]);
add(/^instead, when making a surge move, those models can move up to (\d+)["”]\.?$/i, m => [{ k: 'unit.flag', flag: 'surgeFixed', val: +m[1] }]);
add(/^after your model has finished making its attacks this phase, if it destroyed one or more enemy units this phase, each enemy unit within 6["”] of your model must take a \[?battle-shock test\]?\.?$/i, () => [{ k: 'bsAfterKills', range: 6 }]);
add(/^until the end of the phase, each time an enemy unit \(excluding \[?monsters?\]? and \[?vehicles?\]? ?\) that is within engagement range of your units falls back, all models in that enemy unit must take a desperate escape test\.?$/i, () => [{ k: 'unit.forceDesperate', excl: ['MONSTER', 'VEHICLE'] }]);
add(/^when doing so, of that enemy unit is battle-shocked, subs?tract 1 from each of those tests\.?$/i, () => [{ k: 'unit.hazMinus' }]);
add(/^select one enemy unit that \[?fell back\]? this turn and is within (\d+)["”] of your unit\.?$/i, m => [{ k: 'select', who: 'enemy', within: +m[1], fellBackTurn: true }]);
add(/^your unit can \[?declare a charge\]? as if it were your charge phase\.?$/i, () => [{ k: 'declareChargeSel' }]);
add(/^when doing so, you can only select that enemy unit as the target of that charge \(and only if it is an eligible target\)\.?$/i, () => [{ k: 'chargeSel.only' }]);
add(/^note that even if this charge is successful, your unit does not receive any charge bonus this turn\.?$/i, () => [{ k: 'chargeSel.noBonus' }]);
add(/^your unit now declares a charge that targets only one or more of those enemy units, and you resolve that charge as if it were your charge phase\.?$/i, () => [{ k: 'declareChargeSel', within: 6 }]);
add(/^when doing so, you must select that enemy unit as a target of that charge, and your unit does not receive a charge bonus this turn\.?$/i, () => [{ k: 'declareChargeSel', mover: true, noBonus: true }]);
add(/^your \[?emperor['’]s children\]? unit can \[?declare a charge\]?\.?$/i, () => [{ k: 'declareChargeSel' }]);
add(/^if it does so and it has already been selected to fight this phase, it cannot fight again this phase\.?$/i, () => [{ k: 'noop' }]);
add(/^at the end of the phase, set your model back up on the battlefield, as close as possible to where it was destroyed and not within \[?engagement range\]? of one or more enemy units, with its full wounds remaining\.?$/i, () => [{ k: 'reviveEnd' }]);
add(/^spend 1-3 \[?pain tokens\]?\.?$/i, () => [{ k: 'spendPainRevive' }]);
add(/^at the end of the phase, set up the destroyed model on the battlefield, \[?unengaged\]? and \[?as close as possible\]? to where it was destroyed\.?$/i, () => [{ k: 'noop' }]);
add(/^that model is not part of an \[?attached unit\]? and its unit has a \[?starting strength\]? of 1\.?$/i, () => [{ k: 'noop' }]);
add(/^that model has a number of wounds remaining equal to the number of pain tokens you just spent\.?$/i, () => [{ k: 'noop' }]);
add(/^select one other friendly \[?([A-Z][A-Z ]*?)\]? unit that is within (\d+)["”] of and visible to your unit\.?$/i, m => [{ k: 'selectFriend', kw: m[1].toUpperCase(), within: +m[2], vis: true }]);
add(/^until the end of the phase, while the selected unit is on the battlefield, each time a model in your unit would lose a wound, inflict 1 mortal wound on the selected unit instead\.?$/i, () => [{ k: 'woundRedirect' }]);
add(/^select one objective marker within (\d+)["”] of and \[?visible\]? to your model\.?$/i, m => [{ k: 'selectObjective', within: +m[1], vis: true }]);
add(/^select one objective marker \[?visible\]? to one or more models in your unit\.?$/i, () => [{ k: 'selectObjective', vis: true }]);
add(/^until the start of your next turn, while an enemy unit is within range of that objective marker, that unit is \[?afflicted\]?\.?$/i, () => [{ k: 'afflictObjective' }]);
add(/^each \[?afflicted\]? enemy unit within range of that objective marker must take a \[?battle-shock test\]?\.?$/i, () => [{ k: 'bsAfflictedObjective' }]);
add(/^enemy units affected by this stratagem do not need to take any other battle-shock tests in the same phase\.?$/i, () => [{ k: 'noop' }]);
add(/^select one \[?terrain feature\]? within (\d+)["”] of and \[?visible\]? to your unit\.?$/i, m => [{ k: 'selectTerrain', within: +m[1], vis: true }]);
add(/^until the start of your next turn, enemy units are \[?afflicted\]? while they are within (\d+)["”] of that terrain feature\.?$/i, m => [{ k: 'afflictTerrain', range: +m[1] }]);
add(/^select one \[?visible\]? enemy unit within \[?contagion range\]? of your unit\.?$/i, () => [{ k: 'select', who: 'enemy', visible: true, contagion: true }]);
add(/^select one enemy unit \[?visible\]? to your unit\.?$/i, () => [{ k: 'select', who: 'enemy', visible: true }]);
add(/^until the end of the phase, each time a \[?death guard\]? unit from your army selects that enemy unit as the target of any ranged attacks, you can re-roll the dice to determine how many attacks a weapon equipped by a model in that unit makes\.?$/i, () => [{ k: 'rrAttackCount' }]);
add(/^your unit shoots using normal shooting, but while doing so your unit can only target that enemy unit\.?$/i, () => [{ k: 'shootReact', needVisible: false }]);
add(/^your unit shoots using snap shooting, but while doing so your unit can only target that enemy unit\.?$/i, () => [{ k: 'snapReact' }]);   // Call Dat Dakka?
add(/^select one enemy unit hit by one or more of those attacks \(excluding attacks made with \[?indirect fire\]? weapons\)\.?$/i, () => [{ k: 'dakkastorm', n: 2 }]);   // Mobile Dakkastorm (1/2)
add(/^until the end of the phase, each time a model in a \[?speed freeks\]? or \[?trukk\]? unit from your army makes an attack that targets that unit, improve the strength characteristic of that attack by 2\.?$/i, () => [{ k: 'noop' }]);   // (2/2: lo aplica la op anterior)
add(/^it cannot \[?embark\]? within a \[?transport\]? at the end of this move if it \[?disembarked\]? from a \[?transport\]? this turn\.?$/i, () => [{ k: 'noEmbarkIfDisembarked' }]);
add(/^if your unit is not within \[?engagement range\]? of one or more enemy units, it can make a \[?normal\]? move of up to (\d+)["”], or up to (\d+)["”] if it is a \[?mounted\]? unit; otherwise, your unit can make a \[?fall back move\]?\.?$/i, m => [{ k: 'move', type: 'normal', dist: m[1], alt: { kw: ['MOUNTED'], dist: m[2] }, unengaged: true }, { k: 'move', type: 'fallback', dist: 'M', engagedOnly: true }]);
add(/^provided your unit is not within \[?engagement range\]? of one or more enemy units and every model in your unit is within (\d+)["”] of an \[?([A-Z][A-Z ]*?) transport\]? from your army, it can \[?embark\]? within that \[?transport\]?\.?$/i, m => [{ k: 'embark', dist: +m[1], tkw: m[2].toUpperCase(), noEngaged: true }]);
add(/^when that enemy unit falls back, all models in that enemy unit must take a \[?desperate escape test\]?\.?$/i, () => [{ k: 'mover.mustDesperate' }]);
add(/^when doing so, if that enemy unit is \[?battle-shocked\]?, subtract 1 from each of those tests\.?$/i, () => [{ k: 'mover.hazMinus' }]);
add(/^if you do:? your unit can re-roll \[?charge rolls?\]?\.?$/i, () => [{ k: 'unit.rrCharge' }]);
add(/^your unit must end that \[?charge move\]? engaged with one or more of those enemy units\.?$/i, () => [{ k: 'chargeEngageOne' }]);
add(/^change any deadly demise rolls made for this unit to an unmodified 6\.?$/i, () => [{ k: 'unit.flag', flag: 'ddSix' }]);
add(/^until the end of the phase, ranged weapons equipped by models in your unit have the \[?pistol\]? ability, and models in your unit can target enemy units that are not within engagement range of them \(as long as they are otherwise eligible targets\)\.?$/i, () => [{ k: 'wep.edit', rangedOnly: true, add: 'PISTOL' }]);   // Strategic Vision (BA): con PISTOL una unidad enganchada dispara en closequarters y puede elegir objetivos no enganchados con ella (combat.js targetError)
add(/^until the end of the phase, your unit['’]s ranged weapons \(excluding \[?blast weapons?\]? ?\) have the \[?pistol\]? ability\.?$/i, () => [{ k: 'wep.edit', rangedOnly: true, notHas: 'BLAST', add: 'PISTOL' }]);
add(/^until the end of the turn, your \[?vehicle\]? unit is eligible to shoot and \[?declare a charge\]? in a turn in which it \[?fell back\]?\.?$/i, () => [{ k: 'unit.elig', do: 'shoot', after: 'fellback' }, { k: 'unit.elig', do: 'declare a charge', after: 'fellback' }]);
add(/^your unit can move through models \(excluding \[?monster\/vehicle\]? models\)\.?$/i, () => [{ k: 'unit.mtm', types: null, models: true, enemyOnly: false, excl: ['MONSTER', 'VEHICLE'], terrain: null }]);
add(/^until the start of your next command phase, add (\d)["”] to the contagion range of models from your army\.?$/i, m => [{ k: 'contagionBonus', n: +m[1], army: true }]);
add(/^until the end of the phase, add (\d)["”] to the contagion range of models in your unit\.?$/i, m => [{ k: 'contagionBonus', n: +m[1] }]);
add(/^until the end of the phase, storm bolter weapons equipped by models in your unit have the \[?pistol\]? and \[?twin-linked\}?\]?\}? abilities\.?$/i, () => [{ k: 'wep.edit', has: 'STORM BOLTER', nameRe: true, add: 'PISTOL' }, { k: 'wep.edit', has: 'STORM BOLTER', nameRe: true, add: 'TWIN-LINKED' }]);
add(/^that target a unit within half range, can re-roll wound rolls of 1\.?$/i, () => [{ k: 'atk.rr', scope: 'ranged', what: 'wound', v: 1, cond: { halfRange: true } }]);
add(/^if you select one or more units within range of an objective marker as a target of that charge, add 1 to the charge roll\.?$/i, () => [{ k: 'unit.flag', flag: 'chargeObjBonus', val: 1 }]);
add(/^if your unit has \[?nurgle\]?, that enemy unit must make a \[?battle-shock roll\]?\.?$/i, () => [{ k: 'sel.battleshock', mod: 0, needKw: 'NURGLE' }]);
add(/^select one \[?chaos knights\]? model within (\d+)["”] of your unit and roll d3\+3: your \[?damned\]? unit suffers that number of \[?mortal wounds\]?\.?$/i, m => [{ k: 'darkSacrifice', within: +m[1] }]);
add(/^that \[?chaos knights\]? model \[?heals\]? that number of wounds\.?$/i, () => [{ k: 'noop' }]);
add(/^these mortal wounds are inflicted by a \[?psychic attack\]?\.?$/i, () => [{ k: 'psyMW' }]);
add(/^until the start of your next turn, that unit has the effect of all plagues \(see \[?nurgle['’]s gift\]? ?\)\.?$/i, () => [{ k: 'sel.allPlagues' }]);
add(/^until the end of the battle, add 1 to the move, toughness and wounds characteristics of that \[?character\]? model, and add 1 to the attacks, strength and damage characteristics of that \[?character\]? model['’]s melee weapons\.?$/i, () => [{ k: 'eyeOfGods' }]);
add(/^until the end of the phase, while an enemy unit is within engagement range of your unit, each time that unit is selected to fall back, it must take a leadership test\.?$/i, () => [{ k: 'unit.flag', flag: 'mireslick' }]);
add(/^if that test is failed, that unit must \[?remain stationary\]? this phase instead\.?$/i, () => [{ k: 'noop' }]);
add(/^your unit['’]s deadly demise ability inflicts mortal wounds on a d6 roll of (\d)\+, adding 1 to the result if it is an? \[?([A-Z]+)\]? unit, instead of only a 6\.?$/i, m => [{ k: 'unit.ddThreshold', n: +m[1] }, { k: 'unit.ddThreshold', n: +m[1] - 1, needKw: m[2].toUpperCase() }]);
add(/^your unit has feel no pain (\d)\+ against \[?mortal wounds\]? until the end of the phase\.?$/i, m => [{ k: 'unit.fnp', x: +m[1], vs: 'mortal' }]);
add(/^until the end of the phase, \[?torrent\]? weapons equipped by models in that unit have the \[?devastating wounds\]? ability\.?$/i, () => [{ k: 'atk.abil', scope: 'all', abil: 'DEVASTATING WOUNDS', cond: { wAbil: 'TORRENT' } }]);
add(/^until the end of the turn, improve the strength characteristic of melee weapons equipped by models in your unit by (\d)\.?$/i, m => [{ k: 'atk.mod', scope: 'melee', stat: 's', n: +m[1] }]);
add(/^in addition, if it is an? \[?([A-Z ]+?)\]? unit, until the end of the phase, it has the \[?feel no pain (\d)\+\]? ability\.?$/i, m => [{ k: 'unit.fnp', x: +m[2], vs: 'all', needKw: m[1].toUpperCase() }]);
add(/^if your unit is an? \[?([A-Z ]+?)\]? unit, until the end of the turn, it is eligible to declare a charge in a turn in which it advanced or fell back\.?$/i, m => ['advanced', 'fellback'].map(a => ({ k: 'unit.elig', do: 'declare a charge', after: a, needKw: m[1].toUpperCase() })));
add(/^your unit['’]s ranged \[?torrent\]? attacks have \+1 ap\.?$/i, () => [{ k: 'atk.mod', scope: 'ranged', stat: 'ap', n: 1, cond: { wAbil: 'TORRENT' } }]);
add(/^until the end of the phase, each time an invulnerable saving throw is made for a model in your unit, re-roll a saving throw of 1\.?$/i, () => [{ k: 'unit.flag', flag: 'invRr1' }]);
add(/^if that target is a \[?monster\]? or \[?vehicle\]? unit, re-roll a \[?wound roll\]? of 1 as well\.?$/i, () => [{ k: 'atk.rr', scope: 'melee', what: 'wound', v: 1, cond: { kw: ['MONSTER', 'VEHICLE'] } }]);
add(/^when making that consolidation move, your unit can move up to d3\+3["”]\.?$/i, () => [{ k: 'unit.consolDist', expr: 'D3+3' }]);
add(/^your unit['’]s ranged attacks \(excluding \[?blast\]? attacks\) have: \[?close-quarters\]?(?: and \[?ignores cover\]?)?\.?$/i, m => [{ k: 'wep.edit', rangedOnly: true, notHas: 'BLAST', add: 'CLOSE-QUARTERS' }, ...(/ignores cover/i.test(m[0]) ? [{ k: 'atk.abil', scope: 'ranged', abil: 'IGNORES COVER', cond: { noWAbil: 'BLAST' } }] : [])]);
add(/^if one or more enemy models are \[?destroyed\]? as the result of (?:any of those attacks|your unit['’]s attacks this phase), you gain 1 \[?miracle dice\]?\.?$/i, () => [{ k: 'miracleOnKill' }]);
add(/^until the end of the phase, melee weapons equipped by models in your unit have the \[?lance\]? ability\.?$/i, () => [{ k: 'wep.edit', add: 'LANCE', has: '', rangedOnly: false, meleeOnly: true }]);
add(/^attacks that target your unit with a s greater than this unit['’]s t have -(\d) to wound rolls\.?$/i, m => [{ k: 'def.mod', stat: 'to wound', n: -m[1], cond: 'S>T' }]);
add(/^if that \[?transport\]? has the \[?land raider\]? keyword, you can re-roll the \[?wound roll\]? instead\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 'all', self: { disembarked: 'LAND RAIDER' } }]);
add(/^until the end of the phase, you can re-roll \[?charge rolls\]? for friendly \[?([A-Z’' ]+?)\]? units within (\d+)["”] of your unit\.?$/i, m => [{ k: 'nearRrCharge', kw: m[1].toUpperCase().replace(/’/g, "'"), within: +m[2] }]);
add(/^until the end of the phase, add (\d+)["”] to the move characteristic of models in your units\.?$/i, m => [{ k: 'unit.moveBonus', n: +m[1] }]);
add(/^select one enemy \[?monster\]? or \[?vehicle\]? unit\.?$/i, () => [{ k: 'select', who: 'enemy', anyKw: ['MONSTER', 'VEHICLE'] }]);
add(/^each time a model in your unit makes an attack that targets that enemy unit, if that enemy unit is \[?titanic\]?, you can re-roll the hit roll and you can re-roll the wound roll instead\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all', onlySel: true, cond: { kw: ['TITANIC'] } }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 'all', onlySel: true, cond: { kw: ['TITANIC'] } }]);
add(/^select one enemy unit \(excluding \[?monsters?\]? and \[?vehicles?\]? ?\) that your unit moved over during that move and roll six d6: for each 4\+, that enemy unit suffers 1 \[?mortal wound\]?\.?$/i, m => [{ k: 'rollMWOver', count: 6, need: 4, excl: ['MONSTER', 'VEHICLE'] }]);
add(/^if one or more models are destroyed as a result of this stratagem, that enemy unit must take a \[?battle-shock test\]?\.?$/i, m => [{ k: 'bsAfterKill' }]);
add(/^select one enemy unit(?: \(excluding ([A-Za-z ,\/]+?)\s*(?:units)?\s*\))? within (\d+)["”] of and visible to your unit: that unit must take a battle-shock test, subtracting (\d) from the result\.?$/i,
  m => [{ k: 'bsSel', mod: -m[3], ...selEnemyOp(m[1], m[2], true) }]);

const exclList = t => (t || '').split(/\s*(?:,|\bor\b|\band\b|\/)\s*/i).map(x => x.replace(/S$/i, '').replace(/\bunits?\b/i, '').trim().toUpperCase()).filter(Boolean);
add(/^select one enemy unit(?: \(excluding ([A-Za-z ,\/]+?)\s*\))? hit by (?:one or more of )?(?:your unit's|those) (?:ranged )?attacks(?: this phase)?\.?$/i, m => [{ k: 'select', who: 'enemy', hitBy: true, ...(m[1] ? { exclKw: exclList(m[1]) } : {}) }]);
add(/^select one enemy unit(?: \(excluding ([A-Za-z ,\/]+?)\s*\))? (?:that is )?within (\d+)["”] of(?: and visible to)? your unit\.?$/i, m => [{ k: 'select', who: 'enemy', within: +m[2], ...(/visible/i.test(m[0]) ? { vis: true } : {}), ...(m[1] ? { exclKw: exclList(m[1]) } : {}) }]);
add(/^select one enemy unit visible to your unit\.?$/i, () => [{ k: 'select', who: 'enemy', vis: true }]);
add(/^select one enemy unit (?:visible to and within (\d+)["”] of|within (\d+)["”] of and visible to) your (?:unit|model)\.?$/i, m => [{ k: 'select', who: 'enemy', vis: true, within: +(m[1] || m[2]) }]);

add(/^that enemy unit suffers (D3\+\d|D6\+\d|D6|D3|\d+) \[?mortal wounds?\]?\.?$/i, m => [{ k: 'sel.mortalExpr', dice: /^\d+$/.test(m[1]) ? +m[1] : m[1].toUpperCase() }]);
add(/^each enemy unit (engaged with|within (\d+)["”] of(?: and visible to)?) your unit (?:makes a battle-shock (?:roll|test), with -(\d) to that battle-shock (?:roll|test)|must take a battle-shock test(?:, subtracting (\d) from that test)?)\.?$/i,
  m => [{ k: 'bsArea', engaged: /^engaged/i.test(m[1]), within: m[2] ? +m[2] : null, vis: /visible/i.test(m[1]), mod: -(+(m[3] || m[4] || 0)) }]);

add(/^(?:your|the friendly) unit(?:'|’)s reanimation protocols activate\.?$/i, () => [{ k: 'reanimate' }]);
add(/^your unit activates its reanimation protocols and reanimates d3 wounds \(or d3\+1 wounds if a \[?necrons character\]? is leading your unit\)\.?$/i, () => [{ k: 'reanimate', charBonus: true }]);

add(/^your unit can embark within that \[?TRANSPORT\]?\.?$/i, () => [{ k: 'embark' }]);

add(/^(?:otherwise, )?your unit can (?:immediately )?make a fall back move(?: of up to (\d+)")?\.?$/i, m => [{ k: 'move', type: 'fallback', dist: m[1] || 'M' }]);

add(/^until the end of the (?:phase|turn), models in your unit have a Save characteristic of (\d)\+\.?$/i, m => [{ k: 'unit.stat', stat: 'Sv', set: +m[1] }]);
add(/^until the (?:end of the (?:phase|turn)|start of your next command phase), your unit is not eligible to declare a charge\.?$/i, () => [{ k: 'unit.noCharge' }]);
add(/^until the (?:start of your next command phase|end of the (?:phase|turn)), your (?:unit|model|[A-Za-z]+ unit) has the \[?([A-Z][A-Z\- ]*?)\]? keyword\.?$/i, m => [{ k: 'unit.addKw', kw: m[1].toUpperCase() }]);
add(/^until the end of the turn, each time an \[?adeptus mechanicus\]? unit disembarks from that model after it has made a \[?normal move\]?, that unit is still eligible to declare a charge this turn\.?$/i, () => [{ k: 'unit.flag', flag: 'chargeAfterNormalDisembark', val: true }]);   // Aggressive Impulse
add(/^your unit has \[?CHARACTER\]? until the start of your next command phase\.?$/i, () => [{ k: 'unit.addKw', kw: 'CHARACTER' }]);   // Instant Of Grace
add(/^until the start of your next command phase, your unit has \[?([A-Z][A-Z\- ]*?)\]?\.?$/i, m => /^CHARACTER$/i.test(m[1]) ? [{ k: 'unit.addKw', kw: m[1].toUpperCase() }] : null);
add(new RegExp(`^until the end of the (?:phase|turn),? (ranged|melee) weapons equipped by (?:your models|models in your unit) have the \\[?(${ABIL})\\]? ability\\.?$`, 'i'), m => [{ k: 'atk.abil', scope: m[1].toLowerCase(), abil: m[2].toUpperCase() }]);

add(/^[Uu]ntil the end of the (?:phase|turn), ([A-Z][A-Z\- ]*?) models in your unit have the \[?Feel No Pain (\d)\+\]? ability\.?$/, m => [{ k: 'unit.fnp', x: +m[2], vs: 'all', mkw: m[1] }]);
add(/^[Uu]ntil the end of the (?:phase|turn), ([A-Z][A-Z\- ]*?) models in your unit have an? (\d)\+ invulnerable save\.?$/, m => [{ k: 'unit.inv', x: +m[2], mkw: m[1] }]);
// ── Lote GT: variantes con palabra clave de unidad / «that unit» ──
add(/^until the end of the (?:phase|turn), models in your (?:[a-z’'\- ]+ )?unit have an? (\d)\+ invulnerable save\.?$/i, m => [{ k: 'unit.inv', x: +m[1] }]);   // Blessing Of Burning Blood
add(/^until the end of the (?:phase|turn), (?:your|that) (?:[a-z’'\- ]+ )?unit is eligible to (shoot|declare a charge|shoot and declare a charge) in (?:a )?turn in which it (advanced|fell back)\.?$/i, m => [{ k: 'unit.elig', do: m[1].toLowerCase(), after: m[2].toLowerCase() === 'fell back' ? 'fellback' : 'advanced' }]);   // Feigned Weakness / Multipotentiality
add(/^until the end of your turn, (?:your|that) (?:[a-z’'\- ]+ )?unit is eligible to (shoot|declare a charge|shoot and declare a charge) in (?:a )?turn in which it (advanced|fell back)\.?$/i, m => [{ k: 'unit.elig', do: m[1].toLowerCase(), after: m[2].toLowerCase() === 'fell back' ? 'fellback' : 'advanced' }]);
add(/^until the end of the (?:phase|turn), add (\d) to the (attacks|strength) characteristic of (melee|ranged) weapons equipped by models in (?:your|that) unit\.?$/i, m => [m[2].toLowerCase() === 'attacks' ? { k: 'wep.A', scope: m[3].toLowerCase(), n: +m[1] } : { k: 'atk.mod', scope: m[3].toLowerCase(), stat: 's', n: +m[1] }]);   // Avenge The Fallen / Protocol Of The Hungry Void
add(/^until the end of the (?:phase|turn), improve the strength characteristic of (melee|ranged) weapons equipped by models in your unit by (\d)\.?$/i, m => [{ k: 'atk.mod', scope: m[1].toLowerCase(), stat: 's', n: +m[2] }]);   // Fury Of The Hearth
add(/^until the end of the (?:phase|turn), (melee|ranged) weapons equipped by models in your (?:[a-z’'\- ]+ )?unit have the \[?([A-Z][A-Z\- ]*?)\]? ability\.?$/i, m => [{ k: 'atk.abil', scope: m[1].toLowerCase(), abil: m[2].toUpperCase() }]);   // Daemonic Fury (LANCE)
add(/^until the end of the (?:phase|turn), torrent weapons equipped by models in your unit have the \[?devastating wounds\]? ability\.?$/i, () => [{ k: 'atk.abil', scope: 'all', abil: 'DEVASTATING WOUNDS', cond: { wAbil: 'TORRENT' } }]);   // Cleansing Flames
add(/^until the end of the (?:phase|turn):? your unit['’]s (ranged|melee) attacks have \[?([A-Z][A-Z\- ]*?)\]?\.?$/i, m => [{ k: 'atk.abil', scope: m[1].toLowerCase(), abil: m[2].toUpperCase() }]);   // Unlimited Endurance
add(/^until the (?:start of your next turn|end of the turn):? attacks that target your unit have -(\d) to hit rolls\.?$/i, m => [{ k: 'def.mod', stat: 'to hit', n: -m[1] }]);   // Golden Light Of The Moiraides
add(/^until the end of the phase, \[?([A-Z][A-Z\- ]+?)\]? models in your unit have the \[?feel no pain (\d)\+\]? ability against \[?mortal wounds\]?\.?$/i, m => [{ k: 'unit.fnp', x: +m[2], vs: 'mortal', mkw: m[1].toUpperCase() }]);   // Incantation Of The Iron Soul
add(/^(?:your|your unit['’]s) \[?officer\]?(?: model)? can issue (?:one|1) \[?order\]? as if it were your \[?command phase\]?\.?$/i, () => [{ k: 'issueOrderNow', n: 1 }]);   // Inspired Command / Snap To It
add(/^until the start of your next command phase, the \[?conqueror imperative\]? and \[?protector imperative\]? are both active for your unit\.?$/i, () => [{ k: 'imp.both' }]);   // Transcendent Cogitation

add(/^your unit has \+(\d) Sv\.?$/i, m => [{ k: 'unit.stat', stat: 'Sv', n: -(+m[1]) }]);

// ---- Afflicted (Death Guard) por estratagemas ----
add(/^until the end of the battle, that enemy unit is Afflicted\.?$/i, () => [{ k: 'state', name: 'afflicted', dur: 'battle', onSel: true, ops: [{ k: 'unit.flag', flag: 'afflictedForced' }] }]);
add(/^that enemy unit is Afflicted until your unit has attacked\.?$/i, () => [{ k: 'state', name: 'afflicted', dur: 'attacker', onSel: true, ops: [{ k: 'unit.flag', flag: 'afflictedForced' }] }]);
add(/^each Afflicted enemy unit within range of that objective marker must take a Battle-shock test\.?$/i, () => null);

// ---- Codex Adeptus Custodes (11e, oct-2026): patrones de los textos del catálogo ----
const addB = (re, f) => P.push([{ exec: s => re.exec(String(s).replace(/\[|\]/g, '')), test: s => re.test(String(s).replace(/\[|\]/g, '')) }, f]);
const DUR = '(?:until the end of the (?:phase|turn),? )?';
addB(/^your unit is readied\.?$/i, () => [{ k: 'ready' }]);
addB(/^that fall-back move does not prevent your unit from being eligible to shoot or eligible to declare a charge this turn\.?$/i, () => [{ k: 'unit.elig', do: 'shoot', after: 'fellback' }, { k: 'unit.elig', do: 'declare a charge', after: 'fellback' }]);
addB(/^that fall-back move does not prevent your unit from being eligible to shoot this turn\.?$/i, () => [{ k: 'unit.elig', do: 'shoot', after: 'fellback' }]);
addB(/^that advance move does not prevent your unit from declaring a charge this turn\.?$/i, () => [{ k: 'unit.elig', do: 'declare a charge', after: 'advanced' }]);
addB(/^until the end of the turn, ranged weapons equipped by models in your unit have the assault ability(?:, and| and) that advance move does not prevent your unit from declaring a charge\.?$/i, () => [{ k: 'atk.abil', scope: 'ranged', abil: 'ASSAULT' }, { k: 'unit.elig', do: 'declare a charge', after: 'advanced' }]);
addB(/^that pile-in move can be up to D3\+3"\.?$/i, () => [{ k: 'unit.pileDist', expr: 'D3+3' }]);
addB(/^until the start of your next turn, each time an attack targets your unit, subtract 1 from the hit roll, and your unit cannot be targeted by snap shooting\.?$/i, () => [{ k: 'def.mod', stat: 'to hit', n: -1 }, { k: 'unit.flag', flag: 'noSnapTarget', val: true }]);
addB(/^until the end of the phase, each time a model in your unit makes a melee attack, you can ignore any or all modifiers to the hit roll and\/or wound roll\.?$/i, () => [{ k: 'atk.ignoreMods', scope: 'melee', hit: true, wound: true }]);
addB(/^until the end of the phase, each time a model in your unit makes a ranged attack, you can ignore any or all modifiers to the ballistic skill characteristic and to the hit roll\.?$/i, () => [{ k: 'atk.ignoreMods', scope: 'ranged', skill: true, hit: true }]);
addB(/^until the end of the phase, each time a model in your unit makes a melee attack that targets a unit with a toughness characteristic higher than that of your unit, add 1 to the wound roll\.?$/i, () => [{ k: 'atk.mod', scope: 'melee', stat: 'to wound', n: 1, cond: { tgtTHigher: true } }]);
addB(/^until the end of the phase, each time a model in your unit makes a ranged attack that targets an enemy unit within 9", add 1 to the strength characteristic of that attack\.?$/i, () => [{ k: 'atk.mod', scope: 'ranged', stat: 's', n: 1, cond: { within: 9 } }]);
addB(/^until the end of the phase, melee weapons equipped by models in your unit have the lethal hits: character\/monster ability\.?$/i, () => [{ k: 'atk.abil', scope: 'melee', abil: 'LETHAL HITS: CHARACTER/MONSTER' }]);
addB(/^until the end of the phase, your unit has the fights first ability and must be the next unit you select to fight\.?$/i, () => [{ k: 'unit.abil', abil: 'FIGHTS FIRST' }, { k: 'fight.next' }]);
addB(/^until the end of the turn, your unit has the mobile ability\.?$/i, () => [{ k: 'unit.abil', abil: 'MOBILE' }]);
addB(/^until the end of the phase, add 2 to the attacks characteristic of melee weapons equipped by models in your unit \(excluding character models\)\.?$/i, () => [{ k: 'wep.A', scope: 'melee', n: 2, nFn: (g, u, m) => (m && U.modelKw(m).includes('CHARACTER')) ? 0 : 2 }]);
addB(/^if an attack targets a psyker or battle-shocked unit, add 2 instead\.?$/i, () => [{ k: 'noop' }]);
addB(/^until the end of the phase, add 1 to the attacks characteristic of torrent weapons equipped by models in your unit\.?$/i, () => [{ k: 'wep.A', scope: 'ranged', n: 1, has: 'TORRENT', nFn: (g, u, m, w, t) => (t && (U.unitKeywords(t).has('PSYKER') || t.battleShocked)) ? 2 : 1 }]);
addB(/^until the end of the phase, when your unit shoots, you can re-roll one hit roll, one wound roll and one damage roll made for its ranged attacks\.?$/i, () => [{ k: 'freeRr', hit: 1, wound: 1, dmg: 1 }]);
addB(/^until the end of the phase, models in your unit can re-roll hit rolls of 1 when they make an attack\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1 }]);
addB(/^attacks that target your unit have -1 damage until that enemy unit has attacked\.?$/i, () => [{ k: 'def.dmg', n: -1 }]);
addB(/^until the end of the phase, each time a model in your unit is destroyed, if your unit has not been selected to fight this phase, roll one d6, adding 1 to the roll if that model is a character model: on a 3\+, do not remove that model from the battlefield\.?$/i, () => [{ k: 'fodMod', n: 1, kw: 'CHARACTER' }, { k: 'fightOnDeath', roll: 3 }]);
addB(/^when your unit has fought, or at the end of the phase \(whichever comes first\), remove that model from the battlefield\.?$/i, () => [{ k: 'noop' }]);
addB(/^until the end of the phase, melee weapons equipped by models in your unit have your choice of either the sustained hits 1 or lethal hits ability\.?$/i, () => [{ k: 'abilChoice', scope: 'melee', opts: ['SUSTAINED HITS 1', 'LETHAL HITS'] }]);
addB(/^select one enemy unit within 12" of and visible to your unit\.?$/i, () => [{ k: 'selVisible', kws: [], dist: 12 }]);
addB(/^until the end of the phase, if that enemy unit declares a charge, subtract 1 from the charge roll\.?$/i, () => [{ k: 'sel.chargeMod', n: -1 }]);
addB(/^until the end of the phase, each time an enemy model that is within engagement range of your unit makes an attack that does not target your unit, subtract 1 from the hit roll and subtract 1 from the wound roll\.?$/i, () => [{ k: 'shieldHonour' }]);

const RECON_AUGURY = u => { const k = U.unitKeywords(u); return ['PTERAXII', 'INFILTRATORS', 'RANGERS', 'SERBERYS RAIDERS', 'SERBERYS SULPHURHOUNDS'].some(x => k.has(x) || String(u.name).toUpperCase() === x); };   // Cohort Acquisitus: unidades con RECON AUGURY
const OVERRIDES = { 'Electromotive Energisation': [{ k: 'unit.stat', stat: 'M', n: 2 }], 'Microactuator Bracing': [{ k: 'unit.stat', stat: 'T', n: 1 }], 'Predation Protocols': [{ k: 'unit.elig', do: 'declare a charge', after: 'advanced' }], 'Muted Servomotors': [{ k: 'unit.abil', abil: 'STEALTH' }] };
async function bsTest(game, v, label, mod = 0) { const roll = game.dice.twoD6() + mod; const lds = U.alive(v).map(m => m.prof.Ld).filter(y => y != null); const ok = lds.some(l => roll >= l); if (!ok) { v.battleShocked = true; await game.trigger('battleShockFailed', v); } await game.notify(`${label}: ${v.name} test de battle-shock ${roll} → ${ok ? 'superado' : 'fallado'}.`, v.owner); return ok; }
const objNear = (m, ob, d) => Math.hypot(m.x - ob.x, m.y - ob.y) - m.r - 0.79 <= d + 1e-9;   // marcador de objetivo de 40 mm
const AUGMENTATIONS = [['Cholinergic Accelerants', [{ k: 'wep.A', scope: 'melee', n: 1 }]], ['Hyperadrenal Infusion', [{ k: 'unit.stat', stat: 'M', n: 2 }]], ['Paraneural Reactions', [{ k: 'atk.mod', scope: 'melee', stat: 'ws', n: 1 }]], ['Supracutaneous Chitination', [{ k: 'unit.stat', stat: 'T', n: 1 }]], ['Macrotensile Sinews', [{ k: 'atk.mod', scope: 'melee', stat: 's', n: 1 }]], ['Ophthalmic Enhancement', [{ k: 'atk.mod', scope: 'ranged', stat: 'bs', n: 1 }]]];
// ---- Boarding Actions 11e: estratagemas de destacamento (texto literal Wahapedia) ----
add(/^until the end of the phase, add (\d)["”″] to the move characteristic of models in your unit\.?$/i, m => [{ k: 'unit.stat', stat: 'M', n: +m[1] }]);
add(/^until the end of the phase, each time a model in your unit makes an attack, on a \[?critical wound\]?, improve the armour penetration characteristic of that attack by (\d)\.?$/i, m => [{ k: 'atk.apCrit', scope: 'all', n: +m[1] }]);
add(/^until the end of the phase, each time an attack targets your unit, if the attacking model is within (\d+)["”″] of your unit, subtract 1 from the hit roll\.?$/i, m => [{ k: 'def.mod', stat: 'to hit', n: -1, maxDistAtk: +m[1] }]);
add(/^until the end of the phase, each time an attack targets your unit, if the attacking model is not within (\d+)["”″], subtract 1 from the hit roll\.?$/i, m => [{ k: 'def.mod', stat: 'to hit', n: -1, minDistAtk: +m[1] }]);
add(/^until the end of the phase, each time a model in your unit makes an attack, if the strength characteristic of that attack is less than or equal to the toughness characteristic of the target, add 1 to the wound roll\.?$/i, () => [{ k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, cond: { sLeT: true } }]);
add(/^until the end of the phase, each time a model in your unit makes an attack, if it made a charge move this turn, you can re-roll the hit roll\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all', cond: { charged: true } }]);
add(/^until the end of the phase, each time a model in your unit makes an attack, you can re-roll the hit roll and you can re-roll the wound roll\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all' }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 'all' }]);
add(/^until the end of the phase, your model has the feel no pain 4\+ ability\.?$/i, () => [{ k: 'unit.fnp', x: 4, vs: 'all' }]);
add(/^until the end of the phase, your model has a 4\+ invulnerable save\.?$/i, () => [{ k: 'unit.inv', x: 4 }]);
add(/^until the end of the phase, your unit is eligible to shoot or perform a tactical manoeuvre in a turn in which it fell back\.?$/i, () => [{ k: 'unit.elig', do: 'shoot', after: 'fellback' }, { k: 'unit.elig', do: 'tactical', after: 'fellback' }]);

add(/^until the end of the phase, ranged weapons equipped by models in your unit \(excluding ballistus grenade launchers\) have the \[?sustained hits 1\]? ability while targeting units within (\d+)["”″]\.?$/i, m => [{ k: 'atk.abil', scope: 'ranged', abil: 'SUSTAINED HITS 1', cond: { within: +m[1], noWName: 'ballistus grenade launcher' } }]);
add(/^until the end of the phase, each time an attack targets your unit, subtract 1 from the hit roll and, if your unit has the incubi keyword, models in your unit have a 4\+ invulnerable save\.?$/i, () => [{ k: 'def.mod', stat: 'to hit', n: -1 }, { k: 'unit.inv', x: 4, needKw: 'INCUBI' }]);
add(/^in addition, each time a model in your unit makes a ranged attack, on a \[?critical wound\]?, improve the armour penetration characteristic of that attack by an additional 1\.?$/i, () => [{ k: 'atk.apCrit', scope: 'ranged', n: 1 }]);
add(/^the next time your unit is selected to move this phase, models in that unit can move through walls and closed hatchways as if they were not there, but when doing so, no model can move more than 6["”″]\.?$/i, () => [{ k: 'unit.flag', flag: 'baGhostMove', val: true }]);   // Insubstantial Entities / Translocation (BA)
add(/^each enemy unit within engagement range of your unit must take a \[?battle-shock test\]?, subtracting 1 from the result\.?$/i, () => [{ k: 'bs.engaged', n: -1 }]);   // Auric Storm / Abject Horror (BA)
add(/^each enemy unit within engagement range of your unit must take a \[?battle-shock test\]?\.?$/i, () => [{ k: 'bs.engaged', n: 0 }]);   // Alluring Grotesquerie (BA)
add(/^select one closed hatchway within 1["”“″] of your unit\.$/i, () => [{ k: 'ha.operate' }]);   // Access Overrides / Idle Hands / Crude Sabotage / Path of Pestilence (BA)
add(/^your unit can (?:attempt to )?operate that hatchway\.$/i, () => []);
add(/^until the end of the phase, after your unit ends a move, you can select one open hatchway it moved through during that move; close that hatchway\.$/i, () => [{ k: 'ha.lockdown' }]);   // Lockdown (BA)
add(/^until the end of the phase, you can re-roll saving throws of 1 made for models in your unit\.$/i, () => [{ k: 'unit.flag', flag: 'saveRr1' }]);   // Fate Syphoning (BA)
add(/^until the end of the phase, each time an attack targets your unit, if the attacking model is wholly on the opposite side of a hatchway from your unit, subtract 1 from the wound roll\.$/i, () => [{ k: 'def.mod', stat: 'to wound', n: -1, cond: { fn: (g, a, m, t) => { const B = require('./boarding'); return !!m && !!t && g.hatchways().some(h => U.alive(t).length && U.alive(t).every(o => B.opposite(m, o, h))); } } }]);   // Guardian Constructs (BA)
add(/^roll one d6: on a 2\+, until the end of the turn, enemy units cannot fire overwatch at your unit\.$/i, () => [{ k: 'va.roll' }]);   // Voidship Gladiators (BA)
add(/^your unit can make a normal or fall back move of up to d6["”″]\.$/i, () => [{ k: 'gi.move' }]);   // Gleeful Invasion (BA)
add(/^if your unit has the \[?battleline\]? keyword, those weapons have the \[?sustained hits 2\]? ability instead\.$/i, () => [{ k: 'atk.abil', scope: 'ranged', abil: 'SUSTAINED HITS 2', cond: { fn: (g, a, m) => !!m && U.unitKeywords(m.unit).has('BATTLELINE') } }]);   // Precognitated Firefields (BA)
add(/^until the end of the phase, desperate escape tests taken for models in your unit are automatically passed and your unit does not suffer mortal wounds from the lithe killers detachment rule\.$/i, () => [{ k: 'unit.flag', flag: 'desperateAuto' }, { k: 'unit.flag', flag: 'baNoLitheMW' }]);   // Soporific Scent (BA)
add(/^until the end of the phase, desperate escape tests taken for models in your unit are automatically passed, and each time your unit makes a normal, advance or fall back move, models in your unit can move through other models as if they were not there\.$/i, () => [{ k: 'unit.flag', flag: 'desperateAuto' }, { k: 'unit.flag', flag: 'baPassModels', val: () => true }]);   // Acrobatic Leaps (BA)
add(/^until the end of the phase, improve the armour penetration characteristic of splinter cannons, splinter rifles and splinter pistols equipped by models in your unit by 1\.$/i, () => [{ k: 'atk.mod', scope: 'ranged', stat: 'ap', n: 1, cond: { fn: (g, a, m, t, w) => !!w && /splinter (cannon|rifle|pistol)/i.test(String(w.name || '')) } }]);   // Deckplate Sweepers (BA)
add(/^in your opponent['’]s next command phase, each enemy unit on the battlefield must take a battle-shock test, subtracting 1 from the result\.$/i, () => [{ k: 'pd.arm' }]);   // Pervasive Dread (BA)
add(/^this stratagem cannot cause a unit to take two battle-shock tests in the same phase\.$/i, () => []);
add(/^until the end of the phase, each time a model in one of your units makes an attack that targets that enemy unit, improve the armour penetration characteristic of that attack by 1\.$/i, () => [{ k: 'atk.mod', scope: 'all', stat: 'ap', n: 1, onlySel: true }]);   // Ammo Rations (BA): solo la unidad objetivo del stratagem
add(/^if one or more of those weapons already have this ability, then until the end of the phase, each time an attack is made with such a weapon that targets a unit within 6["”″], add 1 to the hit roll\.$/i, () => [{ k: 'atk.mod', scope: 'ranged', stat: 'to hit', n: 1, cond: { wAbil: 'PISTOL', fn: (g, a, m, t) => { const G = require('./geom'); return !!m && !!t && U.alive(t).some(o => G.hdist(m, o) <= 6 + 1e-9); } } }]);   // Omni-Targeters (BA)
add(/^in addition, until the end of the phase, each time you roll to determine the number of attacks made with a weapon equipped by a model in your unit, you can re-roll the result\.$/i, () => [{ k: 'unit.flag', flag: 'rrAttCountAll' }]);   // Repel Boarders (BA)
add(/^until the end of the phase, melee weapons equipped by models in that enemy unit have the \[?hazardous\]? ability\.$/i, () => [{ k: 'hw.arm' }]);   // Hexbane Wards (BA)
add(/^in addition, each time a model in your unit makes an attack, you can ignore any or all modifiers to that attack['’]s ballistic skill characteristic and\/or to the hit roll\.$/i, () => [{ k: 'atk.ignoreMods', scope: 'ranged', skill: true, hit: true }, { k: 'atk.ignoreMods', scope: 'melee', hit: true }]);   // Wraithsight (BA)
add(/^select one enemy unit within engagement range of your unit and roll one d6: on a 2-4, that enemy unit suffers 1 \[?mortal wound\]?; on a 5\+, that enemy unit suffers 2 \[?mortal wounds\]?\.$/i, () => [{ k: 'fr.mw' }]);   // Fighting Retreat (BA)
add(/^until the end of the phase, improve the strength and armour penetration characteristics of melee weapons equipped by models in your unit by 1\.$/i, () => [{ k: 'atk.mod', scope: 'melee', stat: 's', n: 1 }, { k: 'atk.mod', scope: 'melee', stat: 'ap', n: 1 }]);   // Knife Work (BA)
add(/^until the end of the phase, add 1 to the strength characteristic of avenger shuriken catapults, shuriken catapults, shuriken pistols and shuriken cannons equipped by models in your unit\.$/i, () => [{ k: 'atk.mod', scope: 'ranged', stat: 's', n: 1, cond: { fn: (g, a, m, t, w) => !!w && /^(avenger )?shuriken (catapult|pistol|cannon)/i.test(String(w.name || '').trim()) } }]);   // Shuriken Storm (BA)
add(/^until the end of the phase, each time your model makes an attack, you can re-roll the hit roll and you can re-roll the wound roll\.$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all' }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 'all' }]);   // Targeting Algorithms (BA)
add(/^your unit can make an advance move\.$/i, () => [{ k: 'ad.move' }]);   // Eager to Fight (BA)
add(/^in addition, after your unit has shot this phase, if it is within 1["”″] of an open hatchway and is not within engagement range of one or more enemy units, you can close that hatchway\.$/i, () => [{ k: 'iw.hook' }]);   // Integrative Withdrawal (BA)
add(/^if that enemy unit is within 9["”″] of and visible to your unit, roll one d6: on a 2-5, that enemy unit suffers 1 \[?mortal wound\]?; on a 6, that enemy unit suffers 2 \[?mortal wounds\]?\.$/i, () => [{ k: 'ra.mw' }]);   // Rapid Ambush (BA)
add(/^if that enemy unit suffers one or more \[?mortal wounds\]? in this way, your unit can then make a normal move of up to d6["”″]\.$/i, () => [{ k: 'ra.move' }]);
add(/^until the end of your next \[?command phase\]?, add (\d) to the objective control characteristic of models in your unit\.?$/i, m => [{ k: 'unit.stat', stat: 'OC', n: +m[1] }]);   // Tower of Strength (BA): duración 'endNextCommand'
add(/^that enemy unit must take a battle-shock test, subtracting 1 from the result: if failed, until the end of the turn, that enemy unit cannot fire overwatch\.$/i, () => [{ k: 'pg.test' }]);   // Phantasm Grenades (BA)
add(/^select one objective marker within contagion range of and visible to your unit\.$/i, () => [{ k: 'sec.contagion' }]);   // Corrosive Curse (BA)
add(/^that objective marker is secured by your army\.$/i, () => [{ k: 'sec.sel' }]);   // Cloying Corruption / Corrosive Curse (BA)
add(/^your unit suffers d3 \[?mortal wounds?\]? and that objective marker is secured by your army\.$/i, () => [{ k: 'sec.mw' }]);   // Sickly Contaminants (BA)
add(/^if your unit is a \[?plaguebearers\]? unit, it only suffers 1 \[?mortal wound\]?, instead of d3\.$/i, () => []);
add(/^in addition, at the end of your turn, select one objective marker you control that your unit is within range of\.$/i, () => [{ k: 'sec.endTurn' }]);   // Critical Capture (BA)
add(/^you can discard 1 miracle dice\.$/i, () => [{ k: 'mir.discard' }]);   // Prayer of Precision / Radiant Illumination / Final Testament (BA)
add(/^if you discarded a miracle dice, you can re-roll the hit roll instead\.$/i, () => [{ k: 'mir.rrHit' }]);   // Prayer of Precision (BA)
add(/^if you discarded a miracle dice, subtract 2 from charge rolls made for ?that enemy unit instead\.$/i, () => [{ k: 'sel.chargeMod', n: -1, needMir: true }]);   // Radiant Illumination (BA): −1 base + −1 extra
add(/^until the end of the phase, each time a model in your unit is destroyed, if that model has not fought this phase, roll one d6, adding 1 to the result if you discarded a miracle dice: on a 4\+, do not remove the destroyed model from play; it can fight after the attacking unit has finished making its attacks, and is then removed from play\.$/i, () => [{ k: 'mir.fod' }]);   // Final Testament (BA)
add(/^until the end of the phase, each time a model in your unit is destroyed, if that model has not fought this phase, roll one d6, adding 1 if your unit has the \[?grotesques\]? keyword: on a 4\+, do not remove the destroyed model from play; it can fight after the attacking unit has finished making its attacks, and is then removed from play\.?$/i, () => [{ k: 'fod.grot' }]);   // Unfeeling Abominations (BA)
add(/^until the end of the phase, your unit can declare a charge that includes one or more targets that are not visible to it, provided each of those units that are not visible to it are wholly on the opposite side of that hatchway from your unit\.$/i, () => [{ k: 'noob.arm' }]);   // No Obstacle (BA)
add(/^until the end of the phase, when making ?a normal, advance or charge move, your unit can move through a single closed hatchway as if it was open\.$/i, () => [{ k: 'brute.arm' }]);   // Unstoppable Brutes (BA)
add(/^when doing so, that hatchway is opened and cannot be closed for the rest of the battle\.$/i, () => []);
add(/^this can allow that unit to declare a charge against enemy units that are not visible to it, but to do so those enemy units must be within 1["”″] of that hatchway and wholly on the opposite side of it from your unit\.$/i, () => []);
add(/^select one enemy unit within 1["”″] of your unit and on the opposite side of that hatchway from your unit, and roll one d6: on a 2-4, that enemy unit suffers 1 mortal wound; on a 5\+, that enemy unit suffers 2 mortal wounds\.$/i, () => [{ k: 'sc.mw' }]);   // Seeping Corrosion (BA)
add(/^until the end of the phase, if an enemy unit attempts to prevent that hatchway from being opened, when rolling off, you can re-roll your result\.$/i, () => [{ k: 'sc.rr' }]);
add(/^that enemy unit must take a leadership test, subtracting 1 if it is within 3["”″] of your unit: if failed, until the end of the phase, each time a model in that enemy unit makes an attack that targets your unit, an unmodified hit roll of 6 is required to score a hit, irrespective of the attacking weapon['’]s ballistic skill or any modifiers\.$/i, () => [{ k: 'ta.test' }]);   // Terrifying Aura (BA)
add(/^select any number of models in your unit\.$/i, () => [{ k: 'mm.sel' }]);
add(/^until the end of the phase, (add 1 to the attacks characteristic of|improve the strength and armour penetration characteristics of|add 1 to the attacks and strength characteristics of) melee weapons equipped by the selected models(?: by 1)?,? and each time you select targets for attacks made by those models, they must target an enemy unit that is wholly on the opposite side of a hatchway from them\.$/i, m => [{ k: 'mm.cfg', a: /attacks/i.test(m[1]) ? 1 : 0, s: /strength/i.test(m[1]) ? 1 : 0, ap: /armour penetration/i.test(m[1]) ? 1 : 0 }]);   // Imperious Advance / Ceramite Bulwark / Moulded Musculature (BA)
add(/^until the end of the phase, (?:when|each time) that enemy unit falls back, models in it must take desperate escape tests as if their unit was battle-shocked\.$/i, () => [{ k: 'mover.mustDesperate' }]);   // Savage Frenzy / Tether-Tendrils / Inescapable Judgement / Cowards' Bane (BA)
add(/^when doing so, if that enemy unit is also battle-shocked by other means, subtract 1 from each of those desperate escape tests\.$/i, () => [{ k: 'mover.hazMinus' }]);
add(/^select one closed hatchway within (\d+)["”″] of and visible to your unit\.$/i, m => [{ k: 'hatch.force', range: +m[1] }]);   // Overcharged Breach (BA)
add(/^open that hatchway and, until the end of the battle, that hatchway cannot be closed\.$/i, () => []);
add(/^until the end of the battle, that hatchway cannot be closed\.$/i, () => [{ k: 'hatch.noClose' }]);   // Loot On The Move (BA)
add(/^until the end of the turn, each time an attack targets your unit, worsen the armour penetration characteristic of that attack by (\d)\.$/i, m => [{ k: 'def.ap', n: +m[1] }]);
add(/^open every hatchway within 3["”″] of your model\.$/i, () => [{ k: 'hatch.openNear' }]);
add(/^when measuring this distance, ignore walls and closed hatchways\.$/i, () => []);   // Psychic Ingress (BA)
add(/^until the end of the phase, each time your model makes a psychic attack, you can re-roll the wound roll\.$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 'all', cond: { wAbil: 'PSYCHIC', fn: (g, a, m) => !!m && U.modelKw(m).includes('PSYKER') } }]);   // Tzeentch's Boon (BA)
add(/^if such a weapon already has that ability, until the end of the phase, each time an attack is made with that weapon, a successful unmodified hit roll of 5\+ scores a critical hit\.?$/i, () => [{ k: 'atk.crit', what: 'hit', n: 5, scope: 'melee', cond: { wAbil: 'SUSTAINED' } }]);   // Sanctified Slaughter (BA)
add(/^until the end of the phase, improve the armour penetration characteristic of storm bolters equipped by models in your unit by 1\.$/i, () => [{ k: 'atk.mod', scope: 'ranged', stat: 'ap', n: 1, cond: { wName: 'storm bolter' } }]);   // Psybolt Ammunition (BA)
add(/^select one of the following abilities: \[?lethal hits\]?, \[?ignores cover\]? or \[?sustained hits 1\]?\.$/i, () => [{ k: 'pp.select' }]);   // Adaptive Purge (BA)
add(/^until the end of the phase, ranged weapons equipped by models in your unit have that ability\.$/i, () => []);   // Adaptive Purge (aplicado por pp.select)
add(/^until the end of the phase, each time a model in your unit makes an attack, if your unit is within 6["”″] of a friendly cryptek unit, you can re-roll the hit roll\.$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all', cond: { fn: (g, a) => !!a && g.units.some(f => f !== a && f.owner === a.owner && f.location === 'battlefield' && U.alive(f).length && U.unitKeywords(f).has('CRYPTEK') && g.unitDist(a, f) <= 6 + 1e-9) } }]);   // Hologyric Simulation (BA)
add(/^if your unit has the cryptek keyword, you can re-roll the wound roll as well\.$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 'all', cond: { fn: (g, a) => !!a && U.unitKeywords(a).has('CRYPTEK') } }]);
add(/^until the end of your opponent['’]s next command phase, subtract 1 from battle-shock and leadership tests taken for all enemy units\.$/i, () => [{ k: 'game.bsEnemyMinus', n: 1 }]);   // Terrifying Screams (BA): duración 'endOppCommand'
add(/^until the end of the phase, each time a model in your unit makes an attack that targets a unit within contagion range of one or more units from your army, a critical hit is scored on an unmodified hit roll of 5\+, instead of only a 6\.$/i, () => [{ k: 'atk.crit', what: 'hit', n: 5, scope: 'all', cond: { fn: (g, a, m, t) => { const cf = g.contagionFns && g.contagionFns[a.owner]; if (!cf || !t) return false; return g.units.some(f => f.owner === a.owner && f.location === 'battlefield' && U.alive(f).length && U.unitKeywords(f).has('DEATH GUARD') && g.unitDist(f, t) <= cf({ unit: f }) + 1e-9); } } }]);   // Chinks In The Armour (BA)
add(/^select one enemy unit that had one or more models destroyed as a result of those attacks\.$/i, () => [{ k: 'gd.bs' }]);   // Grotesque Demise (BA)
add(/^after that move, if your unit is within range of an objective marker and no enemy units are within range of that objective marker, that objective marker is secured by your army\.$/i, () => [{ k: 'tt.secure' }]);   // Talon-Tip Swarm (BA)
add(/^until the end of the phase, each time your unit is selected to make a normal or advance move, it can attempt to operate one hatchway it is within 1["”″] of either at the start or end of that move\.$/i, () => [{ k: 'ee.arm' }]);   // Enhanced Efficiency (BA)
add(/^if it does, it cannot attempt to operate a hatchway again this turn\.$/i, () => []);
add(/^until the end of the phase, your model has a 3\+ invulnerable save\.?$/i, () => [{ k: 'unit.inv', x: 3 }]);   // Costly Blessing (BA)
add(/^at the end of the phase, your model suffers d3 mortal wounds\.?$/i, () => [{ k: 'cb.arm' }]);
add(/^that enemy unit must take a leadership test; if failed, that usage of that stratagem has no effect \(your opponent cannot use that stratagem again this phase\)\.?$/i, () => [{ k: 'ip.test' }]);   // Infernal Patrons (BA)
add(/^until the end of the phase, models in your unit can ignore other models in their unit for the purposes of determining visibility\.?$/i, () => [{ k: 'vis.own' }]);   // Omnissiah's Guidance / Swarm Hunters (BA)
add(/^in addition, if your unit is within synapse range of your army, each time a model in your unit makes an attack, you can re-roll the hit roll\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all', cond: { fn: (g, att) => !!(g.synapseRange && g.synapseRange(att)) } }]);   // Swarm Hunters (BA)
add(/^until the end of the phase, when setting up your unit on the battlefield using its deep strike ability, you can set it up unit anywhere on the battlefield that is more than 6["”″] horizontally away from all enemy models \(measure this distance as you would normally for the deep strike ability, ignoring walls and closed hatchways\)\.?$/i, () => [{ k: 'fs.arm' }]);   // Focusing Shrine (BA)
add(/^select one closed hatchway that is visible to and within range of one or more of the ranged weapons equipped by models in your unit\.$/i, () => [{ k: 'hatch.force', weapons: true }]);   // D-Strike (BA)
add(/^for each enemy unit within 3["”″] of that hatchway and wholly on the opposite side of it from your unit, until the start of your next shooting phase, that enemy unit is stunned\.$/i, () => [{ k: 'ds.stun' }]);
add(/^while a unit is stunned, each time a model in (?:that unit|it) makes an attack, subtract 1 from the hit roll\.$/i, () => []);
add(/^until the end of the phase, each time a model in one of your units makes an attack while firing overwatch, an unmodified hit roll of 5\+ is required to score a hit, instead of an unmodified 6\.$/i, () => [{ k: 'sw.arm' }]);   // Ship's Watch (BA)
add(/^when doing so, models in your units can ignore other models in their unit for the purposes of visibility, and each time a model in one of your units makes an attack, if that unit contains a canid model, a successful unmodified hit roll of 5\+ scores a critical hit\.$/i, () => []);
add(/^each target of that charge must take a battle-shock test\.?$/i, () => [{ k: 'vr.bs' }]);   // Vox-Amplified Roar (BA)
add(/^for each open hatchway within 3["”″] of your unit, you can close that hatchway\.?$/i, () => [{ k: 'nv.close' }]);   // Nanoscarab Virus (BA)
add(/^for each enemy unit within 3["”″] of that hatchway and wholly on the opposite side of it from your unit, until the start of your next movement phase, that enemy unit is stunned\.$/i, () => [{ k: 'ds.stun', until: 'move' }]);   // Unstoppable Rage (BA)
add(/^until the end of the phase, models in your unit can ignore enemy models for the purposes of determining visibility\.?$/i, () => [{ k: 'vis.enemy' }]);   // Phantasmic Munitions (BA)
add(/^until the end of the phase, each time a model in your unit makes a pile-in or consolidation move, it can ignore walls and other models for the purposes of determining which enemy units are visible to its own\.?$/i, () => [{ k: 'iv.arm' }]);   // Inescapable Vengeance (BA)
add(/^until the end of the phase, each time your unit makes a consolidation move, it can move up to d3\+3["”″] instead of up to 3["”″] and, if it cannot end that move within engagement range of one or more enemy units that are visible to it \(and in unit coherency\), it can still make that consolidation move, and when doing so can move in any direction\.?$/i, () => [{ k: 'ss.arm' }]);   // Serpent Strike (BA)
module.exports = { bsTest, OVERRIDES, RECON_AUGURY, AUGMENTATIONS, regenerate, returnDead, regenHeal, clampChar, returnSlot, hasState, processEndGains, runShootNow, runPostMove, grantedAbilities, rangeBonus, attacksSet, attacksBonus, condOk, applyAsync, eligible, parseEffect, splitSentences, durationOf, applyOps, modifyAttack, expire, effectsOn };

// Lote 99
add(/^each time the bearer makes a ranged attack, you can ignore any or all modifiers to the \[?hit roll\]?\.?$/i, () => [{ k: 'atk.ignoreMods', scope: 'ranged', hit: true }]);
add(/^each time a ranged attack targets your unit, models in (?:it|your unit) have the benefit of cover against that attack\.?$/i, () => [{ k: 'unit.flag', flag: 'benefitCover' }]);
add(/^your unit['’]s ranged attacks have:? \[?ignores cover\]?\.?$/i, () => [{ k: 'atk.abil', scope: 'ranged', abil: 'IGNORES COVER' }]);
add(/^if your unit is riled up, \[?sustained hits (\d)\]?\.?$/i, m => [{ k: 'atk.abil', scope: 'ranged', abil: 'SUSTAINED HITS ' + m[1], needState: 'riledUp' }]);
// Lote 111: Macro-Extinction Protocols
add(/^each time (?:your unit|this model|a model in your unit) makes an attack that targets an? \[?(MONSTER|VEHICLE)\]? or \[?(MONSTER|VEHICLE)\]? unit, add 1 to the hit roll\.?$/i, m => [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1, cond: { kw: [m[1].toUpperCase(), m[2].toUpperCase()] } }]);
add(/^if that target is \[?(TITANIC|TOWERING)\]? or \[?(TITANIC|TOWERING)\]?, add 1 to the wound roll as well\.?$/i, m => [{ k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, cond: { kw: [m[1].toUpperCase(), m[2].toUpperCase()] } }]);

// Lote 123: Oath of Moment target (Sternguard Focus y similares)
add(/^(?:until the end of the phase, )?each time a model in your unit makes an attack that targets your oath of moment target, you can re-roll the wound roll\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 'all', cond: { oath: true } }]);
add(/^(?:until the end of the phase, )?each time a model (?:in your unit|from your army with the oath of moment ability) makes an attack that targets your oath of moment target, you can re-roll a wound roll of 1\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 1, cond: { oath: true } }]);
// Overwhelming Short-Range Firepower (el texto de origen trae 'or 1' por 'of 1' y un '@' final)
add(/^(?:until the end of the phase, )?each time (?:your unit|this model) makes an attack that targets the closest eligible enemy unit, re-roll a hit roll of 1 and re-roll a wound roll (?:of|or) 1\.?(?: @)?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1, cond: { closest: 1e9 } }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 1, cond: { closest: 1e9 } }]);


// ---- Imperial Agents 11e (Faction Pack v1.3) ----
addB(/^select one enemy \[?([A-Z]+)\]? unit on the battlefield\.?$/i, m => [{ k: 'select', who: 'enemy', reqKw: m[1].toUpperCase() }]);
addB(/^until the start of your next command phase, each time a model in your unit targets that \[?([A-Z]+)\]? unit, its weapons have the \[?precision\]? ability\.?$/i, () => [{ k: 'atk.abil', scope: 'all', abil: 'PRECISION', onlySel: true }]);
addB(/^until the end of the phase, your unit can only be selected as the target of a ranged attack if the attacking model is within (\d+)", or, if your unit has the lone operative ability, if the attacking model is within (\d+)"\.?$/i, m => [{ k: 'def.rangeLimit', dist: +m[1], loneDist: +m[2] }]);
addB(/^until the end of the phase, each time a model in your unit makes an attack that targets an enemy unit (?:that is )?within range of an objective marker, that attack has the sustained hits 1, lance and ignores cover abilities\.?$/i, () => ['SUSTAINED HITS 1', 'LANCE', 'IGNORES COVER'].map(a => ({ k: 'atk.abil', scope: 'all', abil: a, cond: { tgtObj: true } })));
addB(/^until the end of the phase, each time a model in your unit makes a ranged attack that targets a unit within (\d+)", (?:add 1 to the strength characteristic and improve the armour penetration characteristic of that attack by 1|improve the strength and armour penetration characteristics of that attack by 1)\.?$/i, m => [{ k: 'atk.mod', scope: 'ranged', stat: 's', n: 1, cond: { within: +m[1] } }, { k: 'atk.mod', scope: 'ranged', stat: 'ap', n: 1, cond: { within: +m[1] } }]);
addB(/^until the end of the phase, ranged weapons \(excluding devastating wounds weapons ?\) equipped by models in your unit have the anti-infantry 2\+ and anti-monster 5\+ abilities\.?$/i, () => [{ k: 'atk.abil', scope: 'ranged', abil: 'ANTI-INFANTRY 2+', cond: { noWAbil: 'DEVASTATING' } }, { k: 'atk.abil', scope: 'ranged', abil: 'ANTI-MONSTER 5+', cond: { noWAbil: 'DEVASTATING' } }]);
addB(/^if that attack is made by an officio assassinorum model and it targets the enemy warlord, you can re-roll the wound roll instead\.?$/i, () => [{ k: 'atk.rr', what: 'wound', v: 'all', scope: 'all', cond: { selfKw: ['OFFICIO ASSASSINORUM'], tgtWarlord: true } }]);
addB(/^in addition, if it is a ?culexus assassin unit, until the end of the phase, change the damage characteristic of ranged weapons equipped by models in your unit to (\d+)\.?$/i, m => [{ k: 'atk.mod', scope: 'ranged', stat: 'dset', n: +m[1], cond: { selfKw: ['CULEXUS ASSASSIN'] } }]);
addB(/^until the end of the phase, subtract 1 from charge rolls made for that enemy unit, or, if your unit is a vindicare assassin, subtract 2 from charge rolls made for that enemy unit instead\.?$/i, () => [{ k: 'sel.chargeMod', n: -1, unlessSelfKw: 'VINDICARE ASSASSIN' }, { k: 'sel.chargeMod', n: -2, ifSelfKw: 'VINDICARE ASSASSIN' }]);
addB(/^in addition, if it is a \[?callidus assassin\]? unit and it makes a charge move as a result of this stratagem, until the end of the turn, add 1 to wound rolls made for melee attacks by models in your unit\.?$/i, () => [{ k: 'atk.mod', scope: 'melee', stat: 'to wound', n: 1, cond: { selfKw: ['CALLIDUS ASSASSIN'], fn: (g, a) => !!(g.tf(a) && g.tf(a).charged) } }]);
addB(/^until the end of the phase, all psychic weapons equipped by models in the attacking unit have the \[?hazardous\]? ability\.?$/i, () => [{ k: 'sel.hazardous', psychic: true }]);
addB(/^select the furor tactics, malleus tactics or purgatus tactics\.?$/i, () => [{ k: 'tacticChoice' }]);
addB(/^until the start of your next command phase, that deathwatch mission tactic is active for your unit instead of any other deathwatch mission tactic that is active for it, even if that tactic has already been selected this battle\.?$/i, () => []);
addB(/^if that test is failed, then until the end of the phase, each time a friendly \[?agents of the imperium\]? unit makes an attack that targets that \[?daemon\]? unit, that attack has the \[?devastating wounds\]? ability\.?$/i, () => [{ k: 'ritesExorcism' }]);
addB(/^until the start of your next command phase, that deathwatch mission tactic is active for your unit instead of any other deathwatch mission tactic that is active for your army, even if you have already selected that deathwatch mission tactic this battle\.?$/i, () => []);
addB(/^when doing so, you must select one or more of those enemy units as the targets of that charge\.?$/i, () => []);
addB(/^in addition, if it is a \[?callidus assassin\]? unit and it makes a charge move as a result of this stratagem, until the end of the turn, each time a model in your unit makes a melee attack, add 1 to the wound roll\.?$/i, () => [{ k: 'atk.mod', scope: 'melee', stat: 'to wound', n: 1, cond: { selfKw: ['CALLIDUS ASSASSIN'], fn: (g, a) => !!(g.tf(a) && g.tf(a).charged) } }]);
addB(/^remove your unit from the battlefield\.?$/i, () => [{ k: 'rtrelocate' }]);
addB(/^in the reinforcements step of your next movement phase, set your unit up anywhere on the battlefield that is more than (\d+)" horizontally away from all enemy models\.?$/i, () => []);

// ---- Custodes 11e: ardides restantes ----
addB(/^your unit can shoot as if it were your shooting phase, but it can only target that enemy unit\.?$/i, () => [{ k: 'shootReact', needVisible: false }]);
addB(/^if it does, any charge roll above 6 is treated as a 6, and it can target any enemy unit within 6["”]\.?$/i, () => [{ k: 'chargeNow', within: 6, cap6: true }]);
addB(/^your unit can declare a charge, but it can only target enemy units that made a fall-back move this phase and are within maximum charge distance\.?$/i, () => [{ k: 'chargeNow', within: 12, onlyFellBack: true }]);
addB(/^until the end of the turn, you can ignore any or all modifiers to the move characteristic of models in your unit, to advance rolls made for it and to charge rolls made for it\.?$/i, () => [{ k: 'unit.flag', flag: 'ignoreNegMods' }]);
add(/^you can select the objective consolidation mode for that consolidation move, regardless of that consolidation move['’]s before moving restrictions\.?$/i, () => [{ k: 'unit.flag', flag: 'consolObjAny', val: 'Establish Supremacy' }]);   // Establish Supremacy
add(/^designer['’]s note: this means your unit can move out of \[?engagement range\]? with enemy units, provided it meets the conditions of the objective consolidation mode\.?$/i, () => []);
addB(/^your unit can use the objective consolidation mode, regardless of its before moving restrictions\.?$/i, () => [{ k: 'unit.flag', flag: 'consolObjAny' }]);
addB(/^until the end of the phase, while a friendly adeptus custodes unit is within 6" of your unit, models in that unit can re-roll hit rolls of 1 when they make an attack\.?$/i, () => [{ k: 'honouredInterred' }]);
addB(/^that unit is split into separate units, each containing one model\.?$/i, () => [{ k: 'splitAll' }]);
addB(/^these new units each have a starting strength of 1\.?$/i, () => []);
addB(/^you can target your unit with this stratagem even though it was just destroyed\.?$/i, () => []);
addB(/^select one objective your unit was controlling that has no enemy units \(excluding aircraft\) within range\.?$/i, () => [{ k: 'objFilter', noEnemy: true, exclKw: 'AIRCRAFT', wasControlling: true }]);
addB(/^until the end of the turn, that unit is prosecuted\.?$/i, () => []);
addB(/^each time an attack targets a prosecuted unit, improve the armour penetration characteristic of that attack by 1\.?$/i, () => [{ k: 'sel.defMod', stat: 'ap', n: 1 }]);
addB(/^until the end of the phase, models in your unit can target enemy units that are within engagement range of one or more friendly units with ranged weapons \(excluding blast weapons ?\), provided the target is within (\d+)"\.?$/i, m => [{ k: 'unit.flag', flag: 'lineOfFire', val: +m[1] }]);
addB(/^that objective marker is said to be warded and remains under your control, even if you have no models within range of it, until your opponent controls it at the start or end of any turn\.?$/i, () => [{ k: 'selectObj', near: true }, { k: 'obj.secure' }]);
addB(/^while an objective marker is warded and under your control, enemy \[?daemon\]? units cannot be set up on the battlefield within (\d+)" of it\.?$/i, m => [{ k: 'objWard', kw: 'DAEMON', dist: +m[1] }]);
addB(/^until the end of the phase, each time an? \[?agents of the imperium\]? unit from your army arrives from strategic reserves this turn, it can be set up within your opponent['’]s deployment zone \(all other restrictions still apply\)\.?$/i, () => [{ k: 'mastersVoid' }]);
addB(/^until the end of the phase, each time a \[?precision\]? attack is allocated to a \[?character\]? model in your unit, if your unit contains one or more bodyguard models, roll one d6: on a 2\+, that attack is allocated to a bodyguard model of your choice instead\.?$/i, () => [{ k: 'unit.flag', flag: 'selflessBodyguard' }]);
addB(/^while making that move, each model in your unit can be set up within the set-up distance of that transport\.?$/i, () => [{ k: 'disembark.near' }]);   // Aggressive Disembarkation (Gauntlet Task Force)
addB(/^this allows you to set up your unit within the set-up distance of your transport, instead of wholly within that distance\.?$/i, () => []);
addB(/^this means your unit can move out of engagement range with enemy units, provided it meets the conditions of the objective consolidation mode\.?$/i, () => []);   // Emperor’s Domain (aclaración; la lógica está en la consolidación)
addB(/^roll one d6 for each unit that is within 3["”] of that hatchway, if that hatchway is visible to that unit and that unit is wholly on the opposite side of it from your unit: on a 2-4, that enemy unit suffers 1 mortal wound; on a 5\+, that enemy unit suffers 2 mortal wounds\.?$/i, () => [{ k: 'hatch.mortal' }]);   // Brute Force
addB(/^until the end of the turn, each time a model in your unit makes a ranged attack that targets an enemy unit wholly on the opposite side of that hatchway from them, a critical hit is scored on an unmodified hit roll of 5\+, instead of only a 6\.?$/i, () => [{ k: 'hatch.crit' }]);   // Responsive Volley
addB(/^until the end of the phase, each agents of the imperium unit from your army that is arriving from strategic reserves this turn can be set up within your opponent['’]s deployment zone \(all other restrictions still apply\)\.?$/i, () => [{ k: 'mastersVoid' }]);   // Masters of the Void
addB(/^until the end of the phase, each time an attack with the precision ability is allocated to a character model in your unit, if there are one or more bodyguard models in your unit, roll one d6: on a 2\+, that attack is allocated to a bodyguard model of your choice in your unit instead\.?$/i, () => [{ k: 'unit.flag', flag: 'selflessBodyguard' }]);   // Selfless Bodyguard
addB(/^until the end of the phase, models in your unit have a 4\+ invulnerable save and, after the attacking unit has resolved its attacks, unless your unit is within engagement range of one or more enemy units, it can make a normal move of up to 6["”] \(when doing so, models in this unit move as if they have the fly keyword\)\.?$/i, () => [{ k: 'unit.inv', x: 4 }, { k: 'postShootMove', dist: 6, fly: true }]);   // Displacer Field
addB(/^after the attacking unit has fought, roll one d6 for each model from your unit that was destroyed as a result of those attacks: on a 6, the attacking unit suffers 1 mortal wound\.?$/i, () => [{ k: 'gripPox' }]);   // Grip Of The Walking Pox
addB(/^if your unit is not destroyed after the attacking unit has fought, enemy models destroyed as a result of this stratagem count as enemy models destroyed by an attack made by a model in your unit for the purposes of the curse of the walking pox ability\.?$/i, () => [{ k: 'gripPox.count' }]);
addB(/^in addition, any enemy units that suffer mortal wounds as a result of this stratagem are afflicted until the start of your next turn\.?$/i, () => [{ k: 'dd.afflict' }]);   // Putrid Detonation
addB(/^after the attacking unit has finished making its attacks, if your unit is not within engagement range of one or more enemy units, it can make a normal move of up to (\d+)" as if it had the \[?fly\]? keyword\.?$/i, m => [{ k: 'displacerMove', n: +m[1] }]);
addB(/^your model can use that ['‘’]once per battle['‘’] ability one additional time during the battle \(but not in the same phase\)\.?$/i, () => [{ k: 'gildedChampion' }]);
