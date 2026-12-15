import json,re,sys,difflib,unicodedata
def norm(s):
    s=unicodedata.normalize('NFKD',s or '').lower().replace('’',"'").replace('‘',"'")
    s=re.sub(r'[^a-z0-9+\-\[\]/\' ]',' ',s); return re.sub(r'\s+',' ',s).strip()
def parse(path):
    cards=[];cur=None
    for ln in open(path,encoding='utf8'):
        if ln.startswith('=== '):
            cur={'file':ln[4:].strip(),'txt':''};cards.append(cur)
        elif cur is not None: cur['txt']+=ln
    for c in cards:
        t=c['txt']; m=re.search(r'WHEN:(.*?)TARGET:(.*?)EFFECT:(.*?)(RESTRICTIONS:(.*))?$',t,re.S)
        if m:
            c['when'],c['target'],c['effect']=[norm(x) for x in m.group(1,2,3)]
            c['restr']=norm(m.group(5) or '')
        c['name']=norm(re.sub(r'[^A-Za-z\' ]',' ',c['file'].split('/')[-1].rsplit('.',1)[0].replace('-front','').replace('_',' ')))
    return cards
eng=json.load(open('/home/claude/wh40k/engine/stratagems_11e.json'))
def nk(x): return re.sub(r'[^a-z]','',norm(x))
def run(fac,ocrfile,thr=0.93,engfac=None):
    cards=parse(ocrfile); E=[s for s in eng if nk(s['faction'])==nk(engfac or fac)]
    byn={nk(s['name']):s for s in E}; seen=set(); bad=0
    for c in cards:
        if 'when' not in c: print('SIN PARSE',c['file']); continue
        s=byn.get(nk(c['name']))
        if not s:
            k=difflib.get_close_matches(nk(c['name']),list(byn),1,0.85); s=byn.get(k[0]) if k else None
        if not s: print('NO EN MOTOR:',c['file'].split('11e/')[-1]); bad+=1; continue
        seen.add(nk(s['name']))
        for f,o in (('when',c['when']),('target',c['target']),('effect',c['effect']+' '+c['restr'])):
            e=norm(s.get(f)+(' '+(s.get('restrictions') or '') if f=='effect' else '')); r=difflib.SequenceMatcher(None,e,o).ratio()
            if r<thr: bad+=1; print(f'[{r:.2f}] {s["name"]} ({s["detachment"]}) {f}\n   motor: {e}\n   carta: {o}')
    for n,s in byn.items():
        if n not in seen: print('SOLO EN MOTOR:',s['name'],s['detachment'])
    print(f'-- {fac}: {len(cards)} cartas, {len(E)} motor, {bad} avisos')
if __name__=='__main__': run(sys.argv[1],sys.argv[2],float(sys.argv[3]) if len(sys.argv)>3 else .93)
