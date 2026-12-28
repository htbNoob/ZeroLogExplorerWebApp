# evaluates the Geant4 scan: effective areas, k(E), dose weighting G(pulse height), prediction for cosmic radiation
import numpy as np,glob,re,sys,json
from scipy.optimize import nnls
import cosmic
EDGE=10**(np.arange(281)/40); MID=np.sqrt(EDGE[:-1]*EDGE[1:]); CONV=1e6/3600
H=[l.split() for l in open(cosmic.D/'dcc/h10ICRP.inp')][2:]
hE=np.array([float(x[0]) for x in H]); hG=np.array([float(x[-1]) for x in H]); m=(hE>.012)&(hE<900)
ICRP74=np.array([[.01,.061],[.015,.83],[.02,1.05],[.03,.81],[.04,.64],[.05,.55],[.06,.51],[.08,.53],[.1,.61],[.15,.89],[.2,1.2],[.3,1.8],[.4,2.38],[.5,2.93],[.6,3.44],[.8,4.38],[1,5.2],[1.5,6.9],[2,8.6],[3,11.1]])
def hstar(E):# below 3 MeV ICRP 74, above the table with full transport (joined at 3 MeV)
    E=np.asarray(E,float); a=np.exp(np.interp(np.log(E),np.log(ICRP74[:,0]),np.log(ICRP74[:,1]))); b=np.exp(np.interp(np.log(E),np.log(hE[m]),np.log(hG[m])))
    return np.where(E<=3,a,b)
def load(geom,dirn,part,vis=True):
    P={}
    for f in glob.glob(f'out/det_{geom}_{dirn}_{part}_*.txt'):
        L=open(f).read().split('\n'); t=L[0].split(); E,N,A=float(t[5]),float(t[6]),float(t[7]); h=np.zeros(280)
        for l in L[1:]:
            q=l.split()
            if len(q)==4: h[int(round(40*np.log10(float(q[1]))))]+=float(q[3 if vis else 2])
        P[E]=(h*A/N,A/N)
    E=np.array(sorted(P)); return E,np.array([P[e][0] for e in E]),np.array([P[e][1] for e in E])
def smear(S,f662=.0):# Gaussian light resolution, sigma/E = f662*sqrt(662/E)
    if not f662: return S
    M=np.zeros((280,280))
    from scipy.stats import norm
    for i,e in enumerate(MID): s=f662*np.sqrt(662/e)*e; M[i]=np.diff(norm.cdf((EDGE-e)/s))
    return S@M
def above(S,T): # counts above threshold T (keV), splitting the bin that holds it
    b=40*np.log10(T); i=int(b); return S[...,i+1:].sum(-1)+S[...,i]*(1-(b-i))
def at(E,y,e): return np.exp(np.interp(np.log(e),np.log(E),np.log(np.maximum(y,1e-30))))
if __name__=='__main__':
    E,S,u=load('case','front','gamma'); R=above(S,20); er=np.sqrt(R*u); print(len(E),'photon points')

    k=R/hstar(E)*CONV; print('absolute k at Cs-137 without any scaling: %.2f (spec 16)'%at(E,k,.6617)); s=16/at(E,k,.6617)

    print('E MeV    R cm2   +-%    H*    k(Geant4)')
    for e,r,d in zip(E,R,er): print('%8.4f %8.5f %5.1f %7.3f %8.3f '%(e,r,100*d/r if r else 0,hstar(e),s*r/hstar(e)*CONV))
