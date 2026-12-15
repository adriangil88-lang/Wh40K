#!/usr/bin/env python3
"""Erratas v1.7 (9-dic-2026) de ESTRATAGEMAS y MEJORAS de destacamento (docs/sources/update_log_v1.7_2026-12-09.txt).
Idempotente. `--dry` solo informa. Escribe engine/stratagems_11e.json, engine/data_stratagems_11e.json y engine/detachments_raw.json."""
import json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); DRY = '--dry' in sys.argv
def fz(s): return re.sub(r'[^a-z0-9]', '', str(s).lower().replace('ô', 'o').replace('û', 'u').replace('â', 'a'))
# (detachment, nombre actual, {campos nuevos})  — textos literales del registro v1.7
S = [
 ('Kabalite Cartel', 'Double-Cross', dict(effect="When an enemy unit is making attacks, at the end of the Wound Rolls step, if those attacks target that KABAL or BLADES FOR HIRE unit and if your DRUKHARI unit is engaged with the attacking unit, your opponent does the following: Select one wound. End the attack sequence for that wound. Your DRUKHARI unit suffers a number of mortal wounds equal to that attack's D. Your opponent repeats these steps until there are no wounds to resolve, or until your DRUKHARI unit is destroyed (whichever happens first). When your DRUKHARI unit is destroyed, the attack sequence continues for any remaining attacks.")),
 ('Shamblerot Vectorium', 'Shambling Wall', dict(effect="When an enemy unit is making attacks, at the end of the Wound Rolls step, if those attacks target that DEATH GUARD unit and if your POXWALKERS unit is visible to the attacking unit, your opponent does the following: Select one wound. End the attack sequence for that wound. A number of models in your POXWALKERS unit equal to that attack's D are destroyed. Your opponent repeats these steps until there are no wounds to resolve, or until your POXWALKERS unit is destroyed (whichever happens first). When your POXWALKERS unit is destroyed, the attack sequence continues for any remaining attacks.")),
 ('Runt Swarm', 'Grot Shields', dict(effect="When an enemy unit is making attacks, at the end of the Hit Rolls step, if those attacks target that ORKS INFANTRY unit, your opponent does the following: Select one hit. End the attack sequence for that hit. Your GRETCHIN unit suffers one mortal wound. Your opponent repeats these steps until there are no hits to resolve, or until your GRETCHIN unit is destroyed (whichever happens first). When your GRETCHIN unit is destroyed, the attack sequence continues for any remaining hits.")),
 ('Lions of the Emperor', 'Unleash The Lions', dict(effect="One model remains in your unit (that model must be a CHARACTER model if your unit is an attached unit), and the remaining models in your unit are split into separate new units, each containing one model. These units (including your original unit) each have a starting strength of 1. Any ‘once per battle’ abilities your original unit has already used cannot be used again by the new units.\nThe new units do not have any of the persisting effects of your original unit (e.g. if your unit was selected as an enemy Blade Champion’s mark, only your original unit is that unit's mark). Models from your original unit that had lost any wounds do not regain any lost wounds, models with enhancements still have those enhancements, and if one of those models was your WARLORD, that model is still your WARLORD.")),
 ('Helhunt Lance', 'Flush The Quarry', dict(target='One TITANIC CHAOS KNIGHTS unit from your army and up to three friendly WAR DOG units within 9" of that TITANIC CHAOS KNIGHTS unit.', effect='Your WAR DOG units have MOBILE.')),
 ('Helhunt Lance', 'Merciless Fusillade', dict(effect='Select one enemy unit that is an eligible target for each of those CHAOS KNIGHTS units. Until the end of the phase, each time one of those CHAOS KNIGHTS units is selected to shoot or fight, attacks that target that enemy unit have [SUSTAINED HITS 1].')),
 ('Lords of Dread', 'Claimed For The Dark Gods', dict(when='End of your Movement phase.')),
 ('Exhibition of Slaughter', 'Acrobatic Display', dict(name='Archdisruptor Darts', cp=1, when='Your Charge phase, when a friendly WYCH CULT unit ends a charge move.', target='That WYCH CULT unit.', effect='Select one enemy MONSTER/VEHICLE unit engaged with your unit and roll six D6: For each 4+, that enemy unit suffers 1 mortal wound.')),
 ('Tools of Torment', 'Salting The Wound', dict(name='Sacrificial Sloughskin', cp=1, when='Your opponent’s Shooting phase or the Fight phase, when an enemy unit targets a friendly HAEMONCULUS COVENS unit.', target='That HAEMONCULUS COVENS unit.', effect='Attacks that target your unit have -1 AP until that enemy unit has attacked.')),
 ('Tools of Torment', 'Urgent Metamorphosis', dict(effect='That move does not prevent your unit from being eligible to shoot and eligible to declare a charge.')),
 ('Host of Ascension', 'Primed And Readied', dict(cp=1, when='Your Shooting phase or the Fight phase, when a friendly GENESTEALER CULTS unit is selected to attack.', target='That GENESTEALER CULTS unit.', effect='Your unit’s attacks have +1 S.')),
 ('Outlander Claw', 'Close-Range Shoot-Out', dict(when='Your Shooting phase, when a friendly GENESTEALER CULTS MOUNTED/VEHICLE unit is selected to shoot.', target='That GENESTEALER CULTS MOUNTED/VEHICLE unit.', effect='Your unit’s ranged attacks that target an enemy unit within 18" have: [LETHAL HITS] and [SUSTAINED HITS 1].')),
 ('Deceptors', 'Scrambled Coordinates', dict(when="Start of your opponent's Movement phase.")),
 ('Fellhammer Siege-Host', 'Siegecraft', dict(effect='Until the end of the phase, each time an enemy unit selects your unit as a target of a charge, subtract 1 from the Charge roll (this is not cumulative with any other negative modifiers to that Charge roll).')),
 ('Hearthfyre Arsenal', 'First Concern', dict(when='Your Shooting phase, when a friendly BRÔKHYR/IRONKIN STEELJACKS unit has shot.', target='That BRÔKHYR/IRONKIN STEELJACKS unit.', effect='If your unit is unengaged, your unit can make a normal move of up to 5", and must end that move within range of an objective. Your unit is not eligible to declare a charge or embark within a TRANSPORT until the end of the turn.')),
 ('Hearthfyre Arsenal', 'Unwavering Accuracy', dict(cp=1, when='Your Shooting phase, when a friendly BRÔKHYR/IRONKIN STEELJACKS unit is selected to shoot.', target='That BRÔKHYR/IRONKIN STEELJACKS unit.', effect='Your unit’s attacks can ignore modifiers to BS and hit rolls and, if you spend 1YP, to wound rolls.')),
 ('Persecution Prospect', 'Dispersed Formation', dict(when='Your Shooting phase, when a friendly LEAGUES OF VOTANN unit has shot.', target='That LEAGUES OF VOTANN unit.', effect='Those attacks do not prevent your unit from being eligible to start an action.')),
 ('Wreckas', 'Grab It', dict(effect='Your unit can make a normal move of up to 6", and must end that move within range of an objective. Your unit is not eligible to declare a charge or embark within a Transport until the end of the turn.')),
 ('Auxiliary Cadre', 'Alien Expertise', dict(when='Your Movement phase, when a friendly KROOT/VESPID STINGWINGS unit ends an advance move.')),
 ('Auxiliary Cadre', 'Experimental Modifications', dict(effect='Your unit’s attacks have +1 AP and S.')),
 ('Kauyon', 'Photon Grenades', dict(effect='That enemy unit must immediately take a Battle-shock test, and until the end of the phase, subtract 1 from Charge rolls made for that enemy unit.')),
 ('Crusher Stampede', 'Massive Impact', dict(name='Subdermal Cysts', cp=2, when='Your opponent’s Shooting phase or the Fight phase, when an enemy unit targets a friendly TYRANIDS MONSTER unit.', target='That TYRANIDS MONSTER unit.', effect='Attacks that target your unit have -1 D until that enemy unit has attacked.')),
 ('Crusher Stampede', 'Untrammelled Ferocity', dict(when='Your Movement/Charge phase, when a friendly TYRANIDS MONSTER unit is selected to move or declares a charge.', target='That TYRANIDS MONSTER unit.', effect='Your unit has MOBILE.')),
]
# (detachment, nombre actual, {name?, restriction, text, upgrade?})
E = [
 ('Saga of the Beastslayer', 'Wolf-Touched', dict(restriction='ADEPTUS ASTARTES INFANTRY model only.', text='This model has:\n• WULFEN.\n• +2" M.')),
 ('Combined Arms', 'Drill Commander', dict(restriction='OFFICER model only.', text='Add 1 to the number of Orders this OFFICER can issue and this OFFICER can issue Orders to: REGIMENT units. SQUADRON units. TITANIC units.')),
 ('Traitoris Lance', 'Malevolent Heraldry', dict(restriction='CHAOS KNIGHTS model only.', text='While an enemy unit is within 9" of this unit, that enemy unit has -1 Ld.')),
 ('Exhibition of Slaughter', 'Periapt of Torments', dict(name='Prelude Performer', restriction='SUCCUBUS model only.', text='This unit has Scouts 8".')),
 ('Realspace Raiders', 'Labyrinthine Cunning', dict(restriction='ARCHON model only.', text='This unit’s ranged attacks have [ASSAULT]. When this unit is selected to make an advance/fall-back move, that advance/fall-back move does not prevent this unit from being: Eligible to shoot. Eligible to declare a charge. Eligible to start an action.')),
 ('Purestrain Broodswarm', 'Talons of the Sire', dict(restriction='PATRIARCH model only.', text='This unit’s attacks can: Re-roll hit rolls of 1. Re-roll wound rolls of 1.')),
 ('Deceptors', 'Soul Link', dict(restriction='Heretic Astartes Infantry model only.', text='(Once per battle, per army) At the start of the first battle round, you can use this ability. If you do, select one other friendly Heretic Astartes Character model: that model is soul-linked until the end of the battle. When this model is destroyed, if a friendly soul-linked model is on the battlefield, at the end of the phase, set this model back up on the battlefield as close as possible to where it was destroyed, unengaged, with 3 wounds remaining, and that friendly model is no longer soul-linked.')),
 ('Hearthfyre Arsenal', 'Graviton Vault', dict(restriction='LEAGUES OF VOTANN model only.', text='In any phase, when this unit has attacked, you can select one enemy unit hit by those attacks. That enemy unit is suppressed until the start of your next Command phase: While a unit is suppressed, that unit has -1 to hit rolls.')),
 ('Hearthfyre Arsenal', 'Mantle of Elders', dict(restriction='IRON-MASTER/MEMNYR STRATEGIST model only.', text='This unit’s ranged attacks have [IGNORES COVER].')),
 ('Persecution Prospect', 'Surgical Saboteur', dict(restriction='LEAGUES OF VOTANN model only.', text='In your Shooting phase, after the bearer’s unit has shot, select one enemy unit hit by those attacks. That enemy unit is assailed.')),
 ('Persecution Prospect', 'Writ of Acquisition', dict(restriction='LEAGUES OF VOTANN model only.', text='While your army is in Hostile Acquisition, this unit’s ranged attacks have [ASSAULT].')),
 ('Crusher Stampede', 'Enraged Reserves', dict(restriction='TYRANIDS MONSTER model only.', text='If the bearer is destroyed by a melee attack, if it has not fought this phase, roll one D6: on a 2+, do not remove it from play. It can fight after the attacking model’s unit has finished making its attacks, and is then removed from play.')),
 ('Crusher Stampede', 'Null Nodules', dict(name='Enhanced Senses', upgrade=True, restriction='CARNIFEXES unit only.', text='This unit has +1 BS.')),
]
changes = []
def load(p): return json.load(open(os.path.join(ROOT, 'engine', p), encoding='utf8'))
def save(p, d, ind):
    if not DRY: json.dump(d, open(os.path.join(ROOT, 'engine', p), 'w', encoding='utf8'), ensure_ascii=False, indent=ind)
