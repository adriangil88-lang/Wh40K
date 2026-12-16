#!/usr/bin/env python3
"""Extrae la geometría de los mapas de misión de Boarding Actions 11e (imágenes de Wahapedia) a engine/boarding_maps_11e.json.
Uso: python3 tools/extract_boarding_maps.py <carpeta con los .PNG>.  Paredes y hatchways se detectan sobre la rejilla de Zones (4"≈3.8");
objetivos, zonas especiales y regiones se anotan a mano en MANUAL (leídos de la propia imagen) en coordenadas de píxel."""
import sys, json, os, numpy as np
from PIL import Image
BW, BH = 27.7, 23.9          # tablero Boarding Actions (704x607 mm)
STD = dict(xL=0, xR=806, boards=[(0, 696), (696, 1392)])
FRM = dict(xL=48, xR=762, boards=[(8, 694), (694, 1381)])
SEP = dict(xL=48, xR=762, boards=[(5, 683), (700, 1383)])      # Power the Generators: dos niveles separados
CAL = {'DEATH_IN_THE_DARK': FRM, 'RAD_LEAK': FRM, 'POWER_THE_GENERATORS': SEP}
def load(f): return np.array(Image.open(f).convert('RGB')).astype(int)
def comps(mask, minn=40):
    from collections import deque
    H, W = mask.shape; seen = np.zeros_like(mask, bool); out = []
    for y0, x0 in zip(*np.nonzero(mask)):
        if seen[y0, x0]: continue
        q = deque([(y0, x0)]); seen[y0, x0] = True; pts = []
        while q:
            y, x = q.popleft(); pts.append((y, x))
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                yy, xx = y + dy, x + dx
                if 0 <= yy < H and 0 <= xx < W and mask[yy, xx] and not seen[yy, xx]: seen[yy, xx] = True; q.append((yy, xx))
        if len(pts) > minn:
            a = np.array(pts); out.append((a[:, 1].min(), a[:, 1].max(), a[:, 0].min(), a[:, 0].max(), len(pts)))
    return out
class Cal:
    def __init__(s, name, im):
        c = CAL.get(name, STD); s.c = c; s.W = c['xR'] - c['xL']; s.sx = BW / s.W
        s.m = 0.52 / BW * s.W
        s.xn = [c['xL'] + s.m + i * (s.W - 2 * s.m) / 7 for i in range(8)]
        s.yn = []; s.bd = []
        for (a, b) in c['boards']:
            m = 0.52 / BH * (b - a); s.bd.append((a, b)); s.yn.append([a + m + j * (b - a - 2 * m) / 6 for j in range(7)])
        s.sep = name == 'POWER_THE_GENERATORS'
    def X(s, x): return round((x - s.c['xL']) * s.sx, 2)
    def Y(s, y):
        for k, (a, b) in enumerate(s.bd):
            if y < b or k == len(s.bd) - 1:
                off = k * (BH + (4 if s.sep else 0)); return round((y - a) / (b - a) * BH + off, 2)
