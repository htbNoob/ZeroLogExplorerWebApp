import numpy as np,glob,re
from analyze_g4 import *
def spec(name):
    L=open(f'fld/{name}.txt').read().split('\n'); d=np.array([[float(x) for x in l.split()[1:]] for l in L if re.match(r'^= [0-9.e+-]+ [0-9.e+-]+$',l)]); return d[:,0]*10**(1/400),d[:,1]
# air kerma per fluence, pGy cm2 = E * mu_en/rho(air, NIST) * 160.2
ME=np.array([.01,.015,.02,.03,.04,.05,.06,.08,.1,.15,.2,.3,.4,.5,.6,.8,1,1.25,1.5,2,3]); MU=np.array([4.742,1.334,.5389,.1537,.06833,.04098,.03041,.02407,.02325,.02496,.02672,.02872,.02949,.02966,.02953,.02882,.02789,.02666,.02547,.02345,.02057])
kerma=lambda E:E*np.exp(np.interp(np.log(E),np.log(ME),np.log(MU)))*160.2176
if __name__=='__main__':
    ref={'soil_K40':.0417,'soil_U238':.462,'soil_Th232':.604,'room_K40':.08,'room_U238':.92,'room_Th232':1.1}
    for f in sorted(glob.glob('fld/*.txt')):
        n=f[4:-4]; 
        if n.startswith('point'): continue
        e,y=spec(n); rho=1.6 if 'soil' in n else 2.3; act=rho*1e-3 # Bq/cm3 per Bq/kg
        if n in ref: print(n,'air kerma nGy/h per Bq/kg %.4g, reference %g'%(np.sum(y*kerma(e))*act*3600e-3,ref[n]),' mean E %.0f keV'%(1000*np.sum(y*e)/y.sum()))
        else: print(n,'%.4g pGy per unit'%np.sum(y*kerma(e)))
