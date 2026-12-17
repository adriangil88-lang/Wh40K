// Reglas de destacamento (detachment rules) ligadas a un jugador: players[p].detachment = 'Reaper's Wager'.
// Cada regla registra ganchos en el juego y crea efectos persistentes ('battle') con el parser de efectos.
'use strict';
const U = require('./unit'), E = require('./effects');
const RULES = {};
const norm = s => String(s || '').toUpperCase().replace(/[’']/g, '').replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

// ---- Reaper's Wager / Callous Competition ----
RULES[norm("Reaper's Wager")] = {
  install(game, p) {
    const st = game.players[p].wager = { winner: 'DRUKHARI', effects: [] };
    const refresh = () => {
      for (const e of st.effects) { e.undo.slice().reverse().forEach(f => f()); e.ended = true; } game.activeEffects = (game.activeEffects || []).filter(e => !e.ended); st.effects = [];
      const mine = game.units.filter(u => u.owner === p && U.alive(u).length);
      for (const u of mine) {
        const uk = U.unitKeywords(u); const side = uk.has('DRUKHARI') ? 'DRUKHARI' : uk.has('HARLEQUINS') ? 'HARLEQUINS' : null;
        u.flags.winningWager = false; u.flags.losingWager = false; if (!side) continue;
        const win = side === st.winner; u.flags[win ? 'winningWager' : 'losingWager'] = true;
        const ops = win ? [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1 }] : [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1 }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 1 }];
        const eff = { ops, target: u, player: p, stratagem: "Callous Competition", undo: [], duration: 'battle' }; game.activeEffects = game.activeEffects || []; game.activeEffects.push(eff); st.effects.push(eff);
      }
    };
    st.refresh = refresh;
    game.on('startOfBattle', async () => { st.winner = 'DRUKHARI'; refresh(); });
    game.on('unitDestroyed', async (g, dead) => {
      const k = g.curAttacker; if (!k || k.owner !== p || dead.owner === p) return; const uk = U.unitKeywords(k);
      const w = uk.has('DRUKHARI') ? 'DRUKHARI' : uk.has('HARLEQUINS') ? 'HARLEQUINS' : null; if (!w) return;
      if (st.winner !== w) { st.winner = w; await g.notify(`Reaper's Wager: las unidades ${w} van ganando la apuesta.`, p); }
      refresh();
    });
  },
};

// ---- reglas de destacamento permanentes a partir del texto (detachments_raw.json) ----
const KW = x => [...String(x).matchAll(/\[([^\]]+)\]/g)].flatMap(m => m[1].split('/')).map(k => k.trim().toUpperCase().replace(/BESERKS/g, 'BERSERKS').replace(/\bT['‘ ]AU\b/g, 'T’AU')).filter(Boolean);
const RULE_PATTERNS = [
  [/^each time an? (\[[^\]]+\]) model from your army makes an attack, if it is a \[?transport\]? model or disembarked from a \[?transport\]? this turn, re-roll a hit roll of 1 and re-roll a wound roll of 1\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1, cond: { fn: (g, att) => U.unitHas(att, 'TRANSPORT') || !!g.tf(att).disembarked } }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 1, cond: { fn: (g, att) => U.unitHas(att, 'TRANSPORT') || !!g.tf(att).disembarked } }] })],
  [/^ranged weapons equipped by (\[[^\]]+\]) models from your army have the \[?assault\]? ability, and each time an attack made with such a weapon targets a unit within 6["”], add 1 to the strength characteristic of that attack\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.abil', scope: 'ranged', abil: 'ASSAULT' }, { k: 'atk.mod', scope: 'ranged', stat: 's', n: 1, cond: { within: 6 } }] })],

  [/^friendly (\[[^\]]+\]) units['’] attacks that target a battle-shocked unit or a unit at or below half-strength can re-roll hit rolls of 1\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1, cond: { fn: (g, att, mod, tg) => !!(tg && (tg.battleShocked || U.strengthState(tg).belowHalf)) } }] })],
  [/^when an enemy unit['’]s attacks target a friendly (\[[^\]]+\]) unit, if that enemy unit is battle-shocked or at or below half-strength, those attacks have -1 to hit rolls\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'def.mod', stat: 'to hit', n: -1, cond: 'attackerWeak' }] })],

  [/^your army can include \[?[A-Z' ]+\]? units, but it cannot include (?:any )?\[?[A-Z' ]+\]? units drawn from any \[?other chapter\]?\.?$/i, () => ({ kws: [], ops: [], note: 'Restricción de composición de ejército (la valida la construcción de lista, no la partida)' })],
  [/^friendly (\[[^\]]+\]) units have (\d)\+ \[?insv\]? against ranged attacks\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'unit.inv', x: +m[2], ranged: true }] })],

  [/^(?:skirmish fighters )?(\[[^\]]+\]) models from your army have a (\d)\+ invulnerable save against melee attacks and a (\d)\+ invulnerable save against ranged attacks\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'unit.inv', x: +m[2] }, { k: 'unit.inv', x: +m[3], ranged: true }] })],
  [/^(?:\[?keywords\]? )?if you select this detachment, (\[[^\]]+\]) units from your army have the battleline keyword\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'unit.addKw', kw: 'BATTLELINE' }] })],

  [/^friendly (\[[^\]]+\]) units['’] attacks have \+1 bs and ws\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.mod', scope: 'all', stat: 'bs', n: 1, cond: { fn: (g, att, mod, tg, w) => !!w && /^\s*[2-6]\s*\+?\s*$/.test(String(w.skill ?? w.BS ?? w.WS ?? '')) } }] })],

  [/^friendly (\[[^\]]+\]) units['’] \[?rapid fire\]? attacks benefit from \[?rapid fire\]? when targeting units up to that attack['’]s maximum range\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'unit.flag', flag: 'rapidFireMaxRange', val: true }] })],

  [/^friendly ((?:\[[^\]]+\](?:\s*\/\s*|,? and |, | )?)+) units['’] \[?ranged attacks\]? have \[?sustained hits 1: non-monster\/vehicle\]?\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.abil', scope: 'ranged', abil: 'SUSTAINED HITS 1', cond: { notKw: ['MONSTER', 'VEHICLE'] } }] })],   // Contracted Harvest
  [/^if a friendly (\[[^\]]+\]) unit made a fall-back move this turn, that move does not prevent that unit from being eligible to shoot\/eligible to declare a charge\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'unit.elig', do: 'shoot', after: 'fellback' }, { k: 'unit.elig', do: 'declare a charge', after: 'fellback' }] })],
  [/^that move does not prevent that unit from being eligible to declare a charge\.?$/i, m => ({ kws: ['LEGIONES DAEMONICA BATTLELINE'], ops: [{ k: 'unit.elig', do: 'declare a charge', after: 'advanced' }], note: 'Warptide' })],

  [/^when a friendly (\[[^\]]+\]) unit is selected to make an advance\/fall-back move, that unit['’]s \[?battleline\]? models['’] attacks have \[?sustained hits 1\]? until the end of the turn\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.abil', scope: 'all', abil: 'SUSTAINED HITS 1', cond: { fn: (g, att, mod) => { const f = g.tf(att); return !!(f.advanced || f.fellBack) && /BATTLELINE/.test([...(mod && mod.keywords || []), ...(att.keywords || [])].join(' ').toUpperCase()); } } }] })],
  [/^ranged weapons equipped by (\[[^\]]+\]) models from your army have the \[?assault\]? ability, and each time an? \[[^\]]+\] model from your army makes an attack that targets a unit within range of an objective marker, improve the armour penetration characteristic of that attack by 1\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.abil', scope: 'ranged', abil: 'ASSAULT' }, { k: 'atk.mod', scope: 'all', stat: 'ap', n: 1, cond: { fn: (g, att, mod, tg) => !!(g.inObjectiveRange && g.inObjectiveRange(tg)) } }] })],

  [/^in a turn a friendly (\[[^\]]+\]) unit made a normal move, that unit['’]s ranged attacks:$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.mod', scope: 'ranged', stat: 'to hit', n: 1, cond: { fn: (g, att) => g.tf(att).movedKind === 'normal' } }], note: 'Gravis Linebreaker (+1 a impactar tras movimiento normal; la pérdida de Heavy se aplica en combate)' })],
  [/^that unit['’]s ranged attacks have \[?assault\]? until the end of the turn\.?$/i, m => ({ kws: ['LEGIONES DAEMONICA BATTLELINE'], ops: [{ k: 'atk.abil', scope: 'ranged', abil: 'ASSAULT', cond: { fn: (g, att) => !!g.tf(att).advanced } }] })],

  [/^if a friendly ((?:\[[^\]]+\](?:\s*\/\s*|,? and |, | )?)+) unit made a \[?charge move\]? this turn, that unit['’]s melee attacks have \+ ?1 s\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.mod', scope: 'melee', stat: 's', n: 1, cond: { fn: (g, att) => !!(att && g.tf(att).charged) } }] })],   // Exacting Cruelty / Contracted Harvest / Darkest Artifice (v1.7)
  [/^friendly ((?:\[[^\]]+\](?:\s*\/\s*|,? and |, | )?)+) units have \+2 t\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'unit.stat', stat: 'T', n: 2 }] })],   // Darkest Artifice (v1.7)
  [/^friendly (\[[^\]]+\]) units['’] attacks that target a unit below starting strength have \+1 to hit rolls\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1, cond: { start: true } }] })],   // Bastions of Tyranny (v1.7)
  [/^friendly (\[[^\]]+\]) units['’] attacks that target a battle-shocked unit have \+1 to the hit roll\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1, cond: { fn: (g, att, mod, tg) => !!tg.battleShocked } }] })],   // Bastions of Tyranny
  [/^in a turn a friendly (\[[^\]]+\]) unit made an? \[?ingress\]? ?\/ ?\[?charge move\]?, that unit['’]s attacks can re-roll \[?hit rolls?\]? of 1\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1, cond: { fn: (g, att) => { const f = g.tf(att); return !!(f.charged || f.movedKind === 'ingress' || f.ingressDone); } } }] })],   // Vengeful Hosts

  // --- reglas de destacamento (texto literal Wahapedia 11e): patrones añadidos tras quitar el título de la regla ---
  [/^(?:friendly (.+?) units can re-roll \[?advance rolls?\]?|you can re-roll \[?advance rolls?\]? made for (.+?) units from your army)\.?$/i, m => ({ kws: KW(m[1] || m[2]), ops: [{ k: 'unit.advReroll' }] })],
  [/^friendly (.+?) units have \+1 to \[?charge rolls?\]?\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'unit.chargeMod', n: 1 }] })],
  [/^friendly (.+?) units can re-roll \[?hit rolls?\]? of 1\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1 }] })],
  [/^friendly (\[[^\]]+\]) models \(excluding (\[[^\]]+\]) models\) have \+1 ld and oc\.?$/i, m => ({ kws: KW(m[1]), excl: KW(m[2]), ops: [{ k: 'unit.stat', stat: 'Ld', n: -1 }, { k: 'unit.stat', stat: 'OC', n: 1 }] })],
  [/^while a friendly (\[[^\]]+\]) unit is within range of an objective(?: marker)?, attacks that target that unit with an? (?:s|strength(?: characteristic)?) greater than that unit['’]s (?:t|toughness(?: characteristic)?) have -1 to wound rolls\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'def.mod', stat: 'to wound', n: -1, cond: 'S>T', objRange: true }] })],
  [/^each time a ranged attack targets an? (\[[^\]]+\]) unit from your army \(excluding (\[[^\]]+\]) units\), if the strength characteristic of that attack is greater than the toughness characteristic of that unit, subtract 1 from the wound roll\.?$/i, m => ({ kws: KW(m[1]), excl: KW(m[2]), ops: [{ k: 'def.mod', scope: 'ranged', stat: 'to wound', n: -1, cond: 'S>T' }] })],

  [/^\[?keywords\]?\s+((?:\[[^\]]+\]\s*(?:,|and|\/)?\s*)+) units?(?: from your army)? gain the \[?battleline\]? keyword\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'unit.addKw', kw: 'BATTLELINE' }] })],
  [/^friendly (.+?) units have \[?battleline\]?\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'unit.addKw', kw: 'BATTLELINE' }] })],
  [/^friendly (\[[^\]]+\]) units (?:have )?\[?battleline\]?\.?\s*\+1 oc\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'unit.addKw', kw: 'BATTLELINE' }, { k: 'unit.stat', stat: 'OC', n: 1 }] })],
  [/^(?:\[?keywords\]? )?(\[[^\]]+\]) models from your army gain the \[?battleline\]? keyword\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'unit.addKw', kw: 'BATTLELINE' }] })],
  [/^friendly ((?:\[[^\]]+\](?:\s*\/\s*|,? and |, | )?)+) models have \[?killer\]?\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'unit.addKw', kw: 'KILLER' }] })],
  [/^friendly \[killer\] models['’] attacks can:?\s*re-roll \[?hit rolls?\]? of 1\.?$/i, () => ({ kws: ['KILLER'], ops: [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1 }] })],
  [/^friendly \[killer\] models['’] attacks can:?\s*re-roll \[?wound rolls?\]? of 1\.?$/i, () => ({ kws: ['KILLER'], ops: [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 1 }] })],
  [/^friendly (.+?) units['’] \[?melee attacks\]? have \[?lethal hits: non-monster\/vehicle\]?\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.abil', scope: 'melee', abil: 'LETHAL HITS', cond: { notKw: ['MONSTER', 'VEHICLE'] } }] })],
  [/^each time an? (\[[^\]]+\]) unit from your army \[?advances\]?, until the end of the turn, ranged weapons equipped by (\[[^\]]+\]) models from your army have the \[?assault\]? ability\.?['’]?$/i, m => ({ kws: KW(m[2]), ops: [{ k: 'atk.abil', scope: 'ranged', abil: 'ASSAULT' }] })],
  [/^this \[?detachment\]? has the \[?[A-Z ]+\]? tag and cannot be taken with another \[?[A-Z ]+\]? \[?detachment\]?\.?$/i, () => ({ kws: [], ops: [], meta: 'tag' })],
  [/^if a friendly (\[[^\]]+\]) unit made a \[?charge move\]? this turn, that unit['’]s melee attacks have \[?lethal hits: non-monster\/vehicle\]?\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.abil', scope: 'melee', abil: 'LETHAL HITS', cond: { notKw: ['MONSTER', 'VEHICLE'], fn: (g, att) => !!(att && g.tf(att).charged) } }] })],
  [/^each time an? ((?:\[[^\]]+\](?:,? or |,? and |, )?)+) model from your army makes an attack that targets an? (\[[^\]]+\]) unit containing (\d+) or more models, that attack has the \[?([A-Za-z][A-Za-z\- ]*?(?: \d)?)\]? ability\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.abil', scope: 'all', abil: m[4].toUpperCase(), cond: { kw: KW(m[2]), tgtMin: +m[3] } }] })],
  [/^when a friendly (\[[^\]]+\]) unit is selected to make an \[?advance move\]?, that unit can change \[?advance rolls?\]? to a 6\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'unit.flag', flag: 'advSix', val: true }] })],
  [/^friendly (.+?) (?:units|models) have \+(\d+)["”] m(?:ove)?\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'unit.moveBonus', n: +m[2] }] })],
  [/^friendly (.+?) (?:units|models) have \+1 to \[?advance rolls?\]? and \[?charge rolls?\]?\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'unit.flag', flag: 'advRollBonus', val: 1 }, { k: 'unit.chargeMod', n: 1 }] })],
  [/^friendly (.+?) (?:units|models) have(?: the)? (\d)\+ \[?(?:insv|invulnerable save)\]?\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'unit.inv', x: +m[2] }] })],
  [/^friendly (.+?) (?:units|models) have \[?feel no pain (\d)\+\]?\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'unit.fnp', x: +m[2], vs: 'all' }] })],
  [/^friendly (.+?) models can re-roll \[?hit rolls?\]? of 1\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1 }] })],
  [/^friendly (.+?) units['’]s? \[?(ranged|melee)\]? ?\[?attacks\]? that target a unit within (\d+)["”] can re-roll \[?(hit|wound) rolls?\]? of 1\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.rr', scope: m[2].toLowerCase(), what: m[4].toLowerCase(), v: 1, cond: { within: +m[3] } }] })],
  [/^friendly (.+?) units['’]s? \[?(ranged|melee)\]? ?\[?attacks\]? that target a unit within (\d+)["”] have \+1 to \[?(hit|wound) rolls?\]?\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.mod', scope: m[2].toLowerCase(), stat: 'to ' + m[4].toLowerCase(), n: 1, cond: { within: +m[3] } }] })],
  [/^friendly (.+?) units have \+(\d+)["”] m\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'unit.moveBonus', n: +m[2] }] })],
  [/^each time an? (\[[^\]]+\]) model from your army makes a ranged attack in a turn in which it \[?disembarked\]? from a \[?transport\]?, add 1 to the \[?wound roll\]?\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.mod', scope: 'ranged', stat: 'to wound', n: 1, self: { disembarked: true } }] })],
  [/^each time an? (.+?) (?:model|unit) from your army makes an attack that targets an? (\[[^\]]+\](?:(?: or|,) \[[^\]]+\])*) unit, that attack has the \[?([A-Za-z][A-Za-z\- ]*?(?: \d)?)\]? ability\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.abil', scope: 'all', abil: m[3].toUpperCase(), cond: { kw: KW(m[2]) } }] })],
  [/^friendly (.+?) units['’]s? (?:\[?(ranged|melee)\]? ?)?\[?attacks\]? have:? \[?([A-Za-z][A-Za-z\- ]*?(?: \d)?)\]?\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.abil', scope: (m[2] || 'all').toLowerCase(), abil: m[3].toUpperCase() }] })],
  [/^in your opponent['’]s shooting phase, when an enemy unit is selected to shoot, friendly (.+?)(?:,? and)? units(?: \(excluding \[?([A-Z ]+)\]? units\))? more than 12["”] from that enemy unit have stealth until that unit has shot\.?['’]?$/i, m => ({ kws: KW(m[1]), excl: m[2] ? [m[2].trim()] : [], ops: [{ k: 'unit.flag', flag: 'stealthFar', val: true }] })],   // v1.7
  [/^friendly (.+?)(?:,? and)? units(?: \(excluding \[?([A-Z ]+)\]? units\))? have \[?(Stealth|Deep Strike|Infiltrators|Lone Operative|Fights First)\]?\.?['’]?$/i, m => ({ kws: KW(m[1]), excl: m[2] ? [m[2].trim()] : [], ops: [{ k: 'unit.abil', abil: m[3].toUpperCase() }] })],
  [/^each time an? (.+?) model from your army makes an attack, add 1 to the \[?hit roll\]? if the target of that attack is below its \[?starting strength\]?, and add 1 to the \[?wound roll\]? as well if the target of that attack is \[?below half-strength\]?\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1, cond: { start: true } }, { k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, cond: { half: true } }] })],
  [/^each time an? (.+?) model from your army makes an attack, add 1 to the hit roll if that model['’]s unit is below its starting strength, and add 1 to the wound roll as well if that model['’]s unit is below half-strength\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1, self: 'start' }, { k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, self: 'half' }] })],
  [/^each time an? (.+?) model from your army makes an attack, re-roll a \[?hit roll\]? of 1 and, if the target of that attack is an? \[?([A-Z]+)\]? unit, re-roll a \[?wound roll\]? of 1 as well\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1 }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 1, cond: { kw: [m[2].toUpperCase()] } }] })],
  [/^friendly (.+?) units['’]s? attacks that target an? \[?([A-Z]+)\]? unit can re-roll \[?hit rolls?\]? of 1\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1, cond: { kw: [m[2].toUpperCase()] } }] })],
  [/^(?:boons of the brood \[\]\s*|root out heresy \[\]\s*)?(?:(ranged|melee) )?weapons equipped by ((?:\[[^\]]+\](?:,? and |, | )?)+) models from your army have the \[?([A-Za-z][A-Za-z\- ]*?(?: \d)?)\]? ability\.?$/i, m => ({ kws: KW(m[2]), ops: [{ k: 'atk.abil', scope: (m[1] || 'all').toLowerCase(), abil: m[3].toUpperCase() }] })],
  [/^(?:unstoppable momentum \[?[il\]]*\s*)?friendly (.+?) units can re-roll \[?charge rolls?\]?\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'unit.rrCharge' }] })],
  [/^(?:annihilation protocol \[\]\s*)?each time an? ((?:\[[^\]]+\](?: or | and |, )?)+) units? from your army \[?declares a charge\]?, you can re-roll the \[?charge roll\]?\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'unit.rrCharge' }] })],
  [/^(?:cold fervour \d+\s*)?add (\d) to the strength characteristic of weapons equipped by ((?:\[[^\]]+\](?: or | and |, )?)+) models from your army\.?$/i, m => ({ kws: KW(m[2]), ops: [{ k: 'atk.mod', scope: 'all', stat: 's', n: +m[1] }] })],
  [/^(?:knights of legend \[\d*\]\s*)?((?:\[[^\]]+\](?: or | and |, )?)+) models from your army have the \[?feel no pain (\d)\+\]? ability\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'unit.fnp', x: +m[2], vs: 'all' }] })],
  [/^(?:darkest artifice \[\]\s*)?attacks that target friendly ((?:\[[^\]]+\](?: or | and |\s*\/\s*|, )?)+) units with a s(?:trength)? greater than that unit['’]s t(?:oughness)? have -(\d) to \[?wound rolls\]?\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'def.mod', stat: 'to wound', n: -m[2], cond: 'S>T' }] })],
  [/^(?:fury from the d[ée]lve \[\]\s*)?((?:\[[^\]]+\](?: or | and |, )?)+) units from your army have the \[?(deep strike)\]? ability\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'unit.abil', abil: 'DEEP STRIKE' }] })],
  [/^(?:technosorcerous augmentations \S+\s*)?ranged weapons equipped by ((?:\[[^\]]+\](?: or | and |, )?)+) models from your army have the \[?(assault)\]? ability\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.abil', scope: 'ranged', abil: 'ASSAULT' }] })],
  [/^(?:da hunt is on \[\]\s*)?friendly ((?:\[[^\]]+\]\|?(?: or | and |\s*\/\s*|, )?)+) units['’] attacks that target an? \[?(monster|vehicle)\]? ?(?:\/|or) ?\[?(monster|vehicle)\]? unit have \+1 ap\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.mod', scope: 'all', stat: 'ap', n: 1, cond: { kw: [m[2].toUpperCase(), m[3].toUpperCase()] } }] })],
  [/^(?:superior craftsmanship \[\]\s*)?friendly ((?:\[[^\]]+\](?: or | and |, )?)+) units['’] ranged attacks have \+(\d+)["”] r\.?$/i, m => ({ kws: [KW(m[1]).join(' ')], ops: [{ k: 'wep.R', scope: 'ranged', n: +m[2] }] })],
  [/^(?:surprise assault \[\]\s*)?each time an? (\[[^\]]+\]) model from your army makes an attack, re-roll a \[?hit roll\]? of 1\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1 }] })],
  [/^(?:sagitaur spearhead \[\]\s*)?friendly (\[[^\]]+\]) units have \[?scouts (\d+)["”]?\]?\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'unit.abil', abil: 'SCOUTS ' + m[2] + '"' }] })],
  [/^(?:cyber-psalm programming \[\]\s*)?add (\d)["”] to the move characteristic of models in (\[[^\]]+\]) units from your army\.?$/i, m => ({ kws: KW(m[2]), ops: [{ k: 'unit.moveBonus', n: +m[1] }] })],
  [/^(?:killing blow \[\]\s*)?during the first, second and third \[?battle rounds?\]?, ranged weapons equipped by (\[[^\]]+\]) models from your army have the \[?(assault)\]? ability\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.abil', scope: 'ranged', abil: 'ASSAULT', rounds: [1, 3] }] })],
  [/^(?:patient hunter \[\]\s*)?during the third, fourth and fifth \[?battle rounds?\]?, ranged weapons equipped by (\[[^\]]+\]) models from your army have the \[?(sustained hits 1)\]? ability\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.abil', scope: 'ranged', abil: 'SUSTAINED HITS 1', rounds: [3, 5] }] })],
  [/^while an? (\[[^\]]+\]) unit from your army is below starting strength, each time a model in that unit makes an attack, re-roll a \[?hit roll\]? of 1\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1, self: 'start' }] })],
  [/^while an? (\[[^\]]+\]) unit from your army is \[?below half-strength\]?, each time a model in that unit makes an attack, re-roll a \[?hit roll\]? of 1 and re-roll a \[?wound roll\]? of 1\.?$/i, m => ({ kws: KW(m[1]), ops: [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1, self: 'half' }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 1, self: 'half' }] })],
];
function parseArmyRule(sentence) { let t = sentence.replace(/\s+/g, ' ').trim(); t = t.replace(/^.*?(?=Friendly |Each time )/, ''); for (const [re, f] of RULE_PATTERNS) { const m = re.exec(t); if (m) return f(m); } return null; }
function sentencesOf(text) { return String(text || '').replace(/\s+/g, ' ').split(/(?<=[.!?:])\s+(?=[A-Z\[•])|\s+(?=•\s)/).map(x => x.trim().replace(/^•\s*/, '')).filter(Boolean); }   // las viñetas («• …») son frases independientes
const LIT_SKIP = new Set(['CP', 'OC', 'AP', 'D3', 'D6', 'A', 'S', 'T', 'W', 'BS', 'WS', 'SV', 'DP', 'II']);
// Texto literal de Wahapedia: las palabras clave van en MAYÚSCULAS sin corchetes; los patrones esperan [KEYWORD]. También normaliza comillas de pulgadas.
function litNorm(t) {
  t = String(t).replace(/(\d)"/g, '$1”').replace(/(\d)″/g, '$1”');
  return t.replace(/(\[[^\]]*\])|\b([A-Z][A-Z0-9’'\-]*(?: [A-Z][A-Z0-9’'\-]*)*)\b/g, (m, br, up) => {
    if (br) return br; const w = up.split(' ');
    if (w.length === 1 && (LIT_SKIP.has(up) || up.length < 2 || /^D\d/.test(up))) return up;
    return '[' + up + ']'; });
}
// «ADEPTUS ASTARTES TERMINATOR» = varias palabras clave seguidas (ADEPTUS ASTARTES + TERMINATOR): se parte la frase en palabras clave que la unidad tenga
function kwPhrase(uk, phrase) { if (uk.has(phrase)) return true; const w = String(phrase).split(' ').filter(Boolean), memo = new Map(); const go = i => { if (i === w.length) return true; if (memo.has(i)) return memo.get(i); let ok = false; for (let j = i + 1; j <= w.length && !ok; j++) if (uk.has(w.slice(i, j).join(' ')) && go(j)) ok = true; memo.set(i, ok); return ok; }; return go(0); }
function addDataRule(name, ruleText) {
  ruleText = litNorm(ruleText);
  // el título de la regla va en su propio párrafo («Wrath of the Chapter\n\nFriendly …»): sin quitarlo se pegaba a la primera frase y no se reconocía
  { const m = /^([^\n.!?:•\[]{3,70})\n\s*\n([\s\S]+)$/.exec(ruleText.trim()); if (m && !/^(?:friendly|each|when|while|if|at|in|your|units?|models?)\b/i.test(m[1].trim())) ruleText = m[2]; }
  // título en la misma línea que la primera frase («Imperator Unleashed In a turn a friendly …»): 1-6 palabras en mayúscula inicial seguidas de un comienzo de frase conocido
  { const m = /^((?:[A-Z][\w’'\-]*(?: (?:of|the|and|to|for|in|a|on|from))? ){1,6}?)(?=(?:In a turn |When |While |If |Each |Friendly |At the |Ranged |Melee |Attacks |You can |Your |Units |Models |Once |After |Before |Keywords ))/.exec(ruleText.trim()); if (m && m[1].trim().split(' ').length <= 6 && !/^(?:Friendly|Each|When|While|If|At|In|Your|Units?|Models?)\b/.test(ruleText.trim())) ruleText = ruleText.trim().slice(m[1].length); }
  const parsed = [], pending = [];
  const sig = r => JSON.stringify([r.kws, r.ops.map(o => [o.k, o.what, o.scope, o.abil])]);
  let subj = null, lastAtk = null;   // sujeto de una lista «Friendly [X] units: / Have …» que continúa en las frases siguientes
  for (const s0 of sentencesOf(ruleText)) { let s = s0; const hd = /(Friendly (?:\[[^\]]+\](?:\s*\/\s*|,? and |, | )?)+ (?:units|models))(?: have)?:\s*(.*)$/i.exec(s);
    if (hd) { subj = hd[1]; s = hd[2] ? subj + ' ' + hd[2].replace(/^have\b/i, 'have') : ''; if (!s) continue; s = subj + ' ' + (/^(?:have|re-roll|can)\b/i.test(hd[2]) ? (/^re-roll/i.test(hd[2]) ? 'can ' : '') : 'have ') + hd[2]; }
    else if (subj && /^(?:have |re-roll |\d\+ \[|\[feel no pain)/i.test(s)) s = subj + ' ' + (/^re-roll/i.test(s) ? 'can ' : /^have/i.test(s) ? '' : 'have ') + s;
    else if (!/^(?:have |re-roll )/i.test(s)) subj = subj && /:$/.test(s0) ? subj : null;
    { const la = /(friendly (?:\[[^\]]+\]\s*)+models['’] attacks can):?/i.exec(s); if (la) lastAtk = la[1]; else if (lastAtk && /^re-roll /i.test(s)) s = lastAtk + ': ' + s; else if (!/^re-roll /i.test(s)) lastAtk = null; }
    const r = parseArmyRule(s.replace(/^.*?(?:Change to:|Add the following paragraph:)\s*[‘']/i, '')); if (r) { const i = parsed.findIndex(x => sig(x) === sig(r)); if (i < 0) parsed.push(r); } else if (!/^\[?restrictions?\]?:?$|^your army can include .{1,40} units, but it cannot include any .{1,40} units drawn from any .{0,8}other chapter/i.test(s.replace(/[\u2019\u2018]/g, "'").trim())) pending.push(s); }   // Restricciones de Capítulo: las comprueba muster.js (validateRoster)
  RULES[norm(name)] = {
    parsed, pending,
    install(game, p) {
      let effs = [];
      const refresh = () => {
        for (const e of effs) { e.undo.slice().reverse().forEach(f => f()); e.ended = true; } game.activeEffects = (game.activeEffects || []).filter(e => !e.ended); effs = [];
        for (const u of game.units.filter(x => x.owner === p && U.alive(x).length)) { const uk = U.unitKeywords(u);
          for (const r of parsed) if (r.kws.some(k => kwPhrase(uk, k)) && !(r.excl || []).some(k => uk.has(k))) { const eff = { ops: r.ops.map(o => ({ ...o })), target: u, player: p, stratagem: name, undo: [], duration: 'battle' }; game.activeEffects.push(eff); E.applyOps(game, eff); effs.push(eff); } }
      };
      game.on('startOfBattle', async () => refresh()); game.on('startOfTurn', async () => refresh());
    },
  };
}

// ---- helper: efecto temporal de destacamento sobre una unidad ----
const mkEff = (game, p, name, target, ops, duration = 'phase') => { const eff = { ctx: null, stratagem: name, player: p, target, round: game.round, turn: game.turn, phase: game.phase, ops: ops.map(o => ({ ...o })), duration, undo: [], source: 'detachment' }; (game.activeEffects ||= []).push(eff); E.applyOps(game, eff); return eff; };
const endEff = e => { e.undo.slice().reverse().forEach(f => f()); e.ended = true; };
// ---- Aspect Host / Path of the Warrior ----
RULES[norm('Aspect Host')] = {
  install(game, p) {
    const OPT = { 'Re-roll Hit rolls of 1': [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1 }], 'Re-roll Wound rolls of 1': [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 1 }] };
    const go = async (g, u, who) => { if (who !== p || u.owner !== p) return; const uk = U.unitKeywords(u); if (!(uk.has('ASPECT WARRIORS') || uk.has('AVATAR OF KHAINE'))) return;
      const names = Object.keys(OPT); const c = await g.ask('chooseAbilityOption', p, { unit: u, ability: 'Path of the Warrior', options: names }, () => names[0]); const n = names.includes(c) ? c : names[0];
      await g.notify(`Path of the Warrior: ${u.name} gana «${n}» hasta el final de la fase.`, p); mkEff(g, p, 'Path of the Warrior', u, OPT[n]); };
    game.on('unitSelectedToShoot', (g, u, who) => go(g, u, who)); game.on('unitSelectedToFight', (g, u, who) => go(g, u, who));
  },
};
// ---- Madcap Meks / Unpredictable Genius ----
RULES[norm('Madcap Meks')] = {
  install(game, p) {
    game.on('targetsSelected', async (g, u, targets, o) => {
      if (u.owner !== p || g.phase !== 'shooting' || !o || o.kind === 'fight' || targets.length !== 1) return; const uk = U.unitKeywords(u); if (!['BIG MEK', 'MEK GUNZ', 'MORKANAUT', 'WAZBOM BLASTAJET'].some(k => uk.has(k))) return;
      const t = targets[0]; await g.notify(`Unpredictable Genius: ${u.name} dirige todos sus ataques a distancia contra ${t.name}; vas a tirar 1D6 en la tabla (1 Dat’s Weird, 2-3 Hop Splat, 4 Seekerz, 5 Lifted, 6 Runtified).`, p);
      const r = g.dice.d6(); const effs = []; const tail = e => effs.push(e);
      if (r === 1) { await g.notify(`Unpredictable Genius: ${r} Dat’s Weird — ${t.name} tiene invulnerable 4+ hasta que ${u.name} haya disparado.`, p); tail(mkEff(g, p, 'Dat’s Weird', t, [{ k: 'unit.inv', x: 4 }])); }
      else if (r <= 3) { const near = g.units.filter(x => x.owner !== p && x !== t && x.location === 'battlefield' && U.alive(x).length && g.unitDist(t, x) <= 3 + 1e-9);
        if (near.length) { const c = await g.ask('selectEnemyUnit', p, { units: near, reason: 'Hop Splat' }, () => near[0]); const v = near.includes(c) ? c : near[0]; const n = g.dice.expr('D3'); await g.notify(`Unpredictable Genius: ${r} Hop Splat — ${v.name} sufre ${n} heridas mortales.`, p); require('./attack').mortalWounds(g.ctx(), v, n); await g.flushDestroyed(); } else await g.notify(`Unpredictable Genius: ${r} Hop Splat — no hay otra unidad enemiga a 3" del objetivo.`, p); }
      else if (r === 4) { await g.notify(`Unpredictable Genius: ${r} Seekerz — esos ataques tienen +1 a impactar.`, p); tail(mkEff(g, p, 'Seekerz', u, [{ k: 'atk.mod', scope: 'ranged', stat: 'to hit', n: 1 }])); }
      else if (r === 5) { await g.notify(`Unpredictable Genius: ${r} Lifted — ${t.name} tiene FLY y no puede tener el beneficio de cobertura hasta que ${u.name} haya disparado.`, p); tail(mkEff(g, p, 'Lifted', t, [{ k: 'unit.addKw', kw: 'FLY' }, { k: 'unit.flag', flag: 'noCover', val: true }])); }
      else { await g.notify(`Unpredictable Genius: ${r} Runtified — ${t.name} tiene −1 R hasta que ${u.name} haya disparado.`, p); tail(mkEff(g, p, 'Runtified', t, [{ k: 'unit.stat', stat: 'T', n: -1 }])); }
      if (effs.length) { const off = async (g2, s) => { if (s !== u) return; effs.forEach(endEff); g2.hooks.afterShooting = (g2.hooks.afterShooting || []).filter(f => f !== off); }; g.on('afterShooting', off); }
    });
  },
};

// ---- Skysplinter Assault / Rain Of Cruelty: al desembarcar un DRUKHARI, hasta final de turno ignores cover (a distancia) y lance (melee) ----
RULES[norm('Skysplinter Assault')] = {
  install(game, p) {
    game.on('unitDisembarked', async (g, u, who) => { if (u.owner !== p || !U.unitKeywords(u).has('DRUKHARI')) return;
      await g.notify(`Rain Of Cruelty: ${u.name} desembarca; hasta el final del turno sus armas a distancia tienen [IGNORES COVER] y las cuerpo a cuerpo [LANCE].`, p);
      mkEff(g, p, 'Rain Of Cruelty', u, [{ k: 'atk.abil', scope: 'ranged', abil: 'IGNORES COVER' }, { k: 'atk.abil', scope: 'melee', abil: 'LANCE' }], 'turn'); });
  },
};
// ---- Banishers / Channelled Force: al ser elegida para luchar, una unidad GREY KNIGHTS puede hacer un test de Liderazgo; si lo supera elige una regla ----
RULES[norm('Banishers')] = {
  install(game, p) {
    game.on('unitSelectedToFight', async (g, u, who) => { if (u.owner !== p || !U.unitKeywords(u).has('GREY KNIGHTS')) return;
      const yes = await g.ask('useOncePerBattle', p, { unit: u, ability: 'Channelled Force', text: 'Test de Liderazgo: si lo superas, elige Sustained Hits 1 o Lethal Hits para las armas melee [PSYCHIC] hasta el final de la fase.' }, () => true); if (!yes) return;
      const lds = U.alive(u).map(m => m.prof.Ld).filter(x => x != null); const roll = g.dice.twoD6(); const ok = lds.some(l => roll >= l);
      await g.notify(`Channelled Force: test de Liderazgo de ${u.name}: ${roll} → ${ok ? 'superado' : 'fallado'}.`, p); if (!ok) return;
      const names = ['Sustained Hits 1', 'Lethal Hits']; const c = await g.ask('chooseAbilityOption', p, { unit: u, ability: 'Channelled Force', options: names }, () => names[0]); const n = names.includes(c) ? c : names[0];
      await g.notify(`Channelled Force: las armas melee [PSYCHIC] de ${u.name} ganan [${n.toUpperCase()}] hasta el final de la fase.`, p);
      mkEff(g, p, 'Channelled Force', u, [{ k: 'atk.abil', scope: 'melee', abil: n.toUpperCase(), cond: { wAbil: 'PSYCHIC' } }]); });
  },
};

const bsize = g => String(g.battleSize || (g.scenario && g.scenario.battleSize) || 'STRIKE FORCE').toUpperCase();
// ---- Data-Psalm Conclave / Benedictions Of The Omnissiah ----
RULES[norm('Data-Psalm Conclave')] = {
  install(game, p) {
    const isCM = u => U.unitKeywords(u).has('CULT MECHANICUS');
    game.on('startOfRound', async g => { if (g.round !== 1) return; const names = ['Panegyric Procession', 'Citation in Savagery'];
      const c = await g.ask('chooseAbilityOption', p, { ability: 'Benedictions Of The Omnissiah', options: names }, () => names[0]); const n = names.includes(c) ? c : names[0]; g.players[p].benediction = n;
      await g.notify(`Benedictions Of The Omnissiah: ${n} estará activa para tus unidades CULT MECHANICUS hasta el final de la batalla.`, p);
      if (n === 'Panegyric Procession') for (const u of g.units.filter(x => x.owner === p && isCM(x))) mkEff(g, p, n, u, [{ k: 'atk.mod', scope: 'ranged', stat: 'ap', n: 1, cond: { halfRange: true } }], 'battle'); });
    game.on('unitSelectedToFight', async (g, u) => { if (u.owner !== p || g.players[p].benediction !== 'Citation in Savagery' || !isCM(u) || !g.tf(u).charged) return;
      await g.notify(`Citation in Savagery: ${u.name} cargó este turno; hasta el final de la fase sus armas cuerpo a cuerpo tienen +1 Fuerza y +1 Ataques.`, p);
      mkEff(g, p, 'Citation in Savagery', u, [{ k: 'atk.mod', scope: 'melee', stat: 's', n: 1 }, { k: 'wep.A', scope: 'melee', n: 1 }]); });
  },
};
// ---- Siege Regiment / Artillery Support ----
RULES[norm('Siege Regiment')] = {
  install(game, p) {
    const MAX = { INCURSION: 2, 'STRIKE FORCE': 3, ONSLAUGHT: 4 };
    game.on('startOfRound', async g => {
      const names = ['Creeping Barrage', 'Incendiary Bombardment', 'Smoke Shells']; const c = await g.ask('chooseAbilityOption', p, { ability: 'Artillery Support', options: names }, () => names[0]); const n = names.includes(c) ? c : names[0]; const max = MAX[bsize(g)] || 3;
      await g.notify(`Artillery Support: eliges ${n} para esta ronda de batalla (máx. ${max} unidades).`, p);
      const mine = g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length);
      const far = g.units.filter(x => x.owner !== p && x.location === 'battlefield' && U.alive(x).length && mine.every(m => g.unitDist(m, x) > 12 + 1e-9));
      if (n === 'Creeping Barrage') { let k = 0; for (const t of far) { if (k >= max) break; const r = g.dice.d6(); await g.notify(`Creeping Barrage: ${t.name} (más de 12" de tus unidades): dado ${r} (necesita 5+).`, p); if (r >= 5) { k++; mkEff(g, p, 'Creeping Barrage', t, [{ k: 'unit.stat', stat: 'M', n: -2 }, { k: 'unit.chargeMod', n: -2 }], 'round'); await g.notify(`Creeping Barrage: ${t.name} queda shaken hasta el final de la ronda (−2" Move, −2 a las cargas).`, p); } } }
      else if (n === 'Incendiary Bombardment') { const pool = far.slice(); const ch = []; while (pool.length && ch.length < max) { const q = await g.ask('selectEnemyUnit', p, { units: pool, reason: 'Incendiary Bombardment' }, () => pool[0]); const t = pool.includes(q) ? q : pool[0]; pool.splice(pool.indexOf(t), 1); ch.push(t); }
        for (const t of ch) { await g.notify(`Incendiary Bombardment: ${t.name} queda scattered hasta el final de la ronda (sin Benefit of Cover).`, p); mkEff(g, p, 'Incendiary Bombardment', t, [{ k: 'unit.flag', flag: 'noCover', val: true }], 'round'); } }
      else { const pool = mine.slice(); const ch = []; while (pool.length && ch.length < max) { const q = await g.ask('selectFriendlyUnit', p, { units: pool, reason: 'Smoke Shells' }, () => pool[0]); const t = pool.includes(q) ? q : pool[0]; pool.splice(pool.indexOf(t), 1); ch.push(t); }
        for (const t of ch) { await g.notify(`Smoke Shells: ${t.name} tiene Stealth hasta el final de la ronda.`, p); mkEff(g, p, 'Smoke Shells', t, [{ k: 'unit.abil', abil: 'STEALTH' }], 'round'); } }
    });
  },
};

// ---- Spectacle of Spite / Combat Drugs ----
RULES[norm('Spectacle of Spite')] = {
  install(game, p) {
    const DRUGS = [null,
      { n: 'Adrenalight', ops: [{ k: 'wep.A', scope: 'melee', n: 1 }] }, { n: 'Hypex', ops: [{ k: 'unit.stat', stat: 'M', n: 2 }] },
      { n: 'Serpentin', ops: [{ k: 'atk.mod', scope: 'melee', stat: 'ws', n: 1 }] }, { n: 'Painbringer', ops: [{ k: 'unit.stat', stat: 'T', n: 1 }] },
      { n: 'Grave Lotus', ops: [{ k: 'atk.mod', scope: 'melee', stat: 's', n: 1 }] }, { n: 'Splintermind', ops: [{ k: 'unit.stat', stat: 'Ld', n: -1 }, { k: 'atk.mod', scope: 'ranged', stat: 'bs', n: 1 }] }];
    const st = game.players[p].drugs = { used: new Set(), effs: [] };
    game.on('startOfCommand', async (g, who) => { if (who !== p) return;
      for (const e of st.effs) endEff(e); st.effs = []; g.activeEffects = (g.activeEffects || []).filter(e => !e.ended);
      const avail = DRUGS.slice(1).filter(d => !st.used.has(d.n)).map(d => d.n); const opts = avail.concat(['Aleatorio (2D6)']);
      const c = await g.ask('chooseAbilityOption', p, { ability: 'Combat Drugs', options: opts }, () => opts[opts.length - 1]); const ch = opts.includes(c) ? c : opts[opts.length - 1];
      let picked = [];
      if (ch === 'Aleatorio (2D6)') { await g.notify('Combat Drugs: vas a tirar 2D6 (un dado por Combat Drug); si repites una ya activa no tiene efecto adicional.', p); for (let i = 0; i < 2; i++) { const r = g.dice.d6(); const d = DRUGS[r]; await g.notify(`Combat Drugs: dado ${r} → ${d.n}.`, p); if (!picked.includes(d)) picked.push(d); } }
      else { const d = DRUGS.find(x => x && x.n === ch); st.used.add(d.n); picked = [d]; }
      await g.notify(`Combat Drugs activas hasta tu próxima fase de Mando: ${picked.map(d => d.n).join(', ')}.`, p);
      for (const u of g.units.filter(x => x.owner === p && U.alive(x).length && U.unitKeywords(x).has('WYCH CULT'))) for (const d of picked) st.effs.push(mkEff(g, p, d.n, u, d.ops, 'battle'));
    });
  },
};

// ---- Rad-Zone Corps: Rad-bombardment / Fallout ----
RULES[norm('Rad-Zone Corps')] = {
  install(game, p) {
    const opp = 1 - p; const A = require('./attack');
    const inZone = g => g.units.filter(f => f.owner === opp && f.location === 'battlefield' && U.alive(f).length && g.unitWithin && g.unitWithin(U.alive(f), g.areaPred('zone', opp)));
    game.on('startOfRound', async g => { if (g.round !== 1) return;
      const foes = inZone(g); if (!foes.length) return;
      for (const t of foes) {
        await g.notify(`Rad-bombardment: ${t.name} está en tu zona de despliegue; el rival decide si se resguarda o aguanta.`, p);
        const c = await g.ask('chooseAbilityOption', opp, { ability: 'Rad-bombardment: ' + t.name, options: ['Aguantar (Stand firm)', 'Resguardarse (Take cover)'] }, () => 'Aguantar (Stand firm)');
        const cover = /Resguardarse/.test(c);
        if (cover) { t.battleShocked = true; await g.notify(`${t.name} se resguarda: queda Battle-shocked. Se necesita 5+ para D3 heridas mortales.`, p); }
        else await g.notify(`${t.name} aguanta. Se necesita 3+ para D3 heridas mortales.`, p);
        const r = g.dice.d6(); const need = cover ? 5 : 3; await g.notify(`Rad-bombardment sobre ${t.name}: ${r} (necesita ${need}+).`, p);
        if (r >= need) { const n = g.dice.expr('D3'); await g.notify(`${t.name} sufre ${n} heridas mortales.`, p); A.mortalWounds(g.ctx(), t, n); }
      }
    });
    game.on('startOfCommand', async (g, who) => { if (who !== p || g.round < 2 || g.round > 5) return;
      for (const t of inZone(g)) {
        const r = g.dice.d6(); await g.notify(`Fallout sobre ${t.name}: ${r} (necesita 3+).`, p); if (r < 3) continue;
        await g.notify(`${t.name} sufre 1 herida mortal y debe hacer un test de Battle-shock.`, p); A.mortalWounds(g.ctx(), t, 1);
        if (!U.alive(t).length) continue;
        const bs = U.battleShockRoll(t, g.dice); await g.notify(`${t.name}: test de Battle-shock ${bs.roll} → ${bs.success ? 'superado' : 'fallado'}.`, p); if (!bs.success) { t.battleShocked = true; await g.trigger('battleShockFailed', t); }
      }
    });
  },
};

// ---- Gate Warden Lance: Dauntless Defenders (fundaciones y línea defensiva) ----
RULES[norm('Gate Warden Lance')] = {
  install(game, p) {
    const FR = 20 / 25.4;   // marcador circular de 40 mm
    const st = game.players[p].foundations = { objs: null };
    const onLine = m => { if (!st.objs) return false; const [a, b] = st.objs; const dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy; let t = L2 ? ((m.x - a.x) * dx + (m.y - a.y) * dy) / L2 : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(m.x - (a.x + t * dx), m.y - (a.y + t * dy)) <= (m.r || 0) + FR + 1e-9; };
    st.unitOnLine = u => U.alive(u).some(onLine);
    game.on('startOfRound', async g => { if (g.round !== 1) return; const all = g.scenario.objectives || []; if (all.length < 2) return;
      const a = await g.ask('selectObjective', p, { options: all, reason: 'Dauntless Defenders: primera fundación' }, () => all[0]); const A = all.includes(a) ? a : all[0];
      const rest = all.filter(o => o !== A); const b = await g.ask('selectObjective', p, { options: rest, reason: 'Dauntless Defenders: segunda fundación' }, () => rest[0]); const B = rest.includes(b) ? b : rest[0];
      st.objs = [A, B]; await g.notify(`Dauntless Defenders: tus fundaciones están en ${A.id ?? 'objetivo'} y ${B.id ?? 'objetivo'}; las unidades IMPERIAL KNIGHTS sobre la línea defensiva ganan Against the Horde.`, p); });
    const go = async (g, u, who) => { if (who !== p || u.owner !== p || !st.objs) return; if (!U.unitKeywords(u).has('IMPERIAL KNIGHTS') || !st.unitOnLine(u)) return;
      await g.notify(`${u.name} está en tu línea defensiva: Against the Horde (puedes ignorar modificadores a la tirada de impactar; armas con SUSTAINED HITS 1).`, p);
      mkEff(g, p, 'Against the Horde', u, [{ k: 'atk.ignoreMods', scope: 'all', hit: true }, { k: 'atk.abil', scope: 'all', abil: 'SUSTAINED HITS 1' }], 'phase'); };
    game.on('unitSelectedToShoot', go); game.on('unitSelectedToFight', go);
  },
};

// ---- Warpbane Task Force (Hallowed Ground) / Canoptek Court (Power Matrix): zona + re-roll de impactos ----
function areaRule(name, kws, auraKw) {
  RULES[norm(name)] = {
    install(game, p) {
      const opp = 1 - p; const G = require('./geom'); const st = game.players[p].areaFx = { nml: false, oppZone: false };
      const objsIn = pred => (game.scenario.objectives || []).filter(o => pred(o.y, o.x));
      const half = pred => { const os = objsIn(pred); return os.length > 0 && os.filter(o => o.controller === p).length * 2 >= os.length; };
      const nmlPred = (x, y) => !game.areaPred('zone', p)(x, y) && !game.areaPred('zone', opp)(x, y);
      const refresh = async g => { if (!g.areaPred) return; st.nml = half(nmlPred); st.oppZone = half(g.areaPred('zone', opp));
        if (st.nml || st.oppZone) await g.notify(`${name}: hasta el final de la fase ${[st.nml ? 'la tierra de nadie' : null, st.oppZone ? 'la zona de despliegue rival' : null].filter(Boolean).join(' y ')} cuenta${st.nml && st.oppZone ? 'n' : ''} dentro de tu área.`, p); };
      for (const ev of ['startOfCommand', 'startOfMovement', 'startOfShooting', 'startOfCharge', 'startOfFight']) game.on(ev, async g => refresh(g));
      game.on('endOfPhase', async () => { st.nml = false; st.oppZone = false; });
      const pur = g => g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && auraKw && U.unitKeywords(x).has(auraKw));
      const inRegion = (g, x, y) => { const px = y, py = x; if (g.areaPred('zone', p)(px, py)) return true; if (st.nml && nmlPred(px, py)) return true; if (st.oppZone && g.areaPred('zone', opp)(px, py)) return true;
        return pur(g).some(u => U.alive(u).some(m => Math.hypot(m.x - x, m.y - y) <= m.r + 6 + 1e-9)); };
      const wholly = (g, u) => !!g.areaPred && U.alive(u).length > 0 && U.alive(u).every(m => { const pts = [[m.x, m.y]]; for (let a = 0; a < 8; a++) pts.push([m.x + m.r * Math.cos(a * Math.PI / 4), m.y + m.r * Math.sin(a * Math.PI / 4)]); return pts.every(([x, y]) => inRegion(g, x, y)); });
      game.players[p].areaWholly = u => wholly(game, u);
      game.players[p].areaWhollyM = m => !!game.areaPred && [[m.x, m.y], ...Array.from({ length: 8 }, (_, a) => [m.x + m.r * Math.cos(a * Math.PI / 4), m.y + m.r * Math.sin(a * Math.PI / 4)])].every(([x, y]) => inRegion(game, x, y));
      game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p)) { const uk = U.unitKeywords(u); if (!kws.some(k => uk.has(k))) continue;
        mkEff(g, p, name, u, [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1 }, { k: 'atk.rr', scope: 'all', what: 'hit', v: 'all', cond: { fn: (gg, a) => (auraKw && U.unitKeywords(a).has(auraKw)) || wholly(gg, a) } }], 'battle'); } });
    },
  };
}
areaRule('Warpbane Task Force', ['GREY KNIGHTS'], 'PURIFIER SQUAD');
areaRule('Canoptek Court', ['CRYPTEK', 'CANOPTEK'], null);

// ---- Solar Spearhead: Auric Armour / Moritoi Ancients ----
RULES[norm('Solar Spearhead')] = {
  install(game, p) {
    const veh = u => { const k = U.unitKeywords(u); return k.has('ADEPTUS CUSTODES') && k.has('VEHICLE'); };
    game.on('startOfBattle', async g => {
      for (const u of g.units.filter(x => x.owner === p)) { const k = U.unitKeywords(u);
        if (veh(u)) mkEff(g, p, 'Auric Armour', u, [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1, cond: { start: true } }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 1, cond: { half: true } }], 'battle');
        if (k.has('ADEPTUS CUSTODES') && k.has('WALKER')) mkEff(g, p, 'Moritoi Ancients', u, [{ k: 'unit.stat', stat: 'M', n: 2 }, { k: 'unit.flag', flag: 'advRollBonus', val: 1 }, { k: 'unit.chargeMod', n: 1 }], 'battle'); }
    });
    // OC +2 mientras la unidad está a Starting Strength (no AIRCRAFT ni Battle-shocked); se reevalúa al inicio y al final de cada fase
    const oc = new Map();
    const refresh = async g => { for (const u of g.units.filter(x => x.owner === p && veh(x))) { const want = u.location === 'battlefield' && U.alive(u).length > 0 && !U.unitHas(u, 'AIRCRAFT') && !u.battleShocked && !U.strengthState(u).belowStart;
      const cur = oc.get(u); if (want && !cur) oc.set(u, mkEff(g, p, 'Auric Armour (OC)', u, [{ k: 'unit.stat', stat: 'OC', n: 2 }], 'battle')); else if (!want && cur) { endEff(cur); oc.delete(u); } } };
    for (const ev of ['startOfCommand', 'startOfMovement', 'startOfShooting', 'startOfCharge', 'startOfFight', 'endOfPhase', 'battleShockFailed']) game.on(ev, async g => refresh(g));
  },
};

// ---- Questor Forgepact: Cogbound Alliance (Assisted Targeting / Sacristan Pledge) ----
RULES[norm('Questor Forgepact')] = {
  install(game, p) {
    const G = require('./geom');
    const nearIK = (g, a) => g.units.some(k => k !== a && k.owner === p && k.location === 'battlefield' && U.alive(k).length && U.unitKeywords(k).has('IMPERIAL KNIGHTS') && U.alive(k).some(km => U.alive(a).some(am => G.hdist(km, am) <= 6 + 1e-9)));
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && U.unitKeywords(x).has('ADEPTUS MECHANICUS')))
      mkEff(g, p, 'Assisted Targeting', u, [{ k: 'atk.mod', scope: 'ranged', stat: 'bs', n: 1, cond: { fn: (gg, a) => nearIK(gg, a) } }, { k: 'atk.abil', scope: 'ranged', abil: 'HEAVY', cond: { fn: (gg, a) => nearIK(gg, a) } }], 'battle'); });
    // Sacristan Pledge: en tu fase de Mando cada TECH-PRIEST puede curar D3 heridas a un IMPERIAL KNIGHTS a 3" que no haya sido elegido en esta fase
    game.on('startOfCommand', async (g, who) => { if (who !== p) return; const picked = new Set();
      for (const tp of g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length)) for (const tm of U.alive(tp).filter(m => U.modelKw(m).includes('TECH-PRIEST') || U.unitKeywords(tp).has('TECH-PRIEST'))) {
        const cands = []; for (const k of g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.unitKeywords(x).has('IMPERIAL KNIGHTS'))) for (const km of U.alive(k)) if (!picked.has(km) && km.wounds < km.prof.W && G.hdist(tm, km) <= 3 + 1e-9) cands.push({ k, km }); if (!cands.length) continue;
        const c = await g.ask('selectModel', p, { group: { models: cands.map(x => x.km) }, reason: 'Sacristan Pledge' }, () => cands[0].km); const tgt = cands.find(x => x.km === c) || cands[0];
        const n = g.dice.expr('D3'); await g.notify(`Sacristan Pledge: ${tgt.k.name} recupera hasta ${n} heridas perdidas.`, p); tgt.km.wounds = Math.min(tgt.km.prof.W, tgt.km.wounds + n); picked.add(tgt.km); }
    });
  },
};

// ---- Armoured Infantry: Squadron Command / On My Signal ----
RULES[norm('Armoured Infantry')] = {
  install(game, p) {
    game.players[p].orderExt = { kws: ['SQUADRON'], orders: ['On My Signal'] };
    const G = require('./geom');
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p)) { const k = U.unitKeywords(u); if (!(k.has('ASTRA MILITARUM') && k.has('SQUADRON')) || k.has('ARTILLERY') || U.alive(u).some(m => (m.prof.W || 0) >= 13)) continue; mkEff(g, p, 'Armoured Skirmisher', u, [{ k: 'unit.addKw', kw: 'ARMOURED SKIRMISHER' }], 'battle'); } });
    game.on('unitMoved', async (g, e, type) => { if (e.owner === p || !['normal', 'advance'].includes(type)) return;
      for (const u of g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && x.flags.onMySignal && x.flags.signalTurn !== g.turn && U.alive(x).some(m => U.alive(e).some(em => G.hdist(m, em) <= 8 + 1e-9)))) {
        const yes = await g.ask('useOnMySignal', p, { unit: u, enemy: e }, () => false); if (!yes) continue; u.flags.signalTurn = g.turn;
        await require('./effects').applyAsync(g, { ctx: null, stratagem: 'On My Signal', player: p, target: u, round: g.round, turn: g.turn, phase: g.phase, ops: [{ k: 'move', type: 'normal', dist: 'D6' }], duration: 'turn', undo: [], selected: null }); } });
  },
};

// ---- Windrider Host: Ride the Wind ----
RULES[norm('Windrider Host')] = {
  install(game, p) {
    const isW = u => { const k = U.unitKeywords(u); return k.has('ASURYANI MOUNTED') || k.has('VYPER') || (k.has('ASURYANI') && k.has('MOUNTED')); };
    // «treat the current battle round number as being one higher» al colocar estas unidades desde Reservas
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && isW(x))) { u.flags.roundPlus1 = true; if (!U.unitKeywords(u).has('WINDRIDERS')) continue; } });
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && U.unitKeywords(x).has('WINDRIDERS'))) mkEff(g, p, 'Ride the Wind', u, [{ k: 'unit.addKw', kw: 'BATTLELINE' }], 'battle'); });
    // fin del turno del rival: hasta N unidades (según tamaño de batalla) fuera de Engagement Range vuelven a Strategic Reserves
    game.on('endOfTurn', async (g, who) => { if (who === p) return; const max = { INCURSION: 1, 'STRIKE FORCE': 2, ONSLAUGHT: 3 }[bsize(g)] || 2; const chosen = [];
      for (let i = 0; i < max; i++) { const opts = g.units.filter(u => u.owner === p && u.location === 'battlefield' && U.alive(u).length && !u.embarkedIn && isW(u) && !chosen.includes(u) && !g.engagedWith(u).length); if (!opts.length) break;
        const c = await g.ask('selectGateUnit', p, { options: opts, left: max - i, reason: 'Ride the Wind' }, () => null); if (!c || !opts.includes(c)) break; chosen.push(c); }
      for (const u of chosen) { u.location = 'reserves'; U.alive(u).forEach(m => { m.onBattlefield = false; }); }
      if (chosen.length) await g.notify(`Ride the Wind: ${chosen.map(u => u.name).join(', ')} pasan a Strategic Reserves.`, p); });
  },
};

// ---- Subterranean Assault: Surprise Assault / Tunnel Markers ----
RULES[norm('Subterranean Assault')] = {
  install(game, p) {
    const G = require('./geom'); const st = game.players[p].tunnels = [];
    const enemies = g => g.units.filter(e => e.owner !== p && e.location === 'battlefield' && U.alive(e).length);
    // Each time a TYRANIDS model makes an attack, re-roll a Hit roll of 1
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p)) { const k = U.unitKeywords(u);
      if (k.has('TYRANIDS')) mkEff(g, p, 'Surprise Assault', u, [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1 }], 'battle');
      if (k.has('MAWLOC') || k.has('TRYGON')) mkEff(g, p, 'Subterranean Assault', u, [{ k: 'unit.addKw', kw: 'BURROWER' }], 'battle'); } });
    // marcador de túnel al colocar un BURROWER desde Reservas: a 1" o menos de la unidad y a más de 3" horizontales de todos los enemigos
    game.on('unitSetUp', async (g, u, who) => { if (who !== p || u.owner !== p || !U.unitKeywords(u).has('BURROWER') || u.flags.tunnelPlaced === g.turn + ':' + g.round) return; u.flags.tunnelPlaced = g.turn + ':' + g.round;
      const okPt = (x, y) => U.alive(u).some(m => G.hdist(m, { x, y, r: 0 }) <= 1 + 1e-9) && enemies(g).every(e => U.alive(e).every(m => G.hdist(m, { x, y, r: 0 }) > 3 + 1e-9));
      let pt = await g.ask('placeTunnelMarker', p, { unit: u }, () => null);
      if (!pt || !okPt(pt.x, pt.y)) { pt = null; for (const m of U.alive(u)) { for (let a = 0; a < 16 && !pt; a++) { const x = m.x + (m.r + 0.5) * Math.cos(a * Math.PI / 8), y = m.y + (m.r + 0.5) * Math.sin(a * Math.PI / 8); if (okPt(x, y)) pt = { x, y }; } if (pt) break; } }
      if (pt) { st.push({ x: pt.x, y: pt.y }); await g.notify(`Tunnel Marker colocado (${st.length} en el campo).`, p); } else await g.notify('No hay hueco válido para el Tunnel Marker (a 1" de la unidad y a más de 3" de enemigos).', p); });
    // llegada desde Reservas a ≤9" de un Tunnel Marker (entero) y a más de 6" horizontales de los enemigos
    game.on('beforeIngress', async (g, u, who, opts) => { if (who !== p || !st.length || !U.unitKeywords(u).has('BURROWER') || !opts || opts.each) return;
      const use = await g.ask('useTunnelIngress', p, { unit: u, markers: st.length }, () => false); if (!use) return;
      opts.each = m => { if (!st.some(t => G.hdist(m, { x: t.x, y: t.y, r: 0 }) + m.r * 2 <= 9 + 1e-9 || Math.hypot(m.x - t.x, m.y - t.y) + m.r <= 9 + 1e-9)) return 'Debe quedar entera a 9" o menos de un Tunnel Marker'; if (enemies(g).some(e => U.alive(e).some(o => G.hdist(m, o) <= 6 + 1e-9))) return 'Debe quedar a más de 6" de todos los enemigos'; return null; }; });
    // un modelo enemigo (no AIRCRAFT) que termina cualquier movimiento a ≤3" de un marcador lo elimina
    const sweep = async (g, e) => { if (e.owner === p || U.unitHas(e, 'AIRCRAFT')) return; for (let i = st.length - 1; i >= 0; i--) { const t = st[i]; if (U.alive(e).some(m => G.hdist(m, { x: t.x, y: t.y, r: 0 }) <= 3 + 1e-9)) { st.splice(i, 1); await g.notify('Un Tunnel Marker es eliminado por un enemigo a 3" o menos.', p); } } };
    game.on('unitMoved', async (g, e) => sweep(g, e)); game.on('chargeMoveEnded', async (g, e) => sweep(g, e)); game.on('unitSetUp', async (g, e) => sweep(g, e));
  },
};

// ---- Imperialis Fleet: At All Costs ----
RULES[norm('Imperialis Fleet')] = {
  install(game, p) {
    const st = { effs: [], obj: null }; const T = require('./terrain');
    const clear = () => { for (const e of st.effs) endEff(e); st.effs = []; st.obj = null; };
    const aoi = g => g.units.filter(u => u.owner === p && u.location === 'battlefield' && U.alive(u).length && U.unitKeywords(u).has('AGENTS OF THE IMPERIUM'));
    const refresh = async g => { if (!st.obj) return; for (const u of aoi(g)) { if (st.effs.some(e => e.target === u)) continue; if (!U.alive(u).some(m => T.inRange(m, st.obj, g.scenario))) continue;
      st.effs.push(mkEff(g, p, 'Acquire At All Costs', u, [{ k: 'unit.stat', stat: 'Ld', n: -1 }, { k: 'unit.stat', stat: 'OC', n: 1 }, { k: 'unit.inv', x: 5 }], 'battle')); } };
    game.on('startOfCommand', async (g, who) => { if (who === p) { clear();
        const opts = ['Eliminate At All Costs', 'Acquire At All Costs', '(ninguna)']; const c = await g.ask('chooseAbilityOption', p, { ability: 'At All Costs', options: opts }, () => opts[0]);
        if (c === 'Eliminate At All Costs') { const foes = g.units.filter(e => e.owner !== p && e.location === 'battlefield' && U.alive(e).length); if (foes.length) { const t0 = await g.ask('selectEnemyUnit', p, { units: foes, reason: 'Eliminate At All Costs' }, () => foes[0]); const t = foes.includes(t0) ? t0 : foes[0];
          await g.notify(`Eliminate At All Costs: ${t.name}. Hasta tu próxima fase de Mando, los modelos AGENTS OF THE IMPERIUM suman 1 a la tirada de impactar contra esa unidad.`, p);
          for (const u of aoi(g)) { const e = mkEff(g, p, 'Eliminate At All Costs', u, [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1, onlySel: true }], 'battle'); e.selected = t; st.effs.push(e); } } }
        else if (c === 'Acquire At All Costs') { const all = g.scenario.objectives || []; if (all.length) { const o0 = await g.ask('selectObjective', p, { options: all, reason: 'Acquire At All Costs' }, () => all[0]); st.obj = all.includes(o0) ? o0 : all[0]; await g.notify('Acquire At All Costs: las unidades AGENTS OF THE IMPERIUM al alcance de ese objetivo mejoran Liderazgo y Control de Objetivo en 1 y tienen salvación invulnerable 5+.', p); await refresh(g); } } }
    });
    for (const ev of ['startOfMovement', 'startOfShooting', 'startOfCharge', 'startOfFight', 'endOfPhase']) game.on(ev, async g => refresh(g));
  },
};
// ---- Obeisance Phalanx: Worthy Foes ----
RULES[norm('Obeisance Phalanx')] = {
  install(game, p) {
    let effs = [];
    game.on('startOfCommand', async (g, who) => { if (who !== p) return; for (const e of effs) endEff(e); effs = [];
      const foes = g.units.filter(e => e.owner !== p && e.location === 'battlefield' && U.alive(e).length); if (!foes.length) return;
      const t0 = await g.ask('selectEnemyUnit', p, { units: foes, reason: 'Worthy Foes' }, () => foes[0]); const t = foes.includes(t0) ? t0 : foes[0];
      await g.notify(`Worthy Foes: ${t.name}. Hasta tu próxima fase de Mando tus NOBLE, LYCHGUARD y TRIARCH suman 1 a la tirada de herir contra esa unidad.`, p);
      for (const u of g.units.filter(x => x.owner === p)) { const k = U.unitKeywords(u); if (!(k.has('NOBLE') || k.has('LYCHGUARD') || k.has('TRIARCH'))) continue; const e = mkEff(g, p, 'Worthy Foes', u, [{ k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, onlySel: true }], 'battle'); e.selected = t; effs.push(e); } });
  },
};

// ---- Brood Brother Auxilia: Integrated Tactics (overlapping fire) ----
RULES[norm('Brood Brother Auxilia')] = {
  install(game, p) {
    const G = require('./geom'), T = require('./terrain'); let live = [];
    game.on('unitSelectedToShoot', async (g, u, who) => { if (who !== p || u.owner !== p || !U.unitKeywords(u).has('ASTRA MILITARUM')) return;
      const foes = g.units.filter(e => e.owner !== p && e.location === 'battlefield' && U.alive(e).length && U.alive(e).some(em => U.alive(u).some(m => G.hdist(m, em) <= 18 + 1e-9 && (!g.env || T.visible(m, em, g.env())))));
      if (!foes.length) return; const c = await g.ask('selectEnemyUnit', p, { units: foes, reason: 'Integrated Tactics (opcional)', optional: true }, () => null); if (!c || !foes.includes(c)) return;
      u.flags.shootOnly = c; await g.notify(`Integrated Tactics: ${u.name} solo puede disparar a ${c.name}, que queda atrapada en fuego cruzado (los GENESTEALER CULTS suman 1 a impactar con ataques a distancia).`, p);
      for (const gu of g.units.filter(x => x.owner === p && U.unitKeywords(x).has('GENESTEALER CULTS'))) { const e = mkEff(g, p, 'Overlapping Fire', gu, [{ k: 'atk.mod', scope: 'ranged', stat: 'to hit', n: 1, onlySel: true }], 'phase'); e.selected = c; live.push(e); } });
    game.on('endOfPhase', async g => { for (const e of live) endEff(e); live = []; for (const u of g.units) if (u.owner === p && u.flags.shootOnly) delete u.flags.shootOnly; });
  },
};
// ---- Abhuman Auxiliaries: Absolutist Principles ----
RULES[norm('Abhuman Auxiliaries')] = {
  install(game, p) {
    game.players[p].orderExt = Object.assign(game.players[p].orderExt || {}, { by: { COMMISSAR: { kws: ['ABHUMAN'], orders: ['Take Aim!'] }, 'DEATH RIDER COMMISSAR': { kws: ['ABHUMAN'], orders: ['Take Aim!'] } } });
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p)) { const k = U.unitKeywords(u); if (k.has('BULLGRYN SQUAD') || k.has('OGRYN SQUAD') || k.has('RATLINGS') || /^(BULLGRYNS?|OGRYNS?|RATLINGS)( SQUAD)?$/.test(u.name)) mkEff(g, p, 'Absolutist Principles', u, [{ k: 'unit.addKw', kw: 'ABHUMAN' }], 'battle'); } });
  },
};

{ const base = RULES[norm('Abhuman Auxiliaries')]; RULES[norm('Abhuman Auxiliaries')] = Object.assign({}, base, { install(game, p) { base.install(game, p); epiInstall(game, p, u => { const k = U.unitKeywords(u); return k.has('COMMISSAR') || k.has('RATLINGS'); }); } }); }   // v1.7 Absolutist Principles: COMMISSAR/RATLINGS tienen Enemy Position Identified
// ---- Needgaard Oathband: Martial Leverage / Mercenary Oathband: Ruthless Reinvestment (Yield Points) ----
RULES[norm('Needgaard Oathband')] = {
  install(game, p) {
    game.on('unitDestroyed', async (g, dead) => { if (dead.owner === p) return; const pl = g.players[p]; pl.res = pl.res || {}; pl.res.YP = (pl.res.YP || 0) + 1; await g.notify(`Martial Leverage: ganas 1 YP por unidad enemiga destruida (total ${pl.res.YP}).`, p); });
  },
};
RULES[norm('Mercenary Oathband')] = {
  install(game, p) {
    // sustituye al cambio automático por YP: Hostile Acquisition al empezar y, al final de tu Mando, puedes gastar 3 YP para alternar
    game.players[p].mercenaryHook = async () => { const pl = game.players[p], st = pl.votann; if (!st || !st.setMode || (pl.res.YP || 0) < 3) return;
      const yes = await game.ask('useYpSwitch', p, { to: st.mode === 'Hostile Acquisition' ? 'Fortify Takeover' : 'Hostile Acquisition' }, () => false); if (!yes) return;
      pl.res.YP -= 3; await st.setMode(st.mode === 'Hostile Acquisition' ? 'Fortify Takeover' : 'Hostile Acquisition'); };
  },
};

// ---- Warrior Bioform Onslaught: Leader-beasts ----
RULES[norm('Warrior Bioform Onslaught')] = {
  install(game, p) {
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p)) { const nm = String(u.name).toUpperCase(), k = U.unitKeywords(u);
      if (/^TYRANID WARRIORS WITH (RANGED|MELEE) BIO-WEAPONS$/.test(nm)) mkEff(g, p, 'Leader-beasts', u, [{ k: 'unit.addKw', kw: 'TYRANID WARRIORS' }, { k: 'unit.addKw', kw: 'BATTLELINE' }], 'battle');
      if (U.unitKeywords(u).has('TYRANID WARRIORS') || /^(TYRANID PRIME WITH LASH WHIP|WINGED TYRANID PRIME)$/.test(nm)) mkEff(g, p, 'Leader-beasts', u, [{ k: 'unit.inv', x: 5 }], 'battle'); } });
  },
};

// ---- Detachments de reconocimiento: nulled / analysed / designated (+3" de rango de detección) ----
function reconRule(name, label, eligible, range = 12) {
  RULES[norm(name)] = {
    install(game, p) {
      const G = require('./geom'), T = require('./terrain'); let effs = [];
      game.on('endOfPhase', async () => { for (const e of effs) endEff(e); effs = []; });   // Core Rules 11e: «If a rule or effect is given to a unit and it does not specify how long it is active for, it is only active for the phase in which it was given.»
      game.on('startOfShooting', async (g, who) => { if (who !== p) return; for (const e of effs) endEff(e); effs = []; const marked = new Set();
        for (const u of g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && eligible(x))) {
          const foes = g.units.filter(e => e.owner !== p && e.location === 'battlefield' && U.alive(e).length && !marked.has(e) && U.alive(e).some(em => U.alive(u).some(m => G.hdist(m, em) <= range + 1e-9 && (!g.env || T.visible(m, em, g.env())))));
          if (!foes.length) continue; const c = await g.ask('selectEnemyUnit', p, { units: foes, reason: `${name}: ${u.name} marca una unidad (${label})`, optional: true }, () => foes[0]); if (!c || !foes.includes(c)) continue;
          marked.add(c); effs.push(mkEff(g, p, label, c, [{ k: 'unit.detection', n: 3 }], 'battle')); await g.notify(`${c.name} queda ${label}: +3" a su rango de detección hasta el final de la fase.`, p); } });
    },
  };
}
reconRule('Silent Hunters', 'nulled', u => U.unitKeywords(u).has('ANATHEMA PSYKANA'));
reconRule('Designation Force', 'designated', u => { const k = U.unitKeywords(u); return /^SCOUT SENTINELS?$/.test(String(u.name).toUpperCase()) || (k.has('ASTRA MILITARUM') && k.has('INFANTRY') && k.has('SMOKE')); }, 24);   // v1.7: Signal Flares a 24" (antes 12")
// v1.7 Enemy Position Identified (una vez por fase, por ejército): en tu fase de Disparo eliges una enemiga visible a ≤18" de una unidad con la habilidad; los ataques a distancia de tus unidades ASTRA MILITARUM contra ella tienen [IGNORES COVER] hasta el final de la fase (duración supuesta)
function epiInstall(game, p, elig) { const G = require('./geom'), T = require('./terrain'); let icf = null, tgt = null;
  game.on('startOfShooting', async (g, who) => { if (who !== p || tgt) return; const src = g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && elig(x)); if (!src.length) return;
    const foes = g.units.filter(f => f.owner !== p && f.location === 'battlefield' && U.alive(f).length && src.some(sm => U.alive(sm).some(m => U.alive(f).some(fm => G.hdist(m, fm) <= 18 + 1e-9 && (!g.env || T.visible(m, fm, g.env())))))); if (!foes.length) return;
    const c = await g.ask('selectEnemyUnit', p, { units: foes, reason: 'Enemy Position Identified: [IGNORES COVER] contra la unidad elegida', optional: true }, () => foes[0]); if (!c || !foes.includes(c)) return;
    tgt = c; icf = u => u.owner === p && U.unitKeywords(u).has('ASTRA MILITARUM'); (c._icf ||= []).push(icf); await g.notify(`Enemy Position Identified: los ataques a distancia ASTRA MILITARUM contra ${c.name} tienen [IGNORES COVER] hasta el final de la fase.`, p); });
  game.on('endOfPhase', async () => { if (tgt && icf) { tgt._icf = (tgt._icf || []).filter(f => f !== icf); } tgt = icf = null; }); }
{ const base = RULES[norm('Designation Force')]; const elig = u => { const k = U.unitKeywords(u); return /^SCOUT SENTINELS?$/.test(String(u.name).toUpperCase()) || (k.has('ASTRA MILITARUM') && k.has('INFANTRY') && k.has('SMOKE')); };
  RULES[norm('Designation Force')] = { install(game, p) { base.install(game, p); epiInstall(game, p, elig); } }; }
reconRule('Hunting Warpack', 'scented', u => kwHas(u, 'WAR DOG'), 24);   // v1.7: «Scenting Fear»: cada WAR DOG elige una enemiga visible a ≤24" → scented (+3" de rango de detección)
reconRule('Cohort Acquisitus', 'analysed', u => { const k = U.unitKeywords(u); return ['PTERAXII', 'INFILTRATORS', 'RANGERS', 'SERBERYS RAIDERS', 'SERBERYS SULPHURHOUNDS'].some(x => k.has(x) || String(u.name).toUpperCase() === x); });
// ---- Auric Champions: Assemblage of Might ----
RULES[norm('Auric Champions')] = {
  install(game, p) { let effs = [];
    game.on('startOfCommand', async (g, who) => { if (who !== p) return; for (const e of effs) endEff(e); effs = [];
      const foes = g.units.filter(e => e.owner !== p && e.location === 'battlefield' && U.alive(e).length); if (!foes.length) return;
      const c = await g.ask('selectEnemyUnit', p, { units: foes, reason: 'Assemblage of Might' }, () => foes[0]); const t = foes.includes(c) ? c : foes[0];
      (g.assemblageTarget ||= {})[p] = t;   // Slayer Of Champions necesita saber cuál es
      await g.notify(`Assemblage of Might: ${t.name}. Hasta tu próxima fase de Mando tus ADEPTUS CUSTODES CHARACTER suman 1 a la tirada de herir contra esa unidad.`, p);
      for (const u of g.units.filter(x => x.owner === p)) { const k = U.unitKeywords(u); if (!(k.has('ADEPTUS CUSTODES') && k.has('CHARACTER'))) continue; const e = mkEff(g, p, 'Assemblage of Might', u, [{ k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, onlySel: true }], 'battle'); e.selected = t; effs.push(e); } });
  },
};

// ---- Annihilation Legion: Annihilation Protocol ----
RULES[norm('Annihilation Legion')] = {
  install(game, p) {
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p)) { const k = U.unitKeywords(u), dc = k.has('DESTROYER CULT'), fo = k.has('FLAYED ONES'); if (!dc && !fo) continue;
      const ops = [{ k: 'unit.rrCharge' }, { k: 'unit.flag', flag: 'chargeBelowHalfBonus', val: 1 }]; if (dc) ops.push({ k: 'atk.mod', scope: 'ranged', stat: 'ap', n: 1, cond: { closest: 999 } });
      mkEff(g, p, 'Annihilation Protocol', u, ops, 'battle'); } });
  },
};
// ---- Explorator Maniple: Acquisition At Any Cost ----
RULES[norm('Explorator Maniple')] = {
  install(game, p) { const T = require('./terrain'); const st = { obj: null, extra: [] }; st.all = () => [st.obj].concat(st.extra || []).filter(Boolean); game.players[p].acquisition = st;
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && U.unitKeywords(x).has('ADEPTUS MECHANICUS')))
      mkEff(g, p, 'Acquisition At Any Cost', u, [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 1, cond: { fn: (gg, a, m, t) => st.all().some(ob => (a && U.alive(a).some(x => T.inRange(x, ob, gg.scenario))) || (t && U.alive(t).some(x => T.inRange(x, ob, gg.scenario)))) } }], 'battle'); });
    game.on('startOfCommand', async (g, who) => { if (who !== p) return; const all = g.scenario.objectives || []; if (!all.length) return;
      const c = await g.ask('selectObjective', p, { options: all, reason: 'Acquisition At Any Cost' }, () => all[0]); st.obj = all.includes(c) ? c : all[0]; await g.notify(`Acquisition At Any Cost: tu objetivo de adquisición es ${st.obj.id ?? 'el elegido'} hasta tu próxima fase de Mando.`, p); });
  },
};

// ---- Null Maiden Vigil: Creeping Dread (Aura) ----
RULES[norm('Null Maiden Vigil')] = {
  install(game, p) { const G = require('./geom');
    const near = (g, u) => g.units.some(a => a.owner === p && a.location === 'battlefield' && U.alive(a).length && U.unitKeywords(a).has('ANATHEMA PSYKANA') && U.alive(a).some(am => U.alive(u).some(m => G.hdist(am, m) <= 12 + 1e-9)));
    (game.bsExtraFns ||= []).push(act => act === p ? [] : game.units.filter(u => u.owner === act && u.location === 'battlefield' && U.alive(u).length && (U.unitKeywords(u).has('PSYKER') || U.strengthState(u).belowStart) && near(game, u)));
    (game.bsModFns ||= []).push((u, act) => (act !== p && u.owner === act && U.strengthState(u).belowHalf && near(game, u)) ? -1 : 0);
  },
};

// ---- Shoota Boyz: Dakka! Dakka! Dakka! ----
RULES[norm('Shoota Boyz')] = {
  install(game, p) {
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && U.unitKeywords(x).has('ORKS') && U.unitKeywords(x).has('INFANTRY')))
      mkEff(g, p, 'Dakka! Dakka! Dakka!', u, [{ k: 'atk.abil', scope: 'ranged', abil: 'ASSAULT' }, { k: 'wep.R', scope: 'ranged', n: 3, self: { flag: 'riledUp' } }], 'battle'); });
  },
};
// ---- Rollin' Deff: Thundering Wagons ----
RULES[norm('Rollin’ Deff')] = {
  install(game, p) {
    const isW = u => { const k = U.unitKeywords(u); return k.has('WAGON') || k.has('BATTLEWAGON') || k.has('HUNTA RIG') || k.has('KILL RIG'); };
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && ['BATTLEWAGON', 'HUNTA RIG', 'KILL RIG'].some(k => U.unitKeywords(x).has(k)))) u.keywords.push('WAGON');
      for (const u of g.units.filter(x => x.owner === p && isW(x))) u.flags.rrCharge = true; });   // los WAGON pueden repetir tiradas de carga
    game.on('unitSelectedToMove', async (g, u, type, who) => { if (u.owner !== p || type !== 'advance' || !isW(u)) return;
      await g.notify(`Thundering Wagons: ${u.name} cambia su tirada de avance a 6.`, p);
      mkEff(g, p, 'Thundering Wagons', u, [{ k: 'unit.flag', flag: 'noAdvRoll', val: true }, { k: 'unit.flag', flag: 'advBonus', val: 6 }], 'phase'); });
  },
};
// ---- More Dakka!: Dakka! Dakka! Dakka! ----
RULES[norm('More Dakka!')] = {
  install(game, p) {
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && U.unitKeywords(x).has('ORKS') && U.unitKeywords(x).has('INFANTRY')))
      mkEff(g, p, 'Dakka! Dakka! Dakka!', u, [{ k: 'atk.abil', scope: 'ranged', abil: 'ASSAULT' }, { k: 'atk.abil', scope: 'ranged', abil: 'SUSTAINED HITS 1', self: { flag: 'riledUp' } }], 'battle'); });
  },
};
// ---- Speedwaaagh!: Turbo Boostas ----
RULES[norm('Speedwaaagh!')] = {
  install(game, p) {
    game.on('unitSelectedToMove', async (g, u, type, who) => { if (u.owner !== p || type !== 'advance') return; const k = U.unitKeywords(u);
      if (!(k.has('SPEED FREEKS') || k.has('TRUKK')) || k.has('AIRCRAFT')) return;
      if (!await g.ask('useUnitAbility', p, { unit: u, ability: 'Turbo Boostas', text: `Turbo Boostas: ¿${u.name} usa su turbo? (sin tirada de avance; M 24" en línea recta; ASSAULT hasta fin de turno; no puede declarar cargas)` }, () => true)) return;
      g.tf(u).turbo = true; await g.notify(`Turbo Boostas: ${u.name} usa su turbo (M 24", una sola línea recta; no puede declarar una carga este turno).`, p);
      mkEff(g, p, 'Turbo Boostas', u, [{ k: 'unit.flag', flag: 'noAdvRoll', val: true }, { k: 'unit.stat', stat: 'M', set: 24 }].concat(u.enhancement && /kustom shokk box/i.test(u.enhancement.name) ? [{ k: 'unit.moveThrough' }] : []), 'phase');
      mkEff(g, p, 'Turbo Boostas', u, [{ k: 'atk.abil', scope: 'ranged', abil: 'ASSAULT' }, { k: 'unit.noCharge' }], 'turn'); });
  },
};
// ---- Freebooter Krew: Here Be Loot ----
RULES[norm('Freebooter Krew')] = {
  install(game, p) {
    game.on('startOfCommand', async (g, who) => { if (who !== p) return; const all = (g.scenario.objectives || []).slice(); if (!all.length) return;
      const a = await g.ask('selectObjective', p, { options: all, reason: 'Here Be Loot: elige el objetivo botín' }, () => all[0]); const o = all.includes(a) ? a : all[0];
      (g._loot ||= {})[p] = o; await g.notify(`Here Be Loot: el objetivo ${o.name || o.id || ''} es tu objetivo botín hasta el inicio de tu próxima fase de mando.`, p); });
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && U.unitKeywords(x).has('ORKS') && ['INFANTRY', 'MOUNTED', 'WALKER'].some(k => U.unitKeywords(x).has(k))))
      mkEff(g, p, 'Here Be Loot', u, [{ k: 'atk.abil', scope: 'all', abil: 'SUSTAINED HITS 1', cond: { lootEither: true } }], 'battle'); });
  },
};
// ---- Sanctified Orators: Hymns of Battle ----
RULES[norm('Sanctified Orators')] = {
  install(game, p) {
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && U.unitKeywords(x).has('ADEPTA SORORITAS') && U.unitKeywords(x).has('CHARACTER')))
      mkEff(g, p, 'Hymns of Battle', u, [{ k: 'unit.stat', stat: 'Ld', n: 1 }], 'battle'); });
  },
};
// ---- Realspace Raiders: Alliance of Agony ----
RULES[norm('Realspace Raiders')] = {
  install(game, p) {
    game.on('startOfBattle', async g => { const mine = g.units.filter(x => x.owner === p); const has = kw => mine.some(u => U.unitKeywords(u).has(kw) || String(u.name).toUpperCase() === kw);
      let n = 0; for (const [a, b] of [['ARCHON', 'KABALITE WARRIORS'], ['SUCCUBUS', 'WYCHES'], ['HAEMONCULUS', 'WRACKS']]) if (has(a) && has(b)) n += 2;
      const pl = g.players[p]; pl.res = pl.res || {}; pl.res.PAIN = (pl.res.PAIN || 0) + n; if (n) await g.notify(`Alliance of Agony: empiezas la batalla con ${n} Pain tokens adicionales (total ${pl.res.PAIN}).`, p); });
  },
};
// ---- Luminen Auto Choir: Fulgurite recupera D3 heridas tras luchar ----
RULES[norm('Luminen Auto Choir')] = {
  install(game, p) {
    game.on('afterFight', async (g, u) => { if (u.owner !== p || !U.unitKeywords(u).has('FULGURITE') || !U.alive(u).length) return;
      await g.notify(`${u.name} ha luchado: recupera D3 heridas (Luminen Auto Choir).`, p);
      await require('./effects').applyAsync(g, { ctx: null, stratagem: 'Luminen Auto Choir', player: p, target: u, round: g.round, turn: g.turn, phase: g.phase, ops: [{ k: 'heal', nExpr: 'D3' }], duration: 'turn', undo: [] }); });
  },
};

// ---- Wreckas: Wreckin' and Lootin' ----
RULES[norm('Wreckas')] = {
  install(game, p) {
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p)) { const k = U.unitKeywords(u); if (!(k.has('BREAKA BOYZ') || k.has('FLASH GITZ') || k.has('TANKBUSTAS'))) continue;
      mkEff(g, p, 'Wreckin’ and Lootin’', u, [{ k: 'atk.rr', scope: 'ranged', what: 'hit', v: 1, cond: { objEither: true } }], 'battle'); } });
  },
};
// ---- Vanguard Onslaught: Questing Tendrils ----
RULES[norm('Vanguard Onslaught')] = {
  install(game, p) {
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p)) { const k = U.unitKeywords(u), ops = [];
      if (k.has('TYRANIDS')) ops.push({ k: 'unit.elig', do: 'declare a charge', after: 'fellback' }); if (k.has('VANGUARD INVADER')) ops.push({ k: 'unit.elig', do: 'declare a charge', after: 'advanced' });
      if (ops.length) mkEff(g, p, 'Questing Tendrils', u, ops, 'battle'); } });
  },
};

// ---- Retaliation Cadre: Bonded Heroes ----
RULES[norm('Retaliation Cadre')] = {
  install(game, p) {
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p)) { const k = U.unitKeywords(u); if (![...k].some(x => /^T.AU EMPIRE$/.test(x)) || !k.has('BATTLESUIT')) continue;
      mkEff(g, p, 'Bonded Heroes', u, [{ k: 'atk.mod', scope: 'ranged', stat: 's', n: 1, cond: { within: 12 } }, { k: 'atk.mod', scope: 'ranged', stat: 'ap', n: 1, cond: { within: 8 } }], 'battle'); } });
  },
};
// ---- Tharanatoi Hammerblow: The Hammer Falls ----
RULES[norm('Tharanatoi Hammerblow')] = {
  install(game, p) {
    game.on('unitSetUp', async (g, u, who) => { if (u.owner !== p) return; const k = U.unitKeywords(u); if (!(k.has('ADEPTUS CUSTODES') && k.has('TERMINATOR'))) return;
      if (g.tf(u).movedKind !== 'ingress') return; mkEff(g, p, 'The Hammer Falls', u, [{ k: 'unit.rrCharge' }], 'turn'); await g.notify(`${u.name} hizo un ingress move este turno: puede repetir la tirada de carga.`, p); });
  },
};
// ---- Skyshroud Spearhead: Transdimensional Deployment ----
RULES[norm('Skyshroud Spearhead')] = {
  install(game, p) {
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && U.unitKeywords(x).has('TOMB BLADES'))) U.alive(u).forEach(m => { m.mods.deepStrike = true; }); });
    game.on('unitSetUp', async (g, u) => { if (u.owner !== p || !U.unitKeywords(u).has('TOMB BLADES') || g.tf(u).movedKind !== 'ingress') return; mkEff(g, p, 'Transdimensional Deployment', u, [{ k: 'atk.mod', scope: 'ranged', stat: 'to hit', n: 1 }], 'turn'); });
  },
};
// ---- Spirit Conclave: Shepherds of the Dead (Vengeful Dead tokens) ----
RULES[norm('Spirit Conclave')] = {
  install(game, p) {
    game.on('modelDestroyed', async (g, m) => { const u = m.unit; if (!u || u.owner !== p || !(U.unitKeywords(u).has('ASURYANI') && U.unitKeywords(u).has('PSYKER'))) return; const killer = u.lastAttackerUnit; if (!killer || killer.owner === p) return;
      killer.flags.vengefulDead = (killer.flags.vengefulDead || 0) + 1; await g.notify(`${killer.name} recibe un Vengeful Dead token (${killer.flags.vengefulDead}).`, p); });
    game.on('startOfBattle', async g => { const G4 = require('./geom');   // Spirit Guides (Aura): «While a WRAITHBLADES, WRAITHGUARD or WRAITHLORD unit from your army is within 12" of this [ASURYANI PSYKER] model, that unit has the Battle Focus ability.»
      for (const u of g.units.filter(x => x.owner === p && ['WRAITHBLADES', 'WRAITHGUARD', 'WRAITHLORD'].some(k => U.unitKeywords(x).has(k)))) Object.defineProperty(u.flags, 'bfGranted', { configurable: true, enumerable: true, get: () => u.location === 'battlefield' && U.alive(u).length > 0 && (!!u.flags.soulBridge || g.units.some(f => f !== u && f.owner === p && f.location === 'battlefield' && U.alive(f).length && U.unitKeywords(f).has('ASURYANI') && U.unitKeywords(f).has('PSYKER') && U.alive(f).some(fm => U.alive(u).some(um => G4.hdist(um, fm) <= 12 + 1e-9)))) }); });
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && U.unitKeywords(x).has('WRAITH CONSTRUCT')))
      mkEff(g, p, 'Shepherds of the Dead', u, [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1, cond: { fn: (gg, a, m, t) => !!(t && t.flags.vengefulDead > 0) } }, { k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, cond: { fn: (gg, a, m, t) => !!(t && t.flags.vengefulDead > 0) } }], 'battle'); });
  },
};

// ---- Starshatter Arsenal: Relentless Onslaught ----
RULES[norm('Starshatter Arsenal')] = {
  install(game, p) {
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && U.unitKeywords(x).has('NECRONS'))) { const k = U.unitKeywords(u); const ops = [];
      if (!k.has('MONSTER')) ops.push({ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1, cond: { tgtObj: true } });
      if ((k.has('VEHICLE') || k.has('MOUNTED')) && !k.has('TITANIC')) ops.push({ k: 'atk.abil', scope: 'ranged', abil: 'ASSAULT' });
      if (ops.length) mkEff(g, p, 'Relentless Onslaught', u, ops, 'battle'); } });
  },
};
// ---- Purestrain Broodswarm: Enemy Within ----
RULES[norm('Purestrain Broodswarm')] = {
  install(game, p) {
    game.on('endOfFight', async (g, who) => { if (who === p) return; const chosen = [];
      for (;;) { const opts = g.units.filter(u => u.owner === p && u.location === 'battlefield' && U.alive(u).length && !u.embarkedIn && (U.unitKeywords(u).has('PURESTRAIN GENESTEALER') || U.unitKeywords(u).has('PURESTRAIN GENESTEALERS')) && !chosen.includes(u) && !g.engagedWith(u).length); if (!opts.length) break;
        const c = await g.ask('selectGateUnit', p, { options: opts, left: opts.length, reason: 'Enemy Within' }, () => null); if (!c || !opts.includes(c)) break; chosen.push(c); }
      for (const u of chosen) { u.location = 'reserves'; U.alive(u).forEach(m => { m.onBattlefield = false; }); }
      if (chosen.length) await g.notify(`Enemy Within: ${chosen.map(u => u.name).join(', ')} pasan a Strategic Reserves.`, p); });
  },
};
// ---- Xenocult Masses: Hordes of the Faithful ----
RULES[norm('Xenocult Masses')] = {
  install(game, p) { const T = require('./terrain');
    game.on('startOfCommand', async (g, who) => { if (who !== p) return;
      for (const u of g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('NEOPHYTE HYBRIDS') && U.alive(x).some(m => (g.scenario.areas || []).length && T.areaOf(m, g.scenario).length))) {
        await g.notify(`${u.name} está en un área de terreno: recupera 3 heridas (Hordes of the Faithful).`, p);
        await require('./effects').applyAsync(g, { ctx: null, stratagem: 'Hordes of the Faithful', player: p, target: u, round: g.round, turn: g.turn, phase: g.phase, ops: [{ k: 'heal', n: 3 }], duration: 'turn', undo: [] }); } });
  },
};
// ---- Xenocreed Congregation: Unquestioning Fanaticism ----
RULES[norm('Xenocreed Congregation')] = {
  install(game, p) { const live = new Map();
    const led = u => (u.components || []).some(c => c.role !== 'bodyguard' && c.models && c.models.some(m => !m.destroyed) && U.unitKeywords(c.unit || {}).has('CHARACTER'));
    const refresh = async g => { for (const u of g.units.filter(x => x.owner === p && U.alive(x).length && ['ACOLYTE HYBRIDS', 'HYBRID METAMORPHS', 'NEOPHYTE HYBRIDS'].some(k => U.unitKeywords(x).has(k) || String(x.name).toUpperCase().startsWith(k)))) {
      const want = led(u), cur = live.get(u); if (want && !cur) live.set(u, mkEff(g, p, 'Unquestioning Fanaticism', u, [{ k: 'unit.advReroll' }, { k: 'unit.flag', flag: 'rrCharge' }, ...['MAGUS', 'PRIMUS', 'ACOLYTE ICONWARD'].map(kw => ({ k: 'unit.fnp', x: 3, mkw: kw }))], 'battle')); else if (!want && cur) { endEff(cur); live.delete(u); } } };
    for (const ev of ['startOfCommand', 'startOfMovement', 'startOfShooting', 'startOfCharge', 'startOfFight', 'endOfPhase']) game.on(ev, async g => refresh(g));
  },
};

// ---- Outlander Claw: Rapid Takeover ----
RULES[norm('Outlander Claw')] = {
  install(game, p) { const T = require('./terrain');
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p)) { const k = U.unitKeywords(u); if (k.has('GENESTEALER CULTS') && (k.has('MOUNTED') || k.has('VEHICLE'))) mkEff(g, p, 'Rapid Takeover', u, [{ k: 'unit.stat', stat: 'OC', n: 1 }], 'battle'); } });
    // al final de tu fase de Mando: objetivo que controlas con ATALAN JACKALS a su alcance queda asegurado hasta que el rival tenga más nivel de control al final de una fase
    game.on('endOfCommand', async (g, who) => { if (who !== p) return; if (g.updateObjectives) g.updateObjectives();
      for (const o of g.scenario.objectives || []) { if (o.controller !== p || o.secured === p) continue;
        if (g.units.some(u => u.owner === p && u.location === 'battlefield' && U.unitKeywords(u).has('ATALAN JACKALS') && U.alive(u).some(m => T.inRange(m, o, g.scenario)))) { o.secured = p; await g.notify(`Rapid Takeover: el objetivo ${o.id ?? ''} permanece bajo tu control hasta que el rival tenga más nivel de control al final de una fase.`, p); } } });
  },
};

// ---- Hypercrypt Legion: Hyperphasing ----
RULES[norm('Hypercrypt Legion')] = {
  install(game, p) {
    game.on('endOfTurn', async (g, who) => { if (who === p) return; const max = { INCURSION: 1, 'STRIKE FORCE': 2, ONSLAUGHT: 3 }[bsize(g)] || 2; const chosen = [];
      for (let i = 0; i < max; i++) { const opts = g.units.filter(u => u.owner === p && u.location === 'battlefield' && U.alive(u).length && !u.embarkedIn && U.unitKeywords(u).has('NECRONS') && !chosen.includes(u) && !g.engagedWith(u).length); if (!opts.length) break;
        const c = await g.ask('selectGateUnit', p, { options: opts, left: max - i, reason: 'Hyperphasing' }, () => null); if (!c || !opts.includes(c)) break; chosen.push(c); }
      for (const u of chosen) { u.location = 'reserves'; U.alive(u).forEach(m => { m.onBattlefield = false; }); }
      if (chosen.length) await g.notify(`Hyperphasing: ${chosen.map(u => u.name).join(', ')} pasan a Strategic Reserves.`, p); });
  },
};
// ---- Cohort Cybernetica: Cyber-psalm Programming ----
RULES[norm('Cohort Cybernetica')] = {
  install(game, p) {
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && U.unitKeywords(x).has('LEGIO CYBERNETICA'))) mkEff(g, p, 'Cyber-psalm Programming', u, [{ k: 'unit.stat', stat: 'M', n: 2 }, { k: 'unit.stat', stat: 'OC', n: 1 }], 'battle'); });
  },
};
// ---- Combined Arms: Born Soldiers ----
RULES[norm('Combined Arms')] = {
  install(game, p) {
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p)) { const k = U.unitKeywords(u), ops = [];
      if (k.has('REGIMENT')) ops.push({ k: 'atk.abil', scope: 'ranged', abil: 'LETHAL HITS', cond: { notKw: ['MONSTER', 'VEHICLE'], vis: true } });
      if (k.has('SQUADRON')) ops.push({ k: 'atk.abil', scope: 'ranged', abil: 'LETHAL HITS', cond: { kw: ['MONSTER', 'VEHICLE'], vis: true } });
      if (ops.length) mkEff(g, p, 'Born Soldiers', u, ops, 'battle'); } });
  },
};
// ---- Serpents Brood / Ghosts of the Webway: Travelling Players (BATTLELINE y OC 2 a TROUPE) ----
for (const nm of ['Serpents Brood', 'Ghosts of the Webway']) RULES[norm(nm)] = {
  install(game, p) {
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && U.unitKeywords(x).has('TROUPE'))) { const oc = U.alive(u).map(m => m.prof.OC).filter(x => x != null);
      const ops = [{ k: 'unit.addKw', kw: 'BATTLELINE' }]; if (oc.length && Math.min(...oc) < 2) ops.push({ k: 'unit.stat', stat: 'OC', n: 2 - Math.min(...oc) }); mkEff(g, p, 'Travelling Players', u, ops, 'battle'); } });
    if (nm === 'Serpents Brood') game.on('unitDisembarked', async (g, u) => { if (u.owner !== p || !(U.unitKeywords(u).has('HARLEQUINS') || /^(TROUPE( MASTER)?|DEATH JESTER|SHADOWSEER|SOLITAIRE|STARWEAVER|SKYWEAVERS|VOIDWEAVER|VOIDWEAVERS|CEGORACH)$/.test(String(u.name).toUpperCase()))) return; mkEff(g, p, 'Serpents Brood (disembark)', u, [{ k: 'atk.abil', scope: 'all', abil: 'SUSTAINED HITS 1' }], 'turn'); });
  },
};

// ---- Invasion Fleet: Hyper-adaptations ----
RULES[norm('Invasion Fleet')] = {
  install(game, p) {
    const HA = { 'Swarming Instincts': { kw: ['INFANTRY', 'SWARM'], abil: 'SUSTAINED HITS 1' }, 'Hyper-aggression': { kw: ['MONSTER', 'VEHICLE'], abil: 'LETHAL HITS' }, 'Hive Predators': { kw: ['CHARACTER'], abil: 'PRECISION ON CRITICAL HIT' } };
    game.hyperAdapt = { names: Object.keys(HA), first: () => game.players[p].firstHA, apply: (u, name, dur) => mkEff(game, p, name, u, [{ k: 'atk.abil', scope: 'all', abil: HA[name].abil, cond: { kw: HA[name].kw } }], dur || 'nextCommand') };   // Predatory Imperative
    game.on('startOfRound', async g => { if (g.round !== 1) return; const opts = Object.keys(HA); const c = await g.ask('chooseAbilityOption', p, { ability: 'Hyper-adaptations', options: opts }, () => opts[0]); const ch = opts.includes(c) ? c : opts[0]; const h = HA[ch];
      game.players[p].firstHA = ch; await g.notify(`Hyper-adaptation activa hasta el final de la batalla: ${ch}.`, p);
      for (const u of g.units.filter(x => x.owner === p && U.unitKeywords(x).has('TYRANIDS'))) mkEff(g, p, ch, u, [{ k: 'atk.abil', scope: 'all', abil: h.abil, cond: { kw: h.kw } }], 'battle'); });
  },
};
// ---- Flyboyz: Skyborne Loons ----
RULES[norm('Flyboyz')] = {
  install(game, p) {
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p)) { const k = U.unitKeywords(u); if ((k.has('ORKS') && k.has('AIRCRAFT')) || String(u.name).toUpperCase() === 'DEFFKOPTAS' || k.has('DEFFKOPTAS'))
      mkEff(g, p, 'Skyborne Loons', u, [{ k: 'atk.mod', scope: 'ranged', stat: 'to hit', n: 1, self: { flag: 'riledUp' } }], 'battle'); } });
  },
};
// ---- Hearthfyre Arsenal: Optimal Application ----
RULES[norm('Hearthfyre Arsenal')] = {
  install(game, p) { const T = require('./terrain'); let effs = [];
    game.on('endOfCommand', async (g, who) => { if (who !== p) return; if (g.updateObjectives) g.updateObjectives(); let n = 0;   // v1.7: 1 YP por cada objetivo que controlas fuera de tu zona de despliegue (sin Strategists ni tope)
      for (const o of g.scenario.objectives || []) { if (o.controller !== p) continue; if (g.areaPred && g.unitWithin && g.unitWithin([{ x: o.x, y: o.y, r: 0 }], g.areaPred('zone', p))) continue; n++; }
      if (n) { const pl = g.players[p]; pl.res = pl.res || {}; pl.res.YP = (pl.res.YP || 0) + n; await g.notify(`Optimal Application: ganas ${n} YP (total ${pl.res.YP}).`, p); } });
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p)) { const k = U.unitKeywords(u); if (k.has('BROKHYR') || k.has('IRONKIN STEELJACKS') || k.has('ARKANYST EVALUATOR')) mkEff(g, p, 'Optimal Application', u, [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1 }], 'battle'); } });   // v1.7: siempre repiten impactos de 1
    game.on('unitSelectedToShoot', async (g, u, who) => { if (who !== p || u.owner !== p) return; if (!U.unitKeywords(u).has('LEAGUES OF VOTANN')) return;   // v1.7: LEAGUES OF VOTANN gastan 1 YP
      const pl = g.players[p]; if (((pl.res || {}).YP || 0) < 1) return; const yes = await g.ask('useYpReroll', p, { unit: u }, () => false); if (!yes) return; pl.res.YP -= 1;
      await g.notify(`${u.name}: gastas 1 YP; hasta el final de la fase repite los impactos de 1.`, p); effs.push(mkEff(g, p, 'Optimal Application', u, [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1 }], 'phase')); });
    game.on('endOfPhase', async () => { for (const e of effs) endEff(e); effs = []; });
  },
};
// ---- Lote 38: reglas simples de ataque/carga/elegibilidad ----
const kwHas = (u, ...ks) => { const k = U.unitKeywords(u); return ks.every(x => k.has(x)); };
const battleEff = (name, test, ops) => ({ install(game, p) { game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && test(x))) mkEff(g, p, name, u, typeof ops === 'function' ? ops(u) : ops, 'battle'); }); } });
RULES[norm('Biosanctic Broodsurge')] = { install(game, p) {
  game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && (kwHas(x, 'ABERRANTS') || kwHas(x, 'BIOPHAGUS') || /PURESTRAIN GENESTEALERS/i.test(x.name) || kwHas(x, 'PURESTRAIN GENESTEALERS')))) mkEff(g, p, 'Hypermorphic Fury', u, [{ k: 'unit.chargeMod', n: 1 }], 'battle'); });
  game.on('unitSelectedToFight', async (g, u, who) => { if (u.owner !== p || !(kwHas(u, 'ABERRANTS') || kwHas(u, 'BIOPHAGUS') || /PURESTRAIN GENESTEALERS/i.test(u.name) || kwHas(u, 'PURESTRAIN GENESTEALERS'))) return; if (!(g.tf && g.tf(u).charged)) return;
    await g.notify(`Hypermorphic Fury: ${u.name} cargó este turno; sus ataques cuerpo a cuerpo tienen [SUSTAINED HITS 1] hasta el final de la fase.`, p);
    const e = mkEff(g, p, 'Hypermorphic Fury (ataques)', u, [{ k: 'atk.abil', scope: 'melee', abil: 'SUSTAINED HITS 1' }], 'phase'); }); } };   // v1.7: Sustained Hits 1 (antes +1 A)
RULES[norm('Kabalite Agonysts')] = battleEff('Contracted Harvest', u => kwHas(u, 'BLADES FOR HIRE') || kwHas(u, 'KABAL'), [{ k: 'atk.abil', scope: 'ranged', abil: 'SUSTAINED HITS 1', cond: { notKw: ['MONSTER', 'VEHICLE'] } }]);
RULES[norm('Dominus Foebreakers')] = battleEff('Rain of Devastation', u => kwHas(u, 'IMPERIAL KNIGHTS', 'DOMINUS'),
  [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1, cond: { fn: (g, a, m, t) => { const T = require('./terrain'); return t && U.alive(t).some(mm => T.areaOf(mm, g.scenario).length > 0); } } }]);
RULES[norm('Hallowed Conclave')] = battleEff('Duty Before All', u => kwHas(u, 'GREY KNIGHTS', 'TERMINATOR'), [{ k: 'unit.elig', do: 'shoot', after: 'fellback' }, { k: 'unit.elig', do: 'declare a charge', after: 'fellback' }]);
RULES[norm('Taktikal Brigade')] = battleEff('Taktikal Brigade', u => kwHas(u, 'BOYZ') || kwHas(u, 'KOMMANDOS') || kwHas(u, 'STORMBOYZ'), [{ k: 'unit.elig', do: 'declare a charge', after: 'fellback' }]);
RULES[norm('Eldritch Raiders')] = { install(game, p) { game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p)) { const k = U.unitKeywords(u), ops = [];
  if (/YRIEL/i.test(u.name) || (k.has('AELDARI') && /YRIEL/i.test(u.name))) ops.push({ k: 'unit.elig', do: 'declare a charge', after: 'advanced' });
  if (k.has('ANHRATHE') || k.has('RANGERS') || k.has('SHROUD RUNNERS')) ops.push({ k: 'unit.advReroll' });
  if (ops.length) mkEff(g, p, 'Eldritch Raiders', u, ops, 'battle'); } }); } };
RULES[norm('Path of the Outcast')] = { install(game, p) { let effs = [];
  game.on('unitSelectedToShoot', async (g, u, who) => { if (u.owner !== p || !(kwHas(u, 'RANGERS') || kwHas(u, 'SHROUD RUNNERS'))) return; await g.notify(`Far-Reaching Doom: las unidades enemigas tienen +6" de rango de detección hasta que ${u.name} haya disparado.`, p);
    for (const e of g.units.filter(x => x.owner !== p && x.location === 'battlefield')) effs.push(mkEff(g, p, 'Far-Reaching Doom', e, [{ k: 'unit.detection', n: 6 }], 'phase')); });
  game.on('afterShooting', async (g, u) => { if (u.owner !== p) return; for (const e of effs) endEff(e); effs = []; });
  game.on('endOfPhase', async () => { for (const e of effs) endEff(e); effs = []; }); } };
RULES[norm('Brotherhood Strike')] = { install(game, p) { game.on('unitSetUp', async (g, u, who) => { if (u.owner !== p || !(u.models || []).some(m => m.mods && m.mods.deepStrike)) return;
  await g.notify(`Fury of Titan: ${u.name} llegó por Deep Strike; repite impactos de 1 y heridas de 1 hasta el final del turno.`, p);
  mkEff(g, p, 'Fury of Titan', u, [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1 }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 1 }], 'turn'); }); } };
// ---- Lote 39: Montka / Kauyon (Guided unit), Eradication Cohort (Murderous Imperative) ----
RULES[norm('Montka')] = { install(game, p) { game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p)) mkEff(g, p, 'Montka', u, [{ k: 'atk.abil', scope: 'ranged', abil: 'LETHAL HITS', cond: { fn: (gg, a) => a.flags.guided && gg.round >= 1 && gg.round <= 3 } }], 'battle'); }); } };
RULES[norm('Kauyon')] = { install(game, p) { game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p)) mkEff(g, p, 'Kauyon', u, [{ k: 'atk.ignoreMods', scope: 'ranged', skill: true, hit: true, wound: true, cond: { spotted: true, fn: (gg, a) => a.flags.guided && gg.round >= 3 && gg.round <= 5 } }], 'battle'); }); } };
RULES[norm('Eradication Cohort')] = { install(game, p) { const imp = (a, nm) => (a.owner === p) && (game.activeEffects || []).some(e => e.target === a && e.stratagem === 'Doctrina Imperatives – ' + nm);
  game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && U.unitKeywords(x).has('SKITARII'))) mkEff(g, p, 'Murderous Imperative', u, [
    { k: 'atk.rr', scope: 'all', what: 'hit', v: 1, cond: { fn: (gg, a) => imp(a, 'Protector Imperative') } }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 1, cond: { fn: (gg, a) => imp(a, 'Conqueror Imperative') } }], 'battle'); }); } };
// ---- Lote 40 ----
RULES[norm('Covenite Coterie')] = battleEff('Stitchflesh Abominations', u => kwHas(u, 'HAEMONCULUS COVENS'), [{ k: 'def.mod', stat: 'to wound', n: -1, cond: 'S>T' }]);
RULES[norm('Argent Assault')] = battleEff('Dauntless Champions', u => /PALADIN SQUAD/i.test(u.name) || kwHas(u, 'PALADIN SQUAD'), [{ k: 'atk.mod', scope: 'melee', stat: 'to wound', n: 1, cond: { sLtT: true } }]);
RULES[norm('Awakened Dynasty')] = battleEff('Command Protocols', u => kwHas(u, 'NECRONS'), [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1, self: { led: ['NECRONS', 'CHARACTER'] } }]);
// ---- Cryptek Conclave: Cryptek Arsenal ----
RULES[norm('Cryptek Conclave')] = { install(game, p) { let effs = [];
  game.on('unitSelectedToShoot', async (g, u, who) => { if (who !== p || u.owner !== p || !U.unitKeywords(u).has('CRYPTEK')) return;
    const opts = ['ANTI-INFANTRY 3+', 'ANTI-MOUNTED 4+', 'ASSAULT', 'HEAVY', 'IGNORES COVER']; const c = await g.ask('chooseAbilityOption', p, { unit: u, ability: 'Cryptek Arsenal', options: opts }, () => opts[0]); const ch = opts.includes(c) ? c : opts[0]; const chosen = [ch];
    if (u.flags.extraArsenal) { const o2 = opts.filter(x => x !== ch), c2 = await g.ask('chooseAbilityOption', p, { unit: u, ability: 'Cryptek Arsenal (Untapped Power: habilidad adicional)', options: o2 }, () => o2[0]); chosen.push(o2.includes(c2) ? c2 : o2[0]); }
    await g.notify(`Cryptek Arsenal: las armas a distancia de ${u.name} tienen ${chosen.map(x => '[' + x + ']').join(' y ')} hasta el final de la fase.`, p); effs.push(mkEff(g, p, 'Cryptek Arsenal', u, chosen.map(a2 => ({ k: 'atk.abil', scope: 'ranged', abil: a2 })), 'phase')); });
  game.on('endOfPhase', async () => { for (const e of effs) endEff(e); effs = []; }); } };
// ---- Lote 42: Grizzled Company, Throne Bonded Outriders ----
RULES[norm('Grizzled Company')] = { install(game, p) { game.players[p].orderExt = Object.assign(game.players[p].orderExt || {}, { extraN: 1 });
  const ordered = a => (game.activeEffects || []).some(e => e.target === a && !e.ended && e.duration !== 'expired' && /^Order( \(Warrior Elite\))? – /.test(e.stratagem || ''));
  game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && U.unitKeywords(x).has('ASTRA MILITARUM'))) mkEff(g, p, 'Grizzled Company', u, [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1, cond: { fn: (gg, a) => ordered(a) } }], 'battle'); }); } };
RULES[norm('Throne Bonded Outriders')] = battleEff('Driven from Their Lairs', u => kwHas(u, 'ARMIGER'), [{ k: 'atk.abil', scope: 'ranged', abil: 'IGNORES COVER', cond: { fn: (g, a) => !!a.flags.bondsman } }]);
// ---- Warhost: Martial Grace ----
RULES[norm('Warhost')] = { install(game, p) { Object.assign(game.players[p], { bfExtra: 1, agileD6: 1, swiftExtra: 1 }); } };
// ---- Lote 44: auras y estados dinámicos ----
const dynRefresh = (game, evs, fn) => { const run = () => { try { fn(game); } catch (e) { /* sin estado */ } }; for (const ev of evs) game.on(ev, async () => run()); run(); };
RULES[norm('Talons of the Emperor')] = { install(game, p) { const G = require('./geom'); const live = new Map(); const alive = x => x.location === 'battlefield' && U.alive(x).length;
  const champ = x => /^champion of the imperium$/i.test(String((x.enhancement && x.enhancement.name) || ''));
  const rng = x => champ(x) ? 9 : 6;   // Champion of the Imperium (FP 30-09): alcance de Null Aegis / Deadly Unity del portador = 9"
  const nearPsy = (u) => game.units.some(a => a.owner === p && alive(a) && U.unitKeywords(a).has('ANATHEMA PSYKANA') && U.alive(a).some(am => U.alive(u).some(m => G.hdist(am, m) <= rng(u) + 1e-9)));
  game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && U.unitKeywords(x).has('ANATHEMA PSYKANA'))) mkEff(g, p, 'Deadly Unity', u, [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1, cond: { fn: (gg, a) => gg.units.some(c => c !== a && c.owner === p && alive(c) && U.unitKeywords(c).has('ADEPTUS CUSTODES') && !U.unitKeywords(c).has('ANATHEMA PSYKANA') && gg.unitDist(a, c) <= rng(a) + 1e-9) } }], 'battle'); });
  const refresh = g => { for (const u of g.units.filter(x => x.owner === p && U.unitKeywords(x).has('ADEPTUS CUSTODES') && !U.unitKeywords(x).has('ANATHEMA PSYKANA'))) { const want = alive(u) && nearPsy(u), cur = live.get(u);
    if (want && !cur) live.set(u, mkEff(g, p, 'Null Aegis', u, [{ k: 'unit.fnp', x: 5, vs: 'psychic' }, { k: 'unit.fnp', x: 5, vs: 'mortal' }], 'battle')); else if (!want && cur) { endEff(cur); live.delete(u); } } };
  dynRefresh(game, ['startOfBattle', 'startOfRound', 'unitMoved', 'unitSetUp', 'modelDestroyed', 'unitDestroyed', 'endOfPhase', 'unitSelectedToShoot', 'unitSelectedToFight', 'chargeMoveEnded'], refresh); } };
RULES[norm('Crusher Stampede')] = { install(game, p) { const live = new Map(); const isMon = u => u.owner === p && U.unitKeywords(u).has('TYRANIDS') && U.unitKeywords(u).has('MONSTER');
  game.on('startOfBattle', async g => { for (const u of g.units.filter(isMon)) mkEff(g, p, 'Enraged Behemoths', u, [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1, self: 'start' }, { k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, self: 'half' }], 'battle'); });
  const refresh = g => { for (const u of g.units.filter(isMon)) { const want = u.location === 'battlefield' && U.alive(u).length && !u.battleShocked && !U.strengthState(u).belowStart, cur = live.get(u);
    if (want && !cur) live.set(u, mkEff(g, p, 'Enraged Behemoths (OC)', u, [{ k: 'unit.stat', stat: 'OC', n: 2 }], 'battle')); else if (!want && cur) { endEff(cur); live.delete(u); } } };
  dynRefresh(game, ['startOfBattle', 'startOfRound', 'startOfCommand', 'endOfCommand', 'modelDestroyed', 'unitDestroyed', 'battleShockFailed', 'endOfPhase', 'unitSetUp'], refresh); } };
RULES[norm('Final Day')] = { install(game, p) { game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && U.unitKeywords(x).has('GENESTEALER CULTS'))) mkEff(g, p, 'Catalyst', u, [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1, cond: { fn: (gg, a, m, t) => !!t && gg.units.some(c => c.owner === p && c.location === 'battlefield' && U.alive(c).length && U.unitKeywords(c).has('TYRANIDS') && gg.unitDist(t, c) <= 6 + ((c.flags && c.flags.catalystPlus) || 0) + 1e-9) } }], 'battle'); }); } };
// ---- Lote 45 ----
const isHarl = u => U.unitKeywords(u).has('HARLEQUINS') || /^(TROUPE( MASTER)?|DEATH JESTER|SHADOWSEER|SOLITAIRE|STARWEAVER|SKYWEAVERS|VOIDWEAVER|VOIDWEAVERS|CEGORACH)$/.test(String(u.name).toUpperCase());
RULES[norm('Fateful Performance')] = { install(game, p) { game.on('beforeChargeRoll', async (g, u, who) => { if (u.owner !== p || !isHarl(u)) return;
  await g.notify(`Acrobatic Onslaught: ${u.name} puede atravesar modelos enemigos en su movimiento de carga.`, p); mkEff(g, p, 'Acrobatic Onslaught', u, [{ k: 'unit.mtm', models: true }], 'phase'); }); } };
RULES[norm('Runt Swarm')] = battleEff('Runt Swarm', u => kwHas(u, 'GRETCHIN'), [{ k: 'unit.flag', flag: 'actionAfterMove', val: true }]);

// ---- Codex Orks (v1.2): Brute Bosses — 'Ard as Nails; Wurrband — Powers of da Waaagh! ----
RULES[norm('Brute Bosses')] = battleEff('Brute Bosses', u => U.alive(u).some(m => U.modelKw(m).some(k => String(k).toUpperCase() === 'WARBOSS')), [{ k: 'fodMod', n: 1, flag: 'riledUp' }, { k: 'fightOnDeath', roll: 3, modelKw: 'WARBOSS' }]);
RULES[norm('Wurrband')] = battleEff('Powers of da Waaagh!', u => { const k = U.unitKeywords(u); return k.has('ORKS') && k.has('PSYKER'); },
  [{ k: 'atk.mod', scope: 'all', stat: 's', n: 1, cond: { wAbil: 'PSYCHIC' }, nFn: (g, att) => 1 + Math.floor((U.alive(att).length + (att.embarked || []).reduce((s, e) => s + U.alive(e).length, 0)) / 5) }]);
RULES[norm('Hand of the Dynasty')] = battleEff('Hand of the Dynasty', u => kwHas(u, 'IMMORTALS') || kwHas(u, 'NECRON WARRIORS'), [{ k: 'unit.flag', flag: 'actionAfterAdvance', val: true }]);
// ---- Lords of the Forge: Baffling Data Screed (War-Form Mantles) ----
RULES[norm('Lords of the Forge')] = { install(game, p) { let used = new Set(), turn = -1;
  game.on('unitSelectedToShoot', async (g, u, who) => { if (who !== p || u.owner !== p || u.battleShocked || !U.unitKeywords(u).has('TECH-PRIEST')) return; if (turn !== g.turn) { used = new Set(); turn = g.turn; }
    const cands = g.units.filter(e => e.owner !== p && e.location === 'battlefield' && U.alive(e).length && U.unitKeywords(e).has('VEHICLE') && !used.has(e) && g.unitDist(u, e) <= 12 + 1e-9);
    if (!(await g.ask('useBaffling', p, { unit: u }, () => false))) return;
    const r = g.dice.d6(); await g.notify(`Baffling Data Screed (${u.name}): dado ${r} (necesita 2+).`, p); if (r < 2) return;
    const opts = []; if (cands.length) opts.push('Un VEHICLE enemigo a 12" hace battle-shock con -1'); opts.push('Sus ataques a distancia no impiden que la unidad esté hidden');
    const c = opts.length === 1 ? opts[0] : await g.ask('chooseAbilityOption', p, { unit: u, ability: 'Baffling Data Screed', options: opts }, () => opts[0]); const ch = opts.includes(c) ? c : opts[0];
    if (/hidden/.test(ch)) { await g.notify(`Baffling Data Screed: los ataques a distancia de ${u.name} no le impiden estar hidden.`, p); mkEff(g, p, 'Baffling Data Screed (hidden)', u, [{ k: 'unit.flag', flag: 'keepHidden', val: true }], 'phase'); return; }
    const t = cands.length === 1 ? cands[0] : await g.ask('selectBaffleTarget', p, { options: cands, unit: u }, () => cands[0]); const tg = cands.includes(t) ? t : cands[0]; used.add(tg);
    await g.notify(`Baffling Data Screed: ${tg.name} hace un test de Battle-shock con -1.`, p); const bs = U.battleShockRoll(tg, { twoD6: () => g.dice.twoD6() - 1 }); await g.notify(`${tg.name}: test de Battle-shock ${bs.roll} → ${bs.success ? 'superado' : 'fallado'}.`, p); if (!bs.success) await g.trigger('battleShockFailed', tg); }); } };
RULES[norm('Advanced Acquisition Cadre')] = { install(game, p) { game.on('unitSelectedToShoot', async (g, u, who) => { if (who !== p || u.owner !== p || !(kwHas(u, 'PATHFINDER TEAM') || kwHas(u, 'STEALTH BATTLESUITS') || /^(PATHFINDER TEAM|STEALTH BATTLESUITS)$/i.test(u.name))) return;
  await g.notify(`Expert Fieldcraft: los ataques a distancia de ${u.name} no le impiden estar hidden.`, p); mkEff(g, p, 'Expert Fieldcraft', u, [{ k: 'unit.flag', flag: 'keepHidden', val: true }], 'phase'); }); } };
RULES[norm('Dread Mob')] = { install(game, p) { const ok = u => u.owner === p && U.unitKeywords(u).has('ORKS') && U.unitKeywords(u).has('WALKER') && !U.unitKeywords(u).has('TITANIC'); let two = new Set();
  const sel = async (g, u, who) => { if (who !== p || !ok(u)) return; const opts = ['No usar', 'Un D6', 'Dos D6 (después hace una tirada de peligro)']; const c = await g.ask('chooseAbilityOption', p, { unit: u, ability: 'Try Dat Button!', options: opts }, () => opts[1]); const i = opts.indexOf(c); if (i <= 0) return;
    const rolls = [g.dice.d6()]; if (i === 2) { let r2 = g.dice.d6(); while (r2 === rolls[0]) r2 = g.dice.d6(); rolls.push(r2); }
    const ops = [], txt = []; for (const r of rolls) { if (r <= 2) { ops.push({ k: 'wep.A', scope: 'all', n: 1 }); txt.push('+1 Ataques'); } else if (r <= 4) { ops.push({ k: 'atk.mod', scope: 'all', stat: 's', n: 2 }); txt.push('+2 Fuerza'); } else { ops.push({ k: 'atk.mod', scope: 'all', stat: 'ap', n: 1 }); txt.push('+1 AP'); } }
    await g.notify(`Try Dat Button! (${u.name}): dado(s) ${rolls.join(' y ')} → ${txt.join(' y ')} hasta el final de la fase.`, p); mkEff(g, p, 'Try Dat Button!', u, ops, 'phase'); if (i === 2) two.add(u); };
  game.on('unitSelectedToShoot', sel); game.on('unitSelectedToFight', sel);
  const haz = async (g, u) => { if (!two.has(u)) return; two.delete(u); if (!U.alive(u).length) return; await g.notify(`Try Dat Button!: ${u.name} ha atacado y hace una tirada de peligro.`, p); const h = require('./attack').hazardRolls(g.ctx(), u, 1); await g.notify(`${u.name}: peligro ${h.rolls.join(',')} → ${h.mortal} mortal(es).`, p); await g.flushDestroyed(); };
  game.on('afterShooting', haz); game.on('afterFight', haz); } };
// ---- Lote 47 ----
RULES[norm('Guardian Battlehost')] = battleEff('Defend at All Costs', u => [...U.unitKeywords(u)].some(k => /^(DIRE AVENGERS?|GUARDIANS?|SUPPORT WEAPONS?|WAR WALKERS?)$/.test(k)), [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1, cond: { objEither: true } }]);
RULES[norm('Host of Ascension')] = { install(game, p) { game.on('unitSetUp', async (g, u, who) => { if (u.owner !== p || !U.unitKeywords(u).has('GENESTEALER CULTS')) return;
  await g.notify(`A Perfect Ambush: ${u.name} llega como refuerzo; sus armas tienen SUSTAINED HITS 1 e IGNORES COVER hasta el final de tu próxima fase de Combate.`, p);
  mkEff(g, p, 'A Perfect Ambush', u, [{ k: 'atk.abil', scope: 'all', abil: 'SUSTAINED HITS 1' }, { k: 'atk.abil', scope: 'all', abil: 'IGNORES COVER' }], 'turn'); }); } };
const advSix = (name, test, extra) => ({ install(game, p) { game.on('unitAdvancing', async (g, u, who) => { if (u.owner !== p || !test(u)) return;
  await g.notify(`${name}: ${u.name} no hace tirada de avance; suma 6" a su Move hasta el final de la fase.`, p);
  mkEff(g, p, name, u, [{ k: 'unit.flag', flag: 'noAdvRoll', val: true }, { k: 'unit.stat', stat: 'M', n: 6 }], 'phase'); if (extra) extra(g, u); }); } });
RULES[norm('Hammer of the Emperor')] = advSix('Iron Tread', u => kwHas(u, 'SQUADRON'));
RULES[norm('Sanctic Spearhead')] = advSix('Mailed Fist', u => kwHas(u, 'GREY KNIGHTS', 'VEHICLE'), (g, u) => mkEff(g, u.owner, 'Mailed Fist (ASSAULT)', u, [{ k: 'atk.abil', scope: 'ranged', abil: 'ASSAULT' }], 'turn'));
RULES[norm('Hearthband')] = { install(game, p) { const elite = u => /^(KAHL|EINHYR HEARTHGUARD|UTHAR THE DESTINED)\b/i.test(u.name) || kwHas(u, 'KAHL') || kwHas(u, 'EINHYR HEARTHGUARD') || kwHas(u, 'UTHAR THE DESTINED');
  const G = require('./geom'); const okT = (g, a, m, t) => { if (!t) return false; if (g.engagedWith && g.engagedWith(a).includes(t)) return true; if (!m) return false; const dist = u2 => Math.min(...U.alive(u2).map(x => G.hdist(m, x))); const dt = dist(t); return !g.units.some(e => e !== t && e.owner === t.owner && e.location === 'battlefield' && U.alive(e).length && dist(e) < dt - 1e-9); };
  game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && U.unitKeywords(x).has('LEAGUES OF VOTANN'))) { const ops = [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 1, cond: { fn: okT } }]; if (elite(u)) ops.push({ k: 'atk.mod', scope: 'all', stat: 'ap', n: 1, cond: { fn: okT } }); mkEff(g, p, 'Methodical Annihilation', u, ops, 'battle'); } }); } };
// ---- Lote 48 ----
RULES[norm('Brandfast Oathband')] = battleEff('Firebase Control', u => kwHas(u, 'LEAGUES OF VOTANN', 'INFANTRY'),
  [{ k: 'atk.abil', scope: 'ranged', abil: 'SUSTAINED HITS 1', cond: { fn: (g, a) => { const G = require('./geom'); const tr = g.units.filter(x => x !== a && x.owner === a.owner && x.location === 'battlefield' && U.alive(x).length && kwHas(x, 'LEAGUES OF VOTANN', 'TRANSPORT')); return U.alive(a).length > 0 && tr.some(t => U.alive(a).every(m => U.alive(t).some(tm => G.hdist(m, tm) <= 6 + 1e-9))); } } }]);
RULES[norm('Corsair Coterie')] = { install(game, p) { const T = require('./terrain');
  game.on('unitMoved', async (g, u, type) => { if (u.owner === p || u.location !== 'battlefield' || !['normal', 'advance', 'fallback', 'charge'].includes(type)) return; await rr(g, u); });
  game.on('chargeMoveEnded', async (g, u) => { if (u.owner !== p) await rr(g, u); });
  game.on('endOfPhase', async (g) => { if (g.updateObjectives) g.updateObjectives(); for (const ob of g.scenario.objectives || []) { if (ob.controller !== p || ob.secured === p) continue;
    if (g.units.some(x => x.owner === p && x.location === 'battlefield' && U.unitKeywords(x).has('ANHRATHE') && U.alive(x).some(m => T.inRange(m, ob, g.scenario)))) { ob.secured = p; await g.notify(`Void Thieves: el objetivo ${ob.id ?? ''} permanece bajo tu control hasta que el Nivel de Control del rival sea mayor que el tuyo al final de una fase.`, p); } } });
  const rr = async (g, u) => { if (!U.alive(u).length) return; if (g.updateObjectives) g.updateObjectives();
    if (!(g.scenario.objectives || []).some(o => o.controller === p && U.alive(u).some(m => T.inRange(m, o, g.scenario)))) return;
    const r = g.dice.d6(); await g.notify(`Relentless Raiders: ${u.name} terminó su movimiento a alcance de un objetivo que controlas: dado ${r} (necesita 2+).`, p); if (r < 2) return;
    const n = g.dice.expr('D3'); await g.notify(`Relentless Raiders: ${u.name} sufre ${n} heridas mortales.`, p); require('./attack').mortalWounds(g.ctx(), u, n); await g.flushDestroyed(); }; } };
RULES[norm('Unending Swarm')] = { install(game, p) { let lost = new Set();
  game.on('modelDestroyed', async (g, m) => { const u = m && m.unit; if (u && u.owner === p && g.phase === 'shooting' && g.active !== p && U.unitKeywords(u).has('ENDLESS MULTITUDE')) lost.add(u); });
  game.on('afterShooting', async (g, e) => { if (e.owner === p) return; const us = [...lost]; lost = new Set(); for (const u of us) { if (!U.alive(u).length || u.location !== 'battlefield') continue;
    if (!(await g.ask('useSurge', p, { unit: u }, () => true))) continue; if (g.offerStratagemWindow) await g.offerStratagemWindow('surge.before', p, { unit: u, active: g.active }); let d = g.dice.d6(); if (u.flags.surgeRR && await g.ask('rerollSurge', p, { unit: u, value: d }, () => d < 4)) { const d2 = g.dice.d6(); await g.notify(`${u.name}: repites la tirada de surge (${d} → ${d2}).`, p); d = d2; } await g.notify(`Insurmountable Odds: ${u.name} hace un movimiento de surge de hasta ${d}".`, p); await g.surgeMove(u, p, d); } }); } };
// ---- Shadow Legion: Thralls of the First Prince (keywords) y First Prince of Chaos (marcas por unidad) ----
// Disciples of Be'lakor: Deep Strike (solo modelos HERETIC ASTARTES) y Dark Pacts (ver armyrules.js, shadowDP)
RULES[norm('Shadow Legion')] = { install(game, p) {
  game.on('startOfBattle', async g => {
    const mine = g.units.filter(x => x.owner === p);
    for (const u of mine) { const isH = kwHas(u, 'HERETIC ASTARTES') || /^be.?lakor$/i.test(String(u.name)), isD = kwHas(u, 'LEGIONES DAEMONICA'); const ops = [];
      if ((isH || isD) && !kwHas(u, 'SHADOW LEGION')) ops.push({ k: 'unit.addKw', kw: 'SHADOW LEGION' }); if (isH && !kwHas(u, 'UNDIVIDED')) ops.push({ k: 'unit.addKw', kw: 'UNDIVIDED' }); if (ops.length) mkEff(g, p, 'Thralls of the First Prince', u, ops, 'battle'); }
    for (const u of mine.filter(x => kwHas(x, 'SHADOW LEGION'))) { const ops = [];
      if (kwHas(u, 'KHORNE')) { ops.push({ k: 'unit.elig', do: 'shoot', after: 'advanced' }, { k: 'unit.elig', do: 'declare a charge', after: 'advanced' }); }   // Murderer's Cowl
      if (kwHas(u, 'NURGLE')) ops.push({ k: 'def.mod', stat: 'to wound', n: -1, cond: 'S>T' });   // Gloam Rot
      if (kwHas(u, 'SLAANESH')) ops.push({ k: 'unit.flag', flag: 'noSnapTarget', val: true });   // Shadow's Caress
      if (kwHas(u, 'TZEENTCH')) ops.push({ k: 'def.mod', stat: 'to hit', n: -1, scope: 'melee' });   // Penumbral Puppetry (v1.7): -1 a impactar los ataques cuerpo a cuerpo
      if (kwHas(u, 'UNDIVIDED')) { (u.flags ||= {}).darkPactsGranted = true;   // Disciples of Be'lakor: Dark Pacts aunque la Facción no sea HERETIC ASTARTES (BE'LAKOR supera el test automáticamente)
        if (kwHas(u, 'HERETIC ASTARTES')) ops.push({ k: 'unit.abil', abil: 'DEEP STRIKE' }); }   // «SHADOW LEGION HERETIC ASTARTES models in this unit have the Deep Strike ability»
      if (ops.length) mkEff(g, p, 'First Prince of Chaos', u, ops, 'battle'); } });
  // Penumbral Puppetry (v1.7): en la fase de Disparo rival, cuando una unidad enemiga es seleccionada para disparar, tus unidades SHADOW LEGION TZEENTCH a más de 12" de ella tienen Stealth hasta que haya disparado
  game.on('unitSelectedToShoot', async (g, shooter, who) => { if (shooter.owner === p || g.active === p) return; const eff = [];
    for (const u of g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && kwHas(x, 'SHADOW LEGION', 'TZEENTCH') && g.unitDist(x, shooter) > 12 + 1e-9)) eff.push(mkEff(g, p, 'Penumbral Puppetry', u, [{ k: 'unit.abil', abil: 'STEALTH' }], 'phase'));
    if (eff.length) { let fin = false; g.on('afterShooting', async (g2, u2) => { if (fin || u2 !== shooter) return; fin = true; eff.forEach(endEff); }); } }); } };
// ---- Cursed Legion: Cold Fervour (2ª frase) ----
RULES[norm('Cursed Legion')] = { install(game, p) { let turn = -1, done = false, pre = new Map();
  const isDC = u => u.owner === p && U.unitKeywords(u).has('DESTROYER CULT');
  const snap = async (g, u, who) => { if (!isDC(u)) return; pre = new Map(); for (const e of g.units.filter(x => x.owner !== p && x.location === 'battlefield' && U.alive(x).length)) pre.set(e, U.strengthState(e).belowHalf); };
  const chk = async (g, u) => { if (!isDC(u)) return; if (turn !== g.turn) { turn = g.turn; done = false; } if (done) return;
    const hit = [...pre.keys()].some(e => !U.alive(e).length || (!pre.get(e) && U.strengthState(e).belowHalf)); if (!hit) return; done = true;
    await g.notify(`Cold Fervour: ${u.name} destruyó una unidad o la dejó Below Half-strength; los NECRONS amigos (salvo DESTROYER CULT, MONSTER y TITANIC) suman +2 a la Fuerza de sus armas hasta el final del turno.`, p);
    for (const f of g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('NECRONS') && !['DESTROYER CULT', 'MONSTER', 'TITANIC'].some(k => U.unitKeywords(x).has(k))))
      mkEff(g, p, 'Cold Fervour', f, [{ k: 'atk.mod', scope: 'all', stat: 's', n: 2 }], 'turn'); };
  game.on('unitSelectedToShoot', snap); game.on('unitSelectedToFight', snap); game.on('afterShooting', chk); game.on('afterFight', chk); } };
// v1.7: «Friendly NEKROSOR AMMENTAR models have Strategic Commander.» (Annihilation Legion · Annihilation Protocol / Cursed Legion · Cold Fervour): el WARLORD con la habilidad da 1 CP al inicio de cada ronda (ver armyrules.js)
for (const dn of ['Annihilation Legion', 'Cursed Legion']) { const base = RULES[norm(dn)]; RULES[norm(dn)] = Object.assign({}, base, { install(game, p) { base.install(game, p);
  game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && U.unitKeywords(x).has('NEKROSOR AMMENTAR'))) (u.flags ||= {}).strategicCommander = true; }); } }); }

// ---- Auxiliary Cadre: Integrated Command Structure ----
reconRule('Auxiliary Cadre', 'prey-marked', u => { const k = U.unitKeywords(u); return k.has('KROOT') || /^VESPID STINGWINGS$/.test(String(u.name).toUpperCase()) || k.has('VESPID STINGWINGS'); }, 24);   // v1.7: 24" (antes 12")
{ const base = RULES[norm('Auxiliary Cadre')];
  RULES[norm('Auxiliary Cadre')] = { install(game, p) { base.install(game, p); const G = require('./geom');
    game.on('unitSelectedToShoot', async (g, u, who) => { if (who !== p || u.owner !== p) return; const k = U.unitKeywords(u); if (!(k.has('KROOT') || k.has('VESPID STINGWINGS') || /^VESPID STINGWINGS$/.test(String(u.name).toUpperCase()))) return;
      const near = g.units.some(s => s.owner === p && s.location === 'battlefield' && U.alive(s).length && (U.unitKeywords(s).has('GHOSTKEEL BATTLESUIT') || U.unitKeywords(s).has('STEALTH BATTLESUITS') || U.unitKeywords(s).has('PATHFINDER TEAM') || /^PATHFINDER TEAM$/.test(String(s.name).toUpperCase())) && U.alive(s).some(sm => U.alive(u).some(m => G.hdist(sm, m) <= 9 + 1e-9)));   // v1.7: 9" y PATHFINDER TEAM
      if (!near) return; await g.notify(`Localised Stealth Projectors: los ataques de ${u.name} no le impiden estar hidden.`, p); mkEff(g, p, 'Localised Stealth Projectors', u, [{ k: 'unit.flag', flag: 'keepHidden', val: true }], 'phase'); }); } }; }
// ---- Assimilation Swarm / Feed the Swarm ----
RULES[norm('Assimilation Swarm')] = {
  install(game, p) {
    game.on('startOfCommand', async (g, who) => { if (who !== p) return; const done = new Set();
      for (const h of g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('HARVESTER'))) {
        const cands = g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && !done.has(x) && U.unitKeywords(x).has('TYRANIDS') && g.unitDist(h, x) <= 6 + 1e-9 );
        const ok = cands.filter(x => U.alive(x).some(m => m.wounds < m.prof.W) || x.models.some(m => m.destroyed && !U.modelKw(m).includes('CHARACTER') && U.unitKeywords(x).has('INFANTRY'))); if (!ok.length) continue;
        const q = await g.ask('selectFriendlyUnit', p, { units: ok.concat([null]), reason: 'Feed the Swarm (' + h.name + ')', optional: true }, () => ok[0]); if (!q || !ok.includes(q)) continue; done.add(q);
        const wnd = U.alive(q).filter(m => m.wounds < m.prof.W), dead = q.models.filter(m => m.destroyed && !U.modelKw(m).includes('CHARACTER') && U.unitKeywords(q).has('INFANTRY'));
        const opts = []; if (wnd.length) opts.push('Un modelo recupera hasta D3+1 heridas'); if (dead.length) opts.push(U.unitKeywords(q).has('ENDLESS MULTITUDE') ? 'Devolver hasta 3 modelos destruidos' : 'Devolver 1 modelo destruido');
        const c = await g.ask('chooseAbilityOption', p, { unit: q, ability: 'Feed the Swarm', options: opts }, () => opts[0]); const o = opts.includes(c) ? c : opts[0];
        if (/recupera/.test(o)) { const m = wnd[0]; const d3 = g.dice.expr('D3') + 1; await g.notify(`Feed the Swarm: un modelo de ${q.name} va a recuperar hasta ${d3} heridas (D3+1).`, p); m.wounds = Math.min(m.prof.W, m.wounds + d3); }
        else { const nBack = U.unitKeywords(q).has('ENDLESS MULTITUDE') ? 3 : 1; await g.notify(`Feed the Swarm: hasta ${nBack} modelo(s) destruido(s) vuelven a ${q.name} con todas sus heridas.`, p); let back = 0; for (const m of dead) { if (back >= nBack) break; const pos = E.returnSlot(g, q, m); if (!pos) break; m.x = pos.x; m.y = pos.y; m.destroyed = false; m.wounds = m.prof.W; m.onBattlefield = true; m.pendingRemoval = false; back++; } }
      } });
  },
};

// ---- Alien Hunters / Deathwatch Mission Tactics ----
RULES[norm('Alien Hunters')] = {
  install(game, p) {
    const T = { 'Furor Tactics': [{ k: 'atk.abil', scope: 'all', abil: 'SUSTAINED HITS 1' }], 'Malleus Tactics': [{ k: 'atk.abil', scope: 'all', abil: 'LETHAL HITS' }], 'Purgatus Tactics': [{ k: 'atk.abil', scope: 'all', abil: 'PRECISION ON CRITICAL WOUND' }] };
    const st = game.players[p].tactics = { used: new Set(), effs: [], T };
    game.on('startOfCommand', async (g, who) => { if (who !== p) return; for (const e of st.effs) endEff(e); st.effs = []; g.activeEffects = (g.activeEffects || []).filter(e => !e.ended);
      const avail = Object.keys(T).filter(n => !st.used.has(n)); if (!avail.length) return; const opts = avail.concat(['Ninguna']);
      const c = await g.ask('chooseAbilityOption', p, { ability: 'Deathwatch Mission Tactics', options: opts }, () => opts[0]); const n = opts.includes(c) ? c : opts[0]; if (n === 'Ninguna') return;
      st.used.add(n); await g.notify(`Deathwatch Mission Tactics: ${n} activa para tus unidades DEATHWATCH hasta tu próxima fase de Mando.`, p);
      for (const u of g.units.filter(x => x.owner === p && U.alive(x).length && U.unitKeywords(x).has('DEATHWATCH'))) st.effs.push(mkEff(g, p, n, u, T[n], 'battle')); });
  },
};
// ---- Shield Host / Martial Mastery ----
RULES[norm('Shield Host')] = {
  install(game, p) {
    const T = { 'Críticos 5+ (Martial Ka’tah)': [{ k: 'atk.crit', what: 'hit', n: 5, scope: 'melee' }], 'AP +1 melee (Martial Ka’tah)': [{ k: 'atk.mod', scope: 'melee', stat: 'ap', n: 1 }] };
    const st = { effs: [] };
    const hasKatah = u => (u.components || [u]).some(x => ((x.sheet && x.sheet.rules && x.sheet.rules.abilities) || []).some(a => /martial ka.tah/i.test(a.name)));
    game.on('startOfRound', async g => { for (const e of st.effs) endEff(e); st.effs = []; g.activeEffects = (g.activeEffects || []).filter(e => !e.ended);
      const opts = Object.keys(T).concat(['Ninguna']); const c = await g.ask('chooseAbilityOption', p, { ability: 'Martial Mastery', options: opts }, () => opts[0]); const n = opts.includes(c) ? c : opts[0]; if (n === 'Ninguna') return;
      await g.notify(`Martial Mastery: ${n} hasta el inicio de la próxima ronda de batalla para tus unidades ADEPTUS CUSTODES con Martial Ka’tah.`, p);
      for (const u of g.units.filter(x => x.owner === p && U.alive(x).length && U.unitKeywords(x).has('ADEPTUS CUSTODES') && hasKatah(x))) st.effs.push(mkEff(g, p, n, u, T[n], 'battle')); });
  },
};

// ---- Synaptic Nexus / Synaptic Imperatives (beneficio mientras la unidad TYRANIDS está en Synapse Range) ----
RULES[norm('Synaptic Nexus')] = {
  install(game, p) {
    const T = { 'Synaptic Augmentation': [{ k: 'unit.inv', x: 5 }], 'Surging Vitality': [{ k: 'unit.flag', flag: 'advRollBonus', val: 1 }, { k: 'unit.chargeMod', n: 1 }], 'Goaded to Slaughter': [{ k: 'atk.mod', scope: 'melee', stat: 'to hit', n: 1 }] };
    const st = game.players[p].imperatives = { used: new Set(), active: null, effs: new Map() };
    st.over = new Map();   // Imperative Dominance: Imperativo activo para esa unidad en lugar de cualquier otro
    game.synImp = { names: Object.keys(T), override: (u, name) => { st.over.set(u, name); refresh(); } };
    const refresh = () => { if (!st.active && !st.over.size) return;
      for (const u of game.units.filter(x => x.owner === p && U.alive(x).length && U.unitKeywords(x).has('TYRANIDS'))) { const inR = game.synapseRange ? !!game.synapseRange(u) : false; const cur = st.effs.get(u); const want = st.over.get(u) || st.active;
        if (cur && (!inR || cur._imp !== want)) { endEff(cur); st.effs.delete(u); }
        if (inR && want && !st.effs.get(u)) { const e = mkEff(game, p, want, u, T[want], 'battle'); e._imp = want; st.effs.set(u, e); } }
      game.activeEffects = (game.activeEffects || []).filter(e => !e.ended); };
    game.on('startOfCommand', async (g, who) => { if (who === p && st.over.size) { st.over.clear(); refresh(); } });
    game.on('startOfRound', async g => { for (const e of st.effs.values()) endEff(e); st.effs.clear(); st.active = null; g.activeEffects = (g.activeEffects || []).filter(e => !e.ended);
      const avail = Object.keys(T).filter(n => !st.used.has(n)); if (!avail.length) return; const opts = avail.concat(['Ninguno']);
      const c = await g.ask('chooseAbilityOption', p, { ability: 'Synaptic Imperatives', options: opts }, () => opts[0]); const n = opts.includes(c) ? c : opts[0]; if (n === 'Ninguno') return;
      st.used.add(n); st.active = n; await g.notify(`Synaptic Imperatives: ${n} activo hasta el final de la ronda para tus unidades TYRANIDS dentro del Synapse Range.`, p); refresh(); });
    game.on('endOfRound', async g => { for (const e of st.effs.values()) endEff(e); st.effs.clear(); st.active = null; g.activeEffects = (g.activeEffects || []).filter(e => !e.ended); });
    for (const ev of ['startOfCommand', 'startOfMovement', 'startOfShooting', 'startOfCharge', 'startOfFight', 'unitMoved', 'unitSelectedToShoot', 'unitSelectedToFight', 'unitSelectedToMove', 'targetsSelected']) game.on(ev, async () => refresh());
  },
};

// ---- Seer Council / Strands of Fate (dados de destino) ----
RULES[norm('Seer Council')] = {
  install(game, p) {
    const VAL = { 'Presentiment of Dread': 1, 'Forewarned': 2, 'Unshrouded Truth': 3, 'Fate Inescapable': 4, 'Isha’s Fury': 5, 'Isha\'s Fury': 5, 'Psychic Shield': 6 };
    const N = { INCURSION: 3, 'STRIKE FORCE': 6, ONSLAUGHT: 9 };
    const pool = game.players[p].fateDice = [];
    game.on('startOfRound', async g => { if (g.round !== 1) return; const n = N[bsize(g)] || 6; for (let i = 0; i < n; i++) pool.push(g.dice.d6()); pool.sort();
      await g.notify(`Strands of Fate: generas ${n} dados de destino: ${pool.join(', ')}.`, p); });
    (game.cpReducers ||= []).push(async (def, target, player, cost) => { if (player !== p) return 0; const v = VAL[def.name]; if (!v || !pool.includes(v)) return 0;
      const yes = await game.ask('useCpReduce', p, { unit: target, ability: 'Strands of Fate', stratagem: def.name }, () => true); if (!yes) return 0;
      pool.splice(pool.indexOf(v), 1); await game.notify(`Strands of Fate: descartas un dado de destino ${v}; ${def.name} cuesta −1PC (quedan: ${pool.join(', ') || '—'}).`, p); return 1; });
  },
};

// ---- Haloscreed Battle Clade / Noospheric Transference ----
RULES[norm('Haloscreed Battle Clade')] = {
  install(game, p) {
    const OV = E.OVERRIDES;
    const MAX = { INCURSION: 1, 'STRIKE FORCE': 2, ONSLAUGHT: 3 }; const st = game.players[p].halo = { effs: [] };
    game.on('startOfCommand', async (g, who) => { if (who !== p) return; for (const e of st.effs) endEff(e); st.effs = []; g.activeEffects = (g.activeEffects || []).filter(e => !e.ended);
      const pool = g.units.filter(x => x.owner === p && U.alive(x).length && U.unitKeywords(x).has('ADEPTUS MECHANICUS')); if (!pool.length) return; const max = MAX[bsize(g)] || 2; const ch = [];
      while (pool.length && ch.length < max) { const q = await g.ask('selectFriendlyUnit', p, { units: ch.length ? pool.concat([null]) : pool, reason: 'Noospheric Transference', optional: ch.length > 0 }, () => (ch.length ? null : pool[0])); if (!q || !pool.includes(q)) break; pool.splice(pool.indexOf(q), 1); ch.push(q); }
      if (!ch.length) return; const names = Object.keys(OV); const c = await g.ask('chooseAbilityOption', p, { ability: 'Override', options: names }, () => names[0]); const n = names.includes(c) ? c : names[0];
      await g.notify(`Noospheric Transference: ${ch.map(x => x.name).join(', ')} ganan HALO OVERRIDE y la Override «${n}» hasta tu próxima fase de Mando.`, p);
      for (const u of ch) { st.effs.push(mkEff(g, p, 'Noospheric Transference', u, [{ k: 'unit.addKw', kw: 'HALO OVERRIDE' }], 'battle')); st.effs.push(mkEff(g, p, n, u, OV[n], 'battle')); } });
  },
};

const COMBINE = {};   // reglas bespoke que se SUMAN a lo que se lee del texto del destacamento
// ---- Kult of Speed / Adrenaline Junkies-Speed Freeks: al avanzar/retirarse ----
COMBINE[norm('Kult of Speed')] = ({ covers: /advance\]? \/ \[?fall-back|eligible to declare a charge/i,
  install(game, p) {
    game.on('unitSelectedToMove', async (g, u, type, who) => { if (u.owner !== p || !['advance', 'fallback'].includes(type) || !U.unitKeywords(u).has('SPEED FREEKS')) return;
      await g.notify(`Kult of Speed: ${u.name} va a ${type === 'advance' ? 'avanzar' : 'retirarse'}; hasta el final del turno sus ataques a distancia tienen [ASSAULT] y el movimiento no le impide ser elegible para declarar una carga.`, p);
      mkEff(g, p, 'Kult of Speed', u, [{ k: 'atk.abil', scope: 'ranged', abil: 'ASSAULT' }, { k: 'unit.elig', do: 'declare a charge', after: type === 'advance' ? 'advanced' : 'fellback' }], 'turn'); });
  },
});
// ---- Bridgehead Strike: unidad MILITARUM TEMPESTUS puesta en juego este turno ----
for (const n of ['Gladius Task Force', 'Assault Brethren', 'Devastator Brethren', 'Tactical Brethren', 'Blade of Ultramar']) COMBINE[norm(n)] = ({ covers: /additional time per battle/i, install() {} });   // implementado en armyrules.js (Combat Doctrines: usedN / extraSpecific / extraAny)
COMBINE[norm('Phobos Shock Force')] = ({ covers: /end of your movement phase, if a friendly \[?phobos\]? unit is hidden/i,
  install(game, p) {
    game.on('endOfMovement', async (g, who) => { if (who !== p) return; const T9 = require('./terrain');
      for (const u of g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && kwHas(x, 'PHOBOS'))) {
        if (!U.alive(u).every(m => T9.isHidden(m, g.scenario, g.env().turnInfo))) continue;
        mkEff(g, p, 'Vanguard Ambushers', u, [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 1 }], 'turn'); await g.notify(`Vanguard Ambushers: ${u.name} está oculta; sus ataques pueden repetir tiradas de herida de 1 hasta el final del turno.`, p); } }); } });
COMBINE[norm('Servants of Change')] = ({ covers: /while a friendly \[?mutant\]? unit is shooting, enemy units have \+6/i,
  install(game, p) {
    let effs = [];
    game.on('unitSelectedToShoot', async (g, u, who) => { if (who !== p || u.owner !== p || !kwHas(u, 'MUTANT')) return;
      effs = g.units.filter(x => x.owner !== p && x.location === 'battlefield').map(e => mkEff(g, p, 'All-Seeing Mutant Hordes', e, [{ k: 'unit.detection', n: 6 }], 'phase'));
      await g.notify(`All-Seeing Mutant Hordes: mientras ${u.name} dispara, las unidades enemigas tienen +6" de alcance de detección.`, p); });
    game.on('afterShooting', async (g, su) => { if (su.owner !== p) return; for (const e of effs) { if (e && e.duration !== 'expired') { e.duration = 'expired'; (e.undo || []).forEach(f => f()); e.undo = []; } } effs = []; }); } });
COMBINE[norm('Army of Faith')] = ({ covers: /up to two acts of faith per phase/i, install() {} });   // implementado en armyrules.js (Acts of Faith: segundo Acto de Fe por fase)
COMBINE[norm('Freeblade Company')] = ({ covers: /regains 1 lost wound/i,
  install(game, p) { game.on('startOfCommand', async (g, who) => { if (who !== p) return; let n = 0;
    for (const u of g.units.filter(x => x.owner === p && x.location !== 'gone' && kwHas(x, 'IMPERIAL KNIGHTS'))) for (const m of U.alive(u)) if (m.wounds > 0 && m.wounds < m.prof.W) { m.wounds += 1; n++; }
    if (n) await g.notify(`Freeblade Company: ${n} modelo(s) IMPERIAL KNIGHTS recuperan 1 herida perdida.`, p); }); } });
COMBINE[norm('Sekhetar Cohort')] = ({ covers: /while a friendly \[?sekhetar robots\]? unit is within 12|following ability|^infusion \(aura\):?$/i,
  install(game, p) {   // Infusion (Aura) concedida a las unidades THOUSAND SONS PSYKER: SEKHETAR ROBOTS a 12" de una de ellas → ataques cuerpo a cuerpo con +1 WS
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'SEKHETAR ROBOTS')))
      mkEff(g, p, 'Infusion (Aura)', u, [{ k: 'atk.mod', scope: 'melee', stat: 'ws', n: 1, cond: { fn: (gg, att) => gg.units.some(f => f !== att && f.owner === p && f.location === 'battlefield' && U.alive(f).length && kwHas(f, 'THOUSAND SONS') && kwHas(f, 'PSYKER') && gg.unitDist(att, f) <= 12 + 1e-9) } }], 'battle'); }); } });
COMBINE[norm('Champions of Fenris')] = ({ covers: /countercharge|following ability/i,
  install(game, p) { game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'ADEPTUS ASTARTES') && kwHas(x, 'CHARACTER'))) stratRule(g, u, { names: ['HEROIC INTERVENTION'], per: 'round', delta: 1, label: 'Countercharge' }); }); } });   // (una vez por ronda, por unidad) Heroic Intervention sobre esta unidad: -1 PC
COMBINE[norm('Marshals Household')] = ({ covers: /if a friendly \[?sword brethren squad\]? unit is within range of an objective/i,
  install(game, p) { game.on('unitSelectedToFight', async (g, u) => { if (u.owner !== p || !kwHas(u, 'SWORD BRETHREN SQUAD') || !(g.inObjectiveRange && g.inObjectiveRange(u))) return;
    mkEff(g, p, 'Marshal’s Household', u, [{ k: 'wep.A', scope: 'melee', n: 1 }], 'phase'); await g.notify(`Marshal’s Household: ${u.name} está en alcance de un objetivo; sus ataques cuerpo a cuerpo tienen +1 A en esta fase.`, p); }); } });
COMBINE[norm('Encarmine Speartip')] = ({ covers: /the tactical doctrine is active for \[?sanguinary guard\]? units/i,
  install(game, p) { game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'SANGUINARY GUARD'))) mkEff(g, p, 'Encarmine Speartip', u, [{ k: 'doctrine.on', d: 'tactical', extra: true }], 'battle'); }); } });
COMBINE[norm('Shadowmark Talon')] = ({ covers: /-3[”"] detection range|unparalleled tactician/i,
  install(game, p) { game.on('startOfBattle', async g => { const mine = g.units.filter(x => x.owner === p);
    for (const u of mine.filter(x => kwHas(x, 'PHOBOS') || kwHas(x, 'SCOUT SQUAD'))) mkEff(g, p, 'Shadowmark Talon', u, [{ k: 'unit.detection', n: -3 }], 'battle');
    const b = mine.find(x => x.location !== 'gone'); if (b) stratRule(g, b, { names: ['INTO DARKNESS'], per: 'round', delta: 1, other: true, label: 'Unparalleled Tactician' }); }); } });   // (una vez por ronda, por ejército) Into Darkness -1 PC
const detectMark = (name, bearerOk, label, status) => ({ covers: new RegExp('this unit can select one \\[?visible\\]? enemy unit within 12|(?:while a unit|enemy unit) is ' + status + '|have the following ability|^' + label + ':?', 'i'),
  install(game, p) { const marked = new Set();   // un enemigo ya marcado en esta fase no vuelve a marcarse
    game.on('unitSelectedToShoot', async (g, u, who) => { if (who !== p || u.owner !== p || !bearerOk(u) || !U.alive(u).length) return; const G0 = require('./geom'), T = require('./terrain'), env = g.env();
      const foes = g.units.filter(f => f.owner !== p && f.location === 'battlefield' && U.alive(f).length && !marked.has(f.id + ':' + g.turn) && U.alive(u).some(sm => U.alive(f).some(t => G0.hdist(sm, t) <= 12 + 1e-9 && T.unitVisible(sm, f, env)))); if (!foes.length) return;
      const c = await g.ask('selectEnemyUnit', p, { units: foes, reason: label + ': ' + status + ' (+3" de alcance de detección)' }, () => foes[0]); if (!foes.includes(c)) return; marked.add(c.id + ':' + g.turn);
      mkEff(g, p, name, c, [{ k: 'unit.detection', n: 3 }], 'phase'); await g.notify(`${label}: ${c.name} queda ${status} (+3" de alcance de detección) durante esta fase.`, p); }); } });
COMBINE[norm('Subversion Assets')] = detectMark('Transhuman Perception', u => kwHas(u, 'PHOBOS') || kwHas(u, 'SCOUT SQUAD'), 'Transhuman Perception', 'detected');
COMBINE[norm('Chorus of Condemnation')] = detectMark('Condemnatory Psalms', u => kwHas(u, 'ADEPTA SORORITAS') && kwHas(u, 'INFANTRY') && kwHas(u, 'FLY'), 'Condemnatory Psalms', 'condemned');
COMBINE[norm('Gauntlet Task Force')] = ({ covers: /transport\]? unit has shot|assailed/i,
  install(game, p) {
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'ADEPTUS ASTARTES')))
      mkEff(g, p, 'Combined Deployment', u, [{ k: 'atk.abil', scope: 'all', abil: 'SUSTAINED HITS 1', cond: { fn: (gg, att, mod, tg) => !!(tg && tg.flags && tg.flags.assailedTurn === gg.turn && gg.tf(att).disembarked) } }], 'battle'); });
    game.on('afterShooting', async (g, su) => { if (su.owner !== p || !kwHas(su, 'ADEPTUS ASTARTES') || !kwHas(su, 'TRANSPORT')) return;
      const hit = [...((su.flags && su.flags.hitUnits) || [])].filter(f => f.owner !== p && U.alive(f).length && f.location === 'battlefield'); if (!hit.length) return;
      const c = await g.ask('selectEnemyUnit', p, { units: hit, reason: 'Combined Deployment: asaltada hasta el final del turno' }, () => hit[0]); if (!hit.includes(c)) return;
      c.flags.assailedTurn = g.turn; await g.notify(`Combined Deployment: ${c.name} queda asaltada hasta el final del turno; los ADEPTUS ASTARTES que desembarcaron este turno tienen Sustained Hits 1 contra ella.`, p); }); } });
COMBINE[norm('Godhammer Assault Force')] = ({ covers: /disembarked from a \[?transport\]? this turn|shock and awe/i,
  install(game, p) {
    // Shock and Awe (Codex SM, New Recruit 11e): ADEPTUS ASTARTES que desembarcó este turno → +1 al Hit en melé; al declarar carga, un objetivo elegido hace test de battle-shock.
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'ADEPTUS ASTARTES')))
      mkEff(g, p, 'Shock and Awe', u, [{ k: 'atk.mod', scope: 'melee', stat: 'to hit', n: 1, cond: { fn: (gg, att) => !!gg.tf(att).disembarked } }], 'battle'); });
    game.on('chargeTargetsSelected', async (g, cu, targets, who) => { if (cu.owner !== p || !kwHas(cu, 'ADEPTUS ASTARTES') || !g.tf(cu).disembarked || !U.alive(cu).length) return;
      const ts = (targets || []).filter(t => U.alive(t).length); if (!ts.length) return;
      const c = ts.length === 1 ? ts[0] : await g.ask('selectEnemyUnit', p, { units: ts, reason: 'Shock and Awe: objetivo de la carga que hace test de battle-shock' }, () => ts[0]); const v = ts.includes(c) ? c : ts[0];
      const psalm = cu.flags.psalmPrecentor ? 1 : 0, roll = g.dice.twoD6() - psalm, lds = U.alive(v).map(m => m.prof.Ld).filter(y => y != null), ok = lds.some(l => roll >= l);   // Battle-psalm Precentor (11e): -1 al test
      if (!ok) { v.battleShocked = true; await g.trigger('battleShockFailed', v); }
      await g.notify(`Shock and Awe: ${cu.name} ha desembarcado y declara carga; ${v.name} hace test de battle-shock (${roll}) → ${ok ? 'superado' : 'fallado'}.`, p); });
  } });
COMBINE[norm('Liberator Assault Group')] = ({ covers: /the red thirst|made a charge move this turn, until the end of the phase, add 2 to the strength/i,
  install(game, p) {   // The Red Thirst (Codex SM, New Recruit 11e)
    game.on('unitSelectedToFight', async (g, u) => { if (u.owner !== p || !kwHas(u, 'ADEPTUS ASTARTES') || !g.tf(u).charged || !U.alive(u).length) return;
      await g.notify(`The Red Thirst: ${u.name} cargó este turno; hasta el final de la fase sus armas cuerpo a cuerpo tienen +2 Fuerza y +1 Ataques.`, p);
      mkEff(g, p, 'The Red Thirst', u, [{ k: 'atk.mod', scope: 'melee', stat: 's', n: 2 }, { k: 'wep.A', scope: 'melee', n: 1 }]); });
  } });
COMBINE[norm('Company of Hunters')] = ({ covers: /masters of manoeuvre|outrider squad/i,
  install(game, p) {   // Masters of Manoeuvre (Codex SM, New Recruit 11e)
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'ADEPTUS ASTARTES'))) {
      const mounted = kwHas(u, 'MOUNTED');
      const ops = [{ k: 'atk.abil', scope: 'ranged', abil: 'ASSAULT' }, { k: 'unit.elig', do: 'shoot', after: 'fellback' }];
      if (mounted) ops.push({ k: 'unit.elig', do: 'declare a charge', after: 'advanced' }, { k: 'unit.elig', do: 'declare a charge', after: 'fellback' });
      mkEff(g, p, 'Masters of Manoeuvre', u, ops, 'battle');
      if (/OUTRIDER SQUAD/i.test(u.name || '') || kwHas(u, 'OUTRIDER SQUAD')) mkEff(g, p, 'Masters of Manoeuvre', u, [{ k: 'unit.addKw', kw: 'BATTLELINE' }], 'battle'); } });
  } });
COMBINE[norm('Unforgiven Task Force')] = ({ covers: /grim resolve|battle-shocked, change the objective control/i,
  install(game, p) {   // Grim Resolve (Codex SM, New Recruit 11e)
    let cur = null;
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'ADEPTUS ASTARTES'))) { u.flags = u.flags || {}; u.flags.bsOC = 1; } });
    game.on('startOfCommand', async (g, who) => { if (who !== p) return; if (cur) { endEff(cur); cur = null; g.activeEffects = (g.activeEffects || []).filter(e => !e.ended); }
      const mine = g.units.filter(x => x.owner === p && kwHas(x, 'ADEPTUS ASTARTES') && U.alive(x).length && x.location === 'battlefield'); if (!mine.length) return;
      const c = await g.ask('selectFriendlyUnit', p, { units: mine, reason: 'Grim Resolve: +1 OC hasta tu siguiente Command phase' }, () => mine[0]); const u = mine.includes(c) ? c : mine[0];
      await g.notify(`Grim Resolve: ${u.name} tiene +1 al Objective Control hasta tu siguiente Command phase (y OC 1 en lugar de 0 mientras esté en battle-shock).`, p);
      cur = mkEff(g, p, 'Grim Resolve', u, [{ k: 'unit.stat', stat: 'OC', n: 1 }], 'nextCommand'); });
  } });
COMBINE[norm('1st Company Task Force')] = ({ covers: /extremis-level threat|once per battle, in your command phase, you can use this ability/i,
  install(game, p) {   // Extremis-level Threat (Codex SM, New Recruit 11e)
    let used = false, active = false;
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'ADEPTUS ASTARTES')))
      mkEff(g, p, 'Extremis-level Threat', u, [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 'all', cond: { fn: (gg, att, mod, tg) => active && oathRr(gg, p, tg) } }], 'battle'); });
    game.on('startOfCommand', async (g, who) => { if (who !== p) return; active = false; if (used) return;
      const holder = g.units.find(x => x.owner === p && kwHas(x, 'ADEPTUS ASTARTES') && U.alive(x).length); if (!holder) return;
      // el objetivo de Oath of Moment se elige al principio de la Command phase (armyrules); aquí se decide tras ello
      const go = async () => { if (used || !g.oathTarget || !g.oathTarget[p]) return;
        if (!await g.ask('useUnitAbility', p, { unit: holder, ability: 'Extremis-level Threat', text: 'Extremis-level Threat (una vez por batalla): hasta tu siguiente Command phase puedes repetir también la tirada de herir contra tu objetivo de Oath of Moment. ¿Usarla ahora?' }, () => false)) return;
        used = true; active = true; await g.notify(`Extremis-level Threat: hasta tu siguiente Command phase, las unidades con Oath of Moment pueden repetir también la tirada de herir contra ${g.oathTarget[p].name}.`, p); };
      g._extremisGo = g._extremisGo || {}; g._extremisGo[p] = go; });
    game.on('oathTargetChosen', async (g, who) => { if (who === p && g._extremisGo && g._extremisGo[p]) await g._extremisGo[p](); });
  } });
COMBINE[norm('Saga of the Hunter')] = ({ covers: /pack.s quarry|quarry tally|saga is completed/i,
  install(game, p) {   // Pack's Quarry + Saga of the Hunter (Codex SM, New Recruit 11e)
    const st = { tally: 0, done: false }; game.sagaHunter = game.sagaHunter || {}; game.sagaHunter[p] = st;
    const need = g => ({ INCURSION: 2, 'STRIKE FORCE': 3, ONSLAUGHT: 4 })[bsize(g)] || 3;
    game.on('startOfBattle', async g => { st.tally = 0; st.done = false;
      for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'SPACE WOLVES'))) {
        const okT = (gg, att, tg) => { if (!tg || tg.owner === p) return false; const aU = att && att.unit ? att.unit : att; const nA = U.alive(aU).length, nT = U.alive(tg).length;
          const others = (gg.engagedWith(tg) || []).filter(x => x !== aU && x.owner === p && kwHas(x, 'ADEPTUS ASTARTES') && U.alive(x).length); return others.length > 0 || nA > nT; };
        mkEff(g, p, 'Pack’s Quarry', u, [{ k: 'atk.mod', scope: 'melee', stat: 'to hit', n: 1, cond: { fn: (gg, att, mod, tg) => okT(gg, att, tg) } }, { k: 'atk.mod', scope: 'melee', stat: 'to wound', n: 1, cond: { fn: (gg, att, mod, tg) => st.done && okT(gg, att, tg) } }], 'battle'); } });
    let foes = new Map();
    game.on('unitSelectedToFight', async (g, u) => { if (u.owner !== p || !kwHas(u, 'ADEPTUS ASTARTES')) return; foes.set(u, (g.engagedWith(u) || []).filter(x => x.owner !== p && U.alive(x).length)); });
    game.on('afterFight', async (g, u) => { if (u.owner !== p || !foes.has(u)) return; const killed = foes.get(u).filter(x => !U.alive(x).length).length; foes.delete(u); if (!killed || st.done) return;
      st.tally += killed; await g.notify(`Saga of the Hunter: tu Quarry tally sube a ${st.tally} de ${need(g)}.`, p);
      if (st.tally >= need(g)) { st.done = true; await g.notify('Saga of the Hunter completada: Pack’s Quarry añade también +1 a la tirada de herir.', p); } });
  } });
COMBINE[norm('Firestorm Assault Force')] = ({ covers: /close-range eradication|ranged weapons equipped by \[?adeptus astartes\]? models from your army have the \[?assault\]? ability/i,
  install(game, p) {   // Close-range Eradication (Wahapedia 10e = New Recruit 11e: 12")
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'ADEPTUS ASTARTES')))
      mkEff(g, p, 'Close-range Eradication', u, [{ k: 'atk.abil', scope: 'ranged', abil: 'ASSAULT' }, { k: 'atk.mod', scope: 'ranged', stat: 's', n: 1, cond: { within: 12 } }], 'battle'); });
  } });
COMBINE[norm('Armoured Speartip')] = ({ covers: /rapid deployment|heavy transport|disembarks from a \[?transport\]? \(excluding fly\)/i,
  install(game, p) {   // Rapid Deployment (Wahapedia 10e = New Recruit 11e)
    const isHeavy = u => kwHas(u, 'HEAVY TRANSPORT');
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'ADEPTUS ASTARTES') && kwHas(x, 'TRANSPORT') && !kwHas(x, 'FLY') && U.alive(x).length && U.alive(x).every(m => (+m.prof.W || 0) >= 14)))
      mkEff(g, p, 'Heavy Transport', u, [{ k: 'unit.addKw', kw: 'HEAVY TRANSPORT' }], 'battle'); });
    game.on('unitDisembarked', async (g, u) => { if (u.owner !== p || !kwHas(u, 'ADEPTUS ASTARTES') || !U.alive(u).length) return; const t = g.tf(u).disembarkedFrom; if (!t || t.owner !== p || kwHas(t, 'FLY')) return;
      const mk = g.tf(t).movedKind; if (mk !== 'normal' && mk !== 'advance') return;   // las que llegaron de Strategic Reserves tienen movedKind 'ingress'
      const heavy = isHeavy(t), dist = heavy ? g.dice.d3() + 3 : g.dice.d6();
      await g.notify(`Rapid Deployment: ${u.name} desembarca de ${t.name}${heavy ? ' (HEAVY TRANSPORT)' : ''}, que movió este turno; puede hacer un movimiento Normal de hasta ${dist}"${heavy ? ' (D3+3)' : ' (D6)'}.`, p);
      await require('./effects').runPostMove(g, { unit: u, player: p, name: 'Rapid Deployment', dist, noFly: true }); });
  } });
COMBINE[norm('Librarius Conclave')] = ({ covers: /psychic disciplines?|biomancy|divination|pyromancy|telekinesis|telepathy/i,
  install(game, p) {   // Psychic Disciplines (Wahapedia 10ed = New Recruit 11e)
    const D = {
      'Biomancy Discipline': [{ k: 'unit.stat', stat: 'M', n: 2 }],
      'Divination Discipline': [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1 }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 1 }],
      'Pyromancy Discipline': [{ k: 'atk.mod', scope: 'ranged', stat: 'ap', n: 1, cond: { within: 12 } }],
      'Telekinesis Discipline': [{ k: 'def.mod', stat: 's', n: -1, scope: 'ranged' }],
      'Telepathy Discipline': [{ k: 'atk.ignoreMods', scope: 'all', skill: true, hit: true }],
    };
    game.librarius = game.librarius || {}; let effs = [];
    game.on('startOfRound', async g => { for (const e of effs) endEff(e); effs = []; g.activeEffects = (g.activeEffects || []).filter(e => !e.ended);
      const names = Object.keys(D); const c = await g.ask('chooseAbilityOption', p, { ability: 'Psychic Disciplines', options: names }, () => names[0]); const n = names.includes(c) ? c : (typeof c === 'number' && names[c]) || names[0];
      game.librarius[p] = n; const ps = g.units.filter(x => x.owner === p && kwHas(x, 'ADEPTUS ASTARTES') && kwHas(x, 'PSYKER') && U.alive(x).length);
      await g.notify(`Psychic Disciplines: ${n} activa hasta el final de la ronda para ${ps.length} unidad(es) ADEPTUS ASTARTES PSYKER.`, p);
      for (const u of ps) effs.push(mkEff(g, p, n, u, D[n].map(o => ({ ...o })), 'battle')); });
  } });
COMBINE[norm('Reclamation Force')] = ({ covers: /oath of reclamation|within range of an objective marker that you controlled at the start of the phase|ultramarines units, but it cannot include/i,
  install(game, p) {   // Oath of Reclamation (Wahapedia 10ed = New Recruit 10e; 11e sin publicar en abierto)
    const T = require('./terrain'); let snap = {};
    const upd = g => { snap = {}; for (const o of (g.scenario.objectives || [])) snap[o.id] = o.controller; };
    game.on('startOfPhase', async g => { if (g.updateObjectives) g.updateObjectives(); upd(g); });
    const inCtl = (g, u) => (g.scenario.objectives || []).some(o => snap[o.id] === p && U.alive(u).some(m => T.inRange(m, o, g.scenario)));
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'ADEPTUS ASTARTES'))) {
      mkEff(g, p, 'Oath of Reclamation', u, [
        { k: 'atk.mod', scope: 'melee', stat: 'ap', n: 1, cond: { fn: (gg, att, mod, tg) => !!tg && gg.inObjectiveRange(tg) } },
        { k: 'def.mod', stat: 'to wound', n: -1, fn: (gg, att, atk, tg) => !!tg && tg.owner === p && inCtl(gg, tg) && (kwHas(tg, 'TITUS') || atk.S > (gg.targetToughness ? gg.targetToughness(tg) : 0)) }], 'battle'); } });
  } });
COMBINE[norm('Orbital Assault Force')] = ({ covers: /rapid-drop deployment|deep strike ability|if it was set up on the battlefield this turn|^battle size|^number of units|^(?:incursion|strike force|onslaught)\b/i,
  install(game, p) {   // Rapid-drop Deployment (Wahapedia 10ed; 11e sin contrastar)
    game.on('declareFormations', async g => { const max = { INCURSION: 2, 'STRIKE FORCE': 3, ONSLAUGHT: 4 }[String(g.battleSize || 'STRIKE FORCE').toUpperCase()] || 3; let left = max; const done = new Set();
      while (left > 0) { const opts = g.units.filter(u => u.owner === p && !done.has(u) && kwHas(u, 'ADEPTUS ASTARTES') && !kwHas(u, 'TITANIC')); if (!opts.length) break;
        const c = await g.ask('selectFriendlyUnit', p, { options: opts, reason: `Rapid-drop Deployment: elige una unidad para Deep Strike (${left} restantes), o cancela`, optional: true }, () => null); if (!c || !opts.includes(c)) break; done.add(c); left--;
        mkEff(g, p, 'Rapid-drop Deployment', c, [{ k: 'unit.abil', abil: 'DEEP STRIKE' }], 'battle'); await g.notify(`Rapid-drop Deployment: ${c.name} tiene Deep Strike hasta el final de la batalla.`, p); } });
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'ADEPTUS ASTARTES')))
      mkEff(g, p, 'Rapid-drop Deployment', u, [
        { k: 'atk.rr', scope: 'all', what: 'wound', v: 1, cond: { fn: (gg, att) => !!gg.tf(att).setUp } },
        { k: 'atk.rr', scope: 'all', what: 'hit', v: 1, cond: { fn: (gg, att) => !!gg.tf(att).setUp && (gg.tf(att).disembarkedKw || []).includes('DROP POD') } }], 'battle'); });
  } });
COMBINE[norm('Vindication Task Force')] = ({ covers: /purge and sanctify|ancient unit from your army|righteous zeal move|black templars units, but it cannot include/i,
  install(game, p) {   // Purge and Sanctify (Wahapedia 10ed = New Recruit 10e)
    game.on('startOfBattle', async g => {
      for (const u of g.units.filter(x => x.owner === p)) {
        if (kwHas(u, 'ANCIENT')) mkEff(g, p, 'Purge and Sanctify', u, [{ k: 'def.mod', stat: 'to wound', n: -1, fn: (gg, att, atk, tg) => tg === u && gg.inObjectiveRange(tg) && atk.S > (gg.targetToughness ? gg.targetToughness(tg) : 0) }], 'battle');
        if (kwHas(u, 'CRUSADER SQUAD')) mkEff(g, p, 'Purge and Sanctify', u, [{ k: 'unit.flag', flag: 'surgeObjective', val: true }], 'battle'); } });   // surgeMove (phase_misc.js) pregunta si termina lo más cerca posible del objetivo más cercano
  } });
COMBINE[norm('Lion\u2019s Blade Task Force')] = ({ covers: /in the lion.s claws|desperate escape test|ravenwing units from your army|deathwing unit from your army declares a charge|dark angels units, but it cannot include/i,
  install(game, p) {   // In The Lion's Claws (Wahapedia 10ed = New Recruit 10e)
    game.on('startOfBattle', async g => {
      for (const u of g.units.filter(x => x.owner === p)) {
        if (kwHas(u, 'RAVENWING')) { u.flags.forceDesperateOnEnemies = true; u.flags.forceDesperateExcl = ['MONSTER', 'VEHICLE']; u.flags.hazardMinusShocked = true; }
        if (kwHas(u, 'DEATHWING')) u.flags.chargeTgtMod = (gg, cu, targets) => targets.some(t => g.units.some(r => r.owner === p && r.location === 'battlefield' && U.alive(r).length && kwHas(r, 'RAVENWING') && gg.engagedWith(r).includes(t))) ? 2 : 0; } });
  } });
COMBINE[norm('Companions of Vehemence')] = ({ covers: /righteous fervour|re-roll advance and charge rolls|black templars units, but it cannot include/i,
  install(game, p) {   // Righteous Fervour (Wahapedia 10ed = New Recruit 10e)
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'ADEPTUS ASTARTES'))) mkEff(g, p, 'Righteous Fervour', u, [{ k: 'unit.flag', flag: 'advReroll', val: true }, { k: 'unit.rrCharge' }], 'battle'); });
  } });
COMBINE[norm('Headhunter Task Force')] = ({ covers: /target sighted|tank ace|do not make an advance roll|re-roll the damage roll|gain the character keyword/i,
  install(game, p) {   // Target Sighted (Wahapedia 10ed = New Recruit 10e)
    const ace = u => kwHas(u, 'ADEPTUS ASTARTES', 'VEHICLE') && !['FORTIFICATION', 'DROP PODS', 'DROP POD', 'WALKER', 'FLY'].some(k => kwHas(u, k));
    game.on('startOfBattle', async g => { const pl = g.players[p]; for (const u of g.units.filter(x => x.owner === p && ace(x))) {
        mkEff(g, p, 'Target Sighted', u, [{ k: 'unit.addKw', kw: 'TANK ACE' }, { k: 'unit.flag', flag: 'noAdvRoll', val: true }, { k: 'unit.flag', flag: 'advBonus', val: 6 },
          { k: 'atk.rr', scope: 'ranged', what: 'damage', v: 'all', cond: { fn: (gg, att) => !gg.tf(att).advanced && gg.phase === 'shooting' && gg.active === p } }], 'battle');
        if ((u.enhancement || pl.warlord === u) && !kwHas(u, 'CHARACTER')) mkEff(g, p, 'Target Sighted', u, [{ k: 'unit.addKw', kw: 'CHARACTER' }], 'battle'); } });
  } });
COMBINE[norm('Anvil Siege Force')] = ({ covers: /shield of the imperium|\[?heavy\]? ability|remained stationary this turn, add 1 to the wound roll/i,
  install(game, p) {   // Shield of the Imperium (Wahapedia 10ed = New Recruit 10e)
    const Wp = require('./weapons');
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'ADEPTUS ASTARTES'))) {
        for (const m of u.models) for (const w of (m.weapons || [])) if (w.range !== 'Melee' && Wp.has(w, 'HEAVY').length) w._origHeavy = true;   // ya tenía HEAVY antes del detachment
        mkEff(g, p, 'Shield of the Imperium', u, [{ k: 'wep.edit', rangedOnly: true, notHas: 'HEAVY', add: 'HEAVY' },
          { k: 'atk.mod', scope: 'ranged', stat: 'to wound', n: 1, cond: { fn: (gg, att, mod, tg, w) => !!w && !!w._origHeavy && !!gg.tf(att).stationary } }], 'battle'); } });
  } });
COMBINE[norm('The Angelic Host')] = ({ covers: /upon wings of fire|jump pack units from your army|blood angels units, but it cannot include/i,
  install(game, p) {   // Upon Wings of Fire (Wahapedia 10ed = New Recruit 10e)
    game.on('endOfTurn', async (g, who) => { if (who === p) return; const max = { INCURSION: 1, 'STRIKE FORCE': 2, ONSLAUGHT: 3 }[String(g.battleSize || 'STRIKE FORCE').toUpperCase()] || 2; let left = max; const done = new Set();
      while (left > 0) { const opts = g.units.filter(u => u.owner === p && !done.has(u) && u.location === 'battlefield' && U.alive(u).length && kwHas(u, 'ADEPTUS ASTARTES', 'JUMP PACK') && !g.engagedWith(u).length); if (!opts.length) break;
        const c = await g.ask('selectFriendlyUnit', p, { options: opts, reason: `Upon Wings of Fire: elige una unidad JUMP PACK para Reservas estratégicas (${left} restantes), o cancela`, optional: true }, () => null); if (!c || !opts.includes(c)) break; done.add(c); left--;
        const eff = mkEff(g, p, 'Upon Wings of Fire', c, [{ k: 'unit.abil', abil: 'DEEP STRIKE' }], 'battle'); c.location = 'reserves'; U.alive(c).forEach(m => { m.onBattlefield = false; });
        const fin = async (gg, su) => { if (su !== c) return; endEff(eff); }; g.on('unitSetUp', fin);   // Deep Strike solo para esa llegada
        await g.notify(`Upon Wings of Fire: ${c.name} pasa a Reservas estratégicas y llegará con Deep Strike en la fase de Movimiento siguiente.`, p); } });
  } });
COMBINE[norm('Vanguard Spearhead')] = ({ covers: /shadow masters|benefit of cover against that attack|subtract 1 from the hit roll and the target/i,
  install(game, p) {   // Shadow Masters (Wahapedia 10ed = New Recruit 10e)
    const G0 = require('./geom');
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'ADEPTUS ASTARTES'))) {
        u.flags.coverFn = (gg, att, m) => !!m && !(U.alive(u).some(t => G0.hdist(m, t) <= 12 + 1e-9));
        mkEff(g, p, 'Shadow Masters', u, [{ k: 'def.mod', stat: 'to hit', n: -1, fn: (gg, att, atk, tg) => !atk.melee && !!atk.attModel && !U.alive(tg).some(t => G0.hdist(atk.attModel, t) <= 12 + 1e-9) }], 'battle'); } });
  } });
COMBINE[norm('The Lost Brethren')] = ({ covers: /a noble death in combat|death company model from your army makes a melee attack|battleline keyword|death company marines/i,
  install(game, p) {   // A Noble Death in Combat (Wahapedia 10ed = New Recruit 10e)
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p)) {
        if ((U.unitKeywords(u).has('DEATH COMPANY MARINES') || /^DEATH COMPANY MARINES( WITH BOLT RIFLES)?$/.test(String(u.name || '').toUpperCase())) && !U.unitKeywords(u).has('BATTLELINE')) mkEff(g, p, 'A Noble Death in Combat', u, [{ k: 'unit.addKw', kw: 'BATTLELINE' }], 'battle');
        if (kwHas(u, 'DEATH COMPANY')) mkEff(g, p, 'A Noble Death in Combat', u, [{ k: 'atk.rr', scope: 'melee', what: 'wound', v: 'all', cond: { fn: (gg, att) => U.strengthState(att).belowHalf } }, { k: 'atk.rr', scope: 'melee', what: 'wound', v: 1, cond: { fn: (gg, att) => { const s = U.strengthState(att); return !!s.belowStart && !s.belowHalf; } } }], 'battle'); } });
  } });
COMBINE[norm('Kroot Raiding Party')] = ({ covers: /guerrilla ambushers|fire overwatch|cannot make overwatch attacks/i,
  install(game, p) {   // Guerrilla Ambushers (Wahapedia 10ed, Boarding Actions)
    game.players[p].voidCombat = true;   // Void Combat Discipline: «Units with the For the Greater Good ability lose that ability»
    const ban = new Map();   // unidad enemiga → turno en que no puede hacer ataques de Overwatch contra KROOT
    (game.targetBans ||= []).push((u, t, kind) => kind === 'snap' && ban.get(u) === game.turn && t.owner === p && kwHas(t, 'KROOT'));
    game.on('snapSelected', async (g, u, who) => { if (u.owner === p) return; const r = g.dice.d6(); await g.notify(`Guerrilla Ambushers: ${u.name} va a disparar Overwatch; tirada D6 = ${r}${r >= 4 ? ': no puede hacer ataques de Overwatch contra unidades KROOT este turno' : ''}.`, p); if (r >= 4) ban.set(u, g.turn); });
  } });
COMBINE[norm('Starfire Cadre')] = ({ covers: /markerlight precision|sustained hits 1\]? ability while targeting an enemy unit that is visible/i,
  install(game, p) {   // Markerlight Precision (Wahapedia 10ed, Boarding Actions)
    game.players[p].voidCombat = true;   // Void Combat Discipline: «Units with the For the Greater Good ability lose that ability»
    const T = require('./terrain');
    const seen = (g, tg) => g.units.some(f => f.owner === p && f.location === 'battlefield' && U.alive(f).length && kwHas(f, 'MARKERLIGHT') && !g.engagedWith(f).length && U.alive(f).some(fm => U.alive(tg).some(tm => T.visible(fm, tm, g.env()))));
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'T’AU EMPIRE') && !kwHas(x, 'KROOT')))
      mkEff(g, p, 'Markerlight Precision', u, [{ k: 'atk.mod', scope: 'ranged', stat: 'to hit', n: 1, cond: { fn: (gg, att, mod, tg) => !!tg && seen(gg, tg) } }, { k: 'atk.abil', scope: 'ranged', abil: 'SUSTAINED HITS 1', cond: { fn: (gg, att, mod, tg) => !!tg && seen(gg, tg) } }], 'battle'); });
  } });
COMBINE[norm('Lords of Dread')] = ({ covers: /improve the objective control characteristic of \[?chaos knights character\]?|claimed for the dark gods/i,
  install(game, p) { game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'CHAOS KNIGHTS') && kwHas(x, 'CHARACTER'))) mkEff(g, p, 'Tyrannical Court', u, [{ k: 'unit.stat', stat: 'OC', n: 2 }], 'battle');
    const w = g.players[p].warlord; if (w) stratRule(g, w, { names: ['CLAIMED FOR THE DARK GODS'], per: 'round', delta: 99, other: true, label: 'Tyrannical Court' }); }); } });   // (una vez por ronda, con el WARLORD en el campo) Claimed for the Dark Gods cuesta 0 PC
COMBINE[norm('Vessels of Wrath')] = ({ covers: /character models['’] melee attacks can have|cleave 1|or: \+1 ap/i,
  install(game, p) { game.on('unitSelectedToFight', async (g, u) => { if (u.owner !== p || !kwHas(u, 'WORLD EATERS') || !kwHas(u, 'CHARACTER') || kwHas(u, 'EPIC HERO') || !U.alive(u).length) return;
    const opts = ['[CLEAVE 1] en los ataques cuerpo a cuerpo', '+1 AP en los ataques cuerpo a cuerpo', '(ninguna)']; const c = await g.ask('selectAbilityMode', p, { unit: u, options: opts, reason: 'Wrath of Khorne' }, () => opts[1]); if (!opts.includes(c) || c === opts[2]) return;
    const ops = c === opts[0] ? [{ k: 'atk.abil', scope: 'melee', abil: 'CLEAVE 1' }] : [{ k: 'atk.mod', scope: 'melee', stat: 'ap', n: 1 }]; mkEff(g, p, 'Wrath of Khorne', u, ops, 'phase'); await g.notify(`Wrath of Khorne: ${u.name} obtiene ${c} durante esta fase.`, p); }); } });
COMBINE[norm('Cabal of Chaos')] = ({ covers: /dark pact, that unit['’]s (?:ranged|melee) attacks have|^\+2 S\.?$|^\+1 AP\.?$/i,
  install(game, p) { game.on('darkPactMade', async (g, u) => { if (u.owner !== p || !kwHas(u, 'HERETIC ASTARTES')) return;
    if (g.phase === 'shooting' && kwHas(u, 'PSYKER') && !kwHas(u, 'DAEMON')) { mkEff(g, p, 'Empyric Wellspring', u, [{ k: 'atk.mod', scope: 'ranged', stat: 's', n: 1 }], 'phase'); await g.notify(`Empyric Wellspring: ${u.name} hizo un Dark Pact; sus ataques a distancia tienen +1 S esta fase.`, p); }
    else if (g.phase === 'fight' && (kwHas(u, 'DAEMON PRINCE') || kwHas(u, 'DAEMON PRINCE WITH WINGS')) && !kwHas(u, 'KHORNE')) { mkEff(g, p, 'Empyric Wellspring', u, [{ k: 'atk.mod', scope: 'melee', stat: 's', n: 2 }, { k: 'atk.mod', scope: 'melee', stat: 'ap', n: 1 }], 'phase'); await g.notify(`Empyric Wellspring: ${u.name} hizo un Dark Pact; sus ataques cuerpo a cuerpo tienen +2 S y +1 AP esta fase.`, p); } }); } });
COMBINE[norm('Dark Age Arsenal')] = ({ covers: /weapon profiles with .?plasma.? in their names|plasma weapon profiles have \+1 s/i,
  install(game, p) { game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'ADEPTUS ASTARTES')))
    mkEff(g, p, 'Invocations of Ancient Fury', u, [{ k: 'atk.mod', scope: 'ranged', stat: 's', n: 1, cond: { fn: (gg, att, mod, tg, w) => !!w && /plasma/i.test(String(w.name || '')) } }], 'battle'); }); } });
COMBINE[norm('Veterans of the Fang')] = ({ covers: /starts an action\]?, that \[?action\]? does not prevent/i,
  install(game, p) { game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'GREY HUNTER')))
    mkEff(g, p, 'Old Greymanes', u, [{ k: 'unit.flag', flag: 'shootAfterAction', val: true }], 'battle'); }); } });   // la separación de GREY HUNTERS en dos unidades (Declare Battle Formations) sigue pendiente
COMBINE[norm('Rage-cursed Onslaught')] = ({ covers: /re-roll a \[?wound roll\]? of 1|selected to fight, if that unit made a \[?charge move\]?|battle-shocked\]?, add 2/i,
  install(game, p) {
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'ADEPTUS ASTARTES'))) mkEff(g, p, 'Maddened Ferocity', u, [{ k: 'atk.rr', scope: 'melee', what: 'wound', v: 1 }], 'battle'); });
    game.on('unitSelectedToFight', async (g, u) => { if (u.owner !== p || !kwHas(u, 'ADEPTUS ASTARTES') || !g.tf(u).charged || !U.alive(u).length) return; const n = u.battleShocked ? 2 : 1;
      mkEff(g, p, 'Maddened Ferocity', u, [{ k: 'wep.A', scope: 'melee', n }], 'phase'); await g.notify(`Maddened Ferocity: ${u.name} hizo una carga; sus armas cuerpo a cuerpo tienen +${n} A hasta el final de la fase.`, p); }); } });
COMBINE[norm('Cult of the Arkifane')] = ({ covers: /gain the \[?daemon\]? keyword|gain the \[?soul forge\]? keyword|soul forge\]? units from your army have a 5\+/i,
  install(game, p) { game.on('startOfBattle', async g => { const mine = g.units.filter(x => x.owner === p);
    for (const u of mine.filter(x => kwHas(x, 'HERETIC ASTARTES') && kwHas(x, 'VEHICLE'))) mkEff(g, p, 'Soul Forge Boons', u, [{ k: 'unit.addKw', kw: 'DAEMON' }], 'battle');
    for (const u of mine.filter(x => (kwHas(x, 'HERETIC ASTARTES') && kwHas(x, 'VEHICLE')) || /LORD DISCORDANT|VASHTORR THE ARKIFANE/i.test(x.name || ''))) mkEff(g, p, 'Soul Forge Boons', u, [{ k: 'unit.addKw', kw: 'SOUL FORGE' }, { k: 'unit.inv', x: 5 }], 'battle'); }); } });
COMBINE[norm('Peerless Bladesmen')] = ({ covers: /selected to fight, if it made a \[?charge move\]? this turn, select one of the abilities|^\[?(?:lethal hits|sustained hits 1)\]?\.?$/i,
  install(game, p) { game.on('unitSelectedToFight', async (g, u) => { if (u.owner !== p || !kwHas(u, 'EMPEROR’S CHILDREN') || !g.tf(u).charged || !U.alive(u).length) return;
    const opts = ['[LETHAL HITS]', '[SUSTAINED HITS 1]']; const c = await g.ask('selectAbilityMode', p, { unit: u, options: opts, reason: 'Exquisite Swordsmanship' }, () => opts[0]); const a = opts.includes(c) ? c : opts[0];
    mkEff(g, p, 'Exquisite Swordsmanship', u, [{ k: 'atk.abil', scope: 'melee', abil: a.replace(/[\[\]]/g, '') }], 'phase'); await g.notify(`Exquisite Swordsmanship: las armas cuerpo a cuerpo de ${u.name} tienen ${a} esta fase.`, p); }); } });
COMBINE[norm('Fist of the God-Emperor')] = ({ covers: /makes a surge move, instead of selecting a surge target|end that surge move as close as possible to that objective/i,
  install(game, p) { game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'CRUSADER SQUAD'))) mkEff(g, p, 'Purge and Sanctify', u, [{ k: 'unit.flag', flag: 'surgeObjective', val: true }], 'battle'); }); } });   // surgeMove (phase_misc.js) pregunta si se elige el objetivo más cercano
COMBINE[norm('Black Spear Task Force')] = ({ covers: /if the (?:devastator|tactical|assault) doctrine is active for your unit|following abilities|^(?:furor|malleus|purgatus) tactics:?/i,
  install(game, p) { game.on('startOfBattle', async g => { const act = (u, d) => (u.flags.doctrines || []).includes(d);
    for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'KILL TEAM'))) mkEff(g, p, 'Mission Tactics', u, [
      { k: 'atk.abil', scope: 'all', abil: 'SUSTAINED HITS 1', cond: { fn: (gg, att) => act(att, 'devastator') } },
      { k: 'atk.abil', scope: 'all', abil: 'LETHAL HITS', cond: { fn: (gg, att) => act(att, 'tactical') } },
      { k: 'atk.abil', scope: 'all', abil: 'PRECISION', cond: { fn: (gg, att, mod, tg) => act(att, 'assault') && !!tg && gg.unitDist(att, tg) <= 9 + 1e-9 } }], 'battle'); }); } });
COMBINE[norm('Wrath of the Doomed')] = ({ covers: /assault doctrine is active for this unit|doctrine cannot be active for this unit|never have an active doctrine/i,
  install(game, p) { game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'DEATH COMPANY'))) { u.flags.doctrineLock = 'assault';
      u.flags.doctrines = ['assault']; const ops = (g.combatDoctrineOps && g.combatDoctrineOps.assault) || []; if (ops.length) mkEff(g, p, 'Sanguinius’ Fury', u, ops.map(o => ({ ...o })), 'battle'); } }); } });
COMBINE[norm('Brazen Engines')] = ({ covers: /select one enemy unit engaged with this unit|makes a battle-shock roll, with -1|more than once per phase/i,
  install(game, p) { game.on('startOfFight', async (g) => { const used = new Set();
    for (const u of g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && kwHas(x, 'DAEMON') && kwHas(x, 'VEHICLE'))) {
      const foes = g.engagedWith(u).filter(f => !used.has(f.id) && U.alive(f).length); if (!foes.length) continue;
      const c = await g.ask('selectEnemyUnit', p, { units: foes, reason: 'Terror of Khorne: battle-shock con -1 (opcional)' }, () => foes[0]); if (!foes.includes(c)) continue; used.add(c.id);
      const r = U.battleShockRoll(c, { twoD6: () => g.dice.twoD6() - 1 }); await g.notify(`Terror of Khorne: ${c.name} hace battle-shock con -1 (enganchada con ${u.name}): ${r.roll} → ${r.success ? 'superada' : 'fallada'}.`, p); } }); } });
COMBINE[norm('Spearpoint Task Force')] = ({ covers: /assault doctrine or tactical doctrine one additional time|\+1 to advance rolls|wrath of the first khan|if this unit is unengaged|if this unit is engaged|^or:|units have the following ability|eligible to fight this phase|^if you do:?$/i,
  install(game, p) {   // doctrina adicional: armyrules.js (extraAny limitado a assault/tactical)
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'ADEPTUS ASTARTES') && (kwHas(x, 'MOUNTED') || kwHas(x, 'SPEEDER')))) mkEff(g, p, 'Storm-swift Onslaught', u, [{ k: 'unit.flag', flag: 'advRollBonus', val: 1 }], 'battle'); });
    game.on('endOfFight', async (g) => { for (const u of g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && kwHas(x, 'SUBODEN KHAN') && g.tf(x).eligibleToFightThisPhase)) {
      const eng = g.engaged(u); const m0 = U.alive(u)[0]; const mv = Math.max(1, +String(m0.prof.M).replace(/[^0-9.]/g, '') || 6);
      if (!(await g.ask('useUnitAbility', p, { unit: u, ability: 'Wrath of the First Khan', text: eng ? `${u.name} está enganchada: puede hacer un movimiento de retirada (fall-back).` : `${u.name} está libre: puede hacer un movimiento normal.` }, () => true))) continue;
      await g.notify(`Wrath of the First Khan: ${u.name} hace un movimiento ${eng ? 'de retirada (fall-back)' : 'normal'} al final de la fase de Combate.`, p);
      if (eng) await g.runMove(u, p, 'fallback', { maxFor: () => mv, fly: () => false, passEnemy: () => false, passMVEnemies: true, after: () => g.engagedNoAir(u).length ? 'Tras mover, la unidad debe estar sin enganchar' : null }, { mode: 'normal', skies: false });
      else await g.runMove(u, p, 'normal', { maxFor: () => mv, passMVEnemies: false }, {}); } }); } });
COMBINE[norm('Forgefathers Seekers')] = ({ covers: /devastator doctrine one additional time|ranged attacks that target a unit within 12|infernus squad|does not prevent this unit from being eligible|starts an action, that action does not prevent/i,
  install(game, p) {   // devastator adicional: armyrules.js (extraSpecific)
    game.on('startOfBattle', async g => { const mine = g.units.filter(x => x.owner === p);
      for (const u of mine.filter(x => kwHas(x, 'ADEPTUS ASTARTES'))) mkEff(g, p, 'Vulkan’s Quest', u, [{ k: 'atk.mod', scope: 'ranged', stat: 's', n: 1, cond: { within: 12 } }], 'battle');
      if (mine.some(x => /VULKAN HE.?STAN/i.test(x.name || '')))
        for (const u of mine.filter(x => kwHas(x, 'INFERNUS SQUAD'))) mkEff(g, p, 'Vulkan’s Quest', u, [{ k: 'unit.flag', flag: 'actionAfterAdvance', val: true }, { k: 'unit.flag', flag: 'actionAfterMove', val: true }, { k: 'unit.flag', flag: 'shootAfterAction', val: true }], 'battle'); }); } });
const terrorBS = (name, label, modOnly) => ({ covers: /battle-shock step of your opponent|must take a battle-shock test|takes a battle-shock test, subtract 1|do not need to take any other battle-shock tests|^terror|targets a unit that is below half-strength, add 1|if the attacking model is battle.shocked, subtract 1|targets a battle.shocked unit, add 1/i,
  install(game, p) { const G0 = require('./geom');
    const near = (g, u) => g.units.some(a => a.owner === p && a.location === 'battlefield' && U.alive(a).length && kwHas(a, 'HERETIC ASTARTES') && U.alive(a).some(am => U.alive(u).some(m => G0.hdist(am, m) <= 12 + 1e-9)));
    (game.bsExtraFns ||= []).push(act => act === p ? [] : game.units.filter(u => u.owner === act && u.location === 'battlefield' && U.alive(u).length && U.strengthState(u).belowStart && near(game, u)));   // «debe hacer un test de battle-shock»
    (game.bsModFns ||= []).push((u, act) => (act !== p && u.owner === act && near(game, u)) ? -1 : 0);   // -1 al resultado
    if (name === 'Nightmare Hunt') game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'HERETIC ASTARTES')))
      mkEff(g, p, 'Terror Made Manifest', u, [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1, cond: { fn: (gg, att, mod, tg) => !!tg && U.strengthState(tg).belowHalf } }, { k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, cond: { fn: (gg, att, mod, tg) => !!(tg && tg.battleShocked) } }, { k: 'def.mod', stat: 'to hit', n: -1, cond: 'attackerShocked' }], 'battle'); }); } });
COMBINE[norm('Dread Talons')] = terrorBS('Dread Talons', 'Terror Descends');
COMBINE[norm('Nightmare Hunt')] = terrorBS('Nightmare Hunt', 'Terror Made Manifest');
COMBINE[norm('Gravis Linebreaker Force')] = ({ covers: /do not have \[?heavy|have \+1 to hit rolls/i, install() {} });   // +1 impactar (regla ya parseada); Heavy no aplica tras mover (heavyOk, 24.16)
COMBINE[norm('Angelic Inheritors')] = ({ covers: /can re-roll hit rolls of 1|can re-roll wound rolls of 1/i,
  install(game, p) { game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'BLOOD ANGELS') && kwHas(x, 'CHARACTER')))
    mkEff(g, p, 'Legacy of the Angel', u, [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1 }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 1 }], 'battle'); }); } });
const BRIDGE_A = ({
  install(game, p) { game.on('startOfBattle', async g => { const w = g.players[p].warlord; if (!w || !kwHas(w, 'MILITARUM TEMPESTUS') || !kwHas(w, 'OFFICER')) return;
    for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'TEMPESTUS SCIONS'))) mkEff(g, p, 'Fire Zone Purge', u, [{ k: 'unit.addKw', kw: 'BATTLELINE' }, { k: 'unit.stat', stat: 'OC', n: 1 }], 'battle'); }); } });
COMBINE[norm('Saga of the Beastslayer')] = ({ covers: /lethal hits:?$|^character\/monster\/vehicle\]/i,
  install(game, p) { game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && ['BLOOD CLAWS', 'THUNDERWOLF CAVALRY', 'WULFEN'].some(k => kwHas(x, k))))
    mkEff(g, p, 'Legendary Slayers', u, [{ k: 'atk.abil', scope: 'all', abil: 'LETHAL HITS', cond: { fn: (gg, att, mod, tg) => !!tg && ['CHARACTER', 'MONSTER', 'VEHICLE'].some(k => kwHas(tg, k)) } }], 'battle'); }); } });
COMBINE[norm('Iconoclast Fiefdom')] = ({ covers: /friendly \[?damned\]? units can re-roll leadership rolls|you can include \[?damned\]? units|chaos space marines\)|combined points cost of such units cannot exceed 500/i,
  install(game, p) { (game.bsRerollFns ||= []).push(u => u.owner === p && kwHas(u, 'DAMNED')); } });   // la inclusión de DAMNED (≤500 pts) es de construcción de ejército
COMBINE[norm('Black Spear Task Force')] = ({ covers: /^\[?restrictions\]?:?$|with the exception of \[?kill team cassius|agents of the imperium\), your army cannot include|have the following abilities|^(furor|malleus|purgatus) tactics|doctrine is active for your unit/i,
  install(game, p) { const G0 = require('./geom'); const act = (u, d) => (u.flags.doctrines || []).includes(d);
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'KILL TEAM')))
      mkEff(g, p, 'Mission Tactics', u, [
        { k: 'atk.abil', scope: 'all', abil: 'SUSTAINED HITS 1', cond: { fn: (gg, att) => act(att.unit || att, 'devastator') } },   // Furor Tactics
        { k: 'atk.abil', scope: 'all', abil: 'LETHAL HITS', cond: { fn: (gg, att) => act(att.unit || att, 'tactical') } },          // Malleus Tactics
        { k: 'atk.abil', scope: 'all', abil: 'PRECISION', cond: { fn: (gg, att, mod, tg) => { const au = att.unit || att; return act(au, 'assault') && !!tg && U.alive(au).some(am => U.alive(tg).some(tm => G0.hdist(am, tm) <= 9 + 1e-9)); } } },   // Purgatus Tactics
      ], 'battle'); }); } });   // las restricciones de ejército son de construcción
COMBINE[norm('Medusas Wrath')] = ({ covers: /^re-roll one (hit|wound|damage) roll\.?$|apply one of the following when resolving|within 6.{0,2} of a friendly \[?cannok var|^otherwise you can|^or:?$/i,
  install(game, p) { const G0 = require('./geom');
    const set = async (g, u, who) => { if (who !== p || u.owner !== p || !kwHas(u, 'ADEPTUS ASTARTES') || !U.alive(u).length) return;
      const close = g.units.some(c => c.owner === p && c.location === 'battlefield' && U.alive(c).length && /^(CANNOK VAR|IRON FATHER FEIRROS)$/i.test(c.name) && U.alive(c).some(cm => U.alive(u).some(um => G0.hdist(cm, um) <= 6 + 1e-9)));
      if (close) { u.flags.freeRr = { hit: 1, wound: 1, dmg: 1 }; await g.notify(`Armoured Wrath: ${u.name} está a 6" de Cannok Var / Iron Father Feirros y puede repetir una tirada de impacto, una de herida y una de daño.`, p); return; }
      const opt = await g.ask('selectAbilityMode', p, { unit: u, ability: 'Armoured Wrath', options: ['hit', 'wound', 'damage'] }, () => 'hit'); const k = opt === 'wound' ? 'wound' : opt === 'damage' ? 'dmg' : 'hit';
      u.flags.freeRr = { [k]: 1 }; await g.notify(`Armoured Wrath: ${u.name} puede repetir una tirada de ${opt === 'damage' ? 'daño' : opt === 'wound' ? 'herida' : 'impacto'}.`, p); };
    game.on('unitSelectedToShoot', set); game.on('unitSelectedToFight', set);
    for (const ev of ['afterShooting', 'afterFight']) game.on(ev, async (g, su) => { if (su.owner === p && su.flags.freeRr && (su.flags.freeRr.hit || su.flags.freeRr.wound || su.flags.freeRr.dmg)) su.flags.freeRr = null; }); } });
COMBINE[norm('Legacy of Grace')] = ({ covers: /have \+1 to \[?advance rolls?\]? and \[?charge rolls?\]?|legacy of the angel \[/i,
  install(game, p) { game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'BLOOD ANGELS') && kwHas(x, 'INFANTRY') && kwHas(x, 'CHARACTER') && !/COMMANDER DANTE/i.test(x.name) && !kwHas(x, 'COMMANDER DANTE')))
    mkEff(g, p, 'Legacy of the Angel', u, [{ k: 'unit.flag', flag: 'advRollBonus', val: 1 }, { k: 'unit.chargeMod', n: 1 }], 'battle'); }); } });
const oathRr = (g, p, tg) => !!tg && !!(g.oathTarget && g.oathTarget[p] === tg);
const oathWoundRr = (game, p, kwSel) => game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'ADEPTUS ASTARTES'))) {
  const ops = [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 1, cond: { fn: (gg, att, mod, tg) => oathRr(gg, p, tg) } }];
  if (kwSel && kwSel(u)) ops.push({ k: 'atk.rr', scope: 'all', what: 'wound', v: 'all', cond: { fn: (gg, att, mod, tg) => oathRr(gg, p, tg) } });
  mkEff(g, p, 'Oath of Moment (destacamento)', u, ops, 'battle'); } });
COMBINE[norm('Hammer of Avernii')] = ({ covers: /oath of moment ability makes an attack|^recalculating|becomes your oath of moment target|^restrictions:?$/i,
  install(game, p) { const T = require('./terrain'); oathWoundRr(game, p, null); const used = new Set(); game.on('startOfRound', async () => used.clear());
    game.on('unitDestroyed', async (g, u) => { if (!g.oathTarget || g.oathTarget[p] !== u || used.has(g.round)) return;
      const cv = g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && /CAANOK VAR/i.test(x.name)); if (!cv.length) return;
      const env = g.env(); const foes = g.units.filter(f => f.owner !== p && f.location === 'battlefield' && !f.embarkedIn && U.alive(f).length && cv.some(c => U.alive(c).some(m => U.alive(f).some(fm => T.visible(m, f, env))))); if (!foes.length) return;
      if (!await g.ask('useUnitAbility', p, { unit: cv[0], ability: 'Recalculating', text: 'Recalculating: tu objetivo de Oath of Moment ha sido destruido. ¿Elegir un nuevo objetivo visible para Caanok Var? (una vez por ronda)' }, () => true)) return;
      const c = await g.ask('selectEnemyUnit', p, { units: foes, reason: 'Recalculating (nuevo objetivo de Oath of Moment)' }, () => foes[0]); const t = foes.includes(c) ? c : foes[0]; used.add(g.round); g.oathTarget[p] = t;
      await g.notify(`Recalculating: ${t.name} pasa a ser tu objetivo de Oath of Moment.`, p); }); } });
COMBINE[norm('Emperors Shield')] = ({ covers: /oath of moment ability makes an attack|darnath lysander unit|^restrictions:?$/i,
  install(game, p) { oathWoundRr(game, p, u => /DARNATH LYSANDER/i.test(u.name)); } });
COMBINE[norm('Interrogation Conclave')] = ({ covers: /dread catechism|destroys an enemy unit, enemy units within 6|have the following ability|sower of dread|within 6.{0,2} of this unit, that enemy unit has -1 ld|^restrictions/i,
  install(game, p) { const G0 = require('./geom');
    const chaps = g => g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && kwHas(x, 'CHAPLAIN'));
    const near = (g, u) => chaps(g).some(c => U.alive(c).some(cm => U.alive(u).some(m => G0.hdist(cm, m) <= 6 + 1e-9)));
    // Sower of Dread (Aura): −1 Ld = peor Liderazgo (el número sube); equivale a −1 a la tirada de battle-shock (mismo criterio que «+1 Ld» = n:−1 en este motor)
    (game.bsModFns ||= []).push((u, act) => (u.owner !== p && near(game, u)) ? -1 : 0);
    // Dread Catechism: en la fase de lucha, cuando una unidad CHAPLAIN amiga destruye una unidad enemiga, las enemigas a ≤6" de ella hacen una tirada de battle-shock
    game.on('afterFight', async (g, u) => { if (u.owner !== p || !kwHas(u, 'CHAPLAIN') || !U.alive(u).length || u.location !== 'battlefield') return;
      const killed = [...(u.flags.hitUnits || [])].filter(t => t.owner !== p && !U.alive(t).length); if (!killed.length) return;
      const foes = g.units.filter(f => f.owner !== p && f.location === 'battlefield' && U.alive(f).length && U.alive(f).some(fm => U.alive(u).some(um => G0.hdist(um, fm) <= 6 + 1e-9))); if (!foes.length) return;
      await g.notify(`Dread Catechism: ${u.name} ha destruido a ${killed.map(k => k.name).join(', ')}; las unidades enemigas a 6" hacen una tirada de battle-shock.`, p);
      for (const f of foes) { const bm = (g.bsModFns || []).reduce((a, fn) => a + (fn(f, p) || 0), 0); const r = U.battleShockRoll(f, g.dice, bm); await g.notify(`${f.name}: battle-shock ${r.roll} → ${r.success ? 'superada' : 'fallada; queda en battle-shock'}.`, p); if (!r.success) { f.battleShocked = true; await g.trigger('battleShockFailed', f); } } }); } });
COMBINE[norm('Fires of Purgation')] = ({ covers: /righteous persecution ability, that enemy unit makes a battle-shock roll/i,
  install(game, p) { const S = require('./effects');
    // Searing Soulflame: al elegir una unidad enemiga para quedar pinned por Righteous Persecution de una unidad PURGATION SQUAD amiga, hace tirada de battle-shock con −1
    game.on('stateApplied', async (g, tg, name, u) => { if (name !== 'pinned' || !u || u.owner !== p || !kwHas(u, 'PURGATION SQUAD') || tg.owner === p || !U.alive(tg).length) return;
      await g.notify(`Searing Soulflame: ${tg.name} hace una tirada de battle-shock con −1 (Righteous Persecution de ${u.name}).`, p);
      const lds = U.alive(tg).map(m => m.prof.Ld).filter(x => x != null); if (!lds.length) return;
      const roll = g.dice.twoD6() - 1; const ok = lds.some(l => roll >= l);
      if (!ok) { tg.battleShocked = true; await g.trigger('battleShockFailed', tg); }
      await g.notify(`${tg.name}: battle-shock ${roll} → ${ok ? 'superada' : 'fallada; queda en battle-shock'}.`, p); }); } });
COMBINE[norm('Talons of the Norn Queen')] = ({ covers: /^friendly \[?norn emissary\]?\/\[?norn assimilator\]? units have the following ability|^protean purpose|this unit can make a selection for its singular purpose/i,
  install(game, p) {
    // Higher Imperatives — Protean Purpose (una vez por batalla y unidad): en tu fase de mando, la unidad vuelve a elegir su Singular Purpose (sustituye la anterior)
    const used = new Set();
    game.on('startOfCommand', async (g, who) => { if (who !== p) return;
      for (const u of g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && !used.has(x) && x.flags.singularPurposeSelect && (kwHas(x, 'NORN EMISSARY') || kwHas(x, 'NORN ASSIMILATOR')))) {
        const yes = await g.ask('useUnitAbility', p, { unit: u, ability: 'Protean Purpose', text: 'Una vez por batalla: elegir de nuevo el Singular Purpose de esta unidad (sustituye la selección anterior)' }, () => false); if (!yes) continue;
        used.add(u); await g.notify(`Protean Purpose: ${u.name} cambia la selección de su Singular Purpose.`, p); await u.flags.singularPurposeSelect(g); } }); } });
COMBINE[norm('Warpforged Cabal')] = ({ covers: /^each time a \[?thousand sons vehicle\]? unit from your army is selected to shoot or fight|^if that \[?vehicle\]? unit is within 6.{0,2} of one or more friendly|^otherwise, you can re-roll one hit roll|deadly demise ability is destroyed while it is within 6/i,
  install(game, p) { const G0 = require('./geom');
    const psyNear = (g, u) => g.units.some(x => x.owner === p && x !== u && x.location === 'battlefield' && U.alive(x).length && kwHas(x, 'THOUSAND SONS', 'PSYKER') && U.alive(x).some(xm => U.alive(u).some(um => G0.hdist(um, xm) <= 6 + 1e-9)));
    const sel = async (g, u, who) => { if (u.owner !== p || !kwHas(u, 'THOUSAND SONS', 'VEHICLE')) return;
      const near = psyNear(g, u); u.flags.freeRr = near ? { hit: 1, wound: 1, dmg: 1 } : { hit: 1, wound: 1, dmg: 1, either: true };
      await g.notify(`Warpforged Cabal: ${u.name} ${near ? 'puede repetir una tirada de impactar, una de herir y una de daño' : 'puede repetir una tirada de impactar, de herir o de daño'}.`, p); };
    game.on('unitSelectedToShoot', sel); game.on('unitSelectedToFight', sel);
    // Deadly Demise: 5+ en lugar de 6 si hay un THOUSAND SONS PSYKER amigo a ≤6"
    for (const u of game.units.filter(x => x.owner === p && kwHas(x, 'THOUSAND SONS', 'VEHICLE'))) { const prev = u.flags.ddThresholdFn; u.flags.ddThresholdFn = m => { const v = prev ? prev(m) : 0; return psyNear(game, u) ? (v ? Math.min(v, 5) : 5) : v; }; } } });
COMBINE[norm('Changehost of Deceit')] = ({ covers: /^\[?scintillating legions\]? units from your army have the following|^daemonic illusions|^while a friendly \[?thousand sons psyker\]? unit is within 6.{0,2} of and visible to this unit, models|^\[?thousand sons\]? units from your army have the following ability|^mortal sorcery|^while a friendly \[?scintillating legions psyker\]? unit is within 6|^\[restrictions\] you can include \[?scintillating|^the combined points cost of such units|^incursion:|^up to 500 pts|^up to 1000 pts|^up to 1500 pts|^no \[?scintillating legions\]? models/i,
  install(game, p) { const G0 = require('./geom'), T = require('./terrain');
    const vis = (a, b) => U.alive(a).some(am => U.alive(b).some(bm => G0.hdist(am, bm) <= 6 + 1e-9 && T.visible(am, bm, game.env())));
    const mine = pred => game.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && pred(x));
    // Daemonic Illusions (Aura, SCINTILLATING LEGIONS): THOUSAND SONS PSYKER amigos a ≤6" y visibles tienen 4+ invulnerable contra ataques a distancia
    // Mortal Sorcery (Aura, THOUSAND SONS): SCINTILLATING LEGIONS PSYKER amigos a ≤6" y visibles tienen la habilidad Cabal of Sorcerers
    for (const u of game.units.filter(x => x.owner === p)) {
      if (kwHas(u, 'THOUSAND SONS', 'PSYKER')) { const prev = u.flags.invRangedFn; u.flags.invRangedFn = m => { const v = prev ? prev(m) : null; return (u.location === 'battlefield' && mine(s => s !== u && kwHas(s, 'SCINTILLATING LEGIONS') && vis(s, u)).length) ? (v != null ? Math.min(v, 4) : 4) : v; }; }
      if (kwHas(u, 'SCINTILLATING LEGIONS', 'PSYKER')) { const prev = u.flags.cabalGrantedFn; u.flags.cabalGrantedFn = x => (prev && prev(x)) || mine(s => s !== x && kwHas(s, 'THOUSAND SONS') && vis(s, x)).length > 0; } } } });
COMBINE[norm('Soulforged Warpack')] = ({ covers: /^each time a \[?heretic astartes daemon vehicle\]? unit from your army makes a dark pact|^if it does, subtract 1 from the resulting leadership test|^each time a model in that unit makes a ranged attack, add 1 to the wound roll|^add 2 to the attacks characteristic of melee weapons equipped by models in that unit/i,
  install(game, p) { (game.pactInvokeFns ||= []).push(async u => { if (u.owner !== p || !kwHas(u, 'HERETIC ASTARTES', 'DAEMON', 'VEHICLE')) return null;
    const yes = await game.ask('useUnitAbility', p, { unit: u, ability: 'Invoke its contract', text: 'Dark Pact: −1 al test de Liderazgo; hasta el final de la fase +1 a herir con ataques a distancia y +2 Ataques en armas cuerpo a cuerpo' }, () => true); if (!yes) return null;
    return { ldMod: -1, post: async () => { u.flags.contractInv = game.round + ':' + game.turn + ':' + game.phase;   // «if your unit invokes its contract» (Desperate Pledge)
      mkEff(game, p, 'Soulforged Warpack', u, [{ k: 'atk.mod', scope: 'ranged', stat: 'to wound', n: 1 }, { k: 'wep.A', scope: 'melee', n: 2 }], 'phase'); await game.notify(`Soulforged Warpack: ${u.name} invoca su contrato (+1 a herir a distancia, +2 Ataques cuerpo a cuerpo hasta el final de la fase).`, p); } }; }); } });
COMBINE[norm('Chaos Cult')] = ({ covers: /^each time a \[?damned\]? unit from your army with the dark pacts ability|^if it does, until the end of the phase, add 2 to the move characteristic|^desperate pacts each time a unit makes a desperate pact/i,
  install(game, p) { const arrived = new Map();
    game.on('unitSetUp', async (g, u) => { arrived.set(u, g.turn); });
    const pact = async (u, what) => { if (u.owner !== p || !kwHas(u, 'DAMNED') || !((u.sheet && u.sheet.rules && u.sheet.rules.faction) || []).some(a => /dark pacts/i.test(a)) || arrived.get(u) === game.turn) return;
      if (u.flags._ccPact === game.turn + ':' + game.phase) return;
      const yes = await game.ask('desperatePact', p, { unit: u, reason: 'Chaos Cult' }, () => false); if (!yes) return; u.flags._ccPact = game.turn + ':' + game.phase;
      const r = U.leadershipRoll(u, game.dice); await game.notify(`Desperate Pact (Chaos Cult): ${u.name} — test de Liderazgo ${r.roll} → ${r.success ? 'superado' : 'fallado'}.`, p);
      if (!r.success) { const n = game.dice.expr('D3'); await game.notify(`${u.name} sufre ${n} heridas mortales por el Desperate Pact.`, p); await require('./attack').mortalWoundsA(game.ctx(), u, n); await game.flushDestroyed(); if (!U.alive(u).length) return; }
      mkEff(game, p, 'Desperate Pact (Chaos Cult)', u, [{ k: 'unit.moveBonus', n: 2 }, { k: 'unit.chargeMod', n: 2 }], 'phase'); await game.notify(`${u.name}: +2 al Movimiento y +2 a las tiradas de carga hasta el final de la fase.`, p); };
    game.on('unitSelectedToMove', async (g, u, type) => { if (type === 'normal' || type === 'advance') await pact(u, 'move'); });
    game.on('beforeChargeRoll', async (g, u) => pact(u, 'charge')); } });
COMBINE[norm('Court of the Phoenician')] = ({ covers: /^\[?emperor.s children\]? units from your army have the following ability|^sensational performance|^each time this unit is selected to fight, if this unit made a charge move|^if it does, until the end of the phase:?$|^this unit cannot target a unit|^improve the strength and armour penetration characteristics of this unit.s melee weapons by 1|^master of the pageant/i,
  install(game, p) { const ec = u => u.owner === p && kwHas(u, 'EMPEROR’S CHILDREN');
    game.on('startOfTurn', async () => { for (const u of game.units.filter(ec)) u.flags.erStartOfTurn = new Set(game.engagedWith(u)); });
    game.on('unitSelectedToFight', async (g, u, who) => { if (!ec(u) || who !== p || !g.tf(u).charged) return;
      const yes = await g.ask('useUnitAbility', p, { unit: u, ability: 'Sensational Performance', text: 'Hasta el final de la fase: +1 Fuerza y +1 PA a las armas cuerpo a cuerpo; no puede apuntar a una unidad con la que estuviera en alcance de enganche al inicio del turno ni a una que haya sido objetivo de otro ataque esta fase' }, () => true); if (!yes) return;
      u.flags.spPerf = g.turn + ':' + g.phase; { const ban = (g.pf(u).formlessBan ||= new Set()); for (const e of g.enemies(p)) if ((u.flags.erStartOfTurn && u.flags.erStartOfTurn.has(e)) || g.targetedByOthers(u, e)) ban.add(e); } mkEff(g, p, 'Sensational Performance', u, [{ k: 'atk.mod', scope: 'melee', stat: 's', n: 1 }, { k: 'atk.mod', scope: 'melee', stat: 'ap', n: 1 }], 'phase');
      await g.notify(`Sensational Performance: ${u.name} mejora Fuerza y PA de sus armas cuerpo a cuerpo en 1 hasta el final de la fase.`, p); });
    // Master of the Pageant: una vez por ronda, al elegir como objetivo de Sinuous Breach / Prideful Superiority a una unidad FULGRIM, −1PC
    let lastRound = -1;
    (game.stratDiscountFns ||= []).push(async (pl, def, target) => { if (pl !== p || !target || !/^(sinuous breach|prideful superiority)$/i.test(def.name) || !kwHas(target, 'FULGRIM') || lastRound === game.round) return 0; lastRound = game.round; await game.notify(`Master of the Pageant: ${def.name} cuesta 1PC menos.`, p); return -1; }); } });
const slaChosen = ({ covers: /^\[?emperor.s children character\]? units from your army can ignore any or all modifiers|^at the start of the battle, your \[?warlord.?\]?.s unit is your army.s favoured champions|^the first time in each player.s turn that an \[?emperor.s children character\]? unit|^each time a model in your army.s favoured champions unit makes an attack/i,
  install(game, p) { const ch = u => u.owner === p && kwHas(u, 'EMPEROR’S CHILDREN', 'CHARACTER'); let champ = null; const done = {};
    // Ignorar modificadores a Move/Advance/Charge: el jugador solo querría ignorar los negativos
    const apply = () => { for (const u of game.units.filter(ch)) u.flags.ignoreNegMods = true; };
    game.on('startOfBattle', async () => { apply(); champ = game.players[p].warlordUnit || null; if (champ) await game.notify(`Slaanesh’s Chosen: ${champ.name} es el Favoured Champions de tu ejército.`, p); });
    for (const u of game.units.filter(ch)) mkEff(game, p, "Slaanesh’s Chosen (Favoured Champions)", u, [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 'all', cond: { fn: () => champ === u && U.alive(u).length > 0 } }], 'battle');
    const after = async (g, u) => { if (!ch(u) || !U.alive(u).length) return; const k = g.turn; if (done[k]) return; const killed = [...(u.flags.hitUnits || [])].some(t => t.owner !== p && !U.alive(t).length); if (!killed) return;
      done[k] = true; if (champ !== u) { champ = u; await g.notify(`Slaanesh’s Chosen: ${u.name} destruye una unidad enemiga y pasa a ser el nuevo Favoured Champions (repite tiradas de herir).`, p); } };
    game.on('afterShooting', after); game.on('afterFight', after); } });
COMBINE[norm('Slaanesh’s Chosen')] = slaChosen; COMBINE[norm("Slaanesh's Chosen")] = slaChosen;
COMBINE[norm('Infernal Lance')] = ({ covers: /malefic surge|^each one that does must first take a leadership|^then, until the start of your next command phase, that unit is empowered|^while a unit is empowered|^once that unit has used|^unholy hunger|^when a model in this unit makes a normal, advance or fall back move, until the end of the phase, add 3|^diabolic power|^when this unit is selected to shoot or fight, select either|^until the end of the phase, weapons equipped by models in this unit have the selected|^unnatural fortitude|^when this unit is selected as the target of an attack, select one of the following|^models in this unit have a 5\+ invulnerable|^models in this unit have the feel no pain 6\+|^designer.s note|^we recommend placing a token|^errata|^show infernal lance|^change unnatural fortitude/i,
  install(game, p) { const kn = u => u.owner === p && kwHas(u, 'CHAOS KNIGHTS'); const A2 = require('./attack');
    // Malefic Surge: en tu fase de mando, test de Liderazgo; si falla D3 heridas mortales; luego queda Empowered hasta tu siguiente fase de mando
    const surge = async (g, u) => { const r = U.leadershipRoll(u, g.dice); await g.notify(`Malefic Surge: ${u.name} — test de Liderazgo ${r.roll} → ${r.success ? 'superado' : 'fallado'}.`, p);
      if (!r.success) { const n = g.dice.expr('D3'); await g.notify(`${u.name} sufre ${n} heridas mortales.`, p); await A2.mortalWoundsA(g.ctx(), u, n); await g.flushDestroyed(); if (!U.alive(u).length) return false; }
      u.flags.empowered = true; await g.notify(`${u.name} queda Empowered hasta tu siguiente fase de mando.`, p); return true; };
    game.players[p].malefic = { surge };   // Profane Symbiosis
    game.on('startOfCommand', async (g, who) => { if (who !== p) return; for (const u of g.units.filter(kn)) u.flags.empowered = false;
      for (const u of g.units.filter(x => kn(x) && x.location === 'battlefield' && U.alive(x).length)) {
        const yes = await g.ask('useUnitAbility', p, { unit: u, ability: 'Malefic Surge', text: 'Test de Liderazgo (si falla, D3 heridas mortales); después la unidad queda Empowered y puede usar una habilidad de Malefic Surge' }, () => false); if (!yes) continue;
        await surge(g, u); } });
    const spend = async (g, u, label, text) => { if (!u.flags.empowered) return false; const yes = await g.ask('useUnitAbility', p, { unit: u, ability: label, text }, () => true); if (!yes) return false; u.flags.empowered = false; return true; };
    game.on('unitSelectedToMove', async (g, u, type) => { if (!kn(u) || !['normal', 'advance', 'fallback'].includes(type)) return;
      if (await spend(g, u, 'Unholy Hunger', '+3" al Movimiento de sus modelos hasta el final de la fase')) { mkEff(g, p, 'Unholy Hunger', u, [{ k: 'unit.moveBonus', n: 3 }], 'phase'); await g.notify(`Unholy Hunger: ${u.name} suma 3" a su Movimiento hasta el final de la fase.`, p); } });
    const dp = async (g, u, who) => { if (!kn(u) || who !== p || !u.flags.empowered) return;
      if (!(await spend(g, u, 'Diabolic Power', 'Elegir [LETHAL HITS] o [SUSTAINED HITS 1] para sus armas hasta el final de la fase'))) return;
      const ab = await g.ask('selectPactAbility', p, { unit: u, options: ['LETHAL HITS', 'SUSTAINED HITS 1'] }, () => 'LETHAL HITS'); const abil = ab === 'SUSTAINED HITS 1' ? 'SUSTAINED HITS 1' : 'LETHAL HITS';
      mkEff(g, p, 'Diabolic Power', u, [{ k: 'atk.abil', scope: 'all', abil }], 'phase'); await g.notify(`Diabolic Power: las armas de ${u.name} ganan [${abil}] hasta el final de la fase.`, p); };
    game.on('unitSelectedToShoot', dp); game.on('unitSelectedToFight', dp);
    game.on('targetsSelected', async (g, att, targets) => { if (att.owner === p) return; for (const t of (targets || [])) { if (!kn(t) || !t.flags.empowered) continue;
      if (!(await spend(g, t, 'Unnatural Fortitude', 'Hasta el final de la fase: invulnerable 5+ o Feel No Pain 6+'))) continue;
      const c = await g.ask('selectAbilityMode', p, { unit: t, reason: 'Unnatural Fortitude', options: ['Invulnerable 5+', 'Feel No Pain 6+'] }, () => 'Invulnerable 5+'); const inv = typeof c === 'number' ? c === 0 : /invuln/i.test(String(c));
      mkEff(g, p, 'Unnatural Fortitude', t, [inv ? { k: 'unit.inv', x: 5 } : { k: 'unit.fnp', x: 6 }], 'phase'); await g.notify(`Unnatural Fortitude: ${t.name} tiene ${inv ? 'invulnerable 5+' : 'Feel No Pain 6+'} hasta el final de la fase.`, p); } }); } });
COMBINE[norm('Houndpack Lance')] = ({ covers: /^in your command phase, select up to one enemy unit|^that enemy unit is marked prey|^or:\s*(\[?sustained hits 1\]?\.?)?$|^\[?sustained hits 1\]?\.?$|^when a friendly \[?war dogs?\]? unit is selected to attack|^at the start of your command phase, select one unit from your opponent.s army|^until the start of your next command phase, each time a \[?war dog\]? model|^\[?keywords\]? while using the houndpack|^your army must include three or more|^\[?war dog\]? units from your army have the \[?battleline\]?|^when mustering your army, select three|^until the end of the battle, those units have the \[?character\]?|^this means that the selected units can be given/i,
  install(game, p) { const G0 = require('./geom'), T = require('./terrain'); const wd = u => u.owner === p && kwHas(u, 'WAR DOG');
    game.on('startOfBattle', async (g) => { const pl = g.players[p]; const dogs = g.units.filter(wd); for (const u of dogs) mkEff(g, p, 'Houndpack Lance', u, [{ k: 'unit.addKw', kw: 'BATTLELINE' }], 'battle');
      // v1.7: al reunir el ejército se eligen tres unidades WAR DOG: hasta el final de la batalla tienen CHARACTER y Strategic Commander (pueden llevar mejoras y ser WARLORD)
      const isSel = u => !!(u.enhancement || pl.warlordUnit === u || (pl.warlord && u.models && u.models.includes(pl.warlord)));
      const sel = dogs.filter(isSel).concat(dogs.filter(u => !isSel(u))).slice(0, 3);
      for (const u of sel) { if (!kwHas(u, 'CHARACTER')) mkEff(g, p, 'Houndpack Lance', u, [{ k: 'unit.addKw', kw: 'CHARACTER' }], 'battle'); (u.flags ||= {}).strategicCommander = true; } });
    let mark = null;   // v1.7: en tu fase de mando eliges hasta una unidad enemiga («marked prey») hasta el final del turno; al ser elegida para atacar, una unidad WAR DOG elige [LETHAL HITS] o [SUSTAINED HITS 1] contra ella
    game.on('startOfCommand', async (g, who) => { if (who !== p) return; mark = null;
      const foes = g.units.filter(e => e.owner !== p && e.location === 'battlefield' && U.alive(e).length); if (!foes.length) return;
      const c = await g.ask('selectEnemyUnit', p, { units: foes, reason: 'Marked Prey (opcional: hasta una unidad)', optional: true }, () => foes[0]); mark = foes.includes(c) ? c : null;
      if (mark) await g.notify(`Marked Prey: ${mark.name} queda marcada hasta el final del turno; cuando una unidad WAR DOG sea elegida para atacar, sus ataques contra ella tendrán [LETHAL HITS] o [SUSTAINED HITS 1] (a elegir).`, p); });
    game.on('endOfTurn', async () => { mark = null; });
    const go = async (g, u, who) => { if (who !== p || !wd(u) || !mark || !U.alive(mark).length) return; const t = mark;
      const opts = ['[LETHAL HITS]', '[SUSTAINED HITS 1]']; const c = await g.ask('selectAbilityMode', p, { unit: u, options: opts, reason: 'Marked Prey' }, () => opts[0]); const ab = (typeof c === 'number' ? opts[c] : opts.find(o => o === c)) || opts[0];
      mkEff(g, p, 'Marked Prey', u, [{ k: 'atk.abil', scope: 'all', abil: ab.replace(/[\[\]]/g, ''), cond: { fn: (gg, att, mod, tg) => tg === t } }], 'phase'); await g.notify(`Marked Prey: los ataques de ${u.name} contra ${t.name} tienen ${ab} hasta el final de la fase.`, p); };
    game.on('unitSelectedToShoot', go); game.on('unitSelectedToFight', go); } });
COMBINE[norm('Carnival of Excess')] = ({ covers: /empowered|^if such a weapon already has that ability|^the combined points cost of such units|^incursion:?$|^strike force:?$|^onslaught:?$|^\[?legions of excess\]? you can include|^up to (500|1000|1500) pts|^no \[?legions of excess\]? models from your army can be your/i,
  install(game, p) {
    // Daemonic Empowerment: EMPEROR'S CHILDREN y LEGIONS OF EXCESS a ≤6" entre sí están Empowered → [SUSTAINED HITS 1]; si el arma ya lo tiene, Crítico en Hit roll sin modificar de 5+
    game.on('startOfBattle', async (g) => { for (const u of g.units.filter(x => x.owner === p)) { const ec = kwHas(u, 'EMPEROR’S CHILDREN'), loe = kwHas(u, 'LEGIONS OF EXCESS'); if (!ec && !loe) continue;
      const self = { near: [{ kw: [ec ? 'LEGIONS OF EXCESS' : 'EMPEROR’S CHILDREN'], d: 6 }] };
      mkEff(g, p, 'Daemonic Empowerment', u, [{ k: 'atk.abil', scope: 'all', abil: 'SUSTAINED HITS 1', cond: { noWAbil: 'SUSTAINED HITS' }, self }, { k: 'atk.crit', what: 'hit', n: 5, cond: { wAbil: 'SUSTAINED HITS' }, self }], 'battle'); } }); } });
COMBINE[norm('Coterie of the Conceited')] = ({ covers: /^at the start of the battle round, if your \[?warlord\]? is on the battlefield, you must pledge|^at the end of the battle round, if the number of enemy units destroyed|^otherwise, you do not gain any pact points|^\[?emperor.s children\]? units from your army gain a bonus depending on how many pact points|^\[?pact points ?bonus\]?/i,
  install(game, p) { const A2 = require('./attack'); let pledge = null, killed = 0, pts = 0;
    for (const u of game.units.filter(x => x.owner === p && kwHas(x, 'EMPEROR’S CHILDREN'))) mkEff(game, p, 'Pact Points', u, [
      { k: 'atk.rr', scope: 'all', what: 'hit', v: 1, self: { flag: 'pact1' } }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 1, self: { flag: 'pact3' } },
      { k: 'atk.abil', scope: 'melee', abil: 'LETHAL HITS', self: { flag: 'pact5' } }, { k: 'atk.abil', scope: 'melee', abil: 'SUSTAINED HITS 1', self: { flag: 'pact5' } }, { k: 'atk.crit', what: 'hit', n: 5, self: { flag: 'pact7' } }], 'battle');
    game.players[p].pledgeApi = { inc: () => { if (pledge == null) return null; pledge++; return pledge; } };   // Unbound Arrogance
    const flags = () => { for (const u of game.units.filter(x => x.owner === p)) { u.flags.pact1 = pts >= 1; u.flags.pact3 = pts >= 3; u.flags.pact5 = pts >= 5; u.flags.pact7 = pts >= 7; } };
    game.on('unitDestroyed', async (g, u) => { if (u.owner !== p) killed++; });
    game.on('startOfRound', async (g) => { killed = 0; pledge = null; const w = g.players[p].warlord; if (!w || w.destroyed || !w.unit || w.unit.location !== 'battlefield') return;
      const en = g.units.filter(e => e.owner !== p && U.alive(e).length && e.location !== 'destroyed').length; const c = await g.ask('pledgeNumber', p, { max: en, reason: 'Coterie of the Conceited (promesa a Slaanesh: unidades enemigas destruidas esta ronda)' }, () => 1);
      pledge = Math.max(0, Math.min(en, +c || 0)); await g.notify(`Coterie of the Conceited: prometes a Slaanesh destruir ${pledge} unidad(es) enemiga(s) esta ronda.`, p); });
    game.on('endOfRound', async (g) => { if (pledge == null) return; const w = g.players[p].warlord;
      if (killed >= pledge) { pts += pledge; flags(); await g.notify(`Coterie of the Conceited: promesa cumplida (${killed}/${pledge}); ganas ${pledge} Pact points (total ${pts}).`, p); }
      else { await g.notify(`Coterie of the Conceited: promesa incumplida (${killed}/${pledge}); no ganas Pact points y tu Warlord sufre D3 heridas mortales.`, p); if (w && !w.destroyed) { const n = g.dice.expr('D3'); A2.loseWounds(g.ctx(), w, n, false, true); await g.flushDestroyed(); } }
      pledge = null; }); } });
COMBINE[norm('Bringers of Flame')] = ({ covers: /^errata|^show bringers of flame/i, install() {} });
COMBINE[norm('Champions of Faith')] = ({ covers: /^in your command phase, you can select up to 3 \[?adepta sororitas\]? units|^add 1.{0,2} to the move characteristic of models in that unit|^improve the leadership characteristic of models in that unit by 1|^improve the weapon skill and ballistic skill characteristics of weapons equipped by|^keywords? while a \[?celestian sacresants\]? unit/i,
  install(game, p) { const { addState } = require('./armyrules'); const SPEC = ['BATTLE SISTERS SQUAD', 'CELESTIAN INSIDIANTS', 'CELESTIAN SACRESANTS', 'PARAGON WARSUITS']; const hasK = (m, k) => U.modelKw(m).includes(k) || (m.unit && U.unitKeywords(m.unit).has(k));
    let prevOC = new Map();
    game.on('startOfCommand', async (g, who) => { if (who !== p) return;
      for (const [u, fn] of prevOC) u.flags.ocBonusFn = fn; prevOC = new Map();
      const opts = g.units.filter(u => u.owner === p && U.alive(u).length && kwHas(u, 'ADEPTA SORORITAS')); if (!opts.length) return;
      const pick = ((await g.ask('righteousPurpose', p, { options: opts, max: 3 }, () => opts.slice(0, 3))) || []).slice(0, 3); if (!pick.length) return;
      for (const u of pick) { addState(g, u, p, 'righteous', 'nextCommand', 'Champions of Faith');
        const ops = [{ k: 'unit.moveBonus', n: 1 }, { k: 'unit.stat', stat: 'Ld', n: -1 }];
        for (const m of U.alive(u).filter(mm => SPEC.some(k => hasK(mm, k)))) ops.push({ k: 'atk.mod', scope: 'ranged', stat: 'bs', n: 1, onlyModel: m }, { k: 'atk.mod', scope: 'melee', stat: 'ws', n: 1, onlyModel: m });
        mkEff(g, p, 'Champions of Faith (Righteous)', u, ops, 'nextCommand');
        if (kwHas(u, 'CELESTIAN SACRESANTS')) { prevOC.set(u, u.flags.ocBonusFn); const prev = u.flags.ocBonusFn; u.flags.ocBonusFn = m => (prev ? prev(m) : 0) + (hasK(m, 'CELESTIAN SACRESANTS') ? 1 : 0); } }
      await g.notify('Champions of Faith: ' + pick.map(u => u.name).join(', ') + ' son Righteous (+1" Move, +1 Ld, +1 WS/BS donde corresponde, +1 OC a Sacresants) hasta el inicio de tu siguiente fase de mando.', p); }); } });
COMBINE[norm('Penitent Host')] = ({ covers: /^at the start of your command phase, you can select one of the following vows of atonement|^you can only select each vow of atonement once per battle|^the path of the penitent|^absolution in battle|^death before disgrace|^on a 2\+, do not remove it from play|^errata|^show penitent host/i,
  install(game, p) { const VOWS = ['The Path of the Penitent', 'Absolution in Battle', 'Death Before Disgrace']; const used = new Set(); let cur = null, mv = [];
    const pen = u => u.owner === p && kwHas(u, 'PENITENT'); const isPen = m => U.modelKw(m).includes('PENITENT') || (m.unit && U.unitKeywords(m.unit).has('PENITENT'));
    for (const u of game.units.filter(pen)) { u.flags.lingerOnDeath = 2; u.flags.lingerMeleeOnly = true; u.flags.lingerModelFn = m => cur === 'Death Before Disgrace' && isPen(m); }
    game.on('startOfCommand', async (g, who) => { if (who !== p) return; for (const e of mv) { endEff(e); g.activeEffects = (g.activeEffects || []).filter(x => x !== e); } mv = []; cur = null;
      const opts = VOWS.filter(v => !used.has(v)); if (!opts.length) return;
      const c = await g.ask('chooseAbilityOption', p, { ability: 'Vows of Atonement', options: ['No elegir', ...opts] }, () => 0); const k = typeof c === 'number' ? c : ['No elegir', ...opts].indexOf(c); if (!(k > 0)) return;
      cur = opts[k - 1]; used.add(cur); await g.notify(`Vow of Atonement: ${cur} activo hasta el inicio de tu siguiente fase de mando.`, p);
      if (cur === VOWS[0]) for (const u of g.units.filter(pen)) mv.push(mkEff(g, p, cur, u, [{ k: 'unit.moveBonus', n: 3 }], 'nextCommand')); });
    game.on('unitSelectedToFight', async (g, u, who) => { if (cur !== 'Absolution in Battle' || u.owner !== p || !g.tf(u).charged) return; const ms = U.alive(u).filter(isPen); if (!ms.length) return;
      mkEff(g, p, 'Absolution in Battle', u, ms.flatMap(m => [{ k: 'wep.A', scope: 'melee', n: 1, onlyModel: m }, { k: 'atk.mod', scope: 'melee', stat: 's', n: 1, onlyModel: m }]), 'phase'); await g.notify(`Absolution in Battle: los modelos PENITENT de ${u.name} suman +1 Ataques y +1 Fuerza hasta el final de la fase.`, p); }); } });
COMBINE[norm('Butchers of Khorne')] = ({ covers: /^at the start of the fight phase, if a friendly \[?terminator squad\]? unit is engaged|^until the end of the phase, that blessing of khorne is active for friendly \[?terminator squad\]? units/i,
  install(game, p) { game.on('startOfFight', async (g) => { if (!g.blessingsOnce) return; const ts = g.units.filter(u => u.owner === p && u.location === 'battlefield' && U.alive(u).length && kwHas(u, 'TERMINATOR SQUAD')); if (!ts.some(u => g.engaged(u))) return; await g.blessingsOnce(ts, 'Butchers of Khorne'); }); } });
COMBINE[norm('Khorne Daemonkin')] = ({ covers: /^each time a \[?blood legions\]? or \[?world eaters\]? unit from your army destroys an enemy unit|^enraged abjuration|^daemonic rage|^boon of blood|^might of khorne|^\[?restrictions\]? you can include the \[?blood legions\]?|^up to (500|1000|1500) pts|^no \[?blood legions\]? model from your army can be your/i,
  install(game, p) { let btp = 0; const have = new Set(); const bl = u => u.owner === p && kwHas(u, 'BLOOD LEGIONS'), blwe = u => u.owner === p && (kwHas(u, 'BLOOD LEGIONS') || kwHas(u, 'WORLD EATERS'));
    game.on('unitDestroyed', async (g, dead) => { const k = dead.lastAttackerUnit; if (dead.owner === p || !k || !blwe(k)) return; const r = g.dice.d6(); await g.notify(`Blood Tithe: ${k.name} destruye a ${dead.name}; tirada D6 = ${r}${r >= 3 ? ' → ganas 1 BTP (total ' + (btp + 1) + ')' : ' → sin BTP'}.`, p); if (r >= 3) btp++; });
    const AB = [['Enraged Abjuration', 2, u => blwe(u), [{ k: 'unit.fnp', x: 5, vs: 'psychic' }, { k: 'unit.fnp', x: 5, vs: 'mortal' }]], ['Daemonic Rage', 3, bl, [{ k: 'atk.abil', scope: 'melee', abil: 'LANCE' }]], ['Boon of Blood', 4, bl, [{ k: 'unit.inv', x: 4 }]], ['Might of Khorne', 5, bl, 'blessings']];
    const spend = async g => { const opts = AB.filter(a => !have.has(a[0]) && btp >= a[1]); if (!opts.length) return;
      const lbl = ['No gastar', ...opts.map(a => `${a[0]} [${a[1]}BTP]`)]; const c = await g.ask('chooseAbilityOption', p, { ability: 'Blood Tithe (tienes ' + btp + ' BTP)', options: lbl }, () => 0); const k = typeof c === 'number' ? c : lbl.indexOf(c); if (!(k > 0)) return;
      const a = opts[k - 1]; btp -= a[1]; have.add(a[0]);
      for (const u of g.units.filter(a[2])) { if (a[3] === 'blessings') u.flags.grantedBlessings = true; else mkEff(g, p, a[0], u, a[3], 'battle'); }
      await g.notify(`Blood Tithe: activas ${a[0]} hasta el final de la batalla (gastas ${a[1]} BTP; te quedan ${btp}).`, p); };
    game.khorne = { active: n => have.has(n), gain: async (n, why) => { btp += n; await game.notify(`${why}: ganas ${n} BTP (total ${btp}).`, p); }, spend: () => spend(game) };   // API para estratagemas (A Worthy Skull, Daemonic Fury…)
    game.on('startOfCommand', async (g, who) => { if (who !== p) return; await spend(g); }); } });
COMBINE[norm('Cult of Blood')] = ({ covers: /^at the start of your command phase, you can select one of the idols of khorne|^until the start of your next command phase, that ability is active|^you can only select each idols of khorne|^idol of (infinite rage|burning wrath|blessed blood)|^\[?keywords?\]? \[?jakhals\]? and \[?goremongers\]? units from your army have the \[?battleline\]?/i,
  install(game, p) { const used = new Set(); let cur = null; const IDOLS = ['Idol of Infinite Rage', 'Idol of Burning Wrath', 'Idol of Blessed Blood']; const sub = u => u.owner === p && (kwHas(u, 'JAKHALS') || kwHas(u, 'GOREMONGERS'));
    const G0 = require('./geom'); const over = new Map(); const idolOf = b => over.get(b) || cur;   // Brazen Idol: el Idol elegido está activo para esa unidad en lugar de cualquier otro
    const nearI = (u, idol) => !!idol && game.units.some(b => b.owner === p && b.location === 'battlefield' && b !== u && U.alive(b).length && kwHas(b, 'WORLD EATERS') && ((kwHas(b, 'TITANIC') ? 9 : kwHas(b, 'MONSTER') ? 6 : 0) > 0) && idolOf(b) === idol && U.alive(b).some(bm => U.alive(u).some(um => G0.hdist(um, bm) <= (kwHas(b, 'TITANIC') ? 9 : 6) + (game.auraBonus ? game.auraBonus(b) : 0) + 1e-9)));
    game.idolOverride = (b, idol) => { over.set(b, idol); };
    game.on('startOfBattle', async (g) => { for (const u of g.units.filter(sub)) mkEff(g, p, 'Cult of Blood', u, [{ k: 'unit.addKw', kw: 'BATTLELINE' }], 'battle');
      for (const u of g.units.filter(sub)) { const prev = u.flags.invFn; u.flags.invFn = m => { const v = prev ? prev(m) : null; return nearI(u, IDOLS[2]) ? (v != null ? Math.min(v, 4) : 4) : v; };
        mkEff(g, p, 'Idol of Infinite Rage', u, [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1, self: { flag: 'idolRage' } }, { k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, self: { flag: 'idolRage' } }], 'battle'); } });
    const setRage = () => { for (const u of game.units.filter(sub)) u.flags.idolRage = nearI(u, IDOLS[0]); };
    game.on('startOfCommand', async (g, who) => { if (who !== p) return; cur = null; over.clear();
      if (!g.units.some(b => b.owner === p && kwHas(b, 'WORLD EATERS') && (kwHas(b, 'TITANIC') || kwHas(b, 'MONSTER')) && U.alive(b).length)) return;
      const opts = IDOLS.filter(i => !used.has(i)); if (!opts.length) return; const lbl = ['No elegir', ...opts]; const c = await g.ask('chooseAbilityOption', p, { ability: 'Idols of Khorne', options: lbl }, () => 0); const k = typeof c === 'number' ? c : lbl.indexOf(c); if (!(k > 0)) return;
      cur = opts[k - 1]; used.add(cur); await g.notify(`Idols of Khorne: ${cur} activo hasta el inicio de tu siguiente fase de mando.`, p); });
    for (const ev of ['startOfMovement', 'startOfShooting', 'startOfCharge', 'startOfFight', 'unitSelectedToShoot', 'unitSelectedToFight']) game.on(ev, async () => setRage());
    game.on('unitSelectedToMove', async (g, u, type) => { if (!sub(u) || !nearI(u, IDOLS[1])) return; const ops = [{ k: 'unit.moveBonus', n: 1 }]; if (type === 'advance') ops.push({ k: 'unit.advRollBonus', n: 1 }); mkEff(g, p, IDOLS[1], u, ops, 'phase'); await g.notify(`Idol of Burning Wrath: ${u.name} suma +1" de Movimiento${type === 'advance' ? ' y +1 a la tirada de Advance' : ''}.`, p); });
    game.on('beforeChargeRoll', async (g, u) => { if (!sub(u) || !nearI(u, IDOLS[1])) return; mkEff(g, p, IDOLS[1], u, [{ k: 'unit.chargeMod', n: 1 }], 'phase'); await g.notify(`Idol of Burning Wrath: ${u.name} suma +1 a la tirada de carga.`, p); }); } });
COMBINE[norm('Grand Coven')] = ({ covers: /^in your command phase, you can select one of the abilities listed below to take effect|^you can only select each of these abilities once per battle|^imbued manifestation|^psychic maelstrom|^wrath of the immaterium/i,
  install(game, p) { const used = new Set(), N = ['Imbued Manifestation', 'Psychic Maelstrom', 'Wrath of the Immaterium']; let effs = [];
    const OPS = { [N[0]]: [{ k: 'wep.R', scope: 'ranged', n: 6, cond: { wAbil: 'PSYCHIC' } }], [N[1]]: [{ k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, cond: { wAbil: 'PSYCHIC' } }], [N[2]]: [{ k: 'atk.abil', scope: 'all', abil: 'DEVASTATING WOUNDS', cond: { wAbil: 'PSYCHIC' } }] };
    game.players[p].kindred = { N, clear: u => { effs = effs.filter(e => { if (e.target !== u) return true; endEff(e); game.activeEffects = (game.activeEffects || []).filter(x => x !== e); return false; }); }, apply: (u, n) => { effs.push(mkEff(game, p, n, u, OPS[n], 'nextCommand')); } };   // Egotistical Power
    game.on('startOfCommand', async (g, who) => { if (who !== p) return; for (const e of effs) { endEff(e); g.activeEffects = (g.activeEffects || []).filter(x => x !== e); } effs = [];
      const opts = N.filter(n => !used.has(n)); if (!opts.length) return; const lbl = ['No elegir', ...opts]; const c = await g.ask('chooseAbilityOption', p, { ability: 'Kindred Sorcery', options: lbl }, () => 0); const k = typeof c === 'number' ? c : lbl.indexOf(c); if (!(k > 0)) return;
      const n = opts[k - 1]; used.add(n); for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'THOUSAND SONS'))) effs.push(mkEff(g, p, n, u, OPS[n], 'nextCommand')); await g.notify(`Kindred Sorcery: ${n} activo hasta el inicio de tu siguiente fase de mando.`, p); }); } });
COMBINE[norm('Vow-sworn Crusaders')] = ({ covers: /^at the start of the first battle round, you can select one vow listed below|^that vow is active for friendly \[?adeptus astartes\]? units|^abhor the witch|^have \[?precision\]?|^have \[?lance\]?|^accept any challenge|^friendly melee attacks that target a unit with a t greater|^uphold the honour|^friendly \[?infantry\]? units have|^at the end of your movement phase, if this unit is controlling an objective, that objective is secured|^when this unit is selected to make an advance move, that advance move does not prevent|^this unit.s melee attacks that target a \[?psyker\]? unit/i,
  install(game, p) { const T = require('./terrain'); const V = ['Abhor the Witch, Destroy the Witch', 'Accept Any Challenge, No Matter the Odds', 'Uphold the Honour of the Emperor']; let vow = null;
    game.on('startOfRound', async (g) => { if (g.round !== 1 || vow) return; const lbl = ['Ninguno', ...V]; const c = await g.ask('chooseAbilityOption', p, { ability: 'Templar Vows', options: lbl }, () => 1); const k = typeof c === 'number' ? c : lbl.indexOf(c); if (!(k > 0)) return; vow = V[k - 1];
      const mine = g.units.filter(u => u.owner === p && kwHas(u, 'ADEPTUS ASTARTES'));
      if (k === 1) for (const u of mine) mkEff(g, p, vow, u, [{ k: 'atk.abil', scope: 'melee', abil: 'PRECISION', cond: { kw: ['PSYKER'] } }, { k: 'atk.abil', scope: 'melee', abil: 'LANCE', cond: { kw: ['PSYKER'] } }], 'battle');
      if (k === 2) for (const u of mine) mkEff(g, p, vow, u, [{ k: 'atk.mod', scope: 'melee', stat: 'to wound', n: 1, cond: { fn: (gg, att, mod, tg, w) => { const S = parseInt(w && w.S, 10); return !!S && Math.max(0, ...U.alive(tg).map(m => m.prof.T || 0)) > S; } } }], 'battle');
      if (k === 3) { for (const u of mine.filter(x => kwHas(x, 'INFANTRY'))) mkEff(g, p, vow, u, [{ k: 'unit.flag', flag: 'actionAfterAdvance', val: true }], 'battle');
        g.on('endOfPhase', async (gg, ph, who) => { if (ph !== 'movement' || who !== p) return; if (gg.updateObjectives) gg.updateObjectives(); for (const o of gg.scenario.objectives || []) { if (o.controller !== p || o.secured === p) continue;
          if (gg.units.some(u => u.owner === p && u.location === 'battlefield' && kwHas(u, 'ADEPTUS ASTARTES', 'INFANTRY') && U.alive(u).some(m => T.inRange(m, o, gg.scenario)))) { o.secured = p; await gg.notify(`Uphold the Honour of the Emperor: el objetivo ${o.id ?? ''} queda asegurado.`, p); } } }); }
      await g.notify(`Templar Vows: ${vow} activo hasta el final de la batalla.`, p); }); } });
COMBINE[norm('Huron’s Marauders')] = ({ covers: /^in your command phase, select one of the following abilities|^until the start of your next command phase, each heretic astartes infantry|^at the start of each phase, if such a unit is visible|^huron.s elite|^mobile marauders|^each time a model in this unit makes an attack, add 1 to the hit roll|^this unit is eligible to shoot and declare a charge in a turn in which it fell back|^designer.s note|^if a unit is gaining eligibility to shoot and declare a charge/i,
  install(game, p) { const T = require('./terrain'); let chosen = null; const inf = u => u.owner === p && kwHas(u, 'HERETIC ASTARTES', 'INFANTRY') && u.location === 'battlefield' && U.alive(u).length;
    const seen = u => game.units.some(h => h.owner === p && h.location === 'battlefield' && U.alive(h).length && ((h.name || '').toUpperCase().includes('HURON') || kwHas(h, 'HURON BLACKHEART')) && U.alive(h).some(hm => U.alive(u).some(um => T.visible(um, hm, game.env()))));
    for (const u of game.units.filter(x => x.owner === p && kwHas(x, 'HERETIC ASTARTES', 'INFANTRY'))) mkEff(game, p, 'Huron’s Elite', u, [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1, self: { flag: 'huronElite' } }], 'battle');
    game.on('startOfCommand', async (g, who) => { if (who !== p) return; const lbl = ['Huron’s Elite', 'Mobile Marauders']; const c = await g.ask('chooseAbilityOption', p, { ability: 'Tyrannical Motivation', options: lbl }, () => 0); chosen = typeof c === 'number' ? lbl[c] || lbl[0] : (lbl.includes(c) ? c : lbl[0]); await g.notify(`Tyrannical Motivation: ${chosen} para tus unidades HERETIC ASTARTES INFANTRY hasta tu siguiente fase de mando (ambas si están a la vista de Huron Blackheart al inicio de la fase).`, p); });
    const phaseStart = async (g) => { for (const u of g.units.filter(inf)) { const both = seen(u); u.flags.huronElite = both || chosen === 'Huron’s Elite';
      if ((both || chosen === 'Mobile Marauders') && g.tf(u).fellBack) mkEff(g, p, 'Mobile Marauders', u, [{ k: 'unit.elig', do: 'shoot', after: 'fellback' }, { k: 'unit.elig', do: 'declare a charge', after: 'fellback' }], 'phase'); } };
    for (const ev of ['startOfMovement', 'startOfShooting', 'startOfCharge', 'startOfFight', 'startOfCommand']) game.on(ev, async g => phaseStart(g)); } });
COMBINE[norm('Warpstrike Champions')] = ({ covers: /^at the end of your opponent.s turn, you can select a number of|^\[?battle size ?number of units\]?|^once you have made your selections, remove those units/i,
  install(game, p) { game.on('endOfTurn', async (g, who) => { if (who === p) return; const max = { INCURSION: 1, 'STRIKE FORCE': 2, ONSLAUGHT: 3 }[String(g.battleSize || 'STRIKE FORCE').toUpperCase()] || 2;
      const el = g.units.filter(u => u.owner === p && u.location === 'battlefield' && U.alive(u).length && (kwHas(u, 'HERETIC ASTARTES', 'TERMINATOR') || kwHas(u, 'OBLITERATORS') || kwHas(u, 'MUTILATORS')) && !g.engaged(u)); if (!el.length) return;
      const c = await g.ask('selectUnitsToReserves', p, { options: el, max, reason: 'Warp Portals' }, () => []); const pick = (Array.isArray(c) ? c : []).filter(u => el.includes(u)).slice(0, max); if (!pick.length) return;
      for (const u of pick) { u.location = 'reserves'; U.alive(u).forEach(m => { m.onBattlefield = false; }); }
      await g.notify(`Warp Portals: ${pick.map(u => u.name).join(', ')} pasan a Reservas Estratégicas.`, p); }); } });
COMBINE[norm('Pactbound Zealots')] = ({ covers: /^\[?(?:khorne|tzeentch|nurgle|slaanesh|chaos undivided)\]?[.,]|^each time a unit with one of these keywords gains a weapon ability|^\[?units that gained\]?|^each time a model in this unit makes (?:a |an )?(?:melee |ranged )?attack, (?:an unmodified hit roll of 5\+ scores|re-roll a hit roll of 1)|^\[?restrictions\]?$|^you cannot select the \[?khorne\]? keyword|^\[?a character\]?\/\[?epic hero\]? unit can only|^a unit can only embark|^errata/i,
  install(game, p) { const M = ['KHORNE', 'TZEENTCH', 'NURGLE', 'SLAANESH', 'CHAOS UNDIVIDED'];
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'HERETIC ASTARTES') && !kwHas(x, 'EPIC HERO'))) { let m = M.find(k => kwHas(u, k)); if (!m) { const opts = M.filter(k => k !== 'KHORNE' || !kwHas(u, 'PSYKER')); const c = await g.ask('chooseAbilityOption', p, { ability: 'Marks of Chaos: ' + u.name, options: opts }, () => opts.length - 1); m = typeof c === 'number' ? opts[c] || 'CHAOS UNDIVIDED' : (opts.includes(c) ? c : 'CHAOS UNDIVIDED'); (u.addedKeywords ||= []).push(m); try { U.unitKeywords(u).add(m); } catch (e) {} } u.flags.mark = m; } });
    game.on('pactAbilityGained', async (g, u, abils) => { if (u.owner !== p || !u.flags.mark) return; const m = u.flags.mark, ops = [];
      for (const ab of abils) { const L = ab === 'LETHAL HITS';
        if (m === 'KHORNE' || (m === 'SLAANESH')) { if ((m === 'KHORNE') === L) ops.push({ k: 'atk.crit', what: 'hit', n: 5, scope: 'melee' }); }
        else if (m === 'TZEENTCH' || m === 'NURGLE') { if ((m === 'TZEENTCH') === L) ops.push({ k: 'atk.crit', what: 'hit', n: 5, scope: 'ranged' }); }
        else if (m === 'CHAOS UNDIVIDED') ops.push({ k: 'atk.rr', what: 'hit', v: 1 }); }
      if (!ops.length) return; mkEff(g, p, 'Marks of Chaos', u, ops, 'phase'); await g.notify(`Marks of Chaos (${m}): ${u.name} obtiene su bonificación de marca hasta el final de la fase.`, p); }); } });
COMBINE[norm('Creations of Bile')] = ({ covers: /^at the start of the battle, select which augmentations are active|^to do so, either select one from the list below|^if \[?fabius bile\]? is your \[?warlord\]?|^duplicated augmentations|^add 1 to the attacks characteristic of melee|^add 2.{0,2} to the move characteristic of this model|^improve the (?:weapon skill|toughness|ballistic skill)|^add 1 to the strength characteristic of melee/i,
  install(game, p) { const AUG = E.AUGMENTATIONS;
    game.on('startOfBattle', async g => { const lbl = ['Tirar 2D6 al azar', ...AUG.map(a => a[0])]; const c = await g.ask('chooseAbilityOption', p, { ability: 'Experimental Augmentations', options: lbl }, () => 0); const k = typeof c === 'number' ? c : lbl.indexOf(c); let pick = [];
      if (k > 0) pick = [k - 1]; else { const bile = g.units.some(u => u.owner === p && kwHas(u, 'FABIUS BILE') && (u.warlord || g.players[p].warlordUnit === u)); const d = [g.dice.d6(), g.dice.d6()]; if (bile) { const re = await g.ask('chooseAbilityOption', p, { ability: 'Fabius Bile: repetir dados (' + d.join(',') + ')', options: ['No repetir', 'Repetir el primero', 'Repetir el segundo', 'Repetir ambos'] }, () => 0); const q = typeof re === 'number' ? re : 0; if (q === 1 || q === 3) d[0] = g.dice.d6(); if (q === 2 || q === 3) d[1] = g.dice.d6(); } pick = [...new Set(d.map(x => x - 1))]; }
      const names = pick.map(i => AUG[i][0]); for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'HERETIC ASTARTES', 'INFANTRY') && !kwHas(x, 'DAMNED'))) for (const i of pick) { (u.flags.augs ||= new Set()).add(AUG[i][0]); mkEff(g, p, AUG[i][0], u, AUG[i][1], 'battle'); }
      await g.notify(`Experimental Augmentations activas hasta el final de la batalla: ${names.join(', ')}.`, p); }); } });
COMBINE[norm('Inner Circle Task Force')] = ({ covers: /^in your command phase, you can use this ability\.?$|^if you do, select one objective\.?$|^that objective is your vowed objective|^friendly \[?deathwing infantry\]? unit.s attacks that target an enemy unit within range of your vowed objective/i,
  install(game, p) { const T = require('./terrain'); const st = { obj: null }; const near = (gg, t) => !!st.obj && !!t && U.alive(t).some(x => T.inRange(x, st.obj, gg.scenario));
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'DEATHWING', 'INFANTRY'))) mkEff(g, p, 'Vowed Target', u, [{ k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, cond: { fn: (gg, a, m, t) => near(gg, t) } }], 'battle'); });
    game.on('startOfCommand', async (g, who) => { if (who !== p) return; const all = g.scenario.objectives || []; if (!all.length) return; const c = await g.ask('selectObjective', p, { options: all, reason: 'Vowed Target: elige tu objetivo jurado' }, () => all[0]); st.obj = all.includes(c) ? c : all[0]; (g.vowedObj ||= {})[p] = st.obj; await g.notify(`Vowed Target: el objetivo ${st.obj.id ?? ''} es tu objetivo jurado hasta tu siguiente fase de mando (+1 a herir de DEATHWING INFANTRY contra enemigos a su alcance).`, p); }); } });
COMBINE[norm('Saga of the Great Wolf')] = ({ covers: /^if the (?:assault|devastator|tactical) doctrine is active for your unit|^howling onslaught|^if you do, friendly \[?adeptus astartes monster\]?\/\[?vehicle\]? units benefit/i,
  install(game, p) { const has = (a, d) => !!a && (a.flags.doctrines || []).includes(d); const inRule = a => !!a && (!kwHas(a, 'MONSTER', 'VEHICLE') || a.flags.mowExt);
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'ADEPTUS ASTARTES'))) mkEff(g, p, 'Master of Wolves', u, [
      { k: 'unit.advRollBonus', n: 1, cond: { fn: () => inRule(u) && has(u, 'assault') } }, { k: 'unit.chargeMod', n: 1, cond: { fn: () => inRule(u) && has(u, 'assault') } },
      { k: 'atk.rr', scope: 'ranged', what: 'hit', v: 1, cond: { fn: (gg, a) => inRule(a) && has(a, 'devastator') } },
      { k: 'atk.abil', scope: 'all', abil: 'SUSTAINED HITS 1', cond: { fn: (gg, a, m, t) => inRule(a) && has(a, 'tactical') && !!t && gg.unitDist(a, t) <= 9 + 1e-9 } }], 'battle'); });
    let used = false; game.on('startOfCommand', async (g, who) => { if (who !== p) return; g.units.forEach(u => { if (u.flags.mowExt && u.flags.mowExt !== g.turn) u.flags.mowExt = false; });
      if (used || !g.units.some(u => u.owner === p && kwHas(u, 'LOGAN GRIMNAR') && U.alive(u).length)) return;
      const yes = await g.ask('useUnitAbility', p, { ability: 'Howling Onslaught', unit: g.units.find(u => u.owner === p && kwHas(u, 'LOGAN GRIMNAR')) }, () => false); if (!yes) return; used = true;
      g.units.filter(u => u.owner === p && kwHas(u, 'ADEPTUS ASTARTES') && (kwHas(u, 'MONSTER') || kwHas(u, 'VEHICLE'))).forEach(u => { u.flags.mowExt = g.turn; });
      await g.notify('Howling Onslaught: tus MONSTER/VEHICLE ADEPTUS ASTARTES se benefician de Master of Wolves hasta tu siguiente fase de mando.', p); }); } });
COMBINE[norm('Deathwatch Support')] = ({ covers: /^friendly \[?kill team\]? units with this ability|^(?:furor|malleus|purgatus) tactics|^if the (?:devastator|tactical|assault) doctrine is active for your unit, your unit.s attacks|^\[?deathwatch allies\]?|^you can include \[?deathwatch\]? units|^the combined points value|^when mustering your army, unless otherwise stated|^this an exception|^in addition \[?kill team|^errata/i,
  install(game, p) { const has = (a, d) => !!a && (a.flags.doctrines || []).includes(d);
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'KILL TEAM'))) mkEff(g, p, 'Mission Tactics', u, [
      { k: 'atk.abil', scope: 'all', abil: 'SUSTAINED HITS 1', cond: { fn: (gg, a) => has(a, 'devastator') } },
      { k: 'atk.abil', scope: 'all', abil: 'LETHAL HITS', cond: { fn: (gg, a) => has(a, 'tactical') } },
      { k: 'atk.abil', scope: 'all', abil: 'PRECISION', cond: { fn: (gg, a, m, t) => has(a, 'assault') && !!t && gg.unitDist(a, t) <= 9 + 1e-9 } }], 'battle'); }); } });
COMBINE[norm('Ceramite Sentinels')] = ({ covers: /^while a friendly \[?adeptus astartes\]? unit is within a terrain area|^friendly \[?adeptus astartes\]? units are entrenched|^that unit is within a terrain area|^that unit was not set up this turn|^no model in that unit moved more than 3|^friendly \[?darnath lysander\]?\/\[?tor garadon\]? units have|^defensive mastery|^at the start of each phase, this unit is entrenched|^\[?darnath lysander|^restrictions:?$/i,
  install(game, p) { const T = require('./terrain'); const inTerr = u => U.alive(u).length > 0 && U.alive(u).every(m => T.areaOf(m, game.scenario).length > 0);
    const ent = u => { if (u.owner !== p || !U.alive(u).length) return false; if (kwHas(u, 'DARNATH LYSANDER') || kwHas(u, 'TOR GARADON') || (u.components || []).some(c => c.unit && (kwHas(c.unit, 'DARNATH LYSANDER') || kwHas(c.unit, 'TOR GARADON')))) return true;
      return kwHas(u, 'ADEPTUS ASTARTES') && inTerr(u) && !game.tf(u).setUp && !U.alive(u).some(m => m.movedTurn === game.turn && m.movedDist > 3); };
    const prev = game.isEntrenched; game.isEntrenched = u => (prev ? prev(u) : false) || ent(u);   // «entrenched» consultable por ardides del detachment
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'ADEPTUS ASTARTES'))) mkEff(g, p, 'Adaptive Defence', u, [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 1, cond: { fn: (gg, a) => !!a && inTerr(a) } }], 'battle'); }); } });
COMBINE[norm('Phobos Shadow Force')] = ({ covers: /^those attacks do not prevent that unit from being hidden|^or:?$|^that unit can make a normal move of up to d6|^that unit is not eligible to declare a charge until the end of the turn|^when a friendly \[?phobos\]? or \[?scout squad\]? unit has shot:?$/i,
  install(game, p) { let pick = null;
    game.on('unitSelectedToShoot', async (g, u, who) => { pick = null; if (who !== p || u.owner !== p || !(kwHas(u, 'PHOBOS') || kwHas(u, 'SCOUT SQUAD'))) return;
      const OPT = ['Ninguna', 'Sus ataques no le impiden estar hidden', 'Tras disparar: movimiento normal de hasta D6" (no podrá declarar carga)'];
      const a = await g.ask('chooseAbilityOption', p, { unit: u, ability: 'Shadow Masters (elige una)', options: OPT }, () => 1); const k = typeof a === 'number' ? a : OPT.indexOf(a); if (k !== 1 && k !== 2) return;
      if (k === 2) { pick = u; await g.notify(`Shadow Masters: ${u.name} hará un movimiento normal de hasta D6" cuando termine de disparar y no podrá declarar una carga este turno.`, p); return; }
      mkEff(g, p, 'Shadow Masters', u, [{ k: 'unit.flag', flag: 'keepHidden', val: true }], 'phase'); await g.notify(`Shadow Masters: los ataques de ${u.name} no le impiden estar hidden.`, p); });
    game.on('afterShooting', async (g, u) => { if (!pick || pick !== u) return; pick = null; if (u.location !== 'battlefield' || !U.alive(u).length || g.engagedWith(u).length) return;
      const d = g.dice.d6(); await g.notify(`Shadow Masters: tirada D6 = ${d}; ${u.name} hace un movimiento normal de hasta ${d}". No puede declarar una carga hasta el final del turno.`, p);
      await g.runMove(u, p, 'normal', { maxFor: () => d, passMVEnemies: false }, {}); g.tf(u).noCharge = true; }); } });
COMBINE[norm('Augurium Task Force')] = ({ covers: /^from the second battle round onwards, at the start of your movement phase|^remove that unit from the battlefield and place it into strategic reserves|^designer.s note:?$|^this means that your unit can retain/i,
  install(game, p) { game.on('startOfMovement', async (g, who) => { if (who !== p || g.round < 2) return; const gl = g.gateLast && g.gateLast[p]; if (!gl || gl.n >= gl.max) return;
      const opts = g.units.filter(u => u.owner === p && u.location === 'battlefield' && U.alive(u).length && kwHas(u, 'GREY KNIGHTS') && !u.embarkedIn && !g.engagedWith(u).length && U.alive(u).every(m => m.unit === u)); if (!opts.length) return;
      const c = await g.ask('selectGateUnit', p, { options: opts, left: 1, reason: 'Prescient Redeployment' }, () => null); if (!c || !opts.includes(c)) return;
      c.location = 'reserves'; U.alive(c).forEach(m => { m.onBattlefield = false; }); await g.notify(`Prescient Redeployment: ${c.name} pasa a Strategic Reserves y podrá hacer un ingress move en esta fase.`, p); }); } });
COMBINE[norm('Fulguris Task Force')] = ({ covers: /^skystrike 1\]? friendly|^in your first \[?movement phase\]?, friendly \[?speeder\]? units can make an \[?ingress move\]?/i,
  install(game, p) { game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && (kwHas(x, 'LAND SPEEDER') || kwHas(x, 'STORM SPEEDER HAILSTRIKE') || kwHas(x, 'STORM SPEEDER HAMMERSTRIKE') || kwHas(x, 'STORM SPEEDER THUNDERSTRIKE')))) { mkEff(g, p, 'Skystrike', u, [{ k: 'unit.addKw', kw: 'SPEEDER' }], 'battle'); u.flags.ingressRound1 = true; } }); } });
COMBINE[norm('Steel Hammer')] = ({ covers: /^each time an \[?astra militarum titanic\]? or \[?astra militarum squadron\]? unit|^when doing so, such models do not suffer the penalty|^\[?keywords\]?|^in the muster armies step, you can select one or more|^designer.s note:?$|^this means that the selected units can be given enhancements/i,
  install(game, p) { game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && (kwHas(x, 'ASTRA MILITARUM', 'TITANIC') || kwHas(x, 'ASTRA MILITARUM', 'SQUADRON')))) u.flags.cannonade = true; });
    game.on('unitSelectedToShoot', async (g, u, who) => { if (who !== p || u.owner !== p || !u.flags.cannonade || !g.engagedWith(u).length) return; u.flags.noEngHitPenalty = true; await g.notify(`Ceaseless Cannonade: ${u.name} puede disparar a unidades en Engagement Range (solo si ninguna otra unidad amiga está en su Engagement Range) sin penalización a impactar.`, p); }); } });
COMBINE[norm('Deceptors')] = ({ covers: /^in the declare battle formations step, you can select a number of|^until the end of the battle, those units, and any|^battle size|^number of units|^legionaries|^cultist mobs?|^(?:incursion|strike force|onslaught) up to|^the maximum number of units you can select|^\[?battle size|^\[?legionaries/i,
  install(game, p) { game.on('declareFormations', async g => { const max = { INCURSION: 2, 'STRIKE FORCE': 3, ONSLAUGHT: 4 }[String(g.battleSize || 'STRIKE FORCE').toUpperCase()] || 3;
      for (const [kw, label] of [['LEGIONARIES', 'LEGIONARIES'], ['CULTIST MOB', 'CULTIST MOB']]) { let left = max; const done = new Set();
        while (left > 0) { const opts = g.units.filter(u => u.owner === p && !done.has(u) && (kwHas(u, kw) || kwHas(u, kw + 'S')) && !(u.flags.infiltrators)); if (!opts.length) break;
          const c = await g.ask('selectFriendlyUnit', p, { options: opts, reason: `Masters of Misdirection (${label}): elige una unidad para Infiltrators (${left} restantes), o cancela`, optional: true }, () => null); if (!c || !opts.includes(c)) break; done.add(c); left--;
          mkEff(g, p, 'Masters of Misdirection', c, [{ k: 'unit.abil', abil: 'INFILTRATORS' }], 'battle'); await g.notify(`Masters of Misdirection: ${c.name} (y personajes agregados) tiene Infiltrators hasta el final de la batalla.`, p); } } }); } });
COMBINE[norm('Spearhead at Arms')] = ({ covers: /^each time a model from your army uses its bondsman ability|^until the start of your next command phase, those models are affected by that bondsman ability/i,
  install(game, p) { const prev = game.bondsmanFn; game.bondsmanFn = q => q === p ? { n: 3, range: game.players[p].honoured ? 15 : 12 } : (prev ? prev(q) : null); } });
COMBINE[norm('Helhunt Lance')] = ({ covers: /^if a \[?titanic chaos knights\]? unit from your army has an aura ability that affects friendly \[?war dog\]? units|^example:?|^(?:one or more|two) friendly \[?war dog\]? models are within|^as a result, the \[?knight desecrator/i,
  install(game, p) { (game.helhunt ||= {})[p] = true; } });
COMBINE[norm('Veterans of the Fang')] = ({ covers: /^when a friendly \[?grey hunters?\]? unit \[?starts an action\]?|^in the declare battle formations step, you can split a friendly \[?grey hunters\]? unit|^errata show veterans of the fang|^old greymanes|^\]? ?when a friendly/i,
  install(game, p) { game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'GREY HUNTERS'))) u.flags.shootAfterAction = true; });
    game.on('declareFormations', async g => { for (const u of g.units.filter(x => x.owner === p && kwHas(x, 'GREY HUNTERS') && U.alive(x).length >= 2 && !x.embarkedIn && !x.flags.splitOnce)) {
        const yes = await g.ask('useUnitAbility', p, { ability: 'Old Greymanes: dividir en dos unidades', unit: u }, () => false); if (!yes) continue;
        const nu = g.splitUnit(u); nu.flags.shootAfterAction = true; await g.notify(`Old Greymanes: ${u.name} se divide en dos unidades (${U.alive(u).length} y ${U.alive(nu).length} modelos).`, p); } }); } });
COMBINE[norm('Veiled Blade Elimination Force')] = ({ covers: /^extremis sanction|^\[?officio assassinorum\]? units from your army can use the overkill|^when mustering your army, each \[?officio assassinorum\]? unit|^if this causes your army to exceed the points limit/i,
  install(game, p) { (game.extremis ||= {})[p] = true; } });
COMBINE[norm('Elegant Brutes')] = ({ covers: /is set up, that unit has \+1 to charge rolls/i,
  install(game, p) {
    game.on('unitSetUp', async (g, u) => { if (u.owner !== p || !kwHas(u, 'EMPEROR’S CHILDREN') || !kwHas(u, 'TERMINATOR')) return;
      mkEff(g, p, 'Elegant Brutes', u, [{ k: 'unit.chargeMod', n: 1 }], 'turn'); await g.notify(`Elegant Brutes: ${u.name} fue colocada; +1 a las tiradas de carga hasta el final del turno.`, p); }); } });
COMBINE[norm('Bridgehead Strike')] = ({ covers: /^friendly \[?militarum tempestus command squad\]? units have the following ability|^enemy position identified|^in your shooting phase, you can select one visible enemy unit within 18|^friendly \[?astra militarum\]? units.? ranged attacks that target that enemy unit|selected to shoot|^\[?battleline\]?\.?$|^\+1 oc\.?$/i,
  install(game, p) {
    BRIDGE_A.install(game, p);
    epiInstall(game, p, u => /TEMPESTUS COMMAND SQUAD/.test(String(u.name).toUpperCase()));   // v1.7 Fire Zone Purge: MILITARUM TEMPESTUS COMMAND SQUAD tiene Enemy Position Identified
    game.on('unitSelectedToShoot', async (g, u, who) => { if (u.owner !== p || !U.unitKeywords(u).has('MILITARUM TEMPESTUS') || !g.tf(u).setUp) return;
      await g.notify(`Bridgehead Strike: ${u.name} fue puesta en juego este turno; sus ataques a distancia tienen +1 a impactar hasta el final de la fase.`, p);
      mkEff(g, p, 'Bridgehead Strike', u, [{ k: 'atk.mod', scope: 'ranged', stat: 'to hit', n: 1 }]); });
  },
});

// ---- Immaterial Interdiction / Echojump ----
RULES[norm('Immaterial Interdiction')] = Object.assign({}, { install(game, p) {
  game.on('afterShooting', async (g, u) => { if (u.owner !== p || g.phase !== 'shooting' || !U.alive(u).length || u.location !== 'battlefield' || !U.unitKeywords(u).has('INTERCEPTOR SQUAD')) return;
    const yes = await g.ask('useOncePerBattle', p, { unit: u, ability: 'Echojump', text: 'Si lo haces: la unidad no puede usar Personal Teleporters y puede hacer un surge move de hasta D6+1".' }, () => false); if (!yes) return;
    const d = g.dice.expr('D6') + 1; await g.notify(`Echojump: ${u.name} va a hacer un surge move de hasta ${d}" (D6+1) y no podrá usar Personal Teleporters.`, p);
    u.flags.noPersonalTeleporters = true; await g.surgeMove(u, p, d); }); } });
// ---- Devoted of Ynnead / Strength from Death (Lethal Intent y Lethal Reprisal) ----
RULES[norm('Devoted of Ynnead')] = Object.assign({}, { install(game, p) {
  const lost = []; // YNNARI destruidas en la fase de Disparo enemiga: [{unit, pts:[{x,y,r}]}]
  game.on('startOfShooting', async () => { lost.length = 0; });
  game.on('unitDestroyed', async (g, u) => { if (u.owner !== p || g.phase !== 'shooting' || g.active === p || !U.unitKeywords(u).has('YNNARI')) return; lost.push({ unit: u, pts: u.models.map(m => ({ x: m.x, y: m.y, r: m.r || 0 })) }); });
  game.on('endOfPhase', async (g, ph, who) => { if (ph !== 'shooting' || who === p || !lost.length) return; const G = require('./geom');
    const cands = g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('YNNARI') && (U.unitKeywords(x).has('INFANTRY') || U.unitKeywords(x).has('MOUNTED')) && lost.some(l => l.pts.some(pt => U.alive(x).some(m => Math.hypot(m.x - pt.x, m.y - pt.y) - (m.r || 0) - pt.r <= 6 + 1e-9)))); lost.length = 0; if (!cands.length) return;
    const c = await g.ask('selectFriendlyUnit', p, { units: cands.concat([null]), reason: 'Lethal Intent', optional: true }, () => cands[0]); if (!c || !cands.includes(c)) return;
    await g.notify(`Lethal Intent: ${c.name} va a hacer un movimiento Normal de hasta 7".`, p);
    await require('./effects').applyAsync(g, { ctx: null, stratagem: 'Lethal Intent', player: p, target: c, round: g.round, turn: g.turn, phase: g.phase, ops: [{ k: 'move', type: 'normal', dist: 7 }], duration: 'turn', undo: [], source: 'detachment' }); });
  game.on('startOfFight', async g => { const cands = g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('YNNARI') && !U.unitKeywords(x).has('TITANIC') && U.alive(x).length < (x.startingStrength || x.models.length)); if (!cands.length) return;
    const c = await g.ask('selectFriendlyUnit', p, { units: cands.concat([null]), reason: 'Lethal Reprisal', optional: true }, () => cands[0]); if (!c || !cands.includes(c)) return;
    await g.notify(`Lethal Reprisal: ${c.name} tiene [FIGHTS FIRST] hasta el final de la fase.`, p); mkEff(g, p, 'Lethal Reprisal', c, [{ k: 'unit.abil', abil: 'FIGHTS FIRST' }]); }); } });
// ---- Scintillating Legion / Fates in Flux: fichas de Flux (3 al empezar; gastar una da una al rival; +1 en tu Command phase si el rival tiene) ----
RULES[norm('Scintillating Legion')] = {
  install(game, p) {
    const pl = () => { game.players[p].res ||= {}; return game.players[p].res; }; game.players[p].fluxRule = true;
    game.on('startOfBattle', async () => { pl().FLUX = 3; await game.notify('Fates in Flux: empiezas la batalla con 3 fichas de Flux.', p); });
    game.on('startOfCommand', async (g, who) => { if (who !== p) return; const opp = g.players[1 - p]; if (opp.res && opp.res.FLUX > 0) { const extra = g.units.some(x => x.owner === p && x.flags.inescapableEye && x.location === 'battlefield' && U.alive(x).length) ? 1 : 0; pl().FLUX = (pl().FLUX || 0) + 1 + extra; await g.notify(`Fates in Flux: tu rival tiene fichas de Flux; ganas ${1 + extra} (ahora ${pl().FLUX}).`, p); } });
  },
};
// ---- Pantheon of Woe / Distortion Fields (Aura): los enemigos a ≤6" (9" si se activó) de tus NECRONS MONSTER están «unravelling»: +1 AP a los ataques que les apuntan ----
RULES[norm('Pantheon of Woe')] = {
  install(game, p) {
    const G = require('./geom'); const st = { boosted: new Set(), effs: new Map() }; game.players[p].pantheon = st;
    const monsters = () => game.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('NECRONS') && U.unitKeywords(x).has('MONSTER'));
    const refresh = () => {
      const ms = monsters();
      for (const e of game.units.filter(x => x.owner !== p)) {
        const want = e.location === 'battlefield' && U.alive(e).length && ms.some(m => U.alive(m).some(a => U.alive(e).some(b => G.hdist(a, b) <= (st.boosted.has(m) ? 9 : 6) + 1e-9)));
        e.flags.unravelling = want; const has = st.effs.get(e);
        if (want && !has) { const eff = { ops: [{ k: 'def.atk', mod: { stat: 'ap', n: 1 } }], target: e, player: p, stratagem: 'Distortion Fields', undo: [], duration: 'battle' }; game.activeEffects = game.activeEffects || []; game.activeEffects.push(eff); st.effs.set(e, eff); }
        else if (!want && has) { has.undo.slice().reverse().forEach(f => f()); has.ended = true; game.activeEffects = game.activeEffects.filter(x => x !== has); st.effs.delete(e); }
      }
    };
    st.refresh = refresh;
    for (const ev of ['startOfBattle', 'unitMoved', 'unitSetUp', 'modelDestroyed', 'unitDestroyed', 'startOfCommand', 'startOfMovement', 'startOfShooting', 'startOfCharge', 'startOfFight', 'attacksResolved']) game.on(ev, async () => refresh());
    for (const ev of ['startOfCommand', 'startOfMovement', 'startOfShooting', 'startOfCharge', 'startOfFight']) game.on(ev, async (g, who) => {   // «at the start of each phase, each NECRONS MONSTER can suffer 3 mortal wounds → aura 9" hasta el final de la fase»
      st.boosted.clear();
      for (const m of monsters()) { if (U.alive(m).length === 0) continue; const yes = await game.ask('distortionBoost', p, { unit: m }, () => false); if (yes) { require('./attack').mortalWounds(game.ctx(), m, 3); await game.flushDestroyed(); if (U.alive(m).length) { st.boosted.add(m); await game.notify(`Distortion Fields: ${m.name} sufre 3 heridas mortales; su aura sube a 9" hasta el final de la fase.`, p); } } }
      refresh(); });
  },
};
// Reglas bespoke (lotes 37+) que se SUMAN a lo que el parser lee del texto (sin pisarlo)
const MERGE_NAMES = ['Invasion Fleet', 'Flyboyz', 'Hearthfyre Arsenal', 'Biosanctic Broodsurge', 'Kabalite Agonysts', 'Lions of the Emperor', 'Dominus Foebreakers', 'Hallowed Conclave', 'Taktikal Brigade', 'Eldritch Raiders', 'Path of the Outcast', 'Brotherhood Strike', 'Montka', 'Kauyon', 'Eradication Cohort', 'Covenite Coterie', 'Argent Assault', 'Awakened Dynasty', 'Cryptek Conclave', 'Grizzled Company', 'Throne Bonded Outriders', 'Warhost', 'Talons of the Emperor', 'Crusher Stampede', 'Final Day', 'Brandfast Oathband', 'Corsair Coterie', 'Unending Swarm', 'Guardian Battlehost', 'Host of Ascension', 'Hammer of the Emperor', 'Sanctic Spearhead', 'Hearthband', 'Fateful Performance', 'Runt Swarm', 'Hand of the Dynasty', 'Lords of the Forge', 'Cursed Legion', 'Advanced Acquisition Cadre', 'Dread Mob'];
// SPACE MARINES — Bastion Task Force · Interlocking Tactics (texto literal Wahapedia 11e: «ADEPTUS ASTARTES BATTLELINE units from your army: Are eligible to shoot and declare a charge in a turn in which they Advanced or Fell Back. Are eligible to start to perform an Action… Each time an ADEPTUS ASTARTES BATTLELINE unit from your army is selected to attack, after resolving those attacks, select one enemy unit hit by one or more of those attacks. Until the end of the turn, that enemy unit is auspex scanned. Each time an ADEPTUS ASTARTES model from your army makes an attack that targets an auspex scanned unit, re-roll a Hit roll of 1.»)
RULES[norm('Bastion Task Force')] = { install(game, p) {
  const isBL = u => kwHas(u, 'ADEPTUS ASTARTES') && kwHas(u, 'BATTLELINE');
  game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && isBL(x))) mkEff(g, p, 'Interlocking Tactics', u, [{ k: 'unit.elig', do: 'shoot', after: 'advanced' }, { k: 'unit.elig', do: 'shoot', after: 'fellback' }, { k: 'unit.elig', do: 'declare a charge', after: 'advanced' }, { k: 'unit.elig', do: 'declare a charge', after: 'fellback' }, { k: 'unit.flag', flag: 'actionAfterMove', val: true }], 'battle'); });   // + «eligible to start to perform an Action in a turn in which they Advanced or Fell Back»
  (game.targetBans ||= []).push((u, t, kind) => { if (!u.flags.scannedOnlyAfterMove) return false; const f = game.tf(u); return (f.advanced || f.fellBack) && !(t.flags.auspexScanned || []).includes(game.turn); });   // Heresy Undone: «If it does, every target of that charge and every target of those attacks must be an auspex scanned unit»
  const scan = async (g, u) => { if (u.owner !== p || !isBL(u) || !u.flags.hitUnits) return;
    const hit = [...u.flags.hitUnits].filter(t => t.owner !== p && t.location === 'battlefield' && U.alive(t).length); if (!hit.length) return;
    const t = hit.length === 1 ? hit[0] : await g.ask('selectEnemyUnit', p, { units: hit }, () => hit[0]); const tg = hit.includes(t) ? t : hit[0];
    await g.notify(`Interlocking Tactics: ${tg.name} queda auspex scanned hasta el final del turno (tus modelos ADEPTUS ASTARTES repiten las tiradas de impactar de 1 contra ella).`, p);
    mkEff(g, p, 'Interlocking Tactics (auspex scanned)', tg, [{ k: 'def.atk', byKw: 'ADEPTUS ASTARTES', rr: { what: 'hit', v: 'ones' } }], 'turn'); (tg.flags.auspexScanned ||= []).push(g.turn); tg.flags.auspexBy = { unit: u, turn: g.turn }; };
  game.on('unitAttacksDone', scan); } };
// CHAOS SPACE MARINES — Veterans of the Long War · Focus of Hatred (texto literal Wahapedia 11e: «At the start of your Command phase, select one unit from your opponents army to be your focus of hatred. Until the start of your next Command phase, each time a HERETIC ASTARTES model from your army (excluding DAMNED models) makes an attack that targets your focus of hatred, you can re-roll the Hit roll.» FAQ: si una unidad Attached elegida se divide, cada resultante sigue siendo tu focus of hatred.)
RULES[norm('Veterans of the Long War')] = { install(game, p) {
  game.on('startOfCommand', async (g, who) => { if (who !== p) return;
    const foes = g.units.filter(e => e.owner !== p && e.location === 'battlefield' && U.alive(e).length); if (!foes.length) return;
    const c = await g.ask('selectEnemyUnit', p, { units: foes, reason: 'Focus of Hatred' }, () => foes[0]); const t = foes.includes(c) ? c : foes[0];
    await g.notify(`Focus of Hatred: ${t.name} es tu focus of hatred hasta el inicio de tu próxima fase de Mando (tus modelos HERETIC ASTARTES, salvo DAMNED, pueden repetir la tirada de impactar contra ella).`, p);
    mkEff(g, p, 'Focus of Hatred', t, [{ k: 'def.atk', byKw: 'HERETIC ASTARTES', byNotKw: ['DAMNED'], rr: { what: 'hit', v: 'all' } }], 'nextCommand'); }); } };
const BESPOKE = {}; for (const n of MERGE_NAMES) { const k = norm(n); if (RULES[k]) { BESPOKE[k] = RULES[k]; delete RULES[k]; } }
try { for (const d of require('./detachments_raw.json')) if (d.name && d.rule && !RULES[norm(d.name)]) addDataRule(d.name, d.errata ? d.rule + ' ' + d.errata : d.rule); } catch (e) { /* sin datos */ }
for (const [k, b] of Object.entries(BESPOKE)) { const d = RULES[k]; if (!d) { RULES[k] = b; continue; } const di = d.install, bi = b.install; RULES[k] = Object.assign({}, d, { install: (g, p) => { di(g, p); bi(g, p); }, pending: b.pending || [] }); }
for (const [k, b] of Object.entries(COMBINE)) { const d = RULES[k]; if (!d) { RULES[k] = b; continue; } if (b.covers && d.pending) d.pending = d.pending.filter(s => !b.covers.test(s)); const di = d.install; d.install = (g, p) => { di(g, p); b.install(g, p); }; }

// ---- mejoras (enhancements): u.enhancement = { detachment, name } ----
const ENH_NORM = t => String(t || '').replace(/\s+/g, ' ').replace(/\[bearer\]\s*(?:’|')s/gi, 'bearer’s').replace(/\b(?:the bearer|this model|this unit)(?:’s|'s) unit\b/gi, 'your unit').replace(/\b(?:the bearer|this model|this unit)(?:’s|'s)/gi, 'your unit’s').replace(/\b(?:the bearer|this model|this unit)\b/gi, 'your unit').replace(/^your unit/, 'Your unit').trim();
const ENH_PATTERNS = [
  [/^your unit has \+(\d) BS\.?$/i, m => [{ k: 'atk.mod', scope: 'ranged', stat: 'bs', n: +m[1] }]],   // Enhanced Senses (v1.7)
  [/^your unit has \+(\d+) W\.?$/i, m => [{ k: 'bearer.W', n: +m[1] }]],
  [/^your unit['’]s \[?(melee|ranged) attacks\]? have \+(\d) to \[?(hit|wound) rolls?\]?\.?$/i, m => [{ k: 'atk.mod', scope: m[1].toLowerCase(), stat: 'to ' + m[3].toLowerCase(), n: +m[2] }]],
  [/^each time your unit makes an? (melee|ranged) attack, you can re-roll the \[?(hit|wound) roll\]?\.?$/i, m => [{ k: 'atk.rr', scope: m[1].toLowerCase(), what: m[2].toLowerCase(), v: 'all' }]],
  [/^add (\d+) to the attacks characteristic of your unit['’]s (melee|ranged) weapons\.?$/i, m => [{ k: 'wep.A', scope: m[2].toLowerCase(), n: +m[1] }]],
  [/^add (\d+) to the strength and add (\d+) to the attacks characteristics of your unit['’]s (melee|ranged) weapons\.?$/i, m => [{ k: 'atk.mod', scope: m[3].toLowerCase(), stat: 's', n: +m[1] }, { k: 'wep.A', scope: m[3].toLowerCase(), n: +m[2] }]],
  [/^all weapons equipped by your unit have the \[?([A-Z ]+?)\]? and \[?([A-Z ]+?)\]? abilities\.?$/i, m => [{ k: 'atk.abil', scope: 'all', abil: m[1].toUpperCase() }, { k: 'atk.abil', scope: 'all', abil: m[2].toUpperCase() }]],
  [/^your unit['’]s ranged attacks \(excluding \[?torrent\]? attacks\) have \+(\d+)["”] r\.?$/i, m => [{ k: 'wep.R', scope: 'ranged', n: +m[1] }]],
  [/^each time your unit makes an attack that targets a unit that is \[?below half-strength\]?, each successful \[?hit roll\]? scores a critical hit\.?$/i, () => [{ k: 'atk.crit', what: 'hit', n: 2, cond: { half: true } }]],
  [/^your unit['’]s \[?(melee|ranged) attacks\]?: can re-roll \[?wound rolls\]?\. have \+(\d) ap\.?$/i, m => [{ k: 'atk.rr', scope: m[1].toLowerCase(), what: 'wound', v: 'all' }, { k: 'atk.mod', scope: m[1].toLowerCase(), stat: 'ap', n: +m[2] }]],
];
ENH_PATTERNS.push(
  [/^in your \[?shooting phase\]?, each time a model in your unit makes an attack, re-roll a \[?hit roll\]? of 1\.?$/i, () => [{ k: 'atk.rr', scope: 'ranged', what: 'hit', v: 1 }]],
  [/^in your \[?shooting phase\]?, each time a model in your unit makes an attack, improve the armour penetration characteristic of that attack by (\d)\.?$/i, m => [{ k: 'atk.mod', scope: 'ranged', stat: 'ap', n: +m[1] }]],
  [/^each time your unit makes a (melee|ranged) attack that targets an? \[?([A-Z]+)\]? or \[?([A-Z]+)\]? unit, add 1 to the \[?(hit|wound) roll\]?\.?$/i, m => [{ k: 'atk.mod', scope: m[1].toLowerCase(), stat: 'to ' + m[4].toLowerCase(), n: 1, cond: { kw: [m[2].toUpperCase(), m[3].toUpperCase()] } }]],
  [/^(ranged|melee) weapons equipped by your unit have the \[?([A-Z][A-Z\- ]*?(?: \d\+?)?)\]? and \[?([A-Z][A-Z\- ]*?(?: \d\+?)?)\]? abilities\.?$/i, m => [{ k: 'atk.abil', scope: m[1].toLowerCase(), abil: m[2].toUpperCase() }, { k: 'atk.abil', scope: m[1].toLowerCase(), abil: m[3].toUpperCase() }]],
  [/^each time an attack is allocated to your unit, change the damage characteristic of that attack to 1\.?$/i, () => [{ k: 'def.dmgSet', n: 1 }]],
  [/^your unit has \+(\d) T\.?$/i, m => [{ k: 'bearer.T', n: +m[1] }]],
  [/^your unit has \+(\d)["”] M\.?$/i, m => [{ k: 'bearer.M', n: +m[1] }]],
  [/^your unit has a leadership characteristic of (\d)\+\.?$/i, m => [{ k: 'bearer.Ld', v: +m[1] }]],
  [/^your unit has a save characteristic of (\d)\+\.?$/i, m => [{ k: 'bearer.Sv', v: +m[1] }]],
  [/^add (\d) to your unit['’]s objective control characteristic\.?$/i, m => [{ k: 'bearer.OC', n: +m[1] }]],
);
ENH_PATTERNS.push(
  [/^ranged weapons equipped by (?:models in )?your unit have the \[?ignores cover\]? abilit(?:y|ies)\.?$/i, () => [{ k: 'atk.abil', scope: 'ranged', abil: 'IGNORES COVER' }]],   // Git-spotter Squig
  [/^improve the ballistic skill characteristic of your unit['’]s ranged weapons by 1\.?$/i, () => [{ k: 'atk.mod', scope: 'ranged', stat: 'bs', n: 1 }]],   // Master Meknologist
  [/^your unit['’]s ranged attacks have: \[?rapid fire 1\]?\. or: if that attack already has \[?rapid fire\]?, \+1 to the value of that \[?rapid fire\]?.*$/i, () => [{ k: 'atk.abil', scope: 'ranged', abil: 'RAPID FIRE +1' }]],   // Dead Shiny Shootas
);
ENH_PATTERNS.push(
  [/^your unit can re-roll \[?charge rolls?\]?\.?$/i, () => [{ k: 'unit.rrCharge' }]],
  [/^your unit has \+(\d) to \[?charge rolls?\]?\.?$/i, m => [{ k: 'unit.chargeMod', n: +m[1] }]],
  [/^your unit has an objective control characteristic of (\d)\.?$/i, m => [{ k: 'bearer.OCset', v: +m[1] }]],
  [/^the bearer has an objective control characteristic of (\d)\.?$/i, m => [{ k: 'bearer.OCset', v: +m[1] }]],
  [/^your unit has the \[?feel no pain (\d)\+\]? ability\.?$/i, m => [{ k: 'unit.fnp', x: +m[1], vs: 'all' }]],
  [/^add (\d+) to the damage characteristic of (melee|ranged) weapons equipped by your unit, and those weapons have the \[?precision\]? ability\.?$/i, m => [{ k: 'atk.mod', scope: m[2].toLowerCase(), stat: 'd', n: +m[1] }, { k: 'atk.abil', scope: m[2].toLowerCase(), abil: 'PRECISION' }]],
  [/^your unit['’]s eldritch storm weapon has the \[?devastating wounds\]? ability\.?$/i, () => [{ k: 'atk.abil', scope: 'all', abil: 'DEVASTATING WOUNDS' }]],
  [/^all weapons equipped by your unit have the \[?precision\]? and \[?devastating wounds\]? abilities\.?$/i, () => [{ k: 'atk.abil', scope: 'all', abil: 'PRECISION' }, { k: 'atk.abil', scope: 'all', abil: 'DEVASTATING WOUNDS' }]],
  [/^ranged weapons equipped by your unit have the \[?sustained hits 1\]? ability\.?$/i, () => [{ k: 'atk.abil', scope: 'ranged', abil: 'SUSTAINED HITS 1' }]],
  [/^each time your unit makes a melee attack, an unmodified \[?hit roll\]? of 5\+ scores a \[?critical hit\]?\.?$/i, () => [{ k: 'atk.crit', what: 'hit', n: 5, scope: 'melee' }]],
);

ENH_PATTERNS.push(
  [/^your unit has the \[?lone operative\]? and \[?stealth\]? abilities\.?$/i, () => [{ k: 'unit.abil', abil: 'LONE OPERATIVE' }, { k: 'unit.abil', abil: 'STEALTH' }]],
  [/^your unit has (\d)\+ sv\.?$/i, m => [{ k: 'bearer.Sv', v: +m[1] }]],
  [/^your unit has \+(\d)["”] m\.?$/i, m => [{ k: 'bearer.M', n: +m[1] }]],
  [/^add (\d) to your unit['’]s wounds characteristic\.?$/i, m => [{ k: 'bearer.W', n: +m[1] }]],
  [/^improve the strength characteristic of melee weapons equipped by your unit by (\d), and improve the armour penetration and damage characteristics of those weapons by (\d)\.?$/i, m => [{ k: 'atk.mod', scope: 'melee', stat: 's', n: +m[1] }, { k: 'atk.mod', scope: 'melee', stat: 'ap', n: +m[2] }, { k: 'atk.mod', scope: 'melee', stat: 'd', n: +m[2] }]],
);

ENH_PATTERNS.push(
  [/^(?:ranged weapons equipped by (?:models in )?your unit|your unit['’]s ranged weapons) have the \[?ignores cover\]? ability\.?$/i, () => [{ k: 'atk.abil', scope: 'ranged', abil: 'IGNORES COVER' }]],
  [/^your unit has a (\d)\+ invulnerable save\.?$/i, m => [{ k: 'unit.inv', x: +m[1] }]],
  [/^add (\d) to the strength and damage characteristics of your unit['’]s melee weapons\.?$/i, m => [{ k: 'atk.mod', scope: 'melee', stat: 's', n: +m[1] }, { k: 'atk.mod', scope: 'melee', stat: 'd', n: +m[1] }]],
  [/^each time your unit makes a melee attack, add 1 to the \[?wound roll\]?\.?$/i, () => [{ k: 'atk.mod', scope: 'melee', stat: 'to wound', n: 1 }]],
  [/^your unit has: \+1 t\. 4\+ sv\. your unit['’]s melee attacks have \+1 s\.?$/i, () => [{ k: 'bearer.T', n: 1 }, { k: 'bearer.Sv', v: 4 }, { k: 'atk.mod', scope: 'melee', stat: 's', n: 1 }]],
  [/^your unit['’]s attacks can re-roll \[?wound rolls\]? of 1\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 1 }]],
);

ENH_PATTERNS.push(
  [/^models in your unit have a (\d)\+ invulnerable save\.?$/i, m => [{ k: 'unit.inv', x: +m[1] }]],
  [/^add (\d) to the attacks characteristic of melee weapons equipped by the bearer, and improve the armour penetration and damage characteristics of those weapons by (\d)\.?$/i, m => [{ k: 'wep.A', scope: 'melee', n: +m[1] }, { k: 'atk.mod', scope: 'melee', stat: 'ap', n: +m[2] }, { k: 'atk.mod', scope: 'melee', stat: 'd', n: +m[2] }]],
  [/^add (\d) to the attacks, strength and damage characteristics of the bearers? melee weapons\.?$/i, m => [{ k: 'wep.A', scope: 'melee', n: +m[1] }, { k: 'atk.mod', scope: 'melee', stat: 's', n: +m[1] }, { k: 'atk.mod', scope: 'melee', stat: 'd', n: +m[1] }]],
  [/^add (\d)["”] to the move characteristic of the bearer\.?$/i, m => [{ k: 'bearer.M', n: +m[1] }]],
  [/^models in your unit have the \[?stealth\]? and \[?infiltrators\]? abilities\.?$/i, () => [{ k: 'unit.abil', abil: 'STEALTH' }, { k: 'unit.abil', abil: 'INFILTRATORS' }]],
  [/^models in your unit have the \[?infiltrators\]? ability\.?$/i, () => [{ k: 'unit.abil', abil: 'INFILTRATORS' }]],
  [/^your unit has \[?infiltrators\]?\.?$/i, () => [{ k: 'unit.abil', abil: 'INFILTRATORS' }]],
);

ENH_PATTERNS.push(
  [/^add (\d) to the attacks characteristic of the bearers? melee weapons and add (\d) to the damage characteristic of the bearers? melee weapons\.?$/i, m => [{ k: 'wep.A', scope: 'melee', n: +m[1] }, { k: 'atk.mod', scope: 'melee', stat: 'd', n: +m[2] }]],
  [/^(?:ranged|melee) weapons equipped by your unit have the \[?anti-vehicle 4\+\]? ability\.?$/i, () => [{ k: 'atk.abil', scope: 'ranged', abil: 'ANTI-VEHICLE 4+' }]],
  [/^your unit['’]s melee weapons have the \[?precision\]? and \[?anti-infantry 5\+\]? abilities\.?$/i, () => [{ k: 'atk.abil', scope: 'melee', abil: 'PRECISION' }, { k: 'atk.abil', scope: 'melee', abil: 'ANTI-INFANTRY 5+' }]],
  [/^add (\d)["”] to the move characteristic of models in your unit\.?$/i, m => [{ k: 'bearer.M', n: +m[1] }]],
);

function parseEnhancement(text) {
  const t = ENH_NORM(text).replace(/^.*?\bonly(?: \(excluding[^)]*\))?\.\s*/i, m => /^.{0,120}\bonly/.test(m) ? '' : m); let t2 = ENH_NORM(t).replace(/([.!?])\s+[A-Za-z]$/, '$1'); t2 = t2.replace(/^while (?:your unit|the bearer) is leading a unit, /i, '').replace(/\b(?:models in )?that unit\b/gi, m => /models in/i.test(m) ? 'models in your unit' : 'your unit').replace(/^ranged weapons equipped by models in your unit have/i, 'Ranged weapons equipped by your unit have').replace(/^Ranged weapons equipped by (?:your unit|the bearer) have the (.+?)\.?$/i, (a, b) => 'Ranged weapons equipped by your unit have the ' + b.replace(/\], \[/g, '] and [').replace(/\], and \[/g, '] and [') + (/abilit/i.test(b) ? '' : ' abilities.')).replace(/^Ranged weapons equipped by your unit have the (.+?) ability\.?$/i, 'Ranged weapons equipped by your unit have the $1 abilities.');
  for (const [re, f] of ENH_PATTERNS) { const m = re.exec(t2); if (m) return { ops: f(m), unparsed: [] }; }
  const r = E.parseEffect(t2); return { ops: r.ops || [], unparsed: r.unparsed || [], duration: r.duration };
}
ENH_PATTERNS.push(   // Boarding Actions 11e: mejoras de destacamento (texto literal Wahapedia)
  [/^add (\d)["”″] to your unit['’]s move characteristic\.?$/i, m => [{ k: 'bearer.M', n: +m[1] }]],
  [/^add (\d+) to the bearers? wounds characteristic\.?$/i, m => [{ k: 'bearer.W', n: +m[1] }]],
  [/^you can re-roll advance and charge rolls made for (?:the bearer|your unit), and (?:the bearer|your unit) is eligible to declare a charge in a turn in which it advanced\.?$/i, () => [{ k: 'unit.advReroll' }, { k: 'unit.flag', flag: 'rrCharge' }, { k: 'unit.elig', do: 'declare a charge', after: 'advanced' }]],   // Frenzied
  [/^enemy units cannot fire overwatch at your unit\.?$/i, () => [{ k: 'unit.flag', flag: 'baNoOverwatchAt', val: true }]],
  [/^each time your unit makes an attack, re-roll a hit roll of 1, re-roll a wound roll of 1 and re-roll a damage roll of 1\.?$/i, () => [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1 }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 1 }, { k: 'atk.rr', scope: 'all', what: 'damage', v: 1 }]],
  [/^each time your unit makes a melee attack, a critical wound is scored on an unmodified wound roll of 5\+\.?$/i, () => [{ k: 'atk.crit', scope: 'melee', what: 'wound', n: 5 }]]
);
ENH_PATTERNS.push(   // Boarding Actions 11e: mejoras (lote 22)
  [/^(?:in addition, )?your unit is eligible to declare a charge in a turn in which it advanced\.?$/i, () => [{ k: 'unit.elig', do: 'declare a charge', after: 'advanced' }]],
  [/^each time an attack targets your unit, subtract 1 from the hit roll and subtract 1 from the wound roll\.?$/i, () => [{ k: 'def.mod', stat: 'to hit', n: -1 }, { k: 'def.mod', stat: 'to wound', n: -1 }]],
  [/^each time a melee attack targets your unit, subtract 1 from the hit roll\.?$/i, () => [{ k: 'def.mod', stat: 'to hit', n: -1, scope: 'melee' }]],
  [/^each time an attack is allocated to your unit, subtract 1 from the damage characteristic of that attack(?: \([^)]*\))?\.?$/i, () => [{ k: 'def.dmg', n: -1 }]]
);
ENH_PATTERNS.push(   // Boarding Actions 11e: mejoras (lote 23)
  [/^add 1 to the toughness and wounds characteristics of your unit\. your unit has a 4\+ invulnerable save\.?$/i, () => [{ k: 'bearer.T', n: 1 }, { k: 'bearer.W', n: 1 }, { k: 'bearer.Inv', v: 4 }]],
  [/^add 1 to the strength and damage characteristics of your unit['’]s melee weapons and improve the armour penetration characteristic of those weapons by 2\.?$/i, () => [{ k: 'atk.mod', scope: 'melee', stat: 's', n: 1 }, { k: 'atk.mod', scope: 'melee', stat: 'd', n: 1 }, { k: 'atk.mod', scope: 'melee', stat: 'ap', n: 2 }]],
  [/^add (\d)["”″] to the contagion range of your unit\.?$/i, m => [{ k: 'unit.flag', flag: 'contagionBonus', val: +m[1] }]],
  [/^your unit has an objective control characteristic of 5 and you can re-roll battle-shock tests taken for your unit\.?$/i, () => [{ k: 'bearer.OCset', v: 5 }, { k: 'unit.flag', flag: 'rrLeadership', val: true }]]
);

const fuzz = x => norm(x).replace(/L/g, 'I');   // el OCR confunde I/l
const BA_ENH_GENERIC = [
  { name: 'Superior Boarding Tactics', text: 'You start the battle with 2CP.' },
  { name: 'Close-Quarters Killer', text: 'Each time the bearer makes a melee attack, you can re-roll the Wound roll.' },
  { name: 'Peerless Leader', text: 'Once per battle round, the bearer can be targeted with the Battlefield Command Stratagem for 0CP, even if you have already targeted a different unit with that Stratagem this phase.' },
  { name: 'Expert Breacher', text: 'The bearer’s unit can attempt to operate a Hatchway at the start or end of the Move Units step of your Movement phase. The bearer’s unit cannot attempt to operate more than one Hatchway per turn.' },
  { name: 'Personal Teleporter', text: 'The bearer has the Deep Strike ability.' },
  { name: 'Trademark Weapon', text: 'When you select this Enhancement, select one ranged weapon equipped by the bearer (excluding Torrent weapons) and make a note of this on your Army Roster. Add 1 to the Strength and Damage characteristics of that weapon.' } ];   // Boarding Actions 11e: mejoras genéricas (0 pts)
const BA_GEN_DET = 'Boarding Actions';
function baDet(det) { try { return require('./boarding_detachments_11e.json').find(x => fuzz(x.name) === fuzz(det)); } catch (e) { return null; } }
function findEnhancement(det, name, ba) {
  if (ba) { if (det === BA_GEN_DET) return BA_ENH_GENERIC.find(e => fuzz(e.name) === fuzz(name)); const d = baDet(det); return d && d.enhancements.find(e => fuzz(e.name) === fuzz(name)); }
  const d = require('./detachments_raw.json').find(x => fuzz(x.name) === fuzz(det)); return d && d.enhancements.find(e => fuzz(e.name) === fuzz(name)); }

// Mejoras con reglas propias (no expresables como un patrón de texto).
const G = require('./geom'), A = require('./attack');
const ENH_BESP = [
  [/^targetin.? gizmos$/i, () => ({ ops: [{ k: 'atk.abil', scope: 'ranged', abil: 'IGNORES COVER', cond: { embKw: 'BIG MEK' } }, { k: 'atk.abil', scope: 'ranged', abil: 'SUSTAINED HITS 1', cond: { embKw: 'BIG MEK' }, self: { flag: 'riledUp' } }] })],
  [/^supa-burny fuel$/i, () => ({ ops: [{ k: 'wep.setA', scope: 'all', wname: 'killa jet.*burna', n: '3D6' }, { k: 'wep.setA', scope: 'all', wname: 'killa jet.*cutta', n: 3 }] })],
  [/^bionik workshop$/i, async (g, u, en, bm) => {
    const r = g.dice.expr('D3'); const own = u.owner;
    if (r === 1) { bm.prof.M = (bm.prof.M || 0) + 2; await g.notify(`Bionik Workshop (${u.name}): D3 = 1 → Bionik Legs (+2" M).`, own); return { ops: [] }; }
    if (r === 2) { await g.notify(`Bionik Workshop (${u.name}): D3 = 2 → Bionik Arms (+1 Fuerza a sus armas cuerpo a cuerpo).`, own); return { ops: [{ k: 'atk.mod', scope: 'melee', stat: 's', n: 1, onlyModel: bm }] }; }
    await g.notify(`Bionik Workshop (${u.name}): D3 = 3 → Bionik Bonce (mejora 1 la Habilidad de Armas de sus armas cuerpo a cuerpo).`, own); return { ops: [{ k: 'atk.mod', scope: 'melee', stat: 'ws', n: 1, onlyModel: bm }] }; }],
  [/^da kaptin$/i, (g, u) => { const used = {}; g.on('startOfPhase', async (gg, ph) => { const p = u.owner; if (!U.alive(u).length || u.location !== 'battlefield' || used[gg.round]) return;
      const c = gg.units.filter(x => x.owner === p && x.location === 'battlefield' && x.battleShocked && U.alive(x).length && U.unitKeywords(x).has('ORKS') && U.alive(x).some(m => U.alive(u).some(b => G.hdist(m, b) <= 12 + 1e-9))); if (!c.length) return;
      const o = ['No usar', ...c.map(x => x.name + ' #' + x.id)]; const a = await gg.ask('chooseAbilityOption', p, { unit: u, ability: 'Da Kaptin', options: o }, () => 0); const k = typeof a === 'number' ? a : o.indexOf(a); if (!(k > 0)) return;
      used[gg.round] = true; const t = c[k - 1]; const n = gg.dice.expr('D3'); await gg.notify(`Da Kaptin: ${t.name} sufre ${n} heridas mortales y deja de estar en battle-shock.`, p); A.mortalWounds(gg.ctx(), t, n); t.battleShocked = false; await gg.flushDestroyed(); }); return { ops: [] }; }],
  [/^razgit.?s magik map$/i, (g, u) => { let done = false; g.on('redeploy', async (gg, p) => { if (p !== u.owner || done) return; done = true;
      await gg.notify(`Razgit’s Magik Map: puedes redesplegar hasta 3 unidades ORKS INFANTRY (también a Reservas estratégicas sin límite).`, p);
      for (let i = 0; i < 3; i++) { const el = gg.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && U.unitHas(x, 'ORKS') && U.unitHas(x, 'INFANTRY') && !x._magikDone); if (!el.length) break;
        const names = el.map(x => x.name + ' #' + x.id), opts = ['No redesplegar más', ...names]; const c = await gg.ask('chooseAbilityOption', p, { unit: u, ability: 'Razgit’s Magik Map', options: opts }, () => 0); const k = typeof c === 'number' ? c : opts.indexOf(c); if (!(k > 0)) break;
        const t = el[k - 1]; t._magikDone = true; const W = ['Reservas estratégicas', 'Volver a desplegar']; const wh = await gg.ask('chooseAbilityOption', p, { unit: t, ability: 'Razgit’s Magik Map (destino)', options: W }, () => 0); const w = typeof wh === 'number' ? wh : W.indexOf(wh);
        if (w === 1) { t.location = 'setup'; U.alive(t).forEach(mm => mm.onBattlefield = false); let placed = false; for (let tr = 0; tr < 8 && !placed; tr++) { const plan = await gg.ask('setUpUnit', p, { unit: t, kind: 'deploy' }, () => null); if (!plan) break; const r = gg.validateSetUp(t, plan, { each: mm => (gg.inOwnZone ? gg.inOwnZone(mm, p) : true) ? null : 'Debe estar totalmente dentro de tu zona de despliegue' }); if (r.ok) { t.location = 'battlefield'; placed = true; } else await gg.notify('Despliegue no válido: ' + r.errors.join('; '), p); } if (!placed) t.location = 'reserves'; }
        else { t.location = 'reserves'; U.alive(t).forEach(mm => mm.onBattlefield = false); }
        await gg.notify(`Razgit’s Magik Map: ${t.name} ${t.location === 'reserves' ? 'pasa a Reservas estratégicas' : 'se redespliega'}.`, p); } }); return { ops: [] }; }],
  [/^hagiomnifex$/i, (g, u) => { const used = {}; const OPT = ['Rite of Revelation (enemigos +6" de detección mientras dispara)', 'Sermon of Intolerance (battle-shock automático superado)', 'Catechism of Raging Fervour (+1" M)', 'Psalm of Righteous Smiting (+1 F)', 'Chorus of Repudiation (-1 a herir si F > R)'];
    g.on('startOfPhase', async (gg, ph) => { const p = u.owner; const key = gg.turn; if (!U.alive(u).length || u.location !== 'battlefield' || used[key]) return;
      const o = ['No usar', ...OPT]; const a = await gg.ask('chooseAbilityOption', p, { unit: u, ability: 'Hagiomnifex', options: o }, () => 0); const k = typeof a === 'number' ? a : o.indexOf(a); if (!(k > 0)) return; used[key] = true;
      if (k === 1) { const eff = []; const on = async (g3, su) => { if (su !== u) return; for (const e of g3.units.filter(x => x.owner !== p && x.location === 'battlefield' && U.alive(x).length)) eff.push(mkEff(g3, p, 'Rite of Revelation', e, [{ k: 'unit.detection', n: 6 }], 'phase')); }; const off = async (g3, su) => { if (su !== u) return; for (const e of eff.splice(0)) { for (const f of (e.undo || []).splice(0)) { try { f(); } catch (x) {} } g3.activeEffects = (g3.activeEffects || []).filter(z => z !== e); } }; gg.on('unitSelectedToShoot', on); gg.on('unitAttacksDone', off); await gg.notify(`Hagiomnifex: ${u.name} usa ${OPT[0]} durante esta fase.`, p); return; }
      const ops = [null, [{ k: 'unit.flag', flag: 'bsAuto', val: true }], [{ k: 'unit.stat', stat: 'M', n: 1 }], [{ k: 'atk.mod', scope: 'all', stat: 's', n: 1 }], [{ k: 'def.mod', stat: 'to wound', n: -1, cond: 'S>T' }]][k - 1];
      mkEff(gg, p, 'Hagiomnifex: ' + OPT[k - 1], u, ops, 'phase'); await gg.notify(`Hagiomnifex: ${u.name} usa ${OPT[k - 1]} hasta el final de la fase.`, p); }); return { ops: [] }; }],
  // ---- Codex Orks: Wurrband / Brute Bosses (v1.2) ----
  [/^da krunch$/i, (g, u, en, bm) => { bm.weapons = (bm.weapons || []).concat([{ name: 'Da Krunch', range: 24, A: '3', skill: 4, S: '5', AP: -1, D: '1', abilities: ['BLAST 3', 'HAZARDOUS', 'LETHAL HITS', 'PSYCHIC'], melee: false }]); return { ops: [] }; }, 'WURRBAND'],
  [/^'eadbanger$/i, (g, u, en, bm) => { bm.weapons = (bm.weapons || []).concat([{ name: '’Eadbanger', range: 24, A: '2', skill: 4, S: '6', AP: -3, D: '3', abilities: ['HAZARDOUS', 'PRECISION', 'PSYCHIC'], melee: false }]); return { ops: [] }; }, 'WURRBAND'],
  [/^warphead$/i, (g, u, en, bm) => { bm.mods = bm.mods || {}; bm.mods.deadlyDemise = 'D6'; bm.deadlyDemise = 'D6'; u.flags.warphead = true; return { ops: [] }; }, 'WURRBAND'],
  [/^brutal but kunnin'?$/i, (g, u, en, bm) => ({ ops: [{ k: 'atk.mod', scope: 'melee', stat: 'd', n: 1, onlyModel: bm }] }), 'BRUTE BOSSES'],
  [/^proper killy$/i, (g, u, en, bm) => ({ ops: [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1, onlyModel: bm }] }), 'BRUTE BOSSES'],
  [/^da gobshot thunderbuss$/i, (g, u, en, bm) => { bm.weapons = (bm.weapons || []).concat([{ name: 'Da Gobshot Thunderbuss', range: 24, A: '6', skill: 4, S: '7', AP: -2, D: '2', abilities: ['LETHAL HITS: -MONSTER/-VEHICLE', 'RAPID FIRE 6'], melee: false }]); return { ops: [] }; }, 'BRUTE BOSSES'],
  [/^blitzboss$/i, (g, u) => { let eff = null, tgt = null; const drop = () => { if (eff) { endEff(eff); g.activeEffects = (g.activeEffects || []).filter(e => e !== eff); } eff = null; tgt = null; };
    const refresh = async () => { const t = U.alive(u).length && u.location === 'embarked' ? u.embarkedIn : null; const ok = t && !U.unitKeywords(t).has('WALKER') && U.unitKeywords(t).has('TRANSPORT'); if (ok && t === tgt) return; drop(); if (!ok) return; tgt = t; eff = mkEff(g, u.owner, 'Blitzboss', t, [{ k: 'unit.stat', stat: 'M', n: 2 }, { k: 'unit.inv', x: 5 }], 'battle'); };
    for (const ev of ['startOfPhase', 'unitEmbarked', 'unitDisembarked', 'unitMoved']) g.on(ev, refresh); return { ops: [] }; }, 'BRUTE BOSSES'],
  [/^surly as a squiggoth$/i, (g, u, en, bm) => { let used = false, pend = null;
    if (!U.unitKeywords(u).has('INFANTRY')) return { ops: [] };
    g.on('modelDestroyed', async (gg, m) => { if (m !== bm || used || pend) return; pend = { x: m.x, y: m.y, z: m.z }; });
    g.on('endOfPhase', async gg => { if (!pend || used) return; const at = pend; pend = null; used = true; const r = gg.dice.d6(); await gg.notify(`${en.name}: tirada ${r} (necesita 2+) para que ${u.name} vuelva con 3 heridas.`, u.owner); if (r < 2) return;
      bm.destroyed = false; bm.wounds = 3; bm.onBattlefield = true; bm.pendingRemoval = false; bm.x = at.x; bm.y = at.y; bm.z = at.z; u.destroyed = false; if (u.location !== 'battlefield') u.location = 'battlefield';
      for (let rad = 0; rad <= 12 && gg.engagedWith(u).length; rad += 0.5) for (let a = 0; a < 16 && gg.engagedWith(u).length; a++) { bm.x = at.x + rad * Math.cos(a * Math.PI / 8); bm.y = at.y + rad * Math.sin(a * Math.PI / 8); }
      await gg.notify(`${en.name}: ${u.name} vuelve a la batalla con 3 heridas, sin estar enzarzado.`, u.owner); }); return { ops: [] }; }, 'BRUTE BOSSES'],
  [/^morgog'?s finkin'? cap$/i, (g, u) => { let used = false; g.on('endOfMovement', async (gg, p) => { if (used || p === u.owner || u.location !== 'battlefield' || !U.alive(u).length || gg.engagedWith(u).length) return;
      const a = await gg.ask('chooseAbilityOption', u.owner, { unit: u, ability: 'Morgog’s Finkin’ Cap', options: ['No usar', 'Mover D6" (normal move)'] }, () => 0); if (!(a === 1 || a === 'Mover D6" (normal move)')) return; used = true;
      let d = gg.dice.d6(); if (u.flags.riledUp) { const k = await gg.ask('chooseAbilityOption', u.owner, { unit: u, ability: 'Morgog’s Finkin’ Cap (riled up: repetir)', options: ['Mantener ' + d, 'Repetir la tirada'] }, () => (d <= 3 ? 1 : 0)); if (k === 1 || k === 'Repetir la tirada') { d = gg.dice.d6(); } }
      await gg.notify(`Morgog’s Finkin’ Cap: ${u.name} hace un movimiento normal de hasta ${d}".`, u.owner); await gg.runMove(u, u.owner, 'normal', { maxFor: () => d, passMVEnemies: false }, {}); }); return { ops: [] }; }, 'BRUTE BOSSES'],
];

// Reglas de mejora sobre el coste/uso de Estratagemas (p. ej. «puede ser objetivo de X por 0 PC», «aunque ya hayas usado otras»)
const stratRule = (game, bearer, o) => { const host = t => t === bearer || (t.components || []).some(c => c.unit === bearer) || (o.other && t.owner === bearer.owner && (!o.kw || U.unitHas(t, o.kw)));
  const key = t => 'strRule:' + bearer.id + ':' + o.label + ':' + (o.per === 'round' ? game.round : o.per === 'phase' ? game.turn + ':' + game.phase : 'b');
  const okUnit = (t, name) => t && o.names.includes(String(name).toUpperCase()) && host(t) && U.alive(bearer).length && bearer.location === 'battlefield' && (o.per === 'none' || !(game._abilUsed || new Set()).has(key(t)));
  if (o.repeat) (game.stratRepeat ||= []).push((t, name, p) => p === bearer.owner && okUnit(t, name));
  (game.cpReducers ||= []).push(async (def, t, p, c) => { if (p !== bearer.owner || !okUnit(t, def.name)) return 0; if (o.delta < 0 && c < 0) return 0;
    const yes = await game.ask('useUnitAbility', p, { unit: bearer, ability: o.label, text: `${def.name}: ${o.delta >= 99 ? 'cuesta 0 PC' : o.delta > 0 ? '−' + o.delta + ' PC' : '+' + (-o.delta) + ' PC'}` }, () => true); if (!yes) return 0;
    if (o.per !== 'none') (game._abilUsed ||= new Set()).add(key(t)); if (o.repeat) game._cpRepeat = true; if (o.onUse) o.onUse(t); await game.notify(`${o.label}: ${def.name} sobre ${t.name} (${o.delta >= 99 ? '0 PC' : (o.delta > 0 ? '−' : '+') + Math.abs(o.delta) + ' PC'}).`, p); return o.delta >= 99 ? c : o.delta; }); };
// ---- Faction Pack Space Marines: Hammer of Avernii / Emperor's Shield (Enhancements) ----
(() => {
  const A2e = require('./attack'); const PHASES = ['startOfCommand', 'startOfMovement', 'startOfShooting', 'startOfCharge', 'startOfFight'];
  const add = (re, det, f) => ENH_BESP.push([re, f, det]);
  const others = (u, bm) => U.alive(u).filter(m => m !== bm);
  // «Once per battle, at the start of any phase, the bearer can use this Enhancement. If it does, until the end of the phase…»
  const oncePhase = (g, u, label, text, run) => { let used = false; for (const ev of PHASES) g.on(ev, async () => { if (used || u.location !== 'battlefield' || !U.alive(u).length) return;
    const yes = await g.ask('useUnitAbility', u.owner, { unit: u, ability: label, text }, () => true); if (!yes) return; used = true; await run(); }); };
  const extraA = (g, u, bm, label) => { bm._enhA = true; oncePhase(g, u, label, 'Una vez por batalla: +1 Ataques a las armas cuerpo a cuerpo del resto de la unidad hasta el final de la fase', async () => {
    mkEff(g, u.owner, label, u, others(u, bm).map(m => ({ k: 'wep.A', scope: 'melee', n: 1, onlyModel: m })), 'phase'); await g.notify(`${label}: las armas cuerpo a cuerpo de los demás modelos de ${u.name} tienen +1 Ataques hasta el final de la fase.`, u.owner); }); };
  const extraOC = (g, u, bm, label) => { bm.prof.OC = (bm.prof.OC || 0) + 1; oncePhase(g, u, label, 'Una vez por batalla: +1 al Control de Objetivo del resto de la unidad hasta el final de la fase', async () => {
    const ms = others(u, bm); ms.forEach(m => { m.prof.OC = (m.prof.OC || 0) + 1; }); const un = async () => { ms.forEach(m => { m.prof.OC = Math.max(0, (m.prof.OC || 0) - 1); }); }; g.once ? g.once('endOfPhase', un) : g.on('endOfPhase', (function f() { let done = false; return async () => { if (!done) { done = true; await un(); } }; })());
    await g.notify(`${label}: los demás modelos de ${u.name} tienen +1 al Control de Objetivo hasta el final de la fase.`, u.owner); }); };
  const meleeA = (g, u, en, bm) => { extraA(g, u, bm, en.name); return { ops: [{ k: 'wep.A', scope: 'melee', n: 1, onlyModel: bm }] }; };
  add(/^spiritus ferrum$/i, 'HAMMER OF AVERNII', meleeA);
  add(/^champion of the feast$/i, 'EMPERORS SHIELD', meleeA);
  add(/^iron laurel$/i, 'HAMMER OF AVERNII', (g, u, en, bm) => { extraOC(g, u, bm, en.name); return { ops: [] }; });
  add(/^disciple of rhetoricus$/i, 'EMPERORS SHIELD', (g, u, en, bm) => { extraOC(g, u, bm, en.name); return { ops: [] }; });
  add(/^malodraxian standard$/i, 'EMPERORS SHIELD', () => ({ ops: [{ k: 'def.mod', stat: 'to wound', n: -1, cond: 'S>T' }] }));
  add(/^steel font$/i, 'HAMMER OF AVERNII', (g, u, en, bm) => { g.on('startOfCommand', async (gg, who) => { if (who !== u.owner || u.location !== 'battlefield' || !U.alive(u).length || !U.alive(u).includes(bm) || !u.models.some(m => m.destroyed && !U.modelKw(m).includes('CHARACTER'))) return;
      await g.notify(`Steel Font: ${bm.name || u.name} devuelve un modelo Bodyguard destruido a ${u.name}.`, u.owner);
      await E.applyAsync(g, { ops: [{ k: 'returnModels', n: 1, excl: 'CHARACTER' }], target: u, player: u.owner, stratagem: en.name, undo: [], duration: 'phase', turn: g.turn, round: g.round, phase: g.phase }); }); return { ops: [] }; });
  add(/^medusan roar$/i, 'HAMMER OF AVERNII', (g, u, en, bm) => { let big = false; const G0 = require('./geom');
    g.on('battleShockFailed', async (gg, t) => { if (t.owner === u.owner || !U.alive(t).length || !U.alive(u).includes(bm) || u.location !== 'battlefield' || U.unitKeywords(t).has('MONSTER') || U.unitKeywords(t).has('VEHICLE')) return;
      if (!U.alive(t).some(tm => G0.hdist(tm, bm) <= 6 + 1e-9)) return; let n = 1;
      if (!big && await g.ask('useUnitAbility', u.owner, { unit: u, ability: 'Medusan Roar', text: 'Una vez por batalla: en vez de 1 modelo, se destruyen D3 modelos de esa unidad' }, () => false)) { big = true; n = g.dice.expr('D3'); }
      for (let i = 0; i < n && U.alive(t).length; i++) { const opts = U.alive(t); const c = await g.ask('selectModelToDestroy', t.owner, { unit: t, options: opts, reason: 'Medusan Roar' }, () => opts[0]); const m = opts.includes(c) ? c : opts[0]; m.wounds = 0; A2e.destroyModel(g.ctx(), m, false); }
      await g.notify(`Medusan Roar: ${n} modelo(s) de ${t.name} destruido(s) por fallar la prueba de battle-shock cerca del portador.`, u.owner); await g.flushDestroyed(); }); return { ops: [] }; });
  add(/^imperialis of the eternal crusade$/i, 'VINDICATION TASK FORCE', (g, u) => { u.flags.chargeAura = 2; return { ops: [] }; });   // -2 a la tirada de carga (no acumulativo), phase_fight.js
  add(/^consecrating aura$/i, 'VINDICATION TASK FORCE', () => ({ ops: [{ k: 'unit.inv', x: 5 }] }));
  add(/^calibanite armaments$/i, 'LIONS BLADE TASK FORCE', (g, u, en, bm) => ({ ops: [{ k: 'atk.mod', scope: 'melee', stat: 'd', n: 1, onlyModel: bm }] }));
  add(/^lord of the hunt$/i, 'LIONS BLADE TASK FORCE', () => ({ ops: [{ k: 'unit.elig', do: 'shoot', after: 'fellback' }, { k: 'unit.elig', do: 'declare a charge', after: 'fellback' }, { k: 'unit.flag', flag: 'rrDesperate' }] }));
  add(/^stalwart champion$/i, 'LIONS BLADE TASK FORCE', () => ({ ops: [{ k: 'unit.stat', stat: 'OC', n: 1 }] }));
  add(/^incendiary animus$/i, 'COMPANIONS OF VEHEMENCE', () => ({ ops: [{ k: 'atk.mod', scope: 'melee', stat: 'ap', n: 1 }] }));
  add(/^oathbound exemplar$/i, 'COMPANIONS OF VEHEMENCE', () => ({ ops: [{ k: 'unit.flag', flag: 'advRollBonus', val: 1 }] }));
  add(/^merciless denunciation$/i, 'COMPANIONS OF VEHEMENCE', () => ({ ops: [{ k: 'atk.rr', scope: 'melee', what: 'hit', v: 'all' }] }));
  add(/^zealous vanguard$/i, 'COMPANIONS OF VEHEMENCE', () => ({ ops: [{ k: 'unit.abil', abil: 'SCOUTS 6"' }] }));
  add(/^redoubtable machine spirit$/i, 'HEADHUNTER TASK FORCE', (g, u, en, bm) => { g.on('endOfPhase', async gg => { if (gg.phase !== 'command' || gg.active !== u.owner || bm.destroyed || u.location !== 'battlefield') return; const W = bm.prof.W; if (bm.wounds < W) { bm.wounds = Math.min(W, bm.wounds + 1); await gg.notify(`Redoubtable Machine Spirit: ${u.name} recupera 1 herida perdida.`, u.owner); } }); return { ops: [{ k: 'unit.inv', x: 5 }] }; });
  add(/^firestorm coordinators$/i, 'HEADHUNTER TASK FORCE', (g, u, en, bm) => ({ ops: [{ k: 'atk.abil', scope: 'ranged', abil: 'SUSTAINED HITS 1', onlyModel: bm }] }));
  add(/^astartes tank ace$/i, 'HEADHUNTER TASK FORCE', (g, u, en, bm) => { const G0 = require('./geom'); g.on('startOfBattle', async gg => { for (const f of gg.units.filter(x => x.owner === u.owner && kwHas(x, 'ADEPTUS ASTARTES', 'VEHICLE')))
      mkEff(gg, u.owner, 'Astartes Tank Ace', f, [{ k: 'atk.abil', scope: 'ranged', abil: 'ASSAULT', cond: { fn: (g2, att) => g2.phase === 'shooting' && !bm.destroyed && u.location === 'battlefield' && U.alive(f).some(m => G0.hdist(m, bm) <= 6 + 1e-9) } }], 'battle'); }); return { ops: [] }; });
  add(/^architect of war$/i, 'ANVIL SIEGE FORCE', () => ({ ops: [{ k: 'atk.abil', scope: 'ranged', abil: 'IGNORES COVER' }] }));
  add(/^the blade driven deep$/i, 'VANGUARD SPEARHEAD', () => ({ ops: [{ k: 'unit.abil', abil: 'INFILTRATORS' }] }));
  add(/^archangel.s shard$/i, 'THE ANGELIC HOST', (g, u, en, bm) => ({ ops: [{ k: 'atk.abil', scope: 'melee', abil: 'ANTI-CHAOS 5+', onlyModel: bm }, { k: 'atk.abil', scope: 'melee', abil: 'LANCE', onlyModel: bm }] }));
  add(/^seals of reconquest$/i, 'RECLAMATION FORCE', () => ({ ops: [{ k: 'unit.inv', x: 5 }] }));
  add(/^liberatum$/i, 'RECLAMATION FORCE', (g, u, en, bm) => { const c = { fn: (gg, att, mod, tg) => !!tg && !!gg.inObjectiveRange && gg.inObjectiveRange(tg) }; return { ops: [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all', cond: c, onlyModel: bm }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 'all', cond: c, onlyModel: bm }] }; });
  add(/^laurels of thunder$/i, 'ORBITAL ASSAULT FORCE', (g, u) => { (g.rrChargeFns ||= []).push(x => x === u && !!g.tf(u).setUp); return { ops: [] }; });
  add(/^veteran of the vanguard$/i, 'ORBITAL ASSAULT FORCE', () => ({ ops: [{ k: 'unit.abil', abil: 'SCOUTS 6"' }] }));
  add(/^shock deployment$/i, 'ARMOURED SPEARTIP', (g, u) => ({ ops: [{ k: 'atk.abil', scope: 'ranged', abil: 'SUSTAINED HITS 1', cond: { fn: (gg, att) => att === u && !!gg.tf(u).disembarked && gg.phase === 'shooting' } }] }));
  const reviveEnh = (g, u, bm, label, W) => { let spent = false, pend = null;   // «primera vez que el portador es destruido: al final de la fase, D6; 2+ vuelve cerca de donde cayó, fuera de Engagement Range, con W heridas»
    g.on('modelDestroyed', async (gg, m) => { if (m === bm && !spent) { spent = true; pend = { x: m.x, y: m.y, shk: !!u.battleShocked }; } });
    g.on('endOfPhase', async () => { if (!pend) return; const at = pend; pend = null; const r = g.dice.d6(); await g.notify(`${label}: ${u.name} tira D6 = ${r}.`, u.owner);
      if (r < 2 || !bm.destroyed) return; const pos = E.returnSlot(g, u, bm) || at; bm.x = pos.x; bm.y = pos.y; bm.destroyed = false; bm.wounds = (W === 'shroud' ? (at.shk ? 'full' : 3) : W) === 'full' ? bm.prof.W : Math.min(W === 'shroud' ? 3 : W, bm.prof.W); bm.onBattlefield = true; bm.pendingRemoval = false; if (u.location === 'destroyed') u.location = 'battlefield';
      await g.notify(`${label}: el portador vuelve al campo con ${bm.wounds} heridas.`, u.owner); }); return { ops: [] }; };
  add(/^indomitable fury$/i, 'ANVIL SIEGE FORCE', (g, u, en, bm) => reviveEnh(g, u, bm, en.name, 'full'));
  add(/^shroud of heroes$/i, 'UNFORGIVEN TASK FORCE', (g, u, en, bm) => reviveEnh(g, u, bm, en.name, 'shroud'));
  add(/^blood shard$/i, 'THE LOST BRETHREN', (g, u, en, bm) => reviveEnh(g, u, bm, en.name, 3));
  add(/^visage of death$/i, 'THE ANGELIC HOST', (g, u, en, bm) => { (g.bsExtraFns ||= []).push(act => act === u.owner || bm.destroyed || u.location !== 'battlefield' || !U.alive(u).length ? [] : g.engagedWith(u).filter(e => e.owner === act && e.location === 'battlefield' && U.alive(e).length && !kwHas(e, 'MONSTER') && !kwHas(e, 'VEHICLE'))); return { ops: [] }; });   // «each enemy unit (excluding MONSTERS and VEHICLES) within Engagement Range of the bearer must take a Battle-shock test»
  add(/^avenging avatar(?: \(aura\))?$/i, 'RECLAMATION FORCE', (g, u, en, bm) => { const G0 = require('./geom'); (g.bsExtraFns ||= []).push(act => act === u.owner || bm.destroyed || u.location !== 'battlefield' ? [] : g.units.filter(e => e.owner === act && e.location === 'battlefield' && U.alive(e).length && U.strengthState(e).belowStart && U.alive(e).some(em => G0.hdist(em, bm) <= 9 + 1e-9))); return { ops: [] }; });
  add(/^stoic defender$/i, 'ANVIL SIEGE FORCE', (g, u) => { const T0 = require('./terrain'); u.flags.bsOCHalf = true; const prev = u.flags.fnpDyn;
    u.flags.fnpDyn = m => { const p0 = prev ? prev(m) : null; const inObj = (g.scenario.objectives || []).some(o => o.controller === u.owner && T0.inRange(m, o, g.scenario)); return inObj ? (p0 ? Math.min(p0, 6) : 6) : p0; }; return { ops: [] }; });   // FNP 6+ en rango de objetivo controlado; battle-shocked: OC a la mitad en vez de 0
  add(/^fleet commander$/i, 'ANVIL SIEGE FORCE', (g, u, en, bm) => { const G0 = require('./geom'), A0 = require('./attack'); let used = false, first = null;
    const lineHits = (a, b) => { const len = Math.hypot(b.x - a.x, b.y - a.y), ln = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, len, rot: Math.atan2(b.y - a.y, b.x - a.x), r: 0 }; return g.units.filter(x => x.location === 'battlefield' && U.alive(x).length && U.alive(x).some(m => G0.hdist(ln, m) <= 1e-9)); };
    const onBoard = pt => pt && pt.x >= 0 && pt.y >= 0 && pt.x <= (g.scenario.board ? g.scenario.board.w : 60) && pt.y <= (g.scenario.board ? g.scenario.board.h : 44);
    g.on('startOfShooting', async (gg, who) => { if (who !== u.owner || bm.destroyed || u.location !== 'battlefield' || !U.alive(u).includes(bm)) return;
      if (first) { const c = first; first = null; const foes = gg.units.filter(x => x.owner !== u.owner && x.location === 'battlefield' && U.alive(x).length);
        const okPt = pt => onBoard(pt) && Math.hypot(pt.x - c.x, pt.y - c.y) <= 12 + 1e-9; let pt = await gg.ask('placeFleetMarker', u.owner, { unit: u, from: c, within: 12 }, () => null);
        if (!okPt(pt || {})) { let best = null, sc = -1e9; for (let a = 0; a < 24; a++) for (const r of [12, 6]) { const q = { x: c.x + r * Math.cos(a * Math.PI / 12), y: c.y + r * Math.sin(a * Math.PI / 12) }; if (!okPt(q)) continue; const hs = lineHits(c, q), v = hs.filter(x => x.owner !== u.owner).length - hs.filter(x => x.owner === u.owner).length; if (v > sc) { sc = v; best = q; } } pt = best; }
        if (!pt) { await gg.notify('Fleet Commander: no hay punto válido para el segundo marcador; los marcadores se retiran.', u.owner); return; }
        const hit = lineHits(c, pt); await gg.notify(`Fleet Commander: la línea entre los marcadores pasa sobre ${hit.length ? hit.map(x => x.name).join(', ') : 'ninguna unidad'}.`, u.owner);
        for (const t of hit) { const r = gg.dice.d6(); if (r >= 3) { const n = gg.dice.expr('D3'); await gg.notify(`Fleet Commander: ${t.name} tira D6 = ${r} → sufre ${n} heridas mortales.`, u.owner); await A0.mortalWoundsA(gg.ctx(), t, n); } else await gg.notify(`Fleet Commander: ${t.name} tira D6 = ${r} → sin efecto.`, u.owner); }
        await gg.flushDestroyed(); return; }
      if (used || !(await gg.ask('useUnitAbility', u.owner, { unit: u, ability: 'Fleet Commander', text: 'Una vez por batalla: coloca un marcador en el campo. Al inicio de tu siguiente fase de Disparo colocarás otro a 12" o menos del primero; cada unidad bajo la línea tira D6: con 3+ sufre D3 heridas mortales.' }, () => true))) return;
      const pt0 = await gg.ask('placeFleetMarker', u.owner, { unit: u }, () => null); let pt = onBoard(pt0 || {}) ? pt0 : null;
      if (!pt) { const foes = gg.units.filter(x => x.owner !== u.owner && x.location === 'battlefield' && U.alive(x).length); const m0 = foes.length ? U.alive(foes[0])[0] : bm; pt = { x: m0.x, y: m0.y }; }
      used = true; first = { x: pt.x, y: pt.y }; await gg.notify(`Fleet Commander: primer marcador en (${Math.round(pt.x * 10) / 10}", ${Math.round(pt.y * 10) / 10}"). El segundo se coloca al inicio de tu próxima fase de Disparo.`, u.owner); }); return { ops: [] }; });
  add(/^artisan of war$/i, 'THE ANGELIC HOST', (g, u, en, bm) => { bm.prof.Sv = 2; if (bm.rawProf) bm.rawProf.Sv = 2; return { ops: [{ k: 'atk.mod', scope: 'all', stat: 'ap', n: 1, onlyModel: bm }] }; });   // «Improve the AP of the bearer's weapons by 1, and the bearer has a Save characteristic of 2+»
  add(/^ghostweave cloak$/i, 'VANGUARD SPEARHEAD', (g, u, en, bm) => { for (const k of ['STEALTH', 'LONE OPERATIVE']) if (!bm.keywords.includes(k)) bm.keywords.push(k); return { ops: [] }; });   // «The bearer has the Stealth and Lone Operative abilities»
  add(/^gunnery honours$/i, 'HEADHUNTER TASK FORCE', (g, u, en, bm) => { const set = async (gg, su, who) => { if (su !== u || bm.destroyed || !U.alive(u).includes(bm) || su.flags.freeRr) return; su.flags.freeRr = { hit: 1, wound: 1, dmg: 1, _gh: true }; await gg.notify(`Gunnery Honours: ${u.name} puede repetir una tirada de impacto, una de herida y una de daño en esta fase.`, u.owner); };
    g.on('unitSelectedToShoot', set); g.on('unitSelectedToFight', set);
    for (const ev of ['afterShooting', 'afterFight']) g.on(ev, async (gg, su) => { if (su === u && su.flags.freeRr && su.flags.freeRr._gh) su.flags.freeRr = null; }); return { ops: [] }; });   // «Once per phase, you can re-roll one Hit roll, one Wound roll and one Damage roll for the bearer»
  add(/^sanguinius.? grace$/i, 'THE LOST BRETHREN', (g, u, en, bm) => { const G0 = require('./geom'); let used = false;
    g.on('endOfFight', async gg => { if (used || bm.destroyed || u.location !== 'battlefield' || !U.alive(u).includes(bm)) return;
      let n = 0; for (const e of gg.units) if (e.owner !== u.owner && e.location === 'battlefield') for (const em of U.alive(e)) if (G0.within(bm, em, 2, 5)) n++;
      if (n < 3) return; if (!(await gg.ask('useUnitAbility', u.owner, { unit: u, ability: "Sanguinius' Grace", text: `Una vez por batalla: el portador está enganchado con ${n} modelos enemigos; ${u.name} puede luchar una vez más.` }, () => true))) return;
      used = true; await gg.notify(`Sanguinius' Grace: ${u.name} lucha una vez adicional.`, u.owner); await gg.fightUnit(u, u.owner); }); return { ops: [] }; });
  add(/^vengeful onslaught$/i, 'THE LOST BRETHREN', (g, u, en, bm) => { let from = null, to = null, done = false;
    g.on('modelDestroyed', async (gg, m) => { if (m !== bm || done) return; done = true; from = gg.turn; to = gg.turn + (gg.active === u.owner ? 2 : 1); await gg.notify(`Vengeful Onslaught: el portador ha sido destruido; hasta el final de tu próximo turno, los modelos DEATH COMPANY amigos suman 1 a la tirada de impacto.`, u.owner); });
    g.on('startOfBattle', async gg => { for (const f of gg.units.filter(x => x.owner === u.owner && kwHas(x, 'DEATH COMPANY'))) mkEff(gg, u.owner, 'Vengeful Onslaught', f, [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1, cond: { fn: g2 => from != null && g2.turn >= from && g2.turn <= to } }], 'battle'); }); return { ops: [] }; });
  add(/^execute and redeploy$/i, 'VANGUARD SPEARHEAD', (g, u, en, bm) => { let last = null;
    g.on('afterShooting', async (gg, su) => { if (su !== u || gg.active !== u.owner || gg.phase !== 'shooting' || bm.destroyed || u.location !== 'battlefield' || !U.alive(u).length || gg.engagedWith(u).length || last === gg.turn || gg.tf(u).moved) return;
      if (!(await gg.ask('useUnitAbility', u.owner, { unit: u, ability: 'Execute and Redeploy', text: `${u.name} ha disparado y no está enganchada: puede hacer un movimiento normal de hasta 6" (no será elegible para declarar carga este turno).` }, () => true))) return;
      last = gg.turn; gg.tf(u).noCharge = true; await gg.notify(`Execute and Redeploy: ${u.name} hace un movimiento normal de hasta 6".`, u.owner); try { await gg.runMove(u, u.owner, 'normal', { maxFor: () => 6, passMVEnemies: false, after: () => gg.engagedNoAir(u).length ? 'Tras mover, la unidad debe estar sin enganchar' : null }, {}); } catch (e) { /* sin movimiento posible */ } }); return { ops: [] }; });
  add(/^shadow war veteran$/i, 'VANGUARD SPEARHEAD', (g, u, en, bm) => { (g.cpTaxes ||= []).push({ owner: u.owner, unit: u, models: [bm], dist: 12, n: 1, name: 'Lord of Deceit' }); return { ops: [] }; });   // aura: +1PC a las estratagemas rivales sobre unidades a 12" del portador
  const disc = (g, p, n) => !!(g.librarius && g.librarius[p] === n + ' Discipline');
  add(/^prescience$/i, 'LIBRARIUS CONCLAVE', (g, u, en, bm) => { const G0 = require('./geom'); let last = null;
    g.on('unitMoved', async (gg, e, type) => { if (!e || e.owner === u.owner || !['normal', 'advance', 'fallback'].includes(type) || last === gg.turn || bm.destroyed || u.location !== 'battlefield' || !U.alive(u).includes(bm) || e.location !== 'battlefield' || !U.alive(e).length) return;
      if (!U.alive(e).some(em => U.alive(u).some(um => G0.hdist(em, um) <= 9 + 1e-9)) || gg.engagedWith(u).length) return;
      const six = disc(gg, u.owner, 'Divination'); if (!(await gg.ask('useUnitAbility', u.owner, { unit: u, ability: 'Prescience', text: `${e.name} ha terminado un movimiento a 9" o menos de ${u.name}: una vez por turno, ${u.name} puede hacer un movimiento normal de hasta ${six ? '6' : 'D6'}".` }, () => true))) return;
      last = gg.turn; const d = six ? 6 : gg.dice.d6(); await gg.notify(`Prescience: ${u.name} hace un movimiento normal de hasta ${d}"${six ? ' (Divination Discipline activa)' : ''}.`, u.owner);
      try { await gg.runMove(u, u.owner, 'normal', { maxFor: () => d, passMVEnemies: false, after: () => gg.engagedNoAir(u).length ? 'Tras mover, la unidad debe estar sin enganchar' : null }, {}); } catch (x) { /* sin movimiento posible */ } }); return { ops: [] }; });
  add(/^celerity$/i, 'LIBRARIUS CONCLAVE', (g, u) => ({ ops: [{ k: 'unit.elig', do: 'declare a charge', after: 'advanced' }, { k: 'unit.elig', do: 'declare a charge', after: 'fellback', needFn: () => disc(g, u.owner, 'Biomancy') }] }));
  add(/^obfuscation$/i, 'LIBRARIUS CONCLAVE', (g, u) => { (g.targetBans ||= []).push((fu, tt, kind, ctx) => kind === 'shoot' && tt === u && !!ctx && ctx.kind === 'snap' && U.alive(u).length > 0);   // «Enemy units cannot use the Fire Overwatch Stratagem to shoot at the bearer's unit»
    return { ops: [{ k: 'def.rangeLimit', dist: 18, kw: null, needFn: () => disc(g, u.owner, 'Telepathy') }] }; });   // Telepathy: solo se puede apuntar con ataques a distancia si el modelo atacante está a 18" o menos
  add(/^fusillade$/i, 'LIBRARIUS CONCLAVE', (g, u) => ({ ops: [{ k: 'atk.abil', scope: 'ranged', abil: 'ANTI-MONSTER 5+' }, { k: 'atk.abil', scope: 'ranged', abil: 'ANTI-VEHICLE 5+' },
    { k: 'atk.abil', scope: 'ranged', abil: 'SUSTAINED HITS 1', needFn: () => disc(g, u.owner, 'Pyromancy') }, { k: 'wep.R', scope: 'ranged', n: 6, needFn: () => disc(g, u.owner, 'Telekinesis') }] }));
  add(/^temporal corridor$/i, 'LIBRARIUS CONCLAVE', (g, u, en, bm) => {   // «ADEPTUS ASTARTES PSYKER model only. If this unit has the Telekinesis Discipline ability, this unit has Deep Strike. At the end of your opponent's Fight phase, if this unit is unengaged, you can use this ability. If you do: Place this unit in strategic reserves. This unit can make an ingress move in your next Movement phase (including in your first turn).»
    g.on('endOfFight', async (gg, who) => { if (who === u.owner || bm.destroyed || u.location !== 'battlefield' || !U.alive(u).includes(bm) || !U.alive(u).length || (gg.engagedWith && gg.engagedWith(u).length) || u.embarkedIn) return;
      if (!(await gg.ask('useUnitAbility', u.owner, { unit: u, ability: 'Temporal Corridor', text: `Fin de la fase de combate rival: ${u.name} no está enganchada y puede pasar a Strategic Reserves (podrá hacer un ingress move en tu próxima fase de movimiento, incluso en tu primer turno).` }, () => true))) return;
      u.location = 'reserves'; U.alive(u).forEach(m => { m.onBattlefield = false; }); u.flags.ingressRound1 = true;
      let eff = null; if (disc(gg, u.owner, 'Telekinesis')) { eff = mkEff(gg, u.owner, 'Temporal Corridor', u, [{ k: 'unit.abil', abil: 'DEEP STRIKE' }], 'battle'); const off = async (g2, w) => { if (w !== u.owner || !eff) return; endEff(eff); eff = null; }; gg.on('endOfMovement', off); }
      await gg.notify(`Temporal Corridor: ${u.name} pasa a Strategic Reserves${eff ? ' y tiene Deep Strike (Telekinesis Discipline)' : ''}.`, u.owner); });
    return { ops: [] }; });
  add(/^to slay the warmaster$/i, 'THE LOST BRETHREN', (g, u, en, bm) => { const A0 = require('./attack'); let used = false;   // «Once per battle, at the start of the Fight phase, if the bearer is within Engagement Range of one or more enemy CHARACTER units, select one and roll six D6: each 4+, one CHARACTER model in that unit suffers 1 mortal wound»
    g.on('startOfFight', async gg => { if (used || bm.destroyed || u.location !== 'battlefield' || !U.alive(u).includes(bm)) return; const G0 = require('./geom');
      const els = gg.units.filter(e => e.owner !== u.owner && e.location === 'battlefield' && U.alive(e).length && U.unitHas(e, 'CHARACTER') && U.alive(e).some(em => G0.within(bm, em, 2, 5))); if (!els.length) return;
      if (!(await gg.ask('useUnitAbility', u.owner, { unit: u, ability: 'To Slay the Warmaster', text: 'Una vez por batalla: elige una unidad enemiga CHARACTER enganchada con el portador y tira seis D6; cada 4+ inflige 1 herida mortal a un modelo CHARACTER de esa unidad.' }, () => true))) return;
      const c = els.length === 1 ? els[0] : await gg.ask('selectEnemyUnit', u.owner, { options: els, reason: 'To Slay the Warmaster: elige la unidad CHARACTER' }, () => els[0]); const t = els.includes(c) ? c : els[0]; used = true;
      const rolls = Array.from({ length: 6 }, () => gg.dice.d6()), n = rolls.filter(r => r >= 4).length; await gg.notify(`To Slay the Warmaster: ${t.name} — tiradas ${rolls.join(', ')} → ${n} herida(s) mortal(es).`, u.owner);
      if (n) await A0.mortalWoundsA(gg.ctx(), t, n, false, { charOnly: true }); await gg.flushDestroyed(); }); return { ops: [] }; });
  add(/^orb of the emperor.s aegis$/i, 'VINDICATION TASK FORCE', () => ({ ops: [{ k: 'unit.abil', abil: 'DEEP STRIKE' }] }));   // «Models in the bearer's unit have the Deep Strike ability»
  add(/^fulgus magna$/i, 'LIONS BLADE TASK FORCE', (g, u, en, bm) => { let used = false;   // «Once per battle, at the end of your opponent's turn, if the bearer's unit is not within Engagement Range of any enemy unit, you can remove it from the battlefield and place it into Strategic Reserves»
    g.on('endOfTurn', async (gg, who) => { if (used || who === u.owner || bm.destroyed || u.location !== 'battlefield' || !U.alive(u).includes(bm) || gg.engagedWith(u).length) return;
      if (!(await gg.ask('useUnitAbility', u.owner, { unit: u, ability: 'Fulgus Magna', text: 'Una vez por batalla: retira la unidad del portador del campo y colócala en Reservas estratégicas.' }, () => true))) return; used = true;
      u.location = 'reserves'; U.alive(u).forEach(m => { m.onBattlefield = false; }); await gg.notify(`Fulgus Magna: ${u.name} pasa a Reservas estratégicas.`, u.owner); }); return { ops: [] }; });
  add(/^target optimisation microdrones$/i, 'STARFIRE CADRE', (g, u, en, bm) => { const G0 = require('./geom'); let last = null;   // «Once per turn, in your Shooting phase, when a friendly FIRE WARRIOR, PATHFINDER TEAM or CADRE FIREBLADE unit within 6" of the bearer is selected to shoot, the bearer can use this Enhancement: AP+1 of ranged weapons until end of phase»
    g.on('unitSelectedToShoot', async (gg, su, who) => { if (who !== u.owner || su.owner !== u.owner || last === gg.turn || bm.destroyed || u.location !== 'battlefield' || !U.alive(u).includes(bm) || !(kwHas(su, 'FIRE WARRIOR') || kwHas(su, 'PATHFINDER TEAM') || kwHas(su, 'CADRE FIREBLADE')) || !U.alive(su).some(m => G0.hdist(m, bm) <= 6 + 1e-9)) return;
      if (!(await gg.ask('useUnitAbility', u.owner, { unit: u, ability: 'Target Optimisation Microdrones', text: `${su.name} ha sido elegida para disparar a 6" o menos del portador: hasta el final de la fase, sus armas a distancia mejoran 1 la Penetración de Armadura (una vez por turno).` }, () => true))) return;
      last = gg.turn; mkEff(gg, u.owner, 'Target Optimisation Microdrones', su, [{ k: 'atk.mod', scope: 'ranged', stat: 'ap', n: 1 }], 'phase'); await gg.notify(`Target Optimisation Microdrones: ${su.name} mejora 1 la AP de sus armas a distancia hasta el final de la fase.`, u.owner); }); return { ops: [] }; });
  add(/^duty.s echo$/i, 'STARFIRE CADRE', (g, u, en, bm) => { const G0 = require('./geom');   // «At the end of your Shooting phase, select one friendly FIRE WARRIOR or PATHFINDER TEAM unit within 6" of the bearer: Normal move up to 3" and counts as having performed the Set Overwatch Tactical Manoeuvre this turn»
    g.on('endOfShooting', async (gg, who) => { if (who !== u.owner || bm.destroyed || u.location !== 'battlefield' || !U.alive(u).includes(bm)) return;
      const els = gg.units.filter(x => x.owner === u.owner && x.location === 'battlefield' && U.alive(x).length && (kwHas(x, 'FIRE WARRIOR') || kwHas(x, 'PATHFINDER TEAM')) && U.alive(x).some(m => G0.hdist(m, bm) <= 6 + 1e-9) && !gg.engagedWith(x).length); if (!els.length) return;
      const c = await gg.ask('selectFriendlyUnit', u.owner, { options: els, reason: "Duty's Echo: elige una unidad FIRE WARRIOR o PATHFINDER TEAM a 6\" del portador (movimiento normal de hasta 3\")", optional: true }, () => null); if (!c || !els.includes(c)) return;
      gg.tf(c).setOverwatch = true; await gg.notify(`Duty's Echo: ${c.name} hace un movimiento normal de hasta 3" y cuenta como si hubiera realizado la maniobra Set Overwatch este turno.`, u.owner);
      try { await gg.runMove(c, u.owner, 'normal', { maxFor: () => 3, passMVEnemies: false, after: () => gg.engagedNoAir(c).length ? 'Tras mover, la unidad debe estar sin enganchar' : null }, {}); } catch (x) { /* sin movimiento posible */ } }); return { ops: [] }; });
  add(/^experienced leader$/i, 'KROOT RAIDING PARTY', (g, u, en, bm) => { let foe = null, done = false;   // «At the start of the first battle round, select one enemy unit on the battlefield: each time a KROOT model from your army makes an attack that targets it, if the bearer is on the battlefield, re-roll the Wound roll»
    g.on('startOfRound', async gg => { if (done || gg.round !== 1) return; done = true; const els = gg.units.filter(e => e.owner !== u.owner && e.location === 'battlefield' && U.alive(e).length); if (!els.length) return;
      const c = els.length === 1 ? els[0] : await gg.ask('selectEnemyUnit', u.owner, { options: els, units: els, reason: 'Experienced Leader: elige la unidad enemiga' }, () => els[0]); foe = els.includes(c) ? c : els[0]; await gg.notify(`Experienced Leader: ${foe.name} es la unidad señalada; los KROOT repiten la tirada de herir contra ella mientras el portador esté en el campo.`, u.owner); });
    g.on('startOfBattle', async gg => { for (const f of gg.units.filter(x => x.owner === u.owner && kwHas(x, 'KROOT'))) mkEff(gg, u.owner, 'Experienced Leader', f, [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 'all', cond: { fn: (g2, att, mod, tg) => !!foe && tg === foe && !bm.destroyed && u.location === 'battlefield' && U.alive(u).includes(bm) } }], 'battle'); }); return { ops: [] }; });
  add(/^quill marker$/i, 'KROOT RAIDING PARTY', (g, u, en, bm) => { g.on('startOfCharge', async (gg, who) => { if (who !== u.owner || bm.destroyed || u.location !== 'battlefield' || !U.alive(u).includes(bm)) return; const G0 = require('./geom');
      const els = gg.units.filter(e => e.owner !== u.owner && e.location === 'battlefield' && U.alive(e).length && U.alive(e).some(em => G0.hdist(em, bm) <= 12 + 1e-9)); if (!els.length) return;
      const c = els.length === 1 ? els[0] : await gg.ask('selectEnemyUnit', u.owner, { options: els, units: els, reason: 'Quill Marker: elige la unidad enemiga a 12" del portador' }, () => els[0]); const t = els.includes(c) ? c : els[0];
      await gg.notify(`Quill Marker: ${t.name} queda marcada; las unidades KROOT a 6" de ella pueden incluirla como objetivo de carga aunque no la vean (en este motor la visibilidad no se exige para declarar cargas).`, u.owner); }); return { ops: [] }; });
  add(/^scroll of proclamation$/i, 'RECLAMATION FORCE', (g, u) => { u.flags.rrChargeTgtFn = (gg, cu, targets) => targets.some(t => gg.inObjectiveRange && gg.inObjectiveRange(t)); return { ops: [] }; });   // phase_fight.js: repetición según los objetivos elegidos
  add(/^liberator$/i, 'ARMOURED SPEARTIP', (g, u, en, bm) => { const T0 = require('./terrain'); g.on('endOfCommand', async (gg, who) => { if (who !== u.owner || bm.destroyed) return; const host = u.embarkedIn && kwHas(u.embarkedIn, 'HEAVY TRANSPORT') ? u.embarkedIn : null; const src = host || (u.location === 'battlefield' ? u : null); if (!src) return;
      for (const o of (gg.scenario.objectives || [])) if (o.controller === u.owner && U.alive(src).some(m => T0.inRange(m, o, gg.scenario)) && o.secured !== u.owner) { o.secured = u.owner; await gg.notify(`Liberator: el objetivo ${o.id} sigue bajo tu control hasta que el rival tenga mayor Nivel de Control al final de una fase.`, u.owner); } }); return { ops: [] }; });
  add(/^tip of the spear$/i, 'ARMOURED SPEARTIP', (g, u, en, bm) => { g.on('startOfBattle', async gg => { const tr = u.embarkedIn; if (tr && kwHas(tr, 'TRANSPORT')) { mkEff(gg, u.owner, 'Tip of the Spear', tr, [{ k: 'unit.abil', abil: 'SCOUTS 6"' }], 'battle'); await gg.notify(`Tip of the Spear: ${tr.name} tiene Scouts 6".`, u.owner); } }); return { ops: [] }; });
  add(/^armoured commander$/i, 'ARMOURED SPEARTIP', (g, u, en, bm) => { let turnUsed = null; g.on('startOfMovement', async (gg, who) => { if (who !== u.owner || bm.destroyed || u.location !== 'battlefield' || turnUsed === gg.turn) return;
      const el = gg.units.filter(x => x.owner === u.owner && x.location === 'reserves' && kwHas(x, 'ADEPTUS ASTARTES', 'TRANSPORT') && !x.flags.roundPlus1); if (!el.length) return; if (!(await gg.ask('useUnitAbility', u.owner, { unit: u, ability: 'Armoured Commander', text: 'Una vez por turno: elige un TRANSPORT ADEPTUS ASTARTES en Reservas estratégicas; hasta el final de la fase cuenta la ronda de batalla como una más para ponerlo en el campo.' }, () => true))) return;
      const c = await gg.ask('selectFriendlyUnit', u.owner, { options: el, reason: 'Armoured Commander: elige el TRANSPORT en Reservas estratégicas' }, () => el[0]); const t = el.includes(c) ? c : el[0]; turnUsed = gg.turn; t.flags.roundPlus1 = true; await gg.notify(`Armoured Commander: ${t.name} cuenta la ronda de batalla como ${gg.round + 1} hasta el final de la fase.`, u.owner);
      const fin = async () => { delete t.flags.roundPlus1; }; gg.on('endOfPhase', (function f() { let done = false; return async () => { if (!done) { done = true; await fin(); } }; })()); }); return { ops: [] }; });
  add(/^dedicated gunship$/i, 'ORBITAL ASSAULT FORCE', (g, u, en, bm) => { let used = false; g.on('endOfPhase', async gg => { if (gg.phase !== 'fight' || gg.active === u.owner || used || bm.destroyed || u.location !== 'battlefield' || !U.alive(u).includes(bm) || gg.engagedWith(u).length) return;
      if (!(await gg.ask('useUnitAbility', u.owner, { unit: u, ability: 'Dedicated Gunship', text: 'Una vez por batalla: retira la unidad del portador del campo y colócala en Reservas estratégicas.' }, () => true))) return; used = true;
      u.location = 'reserves'; U.alive(u).forEach(m => { m.onBattlefield = false; }); await gg.notify(`Dedicated Gunship: ${u.name} pasa a Reservas estratégicas.`, u.owner); }); return { ops: [] }; });
  add(/^orbital uplink reliquary$/i, 'ORBITAL ASSAULT FORCE', (g, u) => { g.on('redeploy', async (gg, p) => { if (p !== u.owner || (gg._precog ||= {})[p + ':Orbital Uplink Reliquary']) return; gg._precog[p + ':Orbital Uplink Reliquary'] = true;
      await gg.notify('Orbital Uplink Reliquary: puedes redesplegar hasta 3 unidades ADEPTUS ASTARTES.', p);
      for (let i = 0; i < 3; i++) { const el = gg.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && kwHas(x, 'ADEPTUS ASTARTES') && !x._precogDone && !x.flags.noRedeploy); if (!el.length) break;
        const opts = ['No redesplegar más', ...el.map(x => x.name + ' #' + x.id)]; const c = await gg.ask('chooseAbilityOption', p, { unit: u, ability: 'Orbital Uplink Reliquary', options: opts }, () => 0); const k = typeof c === 'number' ? c : opts.indexOf(c); if (!(k > 0)) break;
        const t = el[k - 1]; t._precogDone = true; const dests = ['Reservas estratégicas', 'Volver a desplegar']; const wh = await gg.ask('chooseAbilityOption', p, { unit: t, ability: 'Orbital Uplink Reliquary (destino)', options: dests }, () => 0); const w = typeof wh === 'number' ? wh : dests.indexOf(wh);
        if (w === 1) { t.location = 'setup'; U.alive(t).forEach(mm => { mm.onBattlefield = false; }); let placed = false; for (let tr = 0; tr < 8 && !placed; tr++) { const plan = await gg.ask('setUpUnit', p, { unit: t, kind: 'deploy' }, () => null); if (!plan) break; const r = gg.validateSetUp(t, plan, { each: mm => (gg.inOwnZone ? gg.inOwnZone(mm, p) : true) ? null : 'Debe estar totalmente dentro de tu zona de despliegue' }); if (r.ok) { t.location = 'battlefield'; placed = true; } else await gg.notify('Despliegue no válido: ' + r.errors.join('; '), p); } if (!placed) t.location = 'reserves'; }
        else { t.location = 'reserves'; U.alive(t).forEach(mm => { mm.onBattlefield = false; }); }
        await gg.notify(`Orbital Uplink Reliquary: ${t.name} ${t.location === 'reserves' ? 'pasa a Reservas estratégicas' : 'se redespliega'}.`, p); } }); return { ops: [] }; });
  add(/^indomitable champion$/i, 'EMPERORS SHIELD', (g, u, en, bm) => { let spent = false, pend = null;
    g.on('modelDestroyed', async (gg, m) => { if (m === bm && !spent) { spent = true; pend = { x: m.x, y: m.y }; } });
    g.on('endOfPhase', async () => { if (!pend) return; const at = pend; pend = null; const r = g.dice.d6(); await g.notify(`Indomitable Champion: ${u.name} tira D6 = ${r}.`, u.owner);
      if (r < 2 || !bm.destroyed) return; const pos = E.returnSlot(g, u, bm) || at; bm.x = pos.x; bm.y = pos.y; bm.destroyed = false; bm.wounds = Math.min(3, bm.prof.W); bm.onBattlefield = true; bm.pendingRemoval = false; if (u.location === 'destroyed') u.location = 'battlefield';
      await g.notify(`Indomitable Champion: el portador vuelve al campo con ${bm.wounds} heridas.`, u.owner); }); return { ops: [] }; });
})();
// ---- Codex Adeptus Custodes (oct-2026) ----
(() => {
  const CK = 'ADEPTUS CUSTODES', own = (g, p) => g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length);
  const add = (re, det, f) => ENH_BESP.push([re, f, det]);
  const wpn = (bm, w) => { bm.weapons = (bm.weapons || []).concat([w]); };
  add(/^bane of abominations$/i, 'GUARDIANS OF THE THRONE', (g, u, en, bm) => ({ ops: [{ k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, cond: { kw: ['CHARACTER', 'MONSTER', 'VEHICLE'] }, onlyModel: bm }] }));
  add(/^emperor's light$/i, 'GUARDIANS OF THE THRONE', (g, u, en, bm) => { wpn(bm, { name: 'Emperor’s Light', range: 'Melee', A: '3', skill: 2, S: '5', AP: -2, D: '2', abilities: ['EXTRA ATTACKS'], melee: true }); return { ops: [] }; });
  add(/^castellan's mark$/i, 'GUARDIANS OF THE THRONE', (g, u) => { let done = false; g.on('redeploy', async (gg, p) => { if (p !== u.owner || done) return; done = true;
    await gg.notify(`Castellan’s Mark: puedes redesplegar hasta 3 unidades ADEPTUS CUSTODES (que no sean la del portador) en Reservas estratégicas, sin importar cuántas haya ya.`, p);
    for (let i = 0; i < 3; i++) { const el = own(gg, p).filter(x => x !== u && U.unitHas(x, CK)); if (!el.length) break; const opts = ['No redesplegar más', ...el.map(x => x.name + ' #' + x.id)];
      const c = await gg.ask('chooseAbilityOption', p, { unit: u, ability: 'Castellan’s Mark', options: opts }, () => 0); const k = typeof c === 'number' ? c : opts.indexOf(c); if (!(k > 0)) break;
      const t = el[k - 1]; t.location = 'reserves'; U.alive(t).forEach(m => { m.onBattlefield = false; }); await gg.notify(`Castellan’s Mark: ${t.name} pasa a Reservas estratégicas.`, p); } }); return { ops: [] }; });
  add(/^castellan[’']s mark$/i, 'SHIELD HOST', (g, u) => { let done = false; g.on('redeploy', async (gg, p) => { if (p !== u.owner || done) return; done = true;   // Shield Host: hasta 2 unidades ADEPTUS CUSTODES (sin ANATHEMA PSYKANA), regular o Reservas (Updates 30-09)
    await gg.notify(`Castellan’s Mark: puedes redesplegar hasta 2 unidades ADEPTUS CUSTODES (excluidas ANATHEMA PSYKANA); cualquiera puede pasar a Reservas estratégicas aunque ya haya otras.`, p);
    const picked = new Set(); for (let i = 0; i < 2; i++) { const el = own(gg, p).filter(x => !picked.has(x) && U.unitHas(x, CK) && !U.unitHas(x, 'ANATHEMA PSYKANA') && x.location === 'battlefield'); if (!el.length) break; const opts = ['No redesplegar más', ...el.map(x => x.name + ' #' + x.id)];
      const c = await gg.ask('chooseAbilityOption', p, { unit: u, ability: 'Castellan’s Mark', options: opts }, () => 0); const k = typeof c === 'number' ? c : opts.indexOf(c); if (!(k > 0)) break;
      const t = el[k - 1]; picked.add(t); t.location = 'reserves'; U.alive(t).forEach(m => { m.onBattlefield = false; }); await gg.notify(`Castellan’s Mark: ${t.name} pasa a Reservas estratégicas.`, p); } }); return { ops: [] }; });
  add(/^eagle's eye$/i, 'GUARDIANS OF THE THRONE', (g, u, en, bm) => { bm.prof.W += 1; bm.wounds += 1; bm.eagleEye = { used: false }; return { ops: [] }; });
  add(/^not a shell wasted$/i, 'AQUILAN SHIELD', () => ({ ops: [{ k: 'wep.A', scope: 'ranged', n: 1 }] }));
  add(/^pareldor.?s caducatrix$/i, 'AQUILAN SHIELD', (g, u, en, bm) => { const eo = g.opbEnh(u, 'Pareldor’s Caducatrix'); g.on('startOfPhase', async gg => { if (!gg.opbAvail(eo.key) || !U.alive(u).length || u.location !== 'battlefield' || !(bm.prof.W > bm.wounds)) return;
    const a = await gg.ask('chooseAbilityOption', u.owner, { unit: u, ability: 'Pareldor’s Caducatrix', options: ['No usar', 'Recuperar D3+3 heridas (una vez por batalla)'] }, () => 0); if (!(a === 1 || typeof a === 'string' && a !== 'No usar')) return; await gg.opbUse(eo);
    const n = gg.dice.expr('D3') + 3, b = bm.wounds; bm.wounds = Math.min(bm.prof.W, bm.wounds + n); await gg.notify(`Pareldor’s Caducatrix: ${u.name} recupera ${bm.wounds - b} heridas (tirada D3+3 = ${n}).`, u.owner); }); return { ops: [] }; });
  add(/^flawless bladework$/i, 'DREAD HOST', (g, u, en, bm) => ({ ops: [{ k: 'atk.abil', scope: 'melee', abil: 'SUSTAINED HITS 1', onlyModel: bm }] }));
  add(/^auric exemplar$/i, 'DREAD HOST', (g, u, en, bm) => ({ ops: [{ k: 'atk.abil', scope: 'melee', abil: 'CLEAVE 1', onlyModel: bm }] }));
  add(/^edge of the blade$/i, 'EMISSARIES IMPERATUS', (g, u, en, bm) => { const cond = { fn: (gg, a) => !!(gg.tf(a) && gg.tf(a).charged) }; return { ops: [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1, onlyModel: bm, cond }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 1, onlyModel: bm, cond }] }; });
  add(/^auriferous orb$/i, 'EMISSARIES IMPERATUS', (g, u, en, bm) => { wpn(bm, { name: 'Auriferous Orb', range: 12, A: '3', skill: 2, S: '1', AP: 0, D: '1', abilities: ['ANTI-NON-MONSTER/VEHICLE 2+', 'BLINDING LIGHT', 'DEVASTATING WOUNDS'], melee: false });
    g.on('afterShooting', async (gg, su) => { if (su !== u || !U.alive(u).length) return; const hw = su.flags.hitWeps; const tg = [...(su.flags.hitUnits || [])].filter(t => t.owner !== u.owner && U.alive(t).length && hw && hw.get(t) && [...hw.get(t)].includes('Auriferous Orb')); if (!tg.length) return;
      const t = tg.length === 1 ? tg[0] : await gg.ask('selectEnemyUnit', u.owner, { units: tg, reason: 'Blinding Light' }, () => tg[0]); const tt = tg.includes(t) ? t : tg[0]; mkEff(gg, u.owner, 'Blinding Light', tt, [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: -1 }], 'nextCommand'); await gg.notify(`Blinding Light: ${tt.name} tiene −1 a impactar hasta el inicio de tu próximo turno.`, u.owner); }); return { ops: [] }; });
  add(/^from the hall of armouries$/i, "EMPEROR’S CHOSEN", (g, u, en, bm) => ({ ops: [{ k: 'atk.abil', scope: 'melee', abil: 'DEVASTATING WOUNDS', onlyModel: bm }] }));
  add(/^radiant mantle$/i, "EMPEROR’S CHOSEN", () => ({ ops: [{ k: 'def.mod', stat: 'to hit', n: -1 }] }));
  add(/^unstoppable destroyer$/i, 'SHADOWKEEPERS', () => ({ ops: [{ k: 'unit.pileDist', n: 4 }, { k: 'unit.consolDist', n: 4 }] }));
  add(/^genalchemic warding$/i, 'SHADOWKEEPERS', (g, u, en, bm) => ({ ops: [{ k: 'unit.fnp', x: 5, vs: 'all', models: [bm] }] }));
  add(/^sally forth$/i, 'SOLAR WATCH', (g, u) => { g.on('startOfCharge', async (gg, p) => { if (p !== u.owner || !U.alive(u).length || u.location !== 'battlefield') return;
      const el = own(gg, p).filter(x => x !== u && U.unitHas(x, CK) && U.unitHas(x, 'INFANTRY') && U.alive(x).some(m => U.alive(u).some(b => G.hdist(m, b) <= 6 + 1e-9))); if (!el.length) return;
      const opts = ['No usar', ...el.map(x => x.name + ' #' + x.id)]; const c = await gg.ask('chooseAbilityOption', p, { unit: u, ability: 'Sally Forth', options: opts }, () => 0); const k = typeof c === 'number' ? c : opts.indexOf(c); if (!(k > 0)) return;
      mkEff(gg, p, 'Sally Forth', el[k - 1], [{ k: 'unit.elig', do: 'declare a charge', after: 'advanced' }], 'turn'); await gg.notify(`Sally Forth: el avance de ${el[k - 1].name} no le impide declarar una carga este turno.`, p); }); return { ops: [] }; });
  add(/^auric eagle$/i, 'SOLAR WATCH', () => ({ ops: [{ k: 'unit.advRollBonus', n: 1 }, { k: 'unit.chargeMod', n: 1 }] }));
  add(/^arae-shrike$/i, 'HONOURED COMPANIONS', () => ({ ops: [{ k: 'unit.noEnemySetup', n: 12 }] }));
  add(/^celeritous sentries$/i, 'HONOURED COMPANIONS', (g, u) => { stratRule(g, u, { names: ['HEROIC INTERVENTION'], per: 'phase', delta: 1, repeat: true, label: 'Celeritous Sentries' }); return { ops: [] }; });
  add(/^memento moritoi$/i, 'MIGHT OF THE MORITOI', (g, u, en, bm) => ({ ops: [{ k: 'wep.A', scope: 'melee', n: 1, onlyModel: bm }, { k: 'atk.mod', scope: 'melee', stat: 's', n: 1, onlyModel: bm }, { k: 'atk.mod', scope: 'melee', stat: 'd', n: 1, onlyModel: bm }] }));
  add(/^augury uplink$/i, 'MIGHT OF THE MORITOI', (g, u, en, bm) => ({ ops: [{ k: 'unit.fnp', x: 5, vs: 'all', models: [bm] }] }));
  add(/^shroud of the hidden blade$/i, 'AURIC CHAMPIONS', (g, u, en, bm) => { for (const k of ['STEALTH', 'LONE OPERATIVE']) if (!(bm.keywords || []).includes(k)) bm.keywords.push(k); return { ops: [] }; });
  add(/^inspirational exemplar$/i, 'AURIC CHAMPIONS', (g, u) => { const used = {}; g.on('startOfPhase', async gg => { const p = u.owner; if (used[gg.round] || !U.alive(u).length || u.location !== 'battlefield') return;
      const c = own(gg, p).filter(x => x.battleShocked && U.unitHas(x, CK) && U.alive(x).some(m => U.alive(u).some(b => G.hdist(m, b) <= 9 + 1e-9))); if (!c.length) return;
      const opts = ['No usar', ...c.map(x => x.name + ' #' + x.id)]; const a = await gg.ask('chooseAbilityOption', p, { unit: u, ability: 'Inspirational Exemplar', options: opts }, () => 0); const k = typeof a === 'number' ? a : opts.indexOf(a); if (!(k > 0)) return;
      used[gg.round] = true; c[k - 1].battleShocked = false; await gg.notify(`Inspirational Exemplar: ${c[k - 1].name} deja de estar en battle-shock.`, p); }); return { ops: [] }; });
  add(/^lightning descent$/i, 'LIONS OF THE EMPEROR', (g, u) => { u.flags.ingressRound1 = true; return { ops: [] }; });
  add(/^leonine ferocity$/i, 'LIONS OF THE EMPEROR', (g, u) => { stratRule(g, u, { names: ['RAPID INGRESS'], per: 'phase', delta: 1, repeat: true, label: 'Leonine Ferocity' }); return { ops: [] }; });
  add(/^anti-gravitic mobility$/i, 'GRAV-ASSAULT FORCE', () => ({ ops: [{ k: 'unit.elig', do: 'shoot', after: 'fellback' }] }));
  add(/^combat deployment$/i, 'GRAV-ASSAULT FORCE', (g, u) => { g.on('unitSelectedToDisembark', async (gg, du, p) => { if (du.embarkedIn !== u || p !== u.owner || !U.unitHas(du, CK)) return; mkEff(gg, p, 'Combat Deployment', du, [{ k: 'unit.rrCharge' }, { k: 'unit.flag', flag: 'noSnapTarget', val: true }], 'turn'); await gg.notify(`Combat Deployment: ${du.name} puede repetir tiradas de carga y no puede ser objetivo de snap shooting este turno.`, p); }); return { ops: [] }; });
  add(/^oblivion knight$/i, 'NULL MAIDEN VIGIL', (g, u, en, bm) => ({ ops: [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1, onlyModel: bm }, { k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, cond: { tgtPsyOrShocked: true }, onlyModel: bm }] }));
  add(/^huntress.? eye$/i, 'NULL MAIDEN VIGIL', (g, u) => { g.on('startOfMovement', async (gg, p) => { if (p !== u.owner || !U.alive(u).length || u.location !== 'battlefield') return;
      const T = require('./terrain'), env = gg.env && gg.env(); const c = gg.enemies(p).filter(e => U.alive(e).length && U.alive(e).some(m => U.alive(u).some(b => G.hdist(m, b) <= 12 + 1e-9 && (!env || T.visible(b, m, env))))); if (!c.length) return;
      const opts = ['No usar', ...c.map(x => x.name + ' #' + x.id)]; const a = await gg.ask('chooseAbilityOption', p, { unit: u, ability: 'Huntress’ Eye', options: opts }, () => 0); const k = typeof a === 'number' ? a : opts.indexOf(a); if (!(k > 0)) return;
      const t = c[k - 1]; const r = U.battleShockRoll(t, gg.dice, -1); if (!r.success) await gg.trigger('battleShockFailed', t); await gg.notify(`Huntress’ Eye: ${t.name} hace battle-shock con −1: ${r.roll} → ${r.success ? 'superado' : 'fallado'}.`, t.owner); }); return { ops: [] }; });
  // Superior Creation = misma mecánica que Surly as a Squiggoth (3 heridas, 2+, una vez por batalla)
  const sur = ENH_BESP.find(e => e[2] === 'BRUTE BOSSES' && e[0].test('surly as a squiggoth'))[1];
  add(/^superior creation$/i, 'AURIC CHAMPIONS', (g, u, en, bm) => sur(g, u, en, bm));
})();
// ---- Imperial Agents 11e (Faction Pack v1.3) ----
(() => {
  const add = (re, det, f) => ENH_BESP.push([re, f, det]);
  const AG = 'AGENTS OF THE IMPERIUM';
  const pick3 = async (g, u, label, kw, apply, exclKw) => { const p = u.owner; const done = new Set();
    for (let i = 0; i < 3; i++) { const el = g.units.filter(x => x.owner === p && U.alive(x).length && !done.has(x) && U.unitHas(x, kw[0]) && (!kw[1] || U.unitHas(x, kw[1])) && !(exclKw && U.unitHas(x, exclKw)) && (x.location === 'setup' || x.location === 'battlefield' || x.location === 'reserves')); if (!el.length) break;
      const opts = ['No elegir más', ...el.map(x => x.name + ' #' + x.id)]; const c = await g.ask('chooseAbilityOption', p, { unit: u, ability: label, options: opts }, () => 0); const k = typeof c === 'number' ? c : opts.indexOf(c); if (!(k > 0)) break;
      const t = el[k - 1]; done.add(t); apply(t); await g.notify(`${label}: ${t.name} obtiene la habilidad.`, p); } };
  add(/^amulet of auto-chastisement$/i, 'ALIEN HUNTERS', (g, u) => { g.on('startOfPhase', async (gg, ph) => { if (gg.phase !== 'shooting' || gg.active === u.owner || !U.alive(u).length || u.location !== 'battlefield') return;
      const T = require('./terrain'), env = gg.env && gg.env(); const c = gg.units.filter(e => e.owner !== u.owner && e.location === 'battlefield' && U.alive(e).length && U.unitHas(e, 'VEHICLE') && !U.unitHas(e, 'TITANIC') && U.alive(e).some(m => U.alive(u).some(b => G.hdist(m, b) <= 12 + 1e-9 && (!env || T.visible(b, m, env))))); if (!c.length) return;
      const opts = ['No usar', ...c.map(x => x.name + ' #' + x.id)]; const a = await gg.ask('chooseAbilityOption', u.owner, { unit: u, ability: 'Amulet of Auto-Chastisement', options: opts }, () => 0); const k = typeof a === 'number' ? a : opts.indexOf(a); if (!(k > 0)) return;
      const t = c[k - 1], r = U.leadershipRoll(t, gg.dice);
      if (r.success) { mkEff(gg, t.owner, 'Amulet of Auto-Chastisement', t, [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: -1 }], 'phase'); await gg.notify(`Amulet of Auto-Chastisement: ${t.name} supera el test de Liderazgo (${r.roll}); −1 a impactar hasta el final de la fase.`, u.owner); }
      else { gg.tf(t).noShoot = true; await gg.notify(`Amulet of Auto-Chastisement: ${t.name} falla el test de Liderazgo (${r.roll}); no puede disparar esta fase.`, u.owner); } }); return { ops: [] }; });
  add(/^beacon angelis$/i, 'ALIEN HUNTERS', (g, u) => { stratRule(g, u, { names: ['RAPID INGRESS'], per: 'none', delta: 99, label: 'Beacon Angelis' }); return { ops: [{ k: 'unit.abil', abil: 'DEEP STRIKE' }] }; });
  add(/^blackweave shroud$/i, 'ALIEN HUNTERS', (g, u, en, bm) => ({ ops: [{ k: 'unit.fnp', x: 4, vs: 'all', models: [bm] }] }));
  add(/^universal anathema$/i, 'ALIEN HUNTERS', (g, u, en, bm) => ({ ops: [{ k: 'atk.abil', scope: 'melee', abil: 'ANTI-INFANTRY 2+', onlyModel: bm }, { k: 'atk.abil', scope: 'melee', abil: 'ANTI-MONSTER 4+', onlyModel: bm }] }));
  add(/^daemon slayer$/i, 'DAEMON HUNTERS', (g, u, en, bm) => ({ ops: [{ k: 'wep.A', scope: 'melee', n: 1, onlyModel: bm }, { k: 'atk.abil', scope: 'melee', abil: 'ANTI-DAEMON 3+', onlyModel: bm }] }));
  add(/^formidable resolve$/i, 'DAEMON HUNTERS', (g, u, en, bm) => { bm.prof.Ld = Math.max(2, bm.prof.Ld - 1); bm.prof.W += 1; bm.wounds += 1; let used = false;
    g.on('startOfPhase', async gg => { if (used || !U.alive(u).length || u.location !== 'battlefield') return; const c = gg.units.filter(x => x.owner === u.owner && x.battleShocked && U.alive(x).length && U.alive(x).some(m => U.alive(u).some(b => G.hdist(m, b) <= 12 + 1e-9))); if (!c.length) return;
      const opts = ['No usar', ...c.map(x => x.name + ' #' + x.id)]; const a = await gg.ask('chooseAbilityOption', u.owner, { unit: u, ability: 'Formidable Resolve', options: opts }, () => 0); const k = typeof a === 'number' ? a : opts.indexOf(a); if (!(k > 0)) return;
      used = true; c[k - 1].battleShocked = false; await gg.notify(`Formidable Resolve: ${c[k - 1].name} deja de estar en battle-shock.`, u.owner); }); return { ops: [] }; });
  add(/^gift of the prescient$/i, 'DAEMON HUNTERS', (g, u) => { stratRule(g, u, { names: ['RAPID INGRESS'], per: 'battle', delta: 99, kw: 'GREY KNIGHTS TERMINATOR SQUAD', other: true, label: 'Gift of the Prescient', onUse: t => { t.flags.ingressMinDist = 6; } }); return { ops: [] }; });
  add(/^grimoire of true names/i, 'DAEMON HUNTERS', (g, u) => { const A = require('./unitabil').auraSync; if (!A) return { ops: [] };
    A(g, u, { side: 'enemy', range: 9, name: 'Grimoire of True Names', skipSelf: false, ops: [{ k: 'unit.stat', stat: 'Ld', n: 1 }] });
    A(g, u, { side: 'enemy', range: 9, name: 'Grimoire of True Names (DAEMON)', skipSelf: false, cond: (gg, f) => U.unitHas(f, 'DAEMON'), ops: [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: -1 }, { k: 'atk.mod', scope: 'all', stat: 'to wound', n: -1 }] }); return { ops: [] }; });
  add(/^ignis judicium$/i, 'PURGATION FORCE', (g, u, en, bm) => ({ ops: ['DEVASTATING WOUNDS', 'MELTA 1', 'PRECISION'].map(a => ({ k: 'atk.abil', scope: 'ranged', abil: a, onlyModel: bm })) }));
  add(/^no escape/i, 'PURGATION FORCE', (g, u) => { u.flags.transfixingGaze = 'No Escape'; return { ops: [] }; });
  add(/^liber heresius$/i, 'PURGATION FORCE', (g, u) => { let done = false; g.on('redeploy', async (gg, p) => { if (p !== u.owner || done) return; done = true;
      await gg.notify(`Liber Heresius: puedes redesplegar hasta 3 unidades AGENTS OF THE IMPERIUM (también en Reservas estratégicas, sin importar cuántas haya).`, p);
      for (let i = 0; i < 3; i++) { const el = gg.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && U.unitHas(x, AG)); if (!el.length) break; const opts = ['No redesplegar más', ...el.map(x => x.name + ' #' + x.id)];
        const c = await gg.ask('chooseAbilityOption', p, { unit: u, ability: 'Liber Heresius', options: opts }, () => 0); const k = typeof c === 'number' ? c : opts.indexOf(c); if (!(k > 0)) break;
        const t = el[k - 1]; t.location = 'reserves'; U.alive(t).forEach(m => { m.onBattlefield = false; }); await gg.notify(`Liber Heresius: ${t.name} pasa a Reservas estratégicas.`, p); } }); return { ops: [] }; });
  add(/^micromelta rounds$/i, 'VEILED BLADE ELIMINATION FORCE', (g, u, en, bm) => ({ ops: [{ k: 'atk.abil', scope: 'ranged', abil: 'ANTI-MONSTER 4+', onlyModel: bm, cond: { wName: 'exitus rifle' } }, { k: 'atk.abil', scope: 'ranged', abil: 'ANTI-VEHICLE 4+', onlyModel: bm, cond: { wName: 'exitus rifle' } }] }));
  add(/^esoteric explosives$/i, 'VEILED BLADE ELIMINATION FORCE', (g, u) => { u.flags.explosivesOn = 3; return { ops: [] }; });
  add(/^intraneural biotech$/i, 'VEILED BLADE ELIMINATION FORCE', (g, u) => { stratRule(g, u, { names: ['HEROIC INTERVENTION'], per: 'none', delta: -1, repeat: true, label: 'Intraneural Biotech' }); return { ops: [] }; });
  add(/^decoy targets$/i, 'VEILED BLADE ELIMINATION FORCE', (g, u) => { let n = 0; g.on('startOfPhase', async gg => { if (gg.phase !== 'movement' || gg.active !== u.owner || n >= 2 || !U.alive(u).length || u.location !== 'battlefield' || u.flags.decoyRound === gg.round) return;
      const c = gg.units.filter(x => x.owner === u.owner && x.location === 'battlefield' && U.alive(x).length && U.unitHas(x, 'INFANTRY') && !gg.engaged(x)).flatMap(x => U.alive(x).filter(m => !(u.models || []).includes(m) && m.wounds < m.prof.W));
      if (!c.length) return; const opts = ['No usar', ...c.map(m => m.unit.name + ' #' + m.unit.id + ' (' + m.wounds + '/' + m.prof.W + ' heridas)')]; const a = await gg.ask('chooseAbilityOption', u.owner, { unit: u, ability: 'Decoy Targets', options: opts }, () => 0); const k = typeof a === 'number' ? a : opts.indexOf(a); if (!(k > 0)) return;
      const m = c[k - 1]; n++; u.flags.decoyRound = gg.round; m.wounds = m.prof.W; await gg.notify(`Decoy Targets: el modelo de ${m.unit.name} se destruye y se vuelve a colocar donde estaba, con todas sus heridas (${n}/2 usos).`, u.owner); }); return { ops: [] }; });
  add(/^digital weapons$/i, 'IMPERIALIS FLEET', (g, u) => { g.on('unitSelectedToFight', async (gg, su, who) => { if (su !== u || who !== u.owner || !U.alive(u).length) return; const eng = gg.engagedWith(u); if (!eng.length) return;
      const rolls = gg.dice.rollN(3); await gg.notify(`Digital Weapons: tirada ${rolls.join(', ')}; ${rolls.filter(r => r >= 4).length} acierto(s) (4+).`, u.owner);
      for (const r of rolls) { if (r < 4) continue; const cand = eng.filter(e => U.alive(e).length); if (!cand.length) break; const t = cand.length === 1 ? cand[0] : await gg.ask('selectEnemyUnit', u.owner, { units: cand, reason: 'Digital Weapons' }, () => cand[0]);
        require('./attack').mortalWounds(gg.ctx(), cand.includes(t) ? t : cand[0], 1); await gg.flushDestroyed(); } }); return { ops: [] }; });
  add(/^clandestine operation$/i, 'IMPERIALIS FLEET', (g, u) => { g.on('declareFormations', async gg => { await pick3(gg, u, 'Clandestine Operation', [AG, 'INFANTRY'], t => mkEff(gg, u.owner, 'Clandestine Operation', t, [{ k: 'unit.abil', abil: 'INFILTRATORS' }], 'battle'), 'GREY KNIGHTS TERMINATOR SQUAD'); }); return { ops: [] }; });
  add(/^combat landers$/i, 'IMPERIALIS FLEET', (g, u) => { g.on('declareFormations', async gg => { await pick3(gg, u, 'Combat Landers', ['VOIDFARERS'], t => mkEff(gg, u.owner, 'Combat Landers', t, [{ k: 'unit.abil', abil: 'DEEP STRIKE' }], 'battle')); }); return { ops: [] }; });
  add(/^fleetmaster$/i, 'IMPERIALIS FLEET', (g, u) => { stratRule(g, u, { names: ['VIOLENT ACQUISITION', 'MASTERS OF THE VOID', 'CLOSE-QUARTERS BARRAGE'], per: 'round', delta: 99, label: 'Fleetmaster' }); return { ops: [] }; });
})();

// ---- Codex Adeptus Custodes (oct-2026): reglas de destacamento ----
{
  const CK = 'ADEPTUS CUSTODES', isC = u => kwHas(u, CK), notMV = u => !kwHas(u, 'MONSTER') && !kwHas(u, 'VEHICLE');
  RULES[norm('Guardians of the Throne')] = { install(game, p) {
    game.on('unitSelectedToFight', async (g, u, who) => { if (u.owner !== p || !isC(u) || !U.alive(u).length) return;
      const opts = ['SUSTAINED HITS 1', 'LETHAL HITS'], c = await g.ask('chooseAbilityOption', p, { unit: u, ability: 'Martial Mastery', options: opts }, () => opts[0]), a = opts.includes(c) ? c : (typeof c === 'number' ? opts[c] : null) || opts[0];
      mkEff(g, p, 'Martial Mastery', u, [{ k: 'atk.abil', scope: 'melee', abil: a }], 'phase'); await g.notify(`Martial Mastery: los ataques cuerpo a cuerpo de ${u.name} tienen [${a}] hasta el final de la fase.`, p); }); } };
  const gilded = (nm, scope) => battleEff(nm, u => isC(u) && notMV(u), [{ k: 'def.mod', stat: 'to wound', n: -1, cond: 'S>T', scope, objRange: true }]);
  RULES[norm('Aquilan Shield')] = gilded('Gilded Guardians', 'ranged');
  RULES[norm('Shadowkeepers')] = gilded('Wardens of the Dark Cells', 'melee');
  RULES[norm('Dread Host')] = battleEff('Instruments of the Emperor’s Wrath', isC, [{ k: 'unit.rrCharge' }]);
  RULES[norm('Emissaries Imperatus')] = battleEff('Heralds of the Throne', isC, [{ k: 'unit.abil', abil: 'FIGHTS FIRST' }]);
  RULES[norm('Solar Watch')] = battleEff('Talon Sortie', isC, [{ k: 'unit.elig', do: 'declare a charge', after: 'fellback' }]);
  RULES[norm('Grav-Assault Force')] = battleEff('Flare Shields', u => [...U.unitKeywords(u)].some(k => /GRAV-/.test(k)), [{ k: 'unit.inv', x: 4, ranged: true }]);
  RULES[norm('Honoured Companions')] = battleEff('Companion’s Watch', u => kwHas(u, 'TRUSTED SENTINEL'), [{ k: 'atk.rr', what: 'wound', v: 1, scope: 'all', cond: { fn: (g, a) => !!(g.inObjectiveRange && g.inObjectiveRange(a)) } }]);
  RULES[norm('Ironstorm Spearhead')] = { install(game, p) {   // Ironstorm Auto-targeters: ADEPTUS ASTARTES VEHICLE (excl. WALKER): re-roll one hit roll y one wound roll
    game.on('unitSelectedToShoot', async (g, u, who) => { if (who !== p || u.owner !== p || !kwHas(u, 'ADEPTUS ASTARTES') || !kwHas(u, 'VEHICLE') || kwHas(u, 'WALKER') || !U.alive(u).length) return; u.flags.freeRr = { hit: 1, wound: 1 }; await g.notify(`Ironstorm Auto-targeters: ${u.name} puede repetir una tirada de impacto y una de herida.`, p); });
    game.on('afterShooting', async (g, su) => { if (su.owner === p && su.flags.freeRr && su.flags.freeRr.hit === 1 && !su.flags.freeRr.dmg) su.flags.freeRr = null; }); } };
  RULES[norm('Emperor’s Chosen')] = { install(game, p) {
    const set = async (g, u, who) => { if (who !== p || u.owner !== p || !isC(u) || !U.alive(u).length) return; u.flags.freeRr = { hit: 1, wound: 1 }; await g.notify(`Magna Imperator: ${u.name} puede repetir una tirada de impacto y una de herida en cada ataque este fase.`, p); };
    game.on('unitSelectedToShoot', set); game.on('unitSelectedToFight', set);
    game.on('afterShooting', async (g, su) => { if (su.owner === p) su.flags.freeRr = null; }); game.on('afterFight', async (g, su) => { if (su.owner === p) su.flags.freeRr = null; }); } };
  RULES[norm('Might of the Moritoi')] = { install(game, p) {
    const isD = u => isC(u) && kwHas(u, 'DREADNOUGHT'), cur = new Map();
    const refresh = g => { for (const u of g.units.filter(x => x.owner === p && isD(x))) { const st = U.strengthState(u), alive = U.alive(u).length && u.location === 'battlefield', key = !alive ? '' : st.belowHalf ? 'half' : st.belowStart ? 'below' : 'full'; const c = cur.get(u);
        if (c && c.key === key) continue; if (c) { c.eff.undo.slice().reverse().forEach(f => f()); c.eff.ended = true; g.activeEffects = (g.activeEffects || []).filter(e => e !== c.eff); cur.delete(u); } if (!key) continue;
        const ops = key === 'full' ? [{ k: 'unit.stat', stat: 'OC', n: 2 }] : key === 'below' ? [{ k: 'atk.rr', what: 'hit', v: 1, scope: 'all' }] : [{ k: 'atk.rr', what: 'hit', v: 1, scope: 'all' }, { k: 'atk.rr', what: 'wound', v: 1, scope: 'all' }];
        cur.set(u, { key, eff: mkEff(g, p, 'Moritoi Ancients', u, ops, 'battle') }); } };
    for (const ev of ['startOfBattle', 'startOfRound', 'startOfCommand', 'startOfMovement', 'startOfShooting', 'startOfCharge', 'startOfFight', 'endOfPhase', 'modelDestroyed', 'unitDestroyed']) game.on(ev, async g => refresh(g)); } };
  RULES[norm('Lions of the Emperor')] = { install(game, p) {
    game.on('endOfFight', async (g, who) => { if (who === p) return; const el = g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && isC(x) && kwHas(x, 'TERMINATOR') && !g.engaged(x)); if (!el.length) return;
      const opts = ['No usar', ...el.map(x => x.name + ' #' + x.id)], c = await g.ask('chooseAbilityOption', p, { ability: 'On Gilded Wings', options: opts }, () => 0), k = typeof c === 'number' ? c : opts.indexOf(c); if (!(k > 0)) return;
      const t = el[k - 1]; t.location = 'reserves'; U.alive(t).forEach(m => { m.onBattlefield = false; }); await g.notify(`On Gilded Wings: ${t.name} pasa a Reservas estratégicas.`, p); }); } };
}
// ---- Leagues of Votann: Délve Assault Shift (Enhancements; Updates 14-10 para Dêlvewerke Navigator) ----
(() => {
  const add = (re, det, f) => ENH_BESP.push([re, f, det]); const DET = norm('Délve Assault Shift'); const G9 = require('./geom'); const T9 = require('./terrain');
  const alive = (g, x) => x.location === 'battlefield' && U.alive(x).length;
  // Dêlvewerke Navigator: Reinforcements step; elige CTHONIAN BESERKS visible y gasta YP; vuelve 1 modelo (+1 por cada 2 YP).
  add(/^d.lvew?erke navigator$/i, DET, (g, u) => { g.on('startOfMovement', async (gg, who) => { if (who !== u.owner || !alive(gg, u)) return; const pl = gg.players[u.owner]; pl.res = pl.res || {}; const env = gg.env();
    const cands = gg.units.filter(f => f.owner === u.owner && alive(gg, f) && U.unitKeywords(f).has('CTHONIAN BESERKS') && f.models.some(m => m.destroyed && !U.modelKw(m).includes('CHARACTER')) && U.alive(u).some(bm => T9.unitVisible(bm, f, env))); if (!cands.length) return;
    if (!(await gg.ask('useUnitAbility', u.owner, { unit: u, ability: 'Dêlvewerke Navigator', text: 'Selecciona una unidad CTHONIAN BESERKS visible, gasta YP y devuelve un modelo destruido (+1 por cada 2 YP gastados).' }, () => false))) return;
    const c0 = cands.length === 1 ? cands[0] : await gg.ask('selectFriendlyUnit', u.owner, { units: cands, reason: 'Dêlvewerke Navigator' }, () => cands[0]); const t = cands.includes(c0) ? c0 : cands[0];
    const dead = t.models.filter(m => m.destroyed && !U.modelKw(m).includes('CHARACTER')); const maxYp = Math.min(pl.res.YP || 0, 2 * (dead.length - 1)); const opts = []; for (let n = 0; n <= maxYp; n += 2) opts.push(n + ' YP');
    const c = opts.length > 1 ? await gg.ask('chooseAbilityOption', u.owner, { unit: u, ability: 'Dêlvewerke Navigator', options: opts }, () => 0) : 0; const k = typeof c === 'number' ? c : Math.max(0, opts.indexOf(c)); const spent = k * 2; pl.res.YP = (pl.res.YP || 0) - spent;
    const n = 1 + Math.floor(spent / 2); let back = 0; for (const m of dead) { if (back >= n) break; const pos = E.returnSlot(gg, t, m); if (!pos) break; m.x = pos.x; m.y = pos.y; m.destroyed = false; m.wounds = m.prof.W; m.onBattlefield = true; m.pendingRemoval = false; back++; }
    await gg.notify(`Dêlvewerke Navigator: ${t.name} recupera ${back} modelo(s) (${spent} YP gastados; quedan ${pl.res.YP}).`, u.owner); }); return { ops: [] }; });
  // Multiwave System Jammer: una vez por batalla, fase de Movimiento; una unidad CTHONIAN en Reservas cuenta la ronda como una más.
  add(/^multiwave system jammer$/i, DET, (g, u) => { let used = false, sel = null, prev = false; g.on('startOfMovement', async (gg, who) => { if (used || who !== u.owner || !alive(gg, u)) return;
    const cands = gg.units.filter(f => f.owner === u.owner && f.location === 'reserves' && U.alive(f).length && U.unitKeywords(f).has('CTHONIAN') && !f.flags.roundPlus1); if (!cands.length) return;
    if (!(await gg.ask('useOncePerBattle', u.owner, { unit: u, ability: 'Multiwave System Jammer', text: 'Una unidad CTHONIAN en Reservas cuenta la ronda de batalla como una más para colocarse (hasta el final de la fase).' }, () => false))) return; used = true;
    const c0 = cands.length === 1 ? cands[0] : await gg.ask('selectFriendlyUnit', u.owner, { units: cands, reason: 'Multiwave System Jammer' }, () => cands[0]); const t = cands.includes(c0) ? c0 : cands[0]; sel = t; prev = !!t.flags.roundPlus1; t.flags.roundPlus1 = true; await gg.notify(`Multiwave System Jammer: para colocar a ${t.name} la ronda cuenta como una más.`, u.owner); });
    g.on('endOfMovement', async () => { if (sel) { if (!prev) delete sel.flags.roundPlus1; sel = null; } }); return { ops: [] }; });
  // Quake Supervisor: Lone Operative con ARTILLERY cercana; +1 a impactar de esas ARTILLERY contra enemigos visibles para el portador.
  add(/^quake supervisor$/i, DET, (g, u, en, bm) => { const near = (a, d) => alive(g, a) && U.alive(a).some(am => U.alive(u).some(um => G9.hdist(um, am) <= d + 1e-9)); const isArt = a => a !== u && a.owner === u.owner && U.unitKeywords(a).has('LEAGUES OF VOTANN') && U.unitKeywords(a).has('ARTILLERY');
    const refresh = () => { const inR = alive(g, u) && g.units.some(a => isArt(a) && near(a, 3)); for (const m of u.models) { const has = U.modelKw(m).includes('LONE OPERATIVE'); if (inR && !has) { m.keywords.push('LONE OPERATIVE'); m._loneAura = true; } else if (!inR && m._loneAura) { m.keywords = m.keywords.filter(k => k !== 'LONE OPERATIVE'); m._loneAura = false; } } };
    for (const ev of ['startOfBattle', 'startOfMovement', 'unitMoved', 'startOfShooting', 'startOfCharge', 'startOfFight', 'endOfPhase']) g.on(ev, async () => { refresh(); }); refresh();
    return { ops: [{ k: 'atk.mod', scope: 'ranged', stat: 'to hit', n: 1, cond: { fn: (gg, att, model, tgt) => isArt(att) && near(att, 3) && !!tgt && U.alive(u).some(um => T9.unitVisible(um, tgt, gg.env())) } }] }; });
  // Piledriver: al ser seleccionada para luchar, gasta hasta 2 YP; suma esos YP al Daño de las armas cuerpo a cuerpo del portador hasta el final de la fase.
  add(/^piledriver$/i, DET, (g, u, en, bm) => { g.on('unitSelectedToFight', async (gg, fu, who) => { if (fu !== u || !alive(gg, u)) return; const pl = gg.players[u.owner]; pl.res = pl.res || {}; const max = Math.min(2, pl.res.YP || 0); if (max < 1) return;
    const opts = ['No usar']; for (let n = 1; n <= max; n++) opts.push(n + ' YP'); const c = await gg.ask('chooseAbilityOption', u.owner, { unit: u, ability: 'Piledriver', options: opts }, () => 0); const k = typeof c === 'number' ? c : opts.indexOf(c); if (!(k > 0)) return;
    pl.res.YP -= k; mkEff(gg, u.owner, 'Piledriver', u, [{ k: 'atk.mod', scope: 'melee', stat: 'd', n: k, onlyModel: bm }], 'phase'); await gg.notify(`Piledriver: ${u.name} gasta ${k} YP; las armas cuerpo a cuerpo del portador suman +${k} al Daño hasta el final de la fase.`, u.owner); }); return { ops: [] }; });
  // ---- Traitoris Lance (Chaos Knights; Wahapedia 11e literal) ----
  { const TL = norm('Traitoris Lance'); const T = require('./terrain');
    // Veil of Medrengard: 4+ invulnerable contra ataques a distancia y 5+ contra cuerpo a cuerpo
    add(/^veil of medrengard$/i, TL, () => ({ ops: [{ k: 'unit.inv', x: 5 }, { k: 'unit.inv', x: 4, ranged: true }] }));
    // Nightmare's Master: al inicio de la fase de Lucha, cada unidad enemiga en Engagement Range del portador hace un test de Battle-shock
    add(/^nightmare's master$/i, TL, (g, u) => { g.on('startOfFight', async gg => { if (!alive(gg, u)) return; for (const x of gg.engagedWith(u).filter(y => y.owner !== u.owner && U.alive(y).length)) {
      const roll = gg.dice.twoD6(); const ok = U.alive(x).map(m => m.prof.Ld).filter(l => l != null).some(l => roll >= l); if (!ok) { x.battleShocked = true; await gg.trigger('battleShockFailed', x); }
      await gg.notify(`Nightmare’s Master: ${x.name} (en Engagement Range de ${u.name}) hace un test de Battle-shock ${roll} → ${ok ? 'superado' : 'fallado'}.`, u.owner); } }); return { ops: [] }; });
    // Tyrant's Shadow: al final de tu fase de Mando, elige un objetivo bajo tu control al alcance del portador; sigue bajo tu control hasta que el Nivel de Control del rival sea mayor al final de una fase (o.secured)
    // y, mientras tanto, tiene Deathly Terror como si fuese un modelo CHAOS KNIGHTS (o.dreadMarker; la aura se aplica en armyrules/Harbingers)
    add(/^tyrant's shadow$/i, TL, (g, u) => { g.on('endOfCommand', async (gg, who) => { if (who !== u.owner || !alive(gg, u)) return;
      const opts = (gg.scenario.objectives || []).filter(o => o.controller === u.owner && U.alive(u).some(m => T.inRange(m, o, gg.scenario))); if (!opts.length) return;
      const o = opts.length === 1 ? opts[0] : await gg.ask('selectObjective', u.owner, { options: opts, reason: "Tyrant's Shadow: objetivo que permanece bajo tu control" }, () => opts[0]); const ob = opts.includes(o) ? o : opts[0];
      ob.secured = u.owner; ob.dreadMarker = u.owner; await gg.notify(`Tyrant’s Shadow: el objetivo ${ob.id} permanece bajo tu control hasta que el rival tenga mayor Nivel de Control al final de una fase, y tiene Deathly Terror.`, u.owner); }); return { ops: [] }; });
    // Malevolent Heraldry: se aplica en armyrules (Harbingers of Dread).
  }
})();
// Helhunt Lance · Aspect of the Beast (v1.7): aura 9" del portador: las unidades WAR DOG amigas a ≤9" repiten las tiradas de herir de 1
ENH_BESP.push([/^aspect of the beast$/i, async (g, u, en, bm) => {
  const p = u.owner;
  for (const w of g.units.filter(x => x.owner === p && U.unitKeywords(x).has('WAR DOG'))) {
    mkEff(g, p, 'Aspect of the Beast (Aura)', w, [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 1, cond: { fn: (gg, att) => att === w && U.alive(u).length > 0 && u.location === 'battlefield' && gg.unitDist(w, u) <= 9 + 1e-9 } }], 'battle'); }
  return null; }, norm('Helhunt Lance')]);
// ---- v1.7: mejoras nuevas o reescritas (registro de cambios 9-dic-2026) ----
const bearerOk = (u, bm) => !!bm && !bm.destroyed && bm.onBattlefield !== false && u.location === 'battlefield' && U.alive(u).includes(bm);
ENH_BESP.push([/^drill commander$/i, async (g, u, en, bm) => { u.flags.drillCommander = true; return null; }, norm('Combined Arms')]);   // armyrules.issue: +1 Orden y REGIMENT/SQUADRON/TITANIC
ENH_BESP.push([/^malevolent heraldry$/i, async (g, u, en, bm) => {   // «While an enemy unit is within 9" of this unit, that enemy unit has -1 Ld» (−1 Ld = peor, mismo criterio que Sower of Dread: −1 a la tirada de battle-shock)
  (g.bsModFns ||= []).push((x) => (x.owner !== u.owner && bearerOk(u, bm) && g.unitDist(x, u) <= 9 + 1e-9) ? -1 : 0); return null; }, norm('Traitoris Lance')]);
ENH_BESP.push([/^enraged reserves$/i, async (g, u, en, bm) => { u.flags.lingerOnDeath = 2; u.flags.lingerMeleeOnly = true; const prev = u.flags.lingerModelFn; u.flags.lingerModelFn = m => m === bm || (prev ? prev(m) : false); return null; }, norm('Crusher Stampede')]);   // 2+ (v1.7)
ENH_BESP.push([/^labyrinthine cunning$/i, async () => ({ ops: [{ k: 'atk.abil', scope: 'ranged', abil: 'ASSAULT' },
  { k: 'unit.elig', do: 'shoot', after: 'advanced' }, { k: 'unit.elig', do: 'shoot', after: 'fellback' }, { k: 'unit.elig', do: 'declare a charge', after: 'advanced' }, { k: 'unit.elig', do: 'declare a charge', after: 'fellback' }, { k: 'unit.actionAfterMove' }] }), norm('Realspace Raiders')]);
ENH_BESP.push([/^writ of acquisition$/i, async (g, u) => ({ ops: [{ k: 'atk.abil', scope: 'ranged', abil: 'ASSAULT', cond: { fn: (gg, att) => att === u && ((gg.players[u.owner].votann || {}).mode === 'Hostile Acquisition') } }] }), norm('Persecution Prospect')]);
ENH_BESP.push([/^surgical saboteur$/i, async (g, u, en, bm) => {   // tras disparar la unidad portadora: una unidad enemiga alcanzada queda assailed
  g.on('afterShooting', async (gg, x) => { if (x !== u || !bearerOk(u, bm) || !x.flags.hitUnits) return; const hit = [...x.flags.hitUnits].filter(t => t.owner !== u.owner && t.location === 'battlefield' && U.alive(t).length); if (!hit.length || !g.assailUnit) return;
    const c = hit.length === 1 ? hit[0] : await g.ask('selectEnemyUnit', u.owner, { units: hit, reason: 'Surgical Saboteur' }, () => hit[0]); await g.assailUnit(hit.includes(c) ? c : hit[0], 'Surgical Saboteur'); }); return null; }, norm('Persecution Prospect')]);
ENH_BESP.push([/^graviton vault$/i, async (g, u, en, bm) => {   // en cualquier fase tras atacar: una unidad enemiga alcanzada queda suppressed hasta tu próxima fase de Mando (−1 a impactar)
  const f = async (gg, x) => { if (x !== u || !bearerOk(u, bm) || !x.flags.hitUnits) return; const hit = [...x.flags.hitUnits].filter(t => t.owner !== u.owner && t.location === 'battlefield' && U.alive(t).length); if (!hit.length) return;
    const c = hit.length === 1 ? hit[0] : await g.ask('selectEnemyUnit', u.owner, { units: hit, reason: 'Graviton Vault' }, () => hit[0]); const t = hit.includes(c) ? c : hit[0];
    t.flags.suppressed = { by: u.owner, ranged: false, src: 'Graviton Vault' }; await g.notify(`Graviton Vault: ${t.name} queda suppressed hasta el inicio de tu próxima fase de Mando (−1 a impactar en sus ataques).`, u.owner); };
  g.on('afterShooting', f); g.on('afterFight', f); return null; }, norm('Hearthfyre Arsenal')]);
ENH_BESP.push([/^soul link$/i, async (g, u, en, bm) => {   // (una vez por batalla y ejército) al inicio de la 1.ª ronda: otro CHARACTER HERETIC ASTARTES queda soul-linked; si este modelo muere y hay uno en mesa, al final de la fase vuelve con 3 heridas
  const p = u.owner; let linked = null, used = false;
  g.on('startOfRound', async () => { if (used || g.round !== 1) return; used = true;
    const cands = g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length).flatMap(x => U.alive(x).filter(m => m !== bm && U.modelKw(m).includes('CHARACTER') && U.modelKw(m).includes('HERETIC ASTARTES')));
    if (!cands.length) return; const us = [...new Set(cands.map(m => m.unit))];
    const c = us.length === 1 ? us[0] : await g.ask('selectFriendlyUnit', p, { units: us, reason: 'Soul Link: modelo CHARACTER soul-linked', optional: true }, () => us[0]); const cu = us.includes(c) ? c : us[0];
    linked = cands.find(m => m.unit === cu); if (linked) await g.notify(`Soul Link: ${linked.name || cu.name} queda soul-linked hasta el final de la batalla.`, p); });
  g.on('modelDestroyed', async (gg, m) => { if (m !== bm || !linked || linked.destroyed || linked.onBattlefield === false) return; const lk = linked, x0 = m.x, y0 = m.y; linked = null;
    let done = false; const once = async () => { if (done) return; done = true; const G0 = require('./geom'), B = (g.scenario && g.scenario.board) || { w: 60, h: 44 }; const foes = g.enemies(p).flatMap(e => U.alive(e)); const others = g.units.flatMap(x => U.alive(x).filter(o => o !== m && o.onBattlefield));
      let pos = null; for (let ring = 0; ring < 40 && !pos; ring++) for (let k = 0; k < 16 && !pos; k++) { const ang = k * Math.PI / 8, d = ring * 0.4, x = x0 + Math.cos(ang) * d, y = y0 + Math.sin(ang) * d, t = { ...m, x, y };
        if (x < m.r || y < m.r || x > B.w - m.r || y > B.h - m.r) continue; if (others.some(q => Math.hypot(q.x - x, q.y - y) < q.r + m.r)) continue; if (foes.some(f => G0.within(t, f, 2, 5))) continue; pos = { x, y }; }
      if (!pos) { await g.notify('Soul Link: no hay hueco para volver a colocar el modelo.', p); return; }
      m.x = pos.x; m.y = pos.y; m.destroyed = false; m.wounds = Math.min(3, m.prof.W); m.onBattlefield = true; m.pendingRemoval = false; m.silent = false; if (u.location !== 'battlefield') { u.location = 'battlefield'; u.destroyed = false; }
      await g.notify(`Soul Link: ${m.name || u.name} vuelve a la mesa con ${m.wounds} heridas y el otro modelo deja de estar soul-linked.`, p); };
    g.on('endOfPhase', once); }); return null; }, norm('Deceptors')]);
ENH_BESP.push([/^deeds that speak to the masses$/i, async (g, u) => { const pl = g.players[u.owner]; if (pl.res && pl.res.RESURGENCE != null) pl.res.RESURGENCE += 2; else pl.resurgenceExtra = (pl.resurgenceExtra || 0) + 2; return null; }, norm('Xenocreed Congregation')]);   // «You start the battle with 2 additional Resurgence points» (aplica el armyrules en startOfBattle)
// ---- Boarding Actions 11e: mejoras genéricas con reglas propias ----
ENH_BESP.push([/^superior boarding tactics$/i, async (g, u) => { const pl = g.players[u.owner]; pl.cp = Math.max(pl.cp || 0, 2); await g.notify(`Superior Boarding Tactics: empiezas la batalla con 2PC.`, u.owner); return null; }, norm('Boarding Actions')]);
ENH_BESP.push([/^peerless leader$/i, async () => null, norm('Boarding Actions')]);   // el efecto vive en strat.use (coste 0CP de Battlefield Command)
ENH_BESP.push([/^expert breacher$/i, async (g, u) => { u.flags.expertBreacher = true; for (const c of (u.components || [])) if (c.unit) c.unit.flags.expertBreacher = true; return null; }, norm('Boarding Actions')]);
ENH_BESP.push([/^trademark weapon$/i, async (g, u, en, bm) => {
  const ws = (bm.weapons || []).filter(w => typeof w.range === 'number' && !/torrent/i.test(JSON.stringify(w.abilities || '') + ' ' + JSON.stringify(w.keywords || []))); if (!ws.length) return null;
  const w = ws.length === 1 ? ws[0] : (await g.ask('selectWeapon', u.owner, { options: ws, reason: 'Trademark Weapon: elige un arma a distancia del portador (excluye Torrent): +1 Fuerza y +1 Daño' }, () => ws[0])); const wp = ws.includes(w) ? w : ws[0];
  const inc = v => /^\d+$/.test(String(v)) ? +v + 1 : v; wp.S = inc(wp.S); wp.D = inc(wp.D); await g.notify(`Trademark Weapon: ${wp.name} del portador gana +1 Fuerza y +1 Daño.`, u.owner); return null; }, norm('Boarding Actions')]);
// ---- Boarding Actions 11e: mejoras bespoke (lote 25) ----
ENH_BESP.push([/^nanoscarab reconstitution$/i, async (g, u, en, bm) => {   // en cada Command phase de cada jugador, la unidad recupera 1 herida perdida
  g.on('startOfCommand', async (gg, who) => { if (u.location !== 'battlefield') return; const m = U.alive(u).find(x => x.wounds < x.prof.W); if (!m) return; m.wounds += 1; await gg.notify(`Nanoscarab Reconstitution: ${u.name} recupera 1 herida perdida.`, u.owner); }); return null; }, norm('Canoptek Harvesters')]);
ENH_BESP.push([/^spiteful imp$/i, async (g, u, en, bm) => {   // cuando una unidad enemiga abre un Hatchway a ≤1" de la unidad: D6 3-4 → 1 mortal; 5+ → 2 mortales
  g.on('hatchwayOpened', async (gg, opener, h, who) => { if (opener.owner === u.owner || u.location !== 'battlefield' || !U.alive(u).length || !gg.unitHatchDist || gg.unitHatchDist(u, h) > 1 + 1e-9) return;
    const r = gg.dice.d6(), mw = r >= 5 ? 2 : r >= 3 ? 1 : 0; await gg.notify(`Spiteful Imp: ${opener.name} abre un Hatchway; tirada ${r} → ${mw} herida(s) mortal(es).`, u.owner); if (mw) { await require('./attack').mortalWoundsA(gg.ctx(), opener, mw); await gg.flushDestroyed(); } }); return null; }, norm('Genespawn Onslaught')]);
ENH_BESP.push([/^rending chain-flails$/i, async (g, u, en, bm) => {   // cuando una unidad enemiga en Engagement Range de la unidad es seleccionada para retirarse: D6 2-4 → 1 mortal; 5+ → 2 mortales
  g.on('unitSelectedToMove', async (gg, mover, type, who) => { if (type !== 'fallback' || mover.owner === u.owner || u.location !== 'battlefield' || !U.alive(u).length || !gg.engagedWith(u).includes(mover)) return;
    const r = gg.dice.d6(), mw = r >= 5 ? 2 : r >= 2 ? 1 : 0; await gg.notify(`Rending Chain-Flails: ${mover.name} se retira; tirada ${r} → ${mw} herida(s) mortal(es).`, u.owner); if (mw) { await require('./attack').mortalWoundsA(gg.ctx(), mover, mw); await gg.flushDestroyed(); } }); return null; }, norm('Painbringers')]);
// ---- Boarding Actions 11e: mejoras bespoke (lote 27) ----
for (const [rx, det] of [[/^hand of nurgle$/i, 'Unclean Uprising'], [/^tolorek data djinn$/i, 'Shield of the Void']]) ENH_BESP.push([rx, async (g, u, en, bm) => {   // Command phase: un objetivo que controlas y en alcance del portador; D6 2+ → Secured por tu ejército
  const p = u.owner; g.on('startOfCommand', async (gg, who) => { if (who !== p || u.location !== 'battlefield' || !U.alive(u).includes(bm)) return;
    const os = gg.objectivesInRange(u).filter(o => o.controller === p && o.secured !== p); if (!os.length) return;
    const o = os.length > 1 ? await gg.ask('selectObjective', p, { options: os }, () => os[0]) : os[0], t = os.includes(o) ? o : os[0], r = gg.dice.d6();
    await gg.notify(`${en.name}: ${t.name || t.id} D6 = ${r}${r >= 2 ? ' → queda Secured por tu ejército' : ' → sin efecto'}.`, p); if (r >= 2) t.secured = p; }); return null; }, norm(det)]);
ENH_BESP.push([/^inured to damage$/i, async (g, u, en, bm) => {   // FNP 6+; tras destruir una unidad enemiga, FNP 5+
  g.on('unitDestroyed', async (gg, dead) => { const mm = dead.models.find(m => m.killedByAtk && m.killedByAtk.attackerModel === bm); if (mm && dead.owner !== u.owner && !bm.destroyed) { bm.mods.fnp = Math.min(bm.mods.fnp || 7, 5); await gg.notify(`Inured to Damage: ${u.name} tiene ahora Feel No Pain 5+.`, u.owner); } });
  return { ops: [{ k: 'unit.fnp', x: 6, vs: 'all', models: [bm] }] }; }, norm('Deranged Outcasts')]);
ENH_BESP.push([/^disgusting reinvigoration$/i, async (g, u, en, bm) => {   // cada vez que el portador destruye un modelo enemigo en melee: D6 5+ → recupera 1 herida (máx. 2 por fase)
  let key = null, n = 0;
  g.on('modelDestroyed', async (gg, m) => { const a = m.killedByAtk; if (!a || !a.melee || a.attackerModel !== bm || m.unit.owner === u.owner || bm.destroyed) return; const k = gg.turn + ':' + gg.phase; if (k !== key) { key = k; n = 0; }
    const r = gg.dice.d6(); await gg.notify(`Disgusting Reinvigoration: D6 = ${r}.`, u.owner); if (r >= 5 && n < 2 && bm.wounds < bm.prof.W) { bm.wounds += 1; n++; await gg.notify(`Disgusting Reinvigoration: ${u.name} recupera 1 herida.`, u.owner); } }); return null; }, norm('Arch-Contaminators')]);
for (const [rx, det, melee] of [[/^spiteful demise$/i, 'Space Lane Raiders', false], [/^unholy fury$/i, 'Infernal Onslaught', true]]) ENH_BESP.push([rx, async (g, u, en, bm) => ({ ops: [{ k: 'fightOnDeath', roll: 2, onlyModel: bm, ...(melee ? { meleeOnly: true } : {}) }] }), norm(det)]);   // el portador destruido (sin haber luchado) conserva la peana con 2+ y lucha tras el atacante
ENH_BESP.push([/^sanctification rituals$/i, async (g, u, en, bm) => { u.flags.baBattleline = true; return null; }, norm('Penitents and Pilgrims')]);   // puede hacer Secure Site como si tuviera BATTLELINE
// ---- Boarding Actions 11e: mejoras con movimiento libre (lote 30) ----
const baFreeMove = async (g, u, mx, why) => { if (u.location !== 'battlefield' || !U.alive(u).length) return; await g.notify(`${why}: ${u.name} puede hacer un movimiento normal de hasta ${mx}".`, u.owner); await g.runMove(u, u.owner, 'normal', { maxFor: () => mx, passMVEnemies: false }, {}); };
for (const [rx, det] of [[/^covert breach$/i, 'Tempestus Boarding Regiment'], [/^geller breach$/i, 'Daemonic Incursion']]) ENH_BESP.push([rx, async (g, u, en, bm) => {   // al inicio de la primera ronda de batalla, la unidad puede hacer un movimiento normal de hasta 6"
  let done = false; g.on('startOfRound', async gg => { if (done || gg.round !== 1) return; done = true; await baFreeMove(gg, u, 6, en.name); }); return null; }, norm(det)]);
ENH_BESP.push([/^impromptu translocation$/i, async (g, u, en, bm) => {   // una vez por batalla, tras disparar, movimiento normal de hasta 6"
  let used = false; g.on('afterShooting', async (gg, x) => { if (used || x !== u) return; used = true; await baFreeMove(gg, u, 6, en.name); }); return null; }, norm('Canoptek Harvesters')]);
ENH_BESP.push([/^worthier skulls$/i, async (g, u, en, bm) => {   // una unidad enemiga en Engagement Range se retira: tras moverse, si la unidad no está en Engagement Range, movimiento normal de hasta 6"
  const was = new Set(); g.on('unitSelectedToMove', async (gg, mv, type) => { if (type === 'fallback' && mv.owner !== u.owner && U.alive(u).length && gg.engagedWith(u).includes(mv)) was.add(mv); });
  g.on('unitFellBack', async (gg, mv) => { if (!was.delete(mv) || u.location !== 'battlefield' || !U.alive(u).length || gg.engagedWith(u).length) return; await baFreeMove(gg, u, 6, en.name); }); return null; }, norm('Infernal Onslaught')]);
ENH_BESP.push([/^martial discipline$/i, async (g, u, en, bm) => {   // inicio de tu Shooting phase: una unidad ADEPTA SORORITAS amiga a ≤6" del portador puede disparar aunque haya avanzado o se haya retirado
  const p = u.owner; g.on('startOfPhase', async (gg, ph, who) => { if (ph !== 'shooting' || who !== p || u.location !== 'battlefield' || !U.alive(u).includes(bm)) return; const G = require('./geom');
    const cs = gg.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('ADEPTA SORORITAS') && U.alive(x).some(m => U.alive(u).some(b => G.hdist(m, b) <= 6 + 1e-9)));
    if (!cs.length) return; const c = await gg.ask('selectFriendlyUnit', p, { units: cs, reason: 'Martial Discipline: unidad que puede disparar aunque avanzara o se retirara', optional: true }, () => null); if (!c || !cs.includes(c)) return;
    mkEff(gg, p, 'Martial Discipline', c, [{ k: 'unit.elig', do: 'shoot', after: 'advanced' }, { k: 'unit.elig', do: 'shoot', after: 'fellback' }], 'phase');
    await gg.notify(`Martial Discipline: ${c.name} puede disparar este turno aunque haya avanzado o se haya retirado.`, p); }); return null; }, norm('Pious Protectors')]);
ENH_BESP.push([/^shieldmaster$/i, async (g, u, en, bm) => {   // una vez por turno, en tu Movement phase, tras mover el portador: cierra un Hatchway abierto que atravesó en esta fase
  const p = u.owner, usedTurn = { t: -1 }; (g.baAfterMoveFns ||= []).push(async (gg, mu, mp, type, starts) => { if (mu !== u || mp !== p || gg.phase !== 'movement' || usedTurn.t === gg.turn || !U.alive(u).includes(bm) || !gg.baHatchesMovedThrough) return;
    const hs = gg.baHatchesMovedThrough(u, starts); if (!hs.length) return; const names = hs.map((x, i) => 'Hatchway ' + (x.id ?? i));
    const c = await gg.ask('selectAbilityMode', p, { options: ['No cerrar', ...names], reason: 'Shieldmaster: Hatchway abierto que atravesó el portador' }, () => names[0]); const ix = names.indexOf(c); if (ix < 0) return;
    usedTurn.t = gg.turn; await gg.closeHatch(hs[ix], p); await gg.notify(`Shieldmaster: ${u.name} cierra el ${names[ix]}.`, p); }); return null; }, norm('Khaine’s Arrow')]);
const baStartRound1 = (g, fn) => { let done = false; g.on('startOfRound', async gg => { if (done || gg.round !== 1) return; done = true; await fn(gg); }); };
ENH_BESP.push([/^speartip of the chapter$/i, async (g, u, en, bm) => {   // inicio de la 1.ª ronda: la unidad del portador y otra unidad amiga de la misma Entry Zone hacen un movimiento Normal de hasta 6"
  baStartRound1(g, async gg => { if (!U.alive(u).length || u.location !== 'battlefield') return; const mates = gg.baZoneMates(u); let other = null;
    if (mates.length) { const c = await gg.ask('selectFriendlyUnit', u.owner, { units: mates, reason: en.name + ': otra unidad amiga de la misma Entry Zone (opcional)', optional: true }, () => null); if (c && mates.includes(c)) other = c; }
    await baFreeMove(gg, u, 6, en.name); if (other) await baFreeMove(gg, other, 6, en.name); }); return null; }, norm('Shield of the Void')]);
ENH_BESP.push([/^thrallmaster$/i, async (g, u, en, bm) => {   // inicio de la 1.ª ronda: una unidad THOUSAND SONS CULTISTS o TZAANGORS de la misma Entry Zone hace un movimiento Normal de hasta 6"
  baStartRound1(g, async gg => { if (!U.alive(u).length || u.location !== 'battlefield') return; const cs = gg.baZoneMates(u).filter(x => { const k = U.unitKeywords(x); return k.has('THOUSAND SONS CULTISTS') || k.has('TZAANGORS'); }); if (!cs.length) return;
    const c = await gg.ask('selectFriendlyUnit', u.owner, { units: cs, reason: en.name + ': unidad que hace un movimiento Normal de hasta 6"', optional: true }, () => null); if (c && cs.includes(c)) await baFreeMove(gg, c, 6, en.name); }); return null; }, norm('Devoted Thralls')]);
ENH_BESP.push([/^limitless resolve$/i, async (g, u, en, bm) => {   // mientras el portador está en el campo, los modelos ADEPTA SORORITAS amigos en Battle-shock (salvo ARCO-FLAGELLANTS y REPENTIA SQUAD) tienen OC 1
  const p = u.owner; const apply = x => { if (x.owner !== p || x._limRes) return; const k = U.unitKeywords(x); if (!k.has('ADEPTA SORORITAS') || k.has('ARCO-FLAGELLANTS') || k.has('REPENTIA SQUAD')) return; x._limRes = true; let own = x.flags.bsOC;
    Object.defineProperty(x.flags, 'bsOC', { configurable: true, enumerable: true, get: () => (u.location === 'battlefield' && U.alive(u).includes(bm)) ? Math.max(own ?? 0, 1) : own, set: v => { own = v; } }); };
  g.on('startOfBattle', async gg => { for (const x of gg.units) apply(x); }); for (const x of g.units) apply(x); return null; }, norm('Pious Protectors')]);
ENH_BESP.push([/^pox-bearer$/i, async (g, u, en, bm) => {   // una vez por batalla, al final de tu Movement phase: una unidad POXWALKERS amiga a ≤9" y visible del portador recupera D3+2 modelos destruidos
  const p = u.owner; let used = false; g.on('endOfPhase', async (gg, ph, who) => { if (used || ph !== 'movement' || who !== p || u.location !== 'battlefield' || !U.alive(u).includes(bm)) return; const G = require('./geom'), T = require('./terrain'), env = gg.env();
    const cs = gg.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('POXWALKERS') && x.models.some(m => m.destroyed) && U.alive(x).some(m => G.hdist(m, bm) <= 9 + 1e-9 && T.visible(bm, m, env))); if (!cs.length) return;
    const c = await gg.ask('selectFriendlyUnit', p, { units: cs, reason: en.name + ': unidad POXWALKERS que recupera D3+2 modelos (una vez por batalla)', optional: true }, () => cs[0]); if (!c || !cs.includes(c)) return; used = true;
    let n = gg.dice.expr('D3') + 2, back = 0; for (let i = 0; i < n; i++) { const dead = c.models.find(m => m.destroyed); if (!dead) break; const pos = require('./effects').returnSlot(gg, c, dead); if (!pos) break; dead.x = pos.x; dead.y = pos.y; dead.destroyed = false; dead.wounds = dead.prof.W; dead.onBattlefield = true; dead.pendingRemoval = false; back++; }
    await gg.notify(`${en.name}: ${c.name} recupera ${back} modelo(s) destruido(s) (D3+2 = ${n}).`, p); }); return null; }, norm('Unclean Uprising')]);
ENH_BESP.push([/^daemonshrieker$/i, async (g, u, en, bm) => {   // tu Shooting phase: un Hatchway cerrado a ≤12" y visible del portador; D6 2+ → se abre y no puede cerrarse más
  const p = u.owner; g.on('startOfPhase', async (gg, ph, who) => { if (ph !== 'shooting' || who !== p || u.location !== 'battlefield' || !U.alive(u).includes(bm) || !gg.hatchesNear) return; const BAm = require('./boarding');
    const hs = gg.hatchesNear(u, 12).filter(h => !h.open && BAm.hatchVisibleTo(u, h, gg.scenario)); if (!hs.length) return;
    const names = ['No usar'].concat(hs.map((x, i) => 'Hatchway ' + (x.id ?? i))), c = await gg.ask('selectAbilityMode', p, { options: names, reason: en.name + ': Hatchway cerrado a ≤12" y visible' }, () => 'No usar'); const i = names.indexOf(c); if (i < 1) return;
    const r = gg.dice.d6(); await gg.notify(`${en.name}: tirada ${r}.`, p); if (r >= 2) { await gg.openHatch(hs[i - 1], p, null); hs[i - 1].noClose = true; await gg.notify(`${en.name}: el Hatchway queda abierto hasta el final de la batalla.`, p); } }); return null; }, norm('Sublime Strike')]);
ENH_BESP.push([/^path of eldanesh$/i, async (g, u, en, bm) => {   // Fights First; cada vez que abre un Hatchway, +1 AP a sus armas cuerpo a cuerpo hasta final del turno
  const p = u.owner; g.on('startOfBattle', async gg => { mkEff(gg, p, en.name, u, [{ k: 'unit.abil', abil: 'FIGHTS FIRST' }], 'battle'); });
  g.on('hatchwayOpened', async (gg, ou, h, pl) => { if (ou !== u || !U.alive(u).includes(bm)) return; mkEff(gg, p, en.name, u, [{ k: 'atk.mod', scope: 'melee', stat: 'ap', n: 1 }], 'turn'); await gg.notify(`${en.name}: +1 AP en cuerpo a cuerpo hasta el final del turno.`, p); }); return null; }, norm('Star-dancer Masque')]);
ENH_BESP.push([/^seal of indomitability$/i, async (g, u, en, bm) => {   // una vez por batalla, al ser la unidad objetivo de ataques: el portador tiene salvación invulnerable 3+ hasta final de la fase
  const p = u.owner; let used = false; const ask = async (gg, att) => { if (used || !att || att.owner === p || !U.alive(u).includes(bm)) return; const yes = await gg.ask('useOncePerBattle', p, { unit: u, ability: en.name, text: 'El portador tiene una salvación invulnerable 3+ hasta el final de la fase.' }, () => true); if (!yes) return; used = true;
    mkEff(gg, p, en.name, u, [{ k: 'unit.inv', x: 3, models: [bm] }], 'phase'); await gg.notify(`${en.name}: ${bm.label || 'el portador'} tiene salvación invulnerable 3+ hasta el final de la fase.`, p); };
  g.on('targetsSelected', async (gg, att, targets) => { if ((targets || []).includes(u)) await ask(gg, att); });
  g.on('meleeTargeted', async (gg, att, tu) => { if (tu === u) await ask(gg, att); }); return null; }, norm('Terminator Assault')]);
ENH_BESP.push([/^tactical haruspexy$/i, async (g, u, en, bm) => {   // una vez por batalla, al declarar una carga: puede elegir como objetivos unidades no visibles a ≤9"; se gasta al elegir un objetivo no visible
  const T = require('./terrain'); let used = false; const vis = e => U.alive(u).some(m => U.alive(e).some(t => T.visible(m, t, g.env())));
  const prev = u.flags.baHuntFn; u.flags.baHuntFn = e => (prev ? prev(e) : false) || (!used && U.alive(bm ? [bm] : []).length > 0 && g.unitDist(u, e) <= 9 + 1e-9);
  g.on('chargeTargetsSelected', async (gg, cu, targets) => { if (cu !== u || used) return; const nv = (targets || []).filter(t => !vis(t) && !(prev && prev(t))); if (!nv.length) return; used = true; await gg.notify(`${en.name}: ${u.name} elige como objetivo de carga a ${nv.map(t => t.name).join(', ')} sin visibilidad (a ≤9"). Una vez por batalla: ya usada.`, u.owner); });
  return null; }, norm('Void Purge Force')]);
ENH_BESP.push([/^hypersurge gland$/i, async (g, u, en, bm) => {   // una vez por batalla, al final de la fase de Carga del oponente: la unidad del portador puede declarar una carga como si fuera tu fase de Carga
  const p = u.owner; let used = false;
  g.on('endOfCharge', async (gg, who) => { if (used || who === p || u.location !== 'battlefield' || !U.alive(u).includes(bm) || !gg.canDeclareCharge(u)) return;
    const yes = await gg.ask('useOncePerBattle', p, { unit: u, ability: en.name, text: 'Declarar una carga como si fuera tu fase de Carga.' }, () => true); if (!yes) return; used = true;
    await gg.notify(`${en.name}: ${u.name} declara una carga al final de la fase de Carga del oponente.`, p); await gg.resolveCharge(u, p, {}); });
  return null; }, norm('Biotide')]);
const baStartMove = async (g, u, en, bm) => {   // «At the start of the first battle round, the bearer's unit can make a Normal move of up to 6"»
  const p = u.owner; let done = false;
  g.on('startOfRound', async gg => { if (done || gg.round !== 1) return; done = true; if (u.location !== 'battlefield' || !U.alive(u).length || gg.engaged(u)) return;
    const yes = await gg.ask('useOncePerBattle', p, { unit: u, ability: en.name, text: 'Hacer un movimiento Normal de hasta 6" al inicio de la primera ronda.' }, () => true); if (!yes) return;
    const f = gg.tf(u), keep = { moved: f.moved, advanced: f.advanced, fellBack: f.fellBack };
    await gg.notify(`${en.name}: ${u.name} hace un movimiento Normal de hasta 6" al inicio de la primera ronda.`, p);
    await gg.runMove(u, p, 'normal', { maxFor: () => 6, passMVEnemies: true, after: () => (gg.engagedNoAir && gg.engagedNoAir(u).length) ? 'Tras mover, la unidad debe estar sin enganchar' : null }, { mode: 'normal', skies: false });
    Object.assign(gg.tf(u), keep); });
  return null; };
ENH_BESP.push([/^covert breach$/i, baStartMove, norm('Tempestus Boarding Regiment')]);
ENH_BESP.push([/^geller breach$/i, baStartMove, norm('Daemonic Incursion')]);
ENH_BESP.push([/^vox malevolus$/i, async (g, u, en, bm) => {   // «In the first battle round, if the bearer is on the battlefield, you can re-roll Advance rolls made for HERETIC ASTARTES units from your army»
  const p = u.owner; let set = [];
  g.on('startOfMovement', async (gg, who) => { if (who !== p || gg.round !== 1 || bm.destroyed || u.location !== 'battlefield' || !U.alive(u).includes(bm)) return;
    set = gg.units.filter(x => x.owner === p && x.location !== 'gone' && U.alive(x).length && kwHas(x, 'HERETIC ASTARTES') && !x.flags.advReroll); for (const x of set) x.flags.advReroll = true; });
  g.on('endOfMovement', async (gg, who) => { if (who !== p) return; for (const x of set) delete x.flags.advReroll; set = []; });
  return null; }, norm('Underdeck Uprising')]);
ENH_BESP.push([/^shipboard veteran$/i, async (g, u, en, bm) => {   // «Each time you target an ASTRA MILITARUM unit from your army with a Stratagem, if that unit is visible to the bearer, roll one D6: on a 4+, you gain 1CP»
  const p = u.owner, T = require('./terrain');
  g.on('stratagemUsed', async (gg, def, who, tgt) => { if (who !== p || !tgt || !tgt.models || tgt.owner !== p || bm.destroyed || u.location !== 'battlefield' || !U.alive(u).includes(bm) || !kwHas(tgt, 'ASTRA MILITARUM')) return;
    const env = gg.env(); if (!(tgt === u || U.alive(tgt).some(o => T.visible(bm, o, env)))) return; const r = gg.dice.d6();
    await gg.notify(`${en.name}: ${tgt.name} es visible para el portador; tirada ${r} → ${r >= 4 ? 'ganas 1PC' : 'sin PC'}.`, p); if (r >= 4) gg.players[p].cp += 1; });
  return null; }, norm('Embarked Regiment')]);
ENH_BESP.push([/^optimised cogitators$/i, async (g, u, en, bm) => {   // «Once per battle round, when you target the bearer with a Stratagem, that use costs 1 less CP»
  const p = u.owner; let lastRound = 0;
  (g.cpReducers ||= []).push(async (def, tgt, who, c) => { if (who !== p || tgt !== u || c <= 0 || lastRound === g.round || bm.destroyed || u.location !== 'battlefield' || !U.alive(u).includes(bm)) return 0; lastRound = g.round; await g.notify(`${en.name}: ${def.name} cuesta 1PC menos al apuntar a ${u.name}.`, p); return 1; });
  return null; }, norm('Response Clade')]);
ENH_BESP.push([/^malevolent cunning$/i, async (g, u, en, bm) => {   // «The first time in each battle round that your opponent targets a unit from their army that is within 3" of the bearer with a Stratagem, increase that Stratagem's cost by 1CP»
  const p = u.owner; let lastRound = 0;
  (g.stratDiscountFns ||= []).push(async (who, def, tgt) => { if (who === p || !tgt || !tgt.models || tgt.owner === p || lastRound === g.round || bm.destroyed || u.location !== 'battlefield' || !U.alive(u).includes(bm)) return 0;
    if (!U.alive(tgt).some(o => require('./geom').hdist(o, bm) <= 3 + 1e-9)) return 0; lastRound = g.round; await g.notify(`${en.name}: ${def.name} cuesta +1PC para J${who + 1} (la primera vez esta ronda que apunta a una unidad a ≤3" del portador).`, p); return 1; });
  return null; }, norm('Kabalite Corsairs')]);
ENH_BESP.push([/^rigged blind grenades$/i, async (g, u, en, bm) => {   // «Once per battle, when an enemy unit opens a Hatchway, if the bearer is on the battlefield, roll one D6: on a 2+, that enemy unit is Battle-shocked»
  const p = u.owner; let used = false;
  g.on('hatchwayOpened', async (gg, ou, h, who) => { if (used || !ou || ou.owner === p || bm.destroyed || u.location !== 'battlefield' || !U.alive(u).includes(bm) || !U.alive(ou).length) return;
    const yes = await gg.ask('useOncePerBattle', p, { unit: u, ability: en.name, text: `${ou.name} ha abierto un Hatchway: tirar 1D6; con 2+ queda Battle-shocked.` }, () => true); if (!yes) return; used = true;
    const r = gg.dice.d6(); await gg.notify(`${en.name}: tirada ${r} → ${r >= 2 ? ou.name + ' queda Battle-shocked' : 'sin efecto'}.`, p); if (r >= 2) { ou.battleShocked = true; await gg.trigger('battleShockFailed', ou); } });
  return null; }, norm('Embarked Regiment')]);
ENH_BESP.push([/^elimination force$/i, async (g, u, en, bm) => {   // «At the start of the first battle round, select one enemy unit. Each time a model in the bearer's unit makes an attack that targets that enemy unit, if S < T, add 1 to the Wound roll»
  const p = u.owner; let done = false;
  g.on('startOfRound', async gg => { if (done || gg.round !== 1) return; done = true; const els = gg.units.filter(e => e.owner !== p && e.location === 'battlefield' && U.alive(e).length); if (!els.length) return;
    const c = els.length === 1 ? els[0] : await gg.ask('selectEnemyUnit', p, { options: els, units: els, reason: en.name + ': elige la unidad enemiga' }, () => els[0]); const foe = els.includes(c) ? c : els[0];
    await gg.notify(`${en.name}: ${foe.name} es la unidad señalada; los ataques de la unidad del portador contra ella suman +1 a herir si S < T.`, p);
    mkEff(gg, p, en.name, u, [{ k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, cond: { sLtT: true, fn: (g2, att, mod, tg) => tg === foe } }], 'battle'); });
  return null; }, norm('Tempestus Boarding Regiment')]);
ENH_BESP.push([/^admonissor shunt$/i, async (g, u, en, bm) => {   // «Once per battle, at the start of any phase, if the bearer is on the battlefield, select one friendly SKITARII unit that is Battle-shocked: it is no longer Battle-shocked»
  const p = u.owner; let used = false;
  g.on('startOfPhase', async (gg) => { if (used || bm.destroyed || u.location !== 'battlefield' || !U.alive(u).includes(bm)) return;
    const pool = gg.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && x.battleShocked && kwHas(x, 'SKITARII')); if (!pool.length) return;
    const yes = await gg.ask('useOncePerBattle', p, { unit: u, ability: en.name, text: 'Una unidad SKITARII en Battle-shock deja de estarlo.' }, () => true); if (!yes) return;
    const c = pool.length === 1 ? pool[0] : await gg.ask('selectFriendlyUnit', p, { units: pool, reason: en.name + ': unidad SKITARII en Battle-shock' }, () => pool[0]); const t = pool.includes(c) ? c : pool[0];
    used = true; t.battleShocked = false; await gg.notify(`${en.name}: ${t.name} deja de estar Battle-shocked.`, p); });
  return null; }, norm('Response Clade')]);
ENH_BESP.push([/^hand of nurgle$/i, async (g, u, en, bm) => {   // «In your Command phase, select one objective marker that you control and is within range of the bearer. Roll one D6: on a 2+, that objective marker is Secured by your army»
  const p = u.owner, T = require('./terrain');
  g.on('startOfPhase', async (gg, ph, who) => { if (ph !== 'command' || who !== p || bm.destroyed || u.location !== 'battlefield' || !U.alive(u).includes(bm)) return; const sc = gg.scenario;
    const obs = ((sc && sc.objectives) || []).filter(o => o.controller === p && T.inRange(bm, o, sc)); if (!obs.length) return;
    const c = obs.length === 1 ? obs[0] : await gg.ask('selectObjective', p, { unit: u, options: obs }, () => obs[0]); const ob = obs.includes(c) ? c : obs[0];
    const r = gg.dice.d6(); await gg.notify(`${en.name}: tirada ${r} → ${r >= 2 ? (ob.name || ob.id || 'el marcador') + ' queda Secured por tu ejército' : 'sin efecto'}.`, p); if (r >= 2) ob.secured = p; });
  return null; }, norm('Unclean Uprising')]);
const baForceBS = (reach) => async (g, u, en, bm) => {   // «In the Battle-shock step of your opponent's Command phase, if an enemy unit below its Starting Strength is within <reach> of the bearer, that unit must take a Battle-shock test (−1 if Below Half-strength; never two tests in the same phase)»
  const p = u.owner, G0 = require('./geom'); let flagged = new Set();
  (g.bsExtraFns ||= []).push(pl => { flagged = new Set(); if (pl === p || bm.destroyed || u.location !== 'battlefield' || !U.alive(u).includes(bm)) return [];
    const r = g.units.filter(e => e.owner === pl && e.location === 'battlefield' && U.alive(e).length && U.strengthState(e).belowStart && (reach === 'engagement' ? g.engagedWith(u).includes(e) : U.alive(e).some(em => G0.hdist(em, bm) <= reach + 1e-9)));
    for (const e of r) flagged.add(e); return r; });
  (g.bsModFns ||= []).push((e, act) => (flagged.has(e) && U.strengthState(e).belowHalf) ? -1 : 0);
  return null; };
ENH_BESP.push([/^harmonic discordator$/i, baForceBS(3), norm('Machine Cult')]);
ENH_BESP.push([/^blood-drenched champion$/i, baForceBS('engagement'), norm('Ship-killer Cult')]);
ENH_BESP.push([/^disgusting reinvigoration$/i, async (g, u, en, bm) => {   // «Each time the bearer destroys an enemy model with a melee attack, roll one D6: on a 5+, the bearer regains one lost wound (max two lost wounds per phase)»
  const p = u.owner; const got = { k: null, n: 0 };
  g.on('modelDestroyed', async (gg, m) => { const a = m.killedByAtk; if (!a || !a.melee || a.attackerModel !== bm || bm.destroyed || m.unit.owner === p) return;
    const k = gg.turn + ':' + gg.phase; if (got.k !== k) { got.k = k; got.n = 0; } const r = gg.dice.d6();
    await gg.notify(`${en.name}: ${bm.name || u.name} destruye un modelo en melé; tirada ${r} → ${r >= 5 ? (got.n < 2 && bm.wounds < bm.prof.W ? 'recupera 1 herida' : 'sin herida que recuperar (máx. 2 por fase)') : 'sin efecto'}.`, p);
    if (r >= 5 && got.n < 2 && bm.wounds < bm.prof.W) { bm.wounds += 1; got.n++; } });
  return null; }, norm('Arch-Contaminators')]);
ENH_BESP.push([/^fountaining filth$/i, async (g, u, en, bm) => {   // «When the bearer is destroyed, select one enemy unit within Engagement Range of the bearer and roll one D6: 2-3 → 1 MW; 4-5 → 2 MW; 6 → 3 MW»
  const p = u.owner; let done = false;
  g.on('modelDestroyed', async (gg, m) => { if (done || m !== bm) return; done = true; const foes = gg.engagedWith(u).filter(e => e.owner !== p && U.alive(e).length); if (!foes.length) return;
    const c = foes.length === 1 ? foes[0] : await gg.ask('selectEnemyUnit', p, { options: foes, units: foes, reason: en.name + ': unidad enemiga en Engagement Range' }, () => foes[0]); const e = foes.includes(c) ? c : foes[0];
    const r = gg.dice.d6(), mw = r === 6 ? 3 : r >= 4 ? 2 : r >= 2 ? 1 : 0; await gg.notify(`${en.name}: tirada ${r} → ${e.name} sufre ${mw} herida(s) mortal(es).`, p); if (mw) { await require('./attack').mortalWoundsA(gg.ctx(), e, mw); await gg.flushDestroyed(); } });
  return null; }, norm('Vectors of Decay')]);
ENH_BESP.push([/^spite made manifest$/i, async (g, u, en, bm) => { u.flags.spiteHaz = true; return null; }, norm('Daemonic Incursion')]);   // «Each time an enemy unit is selected to fight, melee weapons equipped by models in that unit have [HAZARDOUS] while targeting the bearer's unit» (phase_fight: ataques con objetivo = unidad con spiteHaz)
ENH_BESP.push([/^power and greed$/i, async (g, u, en, bm) => {   // «The first time in each turn that the bearer is Empowered, roll one D6: on a 3+, you gain 1 Pain token»
  const p = u.owner; let last = null;
  g.on('unitEmpowered', async (gg, x) => { if (x !== u || !U.alive(u).includes(bm) || last === gg.turn + ':' + gg.round) return; last = gg.turn + ':' + gg.round; const r = gg.dice.d6();
    await gg.notify(`${en.name}: ${u.name} queda Empowered; tirada ${r} → ${r >= 3 ? 'ganas 1 Pain token' : 'sin Pain token'}.`, p);
    if (r >= 3) { const pl = gg.players[p]; pl.res = pl.res || {}; pl.res.PAIN = (pl.res.PAIN || 0) + 1; } });
  return null; }, norm('Space Lane Raiders')]);
ENH_BESP.push([/^multi-dimensional auspex$/i, async (g, u, en, bm) => {   // «Once per battle, in your Shooting phase, when the bearer is selected to shoot: until end of phase it ignores Walls and closed Hatchways for visibility, and Range of its ranged weapons is 6"»
  const p = u.owner; let used = false;
  g.on('unitSelectedToShoot', async (gg, x, who) => { if (used || x !== u || who !== p || gg.active !== p || !U.alive(u).includes(bm)) return;
    if (!(await gg.ask('useOncePerBattle', p, { unit: u, ability: en.name, text: 'Ignora Walls y Hatchways cerrados para la visibilidad; Range de sus armas a distancia = 6" hasta el final de la fase' }, () => false))) return;
    used = true; u.flags.baNoWallVis = true; u.flags.baRange6 = true; await gg.notify(`${en.name}: ${u.name} ignora Walls y Hatchways cerrados (visibilidad) y sus armas a distancia tienen Range 6" hasta el final de la fase.`, p);
    const f = async () => { u.flags.baNoWallVis = false; u.flags.baRange6 = false; gg.hooks.endOfPhase = (gg.hooks.endOfPhase || []).filter(h => h !== f); }; gg.on('endOfPhase', f); });
  return null; }, norm('Electromartyrs')]);
ENH_BESP.push([/^void warrior$/i, async (g, u, en, bm) => {   // «You can re-roll Advance and Charge rolls made for the bearer. In addition, the bearer is eligible to declare a charge in a turn in which it Advanced»
  u.flags.advReroll = true; u.flags.rrCharge = true; mkEff(g, u.owner, en.name, u, [{ k: 'unit.elig', do: 'declare a charge', after: 'advanced' }], 'battle'); return null; }, norm('Pilum Strike Team')]);
ENH_BESP.push([/^carmine corona$/i, async (g, u, en, bm) => {   // «When the bearer destroys an enemy unit for the first time, until the end of the battle, the bearer has an Objective Control characteristic of 5»
  const p = u.owner; let on = false;
  g.on('unitDestroyed', async (gg, dead) => { if (on || dead.owner === p || !U.alive(u).includes(bm) || !dead.models.some(m => m.killedByAtk && m.killedByAtk.attackerModel === bm)) return; on = true;
    const prev = u.flags.ocBonusFn; u.flags.ocBonusFn = m => (prev ? prev(m) : 0) + (m === bm ? 5 - U.cstat(m, 'OC') : 0);
    await gg.notify(`${en.name}: ${bm.name || u.name} destruye una unidad enemiga por primera vez; su Objective Control pasa a 5 hasta el final de la batalla.`, p); });
  return null; }, norm('Skullsworn')]);
ENH_BESP.push([/^direct guidance$/i, async (g, u, en, bm) => {   // «At the end of your Movement phase, select one friendly WRAITH CONSTRUCT unit within 6" of and visible to the bearer. Until the end of the turn, it is eligible to shoot and declare a charge in a turn in which it Fell Back»
  const p = u.owner; const G9 = require('./geom'), T9 = require('./terrain');
  g.on('endOfMovement', async (gg, who) => { if (who !== p || !U.alive(u).includes(bm) || u.location !== 'battlefield') return;
    const cs = gg.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && kwHas(x, 'WRAITH CONSTRUCT') && U.alive(x).some(m => G9.hdist(m, bm) <= 6 + 1e-9 && T9.visible(bm, m, gg.env()))); if (!cs.length) return;
    const c = await gg.ask('selectFriendlyUnit', p, { units: cs, reason: en.name + ': unidad WRAITH CONSTRUCT que podrá disparar y declarar carga tras retirarse', optional: true }, () => null); if (!c || !cs.includes(c)) return;
    mkEff(gg, p, en.name, c, [{ k: 'unit.elig', do: 'shoot', after: 'fellback' }, { k: 'unit.elig', do: 'declare a charge', after: 'fellback' }], 'turn'); await gg.notify(`${en.name}: ${c.name} podrá disparar y declarar carga este turno aunque se haya retirado.`, p); });
  return null; }, norm('Wraiths of the Void')]);
ENH_BESP.push([/^synaptic goad$/i, async (g, u, en, bm) => {   // «In your Command phase, select one friendly TYRANID WARRIORS WITH MELEE/RANGED BIO-WEAPONS unit within 6" of the bearer. Until the end of the turn, add 2" to the Move characteristic of models in that unit»
  const p = u.owner; const G9 = require('./geom');
  g.on('startOfCommand', async (gg, who) => { if (who !== p || !U.alive(u).includes(bm) || u.location !== 'battlefield') return;
    const cs = gg.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && (kwHas(x, 'TYRANID WARRIORS WITH MELEE BIO-WEAPONS') || kwHas(x, 'TYRANID WARRIORS WITH RANGED BIO-WEAPONS') || /^TYRANID WARRIORS WITH (MELEE|RANGED) BIO-WEAPONS$/.test(String(x.name || '').toUpperCase())) && U.alive(x).some(m => G9.hdist(m, bm) <= 6 + 1e-9)); if (!cs.length) return;
    const c = await gg.ask('selectFriendlyUnit', p, { units: cs, reason: en.name + ': unidad que suma 2" a su Move este turno', optional: true }, () => null); if (!c || !cs.includes(c)) return;
    mkEff(gg, p, en.name, c, [{ k: 'unit.stat', stat: 'M', n: 2 }], 'turn'); await gg.notify(`${en.name}: ${c.name} suma 2" a su Move hasta el final del turno.`, p); });
  return null; }, norm('Tyranid Attack')]);
ENH_BESP.push([/^resolute$/i, async (g, u, en, bm) => {   // «The bearer is eligible to declare a charge in a turn in which it Fell Back. Desperate Escape tests taken for the bearer are automatically passed, and it can move through enemy models when it makes a Fall Back move»
  u.flags.desperateAuto = true; for (const m of u.models) { m.mods = m.mods || {}; m.mods.moveThroughAll = true; }
  mkEff(g, u.owner, en.name, u, [{ k: 'unit.elig', do: 'declare a charge', after: 'fellback' }], 'battle'); return null; }, norm('Terminator Assault')]);
ENH_BESP.push([/^seal of indomitability$/i, async (g, u, en, bm) => {   // «Once per battle, when the bearer's unit is selected as the target of one or more attacks, it can use this Enhancement: until the end of the phase, the bearer has a 3+ invulnerable save»
  const p = u.owner; let used = false;
  g.on('targetsSelected', async (gg, att, targets) => { if (used || !targets.includes(u) || att.owner === p || !U.alive(u).includes(bm)) return;
    if (!(await gg.ask('useOncePerBattle', p, { unit: u, ability: en.name, text: 'Hasta el final de la fase el portador tiene salvación invulnerable 3+' }, () => false))) return;
    used = true; mkEff(gg, p, en.name, u, [{ k: 'unit.inv', x: 3 }], 'phase'); await gg.notify(`${en.name}: ${u.name} tiene salvación invulnerable 3+ hasta el final de la fase.`, p); });
  return null; }, norm('Terminator Assault')]);
const baSelOnce = (g, u, bm, en, kws, dist, ops, norm9) => { const p = u.owner, G9 = require('./geom'); let last = null;
  const h = async (gg, x, who) => { if (who !== p || x.owner !== p || last === gg.turn + ':' + gg.round || !U.alive(u).includes(bm) || u.location !== 'battlefield' || !kws.some(k => kwHas(x, k)) || !U.alive(x).some(m => G9.hdist(m, bm) <= dist + 1e-9)) return;
    if (!(await gg.ask('useOncePerBattle', p, { unit: x, ability: en.name, text: 'Se aplica hasta el final de la fase a la unidad seleccionada' }, () => true))) return;
    last = gg.turn + ':' + gg.round; mkEff(gg, p, en.name, x, ops, 'phase'); await gg.notify(`${en.name}: ${x.name} recibe el efecto hasta el final de la fase.`, p); };
  g.on('unitSelectedToShoot', h); g.on('unitSelectedToFight', h); };
ENH_BESP.push([/^rabble rouser$/i, async (g, u, en, bm) => { baSelOnce(g, u, bm, en, ['CULTIST MOB', 'FELLGOR BEASTMEN'], 6, [{ k: 'wep.A', scope: 'all', n: 1 }]); return null; }, norm('Underdeck Uprising')]);   // +1 a Attacks de las armas de la unidad
ENH_BESP.push([/^prescient authority$/i, async (g, u, en, bm) => { baSelOnce(g, u, bm, en, ['THOUSAND SONS CULTISTS', 'TZAANGORS'], 3, [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 1 }]); return null; }, norm('Devoted Thralls')]);   // repetir tiradas de herir de 1
ENH_BESP.push([/^domineering presence$/i, async (g, u, en, bm) => {   // «In your opponent's Command phase, at the start of the Battle-shock step, select one enemy unit within 3" of the bearer; it must take a Battle-shock test (−1 if Below Half-strength); never two tests in the same phase»
  const p = u.owner, G0 = require('./geom'); let chosen = null;
  g.on('startOfCommand', async (gg, who) => { chosen = null; if (who === p || bm.destroyed || u.location !== 'battlefield' || !U.alive(u).includes(bm)) return;
    const cs = gg.units.filter(e => e.owner === who && e.location === 'battlefield' && U.alive(e).length && U.alive(e).some(em => G0.hdist(em, bm) <= 3 + 1e-9)); if (!cs.length) return;
    const c = cs.length === 1 ? cs[0] : await gg.ask('selectEnemyUnit', p, { options: cs, units: cs, reason: en.name + ': unidad enemiga a 3" que hace un test de Battle-shock' }, () => cs[0]); chosen = cs.includes(c) ? c : cs[0];
    await gg.notify(`${en.name}: ${chosen.name} deberá hacer un test de Battle-shock.`, p); });
  (g.bsExtraFns ||= []).push(pl => (pl !== p && chosen && U.alive(chosen).length && chosen.owner === pl) ? [chosen] : []);
  (g.bsModFns ||= []).push(e => (chosen === e && U.strengthState(e).belowHalf) ? -1 : 0);
  return null; }, norm('Deranged Outcasts')]);
ENH_BESP.push([/^mindshackle scarabs$/i, async (g, u, en, bm) => {   // «In your Command phase, select one enemy unit within 12" of and visible to the bearer: Leadership test, −1 to the result; if failed, until the start of your next Command phase −2" Move and −2 to Advance and Charge rolls»
  const p = u.owner, G9 = require('./geom'), T9 = require('./terrain');
  g.on('startOfCommand', async (gg, who) => { if (who !== p || bm.destroyed || u.location !== 'battlefield' || !U.alive(u).includes(bm)) return;
    const cs = gg.units.filter(e => e.owner !== p && e.location === 'battlefield' && U.alive(e).length && U.alive(e).some(em => G9.hdist(em, bm) <= 12 + 1e-9 && T9.visible(bm, em, gg.env()))); if (!cs.length) return;
    const c = await gg.ask('selectEnemyUnit', p, { options: cs, units: cs, reason: en.name + ': unidad enemiga a 12" y visible (test de Liderazgo −1)', optional: true }, () => cs[0]); if (!c || !cs.includes(c)) return;
    const roll = gg.dice.twoD6() - 1, lds = U.alive(c).map(m => m.prof.Ld).filter(x => x != null), ok = lds.some(l => roll >= l);
    await gg.notify(`${en.name}: test de Liderazgo de ${c.name}: ${roll} → ${ok ? 'superado' : 'fallado: −2" Move y −2 a Advance y carga hasta tu próxima fase de Mando'}.`, p); if (ok) return;
    mkEff(gg, p, en.name, c, [{ k: 'unit.stat', stat: 'M', n: -2 }, { k: 'unit.advBonus', n: -2 }, { k: 'unit.chargeMod', n: -2 }], 'nextCommand'); });
  return null; }, norm('Tomb Ship Complement')]);
ENH_BESP.push([/^song of renewal$/i, async (g, u, en, bm) => {   // «In your Command phase, the bearer can use this: select one friendly WRAITH CONSTRUCT unit within 6" of and visible to the bearer; return one destroyed model to it with full wounds. Up to two times»
  const p = u.owner, G9 = require('./geom'), T9 = require('./terrain'), E9 = require('./effects'); let n = 0;
  g.on('startOfCommand', async (gg, who) => { if (who !== p || n >= 2 || bm.destroyed || u.location !== 'battlefield' || !U.alive(u).includes(bm)) return;
    const cs = gg.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && kwHas(x, 'WRAITH CONSTRUCT') && x.models.some(m => m.destroyed) && U.alive(x).some(m => G9.hdist(m, bm) <= 6 + 1e-9 && T9.visible(bm, m, gg.env()))); if (!cs.length) return;
    const c = await gg.ask('selectFriendlyUnit', p, { units: cs, reason: en.name + ` (usos: ${n}/2): unidad WRAITH CONSTRUCT que recupera un modelo destruido`, optional: true }, () => cs[0]); if (!c || !cs.includes(c)) return;
    n++; await gg.notify(`${en.name}: se devuelve un modelo destruido a ${c.name} con todas sus heridas (uso ${n}/2).`, p);
    await E9.applyAsync(gg, { ops: [{ k: 'returnModels', n: 1 }], target: c, player: p, stratagem: en.name, undo: [], duration: 'phase', turn: gg.turn, round: gg.round, phase: gg.phase }); });
  return null; }, norm('Wraiths of the Void')]);
const baDashToward = (ref, once, gate) => async (g, u, en, bm) => {   // Close and Sanction / Battle Lust: tras disparar una unidad enemiga, si el portador fue (impactado por / objetivo de) sus ataques: D6" hacia ella, lo más cerca posible, pudiendo entrar en Engagement Range solo de esa unidad
  const p = u.owner, G9 = require('./geom'); let lastKey = null;
  g.on('afterShooting', async (gg, att) => { if (att.owner === p || gg.phase !== 'shooting' || !U.alive(att).length || !U.alive(u).includes(bm) || u.location !== 'battlefield' || u.battleShocked) return;
    const hit = gate === 'hit' ? (att.flags.hitUnits && att.flags.hitUnits.has(u)) : (gg.lastShotTargets && gg.lastShotTargets.has(u)); if (!hit) return;
    const key = gg.round + ':' + gg.turn; if (once && lastKey === key) return; if (gg.engaged(u) && !gg.engagedWith(u).includes(att)) return;
    if (!(await gg.ask('useOncePerBattle', p, { unit: u, ability: en.name, text: `${u.name} hace un movimiento hacia ${att.name} de hasta D6" y acaba lo más cerca posible de ella` }, () => true))) return;
    lastKey = key; const d = gg.dice.d6(), all = gg.units.filter(x => x.location === 'battlefield' && U.alive(x).length);
    await gg.notify(`${en.name}: tirada ${d} → ${u.name} se mueve hasta ${d}" hacia ${att.name}.`, p);
    const spec = { maxFor: () => d, passMVEnemies: true,
      while: saved => { for (const m of U.alive(u)) { const s0 = saved.get(m.id); if (!s0) continue; const st = { ...s0, r: m.r, len: m.len, h: m.h };
        if (U.alive(att).some(o => G9.within(m, o, 2, 5))) continue; const d0 = Math.min(...U.alive(att).map(o => G9.hdist(st, o))), d1 = Math.min(...U.alive(att).map(o => G9.hdist(m, o)));
        if (d1 > Math.max(2, d0 - d) + 1 + 1e-9) return 'Debe terminar el movimiento lo más cerca posible de la unidad atacante'; } return null; },
      after: () => { const e = U.enemiesEngagedWith(u, all); return e.some(x => x !== att) ? 'Solo puede quedar enganchada con la unidad atacante' : null; } };
    await gg.runMove(u, p, 'surge', spec, { target: att }); });
  return null; };
ENH_BESP.push([/^close and sanction$/i, baDashToward('hit', true, 'hit'), norm('Baneslayer Strike')]);
ENH_BESP.push([/^battle lust$/i, baDashToward('target', false, 'target'), norm('Boarding Butchers')]);
ENH_BESP.push([/^vasov.s auto-oppressor$/i, async (g, u, en, bm) => {   // «At the end of your Movement phase, you can select one enemy unit visible to the bearer. Until the start of your next Movement phase, halve the Move of its models and halve Advance and Charge rolls made for it»
  const p = u.owner, T9 = require('./terrain');
  g.on('endOfMovement', async (gg, who) => { if (who !== p || bm.destroyed || u.location !== 'battlefield' || !U.alive(u).includes(bm)) return;
    const cs = gg.units.filter(e => e.owner !== p && e.location === 'battlefield' && U.alive(e).length && U.alive(e).some(em => T9.visible(bm, em, gg.env()))); if (!cs.length) return;
    const c = await gg.ask('selectEnemyUnit', p, { options: cs, units: cs, reason: en.name + ': unidad enemiga visible (Move, Advance y carga a la mitad)', optional: true }, () => null); if (!c || !cs.includes(c)) return;
    const child = { target: c, player: p, turn: gg.turn, round: gg.round, phase: gg.phase, stratagem: en.name, ops: [{ k: 'unit.flag', flag: 'moveHalf', val: true }, { k: 'unit.flag', flag: 'halveRolls', val: true }], duration: 'nextMovement', undo: [], text: 'Move y Advance/Charge a la mitad' };
    (gg.activeEffects ||= []).push(child); await require('./effects').applyAsync(gg, child); await gg.notify(`${en.name}: ${c.name} tiene Move, Advance y carga a la mitad hasta el inicio de tu próxima fase de Movimiento.`, p); });
  return null; }, norm('Interdiction Team')]);
ENH_BESP.push([/^sigil of warding$/i, async (g, u, en, bm) => {   // «Once per battle, at the end of your Shooting phase, the bearer can use this: a Normal move of up to 3" and then attempt to operate a Hatchway. The bearer is then not eligible to declare a charge this turn»
  const p = u.owner; let used = false;
  g.on('endOfShooting', async (gg, who) => { if (used || who !== p || bm.destroyed || u.location !== 'battlefield' || !U.alive(u).includes(bm)) return;
    if (!(await gg.ask('useOncePerBattle', p, { unit: u, ability: en.name, text: 'Movimiento Normal de hasta 3" y después intento de operar un Hatchway; no podrá declarar carga este turno' }, () => false))) return; used = true;
    await gg.notify(`${en.name}: ${u.name} hace un movimiento Normal de hasta 3".`, p); await gg.runMove(u, p, 'normal', { maxFor: () => 3, passMVEnemies: false }, {}); gg.tf(u).noCharge = true;
    const hs = gg.hatchesNear ? gg.hatchesNear(u, 1) : []; if (!hs.length) { await gg.notify(`${en.name}: no hay ningún Hatchway a 1" para operar.`, p); return; }
    let h = hs[0]; if (hs.length > 1) { const names = hs.map((x, i) => 'Hatchway ' + (x.id ?? i)), c = await gg.ask('selectAbilityMode', p, { options: names, reason: en.name + ': Hatchway a operar' }, () => names[0]); h = hs[Math.max(0, names.indexOf(c))]; }
    await gg.operateHatchway(u, p, h); });
  return null; }, norm('Void Purge Force')]);
ENH_BESP.push([/^fires of change$/i, async (g, u, en, bm) => {   // «Each time the bearer shoots, after it has shot, select one enemy unit hit by one or more of those attacks made with a Psychic weapon. That unit must take a Battle-shock test, subtracting 1 from the result»
  const p = u.owner, W9 = require('./weapons');
  g.on('afterShooting', async (gg, su) => { if (su !== u || bm.destroyed || !U.alive(bm.unit || u).includes(bm)) return; const hw = su.flags.hitWeps; if (!hw) return;
    const psy = new Set(); for (const m of u.models) for (const w of (m.weapons || [])) if (W9.has(w, 'PSYCHIC').length) psy.add(w.name);
    const tg = [...(su.flags.hitUnits || [])].filter(t => t.owner !== p && U.alive(t).length && hw.get(t) && [...hw.get(t)].some(n => psy.has(n))); if (!tg.length) return;
    const t = tg.length === 1 ? tg[0] : await gg.ask('selectEnemyUnit', p, { options: tg, units: tg, reason: en.name + ': unidad enemiga impactada por un arma Psychic (test de Battle-shock −1)' }, () => tg[0]); const e = tg.includes(t) ? t : tg[0];
    const roll = gg.dice.twoD6() - 1, lds = U.alive(e).map(m => m.prof.Ld).filter(x => x != null), ok = lds.some(l => roll >= l);
    await gg.notify(`${en.name}: test de Battle-shock de ${e.name}: ${roll} → ${ok ? 'superado' : 'fallado; la unidad está en battle-shock'}.`, p); if (!ok) { e.battleShocked = true; await gg.trigger('battleShockFailed', e); } });
  return null; }, norm('Chosen Cabal')]);
ENH_BESP.push([/^manhunter.s helm$/i, async (g, u, en, bm) => {   // «At the start of the first battle round, select one enemy unit as Priority Target. Each time an ADEPTUS ARBITES model from your army attacks it, if the bearer is on the battlefield, +1 to the Wound roll. When it is destroyed, you can select a new one»
  const p = u.owner; let pt = null; const pick = async gg => { const cs = gg.units.filter(e => e.owner !== p && e.location === 'battlefield' && U.alive(e).length); if (!cs.length) { pt = null; return; }
    const c = await gg.ask('selectEnemyUnit', p, { options: cs, units: cs, reason: en.name + ': elige tu Priority Target', optional: true }, () => cs[0]); pt = cs.includes(c) ? c : null; if (pt) await gg.notify(`${en.name}: Priority Target = ${pt.name}.`, p); };
  baStartRound1(g, async gg => { await pick(gg);
    for (const x of gg.units.filter(y => y.owner === p && kwHas(y, 'ADEPTUS ARBITES'))) mkEff(gg, p, en.name, x, [{ k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, cond: { fn: (g2, att, mod, tgt) => !!pt && tgt === pt && U.alive(u).includes(bm) && u.location === 'battlefield' } }], 'battle'); });
  g.on('unitDestroyed', async (gg, dead) => { if (dead === pt && U.alive(u).includes(bm) && u.location === 'battlefield') await pick(gg); });
  return null; }, norm('Interdiction Team')]);
ENH_BESP.push([/^resurrection protocols$/i, async (g, u, en, bm) => {   // «The first time the bearer is destroyed, roll one D6 at the end of the phase. On a 2+, set the bearer back up as close as possible to where it was destroyed and not within Engagement Range of any enemy units, with D3 wounds remaining»
  let done = false;
  g.on('modelDestroyed', async (gg, dm) => { if (done || dm !== bm) return; done = true;
    (gg.endPhaseGains ||= []).push({ revive: dm, unit: u, player: u.owner, name: en.name, th: 2, wounds: null, wExpr: 'D3' }); await gg.notify(`${en.name}: ${bm.name || u.name} ha sido destruido por primera vez; al final de la fase tirarás D6 (2+) para volver a colocarlo con D3 heridas.`, u.owner); });
  return null; }, norm('Tomb Ship Complement')]);
ENH_BESP.push([/^psi-spoor sensitivity$/i, async (g, u, en, bm) => {   // «Each time the bearer declares a charge, it can target enemy units that are not visible to it» (baHuntFn: objetivos de carga adicionales aunque no sean visibles)
  const prev = u.flags.baHuntFn; u.flags.baHuntFn = e => (prev ? prev(e) : false) || (!bm.destroyed && U.alive(u).includes(bm) && e.owner !== u.owner); return null; }, norm('Infestation Swarm')]);
ENH_BESP.push([/^astral predation$/i, async (g, u, en, bm) => {   // «Once per battle, in your Movement phase, when the bearer is selected to move: select one closed Hatchway; until the end of the phase the bearer can move through it as if it was open (it remains closed)»
  const p = u.owner; let used = false; const sc = () => g.scenario;
  g.on('unitSelectedToMove', async (gg, x, type, who) => { if (used || x !== u || who !== p || gg.phase !== 'movement' || !U.alive(u).includes(bm)) return;
    const cl = ((sc() && sc().hatchways) || []).filter(h => !h.open); if (!cl.length) return;
    const names = cl.map((h, i) => 'Hatchway ' + (h.id ?? i)), c = await gg.ask('selectAbilityMode', p, { options: ['No usar', ...names], reason: en.name + ' (una vez por batalla): Hatchway cerrado que podrá atravesar' }, () => 'No usar'); const ix = names.indexOf(c); if (ix < 0) return;
    used = true; u.flags.baThroughHatch = cl[ix]; await gg.notify(`${en.name}: ${u.name} puede atravesar el ${names[ix]} (sigue cerrado) hasta el final de la fase.`, p);
    const f = async () => { delete u.flags.baThroughHatch; gg.hooks.endOfPhase = (gg.hooks.endOfPhase || []).filter(h => h !== f); }; gg.on('endOfPhase', f); });
  return null; }, norm('Fateseekers')]);
const baBSTest = async (gg, e, mod, p, why) => { const roll = gg.dice.twoD6() + mod, lds = U.alive(e).map(m => m.prof.Ld).filter(x => x != null), ok = lds.some(l => roll >= l);
  await gg.notify(`${why}: test de Battle-shock de ${e.name}: ${roll} → ${ok ? 'superado' : 'fallado; la unidad está en battle-shock'}.`, p); if (!ok) { e.battleShocked = true; await gg.trigger('battleShockFailed', e); } return ok; };
ENH_BESP.push([/^primary detonator$/i, async (g, u, en, bm) => {   // «Once per battle, when an enemy unit opens a closed Hatchway, if the bearer is on the battlefield, it can use this: roll one D6: 3-4 → that enemy unit suffers 1 mortal wound; 5+ → 2»
  const p = u.owner; let used = false;
  g.on('hatchwayOpened', async (gg, ou, h, who) => { if (used || ou.owner === p || !U.alive(u).includes(bm) || u.location !== 'battlefield' || !U.alive(ou).length) return;
    if (!(await gg.ask('useOncePerBattle', p, { unit: u, ability: en.name, text: `${ou.name} abre un Hatchway cerrado: tira un D6 (3-4: 1 herida mortal; 5+: 2)` }, () => true))) return; used = true;
    const r = gg.dice.d6(), mw = r >= 5 ? 2 : r >= 3 ? 1 : 0; await gg.notify(`${en.name}: tirada ${r} → ${ou.name} sufre ${mw} herida(s) mortal(es).`, p); if (mw) { await require('./attack').mortalWoundsA(gg.ctx(), ou, mw); await gg.flushDestroyed(); } });
  return null; }, norm('Cult Unveiled')]);
ENH_BESP.push([/^living battering ram$/i, async (g, u, en, bm) => {   // «Each time the bearer attempts to operate a closed Hatchway, your opponent cannot try to prevent it. In addition, each time the bearer opens a Hatchway, each enemy unit within 6" of that Hatchway and wholly on the opposite side of it from the bearer must take a Battle-shock test»
  const p = u.owner, B9 = require('./boarding'); u.flags.baNoPrevent = true;
  g.on('hatchwayOpened', async (gg, ou, h, who) => { if (ou !== u || !U.alive(u).includes(bm)) return;
    for (const e of gg.units.filter(x => x.owner !== p && x.location === 'battlefield' && U.alive(x).length && gg.unitHatchDist(x, h) <= 6 + 1e-9 && B9.unitsWhollyOpposite(x, u, h))) await baBSTest(gg, e, 0, p, en.name); });
  return null; }, norm('Ramship Raiders')]);
const baAfterShotPick = (en, bm, u, mkOps, kind) => async (gg, su) => { if (su !== u || bm.destroyed || !U.alive(u).includes(bm)) return; const p = u.owner;
  const tg = [...(su.flags.hitUnits || [])].filter(t => t.owner !== p && U.alive(t).length); if (!tg.length) return;
  const c = tg.length === 1 ? tg[0] : await gg.ask('selectEnemyUnit', p, { options: tg, units: tg, reason: en.name + ': unidad enemiga impactada' }, () => tg[0]); const e = tg.includes(c) ? c : tg[0];
  mkEff(gg, p, en.name, e, mkOps(), kind); await gg.notify(`${en.name}: efecto sobre ${e.name}.`, p); };
ENH_BESP.push([/^mutagenic flames$/i, async (g, u, en, bm) => {   // «In your Shooting phase, after the bearer has shot, select one enemy unit hit: until the start of your next Shooting phase, each time a model in that unit makes an attack, subtract 1 from the Hit roll»
  g.on('afterShooting', baAfterShotPick(en, bm, u, () => [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: -1 }], 'nextShoot')); return null; }, norm('Pandaemoniac Inferno')]);
ENH_BESP.push([/^omni-structural auspex$/i, async (g, u, en, bm) => {   // «after the bearer has shot, select one enemy unit hit: until the end of the phase, each time a friendly ADEPTUS ASTARTES model (excluding CHARACTER) attacks that unit, improve AP by 1»
  const p = u.owner; g.on('afterShooting', async (gg, su) => { if (su !== u || bm.destroyed || !U.alive(u).includes(bm)) return; const tg = [...(su.flags.hitUnits || [])].filter(t => t.owner !== p && U.alive(t).length); if (!tg.length) return;
    const c = tg.length === 1 ? tg[0] : await gg.ask('selectEnemyUnit', p, { options: tg, units: tg, reason: en.name + ': unidad enemiga impactada' }, () => tg[0]); const e = tg.includes(c) ? c : tg[0];
    for (const x of gg.units.filter(y => y.owner === p && y.location === 'battlefield' && U.alive(y).length && kwHas(y, 'ADEPTUS ASTARTES'))) mkEff(gg, p, en.name, x, [{ k: 'atk.mod', scope: 'all', stat: 'ap', n: 1, cond: { fn: (g2, att, mod, tgt) => tgt === e && !U.modelKw(mod).includes('CHARACTER') } }], 'phase');
    await gg.notify(`${en.name}: los modelos ADEPTUS ASTARTES (no CHARACTER) mejoran 1 el AP de sus ataques contra ${e.name} hasta el final de la fase.`, p); });
  return null; }, norm('Pilum Strike Team')]);
ENH_BESP.push([/^dark majesty$/i, async (g, u, en, bm) => {   // «Each time the bearer ends a Charge move, select one enemy unit in Engagement Range: until the start of your next Charge phase it is stunned (−1 to Hit rolls for its attacks)»
  const p = u.owner; let cur = null;
  g.on('startOfPhase', async (gg, ph, who) => { if (ph === 'charge' && who === p && cur) { cur.forEach(endEff); cur = null; } });
  g.on('chargeMoveEnded', async (gg, cu) => { if (cu !== u || bm.destroyed || !U.alive(u).includes(bm)) return; const es = gg.engagedWith(u).filter(e => e.owner !== p && U.alive(e).length); if (!es.length) return;
    const c = es.length === 1 ? es[0] : await gg.ask('selectEnemyUnit', p, { options: es, units: es, reason: en.name + ': unidad enemiga a aturdir (−1 a impactar)' }, () => es[0]); const e = es.includes(c) ? c : es[0];
    const ef = mkEff(gg, p, en.name, e, [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: -1 }], 'battle'); (cur ||= []).push(ef || (gg.activeEffects || [])[gg.activeEffects.length - 1]); await gg.notify(`${en.name}: ${e.name} queda aturdida (−1 a impactar) hasta el inicio de tu próxima fase de Carga.`, p); });
  return null; }, norm('Champions of Chaos')]);
ENH_BESP.push([/^beseech the machine spirits$/i, async (g, u, en, bm) => {   // «At the end of the Move Units step, the bearer can attempt to operate a Hatchway visible to and within 9" of it, instead of one within 1". When doing so, if the opponent attempts to prevent it, add the bearer's Toughness to your roll-off result»
  u.flags.baOpReach = { bm, d: 9 }; return null; }, norm('Machine Cult')]);
ENH_BESP.push([/^remote lockdown$/i, async (g, u, en, bm) => {   // «Once per battle round, when an enemy unit attempts to operate a Hatchway within 9" of and visible to the bearer, it can attempt to prevent it as if the bearer was within 1" of that Hatchway»
  const p = u.owner, B9 = require('./boarding'), G9 = require('./geom'); let lastRound = -1;
  (g.baExtraBlockers ||= []).push((ou, h, pl) => { if (ou.owner === p || lastRound === g.round || !U.alive(u).includes(bm) || u.location !== 'battlefield' || B9.dist(bm, h) > 9 + 1e-9 || !B9.hatchVisibleTo({ ...u, models: [bm] }, h, g.scenario)) return [];
    lastRound = g.round; return [u]; });
  return null; }, norm('Electromartyrs')]);
ENH_BESP.push([/^virulent corruption$/i, async (g, u, en, bm) => {   // «Each time an enemy unit within Engagement Range of the bearer is selected to Fall Back, its models must take Desperate Escape tests as if their unit was Battle-shocked (−1 to each if also Battle-shocked by other means)»
  u.flags.forceDesperateOnEnemies = true; u.flags.hazardMinusShocked = true; return null; }, norm('Rotten and Rusted')]);
ENH_BESP.push([/^clavitine reliquary$/i, async (g, u, en, bm) => {   // «In your Movement phase, each time the bearer is selected to make a Normal or Advance move, if it is within 1" of a Hatchway, it can attempt to operate that Hatchway. If it does, it cannot attempt to operate a Hatchway again this turn»
  const p = u.owner;
  g.on('unitSelectedToMove', async (gg, x, type, who) => { if (x !== u || who !== p || gg.phase !== 'movement' || !['normal', 'advance'].includes(type) || !U.alive(u).includes(bm) || gg.engaged(u)) return;
    const used = (gg._hatchUsed ||= {}), key = gg.round + ':' + gg.turn; if (used._k !== key) { for (const k of Object.keys(used)) delete used[k]; used._k = key; } if (used[u.id]) return;
    const hs = (gg.hatchesNear ? gg.hatchesNear(u, 1) : []).filter(h => !(gg.baHatchError && gg.baHatchError(h, u, p))); if (!hs.length) return;
    const names = hs.map((h, i) => (h.open ? 'Cerrar ' : 'Abrir ') + 'Hatchway ' + (h.id ?? i)), c = await gg.ask('selectAbilityMode', p, { options: ['No intentar', ...names], reason: en.name + ': intentar operar un Hatchway a 1" antes de mover' }, () => 'No intentar'); const ix = names.indexOf(c); if (ix < 0) return;
    used[u.id] = 1; await gg.operateHatchway(u, p, hs[ix]); });
  return null; }, norm('Boarding Strike')]);
ENH_BESP.push([/^runes of sanctuary(?: \(psychic\))?$/i, async (g, u, en, bm) => {   // «Once per turn, in your opponent's Shooting phase, when a friendly AELDARI unit within 9" of and visible to the bearer is selected as the target of a ranged attack, the bearer can use this: until the end of the phase, each time an attack targets that unit, worsen its AP by 1»
  const p = u.owner, G9 = require('./geom'), T9 = require('./terrain'); let last = null;
  g.on('targetsSelected', async (gg, att, targets, o) => { if (att.owner === p || gg.phase !== 'shooting' || (o && o.kind === 'fight') || !U.alive(u).includes(bm) || u.location !== 'battlefield' || last === gg.round + ':' + gg.turn) return;
    const cs = targets.filter(t => t.owner === p && kwHas(t, 'AELDARI') && U.alive(t).some(m => G9.hdist(m, bm) <= 9 + 1e-9 && T9.visible(bm, m, gg.env()))); if (!cs.length) return;
    const c = cs.length === 1 ? cs[0] : await gg.ask('selectFriendlyUnit', p, { units: cs, reason: en.name + ': unidad AELDARI objetivo (AP de los ataques −1 hasta fin de fase)', optional: true }, () => cs[0]); if (!c || !cs.includes(c)) return;
    if (cs.length === 1 && !(await gg.ask('useOncePerBattle', p, { unit: u, ability: en.name, text: `Empeora 1 el AP de los ataques contra ${c.name} hasta el final de la fase (una vez por turno)` }, () => true))) return;
    last = gg.round + ':' + gg.turn; mkEff(gg, p, en.name, c, [{ k: 'def.mod', stat: 'ap', n: -1 }], 'phase'); await gg.notify(`${en.name}: los ataques contra ${c.name} empeoran 1 su AP hasta el final de la fase.`, p); });
  return null; }, norm('Khaine’s Arrow')]);
ENH_BESP.push([/^the vratine aquila(?: \(aura\))?$/i, async (g, u, en, bm) => {   // «While a friendly ANATHEMA PSYKANA unit is within 3" of the bearer, models in that unit have a 4+ invulnerable save»
  const p = u.owner, G9 = require('./geom'), live = new Map(); const alive = x => x.location === 'battlefield' && U.alive(x).length;
  const refresh = gg => { for (const x of gg.units.filter(y => y.owner === p && kwHas(y, 'ANATHEMA PSYKANA'))) { const want = alive(x) && alive(u) && U.alive(u).includes(bm) && U.alive(x).some(m => G9.hdist(m, bm) <= 3 + 1e-9), cur = live.get(x);
      if (want && !cur) live.set(x, mkEff(gg, p, en.name, x, [{ k: 'unit.inv', x: 4 }], 'battle')); else if (!want && cur) { endEff(cur); live.delete(x); } } };
  dynRefresh(g, ['startOfBattle', 'startOfRound', 'unitMoved', 'unitSetUp', 'modelDestroyed', 'unitDestroyed', 'endOfPhase', 'unitSelectedToShoot', 'unitSelectedToFight', 'chargeMoveEnded'], refresh);
  return null; }, norm('Black Ship Guardians')]);
ENH_BESP.push([/^swollen with power$/i, async (g, u, en, bm) => {   // «Add 1 to the bearer's Toughness. … in the resulting roll off, you can re-roll your result»
  mkEff(g, u.owner, en.name, u, [{ k: 'unit.stat', stat: 'T', n: 1 }], 'battle'); u.flags.baHatchRR = true; return null; }, norm('Infernal Reavers')]);
ENH_BESP.push([/^synaptic beacon$/i, async (g, u, en, bm) => {   // «While a friendly TYRANIDS unit is within 9" of the bearer (ignoring Walls and closed Hatchways), that unit is within Synapse Range»
  const G9 = require('./geom'); (g.synapseExt ||= []).push(x => x.owner === u.owner && x !== u && U.alive(u).includes(bm) && U.alive(x).some(m => G9.hdist(m, bm) <= 9 + 1e-9)); return null; }, norm('Biotide')]);
ENH_BESP.push([/^voice of the octed$/i, async (g, u, en, bm) => {   // «Each time the bearer's unit makes a Dark Pact, … weapons … gain both abilities conferred by that Dark Pact»
  g.on('darkPactMade', async (gg, x) => { if (x !== u || !U.alive(u).includes(bm)) return; x.flags.darkPactBoth = x.flags.pactMade; x.flags.darkPactBothAll = x.flags.pactMade; }); return null; }, norm('Infernal Reavers')]);
ENH_BESP.push([/^lathimon[’']s flock$/i, async (g, u, en, bm) => {   // «IMPERIAL NAVY BREACHERS units from your army gain the Infiltrators ability» (el orden de despliegue lo resuelve deployArmies)
  for (const x of g.units.filter(y => y.owner === u.owner && kwHas(y, 'IMPERIAL NAVY BREACHERS'))) mkEff(g, u.owner, en.name, x, [{ k: 'unit.abil', abil: 'INFILTRATORS' }], 'battle'); return null; }, norm('Voidship’s Company')]);
ENH_BESP.push([/^predestined champion$/i, async (g, u, en, bm) => {   // «While the bearer is on the battlefield, you are considered to control one additional objective marker for the purposes of the Twisting Fate army rule»
  ((g.baExtraObjFns ||= {})[u.owner] ||= []).push(() => u.location === 'battlefield' && U.alive(u).includes(bm)); return null; }, norm('Fateseekers')]);
ENH_BESP.push([/^chosen of khorne$/i, async (g, u, en, bm) => {   // «Once the bearer has destroyed one or more enemy units, … each time you make a Blessings of Khorne roll, if the bearer is on the battlefield, you can re-roll all of the dice»
  let done = false; g.on('unitDestroyed', async (gg, x) => { if (x.owner !== u.owner && (x.models || []).some(m => m.killedByAtk && m.killedByAtk.attackerModel === bm)) done = true; });
  (g.blessingsRerollAll ||= []).push(async () => done && u.location === 'battlefield' && U.alive(u).includes(bm) && !!(await g.ask('selectAbilityMode', u.owner, { options: ['No repetir', 'Repetir todos los dados'], reason: 'Chosen of Khorne: repetir todos los dados de la tirada de Blessings of Khorne (debes repetirlos todos)' }, () => 'No repetir').then(r => String(r).startsWith('Repetir')))); return null; }, norm('Boarding Butchers')]);
ENH_BESP.push([/^tellyporta$/i, async (g, u, en, bm) => {   // «select one MEGANOBZ unit from your army. Until the end of the battle, models in that unit have the Deep Strike ability»
  const cands = g.units.filter(x => x.owner === u.owner && U.alive(x).length && kwHas(x, 'MEGANOBZ')); if (!cands.length) return null;
  const c = await g.ask('selectFriendlyUnit', u.owner, { units: cands, reason: 'Tellyporta: la unidad MEGANOBZ elegida gana Deep Strike hasta el final de la batalla' }, () => cands[0]); const t = cands.includes(c) ? c : cands[0];
  for (const mm of t.models) { mm.mods = mm.mods || {}; mm.mods.deepStrike = true; } t.flags.deepStrikeGained = 'Tellyporta'; await g.notify(`Tellyporta: ${t.name} gana la habilidad Deep Strike hasta el final de la batalla.`, u.owner); return null; }, norm('Kaptin Killers')]);
ENH_BESP.push([/^vile surgeon$/i, async (g, u, en, bm) => {   // «The bearer's Haemonculus tools and scissorhands have a Damage characteristic of 3 while targeting CHARACTER units»
  mkEff(g, u.owner, en.name, u, [{ k: 'atk.mod', scope: 'melee', stat: 'dset', n: 3, onlyModel: bm, wname: '^haemonculus tools and scissorhands$', cond: { fn: (game, attacker, model, target) => !!target && U.unitKeywords(target).has('CHARACTER') } }], 'battle'); return null; }, norm('Painbringers')]);
ENH_BESP.push([/^warp mastery$/i, async (g, u, en, bm) => { bm.mods = bm.mods || {}; bm.mods.rrAttCountPsy = true; return null; }, norm('Chosen Cabal')]);   // repetir la tirada del nº de ataques de las armas [PSYCHIC] del portador
ENH_BESP.push([/^master saboteur$/i, async (g, u, en, bm) => {   // la primera vez en la batalla que el ejército rival hace Secure un marcador (con el portador en el campo): D6, 3+ → no queda Secured
  const p = u.owner; let used = false; g.on('startOfBattle', async gg => { for (const ob of ((gg.scenario && gg.scenario.objectives) || [])) { if (ob._msHooked) continue; ob._msHooked = true; let val = ob.secured; const prevDesc = Object.getOwnPropertyDescriptor(ob, 'secured');
    Object.defineProperty(ob, 'secured', { configurable: true, enumerable: true, get: () => val, set: v => { if (!used && v === 1 - p && val !== v && U.alive(u).includes(bm) && u.location === 'battlefield') { used = true; const r = gg.dice.d6(); gg.notify(`${en.name}: tirada ${r} (${r >= 3 ? 'el marcador no queda Secured' : 'sin efecto'}).`, p); if (r >= 3) return; } val = v; } }); } }); return null; }, norm('Cult Unveiled')]);
const bespFor = (u, en) => ENH_BESP.find(([re, , det]) => re.test(String(en.name).replace(/’/g, "'").replace(/[\u2010-\u2015]/g, '-').replace(/\s*\((?:aura|upgrade)\)\s*$/i, '')) && (!det || det === norm(u.enhancement && u.enhancement.detachment)));
async function installEnhBesp(game, u, en, bm) { const b = bespFor(u, en); return b ? await b[1](game, u, en, bm) : null; }
function installEnhancements(game) {
  for (const u of game.units) if (u.enhancement && !u._enhDone) {
    const en = findEnhancement(u.enhancement.detachment, u.enhancement.name, !!(game.scenario && game.scenario.boarding)); if (!en) continue; u._enhDone = true;
    if (bespFor(u, en)) { game._enhPending = (game._enhPending || []).concat([[u, en]]); const bm0 = U.alive(u).find(x => U.modelKw(x).includes('CHARACTER')) || U.alive(u)[0]; const pr = installEnhBesp(game, u, en, bm0).then(r => { if (r && r.ops && r.ops.length) { const eff = { ops: r.ops, target: u, player: u.owner, stratagem: 'Mejora: ' + en.name, undo: [], duration: 'battle' }; (game.activeEffects ||= []).push(eff); E.applyOps(game, eff); } }); (game._enhPromises ||= []).push(pr); continue; }
    const r = parseEnhancement(en.text); if (!r.ops.length) { u.enhancement.pending = true; continue; }
    const bm = U.alive(u).find(x => U.modelKw(x).includes('CHARACTER')) || U.alive(u)[0];
    const bearerOnly = /\b(?:the bearer|this model|the \[?bearer\]?)\b/i.test(en.text) && !/\b(?:the bearer|this model)(?:’|')?s? unit\b/i.test(en.text) && !/leading/i.test(en.text);
    const ops = r.ops.filter(o => !o.k.startsWith('bearer.')).map(o => ({ ...o, ...(bearerOnly && bm && /^(?:atk\.|wep\.A|def\.dmg$)/.test(o.k) ? { onlyModel: bm } : {}) })); const eff = { ops, target: u, player: u.owner, stratagem: 'Mejora: ' + en.name, undo: [], duration: 'battle' };
    game.activeEffects = game.activeEffects || []; game.activeEffects.push(eff); E.applyOps(game, eff);
    for (const o of r.ops) if (o.k.startsWith('bearer.')) { const m = U.alive(u).find(x => U.modelKw(x).includes('CHARACTER')) || U.alive(u)[0]; if (!m) continue; const st = o.k.slice(7); if (st === 'W') { m.prof.W += o.n; m.wounds += o.n; } else if (st === 'T' || st === 'M' || st === 'OC') m.prof[st] = (m.prof[st] || 0) + o.n; else if (st === 'OCset') m.prof.OC = o.v; else if (st === 'Inv') { if (m.prof.InSv == null || o.v < m.prof.InSv) m.prof.InSv = o.v; } else if (st === 'Ld' || st === 'Sv') m.prof[st] = o.v; }
    if (r.unparsed.length) u.enhancement.pending = true;
  }
}

// Asignación de mejoras al montar el ejército: hasta 3, una por unidad, cada mejora una sola vez, no EPIC HERO.
// (El núcleo no fija estos límites; se siguen los habituales del juego. Restricción de la carta: «[KW] / [KW] model|unit only (excluding …)».)
const MAX_ENH = 3;
function enhEligible(u, en) {
  const uk = U.unitKeywords(u), r = String(en.restriction || '');
  if (uk.has('EPIC HERO')) return false;
  if (((u.sheet && u.sheet.rules && u.sheet.rules.abilities) || (u.rules && u.rules.abilities) || []).some(a => /cannot be given (?:an )?enhancements?/i.test(String(a && a.text || '')))) return false;   // A Class of Their Own, Loyal Protector…
  { const lm = /^(LEADER|SUPPORT):\s*([^\n]+)\n([\s\S]+)$/i.exec(r.trim());   // «LEADER: A, B⏎KW model only»: el portador es un líder (KW…) unido a una de las unidades A/B (exige unidades ya unidas)
    if (lm) { const nm = x => String(x).toUpperCase().replace(/[‘’']/g, '’').trim(), lead = lm[2].split(/,\s*|\s+or\s+/i).map(nm), comps = u.components || [];
      const body = comps.filter(c => c.role === 'bodyguard'), ldrs = comps.filter(c => c.role === lm[1].toLowerCase());
      if (!body.some(c => lead.includes(nm(c.unit && c.unit.name || c.name || '')))) return false;
      return ldrs.some(c => { const ck = new Set([...U.unitKeywords(c.unit || {}), nm(c.unit && c.unit.name || c.name || '')]); return plainRestrictionOk(ck, lm[3].trim()); }); } }
  const ukn = new Set([...uk, String(u.name || '').toUpperCase(), ...(u.components || []).map(c => String(c.unit && c.unit.name || '').toUpperCase())]);
  if (!/unit only/i.test(r) && !uk.has('CHARACTER')) return false;
  const [inc, exc] = r.replace(/\b(?:model|unit)s? only\.?/i, '').split(/\(excluding/i);
  const has = k => uk.has(k) || k.split(' ').every(w => uk.has(w));
  const need = KW(inc || ''); if (need.length && !need.some(has)) return false;
  if (exc && KW(exc).some(has)) return false;
  if (!need.length) return plainRestrictionOk(ukn, r);
  return true;
}
// Restricciones de Wahapedia en texto plano («ADEPTUS CUSTODES INFANTRY model only.», «A or B model only.», «… (excluding X)»): alternativas separadas por coma/«or»; cada una es un conjunto de palabras clave (todas obligatorias)
function plainRestrictionOk(uk, r) {
  const norm = x => String(x).toUpperCase().replace(/[‘’']/g, '’').replace(/[\u2010-\u2015]/g, '-').trim();
  const U2 = new Set([...uk].map(norm)); if (uk.__name) U2.add(norm(uk.__name));
  const phrase = ph => { const w = norm(ph).split(/\s+/).filter(Boolean); if (!w.length) return true; const memo = {}; const can = i => { if (i === w.length) return true; if (i in memo) return memo[i]; let ok = false; for (let j = w.length; j > i && !ok; j--) if (U2.has(w.slice(i, j).join(' ')) && can(j)) ok = true; return (memo[i] = ok); }; return can(0); };
  if (!/^[A-Z0-9’'\-\/, ]+(?:\s+or\s+[A-Z0-9’'\-\/ ]+)*\s+(?:(?:model|unit)s?\s+)?only\.?(?:\s*\(excluding [^)]*\))?$/.test(String(r || '').trim().replace(/[‘’]/g, '’').replace(/'/g, '’')) && !/^[A-Za-z’' \-\/,]+ only\.?$/.test(String(r || '').trim())) return true;   // texto sucio (frases, «LEADER:», «equipped with»): no se filtra
  let t = String(r || '').replace(/\b(?:model|unit)s?\s+only\.?/i, '').replace(/\s+only\.?\s*$/i, '').trim(); if (!t) return true;
  const m = /\((?:excluding|excludes?)\s+([^)]*)\)/i.exec(t); let exc = []; if (m) { exc = m[1].split(/,\s*|\s+or\s+/i).map(x => x.trim()).filter(Boolean); t = t.replace(m[0], '').trim(); }
  const alts = t.split(/\s*[,\/]\s*|\s+or\s+/i).map(x => x.trim()).filter(Boolean);
  if (alts.length && !alts.some(a => phrase(a))) return false;
  if (exc.some(x => phrase(x))) return false;
  return true;
}
// Boarding Actions: «Up to two CHARACTER models (excluding EPIC HERO) can be given one Enhancement each»; la de un destacamento BA solo a una unidad con la palabra clave de la facción de ese destacamento.
function baEnhEligible(u, en) {
  const uk = U.unitKeywords(u); if (!uk.has('CHARACTER') || uk.has('EPIC HERO')) return false;
  if (((u.sheet && u.sheet.rules && u.sheet.rules.abilities) || (u.rules && u.rules.abilities) || []).some(a => /cannot be given (?:an )?enhancements?/i.test(String(a && a.text || '')))) return false;
  if (!en._fac) return true; const N = x => String(x).replace(/[\u2019']/g, '').replace(/-/g, ' ').toUpperCase().trim();
  const MAP = { 'SPACE MARINES': ['ADEPTUS ASTARTES'], 'CHAOS SPACE MARINES': ['HERETIC ASTARTES'], 'IMPERIAL AGENTS': ['AGENTS OF THE IMPERIUM'], 'CHAOS DAEMONS': ['LEGIONES DAEMONICA'] };
  const fk = N(en._fac), want = MAP[fk] || [fk, fk.replace(/S$/, '')]; return [...uk].some(k => want.includes(N(k)));
}
async function assignEnhancements(game) {
  for (let p = 0; p < game.players.length; p++) {
    const dets = game.players[p].detachments || (game.players[p].detachment ? [game.players[p].detachment] : []); if (!dets.length) continue;
    const BA = !!(game.scenario && game.scenario.boarding);
    const d = BA ? { name: dets.join(' / '), enhancements: [...dets.flatMap(det => ((baDet(det) || {}).enhancements || []).map(en => ({ ...en, _det: baDet(det).name, _fac: baDet(det).faction }))), ...BA_ENH_GENERIC.map(en => ({ ...en, _det: BA_GEN_DET }))] } : { name: dets.join(' / '), enhancements: dets.flatMap(det => { const r = require('./detachments_raw.json').find(x => fuzz(x.name) === fuzz(det)); return r ? (r.enhancements || []).filter(en => game.edition !== '10e' || !/11e/.test(String(en.src || ''))) : []; }) }; if (!d.enhancements.length) continue;
    const mine = game.units.filter(u => u.owner === p);
    const used = new Set(mine.filter(u => u.enhancement).map(u => fuzz(u.enhancement.name)));
    let count = mine.filter(u => u.enhancement).length;
    const MAXE = BA ? 2 : (require('./muster').BATTLE_SIZES[String(game.battleSize || '').toUpperCase()] || {}).enhancements ?? MAX_ENH;   // BA: hasta dos CHARACTER (no EPIC HERO), una mejora cada una
    while (count < MAXE) {
      const opts = [];
      for (const en of d.enhancements) { if (used.has(fuzz(en.name))) continue; const us = mine.filter(u => !u.enhancement && U.alive(u).length && (BA ? baEnhEligible(u, en) : enhEligible(u, en))); if (us.length) opts.push({ enhancement: en, units: us }); }
      if (!opts.length) break;
      const pick = game.ask ? await game.ask('assignEnhancement', p, { detachment: d.name, options: opts, remaining: MAXE - count }, () => null) : null;
      if (!pick || !pick.enhancement || !pick.unit) break;
      const o = opts.find(x => fuzz(x.enhancement.name) === fuzz(pick.enhancement.name || pick.enhancement)); if (!o || !o.units.includes(pick.unit)) break;
      pick.unit.enhancement = { detachment: BA ? (o.enhancement._det || d.name) : d.name, name: o.enhancement.name }; used.add(fuzz(o.enhancement.name)); count++;
      await game.notify(`${pick.unit.name} lleva la mejora ${o.enhancement.name}.`, p);
    }
  }
}
// EMPEROR'S CHILDREN — Internal Rivalries: «At the start of the battle, your WARLORD's unit is your army's Favoured Champions. The first time in each player's turn that an EMPEROR'S CHILDREN CHARACTER unit from your army destroys an enemy unit, after resolving all of its attacks, that CHARACTER unit becomes your army's new Favoured Champions, replacing the old one. Each time a model in your army's Favoured Champions unit makes an attack, you can re-roll the Wound roll.» (no implementado: ignorar modificadores a Move/Advance/Charge de los CHARACTER)
RULES[norm('Internal Rivalries')] = {
  install(game, p) {
      const pl = game.players[p]; const isEC = u => U.unitKeywords(u).has('EMPEROR’S CHILDREN') || U.unitKeywords(u).has("EMPEROR'S CHILDREN") || U.unitKeywords(u).has('EMPERORS CHILDREN');
      pl.favoured = null; let pend = null; const done = new Set();
      game.isFavoured = (u) => !!u && game.players[u.owner].favoured === u;
      const setFav = async (u, why) => { pl.favoured = u; await game.notify(`Internal Rivalries: ${u.name} es ahora tus Favoured Champions${why ? ' (' + why + ')' : ''}.`, p); };
      game.on('startOfRound', async () => { if (pl.favoured || !pl.warlordUnit || game.round !== 1) return; await setFav(pl.warlordUnit, 'unidad de tu WARLORD'); });
      game.on('unitDestroyed', async (g, dead) => { const k = g.curAttacker; if (!k || k.owner !== p || dead.owner === p || !isEC(k) || !U.unitKeywords(k).has('CHARACTER') || done.has(g.turn)) return; pend = k; });
      const flush = async (g, u) => { if (!pend || u !== pend || done.has(g.turn)) return; done.add(g.turn); pend = null; if (pl.favoured !== u) await setFav(u, 'destruyó una unidad enemiga'); };
      game.on('unitAttacksDone', flush); game.on('afterFight', flush);
      game.on('startOfBattle', async () => {   // re-roll de heridas para la unidad Favoured Champions
        for (const u of game.units) if (u.owner === p && isEC(u) && U.unitKeywords(u).has('CHARACTER')) { const eff = { ctx: null, stratagem: 'Internal Rivalries', player: p, target: u, round: game.round, turn: game.turn, phase: game.phase, text: 'Favoured Champions', ops: [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 'all' }], duration: 'battle', undo: [], alive: () => game.players[p].favoured === u }; (game.activeEffects ||= []).push(eff); E.applyOps(game, eff); } });
  },
};

// ---- Plague Legion / Melancholic Miasma: «While an enemy unit is within 9" of one or more LEGIONES DAEMONICA NURGLE units from your army, that enemy unit is within your army's Shadow of Chaos. In each player's Command phase, select one enemy unit within your army's Shadow of Chaos. That unit must take a Battle-shock test.» ----
RULES[norm('Plague Legion')] = {
  install(game, p) {
    const G = require('./geom');
    const near = u => u.owner !== p && game.units.some(b => b.owner === p && b.location === 'battlefield' && U.alive(b).length && U.unitKeywords(b).has('LEGIONES DAEMONICA') && U.unitKeywords(b).has('NURGLE') && U.alive(b).some(bm => U.alive(u).some(um => G.hdist(bm, um) <= 9 + 1e-9)));
    game.on('startOfBattle', async () => { const sh = game.shadowOfChaos && game.shadowOfChaos[p]; if (sh) sh.ext.push(near); });
    game.on('startOfCommand', async () => {   // en la fase de Mando de cada jugador
      const sh = game.shadowOfChaos && game.shadowOfChaos[p]; if (!sh) return;
      const foes = game.units.filter(f => f.owner !== p && f.location === 'battlefield' && U.alive(f).length && sh.within(f)); if (!foes.length) return;
      const c = await game.ask('selectEnemyUnit', p, { units: foes, reason: 'Melancholic Miasma' }, () => foes[0]); const t = foes.includes(c) ? c : foes[0];
      await game.notify(`Melancholic Miasma: ${t.name} debe hacer un test de Battle-shock.`, p);
      const r = U.battleShockRoll(t, game.dice); await game.notify(`${t.name}: test de Battle-shock ${r.roll} → ${r.success ? 'superado' : 'fallado'}.`, p); if (!r.success) await game.trigger('battleShockFailed', t);
      const pw = game.players[p].plagueWoes;   // Plague Of Woes
      if (pw && pw.unit.location === 'battlefield' && U.alive(pw.unit).length) {
        const others = game.units.filter(f => f !== t && f.owner !== p && f.location === 'battlefield' && U.alive(f).length && U.alive(f).some(fm => U.alive(pw.unit).some(pm => G.hdist(fm, pm) <= pw.dist + 1e-9))); if (others.length) {
          const c2 = await game.ask('selectEnemyUnit', p, { units: others, reason: 'Plague Of Woes' }, () => others[0]); const t2 = others.includes(c2) ? c2 : others[0];
          await game.notify(`Plague Of Woes: ${t2.name} debe hacer un test de Battle-shock.`, p); const r2 = U.battleShockRoll(t2, game.dice); await game.notify(`${t2.name}: test de Battle-shock ${r2.roll} → ${r2.success ? 'superado' : 'fallado'}.`, p); if (!r2.success) await game.trigger('battleShockFailed', t2); } }
    });
  },
};
// ---- Renegade Warband / Vendetta ----
RULES[norm('Renegade Warband')] = {
  install(game, p) {
    const E2 = require('./effects'); game.players[p].vendetta = null;
    game.on('startOfCommand', async (g, who) => {
      if (who !== p) return; const foes = game.units.filter(f => f.owner !== p && f.location === 'battlefield' && U.alive(f).length); if (!foes.length) return;
      const old = game.players[p].vendetta; if (old) delete old.flags.vendettaOf;
      const c = await game.ask('selectEnemyUnit', p, { units: foes, reason: 'Vendetta' }, () => foes[0]); const t = foes.includes(c) ? c : foes[0];
      await game.notify(`Vendetta: ${t.name} va a ser tu Vendetta target hasta tu próxima fase de Mando.`, p); t.flags.vendettaOf = p; game.players[p].vendetta = t;
    });
    game.on('startOfBattle', async () => {   // HERETIC ASTARTES (sin DAMNED): re-roll de impactar contra el Vendetta target
      for (const u of game.units) if (u.owner === p && U.unitKeywords(u).has('HERETIC ASTARTES') && !U.unitKeywords(u).has('DAMNED')) { const eff = { ctx: null, stratagem: 'Vendetta', player: p, target: u, round: game.round, turn: game.turn, phase: game.phase, text: 'Vendetta', ops: [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all', cond: { tflag: 'vendettaOf', tflagVal: 'self' } }], duration: 'battle', undo: [] }; (game.activeEffects ||= []).push(eff); E2.applyOps(game, eff); } });
  },
};
// ---- Hexwarp Thrallband / Flow of Magic: «Your deployment zone is always within your army's Flow of Magic. At the start of any phase, if you control at least half of the objective markers within No Man's Land [/ your opponent's deployment zone], until the end of that phase, that area is within your army's Flow of Magic. Each time a THOUSAND SONS model from your army makes a Psychic Attack, re-roll a Wound roll of 1. If such a model is wholly within your army's Flow of Magic, each time it makes a Psychic Attack, add 1 to the Wound roll instead.» ----
RULES[norm('Hexwarp Thrallband')] = {
  install(game, p) {
    const cache = {};
    const zones = () => { const key = game.turn + ':' + game.phase; if (cache.key === key) return cache.z; const z = { own: true, nml: false, opp: false }; cache.key = key; cache.z = z;
      if (!game.areaPred || !game.scenario) return z; const pz = game.areaPred('zone', p), oz = game.areaPred('zone', 1 - p), os = (game.scenario.objectives || []);
      const nm = os.filter(o => !pz(o.y, o.x) && !oz(o.y, o.x)), od = os.filter(o => oz(o.y, o.x)); const half = l => l.length > 0 && l.filter(o => o.controller === p).length * 2 >= l.length; z.nml = half(nm); z.opp = half(od); return z; };
    const pred = () => { const z = zones(), pz = game.areaPred('zone', p), oz = game.areaPred('zone', 1 - p); return (x, y) => (z.own && pz(x, y)) || (z.opp && oz(x, y)) || (z.nml && !pz(x, y) && !oz(x, y)); };
    const fm = game.flowOfMagic = game.flowOfMagic || {};
    fm[p] = { within: u => !!game.areaPred && u.location === 'battlefield' && game.unitWithin(U.alive(u), pred()), wholly: (u, ms) => !!game.areaPred && game.unitWhollyWithin(ms || U.alive(u), pred()) };
    game.on('startOfBattle', async () => {
      for (const u of game.units) if (u.owner === p && U.unitKeywords(u).has('THOUSAND SONS')) {
        const mk = ops => { const eff = { ctx: null, stratagem: 'Flow of Magic', player: p, target: u, round: game.round, turn: game.turn, phase: game.phase, text: 'Flow of Magic', ops, duration: 'battle', undo: [] }; (game.activeEffects ||= []).push(eff); E.applyOps(game, eff); };
        const isVeh = (att, model) => model ? U.modelKw(model).includes('VEHICLE') : U.unitKeywords(att).has('VEHICLE'), plus1 = (att, model) => !isVeh(att, model) && fm[p].wholly(att, model ? [model] : null);   // v1.7: re-roll de 1s; si el modelo (excluyendo VEHICLE) está wholly within Flow of Magic, +1 a herir EN SU LUGAR
        mk([{ k: 'atk.rr', scope: 'all', what: 'wound', v: 1, cond: { wAbil: 'PSYCHIC', fn: (g, att, model) => !plus1(att, model) } }, { k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, cond: { wAbil: 'PSYCHIC', fn: (g, att, model) => plus1(att, model) } }]);
      } });
  },
};
// ---- DEATH GUARD: mejoras (11e) ----
(function () {
  const add = (re, det, f) => ENH_BESP.push([re, f, det]); const DGK = 'DEATH GUARD';
  const E1 = (g, p, name, t, ops, dur = 'battle') => mkEff(g, p, name, t, ops, dur);
  const mine = (g, p) => g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length);
  add(/^daemon weapon of nurgle$/i, 'VIRULENT VECTORIUM', (g, u, en, bm) => ({ ops: [{ k: 'atk.crit', what: 'hit', n: 5, scope: 'melee', onlyModel: bm }] }));
  add(/^furnace of plagues$/i, 'VIRULENT VECTORIUM', (g, u, en, bm) => ({ ops: [{ k: 'atk.mod', scope: 'melee', stat: 's', n: 1, onlyModel: bm }, { k: 'atk.mod', scope: 'melee', stat: 'ap', n: 1, onlyModel: bm }, { k: 'atk.abil', scope: 'melee', abil: 'DEVASTATING WOUNDS', onlyModel: bm }] }));
  add(/^arch contaminator$/i, 'VIRULENT VECTORIUM', () => ({ ops: [{ k: 'atk.rr', what: 'wound', v: 'all', scope: 'all', cond: { fn: (g, a) => !!(g.inObjectiveRange && g.inObjectiveRange(a)) } }] }));
  add(/^revolting regeneration$/i, 'VIRULENT VECTORIUM', (g, u, en, bm) => { bm.fnp = Math.min(bm.fnp || 7, 5); return { ops: [] }; });
  add(/^eye of affliction$/i, 'MORTARIONS HAMMER', () => ({ ops: [{ k: 'atk.abil', scope: 'ranged', abil: 'IGNORES COVER', cond: { afflicted: true } }] }));
  add(/^bilemaw blight$/i, 'MORTARIONS HAMMER', (g, u) => { g.on('startOfShooting', async (gg, who) => { if (who !== u.owner || !U.alive(u).length) return; E1(gg, u.owner, 'Bilemaw Blight', u, [{ k: 'wep.R', scope: 'ranged', n: 12, wname: 'plague wind' }], 'phase'); await gg.notify('Bilemaw Blight: +12" al alcance del Plague Wind del portador hasta el final de la fase.', u.owner); }); return { ops: [] }; });
  add(/^shriekworm familiar$/i, 'MORTARIONS HAMMER', (g, u) => { u.flags.freeOverwatchPerRound = true; return { ops: [] }; });
  add(/^tendrilous emissions$/i, 'MORTARIONS HAMMER', (g, u) => { const G2 = require('./geom'); g.on('startOfBattle', async gg => { for (const v of gg.units.filter(x => x.owner === u.owner && U.unitHas(x, DGK) && U.unitHas(x, 'VEHICLE'))) E1(gg, u.owner, 'Tendrilous Emissions', v, [{ k: 'atk.rr', what: 'wound', v: 1, scope: 'all', cond: { fn: (g2, a) => U.alive(u).length && U.alive(a).some(m => U.alive(u).some(b => G2.hdist(m, b) <= 3 + 1e-9)) } }]); }); u.flags.loneOpNearVehicles = 3; return { ops: [] }; });
  add(/^fell harvester$/i, 'TALLYBAND SUMMONERS', (g, u, en, bm) => ({ ops: [{ k: 'wep.A', scope: 'melee', n: 2, onlyModel: bm }] }));
  add(/^beckoning blight$/i, 'TALLYBAND SUMMONERS', (g, u) => { const G2 = require('./geom'); g.on('startOfBattle', async gg => { for (const t of gg.units.filter(x => x.owner === u.owner && U.unitHas(x, 'PLAGUE LEGIONS'))) { const prev = t.flags.ingressMinDistFn; t.flags.ingressMinDistFn = m => (U.alive(u).length && U.alive(u).some(b => G2.hdist(m, b) + m.r <= 12 + 1e-9)) ? 6 : (prev ? prev(m) : 8); } }); return { ops: [] }; });
  add(/^talisman of burgeoning$/i, 'SHAMBLEROT VECTORIUM', (g, u) => { g.on('startOfBattle', async gg => { const pw = U.alive(u).filter(m => /poxwalker/i.test(m.name || m.prof && m.prof.name || '') || U.modelKw(m).includes('POXWALKERS')); for (const m of pw) m.prof.T += 1; if (pw.length) await gg.notify('Talisman of Burgeoning: los POXWALKERS de la unidad tienen +1 Resistencia.', u.owner); }); return { ops: [] }; });
  add(/^vile vigour$/i, 'DEATH LORDS CHOSEN', () => ({ ops: [{ k: 'unit.moveBonus', n: 1 }] }));
  add(/^face of death$/i, 'DEATH LORDS CHOSEN', (g, u) => { g.on('startOfFight', async gg => { if (!U.alive(u).length || u.location !== 'battlefield') return; const G2 = require('./geom'); const foes = gg.units.filter(e => e.owner !== u.owner && e.location === 'battlefield' && U.alive(e).length && U.alive(e).some(t => U.alive(u).some(m => G2.hdist(m, t) <= 1 + 1e-9))); for (const f of foes) { const r = U.battleShockRoll(f, gg.dice); await gg.notify(`Face of Death: ${f.name} hace test de Battle-shock ${r.roll} → ${r.success ? 'superado' : 'fallado'}.`, u.owner); if (!r.success) await gg.trigger('battleShockFailed', f); } }); return { ops: [] }; });
  add(/^warprot talisman$/i, 'DEATH LORDS CHOSEN', (g, u) => { let used = false; g.on('endOfTurn', async (gg, who) => { if (used || who === u.owner || u.location !== 'battlefield' || !U.alive(u).length) return; const G2 = require('./geom'); if (gg.units.some(e => e.owner !== u.owner && e.location === 'battlefield' && U.alive(e).some(t => U.alive(u).some(m => G2.hdist(m, t) <= 1 + 1e-9)))) return;
    const opts = ['No usar', 'Colocar en Reservas estratégicas']; const a = await gg.ask('chooseAbilityOption', u.owner, { unit: u, ability: 'Warprot Talisman', options: opts }, () => 0); const k = typeof a === 'number' ? a : opts.indexOf(a); if (k !== 1) return; used = true; u.location = 'reserves'; U.alive(u).forEach(m => { m.onBattlefield = false; }); await gg.notify(`Warprot Talisman: ${u.name} pasa a Reservas estratégicas.`, u.owner); }); return { ops: [] }; });
  add(/^insectile murmuration$/i, 'FLYBLOWN HOST', () => ({ ops: [{ k: 'atk.rr', what: 'wound', v: 1, scope: 'all', cond: { fn: (g, a, m, tgt) => { const st = g.players[a.owner].nurgle; return !!(tgt && tgt._affl); } } }] }));
  add(/^plagueveil$/i, 'FLYBLOWN HOST', () => ({ ops: [{ k: 'unit.detection', n: -3 }] }));
  add(/^parasitic woe-reaper$/i, 'CONTAGION ENGINES', (g, u) => { g.on('afterFight', async (gg, f) => { if (f !== u || !U.alive(u).length) return; const m = U.alive(u).find(x => x.wounds < x.prof.W); if (m) { const n = Math.min(gg.dice.expr('D3'), m.prof.W - m.wounds); m.wounds += n; await gg.notify(`Parasitic Woe-Reaper: un modelo de ${u.name} cura ${n} herida(s).`, u.owner); } }); return { ops: [] }; });
  add(/^lancet of the worldsore$/i, 'CONTAGION ENGINES', () => ({ ops: [{ k: 'unit.abil', abil: 'MOBILE' }] }));

  add(/^helm of the fly king$/i, 'DEATH LORDS CHOSEN', () => ({ ops: [{ k: 'def.rangeLimit', dist: 18 }] }));
  add(/^entropic knell$/i, 'TALLYBAND SUMMONERS', (g, u) => { const G2 = require('./geom'); (g.bsModFns ||= []).push((t, act) => (t.owner !== u.owner && U.alive(u).length && u.location === 'battlefield' && U.strengthState(t).belowStart && U.alive(t).some(m => U.alive(u).some(b => G2.hdist(m, b) <= 6 + 1e-9))) ? -1 : 0); return { ops: [] }; });
  add(/^tome of bounteous blessings$/i, 'TALLYBAND SUMMONERS', (g, u) => { const G2 = require('./geom'); const near = t => t.owner === u.owner && U.unitHas(t, 'PLAGUE LEGIONS') && U.alive(u).length && u.location === 'battlefield' && U.alive(t).some(m => U.alive(u).some(b => G2.hdist(m, b) <= 12 + 1e-9));
    (g.bsModFns ||= []).push(t => near(t) ? 1 : 0);
    g.on('battleShockPassed', async (gg, t) => { if (!near(t)) return; if (U.unitHas(t, 'BATTLELINE')) { const dead = t.models.filter(m => m.destroyed); const n = Math.min(gg.dice.expr('D3'), dead.length); const E2 = require('./effects'); for (let i = 0; i < n; i++) { const m = dead[i], pos = E2.returnSlot(gg, t, m); if (!pos) break; m.x = pos.x; m.y = pos.y; m.destroyed = false; m.wounds = m.prof.W; m.onBattlefield = true; m.pendingRemoval = false; } await gg.notify(`Tome of Bounteous Blessings: ${n} modelo(s) vuelven a ${t.name}.`, u.owner); }
      else { const m = U.alive(t).find(x => x.wounds < x.prof.W); if (m) { const n = Math.min(gg.dice.expr('D3'), m.prof.W - m.wounds); m.wounds += n; await gg.notify(`Tome of Bounteous Blessings: ${t.name} cura ${n} herida(s).`, u.owner); } } }); return { ops: [] }; });
  add(/^witherbone pipes$/i, 'SHAMBLEROT VECTORIUM', (g, u) => { const led = t => t === u || (t.components || []).some(c => c.unit === u); (g.bsModFns ||= []).push(t => (led(t) && U.unitHas(t, 'POXWALKERS')) ? 1 : 0); g.on('startOfBattle', async gg => { if (U.unitHas(u, 'POXWALKERS')) for (const m of U.alive(u)) m.prof.OC = (m.prof.OC || 0) + 1; }); return { ops: [] }; });
  add(/^lord of the walking pox$/i, 'SHAMBLEROT VECTORIUM', (g, u) => { u.flags.walkingPoxRound3 = true; return { ops: [] }; });
  add(/^sorrowsyphon$/i, 'SHAMBLEROT VECTORIUM', (g, u, en, bm) => ({ ops: [{ k: 'atk.mod', scope: 'ranged', stat: 'd', n: 1, cond: { wName: 'plague wind' }, onlyModel: bm }] }));
  add(/^needle of nurgle$/i, 'CHAMPIONS OF CONTAGION', (g, u) => { u.flags.narthecium3 = true; return { ops: [] }; });
  const plagueOpts = ['Skullsquirm Blight', 'Rattlejoint Ague', 'Scabrous Soulrot'];
  add(/^host of the hybridised pox$/i, 'PARAGONS OF PUTRESCENCE', (g, u) => { let used = false; g.on('startOfCommand', async (gg, who) => { if (who !== u.owner || used || !U.alive(u).length || u.location !== 'battlefield') return; const st = gg.players[u.owner].nurgle; if (!st) return; const c = await gg.ask('selectPlague', u.owner, { options: plagueOpts.filter(x => x !== st.plague) }, () => null); if (!plagueOpts.includes(c)) return; used = true; st.unitBonus = st.unitBonus || new Map(); st.hostSrc = st.hostSrc || []; st.hostSrc.push({ src: u, plague: c }); await gg.notify(`Host of the Hybridised Pox: las unidades enemigas al alcance de Contagion de ${u.name} también sufren ${c} hasta el final de la batalla.`, u.owner); st.rebuild && st.rebuild(); }); return { ops: [] }; });
  add(/^cornucophagus$/i, 'CHAMPIONS OF CONTAGION', (g, u) => { g.on('declareFormations', async gg => { const st = gg.players[u.owner].nurgle; if (!st) return; const c = await gg.ask('selectPlague', u.owner, { options: plagueOpts }, () => plagueOpts[0]); if (!plagueOpts.includes(c)) return; st.hostSrc = st.hostSrc || []; st.hostSrc.push({ src: u, plague: c }); await gg.notify(`Cornucophagus: ${c} afecta también a las unidades enemigas al alcance de Contagion de ${u.name}.`, u.owner); }); return { ops: [] }; });
  add(/^final ingredient$/i, 'CHAMPIONS OF CONTAGION', (g, u) => { let used = false, chDied = false; g.on('modelDestroyed', async (gg, m) => { if (gg.phase === 'fight' && m && U.modelKw(m).includes('CHARACTER')) chDied = true; }); g.on('endOfFight', async () => { if (used || !chDied) return; chDied = false; const st = g.players[u.owner].nurgle; if (!st || !U.alive(u).length) return; const c = await g.ask('selectPlague', u.owner, { options: plagueOpts }, () => null); if (!plagueOpts.includes(c)) return; used = true; st.bonus.add(c); await g.notify(`Final Ingredient: la Plaga ${c} se suma a las unidades enemigas Afflicted hasta el final de la batalla.`, u.owner); st.rebuild && st.rebuild(); }); return { ops: [] }; });
  add(/^rejuvenating swarm$/i, 'PARAGONS OF PUTRESCENCE', () => ({ ops: [{ k: 'def.mod', stat: 'to wound', n: -1, cond: 'S>T' }] }));
})();
// ---- CHAOS DAEMONS (11e): mejoras y reglas de destacamento ----
(function () {
  const add = (re, det, f) => ENH_BESP.push([re, f, det]); const G2 = require('./geom');
  const sh = (g, p) => g.shadowOfChaos && g.shadowOfChaos[p];
  const inSh = (g, u) => { const s = sh(g, u.owner); return !!(s && s.within(u)); };
  const dist = (a, b) => U.alive(a).some(m => U.alive(b).some(t => G2.hdist(m, t) <= 0 + 1e9 && true)) && Math.min(...U.alive(a).flatMap(m => U.alive(b).map(t => G2.hdist(m, t))));
  const within = (a, b, r) => U.alive(a).length && U.alive(b).length && U.alive(a).some(m => U.alive(b).some(t => G2.hdist(m, t) <= r + 1e-9));
  // aura: efecto de batalla sobre unidades amigas que cumplan test, activo mientras estén a r" del portador
  const aura = (g, u, name, test, r, ops) => g.on('startOfBattle', async gg => { for (const t of gg.units.filter(x => x.owner === u.owner && test(x))) { const e = mkEff(gg, u.owner, name, t, ops, 'battle'); e.alive = () => u.location === 'battlefield' && within(u, t, r); } });
  const KH = x => U.unitHas(x, 'KHORNE'), NU = x => U.unitHas(x, 'NURGLE'), SL = x => U.unitHas(x, 'SLAANESH'), TZ = x => U.unitHas(x, 'TZEENTCH'), MON = x => U.unitHas(x, 'MONSTER');
  add(/^a'rgath, the king of blades$/i, 'DAEMONIC INCURSION', (g, u, en, bm) => ({ ops: [{ k: 'atk.mod', scope: 'melee', stat: 's', n: 1, nFn: gg => inSh(gg, u) ? 2 : 1, onlyModel: bm }, { k: 'wep.A', scope: 'melee', n: 1, nFn: gg => inSh(gg, u) ? 2 : 1, onlyModel: bm }] }));
  add(/^soulstealer$/i, 'DAEMONIC INCURSION', (g, u) => { g.on('modelDestroyed', async (gg, m) => { const v = m && m.unit; if (!v || v.owner === u.owner || v.lastAttackerUnit !== u || gg.phase !== 'fight' || !U.alive(u).length) return; const r = gg.dice.d6() + (inSh(gg, u) ? 1 : 0); const w = U.alive(u).find(x => x.wounds < x.prof.W); await gg.notify(`Soulstealer: D6 = ${r}${r >= 4 ? ' → recupera 1 herida' : ''}.`, u.owner); if (r >= 4 && w) w.wounds += 1; }); return { ops: [] }; });
  add(/^the endless gift$/i, 'DAEMONIC INCURSION', (g, u, en, bm) => { bm.fnp = Math.min(bm.fnp || 7, 5); return { ops: [] }; });
  add(/^the everstave$/i, 'DAEMONIC INCURSION', (g, u, en, bm) => ({ ops: [{ k: 'atk.mod', scope: 'ranged', stat: 's', n: 1, nFn: gg => inSh(gg, u) ? 2 : 1, onlyModel: bm }, { k: 'wep.R', scope: 'ranged', n: 3, nFn: gg => inSh(gg, u) ? 6 : 3, onlyModel: bm }] }));
  add(/^leaping shadows$/i, 'SHADOW LEGION', () => ({ ops: [{ k: 'unit.abil', abil: 'SCOUTS 9"' }] }));
  add(/^mantle of gloom$/i, 'SHADOW LEGION', (g, u) => { g.on('startOfBattle', async gg => { for (const e of gg.units.filter(x => x.owner !== u.owner)) { const prev = e.flags.ocBonusFn; e.flags.ocBonusFn = m => (prev ? prev(m) : 0) - ((u.location === 'battlefield' && U.alive(u).length && gg.engagedWith && gg.engagedWith(e).includes(u)) ? Math.min(1, m.prof.OC || 0) : 0); } }); return { ops: [] }; });
  add(/^fade to darkness$/i, 'SHADOW LEGION', (g, u) => { const killed = new Set(); g.on('modelDestroyed', async (gg, m) => { if (m && m.unit && m.unit.lastAttackerUnit === u && gg.phase === 'fight' && !U.alive(m.unit).length) killed.add(u); });
    g.on('endOfFight', async gg => { const k = killed.has(u); killed.clear(); if (!k || !U.alive(u).length || u.location !== 'battlefield' || (gg.engagedWith && gg.engagedWith(u).length)) return; const opts = ['No usar', 'A Reservas estratégicas']; const a = await gg.ask('chooseAbilityOption', u.owner, { unit: u, ability: 'Fade to Darkness', options: opts }, () => 0); if ((typeof a === 'number' ? a : opts.indexOf(a)) !== 1) return; u.location = 'reserves'; U.alive(u).forEach(m => { m.onBattlefield = false; }); await gg.notify(`Fade to Darkness: ${u.name} pasa a Reservas estratégicas.`, u.owner); }); return { ops: [] }; });
  add(/^malice made manifest$/i, 'SHADOW LEGION', (g, u) => { g.on('startOfFight', async gg => { if (!U.alive(u).length || u.location !== 'battlefield') return; const foes = gg.engagedWith ? gg.engagedWith(u) : []; if (!foes.length) return; const c = await gg.ask('selectEnemyUnit', u.owner, { units: foes, reason: 'Malice Made Manifest' }, () => foes[0]); const t = foes.includes(c) ? c : foes[0]; const r = gg.dice.d6(); const n = r === 6 ? 3 : r >= 2 ? gg.dice.expr('D3') : 0; await gg.notify(`Malice Made Manifest: D6 = ${r} → ${n} heridas mortales a ${t.name}.`, u.owner); if (n) require('./attack').mortalWounds(gg.ctx(), t, n); }); return { ops: [] }; });
  add(/^slaughterthirst$/i, 'BLOOD LEGION', (g, u) => { aura(g, u, 'Slaughterthirst', x => KH(x) && !MON(x), 6, [{ k: 'atk.abil', scope: 'melee', abil: 'LANCE' }]); return { ops: [] }; });
  add(/^fury's cage$/i, 'BLOOD LEGION', (g, u) => { g.on('unitSelectedToFight', async (gg, f) => { if (f !== u || !U.alive(u).length) return; const opts = ['No usar', 'Sufrir D3+1 heridas mortales (repetir impactos y heridas)']; const a = await gg.ask('chooseAbilityOption', u.owner, { unit: u, ability: 'Fury’s Cage', options: opts }, () => 0); if ((typeof a === 'number' ? a : opts.indexOf(a)) !== 1) return; const n = gg.dice.expr('D3') + 1; require('./attack').mortalWounds(gg.ctx(), u, n); await gg.notify(`Fury’s Cage: ${u.name} sufre ${n} heridas mortales; repite impactos y heridas hasta el final de la fase.`, u.owner); mkEff(gg, u.owner, 'Fury’s Cage', u, [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all' }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 'all' }], 'phase'); }); return { ops: [] }; });
  add(/^brazenmaw$/i, 'BLOOD LEGION', () => ({ ops: [{ k: 'sel.chargeMod', n: 2 }] }));
  add(/^gateway unto damnation$/i, 'BLOOD LEGION', (g, u, en, bm) => { u.flags.ddThreshold = 2; g.on('modelDestroyed', async (gg, m) => { if (m && m.unit && m.unit.owner !== u.owner && m.unit.lastAttackerUnit === u && !U.alive(m.unit).length) { bm.mods.deadlyDemise = 'D3+3'; } }); return { ops: [] }; });
  add(/^false majesty$/i, 'LEGION OF EXCESS', (g, u) => { aura(g, u, 'False Majesty', x => SL(x) && !MON(x), 6, [{ k: 'atk.mod', scope: 'melee', stat: 'to wound', n: 1 }]); return { ops: [] }; });
  add(/^dreaming crown$/i, 'LEGION OF EXCESS', (g, u) => { aura(g, u, 'Dreaming Crown', x => SL(x) && !MON(x), 6, [{ k: 'atk.mod', scope: 'melee', stat: 'to hit', n: 1 }]); return { ops: [] }; });
  add(/^avatar of perfection$/i, 'LEGION OF EXCESS', (g, u) => { const alone = () => !g.units.some(x => x !== u && x.owner === u.owner && x.location === 'battlefield' && within(u, x, 6)); g.on('startOfPhase', async gg => { if (!U.alive(u).length || u.location !== 'battlefield' || !alone()) return; const e = mkEff(gg, u.owner, 'Avatar of Perfection', u, [{ k: 'unit.advReroll' }, { k: 'unit.rrCharge' }], 'phase'); }); return { ops: [] }; });
  add(/^soul glutton$/i, 'LEGION OF EXCESS', (g, u) => { let k = false; g.on('modelDestroyed', async (gg, m) => { if (m && m.unit && m.unit.lastAttackerUnit === u && gg.phase === 'fight') k = true; }); g.on('endOfFight', async gg => { if (!k) return; k = false; const w = U.alive(u).find(x => x.wounds < x.prof.W); if (!w) return; const n = Math.min(gg.dice.expr('D3'), w.prof.W - w.wounds); w.wounds += n; await gg.notify(`Soul Glutton: ${u.name} recupera ${n} herida(s).`, u.owner); }); return { ops: [] }; });
  add(/^cankerblight$/i, 'PLAGUE LEGION', (g, u) => { g.on('battleShockFailed', async (gg, t) => { if (!t || t.owner === u.owner || U.unitHas(t, 'MONSTER') || U.unitHas(t, 'VEHICLE') || !within(u, t, 6) || u.location !== 'battlefield') return; const opts = ['No usar', 'Destruir un modelo']; const a = await gg.ask('chooseAbilityOption', u.owner, { unit: u, ability: 'Cankerblight', options: opts }, () => 1); if ((typeof a === 'number' ? a : opts.indexOf(a)) !== 1) return; const m = U.alive(t)[0]; if (m) { await gg.notify(`Cankerblight: un modelo de ${t.name} es destruido.`, u.owner); require('./attack').destroyModel(gg.ctx(), m); } }); return { ops: [] }; });
  add(/^maggot maws$/i, 'PLAGUE LEGION', (g, u) => { g.on('startOfShooting', async (gg, who) => { if (who !== u.owner || !U.alive(u).length || u.location !== 'battlefield') return; const foes = gg.units.filter(e => e.owner !== u.owner && e.location === 'battlefield' && U.alive(e).length && within(u, e, 6)); if (!foes.length) return; const opts = ['No usar', ...foes.map(x => x.name + ' #' + x.id)]; const a = await gg.ask('chooseAbilityOption', u.owner, { unit: u, ability: 'Maggot Maws', options: opts }, () => 0); const k = typeof a === 'number' ? a : opts.indexOf(a); if (!(k > 0)) return; const t = foes[k - 1];
    const r = U.battleShockRoll(t, gg.dice); await gg.notify(`Maggot Maws: ${t.name} hace test de Battle-shock ${r.roll} → ${r.success ? 'superado' : 'fallado'}.`, u.owner); if (!r.success) await gg.trigger('battleShockFailed', t); else await gg.trigger('battleShockPassed', t);
    const d = gg.dice.d6(); await gg.notify(`Maggot Maws: D6 = ${d}${d >= 3 ? ' → D3 heridas mortales' : ''}.`, u.owner); if (d >= 3) require('./attack').mortalWounds(gg.ctx(), t, gg.dice.expr('D3')); }); return { ops: [] }; });
  add(/^droning shroud$/i, 'PLAGUE LEGION', (g, u) => { aura(g, u, 'Droning Shroud', NU, 6, [{ k: 'def.rangeLimit', dist: 18 }]); return { ops: [] }; });
  add(/^font of spores$/i, 'PLAGUE LEGION', (g, u) => { aura(g, u, 'Font of Spores', NU, 6, [{ k: 'atk.mod', scope: 'all', stat: 'ap', n: 1 }]); return { ops: [] }; });
  add(/^inescapable eye$/i, 'SCINTILLATING LEGION', (g, u) => { u.flags.inescapableEye = true; return { ops: [] }; });
  add(/^infernal puppeteer$/i, 'SCINTILLATING LEGION', (g, u) => { g.on('unitSelectedToShoot', async (gg, s) => { if (s.owner !== u.owner || !U.alive(u).length || !U.unitHas(s, 'TZEENTCH') || !U.unitHas(s, 'LEGIONES DAEMONICA')) return; const foes = gg.units.filter(e => e.owner !== u.owner && e.location === 'battlefield' && U.alive(e).length); for (const f of foes) { for (const m of f.models) { const old = m.mods.detectionRange; m.mods.detectionRange = (old ?? 15) + 9; const k = () => { m.mods.detectionRange = old; }; (gg._puppet ||= []).push(k); } } }); g.on('afterShooting', async gg => { (gg._puppet || []).splice(0).forEach(f => f()); }); return { ops: [] }; });
  add(/^neverblade$/i, 'SCINTILLATING LEGION', (g, u, en, bm) => ({ ops: [{ k: 'atk.mod', scope: 'melee', stat: 's', n: 2, onlyModel: bm }, { k: 'wep.A', scope: 'melee', n: 1, onlyModel: bm }, { k: 'atk.mod', scope: 'melee', stat: 'ap', n: 1, onlyModel: bm }, { k: 'atk.mod', scope: 'melee', stat: 'to hit', n: 1, onlyModel: bm }] }));
  add(/^improbable shield$/i, 'SCINTILLATING LEGION', (g, u) => { const upd = () => { for (const t of g.units.filter(x => x.owner === u.owner && TZ(x))) { const on = u.location === 'battlefield' && within(u, t, 6); for (const m of t.models) { if (on) { m._impS = m._impS || {}; if (!m._impS.on) { m._impS = { on: true, mort: m.mods.fnpMortal, psy: m.mods.fnpPsy }; m.mods.fnpMortal = Math.min(m.mods.fnpMortal || 7, 4); m.mods.fnpPsy = Math.min(m.mods.fnpPsy || 7, 4); } } else if (m._impS && m._impS.on) { if (m._impS.mort) m.mods.fnpMortal = m._impS.mort; else delete m.mods.fnpMortal; if (m._impS.psy) m.mods.fnpPsy = m._impS.psy; else delete m.mods.fnpPsy; m._impS = null; } } } };
    for (const ev of ['startOfBattle', 'startOfPhase', 'unitMoved', 'modelDestroyed']) g.on(ev, async () => upd()); return { ops: [] }; });
})();

// ---- CHAOS DAEMONS: reglas de destacamento (11e) ----
(function () {
  const G2 = require('./geom'); const own = (g, p) => g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length);
  const GODS = ['KHORNE', 'TZEENTCH', 'NURGLE', 'SLAANESH'], BIGK = ['GREATER DAEMON'];
  // Daemonic Incursion — Warp Rifts
  RULES[norm('Daemonic Incursion')] = { pending: [], install(game, p) { game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && GODS.some(k => U.unitHas(x, k)) && (U.unitHas(x, 'DEEP STRIKE') || (x.abilities || []).some(a => /deep strike/i.test(a.name || a))))) {
    const god = GODS.find(k => U.unitHas(u, k)); const prev = u.flags.ingressMinDistFn; u.flags.ingressMinDistFn = m => { const s = g.shadowOfChaos && g.shadowOfChaos[p]; const inSh = !!(s && s.withinModels && s.withinModels([m])); const near = own(g, p).some(b => b !== u && U.unitHas(b, god) && (U.unitHas(b, 'GREATER DAEMON') || U.unitHas(b, 'CHARACTER') && U.unitHas(b, 'EPIC HERO')) && U.alive(b).some(bm => G2.hdist(bm, m) <= 6 + 1e-9)); return (inSh || near) ? 6 : (prev ? prev(m) : 8); }; } }); } };
  // Blood Legion — Murdercall
  RULES[norm('Blood Legion')] = { pending: [], install(game, p) { game.on('unitMoved', async (g, e) => { if (!e || e.owner === p || g.phase !== 'movement' || g.active === p || U.unitHas(e, 'AIRCRAFT')) return;
    const c = own(g, p).filter(u => U.unitHas(u, 'LEGIONES DAEMONICA') && U.unitHas(u, 'KHORNE') && !g.engagedWith(u).length && U.alive(u).some(m => U.alive(e).some(t => G2.hdist(m, t) <= 8 + 1e-9))); if (!c.length) return;
    const opts = ['No usar', ...c.map(x => x.name + ' #' + x.id)]; const a = await g.ask('chooseAbilityOption', p, { unit: c[0], ability: 'Murdercall', options: opts }, () => 0); const k = typeof a === 'number' ? a : opts.indexOf(a); if (!(k > 0)) return;
    const u = c[k - 1], d = g.dice.d6(); await g.notify(`Murdercall: ${u.name} puede hacer un movimiento de oleada de hasta ${d}".`, p); if (g.surgeMove) await g.surgeMove(u, p, d); }); } };
  // Legion of Excess — Beguiling Aura / Seductive Gambit
  RULES[norm('Legion of Excess')] = { pending: [], install(game, p) { game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && U.unitHas(x, 'SLAANESH'))) mkEff(g, p, 'Beguiling Aura', u, [{ k: 'unit.elig', do: 'declare a charge', after: 'fellback' }], 'battle'); });
    game.on('chargeMoveEnded', async (g, u) => { if (!u || u.owner !== p || !U.unitHas(u, 'SLAANESH') || !U.alive(u).length) return; const opts = ['No usar', 'Seductive Gambit']; const a = await g.ask('chooseAbilityOption', p, { unit: u, ability: 'Seductive Gambit', options: opts }, () => 0); if ((typeof a === 'number' ? a : opts.indexOf(a)) !== 1) return;
      g.tf(u).fightsFirstTurn = undefined; mkEff(g, p, 'Seductive Gambit', u, [{ k: 'atk.rr', scope: 'melee', what: 'hit', v: 1 }, { k: 'atk.rr', scope: 'melee', what: 'wound', v: 1 }], 'turn'); await g.notify(`Seductive Gambit: ${u.name} pierde Fights First este turno y repite 1s en impactar y herir (cuerpo a cuerpo).`, p); }); } };
})();

// ---- WORLD EATERS (11e) ----
(function () {
  const add = (re, det, f) => ENH_BESP.push([re, f, det]); const we = x => U.unitHas(x, 'WORLD EATERS');
  RULES[norm('Berzerker Warband')] = { pending: [], install(game, p) { game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && we(x))) mkEff(g, p, 'Relentless Rage', u, [{ k: 'wep.A', scope: 'melee', n: 1 }], 'battle'); }); } };
  RULES[norm('Goretrack Onslaught')] = { pending: [], install(game, p) { game.on('unitDisembarked', async (g, u) => { if (!u || u.owner !== p || !we(u)) return; mkEff(g, p, 'Rush To The Fray', u, [{ k: 'unit.chargeMod', n: 1 }, { k: 'atk.abil', scope: 'melee', abil: 'LANCE' }], 'turn'); await g.notify(`Rush To The Fray: ${u.name} +1 a la carga y [LANCE] hasta final de turno.`, p); }); } };
  RULES[norm('Possessed Slaughterband')] = { pending: [], install(game, p) { game.on('modelDestroyed', async (g, m) => { const u = m && m.unit; if (!u || u.owner !== p || !we(u) || !U.unitHas(u, 'POSSESSED') || g.phase !== 'shooting' || !U.alive(u).length) return; const mv = g.units.some(x => x === u && x.flags.maliciousVigour) ? 6 : g.dice.d6(); u._brazen = Math.max(u._brazen || 0, mv); }); game.on('afterShooting', async g => { for (const u of g.units.filter(x => x.owner === p && x._brazen)) { const d = u._brazen; u._brazen = 0; if (U.alive(u).length && g.surgeMove) { await g.notify(`Brazen Fury: ${u.name} hace un movimiento de oleada de hasta ${d}".`, p); await g.surgeMove(u, p, d); } } }); } };
  add(/^berzerker glaive$/i, 'BERZERKER WARBAND', (g, u, en, bm) => ({ ops: [{ k: 'wep.A', scope: 'melee', n: 1, onlyModel: bm, noExtra: true }, { k: 'atk.mod', scope: 'melee', stat: 'd', n: 1, onlyModel: bm, noExtra: true }] }));
  add(/^helm of brazen ire$/i, 'BERZERKER WARBAND', (g, u, en, bm) => ({ ops: [{ k: 'def.mod', stat: 'd', n: -1, onlyModel: bm }] }));
  add(/^favoured of khorne$/i, 'BERZERKER WARBAND', (g, u) => { u.flags.blessingsRerollTwo = true; return { ops: [] }; });
  add(/^battle-lust$/i, 'BERZERKER WARBAND', () => ({ ops: [{ k: 'unit.advReroll' }, { k: 'unit.rrCharge' }] }));
  add(/^chosen of the blood god$/i, 'CULT OF BLOOD', (g, u) => { u.flags.auraRangeBonus = 3; return { ops: [] }; });
  add(/^butcher lord$/i, 'CULT OF BLOOD', () => ({ ops: [{ k: 'unit.abil', abil: 'INFILTRATORS' }] }));
  add(/^brazen form$/i, 'CULT OF BLOOD', (g, u, en, bm) => { bm.fnp = Math.min(bm.fnp || 7, 5); return { ops: [{ k: 'atk.mod', scope: 'def', stat: 't', n: 1, onlyModel: bm }] }; });
  add(/^strategic slaughter$/i, 'CULT OF BLOOD', () => ({ ops: [] }));
  add(/^killing clarity$/i, 'POSSESSED SLAUGHTERBAND', (g, u) => { g.on('afterFight', async (gg, f) => { if (f !== u) return; }); g.on('modelDestroyed', async (gg, m) => { const v = m && m.unit; if (!v || v.owner === u.owner || v.lastAttackerUnit !== u || U.alive(v).length) return; const r = gg.dice.d6(); await gg.notify(`Killing Clarity: D6 = ${r}${r >= 4 ? ' → +1 CP' : ''}.`, u.owner); if (r >= 4) gg.players[u.owner].cp += 1; }); return { ops: [] }; });
  add(/^frenzied focus$/i, 'POSSESSED SLAUGHTERBAND', (g, u, en, bm) => ({ ops: [{ k: 'atk.crit', scope: 'melee', hit: 5, onlyModel: bm }] }));
  add(/^violent demise$/i, 'POSSESSED SLAUGHTERBAND', (g, u, en, bm) => { u.flags.ddThreshold = 2; bm.mods.deadlyDemise = 'D3+1'; return { ops: [] }; });
  add(/^malicious vigour$/i, 'POSSESSED SLAUGHTERBAND', (g, u) => { u.flags.maliciousVigour = true; return { ops: [] }; });
  add(/^murderous onslaught$/i, 'GORETRACK ONSLAUGHT', (g, u) => { u.flags.noOverwatchIfDisembarked = true; return { ops: [] }; });
  add(/^aggressive deployment$/i, 'GORETRACK ONSLAUGHT', (g, u) => { const tr = u.embarkedIn || u.transport; if (tr) tr.flags.scouts = 9; return { ops: [] }; });
  add(/^unleash hell$/i, 'GORETRACK ONSLAUGHT', (g, u) => { u.flags.unleashHell = true; return { ops: [] }; });
  add(/^infernal infusion$/i, 'GORETRACK ONSLAUGHT', (g, u) => { let used = false; g.on('startOfFight', async gg => { if (used || !U.alive(u).length) return; const a = await gg.ask('useOncePerBattle', u.owner, { unit: u, ability: 'Infernal Infusion', text: 'La unidad tiene Fights First hasta fin de fase.' }, () => true); if (!a) return; used = true; gg.tf(u).fightsFirstTurn = gg.turn; }); return { ops: [] }; });
})();

// ---- THOUSAND SONS (11e) ----
(function () {
  const add = (re, det, f) => ENH_BESP.push([re, f, det]); const ts = x => U.unitHas(x, 'THOUSAND SONS');
  RULES[norm('Rubricae Phalanx')] = { pending: [], install(game, p) { game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && U.unitHas(x, 'RUBRICAE'))) u.flags.svBonusFn = (a, m) => Number(a.D) === 1 ? 1 : 0; }); } };
  RULES[norm('Ritual of Regeneration')] = { pending: [], install(game, p) { const used = new Set(); game.on('startOfRound', async () => used.clear()); game.on('ritualManifested', async (g, m, r, who) => { const u = m.unit; if (who !== p || !ts(u) || !U.unitHas(u, 'PSYKER') || U.unitHas(u, 'MONSTER') || used.has(u.id + ':' + g.turn)) return; used.add(u.id + ':' + g.turn); const n = g.dice.expr('D3') + (u.flags.curseOfLife ? 3 : 0); const w = U.alive(u).filter(x => x.wounds < x.prof.W); let left = n; for (const x of w) { const h = Math.min(left, x.prof.W - x.wounds); x.wounds += h; left -= h; if (!left) break; } await g.notify(`Sorcerous Invigoration: ${u.name} cura ${n - left} herida(s).`, p); }); } };
  RULES[norm('Servants of Change')] = RULES[norm('Servants of Change')] || null; if (!RULES[norm('Servants of Change')]) delete RULES[norm('Servants of Change')];
  RULES[norm('Warpmeld Pact')] = { pending: [], install(game, p) {
    const mut = u => u.owner === p && U.alive(u).length && u.location === 'battlefield' && U.unitHas(u, 'TZEENTCH') && U.unitHas(u, 'MUTANT') && (U.unitHas(u, 'INFANTRY') || U.unitHas(u, 'MOUNTED'));
    const A2 = require('./attack'); const pend = new Map();   // unidad → fase en la que sufrirá D3 heridas mortales
    const sacrifice = async (g, u, why, ops) => { if (!mut(u) || (pend.get(u.id) || {}).k === g.turn + ':' + g.phase) return false;
      if (!await g.ask('useUnitAbility', p, { unit: u, ability: 'Warpmeld Sacrifice', text: `Warpmeld Sacrifice: ¿${u.name} se sacrifica (${why})? Al final de la fase sufrirá D3 heridas mortales.` }, () => true)) return false;
      mkEff(g, p, 'Warpmeld Sacrifice', u, ops, 'phase'); pend.set(u.id, { k: g.turn + ':' + g.phase, u }); return true; };
    // (1) «selected to shoot or fight, before selecting its targets»: +1 a herir en sus ataques
    for (const ev of ['unitSelectedToShoot', 'unitSelectedToFight']) game.on(ev, async (g, u, who) => { await sacrifice(g, u, '+1 a las tiradas de herir de sus ataques', [{ k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1 }]); });
    // (2) un enemigo elige como objetivo a esta unidad: −1 a herir contra ella hasta el final de la fase
    game.on('targetsSelected', async (g, att, targets) => { if (att.owner === p) return; for (const t of (targets || [])) if (t.owner === p) await sacrifice(g, t, '−1 a las tiradas de herir contra ella', [{ k: 'def.mod', stat: 'to wound', n: -1 }]); });
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && U.unitHas(x, 'TZAANGORS'))) { mkEff(g, p, 'Warpmeld Pact', u, [{ k: 'unit.addKw', kw: 'BATTLELINE' }], 'battle'); const prev = u.flags.ocBonusFn; u.flags.ocBonusFn = m => (prev ? prev(m) : 0) + 1; } });   // KEYWORDS: BATTLELINE; +1 OC a los TZAANGOR (ocOf ya anula el OC en battle-shock)
    game.on('endOfPhase', async g => { for (const [id, e] of [...pend]) { if (e.k !== g.turn + ':' + g.phase) continue; pend.delete(id); if (!U.alive(e.u).length) continue; const n = g.dice.expr('D3'); await g.notify(`Warpmeld Sacrifice: ${e.u.name} sufre ${n} heridas mortales.`, p); await A2.mortalWoundsA(g.ctx(), e.u, n); await g.flushDestroyed(); } });
  } };
  add(/^lord of forbidden lore$/i, 'GRAND COVEN', (g, u) => { u.flags.ritualRangeBonus = 6; return { ops: [] }; });
  add(/^incandaeum$/i, 'GRAND COVEN', (g, u) => { u.flags.incandaeum = true; return { ops: [] }; });
  add(/^umbralefic crystal$/i, 'GRAND COVEN', (g, u) => { const eo = g.opbEnh(u, 'Umbralefic Crystal'); let ds = false;   // v1.7: (Once per battle, per army) en tu fase de Mando, si está unengaged: Reservas estratégicas; Deep Strike hasta el inicio de tu siguiente fase de Disparo; ingress move obligatorio en tu próxima fase de Movimiento (también el primer turno)
    g.on('startOfCommand', async (gg, who) => { if (who !== u.owner || !U.alive(u).length || u.location !== 'battlefield' || gg.engagedWith(u).length || !gg.opbAvail(eo.key)) return; const a = await gg.ask('useOncePerBattle', who, { unit: u, ability: 'Umbralefic Crystal', text: 'La unidad pasa a Reservas estratégicas, tiene Deep Strike hasta el inicio de tu siguiente fase de Disparo y debe hacer un ingress move en tu próxima fase de Movimiento.' }, () => false); if (!a) return; await gg.opbUse(eo);
      u.location = 'reserves'; U.alive(u).forEach(m => { m.onBattlefield = false; (m.mods ||= {}).deepStrike = true; }); u.flags.ingressRound1 = true; u.flags.mustIngress = true; ds = true; await gg.notify(`Umbralefic Crystal: ${u.name} pasa a Reservas estratégicas y debe hacer un ingress move en tu próxima fase de Movimiento.`, who); });
    g.on('startOfMovement', async gg => { if (gg.active !== u.owner || !u.flags.mustIngress || u.location !== 'reserves' || !U.alive(u).length) return; if (!gg.canIngress(u)) return; u.flags.mustIngress = false; await gg.notify(`Umbralefic Crystal: ${u.name} debe hacer ahora su ingress move.`, u.owner); await gg.ingressMove(u, u.owner); });
    g.on('startOfShooting', async (gg, who) => { if (!ds || who !== u.owner) return; ds = false; U.alive(u).forEach(m => { if (m.mods) delete m.mods.deepStrike; }); });
    return { ops: [] }; });
  add(/^wolf.touched$/i, 'SAGA OF THE BEASTSLAYER', (g, u, en, bm) => { if (bm && !(bm.keywords || []).some(k => String(k).toUpperCase() === 'WULFEN')) bm.keywords = [...(bm.keywords || []), 'WULFEN']; return { ops: [{ k: 'unit.stat', stat: 'M', n: 2 }] }; });   // v1.7: «This model has: Wulfen. +2" M.»
  add(/^eldritch vortex of e.taph$/i, 'GRAND COVEN', (g, u, en, bm) => ({ ops: [{ k: 'atk.mod', scope: 'psychic', stat: 's', n: 1, onlyModel: bm }, { k: 'atk.mod', scope: 'psychic', stat: 'd', n: 1, onlyModel: bm }] }));
  add(/^nethershriek mind-eater$/i, 'CHANGEHOST OF DECEIT', (g, u) => { g.on('startOfShooting', async (gg, who) => { if (who !== u.owner || !U.alive(u).length || u.location !== 'battlefield') return; const G2 = require('./geom'); const foes = gg.units.filter(e => e.owner !== u.owner && e.location === 'battlefield' && U.alive(e).length && U.alive(u).some(m => U.alive(e).some(t => G2.hdist(m, t) <= 12 + 1e-9))); if (!foes.length) return; const c = await gg.ask('selectEnemyUnit', who, { units: foes, reason: 'Nethershriek Mind-eater' }, () => foes[0]); const t = foes.includes(c) ? c : foes[0]; const r = U.battleShockRoll(t, gg.dice); await gg.notify(`Nethershriek: ${t.name} Battle-shock ${r.roll} → ${r.success ? 'superado' : 'fallado: 3 heridas mortales'}.`, who); if (!r.success) require('./attack').mortalWounds(gg.ctx(), t, 3); }); return { ops: [] }; });
  add(/^diabolic savant$/i, 'CHANGEHOST OF DECEIT', (g, u) => { u.flags.diabolicSavant = true; (g.psyTestBonusFns ||= []).push(m => m.unit === u && g.units.some(x => x.owner === u.owner && U.unitHas(x, 'SCINTILLATING LEGIONS') && x.location === 'battlefield' && U.alive(x).some(a => U.alive(u).some(b => require('./geom').hdist(a, b) <= 12)))); return { ops: [] }; });
  add(/^duplicitous malediction$/i, 'CHANGEHOST OF DECEIT', () => ({ ops: [] }));
  add(/^tome of true names$/i, 'CHANGEHOST OF DECEIT', (g, u, en, bm) => { let used = false; g.on('startOfPhase', async gg => { if (used || !U.alive(u).length) return; const a = await gg.ask('useOncePerBattle', u.owner, { unit: u, ability: 'Tome of True Names', text: 'Salvación invulnerable 2+ hasta fin de fase.' }, () => false); if (!a) return; used = true; for (const m of U.alive(u)) { const o = m.prof.InSv; m.prof.InSv = 2; (gg._tomeUndo ||= []).push(() => { m.prof.InSv = o; }); } }); g.on('endOfPhase', async gg => { (gg._tomeUndo || []).splice(0).forEach(f => f()); }); return { ops: [] }; });
  add(/^warpmeld dagger$/i, 'WARPMELD PACT', (g, u) => { u.flags.warpmeldDagger = true; return { ops: [] }; });
  add(/^diamond of distortion$/i, 'WARPMELD PACT', () => ({ ops: [{ k: 'def.mod', stat: 'to hit', n: -1 }] }));
  add(/^bray lord$/i, 'WARPMELD PACT', () => ({ ops: [{ k: 'unit.abil', abil: 'SCOUTS 6"' }] }));
  add(/^flowing flesh$/i, 'WARPMELD PACT', (g, u, en, bm) => { bm.fnp = Math.min(bm.fnp || 7, 4); bm.prof.W = 5; bm.wounds = Math.min(5, (bm.wounds || 0) + (5 - (bm.prof.W0 || 0))); return { ops: [] }; });
  add(/^risen rubricae$/i, 'RUBRICAE PHALANX', (g, u) => { g.on('declareFormations', async gg => { const c = gg.units.filter(x => x.owner === u.owner && U.unitHas(x, 'RUBRICAE')); const pick = c.filter(x => U.unitHas(x, 'RUBRIC MARINES') && U.unitHas(x, 'BATTLELINE')).slice(0, 2); const sel = pick.length ? pick : c.slice(0, 1); for (const x of sel) { x.flags.infiltrators = true; mkEff(gg, u.owner, 'Risen Rubricae', x, [{ k: 'unit.abil', abil: 'INFILTRATORS' }], 'battle'); } }); return { ops: [] }; });
  add(/^arcane thralls$/i, 'RUBRICAE PHALANX', (g, u) => { u.flags.arcaneThralls = true; g.bsRerollFns = (g.bsRerollFns || []); g.bsRerollFns.push(t => t.owner === u.owner && U.unitHas(t, 'RUBRICAE') && U.alive(u).length && U.alive(t).some(a => U.alive(u).some(b => require('./geom').hdist(a, b) <= 9))); return { ops: [] }; });
  add(/^lord of the rubricae$/i, 'RUBRICAE PHALANX', (g, u) => ({ ops: [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1, cond: 'rubricae' }] }));
  add(/^the stave abominus$/i, 'RUBRICAE PHALANX', (g, u, en, bm) => ({ ops: [{ k: 'atk.abil', scope: 'melee', abil: 'SUSTAINED HITS D3', onlyModel: bm }, { k: 'atk.abil', scope: 'melee', abil: 'DEVASTATING WOUNDS', onlyModel: bm }] }));
  add(/^warp syphon$/i, 'WARPFORGED CABAL', (g, u) => { u.flags.warpSyphon = true; return { ops: [] }; });
  add(/^the perplexing cloak$/i, 'WARPFORGED CABAL', (g, u) => { u.flags.perplexingCloak = true; g.on('startOfPhase', async gg => { const G2 = require('./geom'); const near = gg.units.some(x => x.owner === u.owner && U.unitHas(x, 'VEHICLE') && x.location === 'battlefield' && U.alive(x).some(a => U.alive(u).some(b => G2.hdist(a, b) <= 6))); u.flags.loneOperative = near; }); return { ops: [] }; });
  add(/^biomechanical mutation$/i, 'WARPFORGED CABAL', (g, u) => { g.on('startOfCommand', async (gg, who) => { if (who !== u.owner || !U.alive(u).length) return; const G2 = require('./geom'); const c = gg.units.filter(x => x.owner === who && U.unitHas(x, 'VEHICLE') && x.location === 'battlefield' && U.alive(x).some(a => U.alive(u).some(b => G2.hdist(a, b) <= 12) && a.wounds < a.prof.W)); if (!c.length) return; const t = c[0]; const n = gg.dice.expr('D3'); const m = U.alive(t).find(x => x.wounds < x.prof.W); const h = Math.min(n, m.prof.W - m.wounds); m.wounds += h; await gg.notify(`Biomechanical Mutation: ${t.name} recupera ${h} herida(s).`, who); }); return { ops: [] }; });
  add(/^warp-cursed runemaster$/i, 'WARPFORGED CABAL', (g, u) => { u.flags.ritualRangeBonusNearVehicle = 6; return { ops: [] }; });
})();
// ---- DEATH GUARD (packs 11e): reglas de destacamento + mejoras (fuente: Wahapedia 11e / pack v1.3, resumen no literal) ----
(function () {
  const DGK = 'DEATH GUARD', own = (g, p) => g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length);
  const nst = (g, p) => g.players[p].nurgle;
  const pickN = async (g, p, label, el, max) => { const done = []; for (let i = 0; i < max; i++) { const c = el.filter(x => !done.includes(x)); if (!c.length) break; const opts = ['No elegir más', ...c.map(x => x.name + ' #' + x.id)];
    const a = await g.ask('chooseAbilityOption', p, { unit: c[0], ability: label, options: opts }, () => 0); const k = typeof a === 'number' ? a : opts.indexOf(a); if (!(k > 0)) break; done.push(c[k - 1]); } return done; };
  const bsz = g => String(g.battleSize || (g.scenario && g.scenario.battleSize) || 'STRIKE FORCE').toUpperCase();
  const bysize = (g, a) => bsz(g) === 'INCURSION' ? a[0] : bsz(g) === 'ONSLAUGHT' ? a[2] : a[1];
  // Paragons of Putrescence — Hypervirulent Strains
  RULES[norm('Paragons of Putrescence')] = { pending: [], install(game, p) { game.on('startOfBattle', async () => { for (const u of game.units) if (u.owner === p && kwHas(u, DGK, 'CHARACTER')) { u.flags.contagionBonusPar = 3; u.flags.contagionBonus = Math.max(u.flags.contagionBonus || 0, 3); } const st = nst(game, p); st && st.refresh && st.refresh(); }); } };
  // Contagion Engines — Warped and Rusted Animus
  RULES[norm('Contagion Engines')] = { pending: [], install(game, p) { game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && /^(FOETID BLOAT-DRONE|FOETID BLOAT-DRONE WITH HEAVY BLIGHT LAUNCHER|HELBRUTE|MYPHITIC BLIGHT-HAULER)$/i.test(String(x.name).replace(/^.*?:\s*/, '').trim()) || U.alive(x).some(m => /^(FOETID BLOAT-DRONE|HELBRUTE|MYPHITIC BLIGHT-HAULER)/i.test(m.name || '')) )) mkEff(g, p, 'Warped and Rusted Animus', u, [{ k: 'unit.addKw', kw: 'CONTAGION ENGINE' }, { k: 'atk.abil', scope: 'ranged', abil: 'ASSAULT' }], 'battle'); }); } };
  // Flyblown Host — Verminous Haze (hasta dos PLAGUE MARINES con Infiltrators)
  RULES[norm('Flyblown Host')] = { pending: [], install(game, p) { game.on('declareFormations', async g => { const el = g.units.filter(x => x.owner === p && U.alive(x).length && U.unitHas(x, 'PLAGUE MARINES') && ['setup', 'battlefield', 'reserves'].includes(x.location)); const ch = await pickN(g, p, 'Verminous Haze', el, 2);
    for (const t of ch) { mkEff(g, p, 'Verminous Haze', t, [{ k: 'unit.abil', abil: 'INFILTRATORS' }], 'battle'); await g.notify(`Verminous Haze: ${t.name} obtiene Infiltrators.`, p); } }); } };
  // Virulent Vectorium — Worldblight (errata v1.1/1.3)
  RULES[norm('Virulent Vectorium')] = { pending: [], install(game, p) { const marked = new Set(); const T = require('./terrain');
    game.on('startOfBattle', async () => { const st = nst(game, p); if (!st) return; st.extra.push({ pred: t => { const sc = game.scenario; return (sc.objectives || []).some(o => marked.has(o) && o.controller === p && U.alive(t).some(m => T.inRange(m, o, sc))); } }); });
    game.on('endOfCommand', async (g, who) => { if (who !== p) return; const sc = g.scenario, my = own(g, p).filter(u => U.unitHas(u, DGK));
      for (const o of (sc.objectives || [])) if (o.controller === p && my.some(u => U.alive(u).some(m => T.inRange(m, o, sc)))) { o.secured = p; marked.add(o); await g.notify(`Worldblight: el marcador de objetivo ${o.id || ''} queda asegurado; las unidades enemigas a su alcance están Afflicted mientras lo controles.`, p); }
      const st = nst(g, p); st && st.refresh && st.refresh(); }); } };
  // Mortarion's Hammer — Miasmic Bombardment
  RULES[norm('Mortarions Hammer')] = { pending: [], install(game, p) { const G2 = require('./geom'); let eff = [];
    game.on('startOfRound', async g => { eff.forEach(u => { delete u.flags.afflictedForced; }); eff = []; const mine = own(g, p).flatMap(u => U.alive(u)); const el = g.units.filter(e => e.owner !== p && e.location === 'battlefield' && U.alive(e).length && !U.alive(e).some(t => mine.some(m => G2.hdist(m, t) <= 12 + 1e-9)));
      const n = bysize(g, [1, 2, 3]); const ch = await pickN(g, p, 'Miasmic Bombardment', el, n); for (const t of ch) { t.flags.afflictedForced = true; eff.push(t); await g.notify(`Miasmic Bombardment: ${t.name} está Afflicted hasta el final de la ronda.`, p); } const st = nst(g, p); st && st.refresh && st.refresh(); });
    game.on('endOfRound', async g => { eff.forEach(u => { delete u.flags.afflictedForced; }); eff = []; const st = nst(g, p); st && st.refresh && st.refresh(); }); } };
  // Champions of Contagion — Manifold Maladies
  RULES[norm('Champions of Contagion')] = { pending: [], install(game, p) { game.on('startOfRound', async g => { const st = nst(g, p); if (!st || !st.plague) return; const opts = ['Skullsquirm Blight', 'Rattlejoint Ague', 'Scabrous Soulrot'];
    const c = await g.ask('selectPlague', p, { options: opts }, () => st.plague); if (opts.includes(c) && c !== st.plague) { st.plague = c; await g.notify(`Manifold Maladies: nueva Plaga ${c}.`, p); st.rebuild && st.rebuild(); } }); } };
  // Tallyband Summoners — Reverberant Rancidity
  RULES[norm('Tallyband Summoners')] = { pending: [], install(game, p) { const G2 = require('./geom');
    const near = (a, b) => U.alive(a).some(m => U.alive(b).some(t => G2.hdist(m, t) <= 7 + 1e-9));
    const sync = () => { const mine = own(game, p); for (const u of mine) { const pl = U.unitHas(u, 'PLAGUE LEGIONS'), dg = U.unitHas(u, DGK);
      if (pl) u.flags.nurglesGift = mine.some(x => x !== u && U.unitHas(x, DGK) && near(u, x)); if (dg) u.flags.contagionBonus = Math.max(u.flags.contagionBonusBase || 0, mine.some(x => U.unitHas(x, 'PLAGUE LEGIONS') && near(u, x)) ? 3 : 0); const bs = u.flags.contagionBonusPar || 0; if (dg) u.flags.contagionBonus = Math.max(u.flags.contagionBonus || 0, bs); }
      const st = nst(game, p); st && st.refresh && st.refresh(); };
    for (const ev of ['startOfBattle', 'startOfMovement', 'startOfShooting', 'startOfCharge', 'startOfFight', 'unitMoved', 'unitSetUp']) game.on(ev, async () => sync()); } };
  // Shamblerot Vectorium — Numberless Horde
  RULES[norm('Shamblerot Vectorium')] = { pending: [], install(game, p) { const R = require('./roster'); const rounds = () => bysize(game, [[2, 3], [2, 3, 4], [2, 3, 4, 5]]);
    game.on('startOfCommand', async (g, who) => { if (who !== p || !rounds().includes(g.round)) return; let nu; try { nu = R.makeUnit(R.loadDB(), 'POXWALKERS', { owner: p, count: 10 }); } catch (e) { return; }
      nu.location = 'reserves'; nu.models.forEach(m => { m.onBattlefield = false; }); g.units.push(nu); mkEff(g, p, 'Numberless Horde', nu, [{ k: 'unit.addKw', kw: 'BATTLELINE' }], 'battle'); await g.notify(`Numberless Horde: se añade una unidad de 10 POXWALKERS a tus Reservas estratégicas.`, p); });
    game.on('startOfBattle', async g => { for (const u of g.units) if (u.owner === p && U.unitHas(u, 'POXWALKERS')) mkEff(g, p, 'Numberless Horde', u, [{ k: 'unit.addKw', kw: 'BATTLELINE' }], 'battle'); }); } };
  // Death Lord's Chosen — Deadly Vectors
  RULES[norm('Death Lords Chosen')] = { pending: [], install(game, p) { game.on('startOfCommand', async (g, who) => { if (who === p) return; const st = nst(g, p); if (!st) return;
    for (const u of g.units.filter(x => x.owner !== p && x.location === 'battlefield' && U.alive(x).length && x._affl)) { const base = g.dice.twoD6(); const half = U.alive(u).length * 2 < (u.startingStrength || U.alive(u).length); const r = base - (half ? 1 : 0);
      await g.notify(`Deadly Vectors: ${u.name} (Afflicted) tira 2D6 = ${base}${half ? ' −1 (por debajo de la mitad)' : ''} = ${r}${r <= 6 ? ' → sufre D3 heridas mortales' : ''}.`, p);
      if (r <= 6) { const n = g.dice.expr('D3'); A.mortalWounds(g.ctx(), u, n); } } }); } };
})();
const RULES11 = {};   // reglas de destacamento de la 11.ª edición (Codex 11e, Wahapedia); lo que no esté aquí usa RULES (10e)
function install(game) {
  if (game._detInstalled) return; game._detInstalled = true;
  game.players.forEach((pl, p) => { (pl.detachments || [pl.detachment]).forEach(dn => { const r = (game.edition !== '10e' && RULES11[norm(dn)]) || RULES[norm(dn)]; if (r) r.install(game, p); }); });
  game.on('startOfBattle', async () => { await assignEnhancements(game); installEnhancements(game); await Promise.all(game._enhPromises || []); });
}
try { if (RULES[norm('Questoris Companions')]) { RULES[norm('Questoris Companions')].pending = []; RULES[norm('Questoris Companions')].implementedIn = 'chivalric.js (Heroes of Legend: Oath adicional)'; } } catch (e) { /* sin regla */ }
try { if (RULES[norm('Persecution Prospect')]) { RULES[norm('Persecution Prospect')].pending = []; RULES[norm('Persecution Prospect')].implementedIn = 'armyrules.js (Guerrilla Adepts / assailed / pinned)'; } } catch (e) { /* sin regla */ }
try { if (RULES[norm('Kabalite Cartel')]) { RULES[norm('Kabalite Cartel')].pending = []; RULES[norm('Kabalite Cartel')].implementedIn = 'armyrules.js (Murderous Agenda)'; } } catch (e) { /* sin regla */ }
module.exports = { bespFor, plainRestrictionOk, RULES11, litNorm, mkEff, endEff, assignEnhancements, enhEligible, sentencesOf, install, RULES, norm, parseArmyRule, parseEnhancement, installEnhancements, bespFor };
// ── Mejoras 11e (Wahapedia 11e, páginas de unidad dic-2026): lote 1 ──
(function () {
  const add = (re, det, f) => ENH_BESP.push([re, f, det]);
  const doc = (u, d) => (u.flags.doctrines || []).includes(d);
  const mine = (g, u, en, ops, name) => g.on('startOfBattle', async gg => { mkEff(gg, u.owner, name, u, ops, 'battle'); });
  const bl = (m) => U.modelKw(m).includes('BATTLELINE');
  add(/^the honour vehement$/i, 'GLADIUS TASK FORCE', (g, u, en, bm) => ({ ops: [{ k: 'wep.A', scope: 'melee', n: 1, onlyModel: bm, nFn: (gg, un) => doc(un, 'assault') ? 2 : 1 }, { k: 'atk.mod', scope: 'melee', stat: 's', n: 1, nFn: (gg, un, m) => m === bm ? (doc(un, 'assault') ? 2 : 1) : 0 }] }));
  add(/^fire discipline$/i, 'GLADIUS TASK FORCE', () => ({ ops: [{ k: 'atk.abil', scope: 'ranged', abil: 'SUSTAINED HITS 1' }, { k: 'unit.flag', flag: 'advReroll', val: true, cond: { fn: (gg, un) => doc(un, 'devastator') } }] }));
  add(/^eye of the primarch$/i, 'BASTION TASK FORCE', (g, u, en, bm) => ({ ops: [{ k: 'atk.abil', scope: 'ranged', abil: 'PRECISION', cond: { fn: (gg, un, m) => m === bm || bl(m) } }] }));
  add(/^blades of valour$/i, 'BASTION TASK FORCE', (g, u, en, bm) => ({ ops: [{ k: 'atk.mod', scope: 'melee', stat: 'ap', n: 1, nFn: (gg, un, m) => (m === bm || bl(m)) ? 1 : 0 }] }));
  add(/^hero of the chapter$/i, 'BASTION TASK FORCE', (g, u) => { u.keywords = [...new Set([...(u.keywords || []), 'BATTLELINE'])]; return { ops: [] }; });
  add(/^weapons of the first legion$/i, 'UNFORGIVEN TASK FORCE', (g, u, en, bm) => ({ ops: [{ k: 'wep.A', scope: 'melee', n: 1, onlyModel: bm, nFn: (gg, un) => un.battleShocked ? 2 : 1 }, { k: 'atk.mod', scope: 'melee', stat: 's', nFn: (gg, un, m) => m === bm ? (un.battleShocked ? 2 : 1) : 0, n: 1 }, { k: 'atk.mod', scope: 'melee', stat: 'd', nFn: (gg, un, m) => m === bm ? (un.battleShocked ? 2 : 1) : 0, n: 1 }] }));
  add(/^feral rage$/i, 'SAGA OF THE HUNTER', (g, u, en, bm) => ({ ops: [{ k: 'wep.A', scope: 'melee', n: 1, onlyModel: bm, nFn: (gg, un) => 1 + (gg.tf(un).charged ? 1 : 0) }] }));
  add(/^paragon of fury$/i, 'GODHAMMER ASSAULT FORCE', (g, u, en, bm) => ({ ops: [{ k: 'atk.mod', scope: 'melee', stat: 's', n: 2, nFn: (gg, un, m) => m === bm ? 2 : 0 }, { k: 'atk.mod', scope: 'melee', stat: 'd', n: 1, nFn: (gg, un, m) => (m === bm && gg.tf(un).disembarked) ? 1 : 0 }] }));
})();
// ── Mejoras 11e lote 2 (Wahapedia 11e) ──
(function () {
  const add = (re, det, f) => ENH_BESP.push([re, f, det]);
  const once = (name, text, apply) => (g, u) => { let used = false; g.on('startOfFight', async gg => { if (used || !U.alive(u).length || u.location !== 'battlefield') return; const a = await gg.ask('useOncePerBattle', u.owner, { unit: u, ability: name, text }, () => true); if (!a) return; used = true; apply(gg, u); }); return { ops: [] }; };
  add(/^speed of the primarch$/i, 'LIBERATOR ASSAULT GROUP', once('Speed of the Primarch', 'Hasta el final de la fase, los modelos de la unidad tienen Fights First.', (g, u) => { g.tf(u).fightsFirstTurn = g.turn; }));
  add(/^rage-fuelled warrior$/i, 'LIBERATOR ASSAULT GROUP', (g, u, en, bm) => { let used = false; g.on('startOfFight', async gg => { if (used || !U.alive(u).length || u.location !== 'battlefield' || !U.alive(u).includes(bm)) return; const a = await gg.ask('useOncePerBattle', u.owner, { unit: u, ability: 'Rage-fuelled Warrior', text: 'Hasta el final de la fase, las armas cuerpo a cuerpo del portador tienen [SUSTAINED HITS 3].' }, () => true); if (!a) return; used = true; mkEff(gg, u.owner, 'Rage-fuelled Warrior', u, [{ k: 'atk.abil', scope: 'melee', abil: 'SUSTAINED HITS 3', cond: { fn: (g2, un, m) => m === bm } }], 'phase'); }); return { ops: [] }; });
  add(/^bombast omnivox$/i, 'BASTION TASK FORCE', (g, u, en, bm) => { g.on('stratagemUsed', async (gg, def, player, target) => { if (player !== u.owner || target !== u || !U.alive(u).includes(bm)) return; const bl = (u.keywords || []).includes('BATTLELINE') || U.unitKeywords(u).has('BATTLELINE'); const r = gg.dice.d6(); const t = r + (bl ? 1 : 0); await gg.notify(`Bombast Omnivox: D6 = ${r}${bl ? ' +1 (BATTLELINE)' : ''} = ${t}${t >= 4 ? ' → ganas 1 PC' : ''}.`, u.owner); if (t >= 4) gg.players[u.owner].cp += 1; }); return { ops: [] }; });
  add(/^herald of sacred slaughter$/i, 'GODHAMMER ASSAULT FORCE', (g, u) => { g.on('startOfBattle', async gg => { const t = u.embarkedIn; if (t && U.unitKeywords(t).has('DEDICATED TRANSPORT')) mkEff(gg, u.owner, 'Herald of Sacred Slaughter', t, [{ k: 'unit.abil', abil: 'SCOUTS 9"' }], 'battle'); }); return { ops: [] }; });
})();
// ── Mejoras 11e lote 3 ──
(function () {
  const add = (re, det, f) => ENH_BESP.push([re, f, det]);
  add(/^stubborn tenacity$/i, 'UNFORGIVEN TASK FORCE', (g, u, en, bm) => { const lead = (gg, un) => U.alive(un).includes(bm) && U.strengthState(un).belowStart; return { ops: [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1, cond: { fn: (gg, un) => lead(gg, un) } }, { k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, cond: { fn: (gg, un) => lead(gg, un) && !!un.battleShocked } }] }; });
  add(/^icon of the angel$/i, 'LIBERATOR ASSAULT GROUP', (g, u) => { g.on('startOfBattle', async () => { u.flags.forceDesperateOnEnemies = true; u.flags.forceDesperateExcl = ['MONSTER', 'VEHICLE']; u.flags.hazardMinusShocked = true; }); return { ops: [] }; });
})();
// ── Mejoras 11e lote 4 ──
(function () {
  const add = (re, det, f) => ENH_BESP.push([re, f, det]);
  const G4 = require('./geom'), T4 = require('./terrain');
  add(/^augury servo-host$/i, 'GODHAMMER ASSAULT FORCE', (g, u, en, bm) => { g.on('startOfShooting', async gg => {
    if (gg.active !== u.owner || !U.alive(u).includes(bm) || u.location !== 'battlefield') return;
    const foes = gg.units.filter(e => e.owner !== u.owner && e.location === 'battlefield' && !e.embarkedIn && U.alive(e).length && U.alive(e).some(em => U.alive(u).some(m => G4.hdist(m, em) <= 12 + 1e-9 && (!gg.env || T4.visible(m, em, gg.env())))));
    if (!foes.length) return;
    const c = foes.length === 1 ? foes[0] : await gg.ask('selectEnemyUnit', u.owner, { units: foes, reason: 'Augury Servo-host: sin Benefit of Cover' }, () => foes[0]); const t = foes.includes(c) ? c : foes[0];
    const had = t.flags.noCover; t.flags.noCover = true;
    await gg.notify(`Augury Servo-host: ${t.name} no puede tener el Benefit of Cover hasta el final de la fase.`, u.owner);
    let done = false; gg.on('endOfPhase', async () => { if (done) return; done = true; t.flags.noCover = had; }); }); return { ops: [] }; });
})();
// ── Mejoras 11e lote 6: cambiar tirada a 6 sin modificar (sixChangers) ──
(function () {
  const add = (re, det, f) => ENH_BESP.push([re, f, det]);
  add(/^gift of foresight$/i, 'LIBERATOR ASSAULT GROUP', (g, u, en, bm) => { g.on('startOfBattle', async gg => { (gg.sixChangers ||= []).push({ id: u.id + ':Gift of Foresight', name: 'Gift of Foresight', owner: u.owner, unit: u, per: 'round', kinds: ['hit', 'wound', 'save'], models: () => [bm] }); }); return { ops: [] }; });
  add(/^forged in battle$/i, 'FIRESTORM ASSAULT FORCE', (g, u, en, bm) => { g.on('startOfBattle', async gg => { (gg.sixChangers ||= []).push({ id: u.id + ':Forged in Battle', name: 'Forged in Battle', owner: u.owner, unit: u, per: 'turn', kinds: ['hit', 'save'], models: () => U.alive(u).includes(bm) ? u.models : [] }); }); return { ops: [] }; });
})();
(function () {
  ENH_BESP.push([/^adamantine mantle$/i, (g, u, en, bm) => { g.on('startOfBattle', async () => { u.flags.adamantineMantle = true; }); return { ops: [] }; }, 'FIRESTORM ASSAULT FORCE']);
})();
(function () {
  ENH_BESP.push([/^battle-psalm precentor$/i, (g, u) => { g.on('startOfBattle', async () => { u.flags.psalmPrecentor = true; }); return { ops: [] }; }, 'GODHAMMER ASSAULT FORCE']);
})();
(function () {   // Fear Made Manifest (1st Company, 11e) = mismo efecto que Medusan Roar (6" del portador, 1 modelo; una vez por batalla D3)
  const med = ENH_BESP.find(e => e[0].test('medusan roar'));
  if (med) ENH_BESP.push([/^fear made manifest(?: \(aura\))?$/i, (g, u, en, bm) => med[1](g, u, { ...en, name: 'Fear Made Manifest' }, bm), '1ST COMPANY TASK FORCE']);
})();
// ══ Reglas de destacamento 11e (Codex 11e, Wahapedia dic-2026). Se usan solo si la partida es en modo 11e; en modo 10e rige RULES. ══
(function () {
  const AA = x => kwHas(x, 'ADEPTUS ASTARTES');
  const chargeAfter = [{ k: 'unit.elig', do: 'declare a charge', after: 'advanced' }, { k: 'unit.elig', do: 'declare a charge', after: 'fellback' }];
  // Stormlance — Lightning Assault
  RULES11[norm('Stormlance Task Force')] = { install(game, p) { game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && AA(x))) mkEff(g, p, 'Lightning Assault', u, chargeAfter.map(o => ({ ...o })), 'battle'); }); } };
  // Spearpoint — Storm-swift Onslaught + Wrath of the First Khan (11e: solo si no está enganchada, Normal move de hasta 6")
  RULES11[norm('Spearpoint Task Force')] = { install(game, p) {
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && AA(x))) mkEff(g, p, 'Storm-swift Onslaught', u, chargeAfter.map(o => ({ ...o })), 'battle'); });
    game.on('modelDestroyed', async (g, m) => { const v = m && m.unit; if (!v || v.owner === p || g.phase !== 'fight' || U.alive(v).length) return; const a = v.lastAttackerUnit; if (a && a.owner === p && kwHas(a, 'SUBODEN KHAN')) a.flags.khanKill = g.turn + ':' + g.round; });
    game.on('endOfFight', async g => { for (const u of g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && kwHas(x, 'SUBODEN KHAN') && x.flags.khanKill === g.turn + ':' + g.round)) {
      if (g.engaged(u).length) continue;
      if (!(await g.ask('useUnitAbility', p, { unit: u, ability: 'Wrath of the First Khan', text: `${u.name} destruyó una o más unidades enemigas y está libre: puede hacer un movimiento normal de hasta 6".` }, () => true))) continue;
      await g.notify(`Wrath of the First Khan: ${u.name} hace un movimiento normal de hasta 6".`, p);
      await g.runMove(u, p, 'normal', { maxFor: () => 6, passMVEnemies: false }, {}); } }); } };
  // Ironstorm — Armoured Wrath: una vez por fase por unidad, repetir una tirada de impacto, herida o daño
  RULES11[norm('Ironstorm Spearhead')] = { install(game, p) {
    const set = async (g, u, who) => { if (who !== p || u.owner !== p || !AA(u) || !U.alive(u).length) return;
      const opt = await g.ask('selectAbilityMode', p, { unit: u, ability: 'Armoured Wrath', options: ['hit', 'wound', 'damage'] }, () => 'hit'); const k = opt === 'wound' ? 'wound' : opt === 'damage' ? 'dmg' : 'hit';
      u.flags.freeRr = { [k]: 1 }; await g.notify(`Armoured Wrath: ${u.name} puede repetir una tirada de ${opt === 'damage' ? 'daño' : opt === 'wound' ? 'herida' : 'impacto'}.`, p); };
    game.on('unitSelectedToShoot', set); game.on('unitSelectedToFight', set);
    for (const ev of ['afterShooting', 'afterFight']) game.on(ev, async (g, su) => { if (su.owner === p && su.flags.freeRr && (su.flags.freeRr.hit || su.flags.freeRr.wound || su.flags.freeRr.dmg)) su.flags.freeRr = null; }); } };
  // Shadowmark Talon — Shadow Tactics (v1.7): en la fase de Disparo rival, cuando una unidad enemiga es seleccionada para disparar, tus unidades ADEPTUS ASTARTES a más de 12" de ella tienen Stealth hasta que haya disparado
  RULES11[norm('Shadowmark Talon')] = { install(game, p) { game.on('unitSelectedToShoot', async (g, shooter) => { if (shooter.owner === p || g.active === p) return; const eff = [];
    for (const u of g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && AA(x) && g.unitDist(x, shooter) > 12 + 1e-9)) eff.push(mkEff(g, p, 'Shadow Tactics', u, [{ k: 'unit.abil', abil: 'STEALTH' }], 'phase'));
    if (eff.length) { let fin = false; g.on('afterShooting', async (g2, u2) => { if (fin || u2 !== shooter) return; fin = true; eff.forEach(endEff); }); } }); } };
  // Angelic Inheritors — Legacy of the Angel: al inicio de la 1.ª ronda, dos de tres Angelic Legacy para tus A.A. CHARACTER
  RULES11[norm('Angelic Inheritors')] = { install(game, p) {
    game.on('startOfBattle', async g => { let left = ['Sanguinary Grace', 'Carmine Wrath', 'Their Appointed Hour']; const chosen = [];
      for (let i = 0; i < 2; i++) { const c = await g.ask('selectAbilityMode', p, { ability: 'Legacy of the Angel', options: left.slice(), reason: `Elige la Angelic Legacy ${i + 1}/2` }, () => left[0]); const pick = left.includes(c) ? c : left[0]; chosen.push(pick); left = left.filter(x => x !== pick); }
      const ops = []; if (chosen.includes('Sanguinary Grace')) ops.push({ k: 'unit.elig', do: 'shoot', after: 'fellback' }, { k: 'unit.elig', do: 'declare a charge', after: 'fellback' });
      if (chosen.includes('Carmine Wrath')) ops.push({ k: 'atk.rr', scope: 'all', what: 'hit', v: 1 }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 1 });
      if (chosen.includes('Their Appointed Hour')) ops.push({ k: 'unit.flag', flag: 'advReroll', val: true }, { k: 'unit.rrCharge' });
      for (const u of g.units.filter(x => x.owner === p && AA(x) && kwHas(x, 'CHARACTER'))) mkEff(g, p, 'Legacy of the Angel', u, ops.map(o => ({ ...o })), 'battle');
      await g.notify(`Legacy of the Angel: activas ${chosen.join(' y ')} hasta el final de la batalla para tus ADEPTUS ASTARTES CHARACTER.`, p); }); } };
  // Saga of the Great Wolf — Master of Wolves (Hunting Packs) + Howling Onslaught
  RULES11[norm('Saga of the Great Wolf')] = { install(game, p) { const used = new Set(); let active = null, howl = false;
    const is = (u, k) => active === k && u.owner === p && AA(u);
    game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p && AA(x))) mkEff(g, p, 'Master of Wolves', u, [
      { k: 'unit.flag', flag: 'advReroll', val: true, cond: { fn: () => is(u, 'Encircling Jaws') } }, { k: 'unit.rrCharge', cond: { fn: () => is(u, 'Encircling Jaws') } },
      { k: 'atk.mod', scope: 'ranged', stat: 'to hit', n: 1, cond: { fn: (gg, a) => is(a.unit || a, "Hunter's Eye") } }], 'battle'); });
    game.on('startOfCommand', async (g, who) => { if (who !== p) return; active = null;
      let opts = ['Encircling Jaws', "Hunter's Eye", 'Ferocious Strike'].filter(x => !used.has(x));
      const logan = g.units.some(u => u.owner === p && kwHas(u, 'LOGAN GRIMNAR') && u.location === 'battlefield' && U.alive(u).length);
      if (!opts.length && !(logan && !howl)) return;
      let pool = opts.slice(); if (logan && !howl && used.size) pool = ['Encircling Jaws', "Hunter's Eye", 'Ferocious Strike'];
      const c = await g.ask('selectAbilityMode', p, { ability: 'Master of Wolves', options: pool.concat(['(ninguna)']), reason: 'Elige una Hunting Pack (cada una solo una vez por batalla)' }, () => pool[0]); if (!pool.includes(c)) return;
      if (used.has(c)) { howl = true; await g.notify('Howling Onslaught: repites una Hunting Pack ya elegida (una vez por batalla).', p); } used.add(c); active = c;
      await g.notify(`Master of Wolves: Hunting Pack activa hasta tu siguiente fase de mando: ${c}.`, p); });
    game.on('unitSelectedToFight', async (g, u, who) => { if (!is(u, 'Ferocious Strike') || !U.alive(u).length) return;
      const c = await g.ask('selectAbilityMode', p, { unit: u, ability: 'Ferocious Strike', options: ['LETHAL HITS', 'SUSTAINED HITS 1'] }, () => 'LETHAL HITS'); const ab = c === 'SUSTAINED HITS 1' ? 'SUSTAINED HITS 1' : 'LETHAL HITS';
      mkEff(g, p, 'Ferocious Strike', u, [{ k: 'atk.abil', scope: 'melee', abil: ab }], 'phase'); }); } };
  // Saga of the Beastslayer — Legendary Slayers (11e): [LETHAL HITS] contra CHARACTER/MONSTER/VEHICLE o con la Saga completada
  RULES11[norm('Saga of the Beastslayer')] = { install(game, p) { let tally = 0, target = null, pend = new Set(); const K = ['CHARACTER', 'MONSTER', 'VEHICLE'], isK = x => K.some(k => U.unitKeywords(x).has(k));
    const done = () => target != null && tally >= target;
    game.on('startOfBattle', async g => { const foes = g.units.filter(x => x.owner !== p && isK(x)); target = Math.ceil(foes.length / 2);
      await g.notify(`Saga of the Beastslayer: objetivo ${target} (la mitad, redondeando hacia arriba, de las unidades enemigas CHARACTER/MONSTER/VEHICLE).`, p);
      for (const u of g.units.filter(x => x.owner === p && AA(x))) mkEff(g, p, 'Legendary Slayers', u, [{ k: 'atk.abil', scope: 'all', abil: 'LETHAL HITS', cond: { fn: (gg, a, m, t) => done() || (!!t && isK(t)) } }], 'battle'); });
    game.on('modelDestroyed', async (g, m) => { const v = m && m.unit; if (!v || v.owner === p || U.alive(v).length || !v.lastAttackerUnit || v.lastAttackerUnit.owner !== p || !AA(v.lastAttackerUnit) || !isK(v)) return; pend.add(v); });
    for (const ev of ['afterShooting', 'afterFight']) game.on(ev, async (g, su) => { if (su.owner !== p || !pend.size) return; const n = pend.size; pend = new Set(); tally += n; await g.notify(`Saga of the Beastslayer: +${n} (marcador ${tally}/${target})${done() ? ' — ¡Saga completada!' : ''}.`, p); }); } };
})();
(function () {   // The Imperium's Sword (1st Company, 11e)
  ENH_BESP.push([/^the imperium.s sword$/i, (g, u, en, bm) => { let used = false, on = false;
    g.on('startOfFight', async gg => { if (used || !U.alive(u).includes(bm) || u.location !== 'battlefield') return;
      if (!(await gg.ask('useOncePerBattle', u.owner, { unit: u, ability: "The Imperium's Sword", text: 'Hasta el final de la fase, +1 al Ataques de las armas cuerpo a cuerpo de todos los demás modelos de la unidad.' }, () => true))) return;
      used = true; on = true; await gg.notify(`The Imperium's Sword: +1 Ataques a todos los modelos de ${u.name} hasta el final de la fase.`, u.owner); });
    g.on('endOfPhase', async () => { on = false; });
    return { ops: [{ k: 'wep.A', scope: 'melee', n: 1, nFn: (gg, un, m) => m === bm ? 1 : (on ? 1 : 0) }] }; }, '1ST COMPANY TASK FORCE']);
})();
(function () {   // Master of Manoeuvre (Company of Hunters, 11e): sus puntos no cuentan para el límite de Strategic Reserves; para el despliegue la ronda cuenta como una más
  ENH_BESP.push([/^master of manoeuvre$/i, (g, u) => { u.flags.reserveExempt = true; u.flags.roundPlus1 = true; return { ops: [] }; }, 'COMPANY OF HUNTERS']);
})();
