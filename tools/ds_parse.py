import re,json,sys,html
def T(s):
    s=re.sub(r'<(script|style)[^>]*>.*?</\1>','',s,flags=re.S)
    s=re.sub(r'<br\s*/?>','\n',s); s=re.sub(r'</li>','\n',s); s=re.sub(r'<li[^>]*>','• ',s)
    s=html.unescape(re.sub(r'<[^>]+>','',s)); s=re.sub(r'[ \t\xa0]+',' ',s); s=re.sub(r' *\n *','\n',s); s=re.sub(r'\n\n+','\n',s)
    return s.strip()
def kwtxt(s): return [k.strip().upper() for k in re.split(r'[;,]',T(s)) if k.strip()]
def parse_block(b):
    b=re.sub(r'<svg.*?</svg>','',b,flags=re.S)
    d={}
    m=re.match(r'<div class="dsH2Header"><div>(.*?)</div>',b,flags=re.S); d['name']=T(m.group(1)).upper() if m else '?'
    # perfiles
    profs=[]
    for w in re.finditer(r'<div class="dsProfileBaseWrap">(.*?)(?=<div class="dsProfileBaseWrap">|<div class="dsInvulWrap">|<div class="ds2col">)',b,flags=re.S):
        v=re.findall(r'dsCharValue[^>]*>(.*?)</div>',w.group(1),flags=re.S)
        if len(v)<6: continue
        nm=re.search(r'dsModelName[^>]*>(.*?)</span>',w.group(1),flags=re.S)
        v=[T(x) for x in v]
        profs.append({'name':T(nm.group(1)).upper() if nm else '', 'M':v[0].replace('"',''),'T':v[1],'Sv':v[2],'W':v[3],'Ld':v[4],'OC':v[5]})
    d['profiles']=profs
    iv=re.findall(r'dsCharInvulValue[^>]*>(.*?)</div>',b,flags=re.S); d['invuln']=T(iv[0]) if iv else None
    d['invuln_note']=None
    # armas
    d['ranged']=[];d['melee']=[]
    for sec,key in (('RANGED WEAPONS','ranged'),('MELEE WEAPONS','melee')):
        i=b.find('>'+sec+'<')
        if i<0: continue
        j=min([x for x in (b.find('>MELEE WEAPONS<',i+5) if key=='ranged' else -1, b.find('dsLineHor',i), b.find('WARGEAR OPTIONS',i)) if x>0] or [len(b)])
        part=b[i:j]
        for r in re.finditer(r'<tr class="dsWeaponRow">(.*?)</tr>',part,flags=re.S):
            row=r.group(1)
            nm=re.search(r'<b class="dsWeaponName">(.*?)</b>',row,flags=re.S)
            ab=[T(x).upper() for x in re.findall(r'<span class="kwbw[^"]*">(.*?)</span></span></span>',row,flags=re.S)]
            ab=[a for a in ab if a]
            v=[T(x) for x in re.findall(r'<div class="ct pad2626">(.*?)</div>',row,flags=re.S)]
            if len(v)<6: continue
            d[key].append({'name':T(nm.group(1)) if nm else '?','abilities':ab,'range':v[0],'A':v[1],('BS' if key=='ranged' else 'WS'):v[2],'S':v[3],'AP':v[4],'D':v[5]})
    # opciones
    m=re.search(r'dsWargearOptionsList">(.*?)</div>',b,flags=re.S); d['options']=[x[2:].strip() for x in T(m.group(1)).split('\n') if x.startswith('•')] if m else []
    # core / army
    core=[];fac=[]
    for r in re.finditer(r'<td class="dsCoreArmyLabel[^>]*>(.*?)</td><td class="dsCoreArmyValue">(.*?)</td>',b,flags=re.S):
        lab=T(r.group(1)); val=T(r.group(2)).replace('\n',' ')
        items=[x.strip() for x in re.split(r',(?![^()]*\))',val) if x.strip()]
        (core if lab.startswith('CORE') else fac).extend(items)
    abil=[];wg=[];dmg=None
    i=b.find('>ABILITIES<'); j=b.find('>UNIT COMPOSITION<')
    if i>0 and j>i:
        seg=b[i:j]
        for a in re.finditer(r'<div class="dsAbility( dsWargearAbility)?">(.*?)</div>(?=<div class="dsAbility|<div class="dsHeader|$)',seg,flags=re.S):
            body=a.group(2)
            if a.group(1): body=re.sub(r'<div class="dsWargearAbilityIcon.*?</div>','',body,flags=re.S)
            body=re.sub(r'<div class="dsWargearAbilityText">','',body)
            t=T(body); m=re.match(r'([^:\n]+?):\s*(.*)$',t,flags=re.S)
            ent={'name':m.group(1).strip() if m else '', 'text':(m.group(2).strip() if m else t)}
            (wg if a.group(1) else abil).append(ent)
    dm=re.search(r'DAMAGED: ([^<]*)</div>\s*<div class="dsAbility">(.*?)</div>',b,flags=re.S)
    dmg=None
    if dm:
        mm=re.search(r'(\d+)\s*[-–]\s*(\d+)',dm.group(1)); dmg={'from':int(mm.group(1)) if mm else 1,'to':int(mm.group(2)) if mm else 0,'text':T(dm.group(2))}
    d['rules']={'core':core,'faction':fac,'abilities':abil,'wargear':wg,'damaged':dmg,'invuln_text':None}
    # composicion
    j=b.find('>UNIT COMPOSITION<')
    if j>0:
        seg=b[j:]; e=seg.find('dsUnitCostHeader'); comp=seg[:e] if e>0 else seg[:3000]
        comp=comp.split('<div class="dsHeader',2)[1] if comp.count('<div class="dsHeader')>1 else comp
        d['composition']=[{'n':re.match(r'([\d\-–]+)\s*(.*)',x[2:].strip()).group(1),'model':re.match(r'([\d\-–]+)\s*(.*)',x[2:].strip()).group(2)} for x in T(comp).split('\n') if x.startswith('•') and re.match(r'•\s*[\d\-–]+',x)]
        eq=re.findall(r'<b>([^<]*?(?:equipped with|is equipped|are equipped)[^<]*)</b>(.*?)(?=<br><br>|</div>)',comp,flags=re.S)
        d['equipped']=' '.join((T(a)+' '+T(c)) for a,c in eq).strip()
        cs=[];seen=set();cur=None;ctx=''
        e0=seg.find('dsUnitCostHeader')
        tbl=seg[max(0,e0-200):] if e0>0 else ''
        for r in re.finditer(r'<tr[^>]*>(.*?)</tr>',tbl,flags=re.S):
            row=r.group(1)
            if 'dsUnitCostHeader' in row:
                ht=T(row)
                if not ht.upper().startswith('YOUR'): ctx=ht; cur=None; continue
                cur={'tier':(ctx+' | ' if ctx else '')+ht,'sizes':[]}; cs.append(cur)
            else:
                m=re.search(r'<td>(.*?)</td><td><div class="PriceTag">(?:<span[^>]*>)*\s*(\d+)\s*(?:</span>)*\s*</div>',row,flags=re.S)
                if m and cur is not None:
                    it=(T(m.group(1)),int(m.group(2)))
                    if it not in cur['sizes']: cur['sizes'].append(it)
        ded=[];sg=set()
        for c in cs:
            k=(c['tier'],tuple(c['sizes']))
            if c['sizes'] and k not in sg: sg.add(k); ded.append(c)
        cs=ded
        d['costs']=cs
        d['points']=cs[0]['sizes'][0][1] if cs and cs[0]['sizes'] else None
    else: d['composition']=[];d['equipped']='';d['costs']=[];d['points']=None
    # leader/support
    d['leads']=[];d['role']=None
    for lab,role in (('dsLeaderIcon','LEADER'),('dsSupportIcon','SUPPORT')):
        m=re.search(lab+r'">(.*?)</div>\s*<div class="dsAbility">(.*?)</div>',b,flags=re.S)
        if m:
            d['role']=role if not d['role'] else d['role']+'+'+role
            d['leads']+= [T(x).upper() for x in re.findall(r'<li[^>]*>(.*?)</li>',m.group(2),flags=re.S)]
            d['leads_text']=T(m.group(2))
    # keywords
    k=re.search(r'dsLeftСolKW[^>]*>(.*?)</div>',b,flags=re.S)
    kw=[];kwm={}
    if k:
        segs=re.split(r'<span class="dsVertLine"[^>]*>(?:</span>)?',k.group(1))
        for i,sg in enumerate(segs):
            t=T(sg).replace('\n',' ')
            if i==0:
                t=re.sub(r'^KEYWORDS(?: – ALL MODELS)?:\s*','',t); kw=[x.strip() for x in t.split(';') if x.strip()]
            else:
                m=re.match(r'(.+?) ONLY:\s*(.*)$',t)
                if m: kwm[m.group(1).strip()]=[x.strip() for x in m.group(2).split(';') if x.strip()]
    d['keywords']=kw; d['kw_models']=kwm
    f=re.search(r'FACTION KEYWORDS:<br>(.*?)</div>',b,flags=re.S); d['faction_keywords']=kwtxt(f.group(1)) if f else []
    d['legends']=False
    return d
def parse(h):
    st=[m.start() for m in re.finditer(r'<div class="dsH2Header">',h)]
    out=[]
    for i,s in enumerate(st):
        e=st[i+1] if i+1<len(st) else len(h)
        b=re.split(r'<a name="Errata"|<h2 id="Errata',h[s:e])[0]
        try: out.append(parse_block(b))
        except Exception as ex: out.append({'name':'ERR','err':str(ex)})
    return out
if __name__=='__main__':
    res={}
    for slug in sys.argv[1:]:
        h=open(f'/tmp/wah/{slug}_ds.html',encoding='utf-8',errors='ignore').read(); res[slug]=parse(h)
    json.dump(res,open('/tmp/wah/ds11.json','w'),ensure_ascii=False)
