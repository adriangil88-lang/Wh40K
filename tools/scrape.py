import re,html,json,sys,subprocess
def txt(s):
    s=re.sub(r'<(script|style)[^>]*>.*?</\1>','',s,flags=re.S)
    s=re.sub(r'<li[^>]*>','\n• ',s); s=re.sub(r'<br\s*/?>','\n',s); s=re.sub(r'</(p|div|ul|tr)>','\n',s)
    s=html.unescape(re.sub(r'<[^>]+>','',s)); s=re.sub(r'[ \t\xa0]+',' ',s); s=re.sub(r'\n\s*\n+','\n',s)
    return s.strip()
def fetch(slug):
    f=f'/tmp/wah/{slug}.html'
    subprocess.run(['curl','-sSL','-m','60','-o',f,f'https://wahapedia.ru/wh40k11ed/factions/{slug}/'],check=False)
    return open(f,encoding='utf-8',errors='ignore').read()
def parse(h):
    out=[]
    ms=list(re.finditer(r'<h2 id="([^"]+)" class="outline_header">(.*?)</h2>',h,flags=re.S))
    for i,m in enumerate(ms):
        head=m.group(2)
        if 'dpPts' not in head: continue
        end=ms[i+1].start() if i+1<len(ms) else len(h)
        sec=h[m.end():end]
        name=txt(re.sub(r'<span class="dpPts">.*','',head,flags=re.S)); dp=re.search(r'(\d+)DP',head)
        tags=[t for t in re.findall(r'title="Force Disposition: ([^"]+)"',head)]
        # cortar en 'Crusade Rules'/'Boarding Actions' si hay
        sec=re.split(r'<a name="Crusade-Rules">|class="clFl sCrusadeRules"',sec)[0]
        d={'name':name,'dp':int(dp.group(1)) if dp else None,'fd':sorted(set(tags))}
        rm=re.search(r'<a name="Detachment-Rule[^"]*"></a>(.*?)<a name="Enhancements[^"]*">',sec,flags=re.S)
        rules=[]
        if rm:
            body0=re.sub(r'<h2 id="Detachment-Rule[^>]*>.*?</h2>','',rm.group(1),flags=re.S)
            body0=re.sub(r'<p style="display:block" class="impact18">(.*?)</p>',r'<h3>\1</h3>',body0,flags=re.S)
            for r in re.finditer(r'<h3[^>]*>(.*?)</h3>(.*?)(?=<h3|$)',body0,flags=re.S):
                body=re.sub(r'<p class="ShowFluff legend2">.*?</p>','',r.group(2),flags=re.S)
                rules.append({'name':txt(r.group(1)),'text':txt(body)})
        d['rules']=rules
        em=re.search(r'<a name="Enhancements[^"]*"></a>(.*?)(?=<a name="Stratagems|$)',sec,flags=re.S)
        enh=[]
        if em:
            for t in re.finditer(r'<ul class="EnhancementsPts">(.*?)</ul>(.*?)</td>',em.group(1),flags=re.S):
                nm=re.findall(r'<span>(.*?)</span>',t.group(1),flags=re.S)
                body=re.sub(r'<p class="ShowFluff legend2">.*?</p>','',t.group(2),flags=re.S)
                enh.append({'name':txt(nm[0]),'pts':txt(nm[1]) if len(nm)>1 else '','text':txt(body)})
        d['enh']=enh
        strs=[]
        for s in re.finditer(r'<div id="[^"]+" class="str11HeadBlock str11Name"[^>]*>(.*?)</div>\s*<div class="str11CP">(.*?)</div>.*?<div class="str11Type[^"]*">(.*?)</div>(.*?)<div class="str11Text">(.*?)</div>\s*</div>\s*<div class="str11Bg',sec,flags=re.S):
            strs.append({'name':txt(s.group(1)),'cp':txt(s.group(2)),'type':txt(s.group(3)),'text':txt(s.group(5))})
        d['str']=strs
        out.append(d)
    return out
if __name__=='__main__':
    res={}
    for slug in sys.argv[1:]:
        h=fetch(slug); p=parse(h); res[slug]=p
        print(slug,len(h),[ (d['name'],d['dp'],len(d['enh']),len(d['str'])) for d in p])
    json.dump(res,open('/tmp/wah/lit.json','w'),ensure_ascii=False,indent=1)
