/* ---------- mix of sources: which shares of simulated (Geant4) or own measured sources give the two readings ---------- */
// The device reports two numbers per interval, counts and dose. Every source i has a fixed ratio k_i of the two, so a mix
// obeys  sum(x_i) = c  and  sum(x_i / k_i) = d,  x_i >= 0: count rates x_i. Two sources: one solution. More: a range.
const MXG={nat:'Surroundings',smp:'Samples',chk:'Check sources, medicine',art:'Fallout',own:'Your own samples'};
const MXP={in:['kw','uw','tw'],out:['mixs','cs'],smp:['pK','pRa','pTh'],med:['pI','tc']};
const MXE=.08,MXMIN=.12;let MXR=null;
const mxOwn=()=>store.mixOwn||[];
// fl: what the log on a flight showed; the simulation gives the count rate but not the dose reading (see About)
const mxList=()=>[...G4.src,{id:'fl',n:'Cosmic radiation on a flight',g:'nat',k:0.78,lo:0.7,hi:0.88,cps:G4.cos.fl.cps,d:null,unit:'at 12 km',note:'k as measured on flights',p:0},
  ...mxOwn().map((o,i)=>({id:'own'+i,n:o.n,g:'own',k:o.k,lo:o.k*Math.exp(-o.r),hi:o.k*Math.exp(o.r),cps:o.c,d:o.d,unit:'as measured',note:'',p:0,own:i}))];
const mxSel=()=>{const S=store.mixSel||MXP.in;return mxList().filter(s=>S.includes(s.id))};
function mxRng(seed){let a=seed>>>0;const u=()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};return {u,g:()=>Math.sqrt(-2*Math.log(u()+1e-12))*Math.cos(2*Math.PI*u())}}
// for one exact pair (c, d): smallest, largest and most typical count rate of every source. u = d/c, q = 1/k
function mxExact(c,u,q,p){const n=q.length,a=Math.min(...q),b=Math.max(...q);if(!(u>=a&&u<=b))return null;
  const hi=q.map(v=>v===u||b===a?c:v>u?c*(u-a)/(v-a):c*(b-u)/(b-v)),lo=q.map((v,i)=>{let m=-Infinity,l=Infinity;q.forEach((w,j)=>{if(j!==i){m=Math.max(m,w);l=Math.min(l,w)}});if(n===1)return c;
    if(u>=l&&u<=m)return 0;return u>m?c*(u-m)/(v-m):c*(l-u)/(l-v)});
  // typical: as close as possible to the usual proportions p that still fits (least relative entropy)
  const f=t=>{const e=q.map((v,i)=>Math.log(p[i])+t*(v-u)),m=Math.max(...e),w=e.map(x=>Math.exp(x-m)),s=w.reduce((x,y)=>x+y,0);return {w:w.map(x=>x/s),m:q.reduce((x,v,i)=>x+w[i]*v,0)/s}};
  const S=b-a||1;let t0=-1e4/S,t1=1e4/S;for(let i=0;i<70;i++){const t=(t0+t1)/2;if(f(t).m<u)t0=t;else t1=t}return {lo,hi,mid:f((t0+t1)/2).w.map(x=>x*c)}}
// one source: is its k compatible with the measured one? ok = probability of a difference at least this large
function mxOne(o,t,cos){const c=o.c-(cos?cos.c:0),d=o.d-(cos?cos.d/2:0),r={ok:0,soft:0,hard:0,none:0,x:[{t,lo:c-o.sc,hi:c+o.sc,mid:c,dose:d}]};if(!(c>0&&d>0))return {...r,none:1};
  const e=Math.hypot(o.sc/c,o.sd/d,cos?cos.d/d/3.46:0,cos?.15*cos.c/c:0,Math.log(t.hi/t.lo)/2,t.own!=null?0:MXE),z=Math.log(c/d/t.k)/e;r.ok=2*(1-Ncdf(Math.abs(z)));r[z>0?'soft':'hard']=1-r.ok;return r}
