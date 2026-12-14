#!/usr/bin/env python3
"""Aplica las erratas de datos del registro oficial v1.7 (9-dic-2026) a engine/units_db.json.
Fuente literal: docs/sources/update_log_v1.7_2026-12-09.txt (https://40k-rules.warhammer-community.com/en/update-log).
Uso: python3 tools/errata_v17.py [--dry]   (desde la raíz del repo; idempotente: reaplicar no cambia nada)
Cubre: 'Weapon Updates' (perfiles completos), correcciones puntuales de armas, 'Keywords Section' y 'Faction Abilities'
(Strategic Commander). Lo que no es dato (texto de destacamentos/estratagemas/habilidades) va en tools/RULESAUDIT.md (pendiente)."""
import json, re, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOG = open(os.path.join(ROOT, 'docs/sources/update_log_v1.7_2026-12-09.txt'), encoding='utf8').read().split('\n')
DRY = '--dry' in sys.argv
norm = lambda s: re.sub(r'[^a-z0-9]+', ' ', s.lower().replace('‑', '-').replace('–', '-')).strip()
fix = lambda s: s.replace('‑', '-').replace('‐', '-').replace('−', '-').replace('”', '"').replace('“', '"').replace('’', "'").replace('‘', "'").strip()

# sección del registro -> slugs de units_db (para no tocar el mismo nombre en otra facción)
SEC = {'Adepta Sororitas': ['adepta-sororitas'], 'Adeptus Astartes': ['space-marines'], 'Adeptus Custodes': ['adeptus-custodes'],
       'Adeptus Mechanicus': ['adeptus-mechanicus'], 'Agents of the Imperium': ['imperial-agents'], 'Astra Militarum': ['astra-militarum'],
       'Asuryani': ['aeldari'], 'Black Templars': ['space-marines'], 'Blood Angels': ['space-marines'], 'Chaos Knights': ['chaos-knights'],
       'Dark Angels': ['space-marines'], 'Death Guard': ['death-guard'], 'Deathwatch': ['space-marines'], 'Drukhari': ['drukhari'],
       'Emperor’s Children': ['emperor-s-children'], 'Genestealer Cults': ['genestealer-cults'], 'Grey Knights': ['grey-knights'],
       'Heretic Astartes': ['chaos-space-marines'], 'Imperial Knights': ['imperial-knights'], 'Iron Hands': ['space-marines'],
       'Leagues of Votann': ['leagues-of-votann'], 'Legiones Daemonica': ['chaos-daemons'], 'Necrons': ['necrons'], 'Orks': ['orks'],
       'Raven Guard': ['space-marines'], 'Space Wolves': ['space-marines'], 'T’au Empire': ['t-au-empire'], 'Thousand Sons': ['thousand-sons'],
       'Tyranids': ['tyranids'], 'Ultramarines': ['space-marines'], 'World Eaters': ['world-eaters']}
sec = None; blocks = []   # (sección, líneas)
i0 = next(i for i, l in enumerate(LOG) if l.startswith('Core Rules') and i > 100) if False else None
start = next(i for i, l in enumerate(LOG) if l.strip() == 'Adepta Sororitas')
cur = None
for l in LOG[start:]:
    t = l.strip()
    if t in SEC: sec = t; continue
    if t in ('Imperial Armour: Imperial Knights',): sec = 'Imperial Knights'
    if t in ('Imperial Armour: Chaos Knights',): sec = 'Chaos Knights'
    blocks.append((sec, t))

units = json.load(open(os.path.join(ROOT, 'engine/units_db.json'), encoding='utf8'))
UALIAS = {'carnifex': 'carnifexes', 'exalted sorcerer on disk of tzeentch': 'exalted sorcerer on disc of tzeentch'}
WALIAS = {('harpy', 'heavy venom cannon'): 'twin heavy venom cannon', ('harpy', 'stranglethorne cannon'): 'twin stranglethorn cannon',
          ('hive tyrant', 'stranglethorne cannon'): 'stranglethorn cannon', ('winged hive tyrant', 'stranglethorne cannon'): 'stranglethorn cannon',
          ('carnifexes', 'stranglethorne cannon'): 'stranglethorn cannon', ('carnifexes', 'monstrous crushing claws'): 'carnifex crushing claws'}
def find(name, slugs):
    n = UALIAS.get(norm(name), norm(name)); return [u for u in units if u.get('slug') in slugs and norm(u['name']) == n]

