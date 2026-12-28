import json,glob
from flight import *
from fields import spec
M={T:model(T) for T in (10,20,30)}; E=M[20]['E']; hs=hstar(E)
def kc(m): return at(E,m['S']@m['w'],.6617)/at(E,m['S']@m['g'],.6617)*CONV
SC={T:16/kc(M[T]) for T in M}                       # small correction so that Cs-137 reads 16
curve={T:(M[T]['S']@M[T]['w'])/(M[T]['S']@M[T]['g'])*CONV*SC[T] for T in M}
P=model(20,form='power'); cp=(P['S']@P['w'])/(P['S']@P['g'])*CONV; cp*=16/at(E,cp,.6617)
r3=lambda a,n=4:[float(f'%.{n}g'%x) for x in a]
use=E>=.03; lo=np.min([curve[10],curve[30]]+[np.where(E>3,cp,curve[10])],0); hi=np.max([curve[10],curve[30]]+[np.where(E>3,cp,curve[10])],0)
R=M[20]['S']@M[20]['w']; PB=np.arange(40,164,4)   # pulse heights: 10 keV to 10 MeV, 10 per decade
def field(e,y):# fluence spectrum -> count rate, reading, true dose, pulse heights
    ok=(e>=.02)&(e<=300); e,y=e[ok],y[ok]; o={}
    for T in M:
        c=np.sum(y*np.array(at(E,np.maximum(M[T]['S']@M[T]['w'],1e-9),e)))*SC[T]; d=np.sum(y*at(E,M[T]['S']@M[T]['g'],e))*3600e-6; o[T]=(c,d,c/d)
    # pulse height spectrum: interpolate the response between scan energies
    i=np.clip(np.searchsorted(E,e)-1,0,len(E)-2); f=np.log(e/E[i])/np.log(E[i+1]/E[i]); W=np.zeros(len(E)); np.add.at(W,i,y*(1-f)); np.add.at(W,i+1,y*f); ph=W@M[20]['S']*M[20]['w']
    b=np.array([ph[j:j+4].sum() for j in PB]); return o,np.sum(y*hstar(e))*3600e-6,b/b.sum(),np.sum(y[(e<.1)]*hstar(e[e<.1]))/np.sum(y*hstar(e))
S=[]
def add(id,name,grp,parts,unit,scale,note='',prior=0):
    e=np.concatenate([p[0] for p in parts]); y=np.concatenate([p[1]*p[2] for p in parts]); o,d,ph,soft=field(e,y); ks=[o[T][2] for T in o]
    S.append(dict(id=id,n=name,g=grp,k=float('%.4g'%o[20][2]),lo=float('%.3g'%min(ks)),hi=float('%.3g'%max(ks)),kTrue=float('%.3g'%(o[20][0]/d)),cps=float('%.3g'%(o[20][0]*scale)),d=float('%.3g'%(d*scale)),unit=unit,ph=r3(ph,3),soft=float('%.2g'%soft),note=note,p=prior))
