/* ---------- detector response: simulation, power law or imported curve ---------- */
let CALMODEL=store.calModel||'g4',IMPORTED=store.imported||null,CURVE=null;
function buildCurve(){
  let E,k;
  // Geant4: from the highest point (175 keV) to 3 MeV; harder radiation continues the slope there, because the true curve
  // flattens and would turn small errors of k into huge energies
  if(CALMODEL==='g4'){E=[];k=[];G4.E.forEach((e,i)=>{if(e>=175&&e<=3000){E.push(e);k.push(G4.k[i])}})}
  else if(CALMODEL==='sim'){E=[];k=[];SIM.resp.E.forEach((e,i)=>{if(e>=150){E.push(e);k.push(SIM.resp.kFront[i]*Math.pow(e/661.7,SIM.tiltGamma))}})}
  else if(CALMODEL==='imp'&&IMPORTED&&IMPORTED.E.length>1){E=IMPORTED.E.slice();k=IMPORTED.k.slice()}
  else if(CALMODEL==='fit'&&CALFIT){E=[];k=[];THR.E.forEach(e=>{if(e>=150){E.push(e);k.push(kDet(e,CALFIT.p))}})}
  else return null;
  // keep only the falling branch so every k maps to a single energy
  let im=0;for(let i=1;i<k.length;i++)if(k[i]>k[im])im=i;E=E.slice(im);k=k.slice(im);
  if(E.length<2)return null;
  const lE=E.map(Math.log),lk=k.map(Math.log);
  return {E,k,lE,lk,lkA:lk.slice().reverse(),lEA:lE.slice().reverse()};
}
function lin(xs,ys,x){const n=xs.length;
  if(x<=xs[0])return ys[0]+(ys[1]-ys[0])/(xs[1]-xs[0])*(x-xs[0]);
  if(x>=xs[n-1])return ys[n-1]+(ys[n-1]-ys[n-2])/(xs[n-1]-xs[n-2])*(x-xs[n-1]);
  let a=0,b=n-1;while(b-a>1){const m=(a+b)>>1;if(xs[m]<=x)a=m;else b=m}return ys[a]+(ys[b]-ys[a])*(x-xs[a])/(xs[b]-xs[a])}
const modelName=()=>CALMODEL==='g4'?'Geant4 simulation':CALMODEL==='sim'?'older simulation':CALMODEL==='fit'?'your calibration':CALMODEL==='imp'?`imported curve${IMPORTED&&IMPORTED.name?' ('+IMPORTED.name+')':''}`:'power law';
/* ---------- calibration ---------- */
let fit={a:0,b:-1.09};
function doFitPL(){
  const p=cal.filter(o=>o.E>0&&o.k>0).map(o=>[Math.log(o.E),Math.log(o.k)]);
  if(!p.length){fit=null;return}
  if(p.length===1){fit={b:-1.09,a:p[0][1]+1.09*p[0][0]};}
  else{const n=p.length,mx=p.reduce((s,q)=>s+q[0],0)/n,my=p.reduce((s,q)=>s+q[1],0)/n;let sxy=0,sxx=0;for(const q of p){sxy+=(q[0]-mx)*(q[1]-my);sxx+=(q[0]-mx)**2}
    const b=sxx>0?sxy/sxx:-1.09;fit={b:b<0?b:-1.09,a:my-(b<0?b:-1.09)*mx}}
  const Es=cal.filter(o=>o.E>0&&o.k>0).map(o=>o.E);fit.lo=Math.min(...Es);fit.hi=Math.max(...Es);
}
const kToE=k=>{if(!(k>0))return null;if(CURVE)return Math.exp(lin(CURVE.lkA,CURVE.lEA,Math.log(k)));return fit?Math.exp((Math.log(k)-fit.a)/fit.b):null};
function doFit(){
  doFitPL();CURVE=buildCurve();
  if(CURVE){const b=(Math.log(kOf(1500))-Math.log(kOf(300)))/Math.log(5);fit={curve:true,lo:CURVE.E[0],hi:CURVE.E[CURVE.E.length-1],b,a:Math.log(kOf(662))-b*Math.log(662)}}
}
function eText(k){const E=kToE(k);if(E==null)return '–';if(E>3000)return '> 3 MeV';if(E<100)return '< 100 keV';return (E>=1000?(E/1000).toFixed(2)+' MeV':Math.round(E)+' keV')}
function hintFor(k){
  const E=kToE(k);if(E==null)return '';
  if(E>3000)return 'Far more energy per count than any gamma line: charged particles, e.g. cosmic radiation on a flight.';
  if(E>1000)return 'Hard gamma: in the range of K-40, Co-60 or the thorium series (Tl-208).';
  if(E>400)return 'Medium energy per count. Natural mixtures (building materials, soil, indoor background) usually land here; a single line such as Cs-137 or Bi-214 would too, and k alone cannot tell them apart.';
  if(E>150)return 'Soft gamma or strongly scattered radiation.';
  return 'Very soft photons, X-rays or low-energy lines. The dose reading is not calibrated here.';
}
