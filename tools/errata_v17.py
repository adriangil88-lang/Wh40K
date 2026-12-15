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
UALIAS = {'vyper': 'vypers', 'chaos acastus knight aterius': 'chaos acastus knight asterius', 'acastus knight aterius': 'acastus knight asterius', 'carnifex': 'carnifexes', 'exalted sorcerer on disk of tzeentch': 'exalted sorcerer on disc of tzeentch'}
WALIAS = {('harpy', 'heavy venom cannon'): 'twin heavy venom cannon', ('harpy', 'stranglethorne cannon'): 'twin stranglethorn cannon',
          ('hive tyrant', 'stranglethorne cannon'): 'stranglethorn cannon', ('winged hive tyrant', 'stranglethorne cannon'): 'stranglethorn cannon',
          ('carnifexes', 'stranglethorne cannon'): 'stranglethorn cannon', ('carnifexes', 'monstrous crushing claws'): 'carnifex crushing claws'}
def find(name, slugs):
    n = UALIAS.get(norm(name), norm(name)); return [u for u in units if u.get('slug') in slugs and norm(u['name']) == n]

WEAP = re.compile(r'^(?P<name>.+?)\s*(?:\[(?P<ab>[^\]]*)\])?\s*(?:-\s*|\s)(?P<rng>Melee|\d+\s*["”])\s+(?P<A>\S+)\s+(?P<sk>\S+)\s+(?P<S>\S+)\s+(?P<AP>\S+)\s+(?P<D>\S+)\s*$')
changes = []; warns = []; pending = []; seen_k = set()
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


# 5) Habilidades de datasheet reemplazadas («<unidades>, <Habilidad> Ability / Replace with the following:»), incl. Tactical Leader
HDR = re.compile(r"^(Adeptus Titanicus|Imperial Armour).*|(Ability|Datasheet Ability|Abilities Section|Detachment Rule|Enhancement|Stratagem|Army Rule|Keywords Section|Weapon Updates|Section|Replacement|Update to Existing Errata)$|^FAQs$|^Codex( Supplement)?:|^Errata$")
nrep = 0
for k, (s_, t) in enumerate(blocks):
    if not (t.startswith('Replace with the following') or t.startswith('Change to:')) or k == 0: continue
    head = blocks[k - 1][1]
    seen_k.add(k)
    if not re.search(r'(?<!Datasheet )Ability$|Datasheet Ability$|ability$', head) or re.search(r'Detachment|Stratagem|Army Rule|Enhancement', head): continue
    txt = []; j = k + 1
    while j < len(blocks) and blocks[j][1] and not (j + 1 < len(blocks) and blocks[j + 1][1].startswith(('Replace with the following', 'Replace this ability', 'Change to:')) and not re.search(r"[.’'\"]$", blocks[j][1])) and not (HDR.search(blocks[j][1]) and not re.search(r"[.’'\"]$", blocks[j][1])): txt.append(blocks[j][1]); j += 1
    text = ' '.join(txt).strip().strip('‘’\'"').strip()
    _q = re.search(r"[.!][’'\"]\s", text)
    if _q: text = text[:_q.start() + 1]   # el texto termina en la comilla de cierre; lo que sigue es otra entrada
    if not text: continue
    IMPL = text.startswith('Tactical Leader') or head.startswith('Achilles Ridgerunners, Crossfire') or head.startswith('Achilles Ridgerunners, Spotter') or head.startswith('Achilles Ridgerunners, Survey Augur') or head.startswith('Goliath Rockgrinder, Grinding') or head.startswith('Starfangs, Hallucinogen') or text.startswith('In your Shooting phase, when this unit has shot, if this unit is unengaged, you can use this ability') or head.startswith('Lion El') or head.startswith('Yvraine, Herald of Ynnead') or text.startswith('Each time an enemy unit declares a charge, if one or more units with this ability') or bool(re.match(r'^Friendly [A-Z ]+ units within \d+" of this (?:model|unit) have Feel No Pain \d\+\.?$', text.strip())) or 'more than 12" from that' in text or 'Destroyer of Futures' in head or 'fire overwatch/counteroffensive' in text.lower()
    if not IMPL: pending.append(f"Habilidad de datasheet: {fix(head)} -> {text[:110]}"); continue
    h = re.sub(r'^[A-Z’\' ]+ - ', '', fix(head)); h = re.sub(r'\s+(Datasheet )?[Aa]bility$', '', h)
    if ' - ' in h or ' – ' in h: parts = re.split(r'\s+[–-]\s+', h); names = [x.strip() for x in parts[0].split(',')]; abn = parts[-1].strip()
    else: parts = [x.strip() for x in h.split(',')]; names, abn = parts[:-1], parts[-1]
    m = re.match(r'^Tactical Leader \(Once per battle round, per army\):\s*(.*)$', text)
    for nm in names:
        us = [u for u in find(nm, [x for l in SEC.values() for x in l])]
        if not us: warns.append(f"Ability: unidad no encontrada {nm} ({abn})"); continue
        for u in us:
            ab = u['rules']['abilities']; hit = [a for a in ab if norm(re.sub(r'\s*\(.*?\)\s*$', '', a['name'])) == norm(abn)]
            if not hit:
                if m and any(a['name'] == 'Tactical Leader' for a in ab): continue
                if not any(any(norm(re.sub(r'\s*\(.*?\)\s*$', '', x['name'])) == norm(abn) for x in y['rules']['abilities']) for y in units if y['name'] == u['name']): warns.append(f"Ability: {u['name']} [{u['slug']}] no tiene «{abn}»")
                continue
            a = hit[0]; newname = 'Tactical Leader' if m else a['name']
            if a['text'] != text or a['name'] != newname:
                changes.append(f"{u['name']} [{u['slug']}]: «{a['name']}» -> «{newname}»: {text[:70]}"); a['name'] = newname; a['label'] = newname; a['text'] = text; nrep += 1

