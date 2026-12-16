#!/usr/bin/env python3
"""Extrae de las páginas de facción de Wahapedia 11e (sección «Boarding Actions») los Detachments de Boarding Actions
a engine/boarding_detachments_11e.json. Uso: python3 tools/extract_boarding_detachments.py <carpeta_html> (ficheros <faccion>.html)."""
import re, html, glob, os, json, sys
src = sys.argv[1] if len(sys.argv) > 1 else '/tmp/ba_fac'
def clean(seg):
    seg = re.sub(r'<script.*?</script>|<style.*?</style>', '', seg, flags=re.S)
    seg = re.sub(r'</?(div|p|br|li|ul|ol|tr|table|h[1-6]|tbody|thead|section)[^>]*>', '\n', seg)
    seg = re.sub(r'<[^>]+>', '', seg); seg = html.unescape(seg)
    seg = re.sub(r'[ \t\xa0]+', ' ', seg); return [l.strip() for l in re.sub(r'\n\s*\n+', '\n', seg).strip().split('\n') if l.strip()]
SECS = ['Mustering a Boarding Patrol', 'Forming Boarding Squads', 'Rules Adaptations', 'Army Rule', 'Detachment Rule', 'Enhancements', 'Stratagems']
out = []
for f in sorted(glob.glob(src + '/*.html')):
    fac = os.path.basename(f)[:-5]
    if fac in ('idx', 't'): continue
    s = open(f, encoding='utf8', errors='ignore').read(); i = s.find('id="Boarding-Actions"')
    if i < 0: continue
    m = re.search(r'<h2[^>]*class="outline_header"', s[i + 100:]); j = i + 100 + m.start() if m else len(s)
    seg = s[i:j]; hs = list(re.finditer(r'<h3[^>]*id="([^"]+)"[^>]*class="outline_header"[^>]*>(.*?)</h3>', seg, flags=re.S))
    for k, h in enumerate(hs):
        name = clean(h.group(2))[0] if clean(h.group(2)) else h.group(1)
        body = clean(seg[h.end(): hs[k + 1].start() if k + 1 < len(hs) else len(seg)])
        d = {'faction': fac, 'name': name, 'intro': '', 'sections': {}}; cur = None
        for l in body:
            if l.startswith('This datasheet does not meet'): break
            if l in SECS:
                if l in d['sections']: break
                cur = l; d['sections'][cur] = []; continue
            if cur is None: d['intro'] += (' ' if d['intro'] else '') + l
            else: d['sections'][cur].append(l)
        # enhancements: nombre, flavor, texto
        ens = []; L = d['sections'].get('Enhancements', [])
        # cada mejora: [nombre, sabor, texto...]; el nombre es una línea corta sin punto final seguida de ≥2 líneas
        idx = [n for n, l in enumerate(L) if len(l) < 60 and not l.endswith('.') and n + 2 < len(L) + 0]
        n = 0
        while n < len(L):
            if n + 2 < len(L) + 1 and len(L[n]) < 60 and not L[n].endswith('.') and n + 1 < len(L):
                e = {'name': L[n], 'flavor': L[n + 1] if n + 1 < len(L) else '', 'text': ''}; n += 2; t = []
                while n < len(L) and not (len(L[n]) < 60 and not L[n].endswith('.') and n + 1 < len(L) and n + 2 <= len(L) and not L[n].endswith(':')): t.append(L[n]); n += 1
                e['text'] = ' '.join(t); ens.append(e)
            else: n += 1
        d['enhancements'] = ens
        st = []; L = d['sections'].get('Stratagems', []); n = 0
        while n < len(L):
            if n + 2 < len(L) and re.fullmatch(r'\d+CP', L[n + 1]) and 'Stratagem' in L[n + 2]:
                x = {'name': L[n], 'cp': int(L[n + 1][:-2]), 'type': L[n + 2].split('–')[-1].strip(), 'flavor': '', 'when': '', 'target': '', 'effect': '', 'restrictions': ''}; n += 3; cur = 'flavor'
                while n < len(L) and not (n + 2 < len(L) and re.fullmatch(r'\d+CP', L[n + 1]) and 'Stratagem' in L[n + 2]):
                    mm = re.match(r'(WHEN|TARGET|EFFECT|RESTRICTIONS):\s*(.*)', L[n])
                    if mm: cur = mm.group(1).lower(); x[cur] += mm.group(2)
                    else: x[cur] += (' ' if x[cur] else '') + L[n]
                    n += 1
                st.append(x)
            else: n += 1
        d['stratagems'] = st; d['sections'].pop('Enhancements', None); d['sections'].pop('Stratagems', None); out.append(d)
dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'engine', 'boarding_detachments_11e.json')
json.dump(out, open(dst, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(len(out), 'detachments;', sum(len(d['stratagems']) for d in out), 'estratagemas;', sum(len(d['enhancements']) for d in out), 'mejoras')
