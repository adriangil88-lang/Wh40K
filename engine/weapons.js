'use strict';
// 24 Habilidades de arma. Formato de entrada: "RAPID FIRE 2", "ANTI-VEHICLE 4+", "SUSTAINED HITS 1: INFANTRY/BEASTS", "LETHAL HITS".
const norm = s => s.toUpperCase().replace(/[‑–]/g, '-').trim();
function parseAbility(str) {
  let s = norm(str).replace(/^\[|\]$/g, ''), kw = null;
  const ci = s.indexOf(':'); if (ci >= 0) { kw = s.slice(ci + 1).split('/').map(x => x.trim()).filter(Boolean); s = s.slice(0, ci).trim(); }
  let m;
  if ((m = /^ANTI-([A-Z \-\/]+?) (\d)\+$/.exec(s))) return { name: 'ANTI', x: m[1].trim(), y: +m[2], kw };
  if ((m = /^SUSTAINED HITS D3$/.exec(s))) return { name: 'SUSTAINED HITS', x: 'D3', kw };
  if ((m = /^RAPID FIRE (D\d(?:\+\d+)?)$/.exec(s))) return { name: 'RAPID FIRE', x: m[1], kw };   // FAQ v1.7: [RAPID FIRE D6+3]: el +3 no es un modificador; el dado se puede repetir con Command Re-roll
  if ((m = /^RAPID FIRE A$/.exec(s))) return { name: 'RAPID FIRE', x: 'A', kw };   // «[RAPID FIRE X], where X is that attack's A»
  if ((m = /^(RAPID FIRE|SUSTAINED HITS|MELTA|CLEAVE|BLAST) ?(\d+)?$/.exec(s))) return { name: m[1], x: m[2] ? +m[2] : (m[1] === 'BLAST' ? 1 : 1), kw };
  if (s === 'PISTOL') s = 'CLOSE-QUARTERS'; // 24.27 idénticos a todos los efectos
  return { name: s, kw };
}
const has = (w, n) => (w.abilities || []).map(parseAbility).filter(a => a.name === n);
// 24.01: si lleva palabras clave, solo aplica si el objetivo tiene alguna de ellas
// "-KW" = exclusión: "LETHAL HITS: -MONSTER/-VEHICLE" = "(non-MONSTER/VEHICLE targets)"; las positivas siguen siendo "alguna de"
function applicable(a, targetKeywords) { if (!a.kw) return true; const pos = a.kw.filter(k => k[0] !== '-'), neg = a.kw.filter(k => k[0] === '-').map(k => k.slice(1)); return (!pos.length || pos.some(k => targetKeywords.has(k))) && !neg.some(k => targetKeywords.has(k)); }
// 24.02 Duplicadas: no acumulan; el jugador elige cuál aplica. Devuelve lista de candidatas por nombre.
function applicableAbilities(w, targetKeywords) {
  const by = {};
  for (const a of (w.abilities || []).map(parseAbility)) if (applicable(a, targetKeywords)) (by[a.name] ||= []).push(a);
  return by;
}
module.exports = { parseAbility, has, applicable, applicableAbilities };
