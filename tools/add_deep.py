#!/usr/bin/env python3
# Descarga del mod los ensamblajes elegidos (/tmp/targets.json), los convierte a máxima calidad (bfull: malla UV + textura webp 2048)
# y los registra en el catálogo de la app (data/units.json, data/u3d.json, m/, t/) y en /home/claude/full.
import json,re,os,sys,lzma,urllib.request,time,collections
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0,'/home/claude/scripts')
import bfull
DL='/home/claude/dl/'; os.makedirs(DL+'models',exist_ok=True); os.makedirs(DL+'textures/diffuse',exist_ok=True)
WWW='/home/claude/wh40k/app/www/'; FULL='/home/claude/full/'
nm=lambda u: re.sub(r'[^A-Za-z0-9]','',u or '')
R={u['id']:u for u in json.load(open('/home/claude/assets/units_deep.json'))}
T=json.load(open('/tmp/targets.json'))
SKIP={'TACTICAL SQUAD','IMPERIAL RHINO','INCEPTOR SQUAD','SCOUT SQUAD','IRON PRIEST ON THUNDERWOLF','IMPERIAL SPACE MARINE','SICARAN BATTLE TANK','STORM EAGLE GUNSHIP','INTERCEPTOR SQUAD','HEAVY GUN DRONES','DOMINION SQUAD','LAND SPEEDER TEMPEST','FALCHION','MALCADOR','SICARAN VENATOR','RELIC CONTEMPTOR DREADNOUGHT','ULTRAMARINES HONOUR GUARD','OGRYN SQUAD','CRASSUS'}
cat=json.load(open(WWW+'data/units.json')); u3=json.load(open(WWW+'data/u3d.json'))
have={}
for i,x in enumerate(cat):
    for n in [x['n']]+x.get('a',[]): have[n.strip().upper()]=i
def fetch(u):
    for t in range(3):
        try:
            return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=90).read()
        except Exception as e: time.sleep(1+t)
    return None
only_ab=('--ab' in sys.argv)
jobs=[]  # (datasheet, unit)
for ds,v in T.items():
    if ds in SKIP or ds in have: continue
    u=R[v['id']]
    isab=any('ab_url' in p for p in u['parts'])
    if isab!=only_ab: continue
    jobs.append((ds,u))
if only_ab:
    import numpy as np, abx2
    nj=[]
    for ds,u in jobs:
        np_=[]
        for p in u['parts']:
            if 'ab_url' not in p: np_.append(p); continue
            for q in (abx2.extract(p['ab_url']) or []):
                Mu=np.array(p['M']); q['M']=(Mu@np.array(q['M'])).round(6).tolist()
                cs=np.array([list(q['lo'])+[1],list(q['hi'])+[1]])@Mu.T; q['lo']=cs[:,:3].min(0); q['hi']=cs[:,:3].max(0); np_.append(q)
        # recentrar: el nodo raíz del bundle trae a veces una posición absoluta del escenario de TTS
        def isbase(q): d=q['hi']-q['lo']; return d[1]<0.7 and max(d[0],d[2])>0.9
        mods=[q for q in np_ if 'lo' in q and not isbase(q)] or [q for q in np_ if 'lo' in q]
        if mods:
            lo=np.min([q['lo'] for q in mods],0); hi=np.max([q['hi'] for q in mods],0); ctr=(lo+hi)/2
            sx,sz=ctr[0],ctr[2]; sy=lo[1] if abs(lo[1])>3 else 0.0
            if (sx*sx+sz*sz)**.5>1.5 or sy:
                for q in np_:
                    if 'lo' in q: M=np.array(q['M']); M[0,3]-=sx; M[2,3]-=sz; M[1,3]-=sy; q['M']=M.round(6).tolist()
        for q in np_:
            q.pop('lo',None); q.pop('hi',None)
        u2=dict(u); u2['parts']=np_; nj.append((ds,u2))
    jobs=nj
print('unidades a incorporar',len(jobs),flush=True)
# 1) descargas
urls={}
for ds,u in jobs:
    for p in u['parts']:
        if p.get('mesh_url'): urls[p['mesh_url']]='m'
        if p.get('diffuse_url'): urls[p['diffuse_url']]='t'
