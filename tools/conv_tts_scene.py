#!/usr/bin/env python3
"""Convierte un guardado de TTS (json) + assets descargados (raw/<md5(url)[:16]>) en una escena
   compacta: scene.json + geo.bin + tex/*.png.  Espacio: Unity (izq.), mallas OBJ con x negada (TTS).
   uso: conv.py <mapdir> <json_id>"""
import json, os, sys, hashlib, struct, math, io
import numpy as np
from PIL import Image
import UnityPy
from UnityPy.helpers.MeshHelper import MeshHandler
Image.MAX_IMAGE_PIXELS = None
mapdir, jid = sys.argv[1], sys.argv[2]
RAW = os.path.join(mapdir, 'raw'); OUT = os.path.join(mapdir, 'conv'); os.makedirs(OUT + '/tex', exist_ok=True)
save = json.load(open('/tmp/f7ab/%s.json' % jid))


def rp(url):
    return os.path.join(RAW, hashlib.md5((url + "\n").encode()).hexdigest()[:16]) if url else None


def euler(rx, ry, rz):
    a, b, c = map(math.radians, (rx, ry, rz))
    Rx = np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]])
    Ry = np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]])
    Rz = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]])
    return Ry @ Rx @ Rz  # orden Unity: Z, X, Y


def trs(p, R, s):
    M = np.eye(4); M[:3, :3] = R @ np.diag(s); M[:3, 3] = p; return M


def comp_(v, names):
    return [getattr(v, n) if hasattr(v, n) else getattr(v, n.upper()) for n in names]


def quat(q):
    x, y, z, w = comp_(q, 'xyzw')
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def arr(a, n):
    a = np.asarray(a, np.float32)
    if a.ndim == 1: a = a.reshape(-1, n if a.size % n == 0 else 4)
    return a[:, :n].copy() if a.shape[1] >= n else np.pad(a, ((0, 0), (0, n - a.shape[1])))


GEO = []          # (pos, nrm, uv, idx) por malla
geo_n = [0]
MESH = {}         # clave -> id
TEX = {}          # clave -> nombre de archivo
tex_maxdim = [0]


def add_geo(key, pos, nrm, uv, idx):
    if key in MESH: return MESH[key]
    GEO.append((np.asarray(pos, np.float32), None if nrm is None else np.asarray(nrm, np.float32),
                None if uv is None else np.asarray(uv, np.float32), np.asarray(idx, np.uint32)))
    MESH[key] = len(GEO) - 1; return MESH[key]


def save_tex(key, img):
    if key in TEX: return TEX[key]
    n = 't%04d.png' % len(TEX)
    img = img.convert('RGBA') if 'A' in img.getbands() or img.mode in ('P', 'LA') else img.convert('RGB')
    if img.mode == 'RGBA' and img.getchannel('A').getextrema()[0] == 255: img = img.convert('RGB')
    img.save(OUT + '/tex/' + n, optimize=False, compress_level=3); TEX[key] = n; return n


def load_img(url):
    p = rp(url)
    if not p or not os.path.exists(p): return None
    try: return Image.open(p)
    except Exception: return None


# ---------- OBJ (TTS: x negada) ----------
OBJC = {}
def load_obj(url):
    if url in OBJC: return OBJC[url]
    p = rp(url); r = None
    if p and os.path.exists(p):
        try:
            V, VT, VN, F = [], [], [], []
            for ln in open(p, 'r', errors='ignore'):
                if '\x00' in ln: break   # algunos OBJ del mod llevan basura binaria al final
                if ln[:2] == 'v ': V.append(tuple(map(float, ln.split()[1:4])))
                elif ln[:3] == 'vt ': VT.append(tuple(map(float, ln.split()[1:3])))
                elif ln[:3] == 'vn ': VN.append(tuple(map(float, ln.split()[1:4])))
                elif ln[:2] == 'f ':
                    F.append([tuple((int(x) if x else 0) for x in (t.split('/') + ['', ''])[:3]) for t in ln.split()[1:]])
            if V and F:
                mp = {}; pos = []; nrm = []; uv = []; idx = []
                def vid(t):
                    if t in mp: return mp[t]
                    vi, ti, ni = t
                    pv = V[vi - 1 if vi > 0 else vi]; pos.append((-pv[0], pv[1], pv[2]))
                    uv.append(VT[ti - 1 if ti > 0 else ti] if VT and ti else (0, 0))
                    nrm.append((-VN[ni - 1 if ni > 0 else ni][0],) + tuple(VN[ni - 1 if ni > 0 else ni][1:]) if VN and ni else (0, 1, 0))
                    mp[t] = len(pos) - 1; return mp[t]
                for f in F:
                    ids = [vid(t) for t in f]
                    for k in range(1, len(ids) - 1): idx += [ids[0], ids[k + 1], ids[k]]  # x negada => invierte giro
                r = add_geo('obj:' + url, pos, nrm, uv, idx)
        except Exception as e:
            print('obj err', url[-20:], e)
    OBJC[url] = r; return r