def extract(name, f):
    im = load(f); cal = Cal(name, im); D = im.sum(2) < 200
    r, g, b = im[..., 0], im[..., 1], im[..., 2]; R = (r > 100) & (r - g > 70) & (r - b > 60)
    cells = []
    for k, ys in enumerate(cal.yn):
        for j in range(6):
            for i in range(7):
                x0, x1, y0, y1 = cal.xn[i], cal.xn[i + 1], ys[j], ys[j + 1]; c = im[int(y0 + 8):int(y1 - 8), int(x0 + 8):int(x1 - 8)].reshape(-1, 3); rr, gg, bb = c[:, 0], c[:, 1], c[:, 2]
                red = ((rr - gg > 45) & (rr - bb > 40)).mean(); grn = ((gg - rr > 12) & (gg - bb > 5)).mean()
                kind = 'R' if red > .45 else 'G' if grn > .45 else None
                if kind: cells.append(dict(kind=kind, col=i, row=j + 6 * k, x1=cal.X(x0), x2=cal.X(x1), y1=cal.Y(y0), y2=cal.Y(y1)))
    Rc = R.copy()
    for cl in cells:
        if cl['kind'] == 'R':
            i, jj = cl['col'], cl['row']; k, j = (0, jj) if jj < 6 else (1, jj - 6); x0, x1, y0, y1 = cal.xn[i], cal.xn[i + 1], cal.yn[k][j], cal.yn[k][j + 1]; Rc[int(y0 - 4):int(y1 + 4), int(x0 - 4):int(x1 + 4)] = False
    bars = [bb for bb in comps(Rc) if min(bb[1] - bb[0], bb[3] - bb[2]) <= 14 and min(bb[1] - bb[0], bb[3] - bb[2]) >= 5 and max(bb[1] - bb[0], bb[3] - bb[2]) >= 25]
    # aristas de pared sobre la rejilla
    he, ve = [], []
    def dh(x0, x1, y): y = int(round(y)); return D[y - 3:y + 4, int(x0 + 14):int(x1 - 14)].any(0).mean()
    def dv(x, y0, y1): x = int(round(x)); return D[int(y0 + 14):int(y1 - 14), x - 3:x + 4].any(1).mean()
    for k, ys in enumerate(cal.yn):
        for j in range(7):
            for i in range(7):
                if dh(cal.xn[i], cal.xn[i + 1], ys[j]) > .8: he.append((i, k, j))
        for j in range(6):
            for i in range(8):
                if dv(cal.xn[i], ys[j], ys[j + 1]) > .8: ve.append((i, k, j))
    # hatches: asignar cada barra roja a la pared paralela más cercana
    hatches = []
    for (xa, xb, ya, yb, n) in bars:
        horiz = (xb - xa) > (yb - ya); cx, cy = (xa + xb) / 2, (ya + yb) / 2
        if horiz:
            best = None
            for (i, k, j) in he:
                yl = cal.yn[k][j]; xs0, xs1 = cal.xn[i], cal.xn[i + 1]
                if xs0 - 6 <= cx <= xs1 + 6 and abs(cy - yl) < 32 and (best is None or abs(cy - yl) < best[0]): best = (abs(cy - yl), yl)
            if best: hatches.append(dict(x1=cal.X(xa), x2=cal.X(xb), y1=cal.Y(best[1]), y2=cal.Y(best[1])))
        else:
            best = None
            for (i, k, j) in ve:
                xl = cal.xn[i]; y0, y1 = cal.yn[k][j], cal.yn[k][j + 1]
                if y0 - 6 <= cy <= y1 + 6 and abs(cx - xl) < 32 and (best is None or abs(cx - xl) < best[0]): best = (abs(cx - xl), xl)
            if best: hatches.append(dict(x1=cal.X(best[1]), x2=cal.X(best[1]), y1=cal.Y(ya), y2=cal.Y(yb)))
    # segmentos de pared (aristas contiguas) menos los huecos de hatch
    segs = []
    for (i, k, j) in he: segs.append([cal.X(cal.xn[i]), cal.Y(cal.yn[k][j]), cal.X(cal.xn[i + 1]), cal.Y(cal.yn[k][j])])
    for (i, k, j) in ve: segs.append([cal.X(cal.xn[i]), cal.Y(cal.yn[k][j]), cal.X(cal.xn[i]), cal.Y(cal.yn[k][j + 1])])
    def merge(S):
        H = {}; V = {}
        for x1, y1, x2, y2 in S:
            if abs(y1 - y2) < 1e-6: H.setdefault(round(y1, 2), []).append((min(x1, x2), max(x1, x2)))
            else: V.setdefault(round(x1, 2), []).append((min(y1, y2), max(y1, y2)))
        out = []
        for y, L in H.items():
            L.sort(); cur = list(L[0])
            for a, bb in L[1:]:
                if a <= cur[1] + .05: cur[1] = max(cur[1], bb)
                else: out.append([cur[0], y, cur[1], y]); cur = [a, bb]
            out.append([cur[0], y, cur[1], y])
        for x, L in V.items():
            L.sort(); cur = list(L[0])
            for a, bb in L[1:]:
                if a <= cur[1] + .05: cur[1] = max(cur[1], bb)
                else: out.append([x, cur[0], x, cur[1]]); cur = [a, bb]
            out.append([x, cur[0], x, cur[1]])
        return out
    walls = merge(segs); out = []
    for w in walls:
        x1, y1, x2, y2 = w; cuts = []
        for h in hatches:
            if abs(y1 - y2) < 1e-6 and abs(h['y1'] - h['y2']) < 1e-6 and abs(h['y1'] - y1) < .3 and h['x1'] >= x1 - .3 and h['x2'] <= x2 + .3: cuts.append((h['x1'], h['x2']))
            if abs(x1 - x2) < 1e-6 and abs(h['x1'] - h['x2']) < 1e-6 and abs(h['x1'] - x1) < .3 and h['y1'] >= y1 - .3 and h['y2'] <= y2 + .3: cuts.append((h['y1'], h['y2']))
        if not cuts: out.append(w); continue
        cuts.sort(); pos = x1 if abs(y1 - y2) < 1e-6 else y1; end = x2 if abs(y1 - y2) < 1e-6 else y2
        for a, bb in cuts:
            if a - pos > .2: out.append([pos, y1, a, y1] if abs(y1 - y2) < 1e-6 else [x1, pos, x1, a])
            pos = bb
        if end - pos > .2: out.append([pos, y1, end, y1] if abs(y1 - y2) < 1e-6 else [x1, pos, x1, end])
    hs = [dict(id='h%d' % (n + 1), open=False, **h) for n, h in enumerate(hatches)]
    H_in = (BH * 2 + (4 if cal.sep else 0))
    return dict(size=dict(w=BW, h=H_in), walls=out, hatchways=hs, zoneCells=cells)

