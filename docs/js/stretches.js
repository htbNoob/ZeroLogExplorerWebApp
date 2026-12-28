/* ---------- steady stretches (PELT change points on Poisson counts) ---------- */
let SEGS=[],PLACES=[];
const PCOL=['#2f5bd3','#e0115f','#13a07b','#f08c00','#7b4dd6','#0aa2c0','#b5651d','#6b7280','#d14d9b','#4d7c0f'];
const pLabel=i=>String.fromCharCode(65+i%26)+(i>=26?Math.floor(i/26)+1:'');
function findSegments(){
  const n=D.n,m=4,beta=(+$('segSens').value||20)*Math.log(n);
  const N=new Float64Array(n+1),T=new Float64Array(n+1);
  for(let i=0;i<n;i++){N[i+1]=N[i]+Math.max(D.cps[i],0)*D.w[i];T[i+1]=T[i]+D.w[i]}
  const C=(s,t)=>{const a=N[t]-N[s],b=T[t]-T[s];return a>0&&b>0?-a*Math.log(a/b):0};
  const F=new Float64Array(n+1),last=new Int32Array(n+1);F[0]=-beta;for(let t=1;t<m&&t<=n;t++)F[t]=Infinity;
  let R=[0];
  for(let t=m;t<=n;t++){
    let best=Infinity,bs=0;
    for(const s of R){if(t-s<m)continue;const v=F[s]+C(s,t)+beta;if(v<best){best=v;bs=s}}
    F[t]=best;last[t]=bs;
    const nr=[];for(const s of R){if(t-s<m||F[s]+C(s,t)<=best)nr.push(s)}nr.push(t);R=nr;
  }
  const cuts=[];let t=n;while(t>0){const s=last[t];cuts.push([s,t-1]);t=s}cuts.reverse();
  for(const e of EPS)if(e.z)for(const x of [e.i0,e.i1+1]){const q=cuts.findIndex(c=>c[0]<x&&x<=c[1]);if(q>=0){const [a,b]=cuts[q];cuts.splice(q,1,[a,x-1],[x,b])}}
  SEGS=cuts.map(([i0,i1])=>{const a=acc();for(let i=i0;i<=i1;i++)add(a,i);return {i0,i1,t0:D.t[i0]-D.w[i0],t1:D.t[i1],s:fin(a),place:null}});
  clusterPlaces();
}
function clusterPlaces(){
  const cand=SEGS.filter(g=>g.s&&g.s.T>=1200&&g.s.c>0).sort((a,b)=>b.s.T-a.s.T);const P=[];
  for(const g of cand){
    const lc=Math.log(g.s.c),slc=g.s.sc/g.s.c;let best=null,bd=Infinity;
    for(const p of P){const dl=Math.abs(lc-p.lc),tol=Math.max(0.07,3*Math.hypot(slc,p.slc));if(dl>tol)continue;
      if(g.s.k!=null&&p.k!=null&&Math.abs(g.s.k-p.k)>3*Math.hypot(g.s.sk||0,p.sk||0)+0.15*p.k)continue;
      if(dl/tol<bd){bd=dl/tol;best=p}}
    if(!best){best={lc,slc,k:g.s.k,sk:g.s.sk,members:[]};P.push(best)}
    best.members.push(g);
  }
  for(const p of P){const a=acc();for(const g of p.members)for(let i=g.i0;i<=g.i1;i++)add(a,i);p.s=fin(a)}
  P.sort((a,b)=>b.s.T-a.s.T);
  for(const g of SEGS)g.place=null;
  P.forEach((p,i)=>{p.id=i;for(const g of p.members)g.place=i});
  PLACES=P;
}
const dotH=i=>i==null?'<span class="mute">–</span>':`<span class="dot" style="background:${PCOL[i%PCOL.length]}"></span>${pLabel(i)}`;
function renderSegments(){
  const min=+$('segMin').value;
  const vis=SEGS.map((g,i)=>[g,i]).filter(([g])=>g.s&&g.s.T>=min&&g.t1>WIN[0]&&g.t0<WIN[1]);
  const shown=vis.slice(-300);
  $('segInfo').textContent=`${SEGS.length} stretches in the whole log, ${vis.length} of at least ${fmtDur(min)} in the analysis window${vis.length>300?'; the latest 300 are listed':''}.`;
  $('segBody').innerHTML=shown.length?shown.map(([g,i])=>`<tr tabindex="0" data-s="${i}"><td>${esc(fmtT(g.t0))}</td><td>${esc(fmtDur(g.s.T))}</td><td>${esc(fmt(g.s.c,3))}</td><td>${g.s.d>0?esc(fmt(g.s.d,2)):'≈ 0'}</td><td class="k">${g.s.k==null?'–':esc(fmt(g.s.k)+' ± '+fmt(g.s.sk,2))}</td><td>${g.s.k==null?'–':esc(eText(g.s.k))}</td><td>${dotH(g.place)}</td></tr>`).join(''):'<tr><td colspan="7" class="mute">No stretches this long in the window.</td></tr>';
}
function renderPlaces(){
  $('plBody').innerHTML=PLACES.length?PLACES.map(p=>`<tr><td>${dotH(p.id)}</td><td>${p.members.length}</td><td>${esc(fmtDur(p.s.T))}</td><td>${esc(fmt(p.s.c,3))}</td><td>${p.s.d>0?esc(fmt(p.s.d,2)):'≈ 0'}</td><td class="k">${p.s.k==null?'–':esc(fmt(p.s.k)+' ± '+fmt(p.s.sk,2))}</td></tr>`).join(''):'<tr><td colspan="6" class="mute">No stretches of 20 minutes or more.</td></tr>';
}

