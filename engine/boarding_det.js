'use strict';
// Boarding Actions 11e — reglas de los destacamentos de Boarding Patrol (engine/boarding_detachments_11e.json, extraído del texto oficial):
// «Rules Adaptations», «Forming Boarding Squads», reglas de ejército/destacamento, mejoras y estratagemas.
const U = require('./unit');
const J = require('./boarding_detachments_11e.json');
const norm = s => String(s || '').toUpperCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim();
const words = s => norm(s).replace(/\b(WITH|THE|UNIT|UNITS|MODEL|MODELS)\b/g, '').split(' ').filter(Boolean).sort().join(' ');
const sameName = (a, b) => words(a) === words(b);
// detachment BA de un jugador
function detsOf(g, p) {
  const pl = g.players[p], names = (pl.detachments && pl.detachments.length ? pl.detachments : [pl.detachment]).filter(Boolean);
  return names.map(n => J.find(d => norm(d.name) === norm(n))).filter(Boolean);
}
function detOf(g, p) {
  const pl = g.players[p], names = (pl.detachments && pl.detachments.length ? pl.detachments : [pl.detachment]).filter(Boolean);
  for (const n of names) { const c = J.find(d => norm(d.name) === norm(n) && (!pl.detFaction || !d.faction || norm(d.faction).replace(/-/g, ' ') === norm(pl.detFaction).replace(/-/g, ' ') || true)); if (c) return c; }
  return null;
}
const lines = (d, sec) => ((d && d.sections && d.sections[sec]) || []).map(x => x.trim()).filter(Boolean);

