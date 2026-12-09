'use strict';
// Psykers (Unstable Energies / Librarius): psyker level por unidad, habilidades psíquicas con "psychic level",
// tirada psíquica (D6; con un 1 la unidad queda en battle-shock) y presupuesto por ronda de batalla.
const U = require('./unit'), E = require('./effects'), G0 = require('./geom'), T = require('./terrain');
const A0 = require('./attack');

const PL = require('./psyker_levels.json');
const NAME_RE = /^(.*?) \(psychic level (\d+)(?:, (once per army, per battle round))?\)$/i;
const LEVEL_RE = /\(psyker level (\d+)\)/i;

function mk(g, u, name, target, ops, duration) {
  const eff = { ctx: null, stratagem: name, player: u.owner, target, round: g.round, turn: g.turn, phase: g.phase, ops: ops.map(o => ({ ...o })), duration, undo: [], source: 'datasheet' };
  (g.activeEffects ||= []).push(eff); E.applyOps(g, eff); return eff;
}
const visible = (g, u, t) => { const env = g.env && g.env(); return !env || U.alive(u).some(m => U.alive(t).some(tm => T.visible(m, tm, env))); };
async function pickEnemy(g, u, ab, rng, needVis) {
  const c = g.units.filter(e => e.owner !== u.owner && e.location === 'battlefield' && U.alive(e).length && (rng == null || U.alive(u).some(m => U.alive(e).some(em => G0.hdist(m, em) <= rng + 1e-9))) && (!needVis || visible(g, u, e)));
  if (!c.length) { await g.notify(`${ab.name}: no hay unidad enemiga válida.`, u.owner); return null; }
  const x = c.length === 1 ? c[0] : await g.ask('selectEnemyUnit', u.owner, { units: c, reason: ab.name }, () => c[0]); return c.includes(x) ? x : c[0];
}
// efecto de cada habilidad (por nombre). ctx: { target } cuando hay unidad enemiga/desembarcada implicada
const EFFECTS = {
  'quickening': async (g, u, ab) => { const eff = mk(g, u, ab.name, u, [{ k: 'unit.elig', do: 'declare a charge', after: 'advanced' }], 'nextCommand'); const had = u.flags.doctrines; u.flags.doctrines = Array.from(new Set([...(had || []), 'assault'])); eff.undo.push(() => { u.flags.doctrines = had; }); await g.notify(`${ab.name}: la doctrina ASSAULT está activa para ${u.name} además de cualquier otra hasta el inicio de tu próxima fase de Mando.`, u.owner); },
  'transfixing gaze': async (g, u, ab) => { const eff = mk(g, u, ab.name, u, [{ k: 'unit.flag', flag: 'transfixingGaze' }], 'turn'); await g.notify(`${ab.name}: hasta el final del turno, las unidades enemigas a 6" de ${u.name} que se retiren deberán hacer una tirada de Liderazgo; si la fallan deberán Remain Stationary.`, u.owner); },
  'prescience': async (g, u, ab) => { mk(g, u, ab.name, u, [{ k: 'unit.stat', stat: 'Sv', n: -1 }], 'nextCommand'); await g.notify(`${ab.name}: ${u.name} tiene +1 Sv hasta el inicio de tu próximo turno.`, u.owner); },
  'telepathic assault': async (g, u, ab) => { const t = await pickEnemy(g, u, ab, 24, true); if (!t) return; const n = g.dice.expr('D3') + g.dice.expr('D3'); await g.notify(`${ab.name}: ${t.name} sufre ${n} heridas mortales (2D3).`, u.owner); A0.mortalWounds(g.ctx(), t, n, true); await g.flushDestroyed(); },
  'engulfing fear': async (g, u, ab) => { const t = await pickEnemy(g, u, ab, 12, false); if (!t) return; await g.notify(`${ab.name}: ${t.name} hace una tirada de battle-shock con −1.`, u.owner); const r = U.battleShockRoll(t, g.dice, -1); if (!r.success) await g.trigger('battleShockFailed', t); await g.notify(`${ab.name}: ${t.name} → ${r.roll} ${r.success ? 'superado' : 'fallado'}.`, t.owner); },
  'whispers of the shadow forest': async (g, u, ab) => { mk(g, u, ab.name, u, [{ k: 'def.mod', stat: 'to hit', n: -1 }], 'phase'); await g.notify(`${ab.name}: los ataques contra ${u.name} tienen −1 a impactar hasta el final de la fase.`, u.owner); },
  'shrouding': async (g, u, ab) => { mk(g, u, ab.name, u, [{ k: 'def.mod', stat: 'to hit', n: -1 }], 'phase'); await g.notify(`${ab.name}: los ataques contra ${u.name} tienen −1 a impactar hasta el final de la fase.`, u.owner); },
  'soul sight': async (g, u, ab) => { const t = await pickEnemy(g, u, ab, null, true); if (!t) return; const cond = { fn: (gg, a, m, tg) => tg === t }; for (const f of g.units.filter(f => f.owner === u.owner && f.location === 'battlefield' && U.alive(f).length)) mk(g, u, ab.name, f, [{ k: 'atk.abil', scope: 'ranged', abil: 'IGNORES COVER', cond }], 'phase'); await g.notify(`${ab.name}: los ataques a distancia contra ${t.name} tienen [IGNORES COVER] hasta el final de la fase.`, u.owner); },
  'might of heroes': async (g, u, ab) => { mk(g, u, ab.name, u, [{ k: 'atk.mod', scope: 'melee', stat: 's', n: 2 }], 'phase'); await g.notify(`${ab.name}: los ataques cuerpo a cuerpo de ${u.name} tienen +2 F hasta el final de la fase.`, u.owner); },
  'thunderous force': async (g, u, ab) => { mk(g, u, ab.name, u, [{ k: 'wep.R', scope: 'ranged', n: 6 }], 'phase'); await g.notify(`${ab.name}: los ataques a distancia de ${u.name} tienen +6" de alcance hasta el final de la fase.`, u.owner); },
  'veil of time': async (g, u, ab) => { u.flags.advSix = true; const off = async (g2, mu) => { if (mu !== u) return; delete u.flags.advSix; g2.hooks.unitMoved = (g2.hooks.unitMoved || []).filter(f => f !== off); }; g.on('unitMoved', off); await g.notify(`${ab.name}: ${u.name} puede cambiar su tirada de avance a un 6.`, u.owner); },
  'force dome': async (g, u, ab) => { mk(g, u, ab.name, u, [{ k: 'unit.inv', x: 4 }], 'nextCommand'); await g.notify(`${ab.name}: ${u.name} tiene salvación invulnerable 4+ hasta el inicio de tu próximo turno.`, u.owner); },
  'murderous hurricane': async (g, u, ab) => { const t = await pickEnemy(g, u, ab, 12, true); if (!t) return; mk(g, u, ab.name, t, [{ k: 'unit.flag', flag: 'noSnap' }], 'turn'); await g.notify(`${ab.name}: ${t.name} no puede hacer Snap shooting este turno.`, u.owner); },
  'storm caller': async (g, u, ab) => { mk(g, u, ab.name, u, [{ k: 'unit.detection', n: -3 }], 'phase'); await g.notify(`${ab.name}: ${u.name} tiene −3" de detection range hasta el final de la fase.`, u.owner); },
  "tempest's wrath": async (g, u, ab) => { const t = await pickEnemy(g, u, ab, 18, true); if (!t) return; t.flags.suppressed = { by: u.owner, ranged: false, src: ab.name }; await g.notify(`${ab.name}: ${t.name} queda suppressed hasta el inicio de tu próximo turno (sus ataques tienen −1 a impactar).`, u.owner); },
  'warpath': async (g, u, ab) => { const ops = /Lethal Hits/i.test(ab.text) ? [{ k: 'atk.abil', scope: 'melee', abil: 'LETHAL HITS' }, { k: 'atk.abil', scope: 'melee', abil: 'PSYCHIC' }] : [{ k: 'atk.rr', scope: 'melee', what: 'wound', v: 1 }, { k: 'atk.abil', scope: 'melee', abil: 'PSYCHIC' }]; mk(g, u, ab.name, u, ops, 'phase'); await g.notify(`${ab.name}: los ataques cuerpo a cuerpo de ${u.name} ${/Lethal Hits/i.test(ab.text) ? 'tienen [LETHAL HITS] y [PSYCHIC]' : 'pueden repetir tiradas de herir de 1 y tienen [PSYCHIC]'} hasta el final de la fase.`, u.owner); },
  'da jump': async (g, u, ab) => { u.location = 'reserves'; U.alive(u).forEach(m => { m.onBattlefield = false; }); u.flags.ingressRound1 = false; U.alive(u).forEach(m => { if (!m.keywords.includes('DEEP STRIKE')) m.keywords.push('DEEP STRIKE'); }); await g.notify(`${ab.name}: ${u.name} pasa a Strategic Reserves y tiene Deep Strike.`, u.owner); },
  'roar of mork': async (g, u, ab) => { const t = await pickEnemy(g, u, ab, 12, false); if (!t) return; if (U.unitHas(t, 'MONSTER') || U.unitHas(t, 'VEHICLE')) { await g.notify(`${ab.name}: ${t.name} es MONSTER/VEHICLE; no es un objetivo válido.`, u.owner); return; }
    const mod = -Math.floor(U.alive(u).length / 10); await g.notify(`${ab.name}: ${t.name} hace una tirada de battle-shock${mod ? ' con ' + mod + ' (−1 por cada 10 modelos de ' + u.name + ')' : ' (sin modificador: ' + u.name + ' tiene menos de 10 modelos)'}.`, u.owner); const r = U.battleShockRoll(t, g.dice, mod); if (!r.success) await g.trigger('battleShockFailed', t); await g.notify(`${ab.name}: ${t.name} → ${r.roll} ${r.success ? 'superado' : 'fallado'}.`, t.owner); },
  'visions of violence': async (g, u, ab) => { mk(g, u, ab.name, u, [{ k: 'unit.abil', abil: 'FIGHTS FIRST' }], 'phase'); await g.notify(`${ab.name}: ${u.name} tiene Fights First hasta el final de la fase.`, u.owner); },
  'beastscent': async (g, u, ab, ctx) => { const du = ctx && ctx.target; if (!du) return; mk(g, u, ab.name, du, [{ k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, cond: { kw: ['MONSTER', 'VEHICLE'] } }], 'turn'); await g.notify(`${ab.name}: los ataques de ${du.name} contra MONSTER/VEHICLE tienen +1 a herir hasta el final del turno.`, u.owner); },
};

