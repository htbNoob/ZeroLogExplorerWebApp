/* ---------- simulation lab: the Monte Carlo running in a Web Worker ---------- */
let WK=null,WKID=0;const WKP={};
function worker(){if(WK)return WK;try{WK=new Worker('js/montecarlo-worker.js?v=2026-12-28-10');WK.postMessage({type:'init',xs:XS});
  WK.onmessage=e=>{const m=e.data,h=WKP[m.id];if(!h)return;if(m.type==='progress')h.prog(m.done,m.total);else{delete WKP[m.id];h.res(m)}};
  WK.onerror=e=>{for(const k in WKP){WKP[k].rej(new Error(e.message||'worker error'));delete WKP[k]}};}catch(e){WK=null}return WK}
function wcall(msg,prog){const w=worker();if(!w)return Promise.reject(new Error('Background workers are not available here.'));const id=++WKID;msg.id=id;return new Promise((res,rej)=>{WKP[id]={res,rej,prog:prog||(()=>{})};w.postMessage(msg)})}
let LRESP={E:SIM.resp.E,k:SIM.resp.kFront,gamma:SIM.tiltGamma,label:'built-in, threshold 20 keV'};
const NBB=1600,BWB=2,binOf=E=>Math.min(NBB-1,Math.max(0,(E/BWB)|0));
function binFactors(){const xs=LRESP.E.map(Math.log),ys=LRESP.k.map(v=>Math.log(Math.max(v,1e-4))),hb=new Float64Array(NBB),rb=new Float64Array(NBB);
  for(let b=0;b<NBB;b++){const E=(b+0.5)*BWB;if(E<20)continue;const hs=hsAt(E),k=Math.exp(lin(xs,ys,Math.log(Math.max(E,LRESP.E[0])))),tl=Math.pow(Math.max(E,100)/661.7,LRESP.gamma);hb[b]=hs/tl*3600e-6;rb[b]=k*hs*3600/1e6}
  return {hb,rb}}
const LNG=Math.log(XS.E0),LSP=Math.log(XS.E1)-LNG;
function muLin(m,rho,E){const t=XS.m[m],f=Math.min(XS.n-1.001,Math.max(0,(Math.log(E)-LNG)/LSP*(XS.n-1))),i=f|0,w=f-i;const g=a=>Math.exp(Math.log(a[i])*(1-w)+Math.log(a[i+1])*w);return rho*(g(t.pe)+g(t.co))}
const MATP={soil:{m:'soil',rho:1.6,act:[400,35,30]},granite:{m:'soil',rho:2.65,act:[1200,90,80]},concrete:{m:'concrete',rho:2.3,act:[400,40,30]},brick:{m:'concrete',rho:1.8,act:[670,50,50]},stone:{m:'soil',rho:2.65,act:[1200,90,80]}};
const SHL={lead:{m:'lead',rho:11.35},iron:{m:'iron',rho:7.874},aluminium:{m:'aluminium',rho:2.70},concrete:{m:'concrete',rho:2.3},water:{m:'water',rho:1.0}};
function initLab(){$('lbNuc').innerHTML='<optgroup label="Natural series (chain head activity)"><option value="S:K">K-40</option><option value="S:U">Uranium / radium series</option><option value="S:Th">Thorium series</option></optgroup><optgroup label="Nuclide database">'+DB.map((d,i)=>`<option value="D:${i}">${esc(d.n)}</option>`).join('')+'</optgroup><option value="I">Any nuclide from the IAEA database…</option><option value="O">Your own lines (source test)</option>';
$('lbNuc').value='D:'+DB.findIndex(d=>d.n==='Cs-137');}
function pointSource(){const v=$('lbNuc').value;
  if(v[0]==='S'){const k=v.slice(2);return {name:{K:'K-40',U:'uranium series',Th:'thorium series'}[k],lines:LINES[k],fix:FIXS[k],nat:true}}
  if(v[0]==='D'){const d=DB[+v.slice(2)];return {name:d.n,lines:d.L,fix:1,nat:d.c==='nat'}}
  if(v==='I'){const i=iaeaIdx($('lbIaea').value);if(i<0)return null;const L=iaeaLines(i,true);return L.length?{name:iaea().n[i],lines:L,fix:1,nat:false}:null}
  const o=ownCand();return o?{name:'your lines',lines:o.L,fix:1,nat:false}:null}