# 5b) Salvación invulnerable (log: «Lion El'Jonson, Invulnerable Save / Change to '4+'»)
for u in units:
    if norm(u['name']) == norm("Lion El'Jonson") and u.get('invuln') != '4+':
        changes.append(f"{u['name']} [{u['slug']}]: invulnerable {u.get('invuln')} -> 4+"); u['invuln'] = '4+'

# 5b2) Commissar Yarrick (log v1.7): se borra «Hero of the Hades Hive» y quedan sus tres habilidades como permanentes
_YAR = [('Counterstrategist', 'In your opponent\'s Movement phase, if this unit is unengaged, when an enemy unit ends a move within 8" of this unit, you can use this ability. If you do, this unit can: Make a normal move of up to D3+3". Or: Make a surge move of up to D6". Or: Shoot at that enemy unit using snap shooting.'),
        ('Decisive Command', '(Once per battle round, per army) When this model issues an Order to a friendly unit, you can use this ability. If you do, that Order is also issued to each eligible unit within 6" of that friendly unit.'),
        ('Inspiring Hero (Aura)', 'Friendly ASTRA MILITARUM units within 6" of this model can re-roll leadership rolls.')]
for u in units:
    if u['name'] == 'COMMISSAR YARRICK':
        ab = u['rules']['abilities']; names = [a['name'] for a in ab]
        if 'Hero of Hades Hive' in names or any(n not in names for n, _ in _YAR):
            changes.append('COMMISSAR YARRICK: Hero of Hades Hive -> Counterstrategist/Decisive Command/Inspiring Hero (v1.7)')
            ab[:] = [a for a in ab if a['name'] != 'Hero of Hades Hive' and a['name'] not in [n for n, _ in _YAR]] + [{'name': n, 'text': t, 'label': n} for n, t in _YAR]

# 5b3) Malevolent Arcing (Annihilation Barge): texto v1.7 (se resuelve después de disparar, sobre una unidad impactada por la Twin Tesla Destructor)
_MA = "In your Shooting phase, after this model has shot, select up to one enemy unit hit by an attack made by this model's Twin Tesla Destructor this phase. Roll one D6 for that enemy unit and one D6 for every other enemy unit within 3\" of the target unit. On a 5+, the unit being rolled for is struck by arcing energies; after resolving all of this model\u2019s attacks against the target unit, each unit struck by arcing energies suffers D3 mortal wounds."
for u in units:
    for a in (u.get('rules') or {}).get('abilities', []):
        if a['name'] == 'Malevolent Arcing' and a['text'] != _MA: changes.append(f"{u['name']}: Malevolent Arcing -> v1.7"); a['text'] = _MA

