// Barrido por unidades: cada datasheet de la BD sale al menos una vez en una partida IA vs IA auditada por el oráculo 1.
// Uso: node tools/sweep_units.js [tamañoLote=4] [rondas=3] [concurrencia=2]   (tarda ~15-25 min)
const { spawn } = require('child_process'), path = require('path');
const R = require('../engine/roster'), db = R.loadDB().filter(u => !u.legends && u.slug);
const B = +process.argv[2] || 4, ROUNDS = process.argv[3] || '3', CONC = +process.argv[4] || 2;
const bySlug = {}; db.forEach(u => (bySlug[u.slug] ||= []).push(u.name));
const jobs = []; let seed = 90000;
for (const [slug, names] of Object.entries(bySlug)) for (let i = 0; i < names.length; i += B) jobs.push({ slug, names: names.slice(i, i + B), seed: seed++ });
const OPP = Object.keys(bySlug); let done = 0, bad = 0, next = 0; const out = [];
function run(j) { return new Promise(res => {
  const opp = OPP[j.seed % OPP.length]; let buf = '';
  const p = spawn('node', ['audit/main_audit.js', '1', String(j.seed), j.slug, opp], { cwd: path.join(__dirname, '..', 'engine'), env: { ...process.env, ROUNDS, FORCE: j.names.join(';') } });
  p.stdout.on('data', d => buf += d); p.stderr.on('data', d => buf += d);
  const t = setTimeout(() => { p.kill('SIGKILL'); buf += '\nTIMEOUT'; }, 180000);
  p.on('close', () => { clearTimeout(t); done++; if (!/Sin violaciones/.test(buf) || /CRASH|TIMEOUT/.test(buf)) { bad++; out.push({ ...j, opp, log: buf.split('\n').filter(l => l && !/^=== Informe|^Cobertura/.test(l)).slice(0, 8) }); } res(); });
}); }
(async () => { const w = async () => { while (next < jobs.length) await run(jobs[next++]); }; await Promise.all(Array.from({ length: CONC }, w));
  console.log(`SWEEP ${jobs.length} lotes, ${db.length} unidades, ${bad} con problemas`); out.forEach(o => console.log(JSON.stringify(o))); })();