// ---- Rules Adaptations ----
const CORE_KW = { 'DEEP STRIKE': 'DEEP STRIKE', 'STEALTH': 'STEALTH', 'FIGHTS FIRST': 'FIGHTS FIRST', 'HOVER': 'HOVER', 'LONE OPERATIVE': 'LONE OPERATIVE' };
function parseAdapt(t) {
  let m;
  if ((m = /^(?:The |Each )?(.+?) (?:unit|model|units|models) loses? the (.+?) abilit(?:y|ies) and loses? the ([A-Z ]+) keyword\.?$/i.exec(t))) return { op: 'lose', who: m[1], abil: [m[2]], kw: m[3] };
  if ((m = /^(?:The |Each )?(.+?) (?:unit|model|units|models) loses? the (.+?) abilit(?:y|ies)[.;]?$/i.exec(t)) || (m = /^(?:The |Each )?(.+?) (?:unit|model|units|models) loses? the (.+?) (?:rule)[.;]?$/i.exec(t))) return { op: 'lose', who: m[1], abil: m[2].split(/,\s*|\s+and\s+/).map(x => x.replace(/^the /i, '').trim()).filter(Boolean) };
  if ((m = /^(?:The |Each )?(.+?) (?:units?|models?) lose the (.+?) (?:rule|abilit(?:y|ies))\.?$/i.exec(t))) return { op: 'lose', who: m[1], abil: [m[2]] };
  if ((m = /^All units with the (.+?) ability lose it\.?$/i.exec(t)) || (m = /^Units with the (.+?) ability lose it\.?$/i.exec(t))) return { op: 'lose', who: null, abil: [m[1]] };
  if ((m = /^(.+?) units? can perform the Secure Site Tactical Manoeuvre as if they had the BATTLELINE keyword(?:, and models in those units have an Objective Control characteristic of (\d))?\.?$/i.exec(t))) return { op: 'battleline', who: m[1].split(/\s+and\s+/), oc: m[2] ? +m[2] : null };
  if ((m = /^(.+?) units? cannot perform the Secure Site Tactical Manoeuvre\.?$/i.exec(t))) return { op: 'nosecure', who: m[1].split(/\s+and\s+/) };
  if ((m = /^When setting up (.+?) on the battlefield, no other units can be set up within the same Entry Zone they are set up in\.?$/i.exec(t))) return { op: 'ezAlone', who: m[1].split(/\s+or\s+an?\s+|\s+and\s+/).map(x => x.replace(/^an? /i, '')) };
  return null;
}
const unitsNamed = (g, p, who) => g.units.filter(u => u.owner === p && (!who || (Array.isArray(who) ? who : [who]).some(w => sameName(u.name, w) || (u.models || []).some(mm => mm.label && sameName(mm.label, w)) || U.unitKeywords(u).has(norm(w)))));
function loseAbility(u, name) {
  let hit = false; const nn = norm(name), sh = u.sheet; if (!sh) return false;
  const rl = sh.rules || {}, nr = { ...rl };
  if (CORE_KW[nn] && (rl.core || []).some(c => norm(c).startsWith(nn))) { nr.core = (rl.core || []).filter(c => !norm(c).startsWith(nn)); for (const m of u.models) m.keywords = (m.keywords || []).filter(k => norm(k) !== CORE_KW[nn]); if (nn === 'DEEP STRIKE') for (const m of u.models) if (m.mods) delete m.mods.deepStrike; hit = true; }
  for (const key of ['abilities', 'wargear']) { const L = rl[key] || []; const f = L.filter(a => norm(a.name) !== nn); if (f.length !== L.length) { nr[key] = f; hit = true; } }
  const F = (rl.faction || []).filter(a => norm(a) !== nn); if (F.length !== (rl.faction || []).length) { nr.faction = F; hit = true; }
  if (hit) { u.sheet = { ...sh, rules: nr }; (u.flags.lostAbils ||= []).push(nn); }
  return hit;
}
function applyAdaptations(g) {
  const rep = (g._baAdaptReport ||= []);
  for (const p of [0, 1]) for (const d of detsOf(g, p)) {
    for (const t of lines(d, 'Rules Adaptations')) { if (/^none\.?$/i.test(t)) continue; const o = parseAdapt(t);
      if (!o) { if (!BESPOKE[norm(t)]) rep.push(`sin automatizar: ${d.name}: ${t}`); else BESPOKE[norm(t)](g, p); continue; }
      if (o.op === 'lose') { const us = o.who ? unitsNamed(g, p, o.who) : g.units.filter(u => u.owner === p);
        if (o.who && !us.length) rep.push(`sin unidad: ${d.name}: ${t}`);
        for (const u of us) { const lost = new Set(); for (const a of o.abil) { const ok = loseAbility(u, a); if (ok) lost.add(norm(a)); else if (o.who) rep.push(`habilidad ausente: ${d.name}: ${u.name} → ${a}`); }
          for (const ab of [...((u.sheet && u.sheet.rules && u.sheet.rules.abilities) || [])]) { const parts = norm(ab.name).split(/ AND /); if (parts.length > 1 && parts.every(x => o.abil.some(a => norm(a) === x))) loseAbility(u, ab.name); } }   // «Evade» + «Survive» = la habilidad «Evade and Survive» de la ficha
        if (o.kw) for (const u of us) for (const m of u.models) m.keywords = (m.keywords || []).filter(k => norm(k) !== norm(o.kw)); }
      else if (o.op === 'battleline') { for (const u of unitsNamed(g, p, o.who)) { u.flags.baBattleline = true; if (o.oc != null) for (const m of u.models) m.prof = { ...m.prof, OC: o.oc }; } }
      else if (o.op === 'nosecure') { for (const u of unitsNamed(g, p, o.who)) u.flags.baNoSecure = true; }
      else if (o.op === 'ezAlone') { for (const u of unitsNamed(g, p, o.who)) u.flags.baEZAlone = true; } } }
}
const BESPOKE = {};