function mxSolve(o,T,cos,N=1500){if(T.length===1)return mxOne(o,T[0],cos);const R=mxRng(7),n=T.length,A=T.map(()=>({lo:[],hi:[],mid:[]})),p0=T.map(t=>t.p>0?t.p*t.cps:0),mean=p0.reduce((a,b)=>a+b,0)/(p0.filter(x=>x>0).length||1)||1,p=p0.map(x=>x||mean);
  // errors of k: for simulated sources a common one (pulse threshold) and 8 % each, as large as the difference to the
  // specification at Co-60; for own samples only the error of their measurement
  const s=T.map(t=>Math.log(t.hi/t.lo)/2);let soft=0,hard=0,none=0,ok=0;const dose=T.map(()=>[]);
  for(let r=0;r<N;r++){let c=o.c+R.g()*o.sc,d=o.d+R.g()*o.sd;if(cos){c-=cos.c*(1+.15*R.g());d-=cos.d*R.u()}const z=R.g(),q=T.map((t,i)=>Math.exp(t.own!=null?R.g()*s[i]:z*s[i]+MXE*R.g())/t.k);
    if(!(c>0&&d>0)){none++;continue}let u=d/c;const a=Math.min(...q),b=Math.max(...q);
    // outside of all sources: count it, and go on with the nearest one alone, so that the shares are not skewed
    if(u<a){soft++;u=a}else if(u>b){hard++;u=b}else ok++;const x=mxExact(c,u,q,p);for(let i=0;i<n;i++){A[i].lo.push(x.lo[i]);A[i].hi.push(x.hi[i]);A[i].mid.push(x.mid[i]);dose[i].push(x.mid[i]*q[i])}}
  const Q=(v,f)=>{if(!v.length)return null;const w=v.slice().sort((a,b)=>a-b);return w[Math.min(w.length-1,Math.floor(f*w.length))]};
  return {ok:ok/N,soft:soft/N,hard:hard/N,none:none/N,x:T.map((t,i)=>({t,lo:Q(A[i].lo,.16),hi:Q(A[i].hi,.84),mid:Q(A[i].mid,.5),dose:Q(dose[i],.5)}))}}
// cosmic radiation near the ground, growing with altitude (UNSCEAR fit for the directly ionising part)
function mxCos(){const z=Math.min(5,Math.max(0,(+$('mxAlt').value||0)/1000)),f=0.21*Math.exp(-1.649*z)+0.79*Math.exp(0.4528*z);return {c:G4.cos.gr.cps*f,d:G4.cos.gr.d*f}}
function mxInput(){const raw=$('mxNet').value==='raw',s=stats(WIN[0],WIN[1],raw&&$('mxEp').checked?inEp:null);if(!s)return null;if(raw)return {c:s.c,sc:s.sc,d:s.d,sd:s.sd,raw,p0:s.p0,cos:$('mxCosOn').checked?mxCos():null};
  if(!BG)return {err:'No background is chosen on the right, so there is no net value. Choose one, or use raw values.'};const n=net(s,BG);
  if(!n.sig)return {err:'The window does not stand out clearly from the background. Choose an episode or a window with a sample, or use raw values.'};return {c:n.nc,sc:n.snc,d:n.nd,sd:n.snd,raw,p0:0,cos:null}}
