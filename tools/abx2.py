# Extrae de un assetbundle de Unity (TTS) sus piezas renderizables: malla (OBJ.xz) + textura principal + matriz del nodo.
import UnityPy,numpy as np,lzma,os,re,io,urllib.request,time
DL='/home/claude/dl/'
nm=lambda u: re.sub(r'[^A-Za-z0-9]','',u or '')
def quat(q):
    x,y,z,w=q.x,q.y,q.z,q.w
    return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def world(tr,cache):
    pid=tr.object_reader.path_id
    if pid in cache: return cache[pid]
    M=np.eye(4); M[:3,:3]=quat(tr.m_LocalRotation)@np.diag([tr.m_LocalScale.x,tr.m_LocalScale.y,tr.m_LocalScale.z]); M[:3,3]=[tr.m_LocalPosition.x,tr.m_LocalPosition.y,tr.m_LocalPosition.z]
    f=tr.m_Father
    if f and f.path_id: M=world(f.read(),cache)@M
    cache[pid]=M; return M
def get(url):
    p=DL+'ab/%s.unity3d'%nm(url); os.makedirs(DL+'ab',exist_ok=True)
    if not os.path.exists(p):
        for t in range(3):
            try: d=urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=120).read(); break
            except Exception: d=None; time.sleep(1+t)
        if not d: return None
        open(p,'wb').write(d)
    return p
def extract(url):
    """-> lista de dicts {mesh_url,diffuse_url,M(4x4 list),color} con ficheros ya escritos en DL; None si falla"""
    p=get(url)
    if not p: return None
    h=nm(url)[-24:]; env=UnityPy.load(p); cache={}; out=[]; k=0
    for o in env.objects:
        if o.type.name not in('MeshRenderer','SkinnedMeshRenderer'): continue
        try:
            res=_one(env,o,cache,h,k)
        except Exception as e:
            res=None
        if res: out.append(res); k+=1
    return out
def _one(env,o,cache,h,k):
    if True:
        r=o.read(); go=r.m_GameObject.read()
        mf=None
        for c in go.m_Components:
            try: x=c.component.read() if hasattr(c,'component') else c.read()
            except Exception: return None
            if x.__class__.__name__=='MeshFilter': mf=x
        mref=mf.m_Mesh if mf else getattr(r,'m_Mesh',None)
        if not mref or not mref.path_id: return None
        mesh=mref.read()
        from UnityPy.export.MeshExporter import MeshHandler
        hd=MeshHandler(mesh); hd.process()
        if hd.m_VertexCount<=0 or not hd.m_Vertices: return None
        V=np.array(hd.m_Vertices,dtype=np.float64).reshape(-1,3)
        uv=np.array(hd.m_UV0,dtype=np.float64).reshape(len(V),-1)[:,:2] if hd.m_UV0 else None
        tri=np.concatenate([np.array(t,dtype=np.int64).reshape(-1,3) for t in hd.get_triangles() if len(t)]) if any(len(t) for t in hd.get_triangles()) else None
        if tri is None: return None
        # textura
        tex=None; col=[1,1,1]
        for mr in r.m_Materials:
            try: mat=mr.read()
            except Exception: return None
            for key,env_ in mat.m_SavedProperties.m_TexEnvs:
                if key in('_MainTex','_BaseMap','_BaseColorMap','_Diffuse','_Albedo') and env_.m_Texture.path_id:
                    tex=env_.m_Texture.read(); break
            for key,c in mat.m_SavedProperties.m_Colors:
                if key in('_Color','_BaseColor'): col=[c.r,c.g,c.b]
            if tex: break
        M=world(go.m_Transform.read(),cache)
        mp=DL+'models/ABX%sm%d.obj.xz'%(h,k)
        lines=['v %.6f %.6f %.6f'%tuple(v) for v in V]
        if uv is not None: lines+=['vt %.6f %.6f'%tuple(t) for t in uv]
        for a,b,c in tri+1: lines.append('f %d/%d %d/%d %d/%d'%(a,a,b,b,c,c) if uv is not None else 'f %d %d %d'%(a,b,c))
        with lzma.open(mp,'wb',preset=2) as f: f.write(('\n'.join(lines)+'\n').encode())
        du=''
        if tex is not None:
            try:
                im=tex.image.convert('RGB'); tp=DL+'textures/diffuse/ABX%st%d.img'%(h,k); im.save(tp,'PNG'); du='ABX%st%d'%(h,k)
            except Exception as e: pass
        cs=np.array([[x,y,z,1] for x in (V[:,0].min(),V[:,0].max()) for y in (V[:,1].min(),V[:,1].max()) for z in (V[:,2].min(),V[:,2].max())])@M.T
        return dict(mesh_url='ABX%sm%d'%(h,k),diffuse_url=du,color=col,M=M.round(6).tolist(),lo=cs[:,:3].min(0).tolist(),hi=cs[:,:3].max(0).tolist())