const lbMode=()=>$('lbMode').value;
function lbShow(){const m=lbMode();document.querySelectorAll('#lab [data-m]').forEach(el=>{el.hidden=!el.dataset.m.split(' ').includes(m)});$('lbScanB').hidden=m!=='point'}
function setAct(key){const a=MATP[key].act;$('lbK').value=a[0];$('lbU').value=a[1];$('lbTh').value=a[2]}
$('lbMode').addEventListener('change',()=>{lbShow();const m=lbMode();if(m==='ground')setAct($('lbGm').value);if(m==='room')setAct($('lbRm').value);if(m==='wall')setAct($('lbWm').value)});
$('lbGm').addEventListener('change',e=>setAct(e.target.value));$('lbRm').addEventListener('change',e=>setAct(e.target.value));$('lbWm').addEventListener('change',e=>setAct(e.target.value));
lbShow();
// build the worker job and the normalisation for the current settings
function labJob(tOverride){
  const m=lbMode(),num=id=>parseFloat($(id).value)||0;
  if(m==='point'){
    const src=pointSource();if(!src)throw new Error('Type your own lines in the source test first.');
    const A=num('lbA')*1000,D=Math.max(1,num('lbD')),gap=Math.min(num('lbG'),D-0.5),sh=SHL[$('lbSh').value],t=sh?Math.max(0,(tOverride!=null?tOverride:num('lbT'))/10):0;
    if(sh&&gap+t>D-0.2)throw new Error('The shield does not fit between source and detector.');
    const Y=src.lines.reduce((a,l)=>a+l[1],0)/100,Vd=4/3*Math.PI*1.2**3,an=new Float64Array(NBB);
    for(const [E,y] of src.lines)an[binOf(E)]+=A*src.fix*y/100/(4*Math.PI*D*D)*Math.exp(-(sh?muLin(sh.m,sh.rho,E):0)*t);
    return {mode:'point',P:{D,gap,t,m:sh?sh.m:null,rho:sh?sh.rho:0,rd:1.2,src:[{lines:src.lines,S:1}]},norm:[A*Y*src.fix/Vd],an,names:[src.name],nat:src.nat,
      desc:`${src.name}, ${fmt(num('lbA'),3)} kBq at ${fmt(D,3)} cm${sh?`, ${fmt(t*10,3)} mm ${$('lbSh').selectedOptions[0].textContent.toLowerCase()}`:''}`};
  }
  const act=[num('lbK'),num('lbU'),num('lbTh')],ser=[['K',LINES.K],['U',LINES.U],['Th',LINES.Th]],Y=ser.map(s=>s[1].reduce((a,l)=>a+l[1],0)/100),names=['K-40','U/Ra series','Th series'];
  const actTxt=`K ${act[0]}, Ra ${act[1]}, Th ${act[2]} Bq/kg`;
  if(m==='ground'){const mp=MATP[$('lbGm').value],zmax=160/mp.rho,h=Math.max(1,num('lbH'));
    const src=ser.map((x,i)=>({lines:x[1],S:act[i]*mp.rho/1000*zmax*Y[i]*FIXS[x[0]]})),zs=ser.map(()=>({lo:-zmax,hi:0}));const cs=num('lbCs');
    if(cs>0){src.push({lines:LINES.Cs,S:cs*0.1*0.851});zs.push({exp:true,beta:5,rho:mp.rho});names.push('Cs-137 fallout')}
    const St=src.reduce((a,x)=>a+x.S,0);if(!(St>0))throw new Error('All activities are zero.');
    return {mode:'layered',P:{layers:[{lo:-1e9,hi:0,m:mp.m,rho:mp.rho},{lo:0,hi:3e4,m:'air',rho:0.001205}],planes:[h],src,zs},norm:src.map(()=>St),names,nat:!(cs>0),
      desc:`${$('lbGm').selectedOptions[0].textContent.split(',')[0]} ground at ${fmt(h,3)} cm, ${actTxt}${cs>0?`, Cs-137 ${cs} kBq/m²`:''}`}}
  if(m==='room'){const mp=MATP[$('lbRm').value],t=Math.max(1,num('lbWt')),L=num('lbL')*100,Wd=num('lbW')*100,H=num('lbHh')*100;
    const wall=$('lbPos').value==='w',dw=Math.max(1,num('lbWd')),r=wall?Math.max(0.5,Math.min(4,dw-0.3)):Math.min(30,L/4,Wd/4),c=wall?[dw,Wd/2,100]:[L/2,Wd/2,100];
    const Vsh=(L+2*t)*(Wd+2*t)*(H+2*t)-L*Wd*H,src=ser.map((x,i)=>({lines:x[1],S:act[i]*mp.rho/1000*Vsh*Y[i]*FIXS[x[0]]})),St=src.reduce((a,x)=>a+x.S,0);
    if(!(St>0))throw new Error('All activities are zero.');
    return {mode:'room',P:{L,W:Wd,H,t,m:mp.m,rho:mp.rho,c,r,src},norm:src.map(()=>St/(4/3*Math.PI*r**3)),names,nat:true,
      desc:`${$('lbRm').selectedOptions[0].textContent.split(',')[0]} room ${num('lbL')}×${num('lbW')}×${num('lbHh')} m, ${wall?dw+' cm from a wall':'centre'}, ${actTxt}`}}
  const mp=MATP[$('lbWm').value],t=Math.max(1,num('lbWt2')),d=Math.max(0.5,num('lbWd2')),Ww=Math.max(20,num('lbWW')*100),Wh=Math.max(20,num('lbWH')*100),zd=Math.min(Wh,Math.max(0,num('lbWz')*100));
  const r=Math.max(0.5,Math.min(4,d-0.3)),V=Ww*t*Wh,src=ser.map((x,i)=>({lines:x[1],S:act[i]*mp.rho/1000*V*Y[i]*FIXS[x[0]]})),St=src.reduce((a,x)=>a+x.S,0);if(!(St>0))throw new Error('All activities are zero.');
  return {mode:'wallbox',P:{W:Ww,t,H:Wh,m:mp.m,rho:mp.rho,c:[Ww/2,t+d,zd],r,src},norm:src.map(()=>St/(4/3*Math.PI*r**3)),names,nat:true,
    desc:`single ${$('lbWm').value} wall ${num('lbWW')}×${num('lbWH')} m, ${t} cm thick, ${d} cm away, ${actTxt}`};
}
function foldRes(m,job,fac){
  const {hb,rb}=fac,phi=new Float64Array(NBB),vphi=new Float64Array(NBB),nB=m.batches.length,unc=new Float64Array(NBB),share=[];let dose=0,cps=0,mcD=0,mcC=0;
  for(let s=0;s<m.tot.length;s++){let ds=0;for(let b=0;b<NBB;b++){const v=m.tot[s][b];if(!v)continue;const f=v/m.N*job.norm[s];phi[b]+=f;if(nB>2)vphi[b]+=Math.max(0,nB/(nB-1)*(m.sq[s][b]-v*v/nB))*(job.norm[s]/m.N)**2;unc[b]+=m.unc[s][b]/m.N*job.norm[s];ds+=f*hb[b];cps+=f*rb[b];mcC+=f*rb[b]}dose+=ds;mcD+=ds;share.push(ds)}
  if(job.an)for(let b=0;b<NBB;b++){const f=job.an[b];if(!f)continue;phi[b]+=f;unc[b]+=f;dose+=f*hb[b];cps+=f*rb[b];share[0]+=f*hb[b]}
  let du=0;for(let b=0;b<NBB;b++)du+=unc[b]*hb[b];
  const B=m.batches,rel=i=>{if(B.length<3)return 0.3;const v=B.map(x=>x[i]),mn=v.reduce((a,x)=>a+x,0)/v.length;if(!(mn>0))return 0;const sd=Math.sqrt(v.reduce((a,x)=>a+(x-mn)**2,0)/(v.length-1));return sd/Math.sqrt(v.length)/mn};
  const sD=rel(0)*mcD,sC=rel(1)*mcC;
  return {dose,cps,k:dose>0?cps/dose:null,sD,sC,scat:dose>0?1-du/dose:0,phi,vphi,share:share.map(x=>dose>0?x/dose:0)};
}
let LAB=null,LABBUSY=false;const LABKEEP=Array.isArray(store.labKeep)?store.labKeep:[];
const busy=b=>{LABBUSY=b;$('lbRun').disabled=b;$('lbScanB').disabled=b;$('lbDet').disabled=b;$('lbStop').disabled=!b};
const prog=(d,t)=>{$('lbProg').style.width=(100*d/t).toFixed(1)+'%'};
async function runOnce(job,N,fac,label){
  const t0=performance.now();
  const m=await wcall({type:'run',mode:job.mode,P:job.P,N,batch:Math.max(10000,Math.round(N/40)),hb:fac.hb,rb:fac.rb},(d,t)=>{prog(d,t);$('lbStat').textContent=`${label}: ${(d/1e6).toFixed(2)} of ${(t/1e6).toFixed(2)} million photons`});
  return {m,s:(performance.now()-t0)/1000};
}
const pct=x=>x<0.01?'below 1%':'±'+Math.round(100*x)+'%';
function labShow(){
  if(!LAB)return;const r=LAB.r,cos=$('lbCos').checked,d=r.dose+(cos?0.03:0),c=r.cps+(cos?0.027:0),k=c/d,sk=k*Math.hypot(r.sC/c,r.sD/d);
  $('lbRd').textContent=fmt(d,3)+(r.sD>0?' ± '+fmt(r.sD,1):'');$('lbRc').textContent=fmt(c,3)+(r.sC>0?' ± '+fmt(r.sC,1):'');$('lbRk').textContent=fmt(k,3)+(sk>0?' ± '+fmt(sk,1):'');$('lbRs').textContent=Math.round(r.scat*100)+'%';
  $('lbRe').textContent=`≈ ${eText(k)} equivalent. ${LAB.job.names.length>1?'Dose from: '+LAB.job.names.map((n,i)=>`${n} ${Math.round((r.share[i]||0)*100)}%`).join(' · ')+'. ':''}${r.sD>0||r.sC>0?`Statistical uncertainty ${pct(r.sD/r.dose)} on dose, ${pct(r.sC/r.cps)} on counts.`:'Exact (no scattering material).'}`;
  const edges=Array.from({length:61},(_,i)=>20*Math.pow(150,i/60)),X=[],Dd=new Array(60).fill(0),Cc=new Array(60).fill(0),Vd=new Array(60).fill(0),Vc=new Array(60).fill(0),{hb,rb}=binFactors();
  for(let i=0;i<60;i++)X.push(Math.sqrt(edges[i]*edges[i+1]));
  for(let b=0;b<NBB;b++){const f=r.phi[b];if(!f)continue;const E=(b+0.5)*BWB;let i=0;while(i<59&&E>edges[i+1])i++;Dd[i]+=f*hb[b];Cc[i]+=f*rb[b];Vd[i]+=r.vphi[b]*hb[b]**2;Vc[i]+=r.vphi[b]*rb[b]**2}
  const md=Math.max(...Dd)||1,mc=Math.max(...Cc)||1;
  $('lbSpec').hidden=false;
  drawSpectrum('lbSpec',edges,Dd.map(v=>v/md),Vd.map(v=>Math.sqrt(v)/md),Cc.map(v=>v/mc),Vc.map(v=>Math.sqrt(v)/mc),'share (max = 1)');
}
$('lbCos').addEventListener('change',labShow);
$('lbRun').addEventListener('click',async()=>{if(LABBUSY)return;let job;try{job=labJob()}catch(e){$('lbStat').textContent=e.message;return}
  busy(true);$('lbScan').hidden=true;const fac=binFactors();
  try{const {m,s}=await runOnce(job,+$('lbN').value,fac,'Running');LAB={job,r:foldRes(m,job,fac),desc:job.desc};labShow();$('lbKeep').disabled=false;
    $('lbStat').textContent=`${m.stopped?'Stopped after':'Done:'} ${(m.N/1e6).toFixed(2)} million photons in ${s.toFixed(1)} s. ${job.desc}.`;
    $('lbNote').textContent=job.mode==='point'?'Unscattered photons are computed exactly; the Monte Carlo adds what scatters in the shield. Air is ignored.':'Typical activities can be changed; dose and count rate scale with them, k mostly does not.'}
  catch(e){$('lbStat').textContent='Could not run: '+e.message}busy(false)});