# ---------- assetbundles ----------
ABC = {}
def load_bundle(url, url2=''):
    """devuelve lista de partes [(mesh_id, tex_name|None, M4 (relativa a la raiz), color)]"""
    if url in ABC: return ABC[url]
    parts = []
    p = rp(url); p2 = rp(url2) if url2 else None
    if p and os.path.exists(p) and open(p, 'rb').read(7) == b'UnityFS':
        try:
            env = UnityPy.load(p, p2) if p2 and os.path.exists(p2) and open(p2, 'rb').read(7) == b'UnityFS' else UnityPy.load(p)
            objs = {}
            for o in env.objects: objs.setdefault(o.path_id, o)
            tr = {}; go_tr = {}
            for pid, o in objs.items():
                if o.type.name == 'Transform':
                    t = o.read(); tr[pid] = t; go_tr[t.m_GameObject.path_id] = pid
            def world(pid):
                t = tr[pid]
                M = trs(comp_(t.m_LocalPosition, 'xyz'), quat(t.m_LocalRotation),
                        comp_(t.m_LocalScale, 'xyz'))
                f = t.m_Father.path_id
                return (world(f) @ M) if f and f in tr else M
            # componentes por GameObject
            comp = {}
            for pid, o in objs.items():
                if o.type.name in ('MeshFilter', 'MeshRenderer', 'SkinnedMeshRenderer'):
                    c = o.read(); comp.setdefault(c.m_GameObject.path_id, {})[o.type.name] = c
            for gid, cs in comp.items():
                if gid not in go_tr: continue
                mf = cs.get('MeshFilter'); mr = cs.get('MeshRenderer') or cs.get('SkinnedMeshRenderer')
                if not mf or not mr: continue
                mo = objs.get(mf.m_Mesh.path_id)
                if not mo: continue
                mesh = mo.read(); h = MeshHandler(mesh); h.process()
                if not len(h.m_Vertices): continue
                V = arr(h.m_Vertices, 3)
                N = arr(h.m_Normals, 3) if h.m_Normals is not None and len(h.m_Normals) else None
                UV = arr(h.m_UV0, 2) if h.m_UV0 is not None and len(h.m_UV0) else None
                if N is not None and len(N) != len(V): N = None
                if UV is not None and len(UV) != len(V): UV = None
                M = world(go_tr[gid])
                for si, tris in enumerate(h.get_triangles()):
                    if not len(tris): continue
                    idx = np.array(tris, np.uint32).reshape(-1)
                    mid = add_geo('ab:%s:%d:%d' % (url, mf.m_Mesh.path_id, si), V, N, UV, idx)
                    tex = None; col = [1, 1, 1]; flags = {}
                    mats = mr.m_Materials
                    if mats:
                        mm = objs.get(mats[min(si, len(mats) - 1)].path_id)
                        if mm:
                            mat = mm.read(); props = mat.m_SavedProperties
                            te = props.m_TexEnvs; te = te.items() if hasattr(te, 'items') else te
                            for k, v in te:
                                k = str(k)
                                if any(x in k for x in ('_MainTex', '_BaseMap', '_Albedo')) and v.m_Texture.path_id in objs:
                                    t2 = objs[v.m_Texture.path_id].read()
                                    tex = save_tex('abtex:%s:%d' % (url, v.m_Texture.path_id), t2.image)
                                    break
                            cs2 = props.m_Colors; cs2 = cs2.items() if hasattr(cs2, 'items') else cs2
                            for k, v in cs2:
                                if any(x in str(k) for x in ('_Color', '_BaseColor')): col = [v.r, v.g, v.b]; flags['a'] = v.a
                            fl = props.m_Floats; fl = fl.items() if hasattr(fl, 'items') else fl
                            for k, v in fl:
                                if str(k).endswith('_Mode') or 'name=\'_Mode\'' in str(k): flags['mode'] = v   # Standard: 0 opaco, 1 recorte, 2 fundido, 3 transparente
                                elif str(k).endswith('_Cutoff') or 'name=\'_Cutoff\'' in str(k): flags['cut'] = v
                            flags['sh'] = getattr(getattr(mat, 'm_Shader', None), 'path_id', 0) and 1 or 0
                            flags['name'] = mat.m_Name
                    parts.append((mid, tex, M, col, flags))
        except Exception as e:
            print('bundle err', url[-24:], e)
    ABC[url] = parts; return parts


def tile_geo(kind):
    # caja/plano 2x2 centrado, uv 0..1 en la cara superior
    if 'tile' in MESH and kind == 'tile': return MESH['tile']
    pos = [(-1, 0, -1), (1, 0, -1), (1, 0, 1), (-1, 0, 1)]
    nrm = [(0, 1, 0)] * 4; uv = [(0, 1), (1, 1), (1, 0), (0, 0)]
    return add_geo('tile', pos, nrm, uv, [0, 2, 1, 0, 3, 2])


