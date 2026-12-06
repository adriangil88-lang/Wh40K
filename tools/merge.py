import json,re,unicodedata
raw=json.load(open('/tmp/wah/raw_before.json')); lit=json.load(open('/tmp/wah/lit.json'))
FAC={'space-marines':'SPACE MARINES','adeptus-custodes':'ADEPTUS CUSTODES','chaos-space-marines':'CHAOS SPACE MARINES','death-guard':'DEATH GUARD','thousand-sons':'THOUSAND SONS','world-eaters':'WORLD EATERS','chaos-daemons':'CHAOS DAEMONS','chaos-knights':'CHAOS KNIGHTS','emperor-s-children':"EMPEROR'S CHILDREN",'imperial-knights':'IMPERIAL KNIGHTS','adepta-sororitas':'ADEPTA SORORITAS','adeptus-mechanicus':'ADEPTUS MECHANICUS','astra-militarum':'ASTRA MILITARUM','grey-knights':'GREY KNIGHTS','imperial-agents':'IMPERIAL AGENTS','leagues-of-votann':'LEAGUES OF VOTANN','necrons':'NECRONS','orks':'ORKS','t-au-empire':'TAU EMPIRE','tyranids':'TYRANIDS','aeldari':'AELDARI','drukhari':'DRUKHARI','genestealer-cults':'GENESTEALER CULTS'}
def N(s): s=unicodedata.normalize('NFKD',s); s=''.join(c for c in s if not unicodedata.combining(c)); return re.sub(r'[^a-z0-9]','',s.lower())
ALIAS={'ordoxenosalienhunters':'alienhunters','ordohereticuspurgationforce':'purgationforce','ordomalleusdaemonhunters':'daemonhunters'}
idx={N(e['name']):e for e in raw}
def split_restr(t):
    m=re.match(r'^(.*? only\.)\s*(.*)$',t,flags=re.S)
    return (m.group(1),m.group(2)) if m and len(m.group(1))<160 else ('',t)
new=upd=0
for slug,ds in lit.items():
    for d in ds:
        if not d['rules'] and not d['enh']: continue
        rule=' '.join((r['name']+' '+r['text']).strip() for r in d['rules'])
        enh=[]
        for e in d['enh']:
            nm=e['name']; up=False
            if nm.upper().endswith('UPGRADE'): nm=nm[:-7].strip(); up=True
            if 'UPGRADE' in e['pts'].upper(): up=True
            rs,tx=split_restr(e['text']); pts=re.search(r'\d+',e['pts'])
            enh.append({'name':nm,'pts':int(pts.group()) if pts else 0,'restriction':rs,'text':tx,'upgrade':up})
        ent={'file':'wahapedia 11e literal (curl, dic-2026)','header':FAC[slug]+' — DETACHMENT','rule':rule,'errata':None,'enh_raw':'\n'.join(f"{e['name']} {e['pts']} pts\n{e['restriction']} {e['text']}" for e in enh),'parsed':True,'enhancements':enh,'dp':d['dp'],'fd':d['fd'],'stratagems':d['str'],'wahapedia_name':d['name']}
        k=N(d['name']); old=idx.get(k) or idx.get(ALIAS.get(k,'#'))
        if old is None: ent['name']=d['name']; raw.append(ent); idx[k]=ent; new+=1
        else: old.update(ent); upd+=1
# eliminar entradas basura de OCR
raw=[e for e in raw if '-—' not in e['name']]
json.dump(raw,open('/home/claude/engine/detachments_raw.json','w'),ensure_ascii=False,indent=1)
print('nuevos',new,'actualizados',upd,'total',len(raw))
