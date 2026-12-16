'use strict';
// Boarding Actions 11e — reglas de los destacamentos de Boarding Patrol (engine/boarding_detachments_11e.json, extraído del texto oficial):
// «Rules Adaptations», «Forming Boarding Squads», reglas de ejército/destacamento, mejoras y estratagemas.
const U = require('./unit');
const J = require('./boarding_detachments_11e.json');
const norm = s => String(s || '').toUpperCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim();
const words = s => norm(s).replace(/\b(WITH|THE|UNIT|UNITS|MODEL|MODELS)\b/g, '').split(' ').filter(Boolean).sort().join(' ');
const sameName = (a, b) => words(a) === words(b);
// detachment BA de un jugador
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
  for (const p of [0, 1]) { const d = detOf(g, p); if (!d) continue;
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
module.exports = { J, detOf, lines, norm, sameName, parseAdapt, applyAdaptations, loseAbility, unitsNamed, BESPOKE };
