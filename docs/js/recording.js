/* ======================= recording ======================= */
const MON={rt:[],raw:[]};            // last 15 minutes, always
let REC={on:false,t0:0,t1:0,rows:[],ph:'',phases:[]};
let PH='',SEG=0;                       // phase applied to new rows ('', 'bg', 'src') and its segment number
let warnedUnknown=false;
function ingest(recs){const now=Date.now();
  for(const r of recs){
    if(r.k==='rt'||r.k==='raw'){if(!(isFinite(r.c)&&isFinite(r.d)))continue;const row={t:r.t,s:r.k,c:Math.max(0,r.c),d:Math.max(0,r.d),ce:r.ce,de:r.de,ph:PH,seg:SEG};
      const m=MON[r.k];m.push(row);while(m.length&&m[0].t<now-900000)m.shift();
      if(r.k==='rt'){LV.last=row;METERS.forEach(mt=>mt.set(mt.key==='c'?row.c:row.d))}
      if(REC.on)REC.rows.push(row)}
    else if(r.k==='rare'){LV.bat=r.bat;LV.temp=r.temp}
    else if(r.k==='ev'){lvLog('Device event: '+(EVN[r.e]||'#'+r.e))}
}
  if(recs.length&&!LV.rawSeen&&MON.raw.length>2){LV.rawSeen=true;lvLog('The device sends raw 1-second readings; recordings use those.')}
  liveTick()}
// rows of the stream used for statistics: raw 1-s readings if the device sends them, else the smoothed real-time values
function recRows(rows){const raw=rows.filter(r=>r.s==='raw');return raw.length>=Math.max(3,0.3*rows.filter(r=>r.s==='rt').length)?raw:rows.filter(r=>r.s==='rt')}
function withDt(rows){const out=[];if(!rows.length)return out;const gaps=[];for(let i=1;i<rows.length;i++)gaps.push(rows[i].t-rows[i-1].t);gaps.sort((a,b)=>a-b);
  const med=gaps.length?gaps[gaps.length>>1]:1000;for(let i=0;i<rows.length;i++){const g=i?rows[i].t-rows[i-1].t:med;out.push({...rows[i],dt:Math.min(Math.max(g,0),3*med)/1000})}return out}
// mean count and dose rate of a set of rows, with standard errors from block-to-block scatter (block = B seconds)
function blockStats(rows,B){rows=withDt(rows);if(!rows.length)return null;const bl=[];let cur=null;
  for(const r of rows){if(!cur||r.t-cur.t0>=B*1000){cur={t0:r.t,T:0,C:0,D:0};bl.push(cur)}cur.T+=r.dt;cur.C+=r.c*r.dt;cur.D+=r.d*r.dt}
  const T=bl.reduce((s,b)=>s+b.T,0);if(!(T>0))return null;const c=bl.reduce((s,b)=>s+b.C,0)/T,d=bl.reduce((s,b)=>s+b.D,0)/T;
  const full=bl.filter(b=>b.T>=0.6*B);let sc,sd,cv;
  if(full.length>=4){const n=full.length,m=(f)=>full.reduce((s,b)=>s+f(b),0)/n,mc=m(b=>b.C/b.T),md=m(b=>b.D/b.T);
    sc=Math.sqrt(m(b=>(b.C/b.T-mc)**2)*n/(n-1)/n);sd=Math.sqrt(m(b=>(b.D/b.T-md)**2)*n/(n-1)/n);cv=m(b=>(b.C/b.T-mc)*(b.D/b.T-md))*n/(n-1)/n}
  // too few blocks to see the scatter: counting noise, plus one count's share of the dose varying by about its own size,
  // which makes the error of k one over the square root of the counts (the original took both as fully linked: no error at all)
  else{sc=Math.sqrt(c/T);sd=c>0?Math.SQRT2*d*sc/c:0;cv=c>0?sc*sc*d/c:0}
  const pf=Math.sqrt(Math.max(c,0.01)/T);if(sc<pf){const f=pf/sc||1;sc=pf;sd=Math.max(sd,d/Math.max(c,1e-9)*pf);cv*=f}
  return {T,c,d,sc,sd,cv,bl,n:full.length}}
function kStat(S,Bg){if(!S)return null;const b=Bg||{c:0,d:0,sc:0,sd:0,cv:0};const num=S.c-b.c,den=S.d-b.d;
  const vn=S.sc**2+b.sc**2,vd=S.sd**2+b.sd**2,cv=(S.cv||0)+(b.cv||0);if(!(den>0)||!(num>0))return {num,den,k:null,sk:null,sig:false};
  const k=num/den,sk=k*Math.sqrt(Math.max(0,vn/num**2+vd/den**2-2*cv/(num*den)));return {num,den,k,sk,sig:den>2*Math.sqrt(vd)&&num>2*Math.sqrt(vn)}}
function bgStat(){const m=$('lvBg').value;
  if(m==='rec'){const r=recRows(REC.rows.filter(x=>x.ph==='bg'));const s=r.length>=10?blockStats(r,+$('lvBlk').value):null;if(s)return {...s,label:'background phase of this recording'};
    if(store.liveBg)return {...store.liveBg,label:`saved background from ${new Date(store.liveBg.at).toLocaleString()}`};return null}
  if(m==='log'&&BG&&BG.d>0)return {c:BG.c,d:BG.d,sc:BG.sc||0,sd:BG.sd||0,cv:0,label:'background from the Analysis tab'};
  return null}