$('lbStop').addEventListener('click',()=>{if(WK)WK.postMessage({type:'stop'})});
$('lbScanB').addEventListener('click',async()=>{if(LABBUSY)return;const shk=$('lbSh').value;if(!shk){$('lbStat').textContent='Choose a shield material for a thickness scan.';return}
  const T={lead:[0,1,2,3,5,8,12,20,30],iron:[0,2,5,10,20,30,50,80],aluminium:[0,5,10,20,40,80,120],concrete:[0,10,20,50,100,150,200],water:[0,20,50,100,200,300]}[shk];
  busy(true);const fac=binFactors(),N=Math.max(100000,+$('lbN').value/4),res=[];
  try{for(const tmm of T){const job=labJob(tmm),{m}=await runOnce(job,tmm>0?N:1,fac,`${tmm} mm`);if(m.stopped)break;res.push({t:tmm,...foldRes(m,job,fac)})}}
  catch(e){$('lbStat').textContent='Could not run: '+e.message}
  busy(false);if(res.length<2)return;
  const c0=res[0].cps;let hvl=null;for(let i=1;i<res.length;i++)if(res[i].cps<=c0/2){const a=res[i-1],b=res[i];hvl=a.t+(Math.log(a.cps/(c0/2))/Math.log(a.cps/b.cps))*(b.t-a.t);break}
  const skOf=r=>r.k*Math.hypot(r.sC/r.cps,r.sD/r.dose);$('lbScan').hidden=false;$('lbSpec').hidden=true;
  mount('lbScan',{height:260,scales:{x:{time:false,range:(u,a,b)=>[a-0.015*(b-a),b+0.015*(b-a)]},y:laneScale(0,3,true),d:laneScale(1,3,true),k:laneScale(2,3,false,[Math.min(...res.map(r=>r.k-skOf(r))),Math.max(...res.map(r=>r.k+skOf(r)))])},
    series:[{value:(u,v)=>v==null?'–':v+' mm'},{label:'Count rate',scale:'y',stroke:C.cps,width:1.4,points:{show:false},value:(u,v)=>v==null?'–':fmt(v,3)+' cps'},{label:'Zero reading',scale:'d',stroke:C.dose,width:1.4,points:{show:false},value:(u,v)=>v==null?'–':fmt(v,3)+' µSv/h'},{label:'k',scale:'k',stroke:C.acc,width:1.4,points:{show:false},value:(u,v)=>v==null?'–':fmt(v,3)}],
    axes:[{...ax(),label:'shield thickness, mm'},laneAxis('y',true,{size:0}),laneAxis('d',true,{size:0}),laneAxis('k',false,{size:52})],hooks:{draw:[u=>{const x=res.map(r=>r.t),E=(sc,v,e,col)=>errBars(u,{x,y:res.map(v),y0:res.map(r=>v(r)-e(r)),y1:res.map(r=>v(r)+e(r)),scale:sc,col,dot:3});E('y',r=>r.cps,r=>r.sC,C.cps);E('d',r=>r.dose,r=>r.sD,C.dose);E('k',r=>r.k,skOf,C.acc)},laneNames([['y','Count rate, cps',C.cps],['d','Zero reading, µSv/h',C.dose],['k','k',C.acc]])]},cursor:{drag:{x:false,y:false}}},
    [res.map(r=>r.t),res.map(r=>r.cps>0?r.cps:null),res.map(r=>r.dose>0?r.dose:null),res.map(r=>r.k)]);
  const last=res[res.length-1];
  $('lbStat').textContent=`Scan done (${res.length} thicknesses).`;
  $('lbNote').textContent=`Count rate halves after ${hvl?fmt(hvl,2)+' mm':'more than '+T[T.length-1]+' mm'}. k goes from ${fmt(res[0].k,3)} without shield to ${fmt(last.k,3)} ± ${fmt(skOf(last),1)} at ${last.t} mm: ${last.k<res[0].k?'the field hardens as soft parts are absorbed':'scatter from the shield softens the field'}. Measure the same series with real plates and compare.`});