# ---- Anotaciones leídas de las imágenes (coordenadas de píxel de la imagen) ----
# obj: (x,y,label,kind)  | cells extra: (col,row,role) | rects: nombre -> [(col0,row0,col1,row1)] en Zones | px: nombre -> [(x0,y0,x1,y1)] en píxeles
MANUAL = {
 'ACCESS_JUNCTION_PRIMUS': dict(obj=[(402,343),(70,692),(733,693),(402,1043)]),
 'DECK_SWEEPERS': dict(obj=[(402,182),(402,876),(402,1210)], cells=[(3,2,'underdog')]),
 'THE_PIPELINE': dict(obj=[(402,400,'A'),(180,510,'B'),(402,985,'A'),(623,874,'B')]),
 'POWER_STRUGGLE': dict(obj=[(237,347),(568,458),(568,1043),(237,930),(402,693)], links=[(0,1),(1,2),(2,3),(3,0)]),
 'DEATH_IN_THE_DARK': dict(obj=[(208,293),(598,295),(404,762),(402,1088)], areas={'Lighting Area 1': 'top', 'Lighting Area 2': 'bottom'}),
 'HULL_BREACH': dict(obj=[(403,180),(403,512),(402,875),(402,1208)], seeds={'Compartment 1': (675,181), 'Compartment 2': (330,770), 'Compartment 3': (675,1210), 'Compartment 4': (160,181), 'Compartment 5': (455,622), 'Compartment 6': (160,1210)}),
 'CONTROL_CENTRE': dict(obj=[(402,400,'A'),(402,1210,'B'),(182,876),(623,876)]),
 'THE_FURNACE': dict(obj=[(180,400),(623,401),(290,763),(512,1097)], cells=[(3,1,'furnaceControl'),(3,11,'furnaceControl')], rects={'Furnace': [(2,6,4,6),(1,7,5,8),(2,9,4,9)]}),
 'RAD_LEAK': dict(obj=[(302,78,'Critical'),(500,78,'Critical'),(402,760),(402,1090)], areas={'Sector A': 'q0', 'Sector B': 'q1', 'Sector C': 'q2', 'Sector D': 'q3'}),
 'VOID_THE_SHIP': dict(obj=[], cells=[(4,4,'patrol')], rects={'Inaccessible Area': [(0,0,2,1),(0,2,0,3),(0,4,1,5)]}, airlocks=[(335,181),(182,248),(222,625),(70,720)]),
 'PULL_THEIR_TEETH': dict(obj=[(402,182,'Loader'),(402,1210,'Loader'),(236,693,'Control Node')]),
 'STRONGROOMS': dict(obj=[(72,625),(182,989)], rects={'Strongroom 1': [(0,3,2,5)], 'Strongroom 2': [(2,7,3,7),(1,8,2,9)]}),
 'JAILBREAK': dict(obj=[], cells=[(3,0,'backup'),(2,2,'patrol'),(5,3,'guard'),(6,7,'backup'),(2,8,'patrol')], rects={'Prison Cells': [(4,1,5,2)]}, prison=(4,2)),
 'POWER_THE_GENERATORS': dict(obj=[(404,396,None,'terminal'),(307,288,None,'terminal'),(503,288,None,'terminal'),(503,880,None,'generator'),(206,986,None,'generator'),(404,1203,None,'generator')],
    px={'Access Zone A': [(553,127,650,235),(553,825,650,932)], 'Access Zone B': [(553,455,650,560),(553,1150,650,1255)], 'Access Zone C': [(355,235,455,340),(355,930,455,1040)], 'Access Zone D': [(157,127,255,235),(157,825,255,932)], 'Access Zone E': [(157,455,255,563),(157,1150,255,1255)]}),
 'CORRUPT_THE_MACHINE_SPIRIT': dict(obj=[(623,183),(292,513),(512,625),(292,875),(512,1208)]),
}
def post(name, base, im):
    cal = Cal(name, im); M = MANUAL.get(name, {}); out = dict(base)
    cells = base['zoneCells']; ex = [dict(kind=r, col=c, row=rw) for (c, rw, r) in M.get('cells', [])]
    # zonas de entrada: fusionar celdas contiguas del mismo tipo
    mset = set((c, rw) for (c, rw, r) in M.get('cells', []))
    allc = [(c['col'], c['row'], c['kind']) for c in cells if (c['col'], c['row']) not in mset] + [(c['col'], c['row'], c['kind']) for c in ex]
    seen = set(); zones = []
    def rect(cc, rw):
        k, j = (0, rw) if rw < 6 else (1, rw - 6); return cal.xn[cc], cal.xn[cc + 1], cal.yn[k][j], cal.yn[k][j + 1]
    for (c, r, kd) in allc:
        if (c, r) in seen: continue
        grp = [(c, r)]; seen.add((c, r)); q = [(c, r)]
        while q:
            a, b = q.pop()
            for da, db in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                n = (a + da, b + db)
                if n in seen or not any(x[0] == n[0] and x[1] == n[1] and x[2] == kd for x in allc): continue
                pass
                seen.add(n); grp.append(n); q.append(n)
        xs0 = min(rect(a, b)[0] for a, b in grp); xs1 = max(rect(a, b)[1] for a, b in grp); ys0 = min(rect(a, b)[2] for a, b in grp); ys1 = max(rect(a, b)[3] for a, b in grp)
        role = {'R': 'attacker', 'G': 'defender'}.get(kd, kd)
        zones.append(dict(role=role, x=cal.X(xs0), y=cal.Y(ys0), w=round(cal.X(xs1) - cal.X(xs0), 2), h=round(cal.Y(ys1) - cal.Y(ys0), 2)))
    out['entryZones'] = zones; del out['zoneCells']
    objs = []
    for n, o in enumerate(M.get('obj', [])):
        label = o[2] if len(o) > 2 else None; kind = o[3] if len(o) > 3 else None
        objs.append(dict(id='o%d' % (n + 1), x=cal.X(o[0]), y=cal.Y(o[1]), label=label, kind=kind))
    out['objectives'] = objs
    if 'links' in M: out['powerLinks'] = [[objs[a]['id'], objs[b]['id']] for a, b in M['links']]
    regs = {}
    for nm, L in M.get('rects', {}).items():
        regs[nm] = [dict(x1=cal.X(cal.xn[c0]), y1=cal.Y(rect(c0, r0)[2]), x2=cal.X(cal.xn[c1 + 1]), y2=cal.Y(rect(c1, r1)[3])) for (c0, r0, c1, r1) in L]
    for nm, L in M.get('px', {}).items(): regs[nm] = [dict(x1=cal.X(a), y1=cal.Y(b), x2=cal.X(c), y2=cal.Y(d)) for (a, b, c, d) in L]
    H = out['size']['h']
    for nm, k in M.get('areas', {}).items():
        if k == 'top': regs[nm] = [dict(x1=0, y1=0, x2=BW, y2=H / 2)]
        elif k == 'bottom': regs[nm] = [dict(x1=0, y1=H / 2, x2=BW, y2=H)]
        else: q = int(k[1]); regs[nm] = [dict(x1=0, y1=round(H * q / 4, 2), x2=BW, y2=round(H * (q + 1) / 4, 2))]
    out['regions'] = regs
    # airlocks: hatch más cercano a cada candado
    if 'airlocks' in M:
        ids = []
        for (px, py) in M['airlocks']:
            x, y = cal.X(px), cal.Y(py); best = min(out['hatchways'], key=lambda h: ((h['x1'] + h['x2']) / 2 - x) ** 2 + ((h['y1'] + h['y2']) / 2 - y) ** 2); ids.append(best['id'])
        out['airlocks'] = ids
    # compartimentos por inundación (paredes y hatchways como barreras)
    if 'seeds' in M:
        res = 0.5; gw = int(BW / res) + 1; gh = int(H / res) + 1; blocked = np.zeros((gh, gw), bool)
        def seg(x1, y1, x2, y2):
            n = int(max(abs(x2 - x1), abs(y2 - y1)) / 0.1) + 1
            for t in range(n + 1):
                x = x1 + (x2 - x1) * t / n; y = y1 + (y2 - y1) * t / n
                for dx in (-0.5, 0, 0.5):
                    for dy in (-0.5, 0, 0.5):
                        gx = int(round((x + dx) / res)); gy = int(round((y + dy) / res))
                        if 0 <= gx < gw and 0 <= gy < gh: blocked[gy, gx] = True
        for w in out['walls']: seg(*w)
        for h in out['hatchways']: seg(h['x1'], h['y1'], h['x2'], h['y2'])
        comp = {}
        for nm, (px, py) in M['seeds'].items():
            sx = int(round(cal.X(px) / res)); sy = int(round(cal.Y(py) / res)); st = [(sy, sx)]; vis = set(st)
            while st:
                y, x = st.pop()
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    yy, xx = y + dy, x + dx
                    if 0 <= yy < gh and 0 <= xx < gw and not blocked[yy, xx] and (yy, xx) not in vis: vis.add((yy, xx)); st.append((yy, xx))
            rows = {}
            for (y, x) in vis: rows.setdefault(y, []).append(x)
            rr = []
            for y, xs in sorted(rows.items()):
                xs.sort(); a = xs[0]; p = xs[0]
                for x in xs[1:] + [None]:
                    if x is None or x != p + 1: rr.append([round(y * res, 2), round(a * res, 2), round((p + 1) * res, 2)]); a = x
                    p = x if x is not None else p
            comp[nm] = dict(res=res, runs=rr, cells=len(vis))
        out['compartments'] = comp
    return out

if __name__ == '__main__':
    d = sys.argv[1]; res = {}
    for f in sorted(os.listdir(d)):
        if f.upper().endswith('.PNG') and f[:-4].isupper() and f[:-4] in MANUAL:
            n = f[:-4]; base = extract(n, os.path.join(d, f)); res[n] = post(n, base, load(os.path.join(d, f))); print(n, len(res[n]['walls']), 'paredes', len(res[n]['hatchways']), 'hatch', len(res[n]['entryZones']), 'zonas', len(res[n]['objectives']), 'objetivos')
    json.dump(res, open(os.path.join(os.path.dirname(__file__), '..', 'engine', 'boarding_maps_11e.json'), 'w'), separators=(',', ':'))
