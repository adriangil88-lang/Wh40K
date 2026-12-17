'use strict';
// Catálogo de estratagemas de destacamento (11ª). Convierte las cartas leídas (when/target/effect/cp) en definiciones para strat.js.
// Alcance honesto: el motor valida CP, momento (fase), objetivo por palabras clave, 1 vez por fase y 1 estratagema por unidad;
// el EFECTO se registra como efecto activo con su texto (popup) y lo resuelve el jugador; los efectos numéricos concretos
// se automatizan por patrones en effects.js (Fase siguiente).
const U = require('./unit');
const E = require('./effects');
const PHASES = { command: /command phase/i, movement: /movement phase/i, shooting: /shooting phase/i, charge: /charge phase/i, fight: /fight phase/i };
const kws = s => [...String(s || '').matchAll(/\[([^\]]+)\]/g)].map(m => m[1].toUpperCase());
function windowsOf(when, target) {
  const w = []; const t = String(when || '');
  if (/fight phase\]?, when a friendly .*unit is selected to make a \[?consolidation move/i.test(t)) return ['fight.consolidateSelected'];   // Establish Supremacy
  if (/has just \[?destroyed\]? the unit you selected at the start of your \[?command phase\]? as the target of your \[?assemblage of might\]?/i.test(t + ' ' + String(target || ''))) return ['unit.destroyed'];   // Slayer Of Champions
  if (/when the last model in a unit is \[?destroyed\]?, before removing it from play/i.test(t)) return ['model.destroyed'];   // Summoned By Slaughter
  if (/just before an \[?endless multitude\]? unit from your army that is within \[?synapse range\]? of your army makes a \[?surge move\]?/i.test(t)) return ['surge.before'];   // Synaptic Goading
  if (/just before an? \[?[A-Z ]+\]? unit from your army \[?consolidates\]?/i.test(t)) return ['fight.consolidateSelected'];   // Overrun
  if (/shooting phase\]?, (?:just after|when) an? (?:friendly )?[^,]*? unit (?:from your army )?has \[?shot/i.test(t) && !/enemy unit/i.test(t)) return ['shooting.ownAfterShot'];
  if (/start of the \[?battle-shock step\]? of your \[?command phase/i.test(t)) return ['command.battleshockStep'];
  if (/^your opponent['’]s \[?command phase\]?, at the start of the \[?battle-shock step/i.test(t)) return ['command.battleshockStep'];   // Fell Sacrifice (BA)   // Mob Mentality
  if (/^\s*\[?fight phase\]?, just after an? [^,]*? (?:unit )?from your army has selected its targets/i.test(t)) return ['fight.ownTargetsSelected'];   // Vicious Blades
  if (/^\s*\[?fight phase\]?, just after an? [^,]*? unit from your army has \[?fought/i.test(t)) return ['fight.ownAfterFought'];   // Poisoner's Art
  if (/just after you \[?complete a contract/i.test(t)) return ['command.contractCompleted'];   // Enemies Without Number
  if (/^\s*start of your \[?movement\]? or \[?charge phase/i.test(t)) return ['movement.start', 'charge.start'];   // Preternatural Agility
  if (/your \[?command phase\]?, when a friendly .*unit uses an? \[?bondsman\]? ability/i.test(t)) return ['command.bondsmanUsed'];   // Helm Conditioning
  if (/^your \[?shooting phase\]? or the \[?fight phase\]?, just after an? \[?death guard\]? unit from your army .* has shot or fought/i.test(t)) return ['shooting.ownAfterShot', 'fight.ownAfterFought'];   // Grotesque Demise
  if (/shooting phase\]?, just after an? [^,]*? model from your army has shot/i.test(t)) return ['shooting.ownAfterShot'];   // Exemplar's Wisdom
  if (/your \[?charge phase\]?, just after an? [^,]*? unit from your army \[?declares a charge/i.test(t)) return ['charge.ownDeclared'];   // Precision Onslaught
  if (/any phase, when a friendly \[?orks aircraft\]? unit is \[?destroyed\]?, before rolling for any \[?deadly demise\]?/i.test(t)) return ['model.destroyed'];   // Flyin' Headbutt
  if (/your opponent['’]s \[?movement phase\]?, when an enemy unit is selected to make a \[?fall-back move\]?, if that enemy unit is \[?engaged\]? with a friendly/i.test(t)) return ['movement.fallBackSelected'];   // Where D'Ya Fink You're Going?
  if (/your opponent['’]s \[?shooting phase\]?, when an enemy unit has shot\.?$/i.test(t.trim())) return ['shooting.afterShot'];   // Goaded Into Action
  if (/your opponent['’]s \[?shooting phase\]?, when an enemy unit targets a friendly/i.test(t)) return ['shooting.targetsSelected'];   // Hulking Brutes / Grot Shields
  if (/your opponent['’]s \[?charge phase\]?, just after an enemy unit has \[?declared a charge/i.test(t)) return ['charge.targetsSelected'];   // Combat Embarkation
  if (/your opponent['’]s \[?movement phase\]?, just after an enemy unit .*is selected to \[?fall back/i.test(t)) return ['movement.fallBackSelected'];   // Combined Fire
  if (/has used an? \(?once per battle, per unit\)? datasheet ability|has used an ability on its datasheet or from an enhancement that says it can only be used once per battle/i.test(t)) return ['ability.usedOnce'];   // Gilded Champion / Superhuman Reserves
  if (/just after an? \[?heavy transport\]? unit from your army with the \[?deadly demise\]? ability is \[?destroyed/i.test(t)) return ['transport.ddSix'];   // Machine Wrath
  if (/just after an enemy unit destroys an? \[?genestealer cults character\]? model from your army/i.test(t)) return ['model.destroyed'];   // Saintly Paroxysm / Vengeance For The Martyr!
  if (/just after an? .*model.* (?:from your army )?(?:with the .*ability.* )?is \[?destroyed/i.test(t)) return ['model.destroyed'];
  if (/shooting phase\]? or the \[?fight phase\]?, when a friendly .*unit is \[?selected to attack/i.test(t)) return ['shooting.select', 'fight.afterSelect'];
  if (/just after an? \[?necrons monster\]? unit from your army destroys an enemy unit/i.test(t)) return ['necrons.monsterKill'];   // Mass Transmogrification
  if (/movement phase/i.test(t) && /friendly .*unit.* is selected to make an? \[?ingress move/i.test(t)) return ['movement.ingressSelected'];
  if (/^\s*end of your opponent['’]s turn\.?\s*$/i.test(t)) return ['fight.end'];   // The Realm Of Chaos
  if (/just after a \[?shadow legion\]? unit from your army is \[?destroyed\]?, before removing the last model in that unit from the battlefield and before rolling any dice for the \[?deadly demise\]? ability/i.test(t)) return ['model.destroyed'];   // Spiteful Demise
  if (/just after an? \[?war dog\]? unit from your army that has not been \[?selected to attack\]? this phase is \[?destroyed/i.test(t)) return ['model.destroyed'];   // Animalistic Rage (antes de Deadly Demise)
  if (/^\s*\[?fight phase\]?, just after an? \[?tyranids\]? unit from your army destroys an enemy unit/i.test(t)) return ['unit.ownKill'];   // Talon-Tip Swarm
  if (/^\s*start or end of any turn, when an enemy unit attempts to \[?seize\]? an objective marker you have \[?secured|^\s*end of any phase, when an objective marker \[?secured\]? by your army would be \[?seized\]?/i.test(t)) return ['objective.seize'];   // Infestation / Horrifying Form (BA)
  if (/just after an? \[?emperor.s children\]? unit from your army destroys an enemy unit/i.test(t)) return ['unit.ownKill'];
  if (/^\s*\[?fight phase\]?, just after an? \[?(?:destroyer cult|world eaters)\]?.*unit from your army destroys an enemy unit|^\s*\[?fight phase\]?, just after an enemy unit is destroyed by a \[?destroyer cult\]? unit from your army/i.test(t)) return ['unit.ownKill'];   // Bathed in Blood / Blood Rite (BA)   // Unbound Arrogance / Sustained By Agony
  if (/your opponent['’]s \[?shooting phase\]? or the \[?fight phase\]?, just after an enemy unit destroys an? .*unit from your army/i.test(t)) return ['mine.destroyedByEnemy'];   // Vaul's Vengeance
  if (/just after an enemy unit fails a \[?battle-shock test/i.test(t)) return ['battleshock.failed'];   // Pterrorshades (Traitoris Lance)
  if (/your opponent['’]s \[?shooting phase\]? or the \[?fight phase\]?, just after an? .*unit from your army .*is \[?destroyed/i.test(t)) return ['mine.destroyedByEnemy'];   // Regimental Reinforcements
  if (/just after an enemy unit ends a move within \d+" of one or more of your \[?cult ambush\]? markers/i.test(t)) return ['cultAmbush.enemyMoved'];   // In The Shadow Of Iron, Along Shadowed Trails, Evasive Vanguard
  if (/^\s*any phase\.?\s*$/i.test(t) && /character\]? model from your army.*that was just \[?destroyed/i.test(String(target || ''))) return ['model.destroyed'];   // Divine Intervention
  if (/just after an? \[?adepta sororitas\]? unit from your army suffers a \[?mortal wound\]?/i.test(t)) return ['unit.mortalSuffered'];   // Shield Of Faith
  if (/just after an? .*unit.*is destroyed/i.test(t) && !/your opponent/i.test(t)) return ['unit.destroyed'];
  if (/^your movement phase, when an? \[?death guard\]? unit from your army .* attempts to open an? \[?hatchway\]?/i.test(t)) return ['hatchway.attempt'];   // Seeping Corrosion
  if (/just after an? .*unit from your army \(excluding [^)]*\) opens an? \[?hatchway\]?/i.test(t)) return ['hatchway.opened'];   // Unstoppable Rage
  if (/just after an? .*unit from your ?army opens an? \[?hatchway\]?/i.test(t)) return ['hatchway.opened'];
  if (/just after an? .*unit from your army has opened an? \[?hatchway\]?/i.test(t)) return ['hatchway.opened'];   // Living Avalanche / Next Prize / Terrifying Ambush
  if (/^your opponent['’]s \[?movement phase\]?, just after an enemy unit opens an? \[?hatchway\]?/i.test(t)) return ['hatchway.opened'];   // Predatory Pounce   // Brute Force / Responsive Volley
  if (/when a friendly \[?[A-Z' ]+\]? unit \[?embarked\]? within an? \[?transport\]? is \[?selected to move\]?/i.test(t)) return ['disembark.selected'];   // Aggressive Disembarkation (Gauntlet Task Force)
  if (/^\s*any phase\.?\s*$/i.test(t) && /with the \[?deadly demise\]? ability that was just destroyed/i.test(String(target || ''))) return ['model.destroyed'];   // Putrid Detonation: antes de la tirada de Deadly Demise
  if (/^\s*any phase\.?\s*$/i.test(t) && /was just destroyed/i.test(String(target || ''))) return ['unit.destroyed'];   // Staged Death
  if (/your \[?movement phase/i.test(t) && /just after an? .*unit from your army \[?falls back/i.test(t)) return ['movement.afterOwnFallBack'];
  if (/^your \[?movement\]? or \[?charge phase\]?, just after an enemy unit is selected to fire \[?overwatch/i.test(t)) return ['overwatch.selected'];   // Shocking Onslaught (BA)
  if (/your opponent['’]s \[?shooting phase\]?, just after an enemy unit is selected to perform a \[?tactical manoeuvre/i.test(t)) return ['tactical.selected'];   // Growing Dread (BA)
  if (/when an enemy unit engaged with your unit is selected to make a fall-back move/i.test(t)) return ['movement.fallBackSelected'];
  if (/your opponent['’]s \[?movement phase\]?, when an \[?unravelling\]? enemy unit is selected to \[?fall back\]?/i.test(t)) return ['movement.fallBackSelected'];
  if (/movement phase/i.test(t) && /just after an enemy unit \[?falls back/i.test(t)) return ['movement.afterEnemyMove'];
  if (/movement phase/i.test(t) && /(?:just after an enemy unit ends an? |when an enemy unit ends a move)/i.test(t)) return ['movement.afterEnemyMove'];
  if (/charge phase/i.test(t) && /just after an enemy unit ends a \[?charge move/i.test(t)) return ['charge.afterEnemyCharge'];
  if (/movement\/charge phase/i.test(t) && /friendly .*unit is selected to move or declares a charge/i.test(t)) return ['movement.ownMoveSelected', 'charge.ownDeclared'];   // Untrammelled Ferocity (v1.7)
  if (/charge phase/i.test(t) && /when a friendly .*unit ends a charge move/i.test(t) && !/enemy/i.test(t)) return ['charge.afterMove'];   // Archdisruptor Darts (v1.7)
  if (/movement phase/i.test(t) && /friendly .*unit is selected to make an? .*(?:advance|fall)/i.test(t) && !/enemy/i.test(t)) return ['movement.ownMoveSelected'];
  if (/movement phase/i.test(t) && /friendly .*unit ends an? \[?(?:normal|advance|fall|move)/i.test(t) && !/enemy/i.test(t)) return ['movement.afterOwnMove'];
  if (/shooting phase/i.test(t) && /friendly .*unit \[?starts an action/i.test(t)) return ['action.started'];
  if (/when an enemy unit targets a friendly/i.test(t)) { const ws = []; if (/shooting phase|any phase/i.test(t)) ws.push('shooting.targetsSelected'); if (/fight phase|any phase/i.test(t)) ws.push('fight.targetsSelected'); if (ws.length) return ws; }
  if (/shooting phase\]? or the \[?fight phase\]?, just after an enemy unit has shot or fought/i.test(t)) return ['shooting.afterShot', 'fight.afterEnemyResolved'];   // Hyperphasic Recall
  if (/fight phase/i.test(t) && /when an enemy unit has fought/i.test(t)) return ['fight.afterEnemyResolved'];
  if (/^\s*any phase, just after your opponent targets a unit from their army with a stratagem/i.test(t)) return ['stratagem.targeted'];   // Infernal Patrons
  if (/^\s*your movement phase, at the start of the reinforcements step/i.test(t)) return ['movement.start'];   // Focusing Shrine (el motor integra Reinforcements en la selección de unidades de Move Units)
  if (/^\s*your opponent['’]s movement or charge phase\.?\s*$/i.test(t)) return ['movement.endOpp', 'charge.start', 'charge.end'];   // Ship's Watch
  if (/^\s*fight phase, just after an enemy unit has selected its targets/i.test(t)) return ['fight.targetsSelected'];   // Costly Blessing
  if (/^\s*any phase, just after an enemy unit has selected its targets/i.test(t)) return ['shooting.targetsSelected', 'fight.targetsSelected'];   // Psychic Dominion
  if (/just after you take a psychic test for/i.test(t)) return ['shooting.ritualTest'];   // Arcane Focus
  if (/just after a saving throw is failed for/i.test(t)) return ['save.failed'];   // Destined By Fate
  if (/shooting phase\]?(?: or the \[?fight phase\]?)?, just after an? .*(?:unit )?from your army has selected its targets/i.test(t) && !/enemy unit has/i.test(t)) return /fight phase/i.test(t) ? ['shooting.ownTargetsSelected', 'fight.ownTargetsSelected'] : ['shooting.ownTargetsSelected'];   // Illuminating Fire
  if (/opponent['’]s \[?shooting phase\]? or the \[?fight phase\]?, just after an enemy \[?vehicle\]? unit is \[?selected to shoot or fight\]?/i.test(t)) return ['shooting.enemySelect', 'fight.enemySelect'];   // Emp Grenades
  if (/opponent['’]s \[?charge phase\]?, just after an enemy unit has selected its charge target/i.test(t)) return ['charge.targetsSelected'];   // Photon Grenades
  if (/^\s*\[?fight phase\]?, just after an enemy unit destroys an? .*unit from your army/i.test(t)) return ['mine.destroyedByEnemy'];   // Firing Line
  if (/just after an enemy unit has selected (?:its|ts) targets/i.test(t)) {          // ventana fina: antes de resolver los ataques
    const ws = []; if (/shooting phase/i.test(t)) ws.push('shooting.targetsSelected'); if (/fight phase/i.test(t)) ws.push('fight.targetsSelected');
    if (ws.length) return ws;
  }
  if (/(?:just after|when) an enemy unit(?: that targeted an? [^,]*?)? has (?:shot|resolved its attacks)/i.test(t) && /shooting phase/i.test(t) && !/destroyed/i.test(t)) return ['shooting.afterShot'];
  if (/selected to shoot/i.test(t) && /shooting phase/i.test(t)) return ['shooting.select'];            // al elegir la unidad que dispara
  if (/selected to fight/i.test(t) && /fight phase/i.test(t) && !/enemy/i.test(t)) return ['fight.afterSelect'];
  let any = /any (?:of your )?phases?/i.test(t);
  const startOnly = /^\s*start of/i.test(t), endOnly = /^\s*end of/i.test(t);
  for (const [ph, re] of Object.entries(PHASES)) if (re.test(t) || any) { if (!endOnly) w.push(ph + '.start'); if (!startOnly) w.push(ph + '.end'); }
  return [...new Set(w)];
}
const objNeeded = c => /within range of an? \[?objective/i.test(String(c.target || '') + ' ' + String(c.when || ''));
const coversKw = (uk, kk) => { let r = ' ' + kk + ' '; for (const w of [...uk].sort((x, y) => y.length - x.length)) r = r.split(' ' + w + ' ').join('  '); return !r.trim();   };   // «ADEPTUS ASTARTES INFANTRY» = palabras clave compuestas
const matchKw = (uk, k) => String(k).split('/').some(kk => { kk = kk.trim(); return kk.split(' ').every(w => uk.has(w)) || uk.has(kk) || coversKw(uk, kk); });
const canT = (...a) => require('./strat').canTarget(...a);
const opponentsTurn = when => /your opponent[’']s/i.test(when || '');
function targetFilter(target, detKeywordsHint) {
  const t = String(target || '').split(/,? and one (?:friendly |\[?[A-Z' ]+\]? )?\[?[A-Z ]*TRANSPORT|,? and one friendly [^.]*? within \d+"/i)[0];   // el 2º objetivo (transporte) se elige al aplicar el efecto
  const k = kws(t).map(x => x.replace(/^UNENGAGED /, '')).filter(x => x && !/^(ENGAGED|BATTLE-SHOCKED|DESTROYED|SELECTED|ADVANCED|STRATEGIC|FLOW|OBJECTIVE)/.test(x));
  const enemy = /enemy unit/i.test(t) && !/from your army/i.test(t) && !/^\s*(?:one |up to \w+ |any number of )?friendly\b/i.test(t);
  return { kws: k, enemy };
}
// Estratagemas con alternativas (Ceramite Sentinels): cada opción con sus ops; `entrenched` solo si game.isEntrenched(objetivo)
const ALTS = {
  'Archeotech Munitions': [{ label: '[LETHAL HITS]', ops: [{ k: 'atk.abil', scope: 'ranged', abil: 'LETHAL HITS' }] }, { label: '[SUSTAINED HITS 1]', ops: [{ k: 'atk.abil', scope: 'ranged', abil: 'SUSTAINED HITS 1' }] }],
  'Grizzled Killers': [{ label: '[SUSTAINED HITS 1]', ops: [{ k: 'atk.abil', scope: 'melee', abil: 'SUSTAINED HITS 1' }] }, { label: '[LETHAL HITS]', ops: [{ k: 'atk.abil', scope: 'melee', abil: 'LETHAL HITS' }] }],
  'Anathema Blademastery': [{ label: '[SUSTAINED HITS 1]', ops: [{ k: 'atk.abil', scope: 'all', abil: 'SUSTAINED HITS 1' }] }, { label: '[LETHAL HITS]', ops: [{ k: 'atk.abil', scope: 'all', abil: 'LETHAL HITS' }] }],
  'Purgation Sweep': [{ label: 'Ataques [TORRENT]: +1 Ataques', ops: [{ k: 'wep.A', scope: 'ranged', n: 1, has: 'TORRENT' }] }, { label: 'Contra PSYKER / battle-shock: +2 Ataques', ops: [{ k: 'wep.A', scope: 'ranged', n: 1, has: 'TORRENT', nFn: (g, u, model, w, tgt) => !!(tgt && (U.unitKeywords(tgt).has('PSYKER') || tgt.battleShocked)) ? 2 : 1 }] }],
  'Pious Enmity': [{ label: 'Ataques cuerpo a cuerpo: repetir impactos de 1', ops: [{ k: 'atk.rr', scope: 'melee', what: 'hit', v: 1 }] }, { label: 'Contra MONSTER/VEHICLE: repetir impactos y heridas de 1', ops: [{ k: 'atk.rr', scope: 'melee', what: 'hit', v: 1, cond: { fn: (g, att, model, tgt) => !!tgt && (U.unitKeywords(tgt).has('MONSTER') || U.unitKeywords(tgt).has('VEHICLE')) } }, { k: 'atk.rr', scope: 'melee', what: 'wound', v: 1, cond: { fn: (g, att, model, tgt) => !!tgt && (U.unitKeywords(tgt).has('MONSTER') || U.unitKeywords(tgt).has('VEHICLE')) } }] }],
  'Augmented Targeting': [{ label: '[LETHAL HITS]', ops: [{ k: 'atk.abil', scope: 'all', abil: 'LETHAL HITS' }] }, { label: '[SUSTAINED HITS 1]', ops: [{ k: 'atk.abil', scope: 'all', abil: 'SUSTAINED HITS 1' }] }, { label: 'Entrenched: [LETHAL HITS] y [SUSTAINED HITS 1]', entrenched: true, ops: [{ k: 'atk.abil', scope: 'all', abil: 'LETHAL HITS' }, { k: 'atk.abil', scope: 'all', abil: 'SUSTAINED HITS 1' }] }],
  'Stand To The End': [{ label: 'Ataques con S mayor que tu T: -1 a herir', ops: [{ k: 'def.mod', stat: 'to wound', n: -1, cond: 'S>T' }] }, { label: 'Entrenched: todos los ataques -1 a herir', entrenched: true, ops: [{ k: 'def.mod', stat: 'to wound', n: -1 }] }],
  'Evasive Repositioning': [{ label: 'Movimiento Normal de hasta D6"', ops: [{ k: 'move', type: 'normal', dist: 'D6', unengaged: false }, { k: 'unit.flag', flag: 'noEmbark' }], duration: 'turn' }, { label: 'Entrenched: movimiento Normal de hasta D3+3"', entrenched: true, ops: [{ k: 'move', type: 'normal', dist: 'D3+3', unengaged: false }, { k: 'unit.flag', flag: 'noEmbark' }], duration: 'turn' }],
};
// Condiciones de objetivo del tipo «que perdió una herida / un modelo destruido / fue impactada / fue objetivo de los ataques» en la ventana posterior a que una unidad enemiga haya disparado
function attackedFilter(game, c, ctx, pool) {
  const at = ctx && ctx.attacker; if (!at || !pool.length || ctx.window !== 'shooting.afterShot' || !at.flags.woundedUnits) return pool;
  const tx = String(c.target || '').replace(/\[|\]/g, ''), wx = String(c.when || '').replace(/\[|\]/g, '');
  const key = game.turn + ':' + game.phase, tgtd = u => !!(u.flags && u.flags.attackedBy && u.flags.attackedBy.get(at) === key), killed = u => u.models.some(m => m.destroyed && m.killedByAtk && m.killedByAtk.attackerUnit === at);
  let out = pool;
  if (/\blost (?:a|one or more) wounds?\b/i.test(tx)) out = out.filter(u => at.flags.woundedUnits.has(u));
  if (/\b(?:had one or more (?:of its )?models destroyed|lost one or more models|had one or more models destroyed)\b/i.test(tx) || /those attacks destroyed a model in a friendly/i.test(wx)) out = out.filter(killed);
  if (/\bhit by (?:one or more|those|the attacking)/i.test(tx)) out = out.filter(u => at.flags.hitUnits && at.flags.hitUnits.has(u));
  if (/\b(?:was|were) (?:selected as )?the target(?:ed)? of|\bthat was the target of|\bwas selected as the target/i.test(tx) || /enemy unit that targeted an? /i.test(wx)) out = out.filter(tgtd);
  return out;
}
function toDef(c, factionKw) {
  const f = targetFilter(c.target);
  return {
    minRound: /cannot use this stratagem during the first or second \[?battle rounds?\]?/i.test(c.restrictions || '') ? 3 : /cannot use this stratagem during the first \[?battle round\]?/i.test(c.restrictions || '') ? 2 : 0,
    name: c.name.toUpperCase(), cp: c.cp ?? 1, targetText: c.target, whenText: c.when, windows: windowsOf(c.when, c.target), detachment: c.detachment, faction: c.faction, type: c.type, source: 'catalog', maxRound: /cannot use this stratagem during the fourth or fifth \[?battle rounds?\]?/i.test(c.restrictions || '') ? 3 : null, cooldownNextCmd: /until the end of your next \[?command phase\]?, you cannot use this stratagem again/i.test(c.restrictions || ''), oncePerBattle: /only (?:use this stratagem )?once per battle|cannot use this stratagem more than once per battle/i.test(c.restrictions || ''), mutex: ((/a unit cannot be targeted by this stratagem and the ([a-z' ]+?) stratagem in the same phase/i.exec(String(c.effect || '') + ' ' + String(c.restrictions || '')) || [])[1] || '').toUpperCase() || null, oncePerTargetBattle: /cannot use this stratagem on the same .+? more than once per battle/i.test(c.restrictions || ''),
    upgradeCP: /\+\s?1\s?CP\s*Or:/i.test(String(c.effect || '')) ? 1 : 0, upText: (/\+\s?1\s?CP\s*Or:\s*([\s\S]*)$/i.exec(String(c.effect || '')) || [])[1] || null,
    text: [c.when && 'CUÁNDO: ' + c.when, c.target && 'OBJETIVO: ' + c.target, c.effect && 'EFECTO: ' + c.effect, c.restrictions && 'RESTRICCIONES: ' + c.restrictions].filter(Boolean).join(' '),
    when: c.when, opp: opponentsTurn(c.when),
    targets(game, player, ctx) {
      let base = attackedFilter(game, c, ctx, this.targetsBase(game, player, ctx)); if (/\[?unengaged\b/i.test(String(c.target || '')) && game.engaged) base = base.filter(u => !game.engaged(u)); if (/\[entrenched /i.test(String(c.when || '')) && game.isEntrenched) base = base.filter(u => game.isEntrenched(u));   if (/you cannot select a unit that is within \[?engagement range/i.test(String(c.effect || '') + ' ' + String(c.restrictions || ''))) base = base.filter(u => !game.engaged(u));   // «RESTRICTION: no puedes elegir una unidad en Engagement Range»   // «friendly [entrenched …] unit» (Establish Supremacy)
      return objNeeded(c) && game.inObjectiveRange ? base.filter(u => game.inObjectiveRange(u)) : base;
    },
    targetsBase(game, player, ctx) {
      const fromReserves = /set (?:your unit )?up anywhere on the battlefield|can be set up anywhere on the battlefield/i.test(String(c.effect || ''));
      const pool = game.units.filter(u => (fromReserves ? (u.location === 'reserves' && game.canIngress(u)) : u.location === 'battlefield') && U.alive(u).length && (f.enemy ? u.owner !== player : u.owner === player));
      if (String(this.name).toUpperCase() === 'SLAYER OF CHAMPIONS') { const d = ctx.unit; if (!d || !game.assemblageTarget || game.assemblageTarget[player] !== d) return []; const killers = new Set(d.models.filter(m => m.destroyed && m.killedByAtk && m.killedByAtk.attackerUnit).map(m => m.killedByAtk.attackerUnit)); return game.units.filter(x => x.owner === player && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('ADEPTUS CUSTODES') && U.unitKeywords(x).has('CHARACTER') && (killers.has(x) || (x.components || []).some(cc => killers.has(cc.unit)))); }   // CHARACTER que acaba de destruir la unidad elegida con Assemblage of Might
      if (String(this.name).toUpperCase() === 'SUMMONED BY SLAUGHTER') { if (!ctx.last || !ctx.model) return []; return game.units.filter(x => x.owner === player && x.location === 'reserves' && U.alive(x).length && U.unitKeywords(x).has('BLOODLETTERS')); }   // BLOODLETTERS en Reservas cuando se destruye el último modelo de una unidad
      if (String(this.name).toUpperCase() === 'ELDRITCH SUPPRESSION') { const b = ctx.unit; if (!b || b.owner !== player || !U.alive(b).length || !(U.unitKeywords(b).has('RANGERS') || U.unitKeywords(b).has('SHROUD RUNNERS')) || !b.flags.hitUnits || !b.flags.hitUnits.size) return []; return [b]; }
      if (String(this.name).toUpperCase() === 'KHAINE’S VENGEANCE' || String(this.name).toUpperCase() === "KHAINE'S VENGEANCE") { const mv = ctx.mover; if (!mv || mv.owner === player) return []; const K = U.unitKeywords(mv); if (K.has('MONSTER') || K.has('VEHICLE')) return []; return game.units.filter(x => x.owner === player && x.location === 'battlefield' && U.alive(x).length && (U.unitKeywords(x).has('ASPECT WARRIORS') || U.unitKeywords(x).has('AVATAR OF KHAINE')) && game.engagedWith(x).includes(mv)); }
      if (String(this.name).toUpperCase() === 'COMBAT EMBARKATION') { if (!ctx.targets || !ctx.attacker) return []; return ctx.targets.filter(x => x.owner === player && U.alive(x).length && U.unitKeywords(x).has('T’AU EMPIRE') && U.unitKeywords(x).has('INFANTRY') && game.units.some(t => t.owner === player && t.location === 'battlefield' && t !== x && U.alive(t).length && t.capacity && U.unitKeywords(t).has('TRANSPORT') && game.canEmbark(x, t, { dist: 3 }))); }
      { const NM = String(this.name).toUpperCase(), gscChar = m => !!m && U.unitKeywords(m.unit || {}).has('GENESTEALER CULTS') && (U.modelKw(m).includes('CHARACTER') || U.unitKeywords(m.unit || {}).has('CHARACTER'));
        if (NM === 'PROTOCOL OF THE ETERNAL REVENANT') { const m = ctx.model; if (!m || !ctx.unit || ctx.unit.owner !== player) return []; const ks = new Set([...U.modelKw(m), ...U.unitKeywords(m.unit || ctx.unit)]); if (!ks.has('NECRONS') || !ks.has('INFANTRY') || !ks.has('CHARACTER') || (m.flags && m.flags.eternalRev)) return []; return [ctx.unit]; }
        if (NM === 'BLOOD-FUELLED CRUELTY') { const mv = ctx.mover; if (!mv || mv.owner === player || ctx.moveType !== 'fallback') return []; return game.units.filter(x => x.owner === player && x.location === 'battlefield' && U.alive(x).length && (U.unitKeywords(x).has('DESTROYER CULT') || U.unitKeywords(x).has('FLAYED ONES')) && game.tf(x).engagedAtMoveStart && game.tf(x).engagedAtMoveStart.has(mv)); }
        if (NM === 'CYNOSURE OF ERADICATION') return pool.filter(x => (U.unitKeywords(x).has('CRYPTEK') || U.unitKeywords(x).has('CANOPTEK')) && game.players[player].areaWholly && game.players[player].areaWholly(x));
        if (NM === 'SOLAR PULSE' || NM === 'SYNERGISTIC EMPOWERMENT') return pool.filter(x => U.unitKeywords(x).has('CRYPTEK'));
        if (NM === 'CURSE OF THE CRYPTEK') { const at = ctx.attacker, m = ctx.model; if (!at || at.owner === player) return []; const dead = game.units.filter(x => x.owner === player && x.models.some(mm => mm.destroyed && mm.killedByAtk && mm.killedByAtk.attackerUnit === at && U.modelKw(mm).includes('CRYPTEK') && mm.killedAt === game.turn + ':' + game.phase && !(mm.flags && mm.flags.curseCrypt))); return dead; }
        { const NMo = String(this.name).toUpperCase().replace(/’/g, "'");
          if (NMo === 'MORTAL THRALLS') { if (!ctx.targets || !ctx.attacker || ctx.attacker.owner === player) return []; const T3 = require('./terrain'), env3 = game.env(); return ctx.targets.filter(x => x.owner === player && U.alive(x).length && U.unitKeywords(x).has('HERETIC ASTARTES') && game.units.some(d => d.owner === player && d !== x && d.location === 'battlefield' && U.alive(d).length && U.unitKeywords(d).has('DAMNED') && game.unitDist(x, d) <= 3 + 1e-9 && U.alive(x).some(m => U.alive(d).some(o => T3.visible(m, o, env3))) && U.alive(ctx.attacker).some(m => U.alive(d).some(o => T3.visible(m, o, env3))))); }
          if (NMo === 'DETONATOR') { const dm = ctx.model; if (!dm || !dm.unit || dm.unit.owner === player || (dm.mods.deadlyDemise ?? dm.deadlyDemise) == null || U.modelKw(dm).includes('TITANIC') || U.unitKeywords(dm.unit).has('TITANIC')) return []; const G3 = require('./geom'); return game.units.filter(x => x.owner === player && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('HERETIC ASTARTES') && U.unitKeywords(x).has('CHARACTER') && U.alive(x).some(o => G3.hdist(dm, o) <= 18 + 1e-9)); }
          if (NMo === 'SEEPING CORROSION') { const cu = ctx.unit, kw = cu && U.unitKeywords(cu); return cu && cu.owner === player && U.alive(cu).length && ctx.hatchway && !ctx.hatchway.open && kw.has('DEATH GUARD') && !kw.has('CULTISTS') && !kw.has('POXWALKERS') ? [cu] : []; }
          if (NMo === 'INFERNAL PATRONS') { const e = ctx.enemyUnit; if (!e || !U.alive(e).length) return []; const T4 = require('./terrain'), env4 = game.env(); return game.units.filter(x => x.owner === player && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('HERETIC ASTARTES') && game.unitDist(x, e) <= 3 + 1e-9 && U.alive(x).some(m => U.alive(e).some(o => T4.visible(m, o, env4)))); }
          if (NMo === 'CORNERED AND KRUMPED') return ctx && ctx.mover ? game.units.filter(x => x.owner === player && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('ORKS') && game.engagedWith(x).includes(ctx.mover)) : [];
          if (NMo === 'BLOOD RITE') { const cu = ctx.unit; return cu && game.phase === 'fight' && cu.owner === player && U.alive(cu).length && U.unitKeywords(cu).has('WORLD EATERS') && (U.unitKeywords(cu).has('TERMINATOR') || U.unitKeywords(cu).has('EIGHTBOUND') || U.unitKeywords(cu).has('EXALTED EIGHTBOUND')) ? [cu] : []; }
          if (NMo === 'INFESTATION' || NMo === 'HORRIFYING FORM') { const ob = ctx.obj; if (!ob || ob.secured !== player) return []; const G9 = require('./geom'), T9 = require('./terrain'); const rf = game.contagionFns && game.contagionFns[player];
            return game.units.filter(x => x.owner === player && x.location === 'battlefield' && U.alive(x).length && (NMo === 'INFESTATION' ? U.unitKeywords(x).has('DEATH GUARD') && !U.unitKeywords(x).has('CULTISTS') && !U.unitKeywords(x).has('POXWALKERS') && rf && U.alive(x).some(m => G9.hdist(m, { x: ob.x, y: ob.y, r: 0 }) <= rf(m) + (ob.r || 0) + 1e-9) : U.unitKeywords(x).has('HAEMONCULUS COVENS') && U.alive(x).some(m => T9.inRange(m, ob, game.scenario)))); }
          if (NMo === 'SQUIRMING MASSES') return game.units.filter(x => x.owner === player && x.location === 'reserves' && U.alive(x).length && U.unitKeywords(x).has('ENDLESS MULTITUDE') && !x.flags.ingressSquirm);
          if (NMo === 'FOCUSING SHRINE') return game.units.filter(x => x.owner === player && x.location === 'reserves' && U.alive(x).length && U.unitKeywords(x).has('ADEPTUS ASTARTES') && U.unitKeywords(x).has('TERMINATOR') && !x.flags.ingressFocus);
          if (NMo === 'SHIP’S WATCH' || NMo === "SHIP'S WATCH") return game.units.filter(x => x.owner === player && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('VOIDSMEN-AT-ARMS') && !(x.flags && x.flags.overwatchedTurn === game.turn));
          if (NMo === 'COSTLY BLESSING') { if (!ctx.targets || !ctx.attacker || ctx.attacker.owner === player) return []; return ctx.targets.filter(x => x.owner === player && U.alive(x).length && U.unitKeywords(x).has('THOUSAND SONS') && U.unitKeywords(x).has('PSYKER') && U.unitKeywords(x).has('CHARACTER')); }
          if (NMo === 'TERRIFYING AURA') { if (!ctx.targets || !ctx.attacker || ctx.attacker.owner === player) return []; return ctx.targets.filter(x => x.owner === player && U.alive(x).length && U.unitKeywords(x).has('HAEMONCULUS COVENS') && game.unitDist(x, ctx.attacker) <= 6 + 1e-9); }
          if (NMo === 'SAVAGE FRENZY' || NMo === 'TETHER-TENDRILS' || NMo === 'INESCAPABLE JUDGEMENT' || NMo === 'COWARDS\'S BANE' || NMo === 'COWARDS\' BANE') { const mv = ctx.mover; if (!mv || mv.owner === player) return []; const need = { 'SAVAGE FRENZY': [['ARCO-FLAGELLANTS', 'REPENTIA SQUAD']], 'TETHER-TENDRILS': [['TECH-PRIEST', 'ELECTRO-PRIESTS']], 'INESCAPABLE JUDGEMENT': [['ADEPTUS ARBITES']], 'COWARDS\' BANE': [['WORLD EATERS']] }[NMo]; if (!need) return [];
            return game.units.filter(x => x.owner === player && x.location === 'battlefield' && U.alive(x).length && need[0].some(k => U.unitKeywords(x).has(k)) && !(NMo === 'COWARDS\' BANE' && U.unitKeywords(x).has('JAKHAL')) && game.engagedWith(x).includes(mv)); }
          if (NMo === 'PREDATORY POUNCE') { const cu = ctx.unit, hw = ctx.hatchway; if (!cu || cu.owner === player || !hw) return []; const B8 = require('./boarding'); return game.units.filter(x => x.owner === player && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('TYRANIDS') && !game.engaged(x) && U.alive(x).some(m => B8.dist(m, hw) <= 3 + 1e-9)); }
          if (NMo === 'LOOT ON THE MOVE') { const cu = ctx.unit; return cu && cu.owner === player && U.alive(cu).length && ctx.hatchway && U.unitKeywords(cu).has('ORKS') ? [cu] : []; }
          if (NMo === 'GROTESQUE DEMISE') { const cu = ctx.unit, kw = cu && U.unitKeywords(cu); return cu && cu.owner === player && U.alive(cu).length && kw.has('DEATH GUARD') && !kw.has('CULTISTS') && !kw.has('POXWALKERS') ? [cu] : []; }
          if (NMo === 'TALON-TIP SWARM') { const cu = ctx.unit; return cu && game.phase === 'fight' && cu.owner === player && U.alive(cu).length && U.unitKeywords(cu).has('TYRANIDS') ? [cu] : []; }
          if (NMo === 'UNSTOPPABLE RAGE') { const cu = ctx.unit; return cu && cu.owner === player && U.alive(cu).length && ctx.hatchway && U.unitKeywords(cu).has('WORLD EATERS') && !U.unitKeywords(cu).has('JAKHAL') ? [cu] : []; }
          if (NMo === 'BRUTE FORCE') { const cu = ctx.unit; return cu && cu.owner === player && U.alive(cu).length && ctx.hatchway && U.unitKeywords(cu).has('KROOTOX RIDERS') ? [cu] : []; }
          if (NMo === 'RESPONSIVE VOLLEY') { const cu = ctx.unit; return cu && cu.owner === player && U.alive(cu).length && ctx.hatchway && (U.unitKeywords(cu).has('FIRE WARRIOR') || U.unitKeywords(cu).has('PATHFINDER TEAM')) ? [cu] : []; }
          if (NMo === 'WARP-TWISTED TERRORS') { const mu = ctx.unit; return mu && mu.owner === player && U.alive(mu).length && U.unitKeywords(mu).has('WARP TALONS') ? [mu] : []; }
          if (NMo === 'DIABOLIC REGENERATION') return pool.filter(x => x.models.some(m => m.destroyed && !U.modelKw(m).includes('CHARACTER')));
          if (NMo === 'PRECISION ONSLAUGHT') { const cu = ctx.unit; return cu && cu.owner === player && U.alive(cu).length && U.unitKeywords(cu).has('SICARIAN') ? [cu] : []; }
          if (NMo === 'GUIDED RETREAT') { const cu = ctx.unit; return cu && cu.owner === player && ctx.ownMove === 'fallback' && U.alive(cu).length && U.unitKeywords(cu).has('ADEPTUS MECHANICUS') ? [cu] : []; }
          if (NMo === 'INFOSLAVE SKULL' || NMo === 'EXTINCTION ORDER') return pool.filter(x => U.alive(x).some(m => U.modelKw(m).includes('TECH-PRIEST')) || U.unitKeywords(x).has('TECH-PRIEST'));
          if (NMo === 'AUTO-DIVINATORY TARGETING') return pool.filter(x => U.unitKeywords(x).has('LEGIO CYBERNETICA') || (U.unitKeywords(x).has('ADEPTUS MECHANICUS') && U.unitKeywords(x).has('VEHICLE')));
          if (NMo === "POISONER'S ART") { const cu = ctx.unit; return cu && cu.owner === player && U.alive(cu).length && U.unitKeywords(cu).has('HAEMONCULUS COVENS') ? [cu] : []; }
          if (NMo === 'ENEMIES WITHOUT NUMBER') { const pl = game.players[player]; return game.units.filter(x => x.owner === player && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('ARCHON') && pl.warlord && x.models.includes(pl.warlord)); }
          if (NMo === 'VICIOUS BLADES') { const cu = ctx.unit; return cu && cu.owner === player && U.alive(cu).length && U.unitKeywords(cu).has('DRUKHARI') && U.unitKeywords(cu).has('TRANSPORT') ? [cu] : []; }
          if (NMo === "EXEMPLAR'S WISDOM") { const cu = ctx.unit; return cu && cu.owner === player && U.alive(cu).length && U.unitKeywords(cu).has('IMPERIAL KNIGHTS') && U.unitKeywords(cu).has('TITANIC') && game.units.some(a => a.owner === player && U.alive(a).length && U.unitKeywords(a).has('ARMIGER') && a.flags.bondsman) ? [cu] : []; }
          if (NMo === 'HELM CONDITIONING') { const cu = ctx.unit; return cu && cu.owner === player && U.alive(cu).length ? [cu] : []; }
          if (NMo === 'FORTRESS OF INTIMIDATION') { const fl = game.players[player].foundations; return pool.filter(x => U.unitKeywords(x).has('IMPERIAL KNIGHTS') && U.unitKeywords(x).has('TITANIC') && fl && fl.objs && fl.unitOnLine(x)); }
          if (NMo === 'MOMENT OF GLORY') { const cu = ctx.unit; return cu && cu.owner === player && U.alive(cu).length && U.unitKeywords(cu).has('IMPERIAL KNIGHTS') && U.unitKeywords(cu).has('TITANIC') ? [cu] : []; }
          if (NMo === "HERO'S TREAD") { const T4 = require('./terrain'); return pool.filter(x => U.unitKeywords(x).has('IMPERIAL KNIGHTS') && U.unitKeywords(x).has('TITANIC') && (game.scenario.objectives || []).some(o => o.controller === player && U.alive(x).some(m => T4.inRange(m, o, game.scenario)))); }
          if (NMo === 'SQUIRES OFTHE HUNT') return pool.filter(x => (U.unitKeywords(x).has('ARMIGER') || (U.unitKeywords(x).has('IMPERIAL KNIGHTS') && U.unitKeywords(x).has('TITANIC'))) && game.units.some(a => a.owner === player && U.alive(a).length && U.unitKeywords(a).has('ARMIGER') && a.flags.bondsman));
          if (NMo === 'SHADOW OF ANARCH') return pool.filter(x => ctx.mover && U.alive(x).length && game.unitDist(x, ctx.mover) <= 8 + 1e-9 && !game.engaged(x));
          if (NMo === 'HEXWROUGHT REPRISAL') { const tag = game.turn + ':' + game.phase; return pool.filter(x => x.location === 'battlefield' && (x.flags.mwLog || []).some(r => r.k === tag) && (x.flags.mwLog || []).some(r => r.k === tag && r.src && r.src.owner !== x.owner && r.src.location === 'battlefield' && U.alive(r.src).length)); }
          if (NMo === 'HALLOWED BEACON') return pool.filter(x => x.location === 'reserves' && U.unitKeywords(x).has('GREY KNIGHTS') && U.unitKeywords(x).has('INFANTRY') && !U.unitKeywords(x).has('TERMINATOR') && U.alive(x).every(m => m.keywords.includes('DEEP STRIKE') || m.mods.deepStrike) && game.canIngress(x));
          if (NMo === 'THROUGH THE VEIL') return pool.filter(x => x.location === 'reserves' && (U.unitKeywords(x).has('RUBRIC MARINES') || /scarab occult terminator/i.test(x.name)));
          if (NMo === 'ARCANE FOCUS') { const cu = ctx.unit; return cu && cu.owner === player && ctx.model && U.unitKeywords(cu).has('THOUSAND SONS') ? [cu] : []; }
          if (NMo === 'DESTINED BY FATE') { const cu = ctx.unit, m = ctx.model; return cu && m && cu.owner === player && U.unitKeywords(cu).has('THOUSAND SONS') && (U.modelKw(m).includes('PSYKER') || U.unitKeywords(cu).has('PSYKER')) ? [cu] : []; }
          if (NMo === 'GIFT OF CHANGE') { const cu = ctx.unit, m = ctx.model; return cu && m && cu.owner === player && U.unitKeywords(cu).has('THOUSAND SONS') && (U.modelKw(m).includes('CHARACTER') || U.unitKeywords(cu).has('CHARACTER')) && !U.modelKw(m).includes('MONSTER') && !U.unitKeywords(cu).has('MONSTER') ? [cu] : []; }
          if (NMo === 'REVENGE OF THE RUBRICAE') { const m = ctx.model, G9 = require('./geom'); if (!m || !ctx.unit || ctx.unit.owner !== player || game.phase !== 'shooting' || game.active === player || !ctx.attacker || !U.unitKeywords(ctx.unit).has('THOUSAND SONS') || !(U.modelKw(m).includes('PSYKER') || U.unitKeywords(ctx.unit).has('PSYKER'))) return []; return pool.filter(x => x !== ctx.unit && U.unitKeywords(x).has('RUBRICAE') && U.alive(x).some(xm => G9.hdist(xm, m) <= 6 + 1e-9)); }
          if (NMo === 'INFERNAL FUSILLADE') return pool.filter(x => U.unitKeywords(x).has('PSYKER') && !game.tf(x).shot && !game.tf(x).shootSelected);
          if (NMo === 'MALEVOLENT ANIMUS') return pool.filter(x => U.unitKeywords(x).has('VEHICLE') && game.units.some(y => y !== x && y.owner === player && y.location === 'battlefield' && U.alive(y).length && U.unitKeywords(y).has('THOUSAND SONS') && U.unitKeywords(y).has('PSYKER') && game.unitDist(x, y) <= 6 + 1e-9));
          if (NMo === 'ANIMALISTIC RAGE') { const cu = ctx.unit; return ctx.last && cu && cu.owner === player && U.unitKeywords(cu).has('WAR DOG') && ctx.attacker && ['shooting', 'fight'].includes(game.phase) && (game.phase === 'fight' || game.active !== player) && !game.tf(cu).shot && !game.tf(cu).fought && !game.tf(cu).shootSelected ? [cu] : []; }
          if (NMo === 'PROFANE SYMBIOSIS') return pool.filter(x => !x.flags.empowered);
          if (NMo === 'MERCILESS FUSILLADE') return pool.filter(x => U.unitKeywords(x).has('TITANIC') && !game.tf(x).shot && !game.tf(x).fought && !game.tf(x).shootSelected);
          if (NMo === 'UNBOUND ARROGANCE' || NMo === 'SUSTAINED BY AGONY') { const cu = ctx.unit; return cu && cu.owner === player && U.alive(cu).length && (U.unitKeywords(cu).has('EMPEROR’S CHILDREN') || U.unitKeywords(cu).has("EMPEROR'S CHILDREN")) ? [cu] : []; }
          if (NMo === 'DARK APPARITIONS') return pool.filter(x => U.unitKeywords(x).has('DAEMONETTES') && !game.engaged(x));
          if (NMo === 'DEVOTED DUELLISTS') return pool.filter(x => !game.tf(x).fought && !(game.pf && game.pf(x).fought));
          if (NMo === 'SPITEFUL DEMISE' && /shadow legion/i.test(String(c.target || ''))) { const cu = ctx.unit; return ctx.last && cu && cu.owner === player && U.unitKeywords(cu).has('SHADOW LEGION') ? [cu] : []; }
          if (NMo === 'THE REALM OF CHAOS') return pool.filter(x => U.unitKeywords(x).has('LEGIONES DAEMONICA') && !game.engaged(x));
          if (NMo === 'BINDING SHADOW') return pool.filter(x => U.unitKeywords(x).has('SHADOW LEGION') && (U.unitKeywords(x).has('HERETIC ASTARTES') || U.unitKeywords(x).has('LEGIONES DAEMONICA')) && !game.engaged(x));
          if (NMo === "FLYIN' HEADBUTT") { if (!ctx.last || !ctx.unit || ctx.unit.owner !== player || !U.unitKeywords(ctx.unit).has('ORKS') || !U.unitKeywords(ctx.unit).has('AIRCRAFT')) return []; return [ctx.unit]; }
          if (NMo === "WHERE D'YA FINK YOU'RE GOING?") { const mv = ctx.mover; if (!mv || mv.owner === player) return []; return game.units.filter(x => x.owner === player && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('BEAST SNAGGA') && game.engagedWith(x).includes(mv)); }
          if (NMo === 'GROT SHIELDS') { if (!ctx.targets || !ctx.attacker || ctx.attacker.owner === player) return []; const orks = ctx.targets.filter(x => x.owner === player && U.alive(x).length && U.unitKeywords(x).has('ORKS') && U.unitKeywords(x).has('INFANTRY') && !U.unitKeywords(x).has('GRETCHIN')); if (!orks.length) return []; return game.units.filter(g2 => g2.owner === player && g2.location === 'battlefield' && U.alive(g2).length && U.unitKeywords(g2).has('GRETCHIN') && orks.some(o => game.unitDist(g2, o) <= 3 + 1e-9)); }
          if (NMo === 'KEEP IT RUNNIN') return game.units.filter(x => x.owner === player && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('ORKS') && U.unitKeywords(x).has('INFANTRY') && !game.engaged(x) && (game.pf(x).fought || game.pf(x).engagedAtStart || game.tf(x).charged || game.tf(x).eligibleToFightThisPhase) && game.units.some(t => t.owner === player && t !== x && t.location === 'battlefield' && U.alive(t).length && t.capacity && U.unitKeywords(t).has('TRANSPORT') && game.canEmbark(x, t, { dist: 6 })));
          if (NMo === 'MOB MENTALITY') return pool.filter(x => U.unitKeywords(x).has('ORKS') && U.unitKeywords(x).has('INFANTRY') && U.alive(x).length >= 13);
          if (NMo === 'DELICIOUS EATING SQUIGS') return pool.filter(x => U.unitKeywords(x).has('RUKKATRUKK SQUIGBUGGIES')); }
        if (NM === 'SHIELD OF FAITH') { const b = ctx.unit; if (!b || b.owner !== player || !U.unitKeywords(b).has('ADEPTA SORORITAS') || !U.alive(b).length) return []; return [b].concat(game.units.filter(x => x !== b && x.owner === player && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('ADEPTA SORORITAS') && U.unitKeywords(x).has('JUMP PACK') && game.unitDist(b, x) <= 3 + 1e-9)); }
        if (NM === 'BLINDING RADIANCE' && ctx.targets) { const inf = ctx.targets.filter(x => x.owner === player && U.alive(x).length && U.unitKeywords(x).has('ADEPTA SORORITAS') && U.unitKeywords(x).has('INFANTRY')); if (!inf.length) return []; const jp = game.units.filter(x => x.owner === player && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('ADEPTA SORORITAS') && U.unitKeywords(x).has('JUMP PACK') && inf.some(i => i !== x && game.unitDist(i, x) <= 3 + 1e-9)); return [...new Set(inf.concat(jp))]; }
        if (NM === 'DIVINE INTERVENTION') { const m = ctx.model; if (!m || !ctx.unit || ctx.unit.owner !== player) return []; const ks = new Set([...U.modelKw(m), ...U.unitKeywords(m.unit || ctx.unit)]); if (!ks.has('ADEPTA SORORITAS') || !ks.has('CHARACTER') || /saint celestine/i.test(String(m.name || (m.unit && m.unit.name) || '')) || (m.flags && m.flags.divineInt) || !((game.players[player].miracle || []).length)) return []; return [ctx.unit]; }
        if (NM === 'EMP GRENADES') { const at = ctx.attacker; if (!at || at.owner === player || !U.unitKeywords(at).has('VEHICLE')) return []; return pool.filter(x => U.unitKeywords(x).has('KROOT GRENADES') && game.unitDist(x, at) <= 8 + 1e-9); }
        if (NM === 'PHOTON GRENADES') { if (!ctx.targets || !ctx.attacker) return []; return ctx.targets.filter(x => x.owner === player && U.alive(x).length && U.unitKeywords(x).has('GRENADES') && !game.engaged(x)); }
        if (NM === 'FOCUSED FIRE') { const g2 = pool.filter(x => ['T’AU EMPIRE', 'TAU EMPIRE'].some(k => U.unitKeywords(x).has(k)) && !game.tf(x).shot); return g2.length >= 2 && game.enemies(player).some(e => e.location === 'battlefield' && U.alive(e).length) ? g2 : []; }
        if (NM === 'FIRING LINE') { const at = ctx.attacker; if (!at || game.phase !== 'fight') return []; return pool.filter(x => (U.unitKeywords(x).has('FIRE WARRIOR') || U.unitKeywords(x).has('PATHFINDER TEAM')) && !game.engaged(x) && !(x.flags && x.flags.overwatchedTurn === game.turn) && game.unitDist(x, at) <= 9 + 1e-9); }
        if (NM === 'THE TORCHSTAR GAMBIT') return pool.filter(x => U.unitKeywords(x).has('BATTLESUIT') && U.unitKeywords(x).has('FLY') && game.tf(x).shot);
        if (NM === 'COORDINATE TO ENGAGE') return pool.filter(x => game.units.some(e => e._spotted && e._spotted.by === x));
        if (NM === 'SAINTLY PAROXYSM') { if (!ctx.model || !ctx.attacker || ctx.attacker.owner === player || game.phase !== 'fight' || !gscChar(ctx.model) || ctx.unit.owner !== player) return []; return [ctx.unit]; }
        if (NM === 'VENGEANCE FOR THE MARTYR!') { if (!ctx.model || !ctx.attacker || ctx.attacker.owner === player || !['shooting', 'fight'].includes(game.phase) || !gscChar(ctx.model) || ctx.unit.owner !== player) return []; return game.units.filter(x => x.owner === player && x.location === 'battlefield' && U.alive(x).some(m => m !== ctx.model && gscChar(m))); }
        if (NM === 'SYMBIOTIC DESTRUCTION') { const ok = x => !game.tf(x).shot && !game.tf(x).fought; const am = pool.filter(x => U.unitKeywords(x).has('ASTRA MILITARUM') && ok(x)), gs = pool.filter(x => U.unitKeywords(x).has('GENESTEALER CULTS') && ok(x)); return am.length && gs.length ? am.concat(gs) : []; }
        if (NM === 'COORDINATED TRAP') { const g2 = pool.filter(x => U.unitKeywords(x).has('GENESTEALER CULTS') && !game.tf(x).shot && !game.tf(x).fought); return g2.length >= 2 ? g2 : []; } }
      { const NMq = String(this.name).toUpperCase().replace(/’/g, "'");
        if (NMq === "SEER'S EYE") { const G = require('./geom'); return pool.filter(x => U.unitKeywords(x).has('WRAITH CONSTRUCT') && !game.tf(x).shot && !game.tf(x).fought && game.units.some(f => f.owner === player && f.location === 'battlefield' && U.alive(f).length && U.unitKeywords(f).has('AELDARI') && U.unitKeywords(f).has('PSYKER') && U.alive(f).some(fm => U.alive(x).some(um => G.hdist(um, fm) <= 12 + 1e-9)))); }
        if (NMq === 'SOUL BRIDGE') { if (!game.units.some(f => f.owner === player && f.location === 'battlefield' && U.alive(f).length && U.unitKeywords(f).has('ASURYANI') && U.unitKeywords(f).has('PSYKER'))) return []; return pool.filter(x => ['WRAITHBLADES', 'WRAITHGUARD', 'WRAITHLORD'].some(k => U.unitKeywords(x).has(k))); } }
      if (String(this.name).toUpperCase() === 'SWARMING ASSAULT') return pool.filter(u => U.unitKeywords(u).has('TYRANIDS') && U.unitKeywords(u).has('MONSTER') && game.tf(u).ingressDone);   // «set up as Reinforcements this turn»
      if (String(this.name).toUpperCase() === 'INVISIBLE HUNTER') return pool.filter(u => (U.unitKeywords(u).has('VANGUARD INVADER') || (U.unitKeywords(u).has('TYRANIDS') && U.unitKeywords(u).has('INFANTRY'))) && game.enemies(player).every(e => !U.alive(e).length || e.location !== 'battlefield' || game.unitDist(u, e) > 3 + 1e-9));   // «must be more than 3" away from all enemy units»
      if (String(this.name).toUpperCase() === 'IRRESISTIBLE WILL') return pool.filter(u => U.unitKeywords(u).has('SYNAPSE') && !game.tf(u).shot && !game.tf(u).fought && game.enemies(player).some(e => e.location === 'battlefield' && U.alive(e).length && game.unitDist(u, e) <= 24 + 1e-9));   // SYNAPSE no seleccionada para disparar/combatir y enemigo a ≤24"
      if (String(this.name).toUpperCase() === 'IMPERATIVE DOMINANCE') return pool.filter(u => U.unitKeywords(u).has('TYRANIDS') && game.synapseRange && game.synapseRange(u));
      if (String(this.name).toUpperCase() === 'PREDATORY IMPERATIVE') return pool.filter(u => U.unitKeywords(u).has('TYRANIDS'));
      { const NMU = String(this.name).toUpperCase(), kwu = x => U.unitKeywords(x), mine = x => x.owner === player && U.alive(x).length;
        if (NMU === 'VOX-RELAY') return game.units.filter(x => mine(x) && x.embarkedIn && kwu(x).has('INFANTRY') && kwu(x).has('OFFICER'));
        if (NMU === 'IMPOSING ARRIVAL') return game.round >= 2 ? game.units.filter(x => mine(x) && x.location === 'reserves' && kwu(x).has('ASTRA MILITARUM') && kwu(x).has('TITANIC')) : [];   // «from the second battle round onwards»
        if (NMU === 'STALWART PROTECTOR') return game.units.filter(x => mine(x) && x.location === 'battlefield' && kwu(x).has('ASTRA MILITARUM') && kwu(x).has('VEHICLE'));
        if (NMU === 'FINAL HOUR') return game.units.filter(x => mine(x) && x.location === 'battlefield' && kwu(x).has('SQUADRON') && !kwu(x).has('OFFICER') && U.strengthState(x).belowHalf);
        if (NMU === 'FIELDS OF FIRE') return game.units.filter(x => mine(x) && x.location === 'battlefield' && (kwu(x).has('REGIMENT') || kwu(x).has('SQUADRON')) && !game.tf(x).shot);
        if (NMU === 'COORDINATED ACTION') { const G0 = require('./geom'), T0 = require('./terrain'), env0 = game.env(); const sq = game.units.filter(x => mine(x) && x.location === 'battlefield' && kwu(x).has('SQUADRON')); return game.units.filter(x => mine(x) && x.location === 'battlefield' && kwu(x).has('REGIMENT') && sq.some(q => game.unitDist(x, q) <= 6 + 1e-9 && U.alive(q).some(qm => U.alive(x).some(xm => T0.visible(xm, qm, env0))))); }
        if (NMU === 'NO RETREAT!') return game.units.filter(x => mine(x) && x.location === 'battlefield' && kwu(x).has('ASTRA MILITARUM') && (game.activeEffects || []).some(e => e.target === x && !e.ended && e.duration !== 'expired' && /Order( \(Warrior Elite\))? – Duty and Honour!/.test(e.stratagem || '')));
      }
      if (String(this.name).toUpperCase() === 'SYNAPTIC GOADING') return ctx.unit && ctx.unit.owner === player && game.synapseRange && game.synapseRange(ctx.unit) ? [ctx.unit] : [];
      if (String(this.name).toUpperCase() === 'OVERRIDE INSTINCTS') return game.units.filter(x => x.owner === player && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('TYRANIDS') && game.tf(x).fellBack && game.synapseRange && game.synapseRange(x));
      if (String(this.name).toUpperCase() === 'GILDED CHAMPION') { const o = ctx.opb, u = ctx.unit; return o && u && u.owner === player && o.scope === 'unit' && U.alive(u).length && U.unitKeywords(u).has('ADEPTUS CUSTODES') && U.unitKeywords(u).has('CHARACTER') ? [u] : []; }   // modelo CHARACTER que ha usado una habilidad (Once per battle, per unit)
      if (String(this.name).toUpperCase() === 'SUPERHUMAN RESERVES') { const o = ctx.opb, u = ctx.unit, w = game.players[player].warlordUnit; return o && u && u === w && u.owner === player && U.alive(u).length && U.unitKeywords(u).has('ADEPTUS CUSTODES') ? [u] : []; }   // tu WARLORD ADEPTUS CUSTODES
      if (String(this.name).toUpperCase() === 'MACHINE WRATH') return ctx.ddSix && ctx.unit && ctx.unit.owner === player ? [ctx.unit] : [];   // solo si se sacó el 6 de Deadly Demise
      if (String(this.name).toUpperCase() === 'BURNING VENGEANCE' && /embarked/i.test(String(c.target || ''))) { const at = ctx.attacker; if (!at) return []; const key = game.turn + ':' + game.phase; return game.units.filter(u => u.owner === player && u.embarkedIn && U.alive(u).length && U.unitKeywords(u).has('ADEPTUS ASTARTES') && U.unitKeywords(u.embarkedIn).has('ADEPTUS ASTARTES') && U.unitKeywords(u.embarkedIn).has('TRANSPORT') && u.embarkedIn.flags && u.embarkedIn.flags.attackedBy && u.embarkedIn.flags.attackedBy.get(at) === key); }   // unidad embarcada en el TRANSPORT al que disparó el enemigo
      if (String(this.name).toUpperCase() === 'ESTABLISH SUPREMACY') return ctx.unit && ctx.unit.owner === player && ctx.unit.location === 'battlefield' && U.alive(ctx.unit).length ? [ctx.unit] : [];
      if (['ALONG SHADOWED TRAILS', 'EVASIVE VANGUARD'].includes(String(this.name).toUpperCase())) { const m = (ctx.markers || []); const first = game.units.find(u => u.owner === player && u.location === 'battlefield' && U.alive(u).length); return m.length && first ? [first] : []; }   // sin objetivo unidad: se elige el marcador
      if (String(this.name).toUpperCase() === 'IN THE SHADOW OF IRON' && !(ctx.markers && ctx.markers.length)) return [];
      if (ctx.ownMove) { const w = String(c.when || ''); const ok = /selected to move/i.test(w) || (ctx.ownMove === 'advance' ? /advance/i.test(w) : ctx.ownMove === 'fallback' ? /fall/i.test(w) : /normal/i.test(w)); if (!ok) return []; }
      if (ctx.mover && /just after an enemy unit \[?falls back/i.test(c.when) && ctx.moveType !== 'fallback') return [];
      if (ctx.mover) {                                                           // tras mover/cargar una unidad enemiga
        const tt = String(c.target || '') + ' ' + String(c.when || ''); const dm = /within (\d+)"/.exec(tt), dist = dm ? +dm[1] : null;
        const types = /normal/i.test(c.when) ? ctx.moveType === 'normal' || /\[?normal\]?, \[?advance\]? or \[?fall/i.test(c.when) : true;
        if (/ends an? \[?(normal|advance|fall)/i.test(c.when) && ctx.moveType) { const allowed = [...String(c.when).matchAll(/\[?(Normal|Advance|Fall Back|Fall back)\]?/g)].map(x => x[1].toLowerCase().replace(' ', '')); const mt = ctx.moveType === 'fallback' ? 'fallback' : ctx.moveType; if (allowed.length && !allowed.map(x => x === 'fallback' ? 'fallback' : x).includes(mt)) return []; }
        const unengaged = /not within \[?engagement range|unengaged/i.test(tt), engagedWithMover = /within \[?engagement range\]? of that enemy|engaged with your unit/i.test(tt + ' ' + String(c.when || ''));
        const pool1 = game.units.filter(u => u.owner === player && u.location === 'battlefield' && U.alive(u).length && !f.enemy);
        return pool1.filter(u => (dist == null || game.unitDist(u, ctx.mover) <= dist) && (!unengaged || !game.engaged(u)) && (!engagedWithMover || game.engagedWith(u).includes(ctx.mover)) && (!f.kws.length || f.kws.some(k => { const uk = U.unitKeywords(u); return matchKw(uk, k); })));
      }
      if (ctx.unit && !ctx.targets) return ctx.unit.owner === player && !f.enemy && (ctx.allowDead || U.alive(ctx.unit).length) && (!f.kws.length || f.kws.some(k => { const uk = ctx.allowDead ? new Set([...(ctx.unit.keywords || []), ...ctx.unit.models.flatMap(m => m.keywords || [])]) : U.unitKeywords(ctx.unit); return matchKw(uk, k); })) ? [ctx.unit] : [];
      if (ctx.targets) { const pool0 = ctx.targets.filter(u => u.owner === player && !f.enemy && U.alive(u).length); return f.kws.length ? pool0.filter(u => { const uk = U.unitKeywords(u); return f.kws.some(k => matchKw(uk, k)); }) : pool0; }   // objetivos de los ataques
      if (this.opp ? ctx.active === player : ctx.active !== player && !/any phase/i.test(this.when)) return [];
      if (String(this.name).toUpperCase() === 'SEEDED BROODS') return game.units.filter(u => u.owner === player && u.location === 'reserves' && U.alive(u).length && (U.unitKeywords(u).has('TYRANIDS') || U.unitKeywords(u).has('VANGUARD INVADER')));
      if (String(this.name).toUpperCase() === 'SELFLESS SERVICE') return pool.filter(u => !game.engaged(u) && game.enemies(player).some(e => U.alive(e).length && e.location === 'battlefield' && game.unitDist(u, e) <= 6 + 1e-9) && (!U.unitHas(u, 'VEHICLE') || (U.unitHas(u, 'CHARACTER') || U.unitHas(u, 'WALKER'))));   // unidad sin enganchar a ≤6" de un enemigo; VEHICLE solo si CHARACTER/WALKER
      if (String(this.name).toUpperCase() === 'REANIMATION CRYPTS') { const w = game.players[player].warlordUnit; return w && U.alive(w).length && w.location === 'battlefield' && U.unitKeywords(w).has('NECRONS') ? [w] : []; }   // «Your NECRONS WARLORD»
      if (String(this.name).toUpperCase() === 'DUTY IS NEVER DONE') { const G = require('./geom'); return pool.filter(u => U.unitKeywords(u).has('ADEPTUS ASTARTES') && U.unitKeywords(u).has('INFANTRY') && !game.engaged(u) && game.tf(u).eligibleToFightThisPhase && game.units.some(t => t !== u && t.owner === player && t.location === 'battlefield' && U.alive(t).length && t.capacity && U.unitKeywords(t).has('TRANSPORT') && U.alive(u).every(m => U.alive(t).some(tm => G.hdist(m, tm) <= 6 + 1e-9)) && game.canEmbark(u, t))); }
      if (String(this.name).toUpperCase() === 'TUNNEL NETWORK') { const G = require('./geom'), st = (game.players[player] && game.players[player].tunnels) || []; const whollyNear = (u, t) => U.alive(u).every(m => Math.hypot(m.x - t.x, m.y - t.y) + m.r <= 9 + 1e-9); return st.length >= 2 ? pool.filter(u => U.unitKeywords(u).has('TYRANIDS') && !game.engaged(u) && st.some(t => whollyNear(u, t))) : []; }   // wholly within 9" de un Tunnel Marker y sin enganchar
      if (String(this.name).toUpperCase() === 'REGIMENTAL REINFORCEMENTS') { const d = ctx.dead; return d && d.owner === player && U.unitHas(d, 'ASTRA MILITARUM') && U.unitHas(d, 'INFANTRY') && U.unitHas(d, 'REGIMENT') && !U.unitHas(d, 'ARTILLERY') && !U.unitHas(d, 'CHARACTER') ? [d] : []; }
      if (['LYING IN WAIT', 'THE DOWNTRODDEN RISE'].includes(String(this.name).toUpperCase())) { const lw = String(this.name).toUpperCase() === 'LYING IN WAIT'; return game.units.filter(u => u.owner === player && u.location === 'reserves' && u.flags.inAmbush && U.alive(u).length && (lw ? (U.unitKeywords(u).has('GENESTEALER CULTS') && U.unitKeywords(u).has('BATTLELINE')) : ['ACOLYTE HYBRIDS', 'HYBRID METAMORPHS', 'NEOPHYTE HYBRIDS'].some(k => String(u.sheet && u.sheet.name || u.name).toUpperCase() === k || U.unitKeywords(u).has(k)))); }   // unidades en Cult Ambush
      if (String(this.name).toUpperCase() === 'HYPERPHASIC RECALL') { const at = ctx.attacker; if (!at) return []; const hasMono = game.units.some(t => t.owner === player && t.location === 'battlefield' && U.alive(t).length && U.unitHas(t, 'MONOLITH')); return hasMono ? pool.filter(u => U.unitKeywords(u).has('NECRONS') && U.unitKeywords(u).has('INFANTRY') && u.models.some(m => m.destroyed && m.killedByAtk && m.killedByAtk.attackerUnit === at)) : []; }
      if (['DOMINATOR BEACON', 'A DEADLY PRIZE', 'MORTIS SNARES'].includes(String(this.name).toUpperCase())) { const T = require('./terrain'); return pool.filter(u => (game.scenario.objectives || []).some(o => o.controller === player && U.alive(u).some(m => T.inRange(m, o, game.scenario)))); }   // unidad al alcance de un objetivo bajo tu control
      if (String(this.name).toUpperCase() === 'GRIM RETRIBUTION') { const at = ctx.attacker; return at ? pool.filter(u => U.unitKeywords(u).has('ADEPTUS ASTARTES') && u.models.some(m => m.destroyed && m.killedByAtk && m.killedByAtk.attackerUnit === at)) : []; }   // unidad con bajas causadas por el atacante
      if (this.detachment === 'Librarius Conclave' && ['FIERY SHIELD', 'IRON ARM'].includes(String(this.name).toUpperCase())) { const G = require('./geom'); const ps = game.units.filter(x => x.owner === player && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('ADEPTUS ASTARTES') && U.unitKeywords(x).has('PSYKER')).flatMap(x => U.alive(x).filter(m => U.modelKw(m).includes('PSYKER') || U.unitKeywords(x).has('PSYKER')));
        const iron = String(this.name).toUpperCase() === 'IRON ARM'; return pool.filter(u => U.unitKeywords(u).has('ADEPTUS ASTARTES') && (iron ? U.unitKeywords(u).has('INFANTRY') && !game.pf(u).fought && !game.tf(u).selectedToFight : (U.unitKeywords(u).has('INFANTRY') || U.unitKeywords(u).has('MOUNTED'))) && U.alive(u).some(m => ps.some(pm => G.hdist(m, pm) <= 18 + 1e-9))); }   // a ≤18" de un modelo ADEPTUS ASTARTES PSYKER
      if (String(this.name).toUpperCase() === 'A LONG LEASH') return pool.filter(u => U.unitKeywords(u).has('ABHORRENT'));   // un ABHORRENT + hasta dos WAR DOG
      if (/favoured champions/i.test(String(c.target || ''))) return pool.filter(u => game.isFavoured && game.isFavoured(u));   // «Your army's Favoured Champions unit»
      if (!f.kws.length) return pool;
      return pool.filter(u => { const uk = U.unitKeywords(u); return f.kws.some(k => k.split(/ (?:or|OR) /).some(kk => uk.has(kk.trim()) || [...uk].some(x => x === kk.trim()))) || f.kws.some(k => k.split(' ').every(w => uk.has(w))) || f.kws.some(k => matchKw(uk, k)); });
    },
    async apply(game, player, target, ctx, choice) {
      if (this.detachment === 'Librarius Conclave') {   // Psychic Disciplines: game.librarius[player] = 'X Discipline'
        const NM = String(this.name).toUpperCase(), dis = n => !!(game.librarius && game.librarius[player] === n + ' Discipline'), G = require('./geom'), T = require('./terrain'), env = game.env();
        const psy = U.alive(target).filter(m => U.modelKw(m).includes('PSYKER') || U.unitKeywords(target).has('PSYKER')), seen = e => U.alive(e).some(t => psy.some(m => T.visible(m, t, env)));
        const near = e => U.alive(e).some(em => psy.some(m => G.hdist(m, em) <= 18 + 1e-9));
        const push = ops => { const eff = { ctx, stratagem: this.name, player, target, round: game.round, turn: game.turn, phase: game.phase, text: c.effect, ops, duration: 'phase', undo: [] }; (game.activeEffects ||= []).push(eff); E.applyOps(game, eff); return eff; };
        if (NM === 'PRESCIENT PRECISION') { const ops = [{ k: 'atk.abil', scope: 'all', abil: 'LETHAL HITS' }]; if (dis('Divination')) ops.push({ k: 'atk.abil', scope: 'all', abil: 'IGNORES COVER' }); push(ops); await game.notify(`Prescient Precision: los ataques de ${target.name} tienen LETHAL HITS${dis('Divination') ? ' e IGNORES COVER (Divination activa)' : ''} hasta el final de la fase.`, player); return true; }
        if (NM === 'IRON ARM') { const n = dis('Biomancy') ? 2 : 1; push([{ k: 'atk.mod', scope: 'melee', stat: 's', n }]); await game.notify(`Iron Arm: las armas cuerpo a cuerpo de ${target.name} suman ${n} a la Fuerza hasta el final de la fase${n === 2 ? ' (Biomancy activa)' : ''}.`, player); return true; }
        if (NM === 'FIERY SHIELD') { const ops = [{ k: 'def.mod', stat: 'to hit', n: -1 }]; const at = ctx.attacker; let hz = false; if (dis('Pyromancy') && at) { hz = true; const o = at.flags.hazardMelee; at.flags.hazardMelee = true; const eff = push(ops); eff.undo.push(() => { if (o === undefined) delete at.flags.hazardMelee; else at.flags.hazardMelee = o; }); } else push(ops);
          await game.notify(`Fiery Shield: los ataques contra ${target.name} restan 1 a la tirada de impacto${hz ? ' y las armas que la apuntan tienen HAZARDOUS (Pyromancy activa)' : ''} hasta el final de la fase.`, player); return true; }
        if (NM === 'ASSAIL') { const foes = game.enemies(player).filter(e => U.alive(e).length && e.location === 'battlefield' && !U.unitKeywords(e).has('LONE OPERATIVE') && near(e) && seen(e)); if (!foes.length) { await game.notify('Assail: no hay unidad enemiga a ≤18" y visible.', player); return false; }
          const f0 = foes.length === 1 ? foes[0] : await game.ask('selectEnemyUnit', player, { units: foes, reason: 'Assail: unidad enemiga', optional: false }, () => foes[0]); const foe = foes.includes(f0) ? f0 : foes[0]; const bonus = dis('Telekinesis') ? 1 : 0;
          const rolls = Array.from({ length: 6 }, () => game.dice.d6()), n = rolls.filter(r => r + bonus >= 4).length; await game.notify(`Assail: ${foe.name} — tiradas ${rolls.join(', ')}${bonus ? ' (+1 por Telekinesis)' : ''} → ${n} herida(s) mortal(es).`, player);
          if (n) await require('./attack').mortalWoundsA(game.ctx(), foe, n); await game.flushDestroyed(); return true; }
        if (NM === 'SENSORY ASSAULT') { const foes = game.enemies(player).filter(e => U.alive(e).length && e.location === 'battlefield' && near(e) && seen(e)); if (!foes.length) { await game.notify('Sensory Assault: no hay unidad enemiga a ≤18" y visible.', player); return false; }
          const f0 = foes.length === 1 ? foes[0] : await game.ask('selectEnemyUnit', player, { units: foes, reason: 'Sensory Assault: unidad enemiga', optional: false }, () => foes[0]); const foe = foes.includes(f0) ? f0 : foes[0];
          const eff = { ctx, stratagem: this.name, player, target: foe, round: game.round, turn: game.turn, phase: game.phase, text: c.effect, ops: [{ k: 'unit.moveBonus', n: -2 }, { k: 'unit.chargeMod', n: -2 }], duration: 'nextCommand', undo: [] }; (game.activeEffects ||= []).push(eff); E.applyOps(game, eff);
          await game.notify(`Sensory Assault: ${foe.name} queda inmovilizada (pinned): −2" de Movimiento y −2 a las cargas hasta el inicio de tu próximo turno.`, player);
          if (dis('Telepathy')) { await game.notify(`Sensory Assault (Telepathy activa): ${foe.name} debe hacer una prueba de battle-shock con −1.`, player); await E.bsTest(game, foe, 'Sensory Assault', -1); } return true; }
      }
      if (String(this.name).toUpperCase() === 'ILLUMINATING FIRE') {   // Lions Blade: +1 a herir de los DEATHWING contra un enemigo objetivo del RAVENWING a ≤12"
        const G = require('./geom'); const foes = (ctx.enemyTargets || []).filter(e => U.alive(e).length && U.alive(e).some(em => U.alive(target).some(m => G.hdist(m, em) <= 12 + 1e-9))); if (!foes.length) return false;
        const foe = foes.length === 1 ? foes[0] : await game.ask('selectEnemyUnit', player, { units: foes, reason: 'Illuminating Fire: enemigo marcado', optional: false }, () => foes[0]); const sel = foes.includes(foe) ? foe : foes[0];
        const eff = { ctx, stratagem: this.name, player, target: sel, round: game.round, turn: game.turn, phase: game.phase, text: c.effect, ops: [{ k: 'def.atk', byKw: 'DEATHWING', mod: { stat: 'to wound', n: 1 } }], duration: 'phase', undo: [] };
        (game.activeEffects ||= []).push(eff); E.applyOps(game, eff); await game.notify(`Illuminating Fire: ${sel.name} recibe +1 a herir de las unidades DEATHWING hasta el final de la fase.`, player); return true;
      }
      if (String(this.name).toUpperCase() === 'MARKED FOR DESTRUCTION') {   // Saga of the Hunter: dos unidades ADEPTUS ASTARTES solo pueden disparar a un enemigo visible para ambas; repiten 1 al herir
        const G = require('./geom'), T = require('./terrain'), env = game.env();
        const pool = game.units.filter(u => u !== target && u.owner === player && u.location === 'battlefield' && U.alive(u).length && U.unitKeywords(u).has('ADEPTUS ASTARTES') && !U.unitKeywords(u).has('BEASTS') && !game.tf(u).shot && !(game.tf(u).selectedToShoot));
        if (!pool.length) { await game.notify('Marked For Destruction: no hay una segunda unidad válida.', player); return false; }
        const sees = (u, e) => U.alive(e).some(t => U.alive(u).some(m => T.visible(m, t, env)));
        const second = pool.length === 1 ? pool[0] : await game.ask('selectFriendlyUnit', player, { units: pool, reason: 'Marked For Destruction: segunda unidad', optional: false }, () => pool[0]); const u2 = pool.includes(second) ? second : pool[0];
        const foes = game.enemies(player).filter(e => U.alive(e).length && sees(target, e) && sees(u2, e)); if (!foes.length) { await game.notify('Marked For Destruction: ningún enemigo es visible para ambas unidades.', player); return false; }
        const f0 = foes.length === 1 ? foes[0] : await game.ask('selectEnemyUnit', player, { units: foes, reason: 'Marked For Destruction: enemigo marcado', optional: false }, () => foes[0]); const foe = foes.includes(f0) ? f0 : foes[0];
        for (const u of [target, u2]) { const prev = u.flags.shootOnly; u.flags.shootOnly = foe;
          const eff = { ctx, stratagem: this.name, player, target: u, round: game.round, turn: game.turn, phase: game.phase, text: c.effect, ops: [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 1 }], duration: 'phase', undo: [() => { if (prev === undefined) delete u.flags.shootOnly; else u.flags.shootOnly = prev; }] };
          (game.activeEffects ||= []).push(eff); E.applyOps(game, eff); }
        await game.notify(`Marked For Destruction: ${target.name} y ${u2.name} solo pueden disparar a ${foe.name} y repiten las tiradas de herir de 1 hasta el final de la fase.`, player); return true;
      }
      if (String(this.name).toUpperCase() === 'REANIMATION CRYPTS') {   // Hypercrypt Legion: Reanimation Protocols de tus unidades NECRONS en Reservas
        const rs = game.units.filter(u => u.owner === player && u.location === 'reserves' && U.alive(u).length + u.models.filter(m => m.destroyed).length > 0 && U.unitKeywords(u).has('NECRONS')); if (!rs.length) { await game.notify('Reanimation Crypts: no hay unidades NECRONS en Reservas.', player); return false; }
        for (const u of rs) await game.reanimate(u, player); return true;
      }
      if (String(this.name).toUpperCase() === 'DUTY IS NEVER DONE') {   // Gauntlet Task Force: la unidad embarca en un TRANSPORT amigo a ≤6"
        const G = require('./geom'); const ts = game.units.filter(t => t !== target && t.owner === player && t.location === 'battlefield' && U.alive(t).length && t.capacity && U.unitKeywords(t).has('TRANSPORT') && U.alive(target).every(m => U.alive(t).some(tm => G.hdist(m, tm) <= 6 + 1e-9)) && game.canEmbark(target, t)); if (!ts.length) return false;
        const pk = ts.length === 1 ? ts[0] : await game.ask('selectFriendlyUnit', player, { units: ts, reason: 'Duty Is Never Done: TRANSPORT donde embarcar', optional: false }, () => ts[0]); const t = ts.includes(pk) ? pk : ts[0];
        await game.embark(target, t); await game.notify(`Duty Is Never Done: ${target.name} embarca en ${t.name}.`, player); return true;
      }
      if (String(this.name).toUpperCase() === 'TUNNEL NETWORK') {   // Subterranean Assault: reubica la unidad entera a ≤9" de otro Tunnel Marker y a >6" de los enemigos
        const G = require('./geom'), st = game.players[player].tunnels || []; const near = (m, t) => Math.hypot(m.x - t.x, m.y - t.y) + m.r <= 9 + 1e-9;
        const src = st.filter(t => U.alive(target).every(m => near(m, t))), dst = st.filter(t => !src.includes(t)); if (!dst.length) { await game.notify('Tunnel Network: no hay otro Tunnel Marker.', player); return false; }
        const saved = U.alive(target).map(m => [m, m.x, m.y]); const enemies = game.enemies(player).filter(e => U.alive(e).length && e.location === 'battlefield');
        target.location = 'reserves'; U.alive(target).forEach(m => { m.onBattlefield = false; });
        const ok = await game.ingressMove(target, player, { each: m => !dst.some(t => near(m, t)) ? 'Debe quedar entera a 9" o menos de otro Tunnel Marker' : (enemies.some(e => U.alive(e).some(o => G.hdist(m, o) <= 6 + 1e-9)) ? 'Debe quedar a más de 6" de todos los enemigos' : null) });
        if (target.location !== 'battlefield') { target.location = 'battlefield'; for (const [m, x, y] of saved) { m.x = x; m.y = y; m.onBattlefield = true; } await game.notify('Tunnel Network: no se pudo recolocar; la unidad permanece donde estaba.', player); return false; }
        await game.notify(`Tunnel Network: ${target.name} reaparece junto a otro Tunnel Marker.`, player); return true;
      }
      if (['ALONG SHADOWED TRAILS', 'EVASIVE VANGUARD', 'IN THE SHADOW OF IRON'].includes(String(this.name).toUpperCase())) {   // Cult Ambush: reubica uno de los marcadores que un enemigo acaba de acercarse (≤8")
        const G = require('./geom'), iron = String(this.name).toUpperCase() === 'IN THE SHADOW OF IRON', ms = ctx.markers || []; if (!ms.length) return false;
        const k0 = ms.length === 1 ? ms[0] : await game.ask('selectAmbushMarker', player, { options: ms, reason: this.name }, () => ms[0]); const k = ms.includes(k0) ? k0 : ms[0];
        const foes = game.units.filter(x => x.owner !== player && x.location === 'battlefield' && U.alive(x).length).flatMap(U.alive), Bd = (game.scenario && game.scenario.board) || { w: 60, h: 44 };
        const okPt = (x, y, dist = 8) => x >= 0 && y >= 0 && x <= Bd.w && y <= Bd.h && !foes.some(em => G.hdist(em, { x, y, r: 0 }) <= dist + 1e-9) && (!iron || U.alive(target).every(m => G.hdist(m, { x, y, r: 0 }) <= 6 + 1e-9));   // regla literal: >8" de enemigos; la retirada a ≤9" del que se acaba de mover sigue aplicándose
        let pt = await game.ask('placeAmbushMarker', player, { radius: iron ? 6 : 12, reason: this.name }, () => null); if (!pt || !okPt(pt.x, pt.y)) { pt = null; const c0 = iron ? U.alive(target)[0] : k; for (let rad = 0; rad <= 40 && !pt; rad += 2) for (let q = 0; q < 24 && !pt; q++) { const ang = q * Math.PI / 12, x = c0.x + Math.cos(ang) * rad, y = c0.y + Math.sin(ang) * rad; if (okPt(x, y, 9)) pt = { x, y }; } }   // la colocación automática (IA) elige un punto que sobreviva a la retirada (>9")
        if (!pt) for (let rad = 0; rad <= 40 && !pt; rad += 2) for (let q = 0; q < 24 && !pt; q++) { const ang = q * Math.PI / 12, x = (iron ? U.alive(target)[0] : k).x + Math.cos(ang) * rad, y = (iron ? U.alive(target)[0] : k).y + Math.sin(ang) * rad; if (okPt(x, y)) pt = { x, y }; }
        if (!pt) { await game.notify(`${this.name}: no hay posición válida para el marcador.`, player); return false; }
        k.x = pt.x; k.y = pt.y; const dm = Math.min(...U.alive(ctx.mover).map(m => G.hdist(m, { x: pt.x, y: pt.y, r: 0 }))); await game.notify(`${this.name}: un marcador de Cult Ambush se recoloca en (${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})${dm <= 9 + 1e-9 ? ' pero queda a 9" o menos de la unidad que se movió, así que se retirará igualmente' : ' y sobrevive a la retirada'}.`, player); return true;
      }
      if (String(this.name).toUpperCase() === 'REGIMENTAL REINFORCEMENTS') {   // Brood Brother Auxilia: D6 3+ → nueva unidad idéntica en Cult Ambush (+ marcador a >9" de enemigos)
        const r = game.dice.d6(); await game.notify(`Regimental Reinforcements: D6 = ${r}${r >= 3 ? ' (3+): éxito' : ': fallo'}.`, player); if (r < 3) return true;
        const res = game.addAmbushUnit && await game.addAmbushUnit(player, target, 'Regimental Reinforcements'); if (res) await game.notify(`Regimental Reinforcements: ${res.nu.name} añadida en Cult Ambush con todas sus heridas.`, player); return true;
      }
      if (String(this.name).toUpperCase() === 'LYING IN WAIT') { target.flags.lyingInWait = game.turn; await game.notify(`Lying In Wait: ${target.name} se colocará entera a 6" o menos de su marcador y fuera de Engagement Range hasta el final de la fase.`, player); return true; }
      if (String(this.name).toUpperCase() === 'THE DOWNTRODDEN RISE') {   // Xenocreed: sin marcador, a >6" horizontales de todos los enemigos
        const G = require('./geom'); const foes = game.units.filter(x => x.owner !== player && x.location === 'battlefield' && U.alive(x).length);
        const ok = await game.ingressMove(target, player, { each: m => foes.some(e => U.alive(e).some(o => G.hdist(m, o) <= 6 + 1e-9)) ? 'Debe quedar a más de 6" horizontales de todos los enemigos' : null });
        if (target.location !== 'battlefield') { await game.notify('The Downtrodden Rise: no se pudo colocar la unidad; sigue en Cult Ambush.', player); return false; }
        target.flags.inAmbush = false; target.hasIngressed = true; await game.notify(`The Downtrodden Rise: ${target.name} sale de Cult Ambush sin usar marcador.`, player); return true;
      }
      if (String(this.name).toUpperCase() === 'HYPERPHASIC RECALL') {   // Hypercrypt Legion: la unidad se recoloca entera a ≤6" de un MONOLITH amigo y fuera de Engagement Range
        const G = require('./geom'); const mons = game.units.filter(t => t.owner === player && t.location === 'battlefield' && U.alive(t).length && U.unitHas(t, 'MONOLITH')); if (!mons.length) return false;
        const mo = mons.length === 1 ? mons[0] : await game.ask('selectFriendlyUnit', player, { units: mons, reason: 'Hyperphasic Recall: MONOLITH', optional: false }, () => mons[0]); const mono = mons.includes(mo) ? mo : mons[0];
        const saved = U.alive(target).map(m => [m, m.x, m.y]); const foes = game.enemies(player).filter(e => U.alive(e).length && e.location === 'battlefield');
        target.location = 'reserves'; U.alive(target).forEach(m => { m.onBattlefield = false; });
        await game.ingressMove(target, player, { allowEngaged: false, each: m => !U.alive(mono).some(t => G.hdist(m, t) + 2 * m.r <= 6 + 1e-9 || G.hdist(m, t) <= 6 - 2 * m.r + 1e-9) ? 'Debe quedar entera a 6" o menos del MONOLITH' : (foes.some(e => U.alive(e).some(o => G.hdist(m, o) <= 1 + 1e-9)) ? 'No puede quedar en Engagement Range de enemigos' : null) });
        if (target.location !== 'battlefield') { target.location = 'battlefield'; for (const [m, x, y] of saved) { m.x = x; m.y = y; m.onBattlefield = true; } await game.notify('Hyperphasic Recall: no se pudo recolocar; la unidad permanece donde estaba.', player); return false; }
        await game.notify(`Hyperphasic Recall: ${target.name} reaparece junto a ${mono.name}.`, player); return true;
      }
      { const NM = String(this.name).toUpperCase(), DET = ['CLOSE-RANGE DETECTION', 'EYES OF THE CULT', 'SKYBORNE SURVEILLANCE', 'DATA-LINK AUGURY', 'COURSING THRALLS'];
        if (DET.includes(NM)) {   // estratagemas de detection range: +N" al rango de detección de unidades enemigas hasta fin de fase
          const G = require('./geom'), T = require('./terrain'), env = game.env(), live = x => x.owner !== player && x.location === 'battlefield' && U.alive(x).length;
          const near = (x, d, vis) => U.alive(x).some(m => U.alive(target).some(t => G.hdist(m, t) <= d + 1e-9 && (!vis || T.visible(t, m, env))));
          let foes = [], n = 3, label = this.name, until = null;
          if (NM === 'CLOSE-RANGE DETECTION') { (game.activeEffects ||= []).push({ ctx, stratagem: this.name, player, target, round: game.round, turn: game.turn, phase: game.phase, text: c.effect, ops: [], duration: 'phase', undo: [], condDet: { player, src: target, d: 6, n: 3 } }); await game.notify(`${this.name}: mientras una unidad enemiga visible esté a 6" de ${target.name}, tiene +3" de detection range hasta el final de la fase.`, player); return true; }
          else if (NM === 'SKYBORNE SURVEILLANCE') foes = game.units.filter(x => live(x) && near(x, 6, true));
          else if (NM === 'EYES OF THE CULT') { n = 6; const ars = require('./terrain').areaOf(U.alive(target)[0], game.scenario); if (!ars.length) return false; const ar = ars[0]; foes = game.units.filter(x => live(x) && U.alive(x).some(m => ars.length && require('./terrain').inArea(m, ar))); }
          else { n = 6; const cand = game.units.filter(x => live(x) && near(x, NM === 'DATA-LINK AUGURY' ? 24 : 12, NM === 'COURSING THRALLS'));
            if (!cand.length) { await game.notify(`${this.name}: no hay unidad enemiga válida.`, player); return false; }
            const e0 = cand.length === 1 ? cand[0] : await game.ask('selectEnemyUnit', player, { units: cand, reason: this.name, optional: false }, () => cand[0]); foes = [cand.includes(e0) ? e0 : cand[0]]; if (NM === 'DATA-LINK AUGURY') until = target; }
          if (!foes.length) { await game.notify(`${this.name}: ninguna unidad enemiga cumple la condición; sin efecto.`, player); return true; }
          const effs = foes.map(f => { const eff = { ctx, stratagem: this.name, player, target: f, round: game.round, turn: game.turn, phase: game.phase, text: c.effect, ops: [{ k: 'unit.detection', n }], duration: 'phase', undo: [] }; (game.activeEffects ||= []).push(eff); E.applyOps(game, eff); return eff; });
          if (until) { let done = false; game.on('afterShooting', async (g, u) => { if (done || u !== until) return; done = true; for (const e of effs) { e.undo.splice(0).reverse().forEach(f => f()); e.ended = true; } }); }
          await game.notify(`${this.name}: ${foes.map(f => f.name).join(', ')} ${foes.length > 1 ? 'tienen' : 'tiene'} +${n}" de detection range${until ? ' hasta que tu unidad dispare' : ' hasta el final de la fase'}.`, player); return true;
        } }
      if (['DOMINATOR BEACON', 'A DEADLY PRIZE', 'MORTIS SNARES'].includes(String(this.name).toUpperCase())) {   // objetivo que permanece bajo tu control (o.secured) y, según el caso, con trampa de heridas mortales
        const NM = String(this.name).toUpperCase(), T = require('./terrain'); const obs = (game.scenario.objectives || []).filter(o => o.controller === player && U.alive(target).some(m => T.inRange(m, o, game.scenario))); if (!obs.length) return false;
        const o0 = obs.length === 1 ? obs[0] : await game.ask('selectObjective', player, { options: obs, reason: this.name }, () => obs[0]); const ob = obs.includes(o0) ? o0 : obs[0];
        if (NM === 'DOMINATOR BEACON') ob.secured = player; if (NM === 'A DEADLY PRIZE') ob.securedTurn = player;   // Dominator Beacon: hasta que el rival lo controle al final de una fase; A Deadly Prize: al inicio o fin de cualquier turno
        if (NM === 'A DEADLY PRIZE') (ob.traps ||= []).push({ owner: player, name: 'A Deadly Prize', mw: 'D3', once: false, needCtl: true, types: ['normal', 'advance', 'fallback', 'charge'] });
        if (NM === 'MORTIS SNARES') (ob.traps ||= []).push({ owner: player, name: 'Mortis Snares', mw: 'D6', once: true, needCtl: false, types: null });
        await game.notify(`${this.name}: el objetivo ${ob.id ?? ''} ${NM === 'MORTIS SNARES' ? 'queda trampeado (D6 heridas mortales con 2+ al primer enemigo que acabe un movimiento a su alcance)' : 'permanece bajo tu control hasta que el rival lo controle'}${NM === 'A DEADLY PRIZE' ? ' y es saboteado (D3 heridas mortales con 2+ a enemigos que acaben un movimiento a su alcance)' : ''}.`, player); return true;
      }
      if (String(this.name).toUpperCase() === 'A LONG LEASH') {   // Traitoris Lance: hasta dos WAR DOG amigas se tratan como dentro del alcance de las Aura del ABHORRENT hasta tu próxima fase de Mando
        const pool = game.units.filter(u => u.owner === player && u.location === 'battlefield' && U.alive(u).length && u !== target && U.unitKeywords(u).has('WAR DOG')); const dogs = [];
        for (let i = 0; i < 2 && pool.length; i++) { const rest = pool.filter(x => !dogs.includes(x)); if (!rest.length) break; const pk = await game.ask('selectFriendlyUnit', player, { units: rest, reason: 'A Long Leash: unidad WAR DOG (' + (i + 1) + '/2)', optional: i > 0 }, () => rest[0]); if (!pk || !rest.includes(pk)) break; dogs.push(pk); }
        if (!dogs.length) return false;
        const lk = { src: target, dogs: new Set(dogs) }; (game.leashes ||= []).push(lk);
        const eff = { ctx, stratagem: this.name, player, target, round: game.round, turn: game.turn, phase: game.phase, text: c.effect, ops: [], duration: 'nextCommand', undo: [() => { const i = (game.leashes || []).indexOf(lk); if (i >= 0) game.leashes.splice(i, 1); }] };
        (game.activeEffects ||= []).push(eff); for (const ev of ['unitMoved']) { /* las auras se resincronizan en sus propios eventos */ }
        await game.trigger('unitMoved', dogs[0]); await game.notify(`A Long Leash: ${dogs.map(d => d.name).join(' y ')} se tratan como dentro del alcance de las Aura de ${target.name} hasta el inicio de tu próxima fase de Mando.`, player); return true;
      }
      if (['FLUSH THE QUARRY', 'MERCILESS FUSILLADE'].includes(String(this.name).toUpperCase())) {   // Helhunt Lance
        const isF = String(this.name).toUpperCase() === 'FLUSH THE QUARRY', maxD = isF ? 3 : 2, key = game.round + ':' + game.turn + ':' + game.phase;
        const cand = game.units.filter(x => x.owner === player && x !== target && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('WAR DOG') && (isF ? game.unitDist(x, target) <= 9 + 1e-9 : (!game.tf(x).shot && !game.tf(x).fought && !game.tf(x).shootSelected)));
        const dogs = []; for (let i = 0; i < maxD && cand.length; i++) { const rest = cand.filter(x => !dogs.includes(x)); if (!rest.length) break; const pk = await game.ask('selectFriendlyUnit', player, { units: rest, reason: this.name + ': unidad WAR DOG (' + (i + 1) + '/' + maxD + ')', optional: true }, () => rest[0]); if (!pk || !rest.includes(pk)) break; dogs.push(pk); }
        const mk = (u, ops, undo) => { const eff = { ctx, stratagem: this.name, player, target: u, round: game.round, turn: game.turn, phase: game.phase, text: c.effect, ops, duration: 'phase', undo: undo || [] }; (game.activeEffects ||= []).push(eff); E.applyOps(game, eff); };
        if (isF) { if (!dogs.length) return false; for (const u of dogs) mk(u, [{ k: 'unit.abil', abil: 'MOBILE' }]);
          await game.notify(`Flush The Quarry: ${dogs.map(d => d.name).join(', ')} tienen MOBILE hasta el final de la fase.`, player); return true; }
        const kn = [target, ...dogs]; const types = u => game.shootingTypes ? game.shootingTypes(u) : [];
        const elig = (u, e) => game.phase === 'fight' ? game.engagedWith(u).includes(e) : (types(u).length > 0 && U.alive(u).some(m => game.shootableWeapons(u, m, types(u)[0]).some(w => !game.targetError(u, m, w, e, { kind: types(u)[0] }))));
        const foes = game.enemies(player).filter(e => e.location === 'battlefield' && U.alive(e).length && kn.every(k => elig(k, e)));
        if (!foes.length) { await game.notify('Merciless Fusillade: ninguna unidad enemiga es objetivo elegible para todas esas unidades.', player); return false; }
        const foe = foes.length === 1 ? foes[0] : await game.ask('selectEnemyUnit', player, { units: foes, reason: 'Merciless Fusillade: unidad enemiga elegida', optional: false }, () => foes[0]);
        for (const u of kn) mk(u, [{ k: 'atk.abil', scope: 'all', abil: 'SUSTAINED HITS 1', cond: { fn: (g2, att, m2, tg) => tg === foe } }]);
        await game.notify(`Merciless Fusillade: ${kn.map(k => k.name).join(', ')} tienen [SUSTAINED HITS 1] en los ataques contra ${foe.name} hasta el final de la fase.`, player); return true; }
      if (String(this.name).toUpperCase() === 'DEVOTED DUELLISTS') {   // Emperor's Children: una o más unidades CHARACTER sin elegir para luchar; un enemigo; SUSTAINED HITS 1 en melee contra él
        const cand = game.units.filter(x => x.owner === player && x !== target && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('CHARACTER') && (U.unitKeywords(x).has('EMPEROR’S CHILDREN') || U.unitKeywords(x).has("EMPEROR'S CHILDREN")) && !(game.pf && game.pf(x).fought));
        const us = [target]; while (cand.some(x => !us.includes(x))) { const rest = cand.filter(x => !us.includes(x)); const pk = await game.ask('selectFriendlyUnit', player, { units: rest, reason: 'Devoted Duellists: otra unidad CHARACTER (opcional)', optional: true }, () => null); if (!pk || !rest.includes(pk)) break; us.push(pk); }
        const foes = game.enemies(player).filter(e => e.location === 'battlefield' && U.alive(e).length); if (!foes.length) return false;
        const foe = foes.length === 1 ? foes[0] : await game.ask('selectEnemyUnit', player, { units: foes, reason: 'Devoted Duellists: unidad enemiga elegida', optional: false }, () => foes[0]);
        for (const u of us) { const eff = { ctx, stratagem: this.name, player, target: u, round: game.round, turn: game.turn, phase: game.phase, text: c.effect, ops: [{ k: 'atk.abil', scope: 'melee', abil: 'SUSTAINED HITS 1', cond: { fn: (g2, att, m2, tg) => tg === foe } }], duration: 'phase', undo: [] }; (game.activeEffects ||= []).push(eff); E.applyOps(game, eff); }
        await game.notify(`Devoted Duellists: las armas cuerpo a cuerpo de ${us.map(x => x.name).join(', ')} tienen [SUSTAINED HITS 1] contra ${foe.name} hasta el final de la fase.`, player); return true; }
      if (String(this.name).toUpperCase() === 'OUTFLANKING STRIKE') {   // un TRANSPORT, o hasta dos DEDICATED TRANSPORT: los que estén totalmente a ≤9" de un borde pasan a Reservas
        const us = [target]; if (U.unitKeywords(target).has('DEDICATED TRANSPORT')) { const rest = game.units.filter(x => x.owner === player && x !== target && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('DEDICATED TRANSPORT') && (U.unitKeywords(x).has('EMPEROR’S CHILDREN') || U.unitKeywords(x).has("EMPEROR'S CHILDREN"))); if (rest.length) { const pk = await game.ask('selectFriendlyUnit', player, { units: rest, reason: 'Outflanking Strike: segundo DEDICATED TRANSPORT (opcional)', optional: true }, () => null); if (pk && rest.includes(pk)) us.push(pk); } }
        const B = game.scenario.board || { w: 60, h: 44 }, edge = m => Math.min(m.x - m.r, B.w - m.x - m.r, m.y - m.r, B.h - m.y - m.r); let n = 0;
        for (const u of us) { if (!U.alive(u).every(m => edge(m) <= 9 + 1e-9)) { await game.notify(`Outflanking Strike: ${u.name} no está totalmente a 9" o menos de un borde; no pasa a Reservas.`, player); continue; } u.location = 'reserves'; U.alive(u).forEach(m => { m.onBattlefield = false; }); n++; await game.notify(`${u.name} pasa a Reservas Estratégicas.`, player); }
        return n > 0; }
      if (String(this.name).toUpperCase() === 'BINDING SHADOW') {   // hasta una unidad SHADOW LEGION HERETIC ASTARTES y hasta una SHADOW LEGION LEGIONES DAEMONICA, no enganchadas → Reservas
        const kwOf = x => U.unitKeywords(x).has('LEGIONES DAEMONICA') ? 'LEGIONES DAEMONICA' : 'HERETIC ASTARTES'; const us = [target], k0 = kwOf(target);
        const rest = game.units.filter(x => x.owner === player && x !== target && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('SHADOW LEGION') && U.unitKeywords(x).has(k0 === 'LEGIONES DAEMONICA' ? 'HERETIC ASTARTES' : 'LEGIONES DAEMONICA') && !U.unitKeywords(x).has(k0) && !game.engaged(x));
        if (rest.length) { const pk = await game.ask('selectFriendlyUnit', player, { units: rest, reason: 'Binding Shadow: segunda unidad (opcional)', optional: true }, () => null); if (pk && rest.includes(pk)) us.push(pk); }
        for (const u of us) { u.location = 'reserves'; U.alive(u).forEach(m => { m.onBattlefield = false; }); await game.notify(`${u.name} pasa a Reservas Estratégicas.`, player); } return true; }
      if (String(this.name).toUpperCase() === 'THE REALM OF CHAOS') {   // hasta dos LEGIONES DAEMONICA dentro de la Shadow of Chaos, o una más; Reservas + ingress obligatorio
        const sh = game.shadowOfChaos && game.shadowOfChaos[player], inSh = x => !!(sh && sh.within(x)); const us = [target];
        if (inSh(target)) { const rest = game.units.filter(x => x.owner === player && x !== target && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('LEGIONES DAEMONICA') && inSh(x) && !game.engaged(x)); if (rest.length) { const pk = await game.ask('selectFriendlyUnit', player, { units: rest, reason: 'The Realm Of Chaos: segunda unidad dentro de la Shadow of Chaos (opcional)', optional: true }, () => null); if (pk && rest.includes(pk)) us.push(pk); } }
        for (const u of us) { const eff = { ctx, stratagem: this.name, player, target: u, round: game.round, turn: game.turn, phase: game.phase, text: c.effect, ops: [{ k: 'reserves' }, { k: 'reserves.arrive', must: true }], duration: 'phase', undo: [] }; await E.applyAsync(game, eff); }
        return true; }
      if (String(this.name).toUpperCase() === 'HUNGRY FOR COMBAT') {   // Houndpack Lance: los WAR DOG engañados solo pueden atacar a un enemigo elegido; golpe crítico con 5+
        const foes = game.engagedWith(target).filter(e => U.alive(e).length); if (!foes.length) return false;
        const foe = foes.length === 1 ? foes[0] : await game.ask('selectEnemyUnit', player, { units: foes, reason: 'Hungry For Combat: enemigo al que se limitan los WAR DOG', optional: false }, () => foes[0]);
        const dogs = game.units.filter(u => u.owner === player && u.location === 'battlefield' && U.alive(u).length && U.unitKeywords(u).has('WAR DOG') && game.engagedWith(u).includes(foe));
        for (const u of dogs) { (u.flags ||= {}).onlyEnemy = { unit: foe, key: game.round + ':' + game.turn + ':' + game.phase };
          const eff = { ctx, stratagem: this.name, player, target: u, round: game.round, turn: game.turn, phase: game.phase, text: c.effect, ops: [{ k: 'atk.crit', what: 'hit', n: 5 }], duration: 'phase', undo: [() => { if (u.flags.onlyEnemy) delete u.flags.onlyEnemy; }] };
          (game.activeEffects ||= []).push(eff); E.applyOps(game, eff); }
        await game.notify(`Hungry For Combat: ${dogs.length} unidades WAR DOG solo pueden atacar a ${foe.name} y obtienen Críticos con 5+ hasta el final de la fase.`, player); return true;
      }
      let ALT = ALTS[this.name] || ALTS[String(c.name)] || ALTS[Object.keys(ALTS).find(k => k.toUpperCase() === String(this.name).toUpperCase())];
      if (ALT && String(this.name).toUpperCase() === 'PIOUS ENMITY' && !/\bor:/i.test(String(c.effect))) ALT = null;   // la versión de Companions of Vehemence no es una elección: aplica ambos efectos   // estratagemas con «Or:» / «If your unit is [entrenched]» (Ceramite Sentinels)
      if (ALT) {
        const ent = !!(game.isEntrenched && target && game.isEntrenched(target)); const av = ALT.filter(o => !o.entrenched || ent);
        let ch = av[0]; if (av.length > 1) { const r = await game.ask('chooseAbilityOption', player, { unit: target, ability: this.name, options: av.map(o => o.label) }, () => 0); const k = typeof r === 'number' ? r : av.findIndex(o => o.label === r); ch = av[k >= 0 ? k : 0]; }
        const eff = { ctx, stratagem: this.name, player, target, round: game.round, turn: game.turn, phase: game.phase, text: c.effect, ops: ch.ops.map(o => ({ ...o })), duration: ch.duration || 'phase', undo: [] };
        (game.activeEffects ||= []).push(eff); E.applyOps(game, eff); await E.applyAsync(game, eff);
        await game.notify(`${this.name}: ${ch.label}${ch.manual ? '. A resolver por el jugador: ' + ch.manual : ' (aplicado automáticamente)'}`, player); return true;
      }
      const upg = !!(choice && choice.upgraded && this.upText); const eff0 = this.upgradeCP ? (upg ? this.upText : String(c.effect).replace(/\s*\+\s?1\s?CP\s*Or:[\s\S]*$/i, '')) : c.effect;
      const parsed = (upg ? (this.parsedUp ||= E.parseEffect(eff0)) : (this.upgradeCP ? (this.parsedBase ||= E.parseEffect(eff0)) : (this.parsed ||= E.parseEffect(c.effect + (c.restrictions && /^note that/i.test(String(c.restrictions).trim()) ? ' ' + c.restrictions : '')))));
      const eff = { ctx, stratagem: this.name, player, target, round: game.round, turn: game.turn, phase: game.phase, text: c.effect, ops: parsed.ops.map(o => ({ ...o })), duration: parsed.duration || 'phase', undo: [] };
      (game.activeEffects ||= []).push(eff);
      E.applyOps(game, eff); await E.applyAsync(game, eff);
      const mt = /(^|, or )(?:up to (two|three)|(any number of)) \[?([A-Z][^\]]*?)\]? units from your army/i.exec(String(c.target || '').trim());     // varios objetivos: «hasta dos unidades»
      if (mt && target) {
        const maxN = mt[3] ? 99 : mt[2].toLowerCase() === 'two' ? 2 : 3, chosen = [target];
        while (chosen.length < maxN) {
          const pool = this.targetsBase(game, player, ctx).filter(u => !chosen.includes(u) && canT(game, player, u, this.name) && (!mt[1] || matchKw(U.unitKeywords(u), mt[4].trim().toUpperCase())) && (this.name.toUpperCase() !== 'PREDATORY IMPERATIVE' || (game.synapseRange && game.synapseRange(u)))); if (!pool.length || (mt[1] && !matchKw(U.unitKeywords(target), mt[4].trim().toUpperCase())) || (this.name.toUpperCase() === 'PREDATORY IMPERATIVE' && !(game.synapseRange && game.synapseRange(target)))) break;
          const none = { id: 'none', name: '— ninguna más —', _none: true };
          const pick = await game.ask('selectFriendlyUnit', player, { units: [...pool, none], reason: this.name + ' (objetivo adicional)' }, () => none);
          if (!pick || pick._none || !pool.includes(pick)) break; chosen.push(pick);
          const e2 = { ...eff, target: pick, ops: parsed.ops.map(o2 => ({ ...o2 })), undo: [] }; (game.activeEffects ||= []).push(e2);
          E.applyOps(game, e2); await E.applyAsync(game, e2); await game.notify(`${this.name}: también aplicada a ${pick.name}.`, player);
        }
      }
      const st = /and one friendly (.+?) unit within (\d+)["”] of it/i.exec(String(c.target || ''));   // 2.º objetivo «una unidad amiga X a ≤N" de ella» (Blind Screen, Incense Exhausts)
      if (st && target) {
        const kl = kws(st[1]), U2 = U;
        const pool = game.units.filter(u => u.owner === player && u !== target && u.location === 'battlefield' && U2.alive(u).length && game.unitDist(u, target) <= +st[2] + 1e-9 && kl.some(k => matchKw(U2.unitKeywords(u), k)) && canT(game, player, u, this.name));
        if (pool.length) {
          const none = { id: 'none', name: '— ninguna —', _none: true };
          const pick = await game.ask('selectFriendlyUnit', player, { units: [...pool, none], reason: this.name + ' (segunda unidad)' }, () => pool[0]);
          if (pick && !pick._none && pool.includes(pick)) { const e2 = { ...eff, target: pick, ops: parsed.ops.map(o2 => ({ ...o2 })), undo: [] }; (game.activeEffects ||= []).push(e2); E.applyOps(game, e2); await E.applyAsync(game, e2); await game.notify(`${this.name}: también aplicada a ${pick.name}.`, player); }
        }
      }
      const manual = parsed.unparsed.filter(x => !/^(designer's note|or:?)$/i.test(x));
      await game.notify(manual.length ? `${this.name}: aplicado automáticamente ${parsed.ops.length} efecto(s). A resolver por el jugador: ${manual.join(' ')}` : `${this.name}: ${c.effect} (aplicado automáticamente)`, player);
      return true;
    },
  };
}
// armyFactionKeywords: keywords de facción de tu ejército (para filtrar por destacamento elegido)
function forDetachment(catalog, faction, detachment, edition) {   // edition '10e'/'11e': oculta las estratagemas marcadas solo para la otra edición (c.ed)
  return catalog.filter(c => (!edition || !c.ed || c.ed === edition) && c.faction === faction && (c.detachment || '').toLowerCase() === detachment.toLowerCase() && c.when && c.effect).map(toDef);
}

// Boarding Actions 11e: estratagemas de destacamento (boarding_detachments_11e.json, texto literal de Wahapedia). Solo existen en partidas de Boarding Actions.
function forBoardingDetachment(detachment) {
  let d; try { d = require('./boarding_detachments_11e.json'); } catch (e) { return []; }
  const n = x => String(x || '').replace(/[\u2019\u2018]/g, "'").toLowerCase();
  const out = [];
  for (const x of d) if (n(x.name) === n(detachment)) for (const s of x.stratagems) { const st = toDef({ name: s.name, detachment: x.name, faction: x.faction, type: s.type, cp: s.cp, when: s.when, target: s.target, effect: s.effect, restrictions: s.restrictions || null }); st.boarding = true; st.boardingDet = x.name; out.push(st); }
  return out;
}
function detachments(catalog) { const m = {}; for (const c of catalog) if (c.faction && c.detachment && c.when && c.effect) (m[c.faction] ||= new Set()).add(c.detachment); return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, [...v]])); }
module.exports = { forBoardingDetachment, toDef, forDetachment, detachments, windowsOf, kws };