/* ---------- k distribution ---------- */
function drawKHist(){
  const L=+$('khInt').value,axM=$('khAx').value,useNet=$('khNet').value==='net'&&BG,ly=+$('khY').value;
  const pts=[];let lost=0;
  for(let t=WIN[0];t<WIN[1];t+=L){const s=stats(t,Math.min(t+L,WIN[1]));if(!s||s.T<0.5*Math.min(L,WIN[1]-t))continue;
    const v=useNet?net(s,BG):{k:s.k,sk:s.sk,sig:s.k!=null};if(!v||!v.sig||!(v.k>0)||!(v.sk>0)){lost+=s.T;continue}
    pts.push({x:Math.log10(v.k),sx:v.sk/(v.k*Math.LN10),w:s.T/3600,t0:t,t1:Math.min(t+L,WIN[1]),c:s.c,d:s.d,k:v.k})}
  $('khList').innerHTML='';$('khOut').innerHTML='';
  const el=$('kh');
  if(pts.length<3){if(charts.kh){charts.kh.destroy();delete charts.kh}el.innerHTML='<div class="empty">Too few intervals with a usable k. Try a longer window or a longer interval.</div>';$('khNote').textContent='';return}
  const tot=pts.reduce((a,p)=>a+p.w,0);
  // centre on the time-weighted median, so a few wild intervals don't pull it
  const wq=(arr,q)=>{const a=arr.slice().sort((u,v)=>u[0]-v[0]);const W=a.reduce((s,e)=>s+e[1],0);let c=0;for(const e of a){c+=e[1];if(c>=q*W)return e[0]}return a[a.length-1][0]};
  const xm=wq(pts.map(p=>[p.x,p.w]),0.5);
  const xs=pts.map(p=>p.x).sort((a,b)=>a-b);
  const cm=getCmp(),cx=cm&&cm.k>0?Math.log10(cm.k):null;
  // full range: the rare intervals far from the peak are the interesting ones
  let lo=Math.max(Math.min(xs[0],xm-0.3)-0.02,-2),hi=Math.min(Math.max(xs[xs.length-1],xm+0.3)+0.02,4);
  if(cx!=null){lo=Math.max(Math.min(lo,cx-0.15),-2);hi=Math.min(Math.max(hi,cx+0.15),4)}
  const nb=binsOf('khB',50),bw=(hi-lo)/nb,h=new Array(nb).fill(0),e=new Array(nb).fill(0),ce=new Array(nb).fill(0),h2=new Array(nb).fill(0),mem=Array.from({length:nb},()=>[]);let out=0;
  for(const p of pts){const b=Math.floor((p.x-lo)/bw);if(b<0||b>=nb){out+=p.w;continue}h[b]+=p.w;h2[b]+=p.w*p.w;mem[b].push(p)}
  for(let b=0;b<nb;b++){const x=lo+(b+0.5)*bw;let v=0;let w=0;for(const p of pts){const g=p.w*bw/(p.sx*Math.sqrt(2*Math.PI));v+=g*Math.exp(-0.5*((x-xm)/p.sx)**2);if(cx!=null)w+=g*Math.exp(-0.5*((x-cx)/p.sx)**2)}e[b]=v;ce[b]=w}
  // energy axis: log E = (log k - a)/b, i.e. a mirrored, stretched copy of the k axis
  const toAx=x=>{if(axM!=='E'||!fit)return x;const E=kToE(10**x);return E>0?Math.log10(E):x};
  const emax=Math.max(...e);
  let X=h.map((_,b)=>toAx(lo+(b+0.5)*bw)),H=ly===3?h.map(v=>v>0?v:null):h.slice(),Ex=ly===3?e.map(v=>v>emax*1e-4?v:null):e.slice(),Cx=ly===3?ce.map(v=>v>emax*1e-4?v:null):ce.slice(),M=mem.slice();const er=h.map((v,b)=>weightErr(v,h2[b]));
  if(axM==='E'&&fit){X.reverse();H.reverse();Ex.reverse();Cx.reverse();M.reverse();er.reverse()}const y0=er.map(e=>e[0]),y1=er.map(e=>e[1]);
  const lab=v=>{const r=10**v;return axM==='E'?(r>=1000?+(r/1000).toFixed(r>=10000?0:1)+' MeV':Math.round(r)+' keV'):fmt(r,2)};
  const uk=mount('kh',{height:300,scales:{x:{time:false,range:(()=>{const a=Math.abs(X[1]-X[0]),b=Math.abs(X[nb-1]-X[nb-2]);return [X[0]-0.9*a,X[nb-1]+0.9*b]})()},y:{distr:ly,log:10,range:errRange(y0,y1,[...H,...Ex,...(cm?Cx:[])],ly===3)}},
    series:[{value:(u,v)=>v==null?'–':(axM==='E'?'≈ ':'k ')+lab(v)},
      {label:'Time',...barStyle(),paths:uPlot.paths.bars({size:[0.9,100]}),points:{show:false},value:(u,v,s,i)=>!v?'–':fmtDur(v*3600)+spanDur(y0[i],y1[i])},
      {label:'Noise only',stroke:C.ink,width:2,points:{show:false},value:(u,v)=>v==null?'–':fmtDur(v*3600)},
      ...(cm?[{label:'If it were: '+cm.name,stroke:C.nat,width:2,dash:[7,4],points:{show:false},value:(u,v)=>v==null?'–':fmtDur(v*3600)}]:[])],
    axes:[{...ax(),label:axM==='E'?'≈ energy (log scale)':'k, cps per µSv/h (log scale)',values:(u,v)=>axM!=='E'?v.map(a=>a==null?'':lab(a)):v.map((a,i)=>a==null?'':10**a<100?(v[i+1]!=null&&10**v[i+1]>=100?'< 100 keV':''):10**a>3000?(i&&10**v[i-1]<=3000?'> 3 MeV':''):lab(a))},{...ax(),size:52,label:'hours',values:(u,v)=>v.map(a=>a==null?'':fmt(a,2))}],
    hooks:{draw:[u=>errBars(u,{x:X,y:H.map(v=>v||null),y0,y1,col:C.cps,dot:2.6}),u=>{if(cx==null)return;clip(u,ctx=>{const px=u.valToPos(toAx(cx),'x',true);ctx.strokeStyle=C.nat;ctx.lineWidth=2*devicePixelRatio;ctx.beginPath();ctx.moveTo(px,u.bbox.top);ctx.lineTo(px,u.bbox.top+u.bbox.height);ctx.stroke()})}]},
    cursor:{drag:{x:false,y:false}}},cm?[X,H,Ex,Cx]:[X,H,Ex]);
  uk.over.addEventListener('click',()=>{const b=uk.cursor.idx;if(b==null||!M[b].length)return;const xb=X[b],hw=Math.abs(X[1]-X[0])/2;listRuns('khList',M[b],`${axM==='E'?'≈ ':'k '}${lab(Math.min(xb-hw,xb+hw))} – ${lab(Math.max(xb-hw,xb+hw))}`)});
  // intervals that sit far from the bulk, measured in their own error bars
  const odd=pts.map(p=>({...p,z:Math.abs(p.x-xm)/p.sx})).filter(p=>p.z>3);
  if(odd.length)listRuns('khOut',odd,'Intervals that don\'t fit the rest (more than 3σ from the median k)',true);
  // how much wider than noise?
  // robust widths: interquartile range of the k values against the typical per-interval error
  const sObs=(wq(pts.map(p=>[p.x,p.w]),0.75)-wq(pts.map(p=>[p.x,p.w]),0.25))/1.349,sN=wq(pts.map(p=>[p.sx,p.w]),0.5);
  const r=sN>0?sObs/sN:0;
  const oT=odd.reduce((a,p)=>a+p.w,0);
  $('khNote').textContent=`${pts.length} intervals, ${fmtDur(tot*3600)} in total${out>0?`, ${fmtDur(out*3600)} outside the plotted range`:''}. Spread is ${r.toFixed(1)}× what counting noise alone would give: `+(oT>0.02*tot&&r<1.4?`the bulk fits one steady field, but ${fmtDur(oT*3600)} lie more than 3σ away, so there was at least one other field in this window (listed below).`:r<1.4?'consistent with one steady field; longer intervals will narrow it.':r<2.5?'somewhat wider than noise, so the field probably changed a little.':'clearly wider than noise, so the field changed during the window (moving, several sources, shielding).')+(lost>0.02*tot*3600?useNet?` Another ${fmtDur(lost)} are missing here, because they do not stand out from the background.`:` Another ${fmtDur(lost)} are missing here: their dose rate reads zero, so they have no k. This favours low k and high energies; longer intervals lose less.`:'');
}
