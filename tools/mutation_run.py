#!/usr/bin/env python3
# Pruebas de mutación: rompe una regla a propósito y comprueba que algún oráculo salta. Uso: python3 tools/mutation_run.py [indice ...]
import subprocess, sys, os, shutil, re
ENG = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'engine')
M = [  # (id, fichero, original, mutado, descripción)
 ('M01','attack.js',"S > T ? 3 : S === T ? 4","S > T ? 4 : S === T ? 4",'herir con S>T necesita 4+ en vez de 3+'),
 ('M02','attack.js',"S * 2 <= T ? 6 : 5","S * 2 <= T ? 5 : 5",'herir con S*2<=T necesita 5+ en vez de 6+'),
 ('M03','attack.js',"  if (roll === 1) return { result: 'fail' };\n  if (roll >= crit)","  if (roll >= crit)",'un 1 natural al impactar ya no falla'),
 ('M04','attack.js',"const m = Math.max(-1, Math.min(1, mod)); // modificadores a impactos","const m = Math.max(-1, Math.min(2, mod)); // modificadores a impactos",'modificador de impacto limitado a +2 en vez de +1'),
 ('M05','attack.js',"if (roll >= critW) return { result: 'crit' };","if (roll >= critW - 1) return { result: 'crit' };",'herida crítica con un 5'),
 ('M06','game.js',"this.players[pl].cp += 1; } this._cpRule = false;","this.players[pl].cp += 2; } this._cpRule = false;",'fase de mando da 2 CP'),
 ('M07','unit.js',"belowHalf: n < S / 2, belowStart: n < S","belowHalf: n <= S / 2, belowStart: n < S",'unidad a media fuerza cuenta como por debajo'),
 ('M08','unit.js',"G.within(m, o, 2, 5)) && a.every","G.within(m, o, 3, 5)) && a.every",'coherencia horizontal a 3" en vez de 2"'),
 ('M09','unit.js',"G.within(m, o, 9, 5)))) return false;","G.within(m, o, 12, 5)))) return false;",'coherencia vertical/total a 12"'),
 ('M10','terrain.js',"if (lv[0] > lv[1]) o.controller = 0;","if (lv[0] >= lv[1]) o.controller = 0;",'empate de OC lo gana el jugador 0'),
 ('M11','game.js',"(u.battleShocked || U.atOrBelowHalf(u))","(U.atOrBelowHalf(u))",'las unidades ya en battle-shock no repiten el test'),
 ('M12','phase_adv.js',"if (mode === 'combat') { u.battleShocked = true; this.tf(u).noCharge = true; }","if (mode === 'combat') { u.battleShocked = true; }",'fallo de Desperate Escape no impide cargar'),
 ('M13','phase_move.js',"let roll = u.flags.noAdvRoll ? [0] : [this.dice.d6()];","let roll = u.flags.noAdvRoll ? [0] : [this.dice.d6() + 1];",'avance D6+1'),
 ('M15','missions.js',"if (t === 'You control one or more central objectives.') return C.mine.some(o => o.role === 'central') ? 1 : 0;","if (t === 'You control one or more central objectives.') return C.mine.some(o => o.role === 'central') ? 2 : 0;",'objetivo central puntúa doble'),
 ('M16','phase_misc.js',"if (u.battleShocked || this.engaged(u) || this.tf(u).moved) return false;","if (this.engaged(u) || this.tf(u).moved) return false;",'acciones permitidas en battle-shock (21.02)'),
 ('M17','unit.js',"belowHalf: w < W / 2, belowStart: w < W","belowHalf: w <= W / 2, belowStart: w < W",'vehículo a media vida cuenta como por debajo'),
 ('M18','unit.js',"return { atHalf: W % 2 === 0 && w === W / 2,","return { atHalf: w === W / 2,",'media fuerza con W impar'),

 ('M19','terrain.js',"return G.hdist(m, mk) <= 3 && G.vdist(m, mk) <= 5;","return G.hdist(m, mk) <= 4 && G.vdist(m, mk) <= 5;",'rango de objetivo 4" en vez de 3"'),
 ('M20','terrain.js',"return G.hdist(m, mk) <= 3 && G.vdist(m, mk) <= 5;","return G.hdist(m, mk) <= 3 && G.vdist(m, mk) <= 9;",'rango vertical de objetivo 9" en vez de 5"'),
 ('M21','attack.js',"S >= 2 * T ? 2 : S > T","S > 2 * T ? 2 : S > T",'S justo el doble de T hiere con 3+ en vez de 2+'),
 ('M22','terrain.js',"if (oc != null && oc >= 1) { lv[u.owner] += oc;","if (oc != null && oc >= 0) { lv[u.owner] += oc;",'modelos con OC 0 cuentan para el control'),
 ('M23','unit.js',"const bs = m.unit.flags && m.unit.flags.bsOC; if (bs == null) return null;","const bs = m.unit.flags && m.unit.flags.bsOC; if (bs == null) return cstat(m, 'OC');",'battle-shock no anula el OC'),
]
def quick():
    e = lambda **k: dict(os.environ, **k)
    jobs = [('1 oráculo', ['node','audit/main_audit.js','6','31001'], e(ROUNDS='3'), 'Sin violaciones'),
            ('B', ['node','audit/oracle_b.js','4','52001'], e(ROUNDS='3'), 'sin violaciones'),
            ('C', ['node','audit/oracle_c.js','77','60','2500'], e(), 'sin violaciones'),
            ('D', ['node','audit/oracle_d.js','31','400'], e(), 'OK (terreno'),
            ('E', ['node','audit/oracle_e.js','17','300'], e(), 'OK (control'),
            ('F', ['node','audit/oracle_f.js','3','5'], e(), 'OK (decisiones')]
    hit = []
    for n, cmd, env, ok in jobs:
        try: r = subprocess.run(cmd, cwd=ENG, env=env, capture_output=True, text=True, timeout=400); out = r.stdout + r.stderr
        except subprocess.TimeoutExpired: out = 'TIMEOUT'
        if ok not in out or 'CRASH' in out: hit.append(n)
    return hit
def suite():
    bad = set()
    for f in sorted(os.listdir(os.path.join(ENG, 'test'))):
        if not f.endswith('.test.js'): continue
        try: r = subprocess.run(['node', 'test/' + f], cwd=ENG, capture_output=True, timeout=120)
        except subprocess.TimeoutExpired: bad.add(f); continue
        if r.returncode: bad.add(f)
    return bad
SUITE = '--suite' in sys.argv; BASE = suite() if SUITE else set()
sel = [a for a in sys.argv[1:] if not a.startswith('--')] or [m[0] for m in M]
for mid, f, old, new, desc in M:
    if mid not in sel: continue
    p = os.path.join(ENG, f); src = open(p, encoding='utf8').read(); bak = p + '.mut'
    c = src.count(old)
    if c != 1: print(f'{mid} NO APLICA ({c} coincidencias) {desc}', flush=True); continue
    shutil.copy(p, bak)
    try:
        open(p, 'w', encoding='utf8').write(src.replace(old, new)); hit = quick()
        if not hit and SUITE:
            nb = suite() - BASE
            if nb: hit = ['tests:' + ','.join(sorted(nb))[:120]]
    finally:
        shutil.move(bak, p)
    print(f'{mid} {"DETECTADA por " + ",".join(hit) if hit else "SIN DETECTAR"}  — {desc}', flush=True)
subprocess.run(['git', 'checkout', '-q', 'engine/audit/main_audit_report.json'], cwd=os.path.join(ENG, '..'))