WEAP = re.compile(r'^(?P<name>.+?)\s*(?:\[(?P<ab>[^\]]*)\])?\s*(?:-\s*|\s)(?P<rng>Melee|\d+\s*["”])\s+(?P<A>\S+)\s+(?P<sk>\S+)\s+(?P<S>\S+)\s+(?P<AP>\S+)\s+(?P<D>\S+)\s*$')
changes = []; warns = []
def abil_list(ab):
    if not ab: return []
    out = []
    for a in re.split(r',\s*(?![^\[]*\])', fix(ab)):
        a = re.sub(r'\s+', ' ', a.strip().upper()).replace('TWIN LINKED', 'TWIN-LINKED')
        m = re.match(r'^ANTI-([A-Z/]+) (\d\+)$', a)
        if m and '/' in m.group(1): out += [f'ANTI-{k} {m.group(2)}' for k in m.group(1).split('/')]
        elif a: out.append('BLAST 1' if a == 'BLAST' else a)
    return out
def apply_weapon(u, d):
    key = 'melee' if d['rng'] == 'Melee' else 'ranged'; nm = WALIAS.get((norm(u['name']), norm(d['name'])), norm(d['name'])); done = False
    if norm(u['name']) == 'wraithknight with ghostglaive' and nm == 'titanic ghostglaive':   # «[NOTE: Strike/Sweep split removed]»: un único perfil
        ws = [w for w in u['melee'] if norm(w['name']).startswith('titanic ghostglaive')]
        if len(ws) == 2: u['melee'] = [w for w in u['melee'] if w not in ws[1:]]; ws[0]['name'] = d['name']; nm = norm(d['name'])
    for w in u[key]:
        if norm(w['name']) == nm:
            new = dict(w, name=w['name'], range='Melee' if key == 'melee' else fix(d['rng']).replace(' ', ''), A=d['A'], S=d['S'], AP=fix(d['AP']), D=d['D'], abilities=abil_list(d['ab']))
            new['BS' if key == 'ranged' else 'WS'] = d['sk']; new.pop('WS' if key == 'ranged' else 'BS', None)
            if new != w:
                changes.append(f"{u['name']} [{u['slug']}] {w['name']}: {w.get('abilities')} {w.get('range')} {w.get('A')} {w.get('BS', w.get('WS'))} {w.get('S')} {w.get('AP')} {w.get('D')}  ->  {new['abilities']} {new['range']} {new['A']} {new.get('BS', new.get('WS'))} {new['S']} {new['AP']} {new['D']}")
                w.clear(); w.update(new)
            done = True
    if not done: warns.append(f"sin arma '{d['name']}' en {u['name']} [{u['slug']}] ({key})")

# 1) 'X, Weapon Updates' + perfiles
i = 0
while i < len(blocks):
    s, t = blocks[i]
    m = re.match(r'^(.+?),\s*Weapon Updates$', t)
    if m:
        names = [n.strip() for n in m.group(1).split(' and ')] if False else [m.group(1).strip()]
        j = i + 1; profs = []
        while j < len(blocks) and blocks[j][1] and not re.search(r'(Weapon Updates|Errata|FAQs|Ability|Section|Detachment|Update|Replacement)$', blocks[j][1]):
            tt = fix(blocks[j][1]); mm = WEAP.match(tt)
            if mm: profs.append(mm.groupdict())
            j += 1
        us = find(names[0], SEC.get(s, []))
        if not us: warns.append(f"unidad no encontrada: {names[0]} ({s})")
        for u in us:
            for d in profs: apply_weapon(u, d)
        i = j; continue
    i += 1

# 2) correcciones puntuales (cada una cita su línea del registro)
def weap(u, name):
    return [w for w in u['ranged'] + u['melee'] if norm(w['name']) == norm(name)]
def setw(slugs, unit, wname, **kv):
    for u in find(unit, slugs):
        ws = weap(u, wname)
        if not ws: warns.append(f"puntual: sin arma {wname} en {unit}"); continue
        for w in ws:
            for k, v in kv.items():
                if k == 'abil_add':
                    if v not in w['abilities']: w['abilities'].append(v); changes.append(f"{unit} {w['name']}: +[{v}]")
                elif k == 'abil_del':
                    if v in w['abilities']: w['abilities'].remove(v); changes.append(f"{unit} {w['name']}: -[{v}]")
                elif w.get(k) != v: changes.append(f"{unit} {w['name']}: {k} {w.get(k)} -> {v}"); w[k] = v
SM = ['space-marines']
setw(SM, 'Chaplain on Bike', 'Twin Bolt Rifle', abil_add='ASSAULT')                      # «Chaplain on Bike, Twin Bolt Rifle — Add [Assault]»
setw(SM, 'Land Raider Crusader', 'Multi-melta', D='D3+2')                                # «Land Raider Crusader, Multi-melta — Change D to D3+2»
setw(SM, 'Outrider Squad', 'Twin Bolt Rifle', BS='3+')                                   # «Outrider Squad, Twin Bolt Rifle — Change BS to 3+»
for u in find('Terminator Assault Squad', SM): pass
for sl, un in [(SM, 'Death Company Captain with Jump Pack')]: pass
for u in units:                                                                          # «Auto Boltstorm Gauntlets — Remove [CLOSE-QUARTERS]»
    if u.get('slug') == 'space-marines':
        for w in u['ranged']:
            if norm(w['name']) == 'auto boltstorm gauntlets' and 'CLOSE-QUARTERS' in w['abilities']: w['abilities'].remove('CLOSE-QUARTERS'); changes.append(f"{u['name']} {w['name']}: -[CLOSE-QUARTERS]")
            if norm(w['name']).startswith('plasma pistol') and 'supercharge' in norm(w['name']) and u['name'] in ('DEATH COMPANY CAPTAIN WITH JUMP PACK',) :
                for a in ('CLOSE-QUARTERS', 'HAZARDOUS'):
                    if a not in w['abilities']: w['abilities'].append(a); changes.append(f"{u['name']} {w['name']}: +[{a}]")   # Blood Angels: Plasma Pistol supercharge
            if norm(w['name']) == 'twin heavy bolter' and u['name'] in ('DEATH COMPANY MARINES',) and 'RAPID FIRE 2' not in w['abilities']: pass