function drawMix(){if(!$('mxPick'))return;const L=mxList(),S=store.mixSel||MXP.in;
  $('mxPick').innerHTML=['nat','smp','chk','art','own'].map(g=>{const r=L.filter(s=>s.g===g);return r.length?`<h4>${MXG[g]}</h4>`+r.map(s=>`<label class="chk" title="${esc([s.note,s.soft>.3?'mostly below 100 keV, where the dose reading is not calibrated':''].filter(Boolean).join('; '))}"><input type="checkbox" data-mx="${s.id}"${S.includes(s.id)?' checked':''}><span>${esc(s.n)}</span><b>${esc(fmt(s.k,3))}</b>${s.own!=null?`<button type="button" data-mxdel="${s.own}" aria-label="Remove ${esc(s.n)}">✕</button>`:''}</label>`).join(''):''}).join('');
  $('mxEpL').hidden=$('mxAltL').hidden=$('mxCosL').hidden=$('mxNet').value!=='raw';drawMixPulse();if(!D)return;const T=mxSel(),V=$('mxV'),body=$('mxBody');MXR=null;$('mxT').innerHTML='';if(charts.mxT){charts.mxT.destroy();delete charts.mxT}$('mxTH').hidden=true;
  const stop=t=>{V.textContent=t;body.innerHTML='';$('mxNote').textContent='';mxStrip(null,T)};if(!T.length)return stop('Tick at least one source on the left.');const o=mxInput();if(!o)return stop('Too few records in the window.');if(o.err)return stop(o.err);
  const r=mxSolve(o,T,o.cos),c1=o.c-(o.cos?o.cos.c:0),k=o.c/o.d,ks=T.map(t=>t.k),names=T.map(t=>t.n);MXR=r;
  const nm=t=>t.n.replace(/ \(.*\)$/,'');let v='';
  // the simplest answer first: does one source alone do?
  const k1=c1/(o.d-(o.cos?o.cos.d/2:0)),alone=T.length>1?T.map(t=>[t,mxOne(o,t,o.cos).ok]).filter(x=>x[1]>.3).sort((a,b)=>b[1]-a[1]):[],solo=alone.length?alone[0][0]:null;
  if(r.none>.5)v='After taking off the cosmic part, nothing clear is left.';
  else if(r.ok<MXMIN)v=r.soft>r.hard?`These sources cannot give the measured values: the radiation is softer (more counts per dose) than all of them. ${T.length>1?'Even':'So'} “${nm(T[ks.indexOf(Math.max(...ks))])}” with k ${fmt(Math.max(...ks),3)} is too hard.`:`These sources cannot give the measured values: the radiation is harder (more dose per count) than all of them. ${T.length>1?'Even':'So'} “${nm(T[ks.indexOf(Math.min(...ks))])}” with k ${fmt(Math.min(...ks),3)} is too soft.`;
  else if(T.length===1)v=`“${nm(T[0])}” alone can explain both values (measured k ${fmt((o.c-(o.cos?o.cos.c:0))/(o.d-(o.cos?o.cos.d/2:0)),3)}, expected ${fmt(T[0].k,3)}).`;
  else if(alone.length>1)v=`One source alone would already do: ${alone.map(x=>`“${nm(x[0])}”`).join(' or ').replace(/ or (?=.* or )/g,', ')}. These readings cannot tell them apart; the bars show how much each could contribute.`;
  else if(solo){const i=T.indexOf(solo),rest=r.x.filter((x,j)=>j!==i&&x.hi>.02*c1).sort((a,b)=>b.hi-a.hi);v=`“${nm(solo)}” alone already explains both values.${rest.length?` Up to about ${Math.round(100*Math.min(1,rest[0].hi/c1))} % of the counts could still come from “${nm(rest[0].t)}”.`:''}`}
  else if(T.length===2){const [a,b]=r.x,f=100*a.mid/(a.mid+b.mid);v=`A mix of these two fits, with about ${Math.round(f)} % of the counts from “${nm(a.t)}” and ${100-Math.round(f)} % from “${nm(b.t)}”.`}
  else{const tot=c1,must=r.x.filter(x=>x.lo>.05*tot),wide=r.x.every(x=>x.lo<=.05*tot);v=wide?`Many mixes of these ${T.length} sources fit equally well: counts and dose fix two numbers, not ${T.length}. The bars show how much each could contribute.`:`${must.map(x=>`“${nm(x.t)}”`).join(' and ')} must be part of the mix. The rest stays open: counts and dose fix two numbers, not ${T.length}.`}
  V.textContent=v;
  if(r.ok>=MXMIN){const tot=Math.max(c1,...r.x.map(x=>x.hi)),pc=x=>100*Math.max(0,Math.min(1,x/tot));
    body.innerHTML=r.x.map(x=>`<tr><td>${esc(x.t.n)}</td><td class="k">${esc(fmt(x.t.k,3))}</td><td class="mxb"><div class="mxbar" role="img" aria-label="${esc(fmt(x.lo,2))} to ${esc(fmt(x.hi,2))} cps"><i style="left:${pc(x.lo).toFixed(1)}%;width:${Math.max(.8,pc(x.hi)-pc(x.lo)).toFixed(1)}%"></i><u style="left:${pc(x.mid).toFixed(1)}%"></u></div></td><td>${esc(fmt(x.lo,2))} to ${esc(fmt(x.hi,2))}</td><td>${esc(fmt(x.mid,2))}</td><td>${esc(fmt(x.dose,2))}</td></tr>`).join('')+
      (o.cos?`<tr class="mute"><td>Cosmic radiation (fixed)</td><td class="k">–</td><td></td><td>${esc(fmt(o.cos.c*.85,2))} to ${esc(fmt(o.cos.c*1.15,2))}</td><td>${esc(fmt(o.cos.c,2))}</td><td>0 to ${esc(fmt(o.cos.d,2))}</td></tr>`:'')}else body.innerHTML='';
  const w=[`Measured${o.raw?'':', net of background'}: ${fmt(o.c,3)} ± ${fmt(o.sc,2)} cps and ${fmt(o.d,3)} ± ${fmt(o.sd,2)} µSv/h, so k ${fmt(k,3)}.`];
  if(o.d<.1)w.push('The dose rate is below 0.1 µSv/h, where the specification of the device begins, so take the shares as a rough guide.');if(o.p0>.2)w.push(`${Math.round(o.p0*100)} % of the dose readings are zero, which shifts k.`);
  if(T.length>1&&!solo&&r.ok>=MXMIN&&r.ok<.3)w.push(`Only ${Math.round(100*r.ok)} % of the trials within the errors can be explained at all, so a source may be missing.`);if(T.some(t=>t.soft>.3))w.push('A chosen source shines mostly below 100 keV, where the dose reading is not calibrated.');$('mxNote').textContent=w.join(' ');
  const P=mxPoints(o);mxStrip(k1,T,P,!!o.cos);if(T.length===2&&P.length>3&&r.ok>=MXMIN)mxTime(P,T,o)}