inst = []; skipped = {}
for o in save['ObjectStates']:
    nm = o.get('Name'); t = o.get('Transform') or {}
    if not t: continue
    P = [t['posX'], t['posY'], t['posZ']]; S = [t['scaleX'], t['scaleY'], t['scaleZ']]
    M = trs(P, euler(t['rotX'], t['rotY'], t['rotZ']), S)
    c = o.get('ColorDiffuse') or {'r': 1, 'g': 1, 'b': 1}; col = [c.get('r', 1), c.get('g', 1), c.get('b', 1)]
    if nm == 'Custom_Model':
        cm = o['CustomMesh']; mid = load_obj(cm.get('MeshURL'))
        if mid is None: skipped['model'] = skipped.get('model', 0) + 1; continue
        img = load_img(cm.get('DiffuseURL')); tex = save_tex('d:' + cm['DiffuseURL'], img) if img else None
        nimg = load_img(cm.get('NormalURL')); ntex = save_tex('n:' + cm['NormalURL'], nimg) if nimg else None
        inst.append({'m': mid, 't': tex, 'n': ntex, 'c': col, 'M': M.T.reshape(-1).round(5).tolist(), 'k': 'm', 'nick': o.get('Nickname', '')})
    elif nm in ('Custom_Assetbundle',):
        ca = o['CustomAssetbundle']; parts = load_bundle(ca.get('AssetbundleURL'), ca.get('AssetbundleSecondaryURL'))
        if not parts: skipped['ab'] = skipped.get('ab', 0) + 1; continue
        for mid, tex, PM, pc, fl in parts:
            Mw = M @ PM
            inst.append({'m': mid, 't': tex, 'c': [col[0] * pc[0], col[1] * pc[1], col[2] * pc[2]], 'M': Mw.T.reshape(-1).round(5).tolist(), 'k': 'a', 'f': fl, 'nick': o.get('Nickname', '')})
    elif nm == 'Custom_Token':   # ficha de TTS: imagen recortada por su alfa, plana (grosor 0.1); lado mayor = 2 uds x ImageScalar (estimado)
        ci = o.get('CustomImage') or {}; img = load_img(ci.get('ImageURL'))
        if img is None: skipped['token'] = skipped.get('token', 0) + 1; continue
        w, h = img.size; a = max(w, h); hw, hh = w / a * ci.get('ImageScalar', 1.0), h / a * ci.get('ImageScalar', 1.0)
        key = 'tok:%.4f:%.4f' % (hw, hh)
        mid = add_geo(key, [(-hw, 0, -hh), (hw, 0, -hh), (hw, 0, hh), (-hw, 0, hh)], [(0, 1, 0)] * 4, [(0, 1), (1, 1), (1, 0), (0, 0)], [0, 2, 1, 0, 3, 2])
        tex = save_tex('d:' + ci['ImageURL'], img.convert('RGBA'))
        inst.append({'m': mid, 't': tex, 'c': col, 'M': M.T.reshape(-1).round(5).tolist(), 'k': 'k', 'f': {'mode': 3}, 'nick': o.get('Nickname', '')})
    elif nm in ('Custom_Tile', 'Custom_Board'):
        ci = o.get('CustomImage') or {}; img = load_img(ci.get('ImageURL'))
        if img is None: skipped['tile'] = skipped.get('tile', 0) + 1; continue
        tex = save_tex('d:' + ci['ImageURL'], img)
        inst.append({'m': tile_geo('tile'), 't': tex, 'c': col, 'M': M.T.reshape(-1).round(5).tolist(), 'k': 't' if nm == 'Custom_Tile' else 'b', 'nick': o.get('Nickname', '')})
    else:
        skipped[nm] = skipped.get(nm, 0) + 1

# geo.bin
hdr = []; blob = io.BytesIO()
for pos, nrm, uv, idx in GEO:
    ent = {'n': len(pos), 'i': len(idx), 'o': blob.tell()}
    blob.write(pos.tobytes())
    ent['hn'] = nrm is not None; ent['hu'] = uv is not None
    if nrm is not None: blob.write(nrm.tobytes())
    if uv is not None: blob.write(uv.tobytes())
    blob.write(idx.tobytes()); hdr.append(ent)
open(OUT + '/geo.bin', 'wb').write(blob.getvalue())
json.dump({'meshes': hdr, 'inst': inst, 'tex': list(TEX.values())}, open(OUT + '/scene.json', 'w'), separators=(',', ':'))
print('instancias', len(inst), 'mallas', len(GEO), 'texturas', len(TEX), 'geo MB', round(len(blob.getvalue()) / 1048576, 1), 'omitidos', skipped)