def case_like(old, new): return new.upper() if old.isupper() else (' '.join(w.capitalize() if i == 0 or w.lower() not in ('the', 'of', 'and', 'for') else w.lower() for i, w in enumerate(new.split())) if old.istitle() or old[:1].isupper() and not old.isupper() else new)
for fn in ('stratagems_11e.json', 'data_stratagems_11e.json'):
    d = load(fn); ch = 0
    for det, name, f in S:
        for s in d:
            if fz(s.get('detachment')) == fz(det) and fz(s.get('name')) == fz(name) or (f.get('name') and fz(s.get('detachment')) == fz(det) and fz(s.get('name')) == fz(f['name'])):
                for k, v in f.items():
                    nv = case_like(s['name'], v) if k == 'name' else v
                    if k == 'effect' and 'RESTRICTION:' in str(s.get('effect', '')) and 'RESTRICTION:' not in v: nv = v + ' ' + 'RESTRICTION:' + s['effect'].split('RESTRICTION:', 1)[1]
                    if s.get(k) != nv: s[k] = nv; ch += 1
                break
    if ch: changes.append(f'{fn}: {ch} campos'); save(fn, d, 0)
raw = load('detachments_raw.json'); ch = 0
for det, name, f in S:
    for x in raw:
        if fz(x['name']) != fz(det): continue
        for s in x.get('stratagems', []):
            if fz(s['name']) in (fz(name), fz(f.get('name', ''))):
                m = dict(re.findall(r'^(WHEN|TARGET|EFFECT|RESTRICTIONS?): (.*)$', s['text'], re.M))
                w = f.get('when', m.get('WHEN', '')); t = f.get('target', m.get('TARGET', '')); e = f.get('effect', m.get('EFFECT', ''))
                nt = f'WHEN: {w}\nTARGET: {t}\nEFFECT: {e}'
                if s['text'].strip() != nt.strip() and not (f.get('effect') is None and f.get('when') is None and f.get('target') is None): s['text'] = nt; ch += 1
                if 'name' in f and s['name'] != f['name'].upper(): s['name'] = f['name'].upper(); ch += 1
                if 'cp' in f and s.get('cp') != f"{f['cp']}CP": s['cp'] = f"{f['cp']}CP"; ch += 1
