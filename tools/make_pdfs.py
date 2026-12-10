#!/usr/bin/env python3
"""Reúne los PDFs del proyecto (reglas, packs de facción, actualizaciones, compañero de eventos) en app/www/pdfs/ + index.json
para el visor integrado (pdfviewer.html). Quita duplicados por título (se queda el que tiene más páginas legibles; los PDFs truncados se descartan)
y reduce las imágenes de los PDF grandes (150 dpi→110, JPEG 55) para que la app no pese de más."""
import json, os, re, shutil, subprocess, sys, warnings
warnings.filterwarnings('ignore')
import pymupdf
DIRS = sys.argv[1:] or ['/mnt/user-data/uploads', '/home/claude/fp3', '/home/claude/fp4', '/home/claude/fp']
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app', 'www', 'pdfs'); os.makedirs(OUT, exist_ok=True)
def info(p):
    try:
        d = pymupdf.open(p); n = d.page_count
        t = ''.join(d[i].get_text() for i in range(min(2, n))) if n else ''
        return n, t
    except Exception:
        return 0, ''
def title(fn, t):
    low = fn.lower(); ver = re.search(r'VERSION\s+([\d.]+)', t, re.I); v = f' (v{ver.group(1)})' if ver else ''
    m = re.search(r'^\s*([A-Z][A-Z\'’ \-]+?)\s*(?:\n\s*)?(?:PRINTED PRODUCT UPDATES|FACTION PACK)\s*:?', t, re.M)
    if 'no time for peace' in t.lower() or 'core_rules' in low: return 'Reglas básicas (Core Rules)', 'core'
    if 'event companion' in t.lower(): return 'Warhammer Event Companion' + v, 'events'
    if 'universal rules updates' in t.lower(): return 'Universal Rules Updates' + v, 'updates'
    if 'PRINTED PRODUCT UPDATES' in t.upper():
        n = re.search(r'([A-Z][A-Z\' ]+?)\s+PRINTED PRODUCT UPDATES', t.upper()); return 'Printed Product Updates · ' + (n.group(1).title() if n else '?') + v, 'updates'
    if 'FACTION PACK' in t.upper():
        n = re.search(r'([A-Z][A-Z\'’ \-]+?)\s*\n?\s*FACTION PACK', t.upper()); return 'Faction Pack · ' + (n.group(1).strip().title() if n else fn) + v, 'faction'
    return None, None
cands = {}
for D in DIRS:
    if not os.path.isdir(D): continue
    for fn in sorted(os.listdir(D)):
        if not fn.lower().endswith('.pdf'): continue
        p = os.path.join(D, fn); n, t = info(p)
        if n < 1: print('descartado (ilegible/truncado):', fn[:60]); continue
        ti, cat = title(fn, t)
        if not ti: print('sin título reconocible, omitido:', fn[:60]); continue
        key = re.sub(r'\s*\(v[\d.]+\)', '', ti)
        ver = tuple(int(x) for x in (re.search(r'\(v([\d.]+)\)', ti) or [0, '0'])[1].split('.') if x.isdigit())
        sc = (n, ver, -os.path.getsize(p))
        if key not in cands or sc > cands[key][0]: cands[key] = (sc, p, ti, cat, n)
out = []
for key, (sc, p, ti, cat, n) in cands.items():
    slug = re.sub(r'[^a-z0-9]+', '_', ti.lower()).strip('_')[:60] + '.pdf'; dst = os.path.join(OUT, slug)
    if os.path.getsize(p) > 5 << 20:
        d = pymupdf.open(p); d.rewrite_images(dpi_threshold=130, dpi_target=110, quality=55); d.save(dst, garbage=4, deflate=True, clean=True)
        if os.path.getsize(dst) > os.path.getsize(p): shutil.copy(p, dst)
    else: shutil.copy(p, dst)
    ti = ti.replace('’S','’s').replace('T’Au','T’au')
    out.append({'title': ti, 'cat': cat, 'file': slug, 'pages': n, 'kb': os.path.getsize(dst) // 1024})
order = {'core': 0, 'updates': 1, 'events': 2, 'faction': 3}
out.sort(key=lambda o: (order[o['cat']], o['title']))
for f in os.listdir(OUT):
    if f.endswith('.pdf') and f not in {o['file'] for o in out}: os.remove(os.path.join(OUT, f))
json.dump(out, open(os.path.join(OUT, 'index.json'), 'w'), ensure_ascii=False, indent=1)
print(len(out), 'PDFs', sum(o['kb'] for o in out) // 1024, 'MB')