for u in units:                                                                          # Heretic Astartes: «Combi-weapon — Change S to 5, change AP to -1» (el «Close Combat Weapon — Change S to 5» del registro no indica unidad: queda PENDIENTE, ver RULESAUDIT.md)
    if u.get('slug') == 'chaos-space-marines':
        for w in u['ranged']:
            if norm(w['name']) == 'combi-weapon' and (w['S'] != '5' or w['AP'] != '-1'): changes.append(f"{u['name']} combi-weapon S{w['S']} AP{w['AP']} -> S5 AP-1"); w['S'] = '5'; w['AP'] = '-1'

# 3) palabras clave (Keywords Section / Add / Remove)
def kw_add(slugs, unit, kw, section='keywords'):
    for u in find(unit, slugs):
        for k in (section,):
            L = u.setdefault(k, [])
            if kw.upper() not in [x.upper() for x in L]: L.append(kw.upper() if k == 'keywords' else kw); changes.append(f"{u['name']}: +keyword {kw}")
def kw_del(slugs, unit, kw):
    for u in find(unit, slugs):
        n0 = len(u['keywords']); u['keywords'] = [x for x in u['keywords'] if x.upper() != kw.upper()]
        if len(u['keywords']) != n0: changes.append(f"{u['name']}: -keyword {kw}")
kw_add(SM, 'Chief Librarian Tigurius', 'IMPERIUM'); kw_add(SM, 'Kaius Konorius', 'IMPERIUM')
kw_add(['astra-militarum'], 'Commissar Graves', 'COMMISSAR'); kw_add(['astra-militarum'], 'Commissar Graves on Foot', 'COMMISSAR'); kw_add(['astra-militarum'], 'Commissar Yarrick', 'COMMISSAR')
kw_add(['chaos-knights'], 'Chaos Acastus Knight Asterius', 'CHARACTER'); kw_add(['chaos-knights'], 'Chaos Acastus Knight Porphyrion', 'CHARACTER')
kw_add(['imperial-knights'], 'Acastus Knight Asterius', 'CHARACTER'); kw_add(['imperial-knights'], 'Acastus Knight Porphyrion', 'CHARACTER')

# 4) Strategic Commander (Faction Abilities): «<unidades> – Faction Abilities / Add ‘Strategic Commander’.»
sc = 0
for k, (s, t) in enumerate(blocks):
    if 'Faction Abilities' in t and k + 1 < len(blocks) and 'Strategic Commander' in blocks[k + 1][1]:
        head = fix(t).split('Faction Abilities')[0].rstrip(' -–').strip()
        head = re.sub(r'^[A-Z’\' ]+ - ', '', head) if re.match(r'^[A-Z’\' ]+ - ', head) else head
        for nm in [x.strip() for x in head.split(',') if x.strip()]:
            us = find(nm, SEC.get(s, []) + (['imperial-knights', 'chaos-knights'] if s in ('Imperial Knights', 'Chaos Knights') else []))
            if not us: warns.append(f"Strategic Commander: unidad no encontrada {nm} ({s})")
            for u in us:
                f = u['rules'].setdefault('faction', [])
                if 'Strategic Commander' not in [x if isinstance(x, str) else x.get('name') for x in f]: f.append('Strategic Commander'); sc += 1; changes.append(f"{u['name']} [{u['slug']}]: +Strategic Commander")

print(f"{len(changes)} cambios, {sc} unidades con Strategic Commander, {len(warns)} avisos")
for c in changes[:400]: print('  ', c[:230])
for w in warns: print('  AVISO', w)
if not DRY:
    for fn in ('units_db.json',):   # units_db_11e.json es el volcado crudo del parser: no se toca
        p = os.path.join(ROOT, 'engine', fn); d = json.load(open(p, encoding='utf8'))
        idx = {(x['name'], x.get('slug')): x for x in d}
        for u in units:
            if (u['name'], u.get('slug')) in idx: idx[(u['name'], u.get('slug'))].update(u)
        json.dump(d, open(p, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    print('escrito')
