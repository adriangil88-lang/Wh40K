import json,os
A='/home/claude/assets/';W='/home/claude/app/www/'
ix=json.load(open('/home/claude/full/index.json')); mi={m:i for i,m in enumerate(ix['meshes'])}; ti={t:i for i,t in enumerate(ix['texs'])}
ui=json.load(open(A+'units_index.json')); U={u['id']:u for u in json.load(open(A+'units.json'))}
L=sorted(ui.items(),key=lambda kv:((kv[1]['name'] or (kv[1]['aliases'] or [''])[0] or '~').lower(),kv[0]))
out=[];miss=0
for uid,v in L:
    ps=[]
    for p in U[uid]['parts']:
        if p['mesh'] not in mi or not os.path.exists('/home/claude/full/m/%d.bin'%mi[p['mesh']]): miss+=1;continue
        t=ti.get(p['diffuse'],-1) if p['diffuse'] else -1
        if t>=0 and not os.path.exists('/home/claude/full/t/%d.webp'%t): t=-1
        flat=[round(x,3) for r in p['M'][:3] for x in r]
        ident=flat==[1,0,0,0,0,1,0,0,0,0,1,0]
        c=None if p['diffuse'] else [round(x,3) for x in p['color'][:3]]
        ps.append([mi[p['mesh']],t,0 if ident else flat,c if c else 0])
    out.append(ps)
json.dump(out,open(W+'data/u3d.json','w'),separators=(',',':'));print(len(out),'unidades, piezas perdidas',miss)