// the same mix for every interval of the window
function mxPoints(o){const L=+$('mxInt').value,P=[];for(let t=WIN[0];t<WIN[1];t+=L){const s=stats(t,Math.min(t+L,WIN[1]),o.raw&&$('mxEp').checked?inEp:null);if(!s||s.T<.5*L||!(s.sd>0))continue;let c=s.c,d=s.d,sc=s.sc,sd=s.sd;if(!o.raw){c-=BG.c;d-=BG.d;sc=Math.hypot(sc,BG.sc);sd=Math.hypot(sd,BG.sd)}else if(o.cos){c-=o.cos.c;d-=o.cos.d/2}P.push({t:t+L/2,c,d,sc,sd,k:c>0&&d>0?c/d:null})}return P}
function mxTime(P,T,o){const [q1,q2]=T.map(t=>1/t.k);if(Math.abs(Math.log(q1/q2))<.12){return}$('mxTH').hidden=false;const f=(p,a,b)=>({y:(p.d-b*p.c)/(a-b),s:Math.hypot(p.sd,b*p.sc)/Math.abs(a-b)}),A=P.map(p=>f(p,q1,q2)),B=P.map(p=>f(p,q2,q1)),x=P.map(p=>p.t),cl=[C.cps,C.acc];
  const all=[...A,...B],hi=Math.max(...all.map(v=>v.y+v.s)),lo=Math.min(0,...all.map(v=>v.y-v.s)),pd=.05*(hi-lo);
  mount('mxT',{height:230,scales:{x:{time:true,range:[x[0]-.03*(x[x.length-1]-x[0]),x[x.length-1]+.03*(x[x.length-1]-x[0])]},y:{range:[lo-pd,hi+pd]}},series:[{},...T.map((t,i)=>({label:t.n.replace(/ \(.*\)$/,''),stroke:cl[i],paths:()=>null,points:{show:false},value:(u,v,s,j)=>v==null?'–':`${fmt(v,2)} ± ${fmt((i?B:A)[j].s,2)} cps`}))],axes:[ax(),{...ax(),size:52,label:'count rate, cps'}],
    hooks:{draw:[u=>{[A,B].forEach((V,i)=>errBars(u,{x,y:V.map(v=>v.y),y0:V.map(v=>v.y-v.s),y1:V.map(v=>v.y+v.s),col:cl[i],dot:P.length>80?1.6:2.8,cap:P.length>80?0:3}))}]}},[x,A.map(v=>v.y),B.map(v=>v.y)])}
