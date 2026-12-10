#!/usr/bin/env python3
"""Genera app/www/assets.json: lista de todos los archivos del juego con tamaño y hash, agrupados.
Lo usan la app web (service worker + panel «Sin conexión») y la app de escritorio (actualizador).
Uso: python3 tools/make_manifest.py   (usa una caché de hashes por tamaño+mtime: .manifest_cache.json)"""
import hashlib, json, os, sys, time
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app', 'www')
ROOT = os.path.normpath(ROOT)
REMOTE = 'https://raw.githubusercontent.com/adriangil88-lang/Wh40K/main/app/www/'
CACHE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.manifest_cache.json')
SKIP = {'assets.json', 'sw.js'}     # el manifiesto y el service worker los gestiona el navegador
GROUPS = [   # (id, título, prefijos) ; el primero que coincide gana; «core» = todo lo demás
    ('models', 'Modelos 3D de unidades', ('m/',)),
    ('textures', 'Texturas de unidades', ('t/',)),
    ('scenery', 'Escenografía 3D', ('scn/', 'tex/')),
    ('pdfs', 'Reglas en PDF', ('pdfs/',)),
    ('thumbs', 'Miniaturas', ('thumbs/',)),
]
CORE_TITLE = 'Esencial (juego, motor, datos, mapas)'
try: cache = json.load(open(CACHE))
except Exception: cache = {}
files, new_cache = [], {}
for d, _, fs in os.walk(ROOT):
    for f in fs:
        full = os.path.join(d, f); rel = os.path.relpath(full, ROOT).replace(os.sep, '/')
        if rel in SKIP or f.startswith('.') or rel.endswith('.map'): continue
        st = os.stat(full); k = f'{st.st_size}:{int(st.st_mtime)}'; c = cache.get(rel)
        if c and c[0] == k: h = c[1]
        else:
            m = hashlib.sha1()
            with open(full, 'rb') as fh:
                for b in iter(lambda: fh.read(1 << 20), b''): m.update(b)
            h = m.hexdigest()[:16]
        new_cache[rel] = [k, h]
        g = next((gid for gid, _, pre in GROUPS if rel.startswith(pre)), 'core')
        files.append({'p': rel, 's': st.st_size, 'h': h, 'g': g})
files.sort(key=lambda x: x['p'])
ver = hashlib.sha1(''.join(f['p'] + f['h'] for f in files).encode()).hexdigest()[:12]
groups = [{'id': 'core', 'title': CORE_TITLE}] + [{'id': g, 'title': t} for g, t, _ in GROUPS]
for g in groups:
    fl = [f for f in files if f['g'] == g['id']]; g['n'] = len(fl); g['bytes'] = sum(f['s'] for f in fl)
out = {'version': ver, 'built': int(time.time()), 'remote': REMOTE, 'groups': groups, 'files': files}
old = None
try: old = json.load(open(os.path.join(ROOT, 'assets.json')))
except Exception: pass
if old and old.get('version') == ver: out['built'] = old.get('built', out['built'])
json.dump(out, open(os.path.join(ROOT, 'assets.json'), 'w'), separators=(',', ':'))
json.dump(new_cache, open(CACHE, 'w'))
print('assets.json', ver, len(files), 'archivos', round(sum(f['s'] for f in files) / 1e6), 'MB', {g['id']: (g['n'], round(g['bytes'] / 1e6)) for g in groups})
