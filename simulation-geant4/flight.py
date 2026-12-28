import numpy as np
from scipy.optimize import least_squares
from analyze_g4 import *
RES=.05
def model(T=20,res=RES,geom='device',dirn='iso',form='knots',fmin=.1,fmax=3.0):
    # G(eps): dose per pulse. fitted so that the reading is H*(10) for every photon energy from fmin to fmax MeV
    E,S,u=load(geom,dirn,'gamma'); S=smear(S,res); use=(E>=fmin)&(E<=fmax); w=np.where(MID>=T,1,0.)
    KN=np.log([T,50,100,200,450,1000,2200]) if form=='knots' else None
    def G(p,e): 
        l=np.log(e)
        if form=='power': return np.exp(p[0]+p[1]*(l-np.log(300)))
        y=np.interp(l,KN,p); hi=l>KN[-1]; y=np.where(hi,p[-1]+(p[-1]-p[-2])/(KN[-1]-KN[-2])*(l-KN[-1]),y); return np.exp(y)
    def res_(p): r=(S[use]@(w*G(p,MID)))/hstar(E[use])-1; return np.r_[r,.02*np.diff(p,2)/1] if form=='knots' else r
    p0=np.log(np.exp(KN)/300*8) if form=='knots' else np.array([np.log(8),1.])
    q=least_squares(res_,p0); g=w*G(q.x,MID); return dict(E=E,S=S,w=w,g=g,p=q.x,dev=res_(q.x)[:use.sum()],Eu=E[use])
def fold(cond,mod,geom='device',dirn='iso'):
    c=[x for x in cosmic.conds() if cond in x['name']][0]; a=np.array(c['rows']); e=a[:,0]; de=np.gradient(np.log(e))*e; col={'neutron':1,'proton':2,'mu+':-5,'mu-':-4,'e-':-3,'e+':-2,'gamma':-1}; out={}
    if a.shape[1]!=35: raise SystemExit('columns')
    for p,j in col.items():
        E,S,u=load(geom,dirn,p); S=smear(S,RES); f=a[:,j]; cn=S@mod['w']; rd=S@mod['g']
        lo,hi=E.min(),E.max(); ok=(e>=lo*.999)&(e<=hi*1.001); c1=np.array([at(E,cn,x) for x in e[ok]]); r1=np.array([at(E,rd,x) for x in e[ok]])
        out[p]=(np.sum(f[ok]*de[ok]*c1),np.sum(f[ok]*de[ok]*r1)*3600e-6,np.sum(f*de))
    return out
if __name__=='__main__':
    for form in ('knots','power'):
        for T in (10,20,30):
            M=model(T,form=form); print(form,'T',T,'largest deviation of the photon reading 100 keV-3 MeV: %.0f %%'%(100*abs(M['dev']).max()),'params',np.round(M['p'],2))
            c=M['S']@M['w']; r=M['S']@M['g']; k=lambda e:at(M['E'],c,e)/at(M['E'],r,e)*CONV; print('   k(reading): '+', '.join(f'{e}: {k(e):.3g}' for e in (.1,.2,.3,.6617,1.25,1.4608,2.6145,5,10,30,100,300)))
            for cond,n in (('depth(g/cm2)= 2.0','flight, 201 g/cm2'),('depth(g/cm2)= 1.03','ground')):
                o=fold(cond,M); C=sum(v[0] for v in o.values()); D=sum(v[1] for v in o.values()); print(f'   {n}: {C:.3g} cps, {D:.3g} µSv/h, k {C/D:.3g} |',' '.join(f'{p} {v[0]:.2g}cps/{v[1]:.2g} (flux {v[2]:.2g})' for p,v in o.items()))