// scale of k: where the sources lie, how the intervals are spread, and the measured value
function mxStrip(k,T,P=[],cos){const el=$('mxS'),W=el.clientWidth;if(!W)return;const V=P.map(p=>p.k).filter(v=>v>0),lo=Math.min(5,...T.map(t=>t.k),k||9e9)*.75,hi=Math.max(40,...T.map(t=>t.k),k||0)*1.3,X=v=>6+(W-12)*Math.log(Math.min(hi,Math.max(lo,v))/lo)/Math.log(hi/lo),f=v=>v.toFixed(1);
  const nb=Math.max(20,Math.min(70,Math.round(W/12))),h=new Array(nb).fill(0);V.forEach(v=>{const b=Math.floor(nb*Math.log(v/lo)/Math.log(hi/lo));if(b>=0&&b<nb)h[b]++});const m=Math.max(1,...h),y0=96;let s='';
  h.forEach((n,i)=>{if(n)s+=`<rect class="h" x="${f(6+(W-12)*i/nb+.5)}" y="${f(y0-60*n/m)}" width="${f((W-12)/nb-1)}" height="${f(60*n/m)}"><title>${n} interval${n>1?'s':''}</title></rect>`});
  s+=`<path class="base" d="M6 ${y0}H${W-6}"/>`;for(const v of [.5,1,2,3,5,10,20,30,50,100])if(v>lo&&v<hi)s+=`<text class="t" x="${f(X(v))}" y="${y0+15}" text-anchor="middle">${v}</text>`;
  // source names below the axis, in as many rows as they need
  const rows=[];T.slice().sort((a,b)=>a.k-b.k).forEach(t=>{const nm=t.n.replace(/ \(.*\)$/,''),w=nm.length*6.3+10,x=X(t.k),a=Math.min(W-w-2,Math.max(2,x-w/2));let r=0;while(rows[r]!=null&&rows[r]>a)r++;rows[r]=a+w;const y=y0+38+r*17;s+=`<rect class="b" x="${f(X(t.lo))}" y="${y0-3}" width="${f(Math.max(2,X(t.hi)-X(t.lo)))}" height="6"/><path class="s" d="M${f(x)} ${y0-7}V${y-12}"/><text class="n" x="${f(a+w/2)}" y="${y}" text-anchor="middle">${esc(nm)}</text>`});
  if(k>0)s+=`<path class="m" d="M${f(X(k))} 18V${y0}"/><text class="mt" x="${f(Math.min(W-(cos?105:50),Math.max(cos?105:50,X(k))))}" y="13" text-anchor="middle">measured${cos?", without cosmic part":""} ${esc(fmt(k,3))}</text>`;
  const Hh=y0+44+Math.max(0,rows.length-1)*17+4;el.innerHTML=`<svg class="mxsvg" width="${W}" height="${Hh}" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="k of the chosen sources and of the intervals">${s}</svg>`}