# 5b4) Wraithknight (v1.7): «Point-blank Devastation» se reemplaza por «Relentless Fusillade»
_RF = "When this unit is selected to make a fall-back move, that fall-back move does not prevent this unit from being eligible to shoot."
for u in units:
    if u['name'] == 'WRAITHKNIGHT':
        for a in u['rules']['abilities']:
            if a['name'] == 'Point-blank Devastation': changes.append('WRAITHKNIGHT: Point-blank Devastation -> Relentless Fusillade (v1.7)'); a['name'] = 'Relentless Fusillade'; a['label'] = 'Relentless Fusillade'; a['text'] = _RF

# 5b5) Unholy Resilience (Lord of Contagion, v1.7): una vez por batalla y unidad; unengaged; sin la limitación «primera vez por ronda»
_UR = "(Once per battle, per unit) When a friendly model with this ability is destroyed, roll one D6 at the end of the phase. On a 2+, set that model back up on the battlefield, as close as possible to where it was destroyed, unengaged, with 3 wounds remaining."
for u in units:
    for a in u['rules']['abilities']:
        if a['name'] == 'Unholy Resilience' and a['text'] != _UR: changes.append(u['name'] + ': Unholy Resilience (v1.7)'); a['text'] = _UR

# 5b6) Codex Supplement Deathwatch / Black Templars / Blood Angels (v1.7)
import re as _re
for u in units:
    n = u['name'].upper()
    for w in u['ranged']:
        wn = w['name'].lower()
        if 'combi-weapon' in wn and 'damnatus' in wn and 'MELTA 2' not in w['abilities']: w['abilities'].append('MELTA 2'); changes.append(u['name'] + ': Combi-weapon Damnatus [MELTA 2] (v1.7)')
        if 'combi-weapon' in wn and 'purgatus' in wn and 'MELTA 2' in w['abilities']: w['abilities'].remove('MELTA 2'); changes.append(u['name'] + ': Combi-weapon Purgatus sin [MELTA 2] (v1.7)')
    if n == 'DEATHWATCH TERMINATOR SQUAD':
        for w in u['ranged']:
            if w['name'].lower().startswith('plasma cannon'):
                ns = '7' if 'standard' in w['name'].lower() else '8'
                if w['S'] != ns: w['S'] = ns; changes.append(u['name'] + ': ' + w['name'] + ' S ' + ns + ' (v1.7)')
    if n == 'TALONSTRIKE KILL TEAM':
        for c in u['composition']:
            if c['model'].startswith('Kill Team Intercessor with Jump Pack') and c['n'] != '4': c['n'] = '4'; changes.append(u['name'] + ': composición Intercessor con Jump Pack = 4 (v1.7)')
            if c['model'].startswith('Kill Team Heavy Intercessor with Jump Pack') and c['n'] != '5': c['n'] = '5'; changes.append(u['name'] + ': composición Heavy Intercessor con Jump Pack = 5 (v1.7)')
        km = u.setdefault('kw_models', {})
        for mn, kk in (('KILL TEAM INTERCESSOR WITH JUMP PACK', 'Tacticus'), ('KILL TEAM HEAVY INTERCESSOR WITH JUMP PACK', 'Gravis')):
            if kk not in km.get(mn, []): km.setdefault(mn, []).append(kk); changes.append(u['name'] + ': ' + mn + ' gana ' + kk + ' (v1.7)')
    if n == 'DEATH COMPANY CAPTAIN WITH JUMP PACK' and 'Imperium' not in u['keywords']: u['keywords'].append('Imperium'); changes.append(u['name'] + ': keyword Imperium (v1.7)')
    if 'GRIMALDUS' in n:
        for a in u['rules']['abilities']:
            if a['name'] == 'Faithful Cenobytes' and 'Chaplain Grimaldus model is destroyed' in a['text']:
                a['text'] = _re.sub(r"^\s*•?\s*If this unit.s Chaplain Grimaldus model is destroyed[^\n]*\n?", '', a['text']).strip(); changes.append(u['name'] + ': Faithful Cenobytes sin 1.er punto (v1.7)')

