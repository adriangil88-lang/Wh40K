'use strict';
// Boarding Actions 11e — Army Rules y Detachment Rules de los 57 destacamentos (texto literal en boarding_detachments_11e.json).
// Cada regla se implementa por nombre; las que se expresan como efectos persistentes usan el vocabulario de ops de effects.js.
const U = require('./unit');
const BD = require('./boarding_det');
const D = require('./detrules');
const norm = BD.norm;
const REG = {};   // nombre normalizado → { install(g, p, d) }
const reg = (name, o) => { REG[norm(name)] = o; };
const kw = (u, ...ks) => ks.some(k => U.unitKeywords(u).has(norm(k)));
const allKw = (u, ...ks) => ks.every(k => U.unitKeywords(u).has(norm(k)));
// regla que aplica ops permanentes a las unidades propias que cumplen `sel`
const persistent = (name, sel, ops) => reg(name, { install(g, p) { g.on('startOfBattle', async gg => { for (const u of gg.units.filter(x => x.owner === p && sel(x))) D.mkEff(gg, p, name, u, ops.map(o => ({ ...o })), 'battle'); }); } });
const ownerUnits = (g, p) => g.units.filter(u => u.owner === p && u.location !== 'destroyed');

// ---- Lote 1: efectos persistentes ----
persistent('Canticles of the Omnissiah', u => kw(u, 'TECH-PRIEST', 'ELECTRO-PRIESTS'), [{ k: 'unit.advRollBonus', n: 1 }, { k: 'unit.chargeMod', n: 1 }, { k: 'unit.stat', stat: 'Ld', n: -1 }]);   // +1 a la tirada de Battle-shock ≡ Ld−1 (2D6 ≥ Ld)
persistent('Witchsight', u => kw(u, 'THOUSAND SONS'), [{ k: 'atk.abil', scope: 'ranged', abil: 'IGNORES COVER' }]);
persistent('Fervent Devotees', u => kw(u, 'THOUSAND SONS'), [{ k: 'atk.abil', scope: 'melee', abil: 'SUSTAINED HITS 1', cond: { tgtObj: true } }]);
persistent('An Urgent Duty', u => kw(u, 'GREY KNIGHTS'), [{ k: 'unit.advRollBonus', n: 1 }, { k: 'unit.chargeMod', n: 1 }]);
persistent('Relentless Salvoes', u => kw(u, 'ADEPTUS ASTARTES'), [{ k: 'unit.elig', do: 'shoot', after: 'advanced' }, { k: 'unit.elig', do: 'shoot', after: 'fellback' }]);
persistent('Dark Radiance', u => kw(u, 'EMPEROR’S CHILDREN', "EMPEROR'S CHILDREN"), [{ k: 'unit.moveThrough' }]);
persistent('Belligerent Boarders', u => kw(u, 'ORKS') && !kw(u, 'GROTS'), [{ k: 'def.mod', stat: 'to wound', n: -1, cond: 'S>T' }]);
persistent('Half-Glimpsed Shadows', u => kw(u, 'GREAT DEVOURER'), [{ k: 'def.mod', stat: 'to hit', n: -1, scope: 'ranged', minDistAtk: 6 }]);
persistent('Conquest Protocols', u => kw(u, 'NECRONS'), [{ k: 'atk.apCrit', n: 1, cond: { objEither: true } }]);

// ---- Lote 2 ----
persistent('Faolchú’s Last Flight', u => kw(u, 'AELDARI'), [{ k: 'fightOnDeath', roll: 3, meleeOnly: true }]);
persistent('Reap the Tally', u => kw(u, 'WORLD EATERS'), [{ k: 'fightOnDeath', roll: 5, meleeOnly: true, exclKw: 'KHÂRN THE BETRAYER' }]);
const E = () => require('./effects');
const ldTest = async (g, v, label, mod = 0) => { const roll = g.dice.twoD6() + mod, lds = U.alive(v).map(m => m.prof.Ld).filter(x => x != null), ok = lds.some(l => roll >= l); await g.notify(`${label}: ${v.name} test de Liderazgo ${roll} → ${ok ? 'superado' : 'fallado'}.`, v.owner); return ok; };
const hitMinus1 = (g, p, name, v) => D.mkEff(g, v.owner, name, v, [{ k: 'atk.mod', stat: 'to hit', n: -1 }], 'turn');
reg('Overwhelming Magnificence', { install(g, p) { g.on('startOfBattle', async gg => { for (const e of gg.units.filter(x => x.owner !== p)) { const prev = e.flags.ocBonusFn; e.flags.ocBonusFn = m => (prev ? prev(m) : 0) - (gg.engagedWith(e).some(c => c.owner === p && kw(c, 'ADEPTUS CUSTODES') && U.alive(c).length) ? 1 : 0); } }); } });
reg('Terrifying Charge', { install(g, p) { g.on('chargeTargetsSelected', async (gg, cu, targets) => { if (cu.owner !== p || !kw(cu, 'NECRONS')) return; for (const t of targets || []) if (U.alive(t).length && !(await ldTest(gg, t, 'Terrifying Charge'))) { hitMinus1(gg, p, 'Terrifying Charge', t); } }); } });
reg('Blessed Visages', { install(g, p) { g.on('chargeTargetsSelected', async (gg, cu, targets) => { if (cu.owner === p || !(targets || []).some(t => t.owner === p && kw(t, 'GENESTEALER CULTS'))) return; if (!(await ldTest(gg, cu, 'Blessed Visages'))) hitMinus1(gg, p, 'Blessed Visages', cu); }); } });
reg('Focused Ferocity', { install(g, p) { g.on('chargeTargetsSelected', async (gg, cu, targets) => { if (cu.owner !== p || !kw(cu, 'WORLD EATERS')) return; for (const t of targets || []) if (U.alive(t).length) await E().bsTest(gg, t, 'Focused Ferocity'); }); } });
reg('Chastisor Auto-Vox', { install(g, p) { g.on('startOfCommand', async (gg, who) => { if (who === p) return; const G = require('./geom'), done = new Set(); for (const e of gg.units.filter(x => x.owner === who && x.location === 'battlefield' && U.alive(x).length)) {
  if (!gg.units.some(c => c.owner === p && kw(c, 'ADEPTUS ARBITES') && c.location === 'battlefield' && U.alive(c).some(m => U.alive(e).some(t => G.hdist(m, t) <= 3 + 1e-9)))) continue;
  if (e.flags.bsTestedPhase === gg.phaseKey()) continue; e.flags.bsTestedPhase = gg.phaseKey();   // «cannot cause a unit to take two Battle-shock tests in the same phase»
  await E().bsTest(gg, e, 'Chastisor Auto-Vox', U.strengthState(e).belowHalf ? -1 : 0); } }); } });