function install(game) {
  const rep = game.psychicReport = { psykers: [], abilities: [], skipped: [] };
  game.fallbackGaze = async (u, p) => {
    for (const e of game.units.filter(x => x.owner !== p && x.location === 'battlefield' && U.alive(x).length && x.flags.transfixingGaze)) {
      if (!U.alive(e).some(m => U.alive(u).some(um => G0.hdist(m, um) <= 6 + 1e-9))) continue;
      const r = U.leadershipRoll(u, game.dice); await game.notify(`${typeof e.flags.transfixingGaze === 'string' ? e.flags.transfixingGaze : 'Transfixing Gaze'}: ${u.name} hace una tirada de Liderazgo para retirarse → ${r.roll} ${r.success ? 'superada' : 'fallada: deberá Remain Stationary'}.`, p);
      if (!r.success) return 'stationary';
    }
    // Habilidades de «obligar a permanecer inmóvil» (Overwhelming Wrath de Angron, Enthralling Hypnosis de Fulgrim): test de Liderazgo al ser elegida para Fall Back.
    for (const f of (game._fbForce || [])) { const e = f.src; if (e.owner === p || e.location !== 'battlefield' || !U.alive(e).length || !f.active()) continue;
      if (!U.alive(e).some(m => U.alive(u).some(um => G0.hdist(m, um) <= 6 + 1e-9))) continue;
      const r = U.leadershipRoll(u, game.dice); await game.notify(`${f.name}: ${u.name} hace una tirada de Liderazgo al ser elegida para retirarse → ${r.roll} ${r.success ? 'superada' : 'fallada: deberá Remain Stationary esta fase'}.`, p);
      if (!r.success) return 'stationary'; }
    return null;
  };
  const used = game._psyUsed = new Map(); const army = game._psyArmy = new Set();
  for (const u of game.units) {
    const srcs = u.components ? u.components.map(c => c.unit) : [u];
    let level = 0; const abs = [];
    for (const su of srcs) { const e = PL[String(su.name || '').toUpperCase()]; if (!e) continue; level = Math.max(level, e.level || 0);
      for (const [nm, d] of Object.entries(e.abilities || {})) abs.push({ name: nm, level: d.level, oncePerArmyRound: !!d.once, text: String(d.text || ''), key: nm.toLowerCase(), src: su }); }
    if (level && srcs.some(su => { const k = U.unitKeywords(su); return k.has('ORKS') && k.has('PSYKER'); }) && (game.players[u.owner].detachments || [game.players[u.owner].detachment]).some(d => /^wurrband$/i.test(String(d || '')))) {
      abs.push({ name: 'Roar of Mork', level: 1, oncePerArmyRound: false, text: 'In your Movement phase, if this unit is not battle-shocked, you can make a psychic roll for this unit by rolling one D6. If you do:\nOn a 1, this unit is battle-shocked.\nSelect one enemy unit (excluding MONSTER and VEHICLE units) within 12". That unit must take a battle-shock test, subtracting 1 from the roll for every 10 models in this unit.', key: 'roar of mork', src: srcs[0] },
        { name: 'Visions of Violence', level: 1, oncePerArmyRound: false, text: 'In the Fight phase, if this unit is not battle-shocked, you can make a psychic roll for this unit by rolling one D6. If you do:\nOn a 1, this unit is battle-shocked.\nUntil the end of the phase, this unit has Fights First.', key: 'visions of violence', src: srcs[0] }); }
    if (level && u.enhancement && /^warphead$/i.test(String(u.enhancement.name))) level = Math.max(level, 2);
    if (!abs.length) continue; if (!level) { rep.skipped.push([u.name, 'sin psyker level']); continue; } rep.psykers.push([u.name, level]);
    const left = () => level - (used.get(u.id + ':' + game.round) || 0);
    const can = ab => u.location === 'battlefield' && U.alive(u).length && !u.battleShocked && ab.level <= left() && !(ab.oncePerArmyRound && army.has(u.owner + ':' + ab.key + ':' + game.round));
    const use = async (g, ab, ctx) => {
      if (!can(ab)) return false;
      const yes = await g.ask('usePsychic', u.owner, { unit: u, ability: ab.name, level: ab.level, left: left(), text: ab.text }, () => false); if (!yes) return false;
      used.set(u.id + ':' + g.round, (used.get(u.id + ':' + g.round) || 0) + ab.level); if (ab.oncePerArmyRound) army.add(u.owner + ':' + ab.key + ':' + g.round);
      let r = g.dice.d6(); if (u.enhancement && /^warphead$/i.test(String(u.enhancement.name)) && await g.ask('freeReroll', u.owner, { kind: 'psychic', roll: r, unit: u, reason: 'Warphead: puedes repetir la tirada psíquica' }, () => r === 1)) { const r0 = r; r = g.dice.d6(); await g.notify(`Warphead: ${u.name} repite la tirada psíquica (${r0} → ${r}).`, u.owner); }
      await g.notify(`${ab.name} (psychic level ${ab.level}): tirada psíquica de ${u.name} = ${r}${r === 1 ? ' → la unidad queda en battle-shock' : ''}. Nivel psíquico usado esta ronda: ${level - left()}/${level}.`, u.owner);
      if (r === 1) u.battleShocked = true;
      const fn = EFFECTS[ab.key]; if (fn) await fn(g, u, ab, ctx); return true; };
    for (const ab of abs) {
      if (!EFFECTS[ab.key]) { rep.skipped.push([u.name, ab.name, 'sin efecto']); continue; }
      const t = ab.text.toLowerCase().replace(/’/g, "'"); let ev = null;
      if (/^in your command phase,/.test(t)) ev = ['startOfCommand', (g, who) => who === u.owner];
      else if (/^in your movement phase, when a unit embarked within this unit is selected to make a disembark move/.test(t)) { game.on('unitSelectedToDisembark', async (g, du, p) => { if (du.embarkedIn !== u || p !== u.owner) return; await use(g, ab, { target: du }); }); rep.abilities.push([u.name, ab.name]); continue; }
      else if (/^in your movement phase,/.test(t)) ev = ['startOfMovement', (g, who) => who === u.owner];
      else if (/^in your shooting phase,/.test(t)) ev = ['startOfShooting', (g, who) => who === u.owner];
      else if (/^start of your opponent's movement phase,/.test(t)) ev = ['startOfMovement', (g, who) => who !== u.owner];
      else if (/^in the fight phase, when this unit is selected to fight,/.test(t)) { game.on('unitSelectedToFight', async (g, fu) => { if (fu !== u) return; await use(g, ab); }); rep.abilities.push([u.name, ab.name]); continue; }
      else if (/^in the fight phase,/.test(t)) ev = ['startOfFight', () => true];
      else if (/^when an enemy unit targets this unit,/.test(t)) { game.on('targetsSelected', async (g, att, targets) => { if (att.owner === u.owner || !(targets || []).includes(u)) return; await use(g, ab); }); rep.abilities.push([u.name, ab.name]); continue; }
      else if (/^when this unit is selected to make an advance move,/.test(t)) { game.on('unitAdvancing', async (g, au) => { if (au !== u) return; await use(g, ab); }); rep.abilities.push([u.name, ab.name]); continue; }
      if (!ev) { rep.skipped.push([u.name, ab.name, 'timing']); continue; }
      game.on(ev[0], async (g, who) => { if (!ev[1](g, who)) return; await use(g, ab); }); rep.abilities.push([u.name, ab.name]);
    }
  }
}
module.exports = { install, EFFECTS };
