/* ======================= calibration ======================= */
let CALPTS=Array.isArray(store.calPts)?store.calPts:[];
let CALCUR=null;   // {src:{n,L,tip}}
let CALRES=null;
function pickCalSrc(){const s=calSource($('clSrc').value);CALCUR=s?{src:s}:null;const el=$('clSrcInfo');
  if(!s){el.textContent=$('clSrc').value.trim()?'Not found. Pick a preset or any nuclide name such as Ba-133.':'';drawLive(true);return}
  const E=eMean(s.L),k0=predK(s.L,P0),kc=predK(s.L,curP());
  el.innerHTML=`${esc(s.tip)} Expected k ${esc(fmt(kc,3))}${CALMODEL==='fit'&&CALFIT?` with your calibration (default model ${esc(fmt(k0,3))})`:''}; dose-weighted mean energy ${esc(eStr(E))}.`;drawLive(true)}
function calMeasure(){const B=+$('lvBlk').value;const ls=lastSrcSeg();const s=ls==null?[]:recRows(REC.rows.filter(x=>x.ph==='src'&&x.seg===ls));const S=s.length>=10?blockStats(s,B):null;
  const bgr=recRows(REC.rows.filter(x=>x.ph==='bg'));let Bg=bgr.length>=10?blockStats(bgr,B):null,bl='background phase of this recording';
  if(!Bg&&store.liveBg){Bg=store.liveBg;bl=`saved background from ${new Date(store.liveBg.at).toLocaleString()}`}
  return {S,Bg,bl,k:S&&Bg?kStat(S,Bg):null}}
function lastSrcSeg(){for(let i=REC.rows.length-1;i>=0;i--)if(REC.rows[i].ph==='src')return REC.rows[i].seg;return null}
function renderCalLive(){const m=calMeasure(),el=$('clNow');if(CALSAVED&&PH!=='src')return;CALSAVED=false;
  if(!m.S&&!m.Bg){el.textContent='Not measured yet.';$('clSave').disabled=true;return}
  const p=[];if(m.Bg)p.push(`Background ${fmt(m.Bg.c,3)} cps, ${fmt(m.Bg.d,3)} µSv/h over ${fmtDur(m.Bg.T)} (${m.bl})`);else p.push('No background yet');
  if(m.S)p.push(`source ${fmt(m.S.c,3)} cps, ${fmt(m.S.d,3)} µSv/h over ${fmtDur(m.S.T)}`);else p.push('no source phase yet');
  let txt=p.join('; ')+'.';const k=m.k;
  if(k&&k.k){const rel=k.sk/k.k;txt+=` Net k ${fmt(k.k,3)} ± ${fmt(k.sk,2)} (±${(100*rel).toFixed(1)} %).`;
    if(!k.sig)txt+=' The source barely stands out from the background yet: move it closer or wait.';
    else if(rel>0.05){const more=m.S.T*((rel/0.05)**2-1);txt+=` About ${fmtDur(more)} more of source time for ±5 % (the background counts too).`}
    else txt+=' Precise enough.'}
  el.textContent=txt;$('clSave').disabled=!(k&&k.k&&k.sig&&CALCUR&&k.sk/k.k<0.25)}
function calSave(){const m=calMeasure(),k=m.k;if(!(k&&k.k&&CALCUR))return;
  CALPTS.push({n:CALCUR.src.n,L:CALCUR.src.L.map(l=>[+l[0].toFixed(1),+l[1].toPrecision(4)]),k:k.k,sk:k.sk,T:Math.round(m.S.T),Tb:Math.round(m.Bg.T),at:Date.now()});
  store.calPts=CALPTS;save();renderCalPts();drawCalChart();lvLog(`Calibration point saved: ${CALCUR.src.n}, k ${fmt(k.k,3)} ± ${fmt(k.sk,2)}`);
  if(PH==='src')setPhase('');$('clNow').textContent=`Saved ${CALCUR.src.n}: k ${fmt(k.k,3)} ± ${fmt(k.sk,2)}. For the next source: pick it above, put it in place, press Source. The background is reused.`;CALSAVED=true}