// ---- Forming Boarding Squads ----
const NUMW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const nv = x => NUMW[String(x).toLowerCase()] || +x;
const isNameLine = t => /^[A-Z0-9][A-Z0-9’' \-]+$/.test(t);
function parseSquadRules(d) {
  const L = lines(d, 'Forming Boarding Squads'), R = []; let m;
  for (let i = 0; i < L.length; i++) { const t = L[i];
    if ((m = /^The following units do not split into separate units/i.exec(t))) { const who = []; while (i + 1 < L.length && isNameLine(L[i + 1])) who.push(L[++i]); R.push({ op: 'nosplit', who }); }
    else if ((m = /^Do not split (.+?) units into separate units/i.exec(t))) R.push({ op: 'nosplit', who: [m[1]] });
    else if ((m = /^(.+?) units do not split into separate units/i.exec(t))) R.push({ op: 'nosplit', who: m[1].split(/\s+and\s+/) });
    else if ((m = /(?:^|: )(?:In the Form Boarding Squads step, )?(?:a |an )?(.+?) units?(?: containing (\d+) models?)? (?:is|are) (?:each )?split into two Boarding Squads, (?:each|both) containing (\d+) models?\.?$/i.exec(t)) && !/one containing/i.test(t)) R.push({ op: 'split', who: m[1].split(/\s+and\s+/), n: m[2] ? +m[2] : null, a: +m[3], b: +m[3] });
    else if ((m = /^In the Form Boarding Squads step, (.+?) units are each split into two Boarding Squads, one containing (\d+) models(?: \((.+?)\))? and the other containing the remaining (\d+) models/i.exec(t))) R.push({ op: 'split', who: m[1].split(/\s+and\s+/), n: null, a: +m[2], b: +m[4], withModel: m[3] });
    else if ((m = /^In the Form Boarding Squads step, (.+?) units containing (\d+) models are each split into two Boarding Squads, one containing (\d+) models and the other containing the remaining (\d+) models/i.exec(t))) R.push({ op: 'split', who: m[1].split(/\s+and\s+/), n: +m[2], a: +m[3], b: +m[4] });
    else if ((m = /^In the Form Boarding Squads step, split (?:any units|(.+?) units) containing (\d+) models into two units, (?:each containing (\d+) models|one containing (\d+) models and the other containing (\d+) models)/i.exec(t))) R.push({ op: 'split', who: m[1] ? m[1].split(/\s+and\s+/) : null, n: +m[2], a: +(m[3] || m[4]), b: +(m[3] || m[5]) });
    else if ((m = /^In the Form Boarding Squads step, a (.+?) unit containing (\d+) models is split into two Boarding Squads, each containing (\d+) model/i.exec(t))) R.push({ op: 'split', who: [m[1]], n: +m[2], a: +m[3], b: +m[3] });
    else if ((m = /^In the Form Boarding Squads step, a (.+?) unit is split into two Boarding Squads, each containing (\d+) models/i.exec(t))) R.push({ op: 'split', who: [m[1]], n: null, a: +m[2], b: +m[2] });
    else if ((m = /^When splitting a (.+?) unit, select one of the resulting Boarding Squads to gain the (.+?) token(?: \(if equipped with one\))?\. The Boarding Squad without the .+? token loses the (.+?) ability/i.exec(t))) R.push({ op: 'token', who: m[1].split(/\s+or\s+/), abil: m[3] });
    else if ((m = /^(.+?) units that do not contain an? (.+?) model after you have formed Boarding Squads lose the (\w+) keyword(?: and any Psychic abilities they have)?\./i.exec(t))) R.push({ op: 'losekw', who: m[1].split(/\s+and\s+/), need: m[2].split(/\s+or\s+/), kw: m[3], psychic: /Psychic abilities/.test(t) });
    else if (/LOYAL PROTECTOR/.test(t)) R.push({ op: 'loyal' });
    else if (!/^(?:[A-Z0-9’' \-]+)$/.test(t)) R.push({ op: 'unparsed', t }); }
  return R;
}
function splitModels(g, u, keep) {   // divide u: los modelos `keep` se quedan, el resto forma una unidad nueva (puntos = mitad, redondeo arriba)
  const B = U.alive(u).filter(m => !keep.includes(m)), comps = u.components, o = { ...u }; delete o.id; o.models = B; o.flags = { ...u.flags, splitOnce: true }; o.startingStrength = undefined; o.embarked = undefined; o.embarkedIn = null;
  const nu = U.mkUnit(o); u.models = u.models.filter(m => !B.includes(m)); u.startingStrength = u.models.length; u.flags.splitOnce = true; g.units.push(nu); g.fixSplitComponents({ components: comps }, [u, nu]);
  const pts = u.points != null ? u.points : (u.pts != null ? u.pts : null); if (pts != null) { const h = Math.ceil(pts / 2); for (const x of [u, nu]) { if (u.points != null) x.points = h; else x.pts = h; } }
  return nu;
}
function formSquads(g) {
  const rep = (g._baAdaptReport ||= []), done = new Set();
  for (const p of [0, 1]) for (const d of detsOf(g, p)) { const R = parseSquadRules(d), mine = () => g.units.filter(u => u.owner === p && u.location !== 'destroyed');
    for (const r of R) if (r.op === 'unparsed') rep.push(`formación sin automatizar: ${d.name}: ${r.t}`);
    for (const r of R) if (r.op === 'nosplit') for (const u of unitsNamed(g, p, r.who)) u.flags.splitOnce = true;
    for (const r of R) if (r.op === 'split') for (const u of mine().filter(x => (!r.who || unitsNamed(g, p, r.who).includes(x)) && !x.flags.splitOnce && U.alive(x).length === (r.n != null ? r.n : r.a + r.b))) {
      const al = U.alive(u); let first = al.slice(0, r.a);
      if (r.withModel) { const plat = al.filter(m => /platform/i.test((m.label || '') + (m.name || ''))); first = [...plat, ...al.filter(m => !plat.includes(m))].slice(0, r.a); }
      const nu = splitModels(g, u, first); u.flags.baSplitBy = nu.flags.baSplitBy = d.name; }
    for (const r of R) if (r.op === 'token') for (const u of mine().filter(x => unitsNamed(g, p, r.who).includes(x) && U.alive(x).length === 10 && !x.flags.splitOnce)) {
      const nu = g.splitUnit(u); const pts = u.points != null ? u.points : u.pts; if (pts != null) { const h = Math.ceil(pts / 2); for (const x of [u, nu]) { if (u.points != null) x.points = h; else x.pts = h; } }
      loseAbility(nu, r.abil); }   // la 2ª Boarding Squad pierde la habilidad del token (la 1ª conserva el token)
    // sin tokens: lo demás de «Starting Strength 10» lo hace boarding.formBoardingSquads
  }
  g._baSquadRules = [0, 1].map(p => detsOf(g, p).flatMap(d => parseSquadRules(d).filter(r => r.op === 'losekw')));
}
async function joinLoyal(g) {   // «you must attach any LOYAL PROTECTOR models to a COMMAND SQUAD unit as specified in its Loyal Protector rule»
  const rep = (g._baAdaptReport ||= []);
  for (const p of [0, 1]) { if (!detsOf(g, p).some(d => parseSquadRules(d).some(r => r.op === 'loyal'))) continue;
    for (const lp of g.units.filter(u => u.owner === p && U.unitKeywords(u).has('LOYAL PROTECTOR') && !u.merged)) {
      const cs = g.units.filter(u => u.owner === p && u !== lp && U.unitKeywords(u).has('COMMAND SQUAD') && !(u.components || []).some(c => c.unit && U.unitKeywords(c.unit).has('LOYAL PROTECTOR')));
      if (!cs.length) { for (const m of lp.models) m.destroyed = true; lp.location = 'destroyed'; await g.notify(`${lp.name}: no hay COMMAND SQUAD al que unirse; no participa en la batalla y cuenta como destruido.`, p); continue; }
      let host = cs[0]; if (cs.length > 1) host = (await g.ask('selectFriendlyUnit', p, { units: cs, reason: `Loyal Protector: ¿a qué COMMAND SQUAD se une ${lp.name}?` }, () => cs[0])) || cs[0];
      if (!cs.includes(host)) host = cs[0];
      g.attachUnits(host, lp, 'bodyguard'); await g.notify(`${lp.name} se une a ${host.name} (Loyal Protector); su Starting Strength aumenta.`, p); } }
}
function afterSquads(g) {   // reglas «after you have formed Boarding Squads»
  for (const p of [0, 1]) for (const r of (g._baSquadRules || [[], []])[p]) for (const u of unitsNamed(g, p, r.who)) {
    const has = U.alive(u).some(m => r.need.some(nn => sameName(m.label || m.name || '', nn) || sameName(m.name || '', nn)));
    if (!has) { for (const m of u.models) m.keywords = (m.keywords || []).filter(k => norm(k) !== norm(r.kw)); if (r.psychic) { const rl = (u.sheet && u.sheet.rules) || {}; u.sheet = { ...u.sheet, rules: { ...rl, abilities: (rl.abilities || []).filter(a => !/psychic|psyker/i.test(a.name + ' ' + (a.label || '')) ) } }; } } }
}
module.exports = { J, detOf, detsOf, parseSquadRules, formSquads, joinLoyal, afterSquads, splitModels, lines, norm, sameName, parseAdapt, applyAdaptations, loseAbility, unitsNamed, BESPOKE };
