# Extrae TODOS los ensamblajes del mod ForceOrg (incluye bolsas anidadas, estados y assetbundles).
# Salida: /home/claude/assets/units_deep.json  [{name,path,parts:[{mesh_url,diffuse_url,ab_url,color,M}]}]
import json,re,hashlib,numpy as np,collections
A='/home/claude/assets'
j=json.load(open(A+'/mod_3753014527_ForceOrg.json')); dec=json.JSONDecoder()
def rot(rx,ry,rz):
    x,y,z=np.radians([rx,ry,rz])
    Rx=np.array([[1,0,0],[0,np.cos(x),-np.sin(x)],[0,np.sin(x),np.cos(x)]])
    Ry=np.array([[np.cos(y),0,np.sin(y)],[0,1,0],[-np.sin(y),0,np.cos(y)]])
    Rz=np.array([[np.cos(z),-np.sin(z),0],[np.sin(z),np.cos(z),0],[0,0,1]])
    return Ry@Rx@Rz
def local(t,is_root):
    M=np.eye(4); s=[t.get('scaleX',1),t.get('scaleY',1),t.get('scaleZ',1)]
    if is_root: M[:3,:3]=np.diag(s); return M
    M[:3,:3]=rot(t.get('rotX',0),t.get('rotY',0),t.get('rotZ',0))@np.diag(s); M[:3,3]=[t.get('posX',0),t.get('posY',0),t.get('posZ',0)]; return M
def parts(o,parent,root,out):
    M=parent@local(o.get('Transform',{}),root)
    cm=o.get('CustomMesh'); ab=o.get('CustomAssetbundle')
    c=o.get('ColorDiffuse') or {}
    if cm: out.append(dict(mesh_url=cm.get('MeshURL') or '',diffuse_url=cm.get('DiffuseURL') or '',normal_url=cm.get('NormalURL') or '',color=[c.get('r',1),c.get('g',1),c.get('b',1)],M=M.round(6).tolist()))
    elif ab: out.append(dict(ab_url=ab.get('AssetbundleURL') or '',ab_sec=ab.get('AssetbundleSecondaryURL') or '',color=[c.get('r',1),c.get('g',1),c.get('b',1)],M=M.round(6).tolist()))
    for ch in o.get('ChildObjects') or []: parts(ch,M,False,out)
U=[]
def unit(o,path):
    out=[]; parts(o,np.eye(4),True,out)
    if out: U.append(dict(name=o.get('Nickname') or '',desc=(o.get('Description') or '')[:200],path=path,parts=out))
def container(o,path):
    p=path+[o.get('Nickname') or o.get('Name') or '']
    for c in o.get('ContainedObjects') or []: visit(c,p)
    for sk,st in (o.get('States') or {}).items(): visit(st,p)
def visit(o,path):
    if not isinstance(o,dict): return
    has=bool(o.get('CustomMesh') or o.get('CustomAssetbundle'))
    if has: unit(o,path)
    if o.get('ContainedObjects') or o.get('States'): container(o,path)
def collect(o):
    if isinstance(o,dict):
        ls=o.get('LuaScript')
        if isinstance(ls,str) and 'objectJSONs' in ls:
            s=ls[ls.find('objectJSONs'):]
            for m in re.finditer(r'\[\[\s*\{',s):
                try: obj,_=dec.raw_decode(s,m.end()-1)
                except Exception: continue
                visit(obj,[])
        for k,v in o.items():
            if k!='LuaScript': collect(v)
    elif isinstance(o,list):
        for x in o: collect(x)
collect(j['ObjectStates'])
seen={}
for u in U:
    sig=hashlib.md5(json.dumps([(q.get('mesh_url'),q.get('ab_url'),q.get('diffuse_url'),q['M'],q['color']) for q in u['parts']]).encode()).hexdigest()[:12]
    u['id']=sig
    if sig in seen: seen[sig]['aliases'].append(u['name']); seen[sig]['paths'].append(u['path'])
    else: u['aliases']=[u['name']]; u['paths']=[u['path']]; seen[sig]=u
R=list(seen.values())
json.dump(R,open(A+'/units_deep.json','w'))
print('objetos',len(U),'ensamblajes únicos',len(R),'con assetbundle',sum(any('ab_url' in q for q in u['parts']) for u in R),'solo malla',sum(all('mesh_url' in q for q in u['parts']) for u in R))