let CALSAVED=false;
function calAddHand(){const s=calSource($('clSrc').value),k=+$('clHk').value,sk=+$('clHs').value;if(!s){$('clSrcInfo').textContent='Choose the source first.';return}
  if(!(k>0&&sk>0)){$('clSrcInfo').textContent='Enter k and its uncertainty, both above zero.';return}
  CALPTS.push({n:s.n,L:s.L.map(l=>[+l[0].toFixed(1),+l[1].toPrecision(4)]),k,sk,hand:true,at:Date.now()});store.calPts=CALPTS;save();$('clHk').value='';$('clHs').value='';renderCalPts()}
function renderCalPts(){const p=CALRES&&CALRES.p;
  $('clBody').innerHTML=CALPTS.length?CALPTS.map((q,i)=>{const k0=predK(q.L,P0),kf=p?predK(q.L,p):null,r=kf?(q.k-kf)/q.sk:(q.k-k0)/q.sk;
    return `<tr><td><b>${esc(q.n)}</b><div class="mute small">${q.hand?'entered by hand':esc(fmtDur(q.T)+' source, '+fmtDur(q.Tb)+' background')} · ${esc(new Date(q.at).toLocaleDateString())}</div></td><td class="k">${esc(fmt(q.k,3))} ± ${esc(fmt(q.sk,2))}</td><td>${esc(fmt(k0,3))}</td><td>${kf?esc(fmt(kf,3)):'–'}</td><td>${esc((r>=0?'+':'')+(Math.round(r*10)/10||0).toFixed(1))} σ</td><td><button data-cdel="${i}" aria-label="Remove ${esc(q.n)}">✕</button></td></tr>`}).join(''):'<tr><td colspan="6" class="mute">No calibration points yet.</td></tr>';
  $('clFit').disabled=!CALPTS.length;renderCalState()}
function renderCalState(){const f=CALFIT;
  $('clState').innerHTML=CALMODEL==='fit'&&f?`In use: <b>your calibration</b> from ${esc(new Date(f.at).toLocaleString())}, ${f.n} source${f.n>1?'s':''}: threshold ${esc(f.p.T.toFixed(1))} keV, tilt ${esc(f.p.g.toFixed(3))}, scale ${esc(f.p.m.toFixed(3))}.`:
    `In use: <b>${esc(modelName())}</b>${f?`. Your last calibration (${esc(new Date(f.at).toLocaleDateString())}) is saved; pick it in the energy model list or fit again.`:'.'}`;
  $('clReset').disabled=CALMODEL==='sim';$('clUse').hidden=!(f&&CALMODEL!=='fit')}
function fitCal(pts){const P=pts.filter(q=>q.k>0&&q.sk>0&&q.L&&q.L.length);if(!P.length)return null;
  const g0=SIM.tiltGamma,PT=[20,10],PG=[g0,0.15],PM=0.3;
  const w=P.map(q=>(q.k/q.sk)**2),lk=P.map(q=>Math.log(q.k));
  const ev=(T,g)=>{const a=P.map((q,i)=>lk[i]-Math.log(predK(q.L,{T,g,m:1})||1e-9));let sw=1/PM**2,sa=0;a.forEach((x,i)=>{sw+=w[i];sa+=w[i]*x});const lm=sa/sw;
    let cd=0;a.forEach((x,i)=>{cd+=w[i]*(x-lm)**2});return {chi:cd+(lm/PM)**2+((T-PT[0])/PT[1])**2+((g-PG[0])/PG[1])**2,cd,lm,sw}};
  let best=null;const grid=[];for(let T=0;T<=60;T+=1){const row=[];for(let g=-0.4;g<=0.5001;g+=0.02){const r=ev(T,g);r.T=T;r.g=g;row.push(r);if(!best||r.chi<best.chi)best=r}grid.push(row)}
  for(let T=best.T-1;T<=best.T+1;T+=0.1)for(let g=best.g-0.02;g<=best.g+0.02;g+=0.002){if(T<0||T>60)continue;const r=ev(T,g);if(r.chi<best.chi){r.T=T;r.g=g;best=r}}
  const cut=best.chi+1;let Tl=99,Th=-1,Gl=9,Gh=-9;for(const row of grid)for(const r of row)if(r.chi<=cut+0.3){Tl=Math.min(Tl,r.T);Th=Math.max(Th,r.T);Gl=Math.min(Gl,r.g);Gh=Math.max(Gh,r.g)}
  const sT=Math.max(0.5,(Th-Tl)/2),sG=Math.max(0.01,(Gh-Gl)/2),sM=1/Math.sqrt(best.sw);
  return {p:{T:+best.T.toFixed(2),g:+best.g.toFixed(4),m:+Math.exp(best.lm).toFixed(4)},sT,sG,sM,chi2:best.cd,n:P.length,
    pinned:{T:sT<0.6*PT[1],g:sG<0.6*PG[1],m:sM<0.6*PM},at:Date.now()}}
