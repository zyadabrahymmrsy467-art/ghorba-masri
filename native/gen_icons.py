import json,re
d=json.load(open('/tmp/icons.json'))
allic={}
for k,v in d['ICONS'].items(): allic[k]=v
for k,v in d['GI'].items(): allic[k]=v
def attrs(t): return dict(re.findall(r'([\w-]+)="([^"]*)"',t))
def f(x): return ('%.3f'%x).rstrip('0').rstrip('.')
def conv(svg):
    out=[]
    for m in re.finditer(r'<(path|circle|rect|ellipse|line)\b([^>]*)/?>',svg):
        tag,a=m.group(1),attrs(m.group(2))
        if tag=='path': out.append(a['d'])
        elif tag=='circle':
            cx,cy,r=float(a['cx']),float(a['cy']),float(a['r'])
            out.append(f"M{f(cx-r)} {f(cy)}a{f(r)} {f(r)} 0 1 0 {f(2*r)} 0a{f(r)} {f(r)} 0 1 0 {f(-2*r)} 0z")
        elif tag=='ellipse':
            cx,cy,rx,ry=[float(a[k]) for k in('cx','cy','rx','ry')]
            out.append(f"M{f(cx-rx)} {f(cy)}a{f(rx)} {f(ry)} 0 1 0 {f(2*rx)} 0a{f(rx)} {f(ry)} 0 1 0 {f(-2*rx)} 0z")
        elif tag=='rect':
            x,y,w,h=[float(a.get(k,0)) for k in('x','y','width','height')]
            r=float(a.get('rx',a.get('ry',0)));r=min(r,w/2,h/2)
            if r<=0: out.append(f"M{f(x)} {f(y)}h{f(w)}v{f(h)}h{f(-w)}z")
            else: out.append(f"M{f(x+r)} {f(y)}h{f(w-2*r)}a{f(r)} {f(r)} 0 0 1 {f(r)} {f(r)}v{f(h-2*r)}a{f(r)} {f(r)} 0 0 1 {f(-r)} {f(r)}h{f(-(w-2*r))}a{f(r)} {f(r)} 0 0 1 {f(-r)} {f(-r)}v{f(-(h-2*r))}a{f(r)} {f(r)} 0 0 1 {f(r)} {f(-r)}z")
        elif tag=='line':
            out.append(f"M{a['x1']} {a['y1']}L{a['x2']} {a['y2']}")
    return out
lines=['package com.ghorbamasri.app.ui','','object GIcons {','  val paths: Map<String, List<String>> = mapOf(']
for k,v in sorted(allic.items()):
    ps=conv(v)
    lines.append('    "%s" to listOf(%s),'%(k,', '.join('"'+p+'"' for p in ps)))
lines+=['  )','}']
open('Icons.kt','w').write('\n'.join(lines))
print(len(allic))