# 5b7) Commissar Graves (v1.7): nueva habilidad Vox-net (solo la versión con vehículo)
_VN = "Each time this model issues an Order, it can issue that Order to an eligible unit up to 12\" away."
for u in units:
    if u['name'] == 'COMMISSAR GRAVES' and u['slug'] == 'astra-militarum' and not any(a['name'] == 'Vox-net' for a in u['rules']['abilities']):
        u['rules']['abilities'].append({'name': 'Vox-net', 'text': _VN, 'label': 'Vox-net'}); changes.append('COMMISSAR GRAVES: Vox-net (v1.7)')

# 5c) VYPER (ficha sin slug) comparte el texto de Harassment Fire con VYPERS
_ref = next((a['text'] for u in units if u['name'] == 'VYPERS' for a in u['rules']['abilities'] if a['name'] == 'Harassment Fire'), None)
for u in units:
    if u['name'] == 'VYPER' and _ref:
        for a in u['rules']['abilities']:
            if a['name'] == 'Harassment Fire' and a['text'] != _ref: changes.append(f"VYPER: Harassment Fire -> v1.7"); a['text'] = _ref

# 5d) Dark Angels (Codex Supplement, errata v1.7): Lion El'Jonson pierde The Watchers; «Dark Angels» -> «Adeptus Astartes» en Dark Angels Bodyguard, Primarch of the First Legion e Icon of Old Caliban
for u in units:
    if norm(u['name']) == norm("Lion El'Jonson"):
        ab = u['rules']['abilities']; n0 = len(ab); ab[:] = [a for a in ab if a['name'] != 'The Watchers']
        if len(ab) != n0: changes.append(f"{u['name']}: -The Watchers (v1.7)")
        for a in ab:
            if a['name'] == 'Dark Angels Bodyguard' and 'DARK ANGELS INFANTRY' in a['text']: a['text'] = a['text'].replace('DARK ANGELS INFANTRY', 'ADEPTUS ASTARTES INFANTRY'); changes.append(f"{u['name']}: Dark Angels Bodyguard -> ADEPTUS ASTARTES")
    for a in u['rules']['abilities']:
        if a['name'] == 'Icon of Old Caliban' and 'friendly DARK ANGELS unit' in a['text']: a['text'] = a['text'].replace('friendly DARK ANGELS unit', 'friendly ADEPTUS ASTARTES unit'); changes.append(f"{u['name']}: Icon of Old Caliban -> ADEPTUS ASTARTES")

# 5e) A Class of Their Own (Acastus Knight Asterius/Porphyrion, Imperial y Chaos): no pueden recibir mejoras salvo que se indique lo contrario
for u in units:
    if norm(u['name']) in ('acastus knight asterius', 'acastus knight porphyrion', 'chaos acastus knight asterius', 'chaos acastus knight porphyrion'):
        ab = u['rules']['abilities']
        if not any(a['name'] == 'A Class of Their Own' for a in ab):
            ab.append({'name': 'A Class of Their Own', 'text': 'This unit cannot be given an enhancement, unless otherwise stated.', 'label': 'A Class of Their Own'}); changes.append(f"{u['name']} [{u['slug']}]: +A Class of Their Own")

# 5f) Starweaver: nueva habilidad Acrobatic Escape (+1 a las tiradas de peligro del desembarco de emergencia de unidades embarcadas)
for u in units:
    if norm(u['name']) == 'starweaver':
        ab = u['rules']['abilities']
        if not any(a['name'] == 'Acrobatic Escape' for a in ab):
            ab.append({'name': 'Acrobatic Escape', 'text': 'When a unit embarked within this unit is selected to make an emergency disembark move, +1 to those hazard rolls.', 'label': 'Acrobatic Escape'}); changes.append(f"{u['name']} [{u['slug']}]: +Acrobatic Escape")