function runFit(){CALRES=fitCal(CALPTS);if(!CALRES){$('clRes').textContent='Nothing to fit yet.';return}
  const r=CALRES,pin=(b,t)=>b?t:t+' (mostly from the prior: add a source that constrains it)';
  $('clRes').innerHTML=`<b>Fitted from ${r.n} source${r.n>1?'s':''}</b>: threshold ${esc(r.p.T.toFixed(1))} ± ${esc(r.sT.toFixed(1))} keV${r.pinned.T?'':' <span class="mute">(set mostly by the prior; Am-241 or Ba-133 would pin it down)</span>'}, tilt ${esc(r.p.g.toFixed(3))} ± ${esc(r.sG.toFixed(3))}${r.pinned.g?'':' <span class="mute">(prior; needs sources far apart in energy)</span>'}, scale ${esc(r.p.m.toFixed(3))} ± ${esc(r.sM.toFixed(3))}. χ² of the points ${esc(r.chi2.toFixed(1))} for ${r.n} point${r.n>1?'s':''}${r.n>3&&r.chi2/(r.n-3)>3?': the points disagree with each other more than their errors allow; check background, geometry and betas.':'.'} Saved and now used for all k → energy conversions.`;
  CALFIT={p:r.p,sT:r.sT,sG:r.sG,sM:r.sM,n:r.n,at:r.at,chi2:r.chi2};store.calFit=CALFIT;CALMODEL='fit';store.calModel='fit';save();syncModelSel();calChanged();renderCalPts();drawCalChart()}
function syncModelSel(){const o=$('calModel').querySelector('option[value=fit]');o.disabled=!CALFIT;o.textContent=CALFIT?`Your calibration (${new Date(CALFIT.at).toLocaleDateString()}, ${CALFIT.n} source${CALFIT.n>1?'s':''})`:'Your calibration (Live tab, none yet)';$('calModel').value=CALMODEL}
function resetModel(){CALMODEL='sim';store.calModel='sim';save();syncModelSel();calChanged();renderCalPts();drawCalChart();pickCalSrc()}
function useSaved(){if(!CALFIT)return;CALMODEL='fit';store.calModel='fit';save();syncModelSel();calChanged();renderCalPts();drawCalChart();pickCalSrc()}
function drawCalChart(){const el=$('clChart');if(!el)return;const Es=[];for(let e=30;e<=3000;e*=1.04)Es.push(e);
  const d0=Es.map(E=>kDet(E,P0)||null),df=CALFIT?Es.map(E=>kDet(E,CALFIT.p)||null):Es.map(()=>null);
  const pts=CALPTS.map(q=>({E:eMean(q.L),k:q.k,sk:q.sk}));
  mount('clChart',{height:260,scales:{x:{time:false,distr:3,log:10},y:{distr:3,log:10,range:[1,200]}},
    series:[{},{label:'Default model',stroke:C.mute,width:1.5,dash:[5,4],value:(u,v)=>v==null?'–':fmt(v,3)},{label:'Your calibration',stroke:C.nat,width:2,value:(u,v)=>v==null?'–':fmt(v,3)}],
    axes:[{...ax(),label:'Energy, keV (points: dose-weighted mean of the source)',values:(u,v)=>v.map(x=>x==null?'':fmt(x,2))},{...ax(),label:'k',size:44}],
    hooks:{draw:[u=>clip(u,ctx=>{for(const p of pts){if(!(p.E>0))continue;const x=u.valToPos(p.E,'x',true),y=u.valToPos(p.k,'y',true),y0=u.valToPos(Math.max(1,p.k-p.sk),'y',true),y1=u.valToPos(p.k+p.sk,'y',true);
      ctx.strokeStyle=C.acc;ctx.fillStyle=C.acc;ctx.lineWidth=1.5*devicePixelRatio;ctx.beginPath();ctx.moveTo(x,y0);ctx.lineTo(x,y1);ctx.stroke();ctx.beginPath();ctx.arc(x,y,4*devicePixelRatio,0,7);ctx.fill()}})]}},[Es,d0,df])}