function keptText(){$('lbKept').textContent=LABKEEP.length?'Kept: '+LABKEEP.map(l=>`${l.name} (k ${fmt(l.k,3)})`).join('; '):''}
$('lbKeep').addEventListener('click',()=>{if(!LAB)return;const cos=$('lbCos').checked,d=LAB.r.dose+(cos?0.03:0),c=LAB.r.cps+(cos?0.027:0);
  LABKEEP.push({name:LAB.desc+(cos?' + cosmic':''),k:+(c/d).toPrecision(4),dose:+d.toPrecision(4),cps:+c.toPrecision(4),nat:LAB.job.nat});while(LABKEEP.length>10)LABKEEP.shift();
  store.labKeep=LABKEEP;save();keptText();fillCmp();$('lbKeep').disabled=true;if(D){drawHyp();const b=computeBins(BG);drawScatter(b);drawKHist()}});
$('lbClear').addEventListener('click',()=>{LABKEEP.length=0;store.labKeep=LABKEEP;save();keptText();fillCmp();if(D){drawHyp();const b=computeBins(BG);drawScatter(b);drawKHist()}});
keptText();
// detector re-simulation
let LDET=null;
$('lbDet').addEventListener('click',async()=>{if(LABBUSY)return;const T=Math.max(0,parseFloat($('lbThr').value)||0),cm=Math.max(0,parseFloat($('lbCase').value)||0),E=SIM.resp.E;
  busy(true);
  try{const m=await wcall({type:'det',E,N:300000,T,caseMM:cm},(d,t)=>{prog(d,t);$('lbStat').textContent=`Detector: energy ${d} of ${t}`});
    if(m.stopped||m.R.length<E.length){$('lbStat').textContent='Stopped.';busy(false);return}
    const kt=m.R.map((R,i)=>R/hsAt(E[i])*1e6/3600),at=e=>Math.exp(lin(E.map(Math.log),kt.map(v=>Math.log(Math.max(v,1e-4))),Math.log(e)));
    const sc=16/at(661.7),k=kt.map(v=>v*sc),kCo=at(1250)*sc,gamma=Math.log(8/kCo)/Math.log(1250/661.7);
    LDET={E,k,gamma,label:`threshold ${T} keV, case ${cm} mm`};LRESP=LDET;
    $('lbDetInfo').textContent=`Threshold ${T} keV, case ${cm} mm: with Cs-137 at 16 the physics gives Co-60 = ${fmt(kCo,3)} (spec 8), so a tilt E^${gamma.toFixed(3)} is applied. The lab now uses this response${LAB?'; run again to update the result':''}.`;
    $('lbDetUse').hidden=false;$('lbStat').textContent='Detector response ready.'}
  catch(e){$('lbStat').textContent='Could not run: '+e.message}busy(false)});
$('lbDetUse').addEventListener('click',()=>{if(!LDET)return;const pts=LDET.E.map((e,i)=>[e,LDET.k[i]*Math.pow(Math.max(e,100)/661.7,LDET.gamma)]);
  IMPORTED={E:pts.map(p=>p[0]),k:pts.map(p=>p[1]),name:'lab detector, '+LDET.label};store.imported=IMPORTED;CALMODEL='imp';store.calModel='imp';save();$('calModel').value='imp';impInfo();calChanged();$('lbDetInfo').textContent+=' It is now the energy model.'});