# 5i) Primus · Cult Demagogue: se quita la errata y vuelve al Codex («you can re-roll the Hit roll»)
for u in units:
    if norm(u['name']) == 'primus':
        for a in u['rules']['abilities']:
            if a['name'] == 'Cult Demagogue' and 'you can add 1 to the Hit roll' in a['text']:
                a['text'] = a['text'].replace('you can add 1 to the Hit roll', 'you can re-roll the Hit roll'); changes.append('PRIMUS: Cult Demagogue vuelve a «re-roll the Hit roll»')
# 5j) Wave Serpent: sección Transport (v1.7): 12 AELDARI INFANTRY, sin JUMP PACK ni YNNARI (salvo ASURYANI/YVRAINE/THE VISARCH)
WS_T = 'This model has a transport capacity of 12 AELDARI INFANTRY models. It cannot transport JUMP PACK models, and it cannot transport YNNARI models (excluding ASURYANI/YVRAINE/THE VISARCH models). Each WRAITH CONSTRUCT model takes up the space of 2 models.'
for u in units:
    if norm(u['name']) == 'wave serpent':
        for a in u['rules']['abilities']:
            if 'transport capacity of' in a['text'] and a['text'] != WS_T:
                a['text'] = WS_T; changes.append('WAVE SERPENT: Transport 12 AELDARI INFANTRY')
# 5k) Achilles Ridgerunners: Spotter / Survey Augur (v1.7). Equipo opcional por modelo (opts.gear en roster.makeUnit)
RR_ABS = {'Spotter': 'The bearer’s ranged weapons have a Ballistic Skill characteristic of 3+. In your Shooting phase, when this unit is selected to shoot, select up to one enemy unit within 24" of this unit. That enemy unit has +6" detection range until this unit has shot.',
          'Survey Augur': 'In your Shooting phase, after this unit has shot, select one enemy unit targeted by one or more ranged weapons this model has. Until the end of the phase, each time a friendly GENESTEALER CULTS model makes an attack against that unit, that attack has the [IGNORES COVER] ability.'}
for u in units:
    if norm(u['name']) == 'achilles ridgerunners':
        ab = u['rules']['abilities']
        for nm, tx in RR_ABS.items():
            cur = [a for a in ab if a['name'] == nm]
            if not cur: ab.append({'name': nm, 'text': tx, 'label': nm}); changes.append(f'ACHILLES RIDGERUNNERS: +{nm}')
            elif cur[0]['text'] != tx: cur[0]['text'] = tx; changes.append(f'ACHILLES RIDGERUNNERS: {nm} actualizado')
# 5l) Knight Desecrator · Obsessive Ruthlessness (v1.7): «BS and WS. / Hit rolls and wound rolls.»
OBS = 'This unit’s ranged attacks that target a MONSTER/VEHICLE unit can ignore modifiers to this unit’s:\n• BS and WS.\n• Hit rolls and wound rolls.'
for u in units:
    if norm(u['name']) == 'knight desecrator':
        for a in u['rules']['abilities']:
            if a['name'] == 'Obsessive Ruthlessness' and a['text'] != OBS: a['text'] = OBS; changes.append('KNIGHT DESECRATOR: Obsessive Ruthlessness actualizada (BS y WS)')
# 5h) Commissar Graves (v1.7): Mechanised Spearhead «within 6"» -> «within 12"»; nueva habilidad Rush Them! (también a Graves on Foot); keyword COMMISSAR; Vox-net no implementada (pendiente)
RUSH = 'Rush Them!: In your Movement phase, select up to one visible friendly REGIMENT unit within 9" of this model. That unit has +1 to advance/charge rolls until the end of the turn.'
for u in units:
    if norm(u['name']) in ('commissar graves', 'commissar graves on foot'):
        ab = u['rules']['abilities']
        for a in ab:
            if a['name'] == 'Mechanised Spearhead' and 'that is within 6" of this model' in a['text']: a['text'] = a['text'].replace('that is within 6" of this model', 'that is within 12" of this model'); changes.append(f"{u['name']}: Mechanised Spearhead 6\" -> 12\"")
        if not any(a['name'] == 'Rush Them!' for a in ab): ab.append({'name': 'Rush Them!', 'text': RUSH.split(': ', 1)[1], 'label': 'Rush Them!'}); changes.append(f"{u['name']}: +Rush Them!")
        if 'COMMISSAR' not in [k_.upper() for k_ in u['keywords']]: u['keywords'].append('COMMISSAR'); changes.append(f"{u['name']}: +keyword COMMISSAR")

