#!/usr/bin/env python3
"""Cobertura del registro v1.7: para cada entrada «Change to / Replace with / Add» busca el texto nuevo (normalizado) en los datos y el código del motor.
Uso: python3 tools/check_v17_coverage.py [--all]   → lista las entradas cuyo texto NO aparece (candidatas a falta de implementación)."""
import re, glob, sys, os
STRICT = '--strict' in sys.argv   # frase completa literal, sin coincidencia aproximada
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def norm(t): return re.sub(r'[^a-z0-9+\[\]]+', ' ', t.lower().replace('’', "'").replace('‑', '-')).strip()
corpus = ''
for f in glob.glob(ROOT + '/engine/*.json') + glob.glob(ROOT + '/engine/*.js') + [ROOT + '/docs/literal/core_rules_11e.txt']:
    if f.endswith('.bak511.js') or 'units_db_10e' in f: continue
    try: corpus += ' ' + open(f, encoding='utf8', errors='ignore').read()
    except Exception: pass
C = norm(corpus)
L = [l.rstrip('\n') for l in open(ROOT + '/docs/sources/update_log_v1.7_2026-12-09.txt', encoding='utf8')]
start = next(i for i, l in enumerate(L) if l.startswith('v1.7 - December 9')) 
import collections
WORDS = collections.Counter(C.split())
def fuzzy(t):
    toks = [w for w in dict.fromkeys(t.split()) if len(w) >= 5][:14]
    if len(toks) < 3 or len(t) < 200: return False   # solo textos largos: los cortos deben aparecer literalmente
    rare = min(toks, key=lambda w: WORDS.get(w, 0))
    if WORDS.get(rare, 0) == 0: return False
    need = max(3, int(len(toks) * 0.7)); seen = 0
    for m in re.finditer(re.escape(rare), C):
        w = C[max(0, m.start() - 450): m.end() + 450]
        if sum(1 for x in toks if x in w) >= need: return True
        seen += 1
        if seen > 400: break
    return False
miss = []; total = 0
i = start
while i < len(L):
    l = L[i]
    if re.match(r'^(Change to|Replace with the following|Replace with|Add the following|Add new ability|Add:?)\b', l.strip().strip('‘’\'"')) and i > 0:
        head = L[i - 1]; body = []
        j = i + 1
        first = L[i].split(':', 1)[1].strip() if ':' in L[i] and len(L[i].split(':', 1)[1].strip()) > 25 else ''
        if first: body.append(first)
        while j < len(L) and len(body) < 3 and L[j].strip() and not re.match(r'^(Change to|Replace with|Add|Remove)\b', L[j]) and not re.search(r'(Detachment|Ability|Enhancement|Stratagem|Section|Rule|Weapon Updates)\s*$', L[j]) : body.append(L[j].strip()); j += 1
        for b in body:
            t = norm(b)
            if len(t) < 30: continue
            total += 1
            probe = t if STRICT else t[:70]
            if probe not in C and (STRICT or not fuzzy(t)): miss.append((i + 1, head.strip()[:90], b.strip()[:140]))
        i = j
    else: i += 1
print(f'{total} textos comprobados; {len(miss)} sin rastro (ni literal ni aproximado) en datos/motor')
for n, h, b in miss: print(f'L{n} [{h}] {b}')

if '--lines' in sys.argv:   # TODAS las líneas del registro (no solo las 3 primeras de cada entrada): frase completa literal en datos/motor
    seen = set(); n = 0; bad = []
    for i in range(start, len(L)):
        t = norm(L[i])
        if len(t) < 40 or t in seen: continue
        seen.add(t); n += 1
        if t not in C: bad.append((i + 1, L[i].strip()[:150]))
    print(f'--lines: {n} líneas comprobadas, {len(bad)} sin coincidencia literal')
    for i, b in bad: print(f'  L{i}: {b}')