// ---- Lote 3: elecciones del jugador (popup) ----
const choose = (g, p, opts, reason) => g.ask('selectAbilityMode', p, { options: opts, reason }, () => opts[0]).then(c => opts.includes(c) ? c : opts[0]);
const hasFaction = (u, n) => (((u.sheet && u.sheet.rules && u.sheet.rules.faction) || []).concat((u.sheet && u.sheet.rules && u.sheet.rules.abilities || []).map(a => a.name))).some(a => norm(a && a.name || a) === norm(n));
reg('Overload Machine Spirits', { install(g, p) { g.on('unitSelectedToShoot', async (gg, u, who) => { if (u.owner !== p || !kw(u, 'ADEPTUS MECHANICUS') || !U.alive(u).length) return;
  if ((await choose(gg, p, ['No usar', 'Usar Overload Machine Spirits'], `Overload Machine Spirits: ${u.name}`)) === 'No usar') return;
  D.mkEff(gg, p, 'Overload Machine Spirits', u, [{ k: 'atk.mod', scope: 'ranged', stat: 'ap', n: 1 }, { k: 'atk.abil', scope: 'ranged', abil: 'HAZARDOUS' }], 'phase'); await gg.notify(`Overload Machine Spirits: ${u.name} mejora 1 el AP de sus armas a distancia y estas tienen [HAZARDOUS] hasta el final de la fase.`, p); }); } });
reg('Procedural Elimination', { install(g, p) { g.on('startOfRound', async gg => { const c = await choose(gg, p, ['Ataques cuerpo a cuerpo', 'Ataques a distancia'], 'Procedural Elimination: tipo de ataque (hasta el final de la ronda)'), sc = /cuerpo/.test(c) ? 'melee' : 'ranged';
  for (const u of ownerUnits(gg, p).filter(x => kw(x, 'SKITARII'))) D.mkEff(gg, p, 'Procedural Elimination', u, [{ k: 'atk.rr', scope: sc, what: 'hit', v: 1 }], 'round'); await gg.notify(`Procedural Elimination: las unidades SKITARII repiten las tiradas de impacto de 1 en ataques ${sc === 'melee' ? 'cuerpo a cuerpo' : 'a distancia'} esta ronda.`, p); }); } });
reg('Close-quarters Doctrinas', { install(g, p) { for (const u of ownerUnits(g, p)) if (hasFaction(u, 'Doctrina Imperatives')) { BD.loseAbility(u, 'Doctrina Imperatives'); u.flags.baDoctrinas = true; }   // «replace that ability with this one»
  g.on('startOfRound', async gg => { const c = await choose(gg, p, ['ASSAULT', 'IGNORES COVER', 'PISTOL'], 'Close-quarters Doctrinas: habilidad de arma (hasta el final de la ronda)');
    for (const u of ownerUnits(gg, p).filter(x => x.flags.baDoctrinas)) D.mkEff(gg, p, 'Close-quarters Doctrinas', u, [{ k: 'atk.abil', scope: 'ranged', abil: c }], 'round'); await gg.notify(`Close-quarters Doctrinas: las armas a distancia de tus unidades con Doctrina Imperatives tienen [${c}] esta ronda.`, p); }); } });

function install(g) {
  if (g._baRulesInstalled) return; g._baRulesInstalled = true;
  const rep = (g._baAdaptReport ||= []);
  for (const p of [0, 1]) for (const d of BD.detsOf(g, p)) for (const sec of ['Army Rule', 'Detachment Rule']) {
    const L = d.sections[sec] || []; if (!L.length) continue; const name = L[0].trim(), r = REG[norm(name)];
    if (r) r.install(g, p, d); else rep.push(`regla sin automatizar: ${d.name} (${sec}): ${name}`); }
}
module.exports = { REG, install, persistent, reg };