sp=lambda n:spec(n)
Lw=2.3e-3*100; Ls=1.6e-3*100   # 100 Bq/kg -> Bq/cm3
a=lambda n,w:(*sp(n),w)
add('mixw','Typical walls (K-40, uranium and thorium series)','nat',[a('room_K40',400),a('room_U238',40),a('room_Th232',30)],'typical concrete room',2.3e-3,'K 400, Ra 40, Th 30 Bq/kg')
add('mixs','Typical soil, 1 m above ground','nat',[a('soil_K40',400),a('soil_U238',35),a('soil_Th232',30)],'typical soil',1.6e-3,'K 400, Ra 35, Th 30 Bq/kg')
add('kw','K-40 in walls','nat',[a('room_K40',1)],'per 100 Bq/kg',Lw,'',400); add('uw','Uranium series in walls','nat',[a('room_U238',1)],'per 100 Bq/kg',Lw,'with radium and daughters',40); add('tw','Thorium series in walls','nat',[a('room_Th232',1)],'per 100 Bq/kg',Lw,'',30)
add('rn','Radon daughters in room air','nat',[a('room_Rn222-air',1)],'per 100 Bq/m³ in equilibrium',1e-4)
add('cs','Cs-137 fallout in soil','art',[a('soil_Cs137-fallout',1)],'per 10 kBq/m²',1.0)
import math
pt=lambda f:1e6/(4*math.pi*1e4)
for i,n,f,g,note in (('pK','K-40 (potassium salt)','K40','smp','1461 keV; betas stopped'),('pRa','Ra-226 with daughters (old dials)','Ra226','smp',''),('pTh','Thorium with daughters (mantles, lenses)','Th232','smp',''),('pU','Uranium-238 without radium (glass, glaze)','U238','smp','U-235 not included'),('pLu','Lu-176','Lu176','smp',''),
  ('pCs','Cs-137','Cs137','chk',''),('pCo','Co-60','Co60','chk',''),('pNa','Na-22','Na22','chk',''),('pBa','Ba-133','Ba133','chk',''),('pEu','Eu-152','Eu152','chk',''),('pMn','Mn-54','Mn54','chk',''),('pIr','Ir-192','Ir192','chk',''),('pI','I-131','I131','chk','thyroid therapy'),('pAm','Am-241 (smoke detector)','Am241','chk','60 keV: dose reading not calibrated')):
    add(i,n,g,[a('point_'+f,1)],'1 MBq at 1 m, unshielded',pt(f),note)
S.append(dict(id='tc',n='Tc-99m (nuclear medicine)',g='chk',**{q:v for q,v in (lambda o,d,ph,so:dict(k=float('%.4g'%o[20][2]),lo=float('%.3g'%min(o[T][2] for T in o)),hi=float('%.3g'%max(o[T][2] for T in o)),kTrue=float('%.3g'%(o[20][0]/d)),cps=float('%.3g'%(o[20][0]*pt(0))),d=float('%.3g'%(d*pt(0))),ph=r3(ph,3),soft=0))(*field(np.array([.1405]),np.array([.89]))).items()},unit='1 MBq at 1 m, unshielded',note='',p=0))
co={}
for c,n in (('depth(g/cm2)= 2.0','fl'),('depth(g/cm2)= 1.03','gr')):
    o=fold(c,M[20]); C=sum(v[0] for v in o.values())*SC[20]; D=sum(v[1] for v in o.values()); co[n]=dict(cps=float('%.3g'%C),d=float('%.3g'%D),parts={p:float('%.3g'%(v[0]*SC[20])) for p,v in o.items()})
# extra weight of large pulses that would give the measured flight value
def extra(q): m=dict(M[20]); m['g']=M[20]['g']*np.maximum(MID/2200,1)**q; o=fold('depth(g/cm2)= 2.0',m); return sum(v[0] for v in o.values())/sum(v[1] for v in o.values())*SC[20]
G=dict(E=r3(E[use]*1000),k=r3(curve[20][use]),lo=r3(lo[use]),hi=r3(hi[use]),R=r3(R[use]),h=r3(hs[use]),src=S,cos=co,ph0=10,phn=10)
js='// Geant4 11.4.3 simulation of the Zero (simulation-geant4/ in this repository): counts per dose reading for single photon energies\n// (E keV; k; lo, hi: pulse threshold 10 to 30 keV and, above 3 MeV, another weighting of large pulses; R: effective area cm²; h: H*(10), pSv cm²)\n// and for whole sources (k; cps and d per unit; ph: pulse heights, 10 bins per decade from 10 keV, sum 1).\nconst G4='+json.dumps(G,separators=(',',':'),ensure_ascii=False)+';\n'
open('../docs/js/data-geant4.js','w').write(js); print(len(js),'bytes, scale',SC[20])
for s in S: print('%-6s %-48s k %6.2f (%5.1f-%5.1f) true-dose k %6.2f  cps %.3g d %.3g %s soft %.2f'%(s['id'],s['n'],s['k'],s['lo'],s['hi'],s['kTrue'],s['cps'],s['d'],s['unit'],s['soft']))
print(co); print('extra weight',[(q,round(extra(q),2)) for q in (0,.5,.8,1)])
for e,k,l,h in zip(G['E'],G['k'],G['lo'],G['hi']): print(e,k,l,h,end=' | ')