# 6) Reglas de destacamento sustituidas («<Destacamento> Detachment, <Regla> Detachment Rule / Change to:|Replace with the following:») -> engine/detachments_raw.json
DP = os.path.join(ROOT, 'engine/detachments_raw.json'); dets = json.load(open(DP, encoding='utf8')); ndet = 0
for k, (s_, t) in enumerate(blocks):
    if not (t.startswith('Replace with the following') or t.startswith('Change to:')) or k == 0: continue
    m = re.match(r'^(.+?) Detachment, (.+?) Detachment Rule$', fix(blocks[k - 1][1]))
    if not m: continue
    seen_k.add(k)
    txt = []; j = k + 1
    while j < len(blocks) and blocks[j][1] and not (j + 1 < len(blocks) and blocks[j + 1][1].startswith(('Replace with the following', 'Replace this ability', 'Change to:')) and not re.search(r"[.’'\"]$", blocks[j][1])) and not (HDR.search(blocks[j][1]) and not re.search(r"[.’'\"]$", blocks[j][1])): txt.append(blocks[j][1]); j += 1
    text = fix(' '.join(txt)).strip("'\" ")
    text = re.split(r'\s+KEYWORDS\s', text)[0].strip()
    text = re.sub(r'\s*This detachment has the .*$', '', text).strip()   # la línea de etiqueta del destacamento se conserva de los datos   # el bloque KEYWORDS del registro se trata aparte (se conserva el de datos)
    for d_ in dets:
        if norm(d_['name']) != norm(m.group(1)): continue
        parts = d_['rule'].split('\n\nErrata\n\n'); body = parts[0]; rn = body.split('\n\n')[0]
        if norm(rn).replace('s', '') != norm(m.group(2)).replace('s', ''): continue     # regla con otro nombre: no es la misma
        if 'more than 12" from that' not in text and not any(x in text.replace('’', "'").replace('’', "'") for x in ('target a unit below starting strength have +1 to hit', "made a charge move this turn, that unit's melee attacks have + 1 S", 'all Dread abilities are active for your army', 'select up to one enemy unit. That enemy unit is marked prey', 'That unit is scented', 'while one or more friendly WAR DOG models are within range', 'for each objective marker you control that is not within your deployment zone.', 'That enemy unit is assailed:Friendly LEAGUES OF VOTANN units', 'Localised Stealth Projectors (Aura): When a friendly KROOT/VESPID STINGWINGS unit within 9', 'Enemy Position Identified (Once per phase, per army)', 'if it made a Charge move this turn, until the end of the phase, that unit\'s melee attacks have [SUSTAINED HITS 1]')): pending.append(f"Destacamento {d_['name']} / {rn}: {text[:110]}"); continue
        tail = ''; mt = re.search(r'\n(KEYWORDS|This detachment has)', body)
        if mt: tail = body[mt.start():]
        nb = rn + '\n\n' + text + tail
        if body != nb: changes.append(f"Destacamento {d_['name']} / {rn}: {text[:80]}"); d_['rule'] = nb + ('\n\nErrata\n\n' + parts[1] if len(parts) > 1 else ''); ndet += 1
# 6b) Devoted of Ynnead: Parting the Veil cuesta 1CP (log: «Change to '1CP'.»)
for d_ in dets:
    if d_['name'] == 'Devoted of Ynnead':
        for st in d_.get('stratagems', []):
            if st['name'] == 'PARTING THE VEIL' and st.get('cp') != '1CP': changes.append('Devoted of Ynnead: Parting the Veil 2CP -> 1CP'); st['cp'] = '1CP'; ndet += 1
