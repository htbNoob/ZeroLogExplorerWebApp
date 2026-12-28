# reads the sample spectra that ship with PARMA 4.10 (text files only): per bin energy, width and flux per particle
import numpy as np,pathlib,os
D=pathlib.Path(os.environ.get('PARMA','PARMA'))
def conds():
    out=[];cur=None
    for l in (D/'SpecOut/ERII-exp.out').read_text().splitlines():
        if 'New condition' in l: cur={'rows':[]}; out.append(cur); continue
        if cur is None: continue
        if l.strip().startswith('Year'): cur['name']=l.strip(); continue
        t=l.split()
        try: cur['rows'].append([float(x) for x in t])
        except ValueError: cur.setdefault('head',[]).append(l[:400])
    return out
if __name__=='__main__':
    for c in conds():
        print(c['name']); 
        for h in c.get('head',[]): print('  ',h[:200],'...',h[-130:])
        n=[len(r) for r in c['rows']]; print('  rows',len(n),'columns',set(n),'first',c['rows'][0][:4],c['rows'][0][-7:],'last',c['rows'][-1][:4],c['rows'][-1][-7:])