def dl(item):
    url,k=item
    out=DL+('models/%s.obj.xz'%nm(url) if k=='m' else 'textures/diffuse/%s.img'%nm(url))
    if os.path.exists(out): return url,True
    d=fetch(url)
    if not d: return url,False
    if k=='m':
        if not (d.count(b'\nv ')>3 or d.startswith(b'v ')): return url,False
        with lzma.open(out+'.tmp','wb',preset=2) as f: f.write(d)
    else: open(out+'.tmp','wb').write(d)
    os.replace(out+'.tmp',out); return url,True
with ThreadPoolExecutor(8) as ex: okd=dict(ex.map(dl,list(urls.items())))
print('descargas ok',sum(okd.values()),'fallos',len(okd)-sum(okd.values()),flush=True)
# 2) índices de piezas nuevas
idx=json.load(open(FULL+'index.json')); meshes=idx['meshes']; texs=idx['texs']
mi={m:i for i,m in enumerate(meshes)}; ti={t:i for i,t in enumerate(texs)}
newm=[];newt=[]
def mesh_idx(url):
    p='models/%s.obj.xz'%nm(url)
    if p not in mi: mi[p]=len(meshes); meshes.append(p); newm.append((mi[p],p))
    return mi[p]
def tex_idx(url):
    p='textures/diffuse/%s.img'%nm(url)
    if p not in ti: ti[p]=len(texs); texs.append(p); newt.append((ti[p],p))
    return ti[p]
entries=[]; fails=[]
for ds,u in jobs:
    parts=[]; bad=False
    for p in u['parts']:
        if not p.get('mesh_url') or not okd.get(p['mesh_url']): bad=True; continue
        du=p.get('diffuse_url'); dok=bool(du) and okd.get(du,False)
        flat=[round(x,3) for r in p['M'][:3] for x in r]
        ident=flat==[1,0,0,0,0,1,0,0,0,0,1,0]
        parts.append([mesh_idx(p['mesh_url']),tex_idx(du) if dok else -1,0 if ident else flat,0 if dok else [round(x,3) for x in p['color'][:3]]])
    if not parts: fails.append(ds); continue
    entries.append((ds,u,parts,bad))
# 3) convertir (máxima calidad)
bfull.A=DL; bfull.O=FULL+'new/'; os.makedirs(bfull.O+'m',exist_ok=True); os.makedirs(bfull.O+'t',exist_ok=True)
from multiprocessing import Pool
jb=[('m',i,p,None) for i,p in newm]+[('t',i,None,p) for i,p in newt]
bad=0
with Pool(2) as pool:
    for i,sz,w in pool.imap_unordered(bfull.build,jb,chunksize=2):
        if sz<0: bad+=1
print('convertidas',len(jb),'fallos',bad,flush=True)
import shutil
for i,p in newm:
    f=bfull.O+'m/%d.bin'%i
    if os.path.exists(f): shutil.copy(f,FULL+'m/%d.bin'%i); shutil.copy(f,WWW+'m/%d.bin'%i)
for i,p in newt:
    f=bfull.O+'t/%d.webp'%i
    if os.path.exists(f): shutil.copy(f,FULL+'t/%d.webp'%i); shutil.copy(f,WWW+'t/%d.webp'%i)
# 4) registrar en catálogo
nadd=0
for ds,u,parts,bad_ in entries:
    parts=[q for q in parts if os.path.exists(WWW+'m/%d.bin'%q[0])]
    if not parts: fails.append(ds); continue
    parts=[[q[0],q[1] if (q[1]<0 or os.path.exists(WWW+'t/%d.webp'%q[1])) else -1,q[2],q[3] if (q[1]<0 or not os.path.exists(WWW+'t/%d.webp'%q[1])) else 0] for q in parts]
    nmod=T[ds]['name'].strip()
    cat.append({'n':nmod,'a':[ds.title() if False else ds],'c':1,'p':len(parts)}); u3.append(parts); nadd+=1
json.dump(cat,open(WWW+'data/units.json','w'),ensure_ascii=False,separators=(',',':')); json.dump(u3,open(WWW+'data/u3d.json','w'),separators=(',',':'))
json.dump({'meshes':meshes,'texs':texs},open(FULL+'index.json','w'))
print('incorporadas',nadd,'sin modelo utilizable',fails,flush=True)