# 6c) «Add the following» a reglas de destacamento: Enemy Position Identified (Abhuman Auxiliaries, Bridgehead Strike)
_EPI = 'Enemy Position Identified (Once per phase, per army): In your Shooting phase, you can select one visible enemy unit within 18" of this unit. Friendly ASTRA MILITARUM units\u2019 ranged attacks that target that enemy unit have [IGNORES COVER].'
for d_ in dets:
    for dn, rn, who in (('Abhuman Auxiliaries', 'Absolutist Principles', 'COMMISSAR/RATLINGS'), ('Bridgehead Strike', 'Fire Zone Purge', 'MILITARUM TEMPESTUS COMMAND SQUAD')):
        if d_['name'] != dn or 'Enemy Position Identified' in d_['rule']: continue
        parts = d_['rule'].split('\n\nErrata\n\n'); body = parts[0]; mt = re.search(r'\nThis detachment has', body)
        add_ = f'\nFriendly {who} units have the following ability:\n{_EPI}'
        nb = (body[:mt.start()] + add_ + body[mt.start():]) if mt else body + add_
        d_['rule'] = nb + ('\n\nErrata\n\n' + parts[1] if len(parts) > 1 else ''); ndet += 1; changes.append(f'Destacamento {dn} / {rn}: + Enemy Position Identified')
# 6e) Necrons: Annihilation Legion / Cursed Legion: «Friendly NEKROSOR AMMENTAR models have Strategic Commander.»
for d_ in dets:
    if d_['name'] in ('Annihilation Legion', 'Cursed Legion') and 'NEKROSOR AMMENTAR models have Strategic Commander' not in d_['rule']:
        parts = d_['rule'].split('\n\nErrata\n\n'); body = parts[0].rstrip('\n'); mt = re.search(r'\nThis detachment has|\nKEYWORDS', body)
        add_ = '\nFriendly NEKROSOR AMMENTAR models have Strategic Commander.'
        nb = (body[:mt.start()] + add_ + body[mt.start():]) if mt else body + add_
        d_['rule'] = nb + ('\n\nErrata\n\n' + parts[1] if len(parts) > 1 else ''); ndet += 1; changes.append(f"Destacamento {d_['name']}: NEKROSOR AMMENTAR tiene Strategic Commander")
# 6f) Helhunt Lance · mejora Aspect of the Beast: pasa a un aura (WAR DOG repiten 1s para herir)
AOB_T = 'The bearer has the following ability: Aspect of the Beast (Aura): While a friendly WAR DOG unit is within 9" of this unit, that unit’s attacks can re-roll wound rolls of 1.'
for d_ in dets:
    if d_['name'] == 'Helhunt Lance':
        for e_ in d_['enhancements']:
            if e_['name'] == 'Aspect of the Beast' and e_['text'] != AOB_T:
                e_['text'] = AOB_T; e_['restriction'] = 'CHAOS KNIGHTS model only.'; ndet += 1; changes.append('Helhunt Lance: Aspect of the Beast -> aura WAR DOG re-roll 1s wound')
# 6d) Medusa's Wrath · Methodical Brutality: se elimina «+1 to wound rolls» a VEHICLE (log: «Remove the following»)
for d_ in dets:
    if d_['name'] in ("Medusa's Wrath", 'Medusas Wrath'):
        for st in d_.get('stratagems', []):
            if st['name'] == 'METHODICAL BRUTALITY' and 'SECONDARY EFFECT' in st.get('text', ''):
                st['text'] = re.sub(r'\nSECONDARY EFFECT:.*$', '', st['text'], flags=re.S); changes.append('Methodical Brutality: sin efecto secundario (VEHICLE +1 a herir)'); ndet += 1
for _f in ('engine/stratagems_11e.json', 'engine/data_stratagems_11e.json'):
    _p = os.path.join(ROOT, _f); _c = json.load(open(_p, encoding='utf8')); _ch = False
    for st in _c:
        if st.get('name', '').lower() == 'methodical brutality' and 'SECONDARY EFFECT' in (st.get('effect') or ''):
            st['effect'] = re.sub(r'\s*SECONDARY EFFECT:.*$', '', st['effect'], flags=re.S); _ch = True; changes.append(f'{_f}: Methodical Brutality sin efecto secundario')
    if _ch and not DRY: json.dump(_c, open(_p, 'w', encoding='utf8'), ensure_ascii=False, indent=0)