function drawMixPulse(){if(!$('mxP').clientWidth)return;const T=mxSel().filter(t=>t.ph).slice(0,4),cl=[C.cps,C.dose,C.acc,C.nat],X=Array.from({length:31},(_,i)=>10*10**((i+.5)/10));if(!T.length){$('mxP').innerHTML='<div class="empty">No simulated source chosen.</div>';if(charts.mxP){charts.mxP.destroy();delete charts.mxP}return}
  mount('mxP',{height:220,scales:{x:{time:false,distr:3,log:10,range:[12,12000]},y:{range:(u,a,b)=>[0,(b||1)*1.08]}},series:[{value:(u,v)=>v==null?'–':fmt(v,2)+' keV'},...T.map((t,i)=>({label:t.n.replace(/ \(.*\)$/,''),stroke:cl[i],width:2,points:{show:false},value:(u,v)=>v==null?'–':fmt(v,2)+' %'}))],axes:[{...ax(),label:'energy left in the sensor by one pulse, keV',values:(u,v)=>v.map(a=>a==null?'':fmt(a,2))},{...ax(),size:46,label:'% of pulses'}],cursor:{drag:{x:false,y:false}}},[X,...T.map(t=>t.ph.map(v=>100*v))])}
function initMix(){const re=()=>{if(D||$('mxPick').clientWidth)drawMix()};for(const id of ['mxNet','mxInt','mxAlt','mxCosOn','mxEp']){const k='s_'+id;if(store[k]!=null)$(id)[$(id).type==='checkbox'?'checked':'value']=store[k];$(id).addEventListener('change',()=>{store[k]=$(id).type==='checkbox'?$(id).checked:$(id).value;save();re()})}
  $('mxPick').addEventListener('change',e=>{const b=e.target.closest('[data-mx]');if(!b)return;const S=new Set(store.mixSel||MXP.in);b.checked?S.add(b.dataset.mx):S.delete(b.dataset.mx);store.mixSel=[...S];save();re();const n=$('mxPick').querySelector(`[data-mx="${b.dataset.mx}"]`);if(n)n.focus({preventScroll:true})});
  $('mxPick').addEventListener('click',e=>{const b=e.target.closest('[data-mxdel]');if(!b)return;e.preventDefault();store.mixOwn=mxOwn().filter((_,i)=>i!==+b.dataset.mxdel);store.mixSel=(store.mixSel||[]).filter(x=>!x.startsWith('own'));save();re()});
  document.querySelectorAll('[data-mxp]').forEach(b=>b.addEventListener('click',()=>{store.mixSel=MXP[b.dataset.mxp].slice();if(b.dataset.mxp==='in'||b.dataset.mxp==='out')$('mxNet').value='raw';else $('mxNet').value='net';store.s_mxNet=$('mxNet').value;save();re()}));
  $('mxSave').addEventListener('click',()=>{const o=D&&mxInput(),n=$('mxName').value.trim();if(!o||o.err){$('mxMsg').textContent=o&&o.err||'Open a log first.';return}const r=Math.hypot(o.sc/o.c,o.sd/o.d);if(!(r<.5)){$('mxMsg').textContent='The errors of this window are too large for a sample. Measure longer.';return}
    store.mixOwn=[...mxOwn(),{n:n||`Sample ${mxOwn().length+1}, ${fmtT(WIN[0])}`,k:o.c/o.d,r:Math.max(r,.01),c:o.c,d:o.d}];save();$('mxName').value='';$('mxMsg').textContent=`Saved with k ${fmt(o.c/o.d,3)} ± ${fmt(100*r,2)} %${o.raw?' (raw values, so its background is part of it)':''}.`;re()})}
