#!/usr/bin/env python3
# Descarga mods de TTS desde el Workshop (API pública de Steam), extrae sus ensamblajes con nombre y borra el JSON.
import json,re,sys,os,urllib.request,urllib.parse,hashlib,numpy as np
sys.path.insert(0,'/home/claude/scripts')
OUT='/tmp/ws/asm/'; os.makedirs(OUT,exist_ok=True); os.makedirs('/tmp/ws/mods',exist_ok=True)
dec=json.JSONDecoder()
def rot(rx,ry,rz):
    x,y,z=np.radians([rx,ry,rz])
    Rx=np.array([[1,0,0],[0,np.cos(x),-np.sin(x)],[0,np.sin(x),np.cos(x)]]);Ry=np.array([[np.cos(y),0,np.sin(y)],[0,1,0],[-np.sin(y),0,np.cos(y)]]);Rz=np.array([[np.cos(z),-np.sin(z),0],[np.sin(z),np.cos(z),0],[0,0,1]])
    return Ry@Rx@Rz
def local(t,root):
    M=np.eye(4);s=[t.get('scaleX',1),t.get('scaleY',1),t.get('scaleZ',1)]
    if root: M[:3,:3]=np.diag(s);return M
    M[:3,:3]=rot(t.get('rotX',0),t.get('rotY',0),t.get('rotZ',0))@np.diag(s);M[:3,3]=[t.get('posX',0),t.get('posY',0),t.get('posZ',0)];return M
def parts(o,par,root,out):
    M=par@local(o.get('Transform',{}),root);c=o.get('ColorDiffuse') or {};col=[c.get('r',1),c.get('g',1),c.get('b',1)]
    cm=o.get('CustomMesh');ab=o.get('CustomAssetbundle')
    if cm: out.append(dict(mesh_url=cm.get('MeshURL') or '',diffuse_url=cm.get('DiffuseURL') or '',color=col,M=M.round(6).tolist()))
    elif ab: out.append(dict(ab_url=ab.get('AssetbundleURL') or '',color=col,M=M.round(6).tolist()))
    for ch in o.get('ChildObjects') or []: parts(ch,M,False,out)
def scan(j):
    U=[]
    def unit(o,path):
        out=[];parts(o,np.eye(4),True,out)
        if out: U.append(dict(name=o.get('Nickname') or o.get('Name') or '',path=path,parts=out))
    def visit(o,path):
        if not isinstance(o,dict): return
        if o.get('CustomMesh') or o.get('CustomAssetbundle'): unit(o,path)
        p=path+[o.get('Nickname') or '']
        for c in o.get('ContainedObjects') or []: visit(c,p)
        for sk,st in (o.get('States') or {}).items(): visit(st,p)
        ls=o.get('LuaScript')
        if isinstance(ls,str) and 'objectJSONs' in ls:
            s=ls[ls.find('objectJSONs'):]
            for m in re.finditer(r'\[\[\s*\{',s):
                try: obj,_=dec.raw_decode(s,m.end()-1)
                except Exception: continue
                visit(obj,p)
    for o in j.get('ObjectStates',[]): visit(o,[])
    return U
def run(i):
    f=OUT+i+'.json'
    if os.path.exists(f): return
    d=json.load(urllib.request.urlopen(urllib.request.Request('https://api.steampowered.com/ISteamRemoteStorage/GetPublishedFileDetails/v1/',urllib.parse.urlencode({'itemcount':1,'publishedfileids[0]':i}).encode()),timeout=60))['response']['publishedfiledetails'][0]
    url=d.get('file_url')
    if not url: open(f,'w').write('[]'); return
    p='/tmp/ws/mods/%s.bin'%i
    with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=300) as r, open(p,'wb') as w:
        while True:
            b=r.read(1<<20)
            if not b: break
            w.write(b)
    try:
        raw=open(p,'rb').read()
        if raw[:2]==b'PK':
            import zipfile,io; z=zipfile.ZipFile(io.BytesIO(raw)); raw=z.read(z.namelist()[0])
        try: j=json.loads(raw)
        except Exception:
            import bson; j=bson.decode(raw)
        U=scan(j)
    except Exception as e:
        U=[]; print(i,'ERR',e)
    os.remove(p)
    seen={};R=[]
    for u in U:
        sig=hashlib.md5(json.dumps([(q.get('mesh_url'),q.get('ab_url'),q['M']) for q in u['parts']]).encode()).hexdigest()[:10]
        if sig in seen: continue
        seen[sig]=1;u['id']=sig;R.append(u)
    json.dump(R,open(f,'w')); print(i,len(R),flush=True)
if __name__=='__main__':
    for i in sys.argv[1:]:
        try: run(i)
        except Exception as e: print(i,'FAIL',e,flush=True)