for _f in ('engine/stratagems_11e.json', 'engine/data_stratagems_11e.json'):   # catálogo que usa el motor: Parting the Veil 1 CP
    _p = os.path.join(ROOT, _f); _c = json.load(open(_p, encoding='utf8')); _ch = False
    for st in _c:
        if st.get('name', '').lower() == 'parting the veil' and st.get('detachment') == 'Devoted of Ynnead' and st.get('cp') != 1:
            st['cp'] = 1; _ch = True; changes.append(f'{_f}: Parting the Veil 2CP -> 1CP')
    if _ch and not DRY: json.dump(_c, open(_p, 'w', encoding='utf8'), ensure_ascii=False, indent=0)
if not DRY and ndet: json.dump(dets, open(DP, 'w', encoding='utf8'), ensure_ascii=False, indent=1)

# 7) Resto de cambios de texto (estratagemas, mejoras, reglas de ejército, FAQ de facción…) -> informe de pendientes
for k, (s_, t) in enumerate(blocks):
    if k in seen_k or k == 0 or not re.match(r'^(Replace with the following|Change to|Add new ability|Add the following|Replace the|Change first paragraph|Remove errata|Remove Errata|Remove this ability|Add \d|Add 1 to|Remove the following)', t): continue
    head = blocks[k - 1][1]
    if re.search(r'Keywords Section|Faction Abilities|Weapon Updates|Army Rules$', head) and t.startswith('Add the following') and 'Strategic Commander' in ' '.join(b[1] for b in blocks[k + 1:k + 3]): continue
    body = ' '.join(b[1] for b in blocks[k + 1:k + 4] if b[1] and not HDR.search(b[1]))[:140]
    if re.search(r'(Absolutist Principles|Fire Zone Purge) Detachment Rule', head) and 'Enemy Position Identified' in body: continue   # implementado (6c)
    if 'Methodical Brutality Stratagem' in head: continue   # implementado (6d)
    if head.strip() == 'The Deathwing, 1st bullet': continue   # implementado (armyrules: The Deathwing / The Ravenwing)
    if 'Change to Transport section' in (t + ' ' + body): continue   # implementado (5j)
    if 'Commissar Graves' in head and 'Abilities Section' in head: continue   # implementado (Vox-net 12" en OFF de armyrules)
    if 'ASSIGNED AGENTS' in head and 'Change first paragraph' in t: continue   # verificado: el motor permite varios destacamentos (muster); Strategic Commander/Tactical Leader de los datasheets ya aplicados
    if head.strip() == 'DOMINION' or 'Aspect of the Beast Enhancement' in head: continue   # Dominion ya correcto; Aspect of the Beast implementado (6f)
    if 'Primus, Cult Demagogue Ability' in head: continue   # implementado (5i)
    if 'Battle Focus Army Rule, Agile Manoeuvres, Star Engines' in head: continue   # implementado (Star Engines D6+1 en Normal move)
    if re.search(r"Parting the Veil Stratagem|^Starweaver|Lion El.Jonson, (Invulnerable Save|The Watchers)", head) or 'A Class of Their Own' in (t + ' ' + body) or ('Rush Them!' in t + ' ' + body) or ('Add 1 to Charge rolls made for Aberrants' in t + ' ' + body): continue   # ya implementados (commits anteriores de esta auditoría)
    if re.search(r'(Annihilation Protocol|Cold Fervour) Detachment Rule', head) and 'NEKROSOR AMMENTAR' in body: continue   # implementado (6e)
    pending.append(f"[{s_}] {fix(head)[:120]} :: {t[:40]} {body}")

if not DRY:
    open(os.path.join(ROOT, 'docs/AUDIT_V17_PENDING.md'), 'w', encoding='utf8').write('# Erratas v1.7 de texto aún NO implementadas en el motor\n\nGenerado por tools/errata_v17.py. Cada línea es un cambio del registro oficial (9-dic-2026) cuyo texto nuevo todavía no tiene implementación; el motor sigue con la regla anterior hasta que se implemente.\n\n' + '\n'.join('- ' + x for x in pending) + '\n')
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