for det, name, f in E:
    for x in raw:
        if fz(x['name']) != fz(det): continue
        for e in x.get('enhancements', []):
            if fz(e['name']) in (fz(name), fz(f.get('name', ''))):
                oldn = e['name']
                for k, v in f.items():
                    if e.get(k) != v: e[k] = v; ch += 1
                if f.get('name') and e['name'] != f['name']: e['name'] = f['name']
                # enh_raw coherente
                lines = x['enh_raw'].split('\n'); nl = []; i = 0; done = False
                while i < len(lines):
                    if re.match(r'^' + re.escape(oldn) + r' \d+ pts', lines[i]) or re.match(r'^' + re.escape(e['name']) + r'.* \d+ pts', lines[i]):
                        nl.append(f"{e['name']}{' (Upgrade)' if e.get('upgrade') else ''} {e['pts']} pts"); nl.append(f"{e['restriction']} {e['text']}".replace('\n', ' ')); i += 2; done = True; continue
                    nl.append(lines[i]); i += 1
                x['enh_raw'] = '\n'.join(nl)
# Textos de reglas de destacamento (campo «rule») literales del registro v1.7: (destacamento, texto antiguo, texto nuevo)
R = [
 ('Shadow Legion', "SHADOW LEGION TZEENTCH units only. This unit has Stealth. Each time a melee attack targets this unit, subtract 1 from the Hit roll.", "SHADOW LEGION TZEENTCH units only. In your opponent's Shooting phase, when an enemy unit is selected to shoot, friendly SHADOW LEGION TZEENTCH units more than 12\" from that enemy unit have Stealth until that unit has shot. Melee attacks that target this unit have -1 to hit rolls."),
 ('Shadowmark Talon', "Friendly ADEPTUS ASTARTES units have Stealth.", "In your opponent's Shooting phase, when an enemy unit is selected to shoot, friendly ADEPTUS ASTARTES units more than 12\" from that enemy unit have Stealth until that unit has shot."),
 ('Devoted of Ynnead', "That unit can make a normal move of up to D6+1.", "That unit can make a normal move of up to 7\u201d."),
 ('Hexwarp Thrallband', "If such a model is wholly within your army\u2019s Flow of Magic, each time it makes a Psychic Attack, add 1 to the Wound roll instead.", "If a THOUSAND SONS model (excluding VEHICLE models) is wholly within your army\u2019s Flow of Magic, each time it makes a Psychic Attack, add 1 to the Wound roll instead."),
]
for det, old, new in R:
    for x in raw:
        if fz(x['name']) != fz(det): continue
        for k in ('rule', 'enh_raw'):
            if isinstance(x.get(k), str) and old in x[k]: x[k] = x[k].replace(old, new); ch += 1
# Restricciones de Capítulo añadidas en v1.7 (suplementos Iron Hands, Raven Guard, Space Wolves, Ultramarines)
for det, chap in (('Medusas Wrath', 'Iron Hands'), ('Shadowmark Talon', 'Raven Guard'), ('Saga of the Hunter', 'Space Wolves'), ('Saga of the Beastslayer', 'Space Wolves'), ('Blade of Ultramar', 'Ultramarines')):
    for x in raw:
        if fz(x['name']) == fz(det) and isinstance(x.get('rule'), str) and 'cannot include any' not in x['rule'].lower():
            x['rule'] = x['rule'].rstrip() + "\n\nRestrictions: Your army can include %s units, but it cannot include any Adeptus Astartes units drawn from any other Chapter." % chap; ch += 1
if ch: changes.append(f'detachments_raw.json: {ch} campos'); save('detachments_raw.json', raw, 1)
print(f'{len(changes)} ficheros con cambios'); [print('  ' + c) for c in changes]
