#!/usr/bin/env node
// Genera app/www/data/unit_alias.json: para cada ficha sin modelo 3D en el catálogo (data/units.json + u3d.json) busca (A) el mismo modelo con otro nombre
// (coincidencia de palabras / ortografía) o (B) un sustituto razonable por reglas facción+rol. Cada entrada: {i: índice de catálogo, t:'A'|'B', via: nombre del modelo, why}.
// Uso: node tools/make_alias.js  (desde la raíz del repo; usa engine/units_db.json)
const fs = require('fs'), path = require('path'); const ROOT = path.join(__dirname, '..');
const db = require(path.join(ROOT, 'engine/units_db.json')), cat = JSON.parse(fs.readFileSync(path.join(ROOT, 'app/www/data/units.json'))), u3 = JSON.parse(fs.readFileSync(path.join(ROOT, 'app/www/data/u3d.json')));
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’'`´]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const sing = s => s.split(' ').map(w => w.length > 3 ? w.replace(/(es|s)$/, '') : w).join(' ');
const idx = new Map(), idx2 = new Map(); cat.forEach((x, i) => { if (!x.c || !(u3[i] || []).length) return; [x.n, ...(x.a || [])].forEach(n => { const k = norm(n); if (k && !idx.has(k)) idx.set(k, i); const k2 = sing(k); if (k2 && !idx2.has(k2)) idx2.set(k2, i); }); });
const direct = name => { const k = norm(name); let r = idx.get(k) ?? idx2.get(sing(k)); if (r == null) for (const [kk, i] of idx2) if (kk.length > 5 && (kk.includes(sing(k)) || sing(k).includes(kk))) { r = i; break; } return r ?? -1; };
const GEN = new Set(['squad', 'team', 'battery', 'unit', 'the', 'of', 'and', 'with', 'in', 'on', 'pattern']);
const stem = w => w.length > 3 ? w.replace(/(es|s)$/, '') : w;
const toks = s => norm(s).split(' ').map(stem).filter(w => w && !GEN.has(w));
const lev = (a, b) => { const m = a.length, n = b.length; if (Math.abs(m - n) > 2) return 9; const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]); for (let j = 1; j <= n; j++) d[0][j] = j; for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; };
const C = cat.map((x, i) => ({ i, n: x.n.trim(), t: [...new Set([x.n, ...(x.a || [])].flatMap(toks))] })).filter(e => cat[e.i].c && (u3[e.i] || []).length);
const tokEq = (a, b) => a === b || (a.length > 5 && b.length > 5 && a[0] === b[0] && lev(a, b) <= 1);
const BLOCK = new Set(JSON.parse(fs.readFileSync(path.join(__dirname, 'alias_block.json'), 'utf8')));   // coincidencias de nombre que NO son el mismo modelo
const hasTok = (E, w) => E.t.some(x => tokEq(x, w));
// (A) todas las palabras de la ficha están en el modelo, con ortografía tolerante. Se prefiere el modelo con menos palabras de más
function exactish(name) { const t = toks(name); if (!t.length) return null; let best = null; for (const E of C) { if (!t.every(w => hasTok(E, w))) continue; const extra = E.t.length - t.length; if (!best || extra < best.extra) best = { E, extra }; } return best && best.extra <= 2 ? best.E : null; }
// (B) reglas de sustitución por facción y rol: [regex sobre «FACCIÓN|nombre», regex de catálogo (primera que exista)]
const RULES = JSON.parse(fs.readFileSync(path.join(__dirname, 'alias_rules.json'), 'utf8'));
const find = rx => { const r = new RegExp(rx, 'i'); const E = C.find(e => r.test(e.n)); return E || null; };
const out = {}, miss = []; const seen = new Set();
let MAN = {}; try { MAN = JSON.parse(fs.readFileSync(path.join(__dirname, 'alias_manual.json'), 'utf8')); } catch (e) { }   // ficha -> nombre exacto del modelo del catálogo (mismo modelo, otro nombre)
for (const u of db) {
  const name = u.name; if (seen.has(name)) continue; seen.add(name);
  if (MAN[name]) { const E = C.find(e => e.n === MAN[name]); if (E) { out[name] = { i: E.i, t: 'A', via: E.n }; continue; } }
  if (direct(name) >= 0 && !BLOCK.has(name)) continue;
  const ex = BLOCK.has(name) ? null : exactish(name); if (ex) { out[name] = { i: ex.i, t: 'A', via: ex.n }; continue; }
  const fac = [].concat(u.faction_keywords || u.faction || []).join(',') + '|' + (u.keywords || []).join(',');
  let done = false; for (const [re, cands, why] of RULES) { if (!new RegExp(re, 'i').test(fac + '|' + name)) continue; for (const cr of [].concat(cands)) { const E = find(cr); if (E) { out[name] = { i: E.i, t: 'B', via: E.n, why: why || re }; done = true; break; } } if (done) break; }
  if (!done) miss.push(name);
}
fs.writeFileSync(path.join(ROOT, 'app/www/data/unit_alias.json'), JSON.stringify(out));
const A = Object.values(out).filter(v => v.t === 'A').length, B = Object.values(out).filter(v => v.t === 'B').length;
console.log(`alias A (mismo modelo, otro nombre): ${A} · B (sustituto): ${B} · sin modelo: ${miss.length}`); fs.writeFileSync('/tmp/alias_miss.txt', miss.join('\n'));
if (process.argv.includes('-v')) { console.log('--- B ---'); for (const [k, v] of Object.entries(out)) if (v.t === 'B') console.log(k, '=>', v.via, '[' + v.why + ']'); console.log('--- A ---'); for (const [k, v] of Object.entries(out)) if (v.t === 'A') console.log(k, '=>', v.via); console.log('--- sin ---\n' + miss.join(' | ')); }
