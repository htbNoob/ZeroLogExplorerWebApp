/* ---------- colours & charts ---------- */
let C={};
function colors(){const p=document.createElement('span');document.body.appendChild(p);const g=v=>{p.style.color=`var(${v})`;return getComputedStyle(p).color};
  C={ink:g('--ink'),mute:g('--mute'),grid:g('--grid'),cps:g('--cps'),dose:g('--dose'),temp:g('--temp'),acc:g('--acc'),line:g('--line'),nat:g('--nat'),panel:g('--panel'),warn:g('--warn')};p.remove()}
// on log axes only the round values get a line
const round=(u,sp,i)=>{const s=u.scales[u.axes[i].scale];if(s.distr!==3)return sp;const few=s.max/s.min<30;return sp.map(v=>v==null?null:few?([1,2,5].includes(mant(v))?v:null):mant(v)===1?v:null)};
// ticks for a log axis that covers less than two decades
function logTicks(lo,hi){const M=[[1],[1,2,5],[1,1.5,2,3,5,7],[1,1.2,1.5,2,2.5,3,4,5,6,8],[1,1.1,1.2,1.3,1.4,1.5,1.6,1.8,2,2.2,2.5,2.8,3,3.5,4,4.5,5,5.5,6,7,8,9]];let out=[];
  for(const m of M){out=[];for(let e=Math.floor(Math.log10(lo));e<=Math.log10(hi);e++)for(const x of m){const v=+(x*10**e).toPrecision(3);if(v>=lo&&v<=hi)out.push(v)}if(out.length>=5)break}return out}
const ax=()=>({stroke:C.mute,grid:{stroke:C.grid,width:1,filter:round},ticks:{stroke:C.grid,width:1,size:4,filter:round},filter:round,gap:4,labelSize:20,labelGap:2,font:'12px '+FONT,labelFont:'12px '+FONT});
const charts={};
const ro=new ResizeObserver(es=>{for(const e of es){const u=e.target._u;if(u&&e.target.clientWidth)u.setSize({width:e.target.clientWidth,height:e.target._h})}});
// chart heights: [wide screen, phone]
const HEIGHT={tl:[262,250],kc:[250,230],sc:[290,270],dc:[250,240],hc:[260,240],kh:[290,260],hyc:[230,220],simSpec:[260,230],simResp:[290,250],lbSpec:[250,230],lbScan:[250,230],lvT:[240,230],lvKH:[220,210],clChart:[250,230],geoT:[250,250],geoRefT:[170,170]};
const TIMEAXIS=[[31536000,'{YYYY}',null,null,null,null,null,null,1],[2419200,'{MMM}','\n{YYYY}',null,null,null,null,null,1],[86400,'{D} {MMM}','\n{YYYY}',null,null,null,null,null,1],[3600,'{HH}:{mm}','\n{D} {MMM} {YYYY}',null,'\n{D} {MMM}',null,null,null,1],[60,'{HH}:{mm}','\n{D} {MMM} {YYYY}',null,'\n{D} {MMM}',null,null,null,1],[1,':{ss}','\n{D} {MMM} {HH}:{mm}',null,'\n{D} {MMM} {HH}:{mm}',null,'\n{HH}:{mm}',null,1],[0.001,':{ss}.{fff}','\n{D} {MMM} {HH}:{mm}',null,'\n{D} {MMM} {HH}:{mm}',null,'\n{HH}:{mm}',null,1]];
const narrow=()=>matchMedia('(max-width:700px)').matches;
function mount(id,opts,data){const el=$(id);if(charts[id]){charts[id].destroy();}el.innerHTML='';if(HEIGHT[id])opts.height=HEIGHT[id][narrow()?1:0];if(opts.scales.x.time){opts.axes[0].values=TIMEAXIS;opts.series[0]={label:'Time',value:'{D} {MMM} {HH}:{mm}'}}else{if(opts.axes[0].size==null)opts.axes[0].size=24;const s0=opts.series[0];if(!s0.label)opts.series[0]={...s0,label:opts.axes[0].label?opts.axes[0].label.replace(/^≈ /,'').split(/[,(]/)[0].trim():'Hour'}}el._h=opts.height;const u=new uPlot({...opts,width:el.clientWidth||600},data,el);el._u=u;charts[id]=u;ro.observe(el);return u}
const clip=(u,f)=>{const c=u.ctx;c.save();c.beginPath();c.rect(u.bbox.left,u.bbox.top,u.bbox.width,u.bbox.height);c.clip();f(c);c.restore()};

// Count rate and dose rate have different units, so they never share one plot area: each gets its own lane in the
// same chart, one above the other, with a common time axis. A lane is made by stretching the scale beyond the data.
const LANEGAP=0.16;
function laneScale(i,n,log){const f=(u,a,b,key)=>{const N=typeof n==='function'?n():n;
    if(a==null||b==null||!isFinite(a)||!isFinite(b)){a=log?1:0;b=log?10:1}
    if(log){a=Math.log10(a);b=Math.log10(b);if(b-a<0.4){const m=(a+b)/2;a=m-0.2;b=m+0.2}}else if(!(b-a>1e-9*Math.abs(b))){const m=Math.abs(b)||1;a-=0.1*m;b+=0.1*m}
    const p=0.05*(b-a);a-=p;b+=p;const s=(b-a)*(1+LANEGAP),lo=a-(N-1-i)*s,hi=b+i*s;
    (u._lane=u._lane||{})[key]=log?[10**a,10**b]:[a,b];return log?[10**lo,10**hi]:[lo,hi]};
  return log?{distr:3,log:10,range:f}:{range:f}}
const mant=v=>{const e=Math.floor(Math.log10(v)+1e-9);return Math.round(v/10**e*10)/10};
function laneAxis(scale,log,o){const keep=(u,sp)=>{const L=u._lane&&u._lane[scale];if(!L)return sp;const s=u.scales[scale],px=log?u.bbox.height/devicePixelRatio/Math.log10(s.max/s.min):0,ok=px>125?[1,1.5,2,3,4,5,7]:px>48?[1,2,5]:[1];
    return sp.map(v=>v!=null&&v>=L[0]&&v<=L[1]&&(!log||ok.includes(mant(v)))?v:null)};
  const a=ax();return {...a,scale,size:46,filter:keep,grid:{...a.grid,filter:keep},ticks:{...a.ticks,filter:keep},values:(u,sp)=>sp.map(v=>v==null?'':String(+v.toPrecision(3))),...o}}
// name of each lane inside the plot, with a colour mark
function laneNames(L){return u=>{const g=u.ctx,r=devicePixelRatio;g.save();g.font=`500 ${12*r}px ${FONT}`;g.textBaseline='middle';g.textAlign='left';
  for(const [scale,name,col] of L){const q=u._lane&&u._lane[scale];if(!q)continue;const y=u.valToPos(q[1],scale,true),x=u.bbox.left+6*r;const w=g.measureText(name).width;
    g.fillStyle=C.panel;g.globalAlpha=0.82;g.fillRect(x-3*r,y-1*r,w+24*r,16*r);g.globalAlpha=1;g.fillStyle=col;g.fillRect(x,y+5.5*r,12*r,3*r);g.fillStyle=C.ink;g.fillText(name,x+16*r,y+7*r)}
  g.restore()}}

let tlRange=null,suppress=false;
// centred running mean (N records around each point): a trailing one would draw every change late
function smoothArr(src,N){if(N<=1)return src;const n=D.n,h=N>>1,o=new Array(n);let sw=0,sx=0,a=0,b=-1;
  for(let i=0;i<n;i++){while(b<Math.min(n-1,i+h)){b++;sw+=D.w[b];sx+=D.w[b]*src[b]}while(a<i-h){sw-=D.w[a];sx-=D.w[a]*src[a];a++}o[i]=sw>0?sx/sw:null}return o}
function drawTimeline(){
  const N=+$('smooth').value,lg=+$('tlLog').value;
  const pos=v=>lg===3&&!(v>0)?null:v;
  const c=smoothArr(D.cps,N).map(pos),d=smoothArr(D.dr,N).map(pos);
  const wT=$('showT').checked,nl=wT?3:2,log=lg===3;
  const u=mount('tl',{
    height:300,
    scales:{x:{time:true},cps:laneScale(0,nl,log),dr:laneScale(1,nl,log),T:laneScale(2,3,false)},
    series:[{},
      {label:'Count rate',scale:'cps',stroke:C.cps,width:1.4,value:(u,v)=>v==null?'–':fmt(v)+' cps'},
      {label:'Dose rate',scale:'dr',stroke:C.dose,width:1.4,value:(u,v)=>v==null?'–':fmt(v)+' µSv/h'},
      {label:'Temp',scale:'T',stroke:C.temp,width:1,show:$('showT').checked,value:(u,v)=>v==null?'–':v.toFixed(1)+' °C'}],
    axes:[ax(),laneAxis('cps',log,{size:0}),laneAxis('dr',log),laneAxis('T',false,{size:0,show:wT})],
    cursor:{drag:{x:true,y:false}},
    hooks:{
      drawAxes:[u=>clip(u,ctx=>{ctx.fillStyle=C.acc;ctx.globalAlpha=0.13;for(const e of EPS){const x0=u.valToPos(e.t0,'x',true),x1=u.valToPos(e.t1,'x',true);ctx.fillRect(Math.min(x0,x1-3),u.bbox.top,Math.max(x1-x0,3),u.bbox.height)}
        ctx.globalAlpha=0.1;ctx.fillStyle=C.ink;const x0=u.valToPos(WIN[0],'x',true),x1=u.valToPos(WIN[1],'x',true);if(WIN[1]>WIN[0]&&(WIN[0]>D.t[0]||WIN[1]<D.t[D.n-1])){ctx.fillRect(u.bbox.left,u.bbox.top,x0-u.bbox.left,u.bbox.height);ctx.fillRect(x1,u.bbox.top,u.bbox.left+u.bbox.width-x1,u.bbox.height)}})],
      draw:[u=>clip(u,ctx=>{const hh=6*devicePixelRatio,yb=u.bbox.top+u.bbox.height-hh;for(const g of SEGS){if(g.place==null)continue;const x0=u.valToPos(g.t0,'x',true),x1=u.valToPos(g.t1,'x',true);if(x1<u.bbox.left||x0>u.bbox.left+u.bbox.width)continue;ctx.fillStyle=PCOL[g.place%PCOL.length];ctx.fillRect(x0,yb,Math.max(x1-x0,1),hh)}ctx.strokeStyle=C.acc;ctx.lineWidth=devicePixelRatio;ctx.globalAlpha=0.7;for(const e of EV){if(!/alarm/i.test(e.n))continue;const x=Math.round(u.valToPos(e.t,'x',true))+0.5;ctx.beginPath();ctx.moveTo(x,u.bbox.top);ctx.lineTo(x,u.bbox.top+u.bbox.height*0.12);ctx.stroke()}}),laneNames([['cps','Count rate, cps',C.cps],['dr','Dose rate, µSv/h',C.dose],...(wT?[['T','Temperature, °C',C.temp]]:[])])],
      setScale:[(u,k)=>{const s=u.scales.x;if(k==='x'&&!suppress&&s.min!=null&&isFinite(s.min)&&isFinite(s.max))tlRange=[s.min,s.max]}]
    }
  },[Array.from(D.t),c,d,D.temp]);
  if(tlRange&&isFinite(tlRange[0])&&isFinite(tlRange[1])){suppress=true;u.setScale('x',{min:tlRange[0],max:tlRange[1]});suppress=false}
}

let binsCache=[];
function computeBins(bg){
  const size=+$('bin').value;const off=s=>-new Date(s*1000).getTimezoneOffset()*60;
  const map=new Map();
  for(let i=lb(WIN[0]);i<D.n&&D.t[i]<WIN[1];i++){const t=D.t[i];const key=Math.floor((t+off(t))/size);let a=map.get(key);if(!a){a=acc();a.key=key;map.set(key,a)}add(a,i)}
  const out=[];for(const a of map.values()){const s=fin(a);if(!s)continue;const st=a.key*size-off(a.key*size);s.x=st+size/2;s.start=st;s.net=net(s,bg);out.push(s)}
  out.sort((a,b)=>a.x-b.x);binsCache=out;return out;
}
function drawK(bins){
  const mode=$('kMode').value,useNet=$('kNet').value==='net';
  const x=[],y=[],lo=[],hi=[];
  for(const b of bins){const v=useNet?b.net:{k:b.k,sk:b.sk,sig:b.k!=null};let k=v&&v.sig?v.k:null,sk=v?v.sk:null;
    if(k!=null&&!(k>0))k=null;
    x.push(b.x);
    if(k==null){y.push(null);lo.push(null);hi.push(null);continue}
    if(mode==='E'){y.push(kToE(k));lo.push(kToE(k+sk));hi.push(k-sk>0?kToE(k-sk):null)}
    else{y.push(k);lo.push(k-sk>0?k-sk:null);hi.push(k+sk)}}
  const bs=+$('bin').value;
  mount('kc',{height:300,scales:{x:{time:true,range:(u,a,b)=>x.length<2?[(x[0]||WIN[0])-0.75*bs,(x[0]||WIN[0])+0.75*bs]:[a,b]},y:{distr:3,log:10}},
    series:[{},{label:mode==='E'?'≈ energy':'k',stroke:C.cps,paths:()=>null,points:{show:true,size:7,fill:C.cps,stroke:C.cps},value:(u,v)=>v==null?'–':mode==='E'?Math.round(v)+' keV':fmt(v)}],
    axes:[ax(),{...ax(),size:58,label:mode==='E'?'keV':'cps per µSv/h'}],
    cursor:{drag:{x:true,y:false}},
    hooks:{draw:[u=>clip(u,ctx=>{
      ctx.strokeStyle=C.cps;ctx.lineWidth=1.5*devicePixelRatio;
      for(let i=0;i<x.length;i++){if(y[i]==null)continue;const px=u.valToPos(x[i],'x',true);const a=lo[i]!=null?u.valToPos(lo[i],'y',true):u.bbox.top+u.bbox.height;const b=hi[i]!=null?u.valToPos(hi[i],'y',true):u.bbox.top;ctx.beginPath();ctx.moveTo(px,a);ctx.lineTo(px,b);ctx.stroke()}
      ctx.setLineDash([6*devicePixelRatio,5*devicePixelRatio]);ctx.lineWidth=devicePixelRatio;ctx.strokeStyle=C.mute;ctx.fillStyle=C.mute;ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.font=`${12*devicePixelRatio}px ${FONT}`;
      for(const p of cal){if(!(p.k>0&&p.E>0))continue;const v=mode==='E'?p.E:p.k;const py=u.valToPos(v,'y',true);if(py<u.bbox.top||py>u.bbox.top+u.bbox.height)continue;ctx.beginPath();ctx.moveTo(u.bbox.left,py);ctx.lineTo(u.bbox.left+u.bbox.width,py);ctx.stroke();ctx.fillText(p.n,u.bbox.left+6*devicePixelRatio,py-4*devicePixelRatio)}
    })]}
  },[x,y]);
}
function drawScatter(bins){
  const pts=bins.filter(b=>b.d>0&&b.c>0).sort((a,b)=>a.d-b.d),cm=getCmp(),cp=cal.filter(p=>p.k>0&&p.E>0);
  const ds=pts.map(b=>b.d);if(cm&&cm.dose>0)ds.push(cm.dose);
  const X=[...new Set(ds)].sort((a,b)=>a-b);if(X.length){X.unshift(X[0]/10);X.push(X[X.length-1]*10)}
  const byD=new Map(pts.map(b=>[b.d,b.c]));
  const series=[{},{label:'Bins',stroke:C.cps,paths:()=>null,points:{show:true,size:7,fill:C.cps,stroke:C.cps},value:(u,v)=>v==null?'–':fmt(v)+' cps'}];
  const data=[X,X.map(v=>byD.has(v)?byD.get(v):null)];
  cp.forEach((p,i)=>{series.push({label:p.n,stroke:i%2?C.mute:C.ink,width:1,dash:[6,5],points:{show:false},value:(u,v)=>v==null?'–':fmt(v)+' cps'});data.push(X.map(v=>v*p.k))});
  if(cm){series.push({label:cm.name,stroke:C.nat,width:2,points:{show:false},value:(u,v)=>v==null?'–':fmt(v)+' cps'});data.push(X.map(v=>v*cm.k));
    series.push({label:'Simulated level',stroke:C.nat,paths:()=>null,points:{show:true,size:12,fill:C.nat,stroke:C.nat},value:(u,v)=>v==null?'–':fmt(v)+' cps'});data.push(X.map(v=>v===cm.dose?cm.cps:null))}
  mount('sc',{height:300,scales:{x:{time:false,distr:3,log:10},y:{distr:3,log:10}},series,
    axes:[{...ax(),label:'dose rate, µSv/h',values:(u,v)=>v.map(a=>a==null?'':fmt(a,2))},{...ax(),size:58,label:'cps',values:(u,v)=>v.map(a=>a==null?'':fmt(a,2))}],
    legend:{show:true},cursor:{drag:{x:false,y:false}}},data);
}
function drawDaily(){
  const S=Array.from({length:24},()=>acc());
  for(let i=lb(WIN[0]);i<D.n&&D.t[i]<WIN[1];i++){if(inEp[i])continue;add(S[new Date(D.t[i]*1000).getHours()],i)}
  const F=S.map(fin);const x=F.map((_,h)=>h);
  if(!F.some(Boolean)){if(charts.dc){charts.dc.destroy();delete charts.dc}$('dc').innerHTML='<div class="empty">The whole window lies inside episodes. Choose a longer window to see the daily cycle.</div>';return}
  mount('dc',{height:300,scales:{x:{time:false,range:[-0.5,23.5]},c:laneScale(0,2,false),d:laneScale(1,2,false)},
    series:[{value:(u,v)=>v==null?'–':v+':00'},{label:'Count rate',scale:'c',stroke:C.cps,width:2,points:{show:true,size:6},value:(u,v)=>v==null?'–':fmt(v,4)+' cps'},{label:'Dose rate',scale:'d',stroke:C.dose,width:2,points:{show:true,size:6},value:(u,v)=>v==null?'–':fmt(v,3)+' µSv/h'}],
    axes:[{...ax(),values:(u,v)=>v.map(a=>a+'h'),incrs:[1,2,3,6]},laneAxis('c',false,{size:0}),laneAxis('d',false,{size:52})],
    hooks:{draw:[laneNames([['c','Count rate, cps',C.cps],['d','Dose rate, µSv/h',C.dose]])]},
    cursor:{drag:{x:false,y:false}}},[x,F.map(s=>s?s.c:null),F.map(s=>s?s.d:null)]);
}
function runsFromRecords(ix){
  const out=[];let g=null;
  for(const i of ix){if(g&&i===g.i1+1)g.i1=i;else{g={i0:i,i1:i};out.push(g)}}
  return out.map(g=>{let W=0,C=0,Dd=0;for(let i=g.i0;i<=g.i1;i++){W+=D.w[i];C+=D.w[i]*D.cps[i];Dd+=D.w[i]*D.dr[i]}const c=C/W,d=Dd/W;return {t0:D.t[g.i0]-D.w[g.i0],t1:D.t[g.i1],c,d,k:d>0?c/d:null}});
}
function listRuns(id,runs,title,zcol){
  const top=runs.slice().sort((a,b)=>zcol?b.z-a.z:(b.t1-b.t0)-(a.t1-a.t0)).slice(0,zcol?15:40).sort((a,b)=>zcol?b.z-a.z:a.t0-b.t0);
  $(id).innerHTML=`<p class="small" style="margin:12px 0 4px"><b>${esc(title)}</b>: ${runs.length} period${runs.length===1?'':'s'}${zcol?(runs.length>15?', the 15 most unusual listed':''):(runs.length>40?', the 40 longest listed':'')}. Select one to analyze it.${zcol?' A few at background come from noise alone, because dose readings have heavier tails than a bell curve; real events sit many σ out or repeat in neighbouring intervals.':''}</p><div class="scroll"><table class="stack"><thead><tr><th>Start</th><th>Duration</th><th>cps</th><th>µSv/h</th><th>k</th>${zcol?'<th>Off by</th>':''}</tr></thead><tbody>${top.map(r=>`<tr tabindex="0" data-t0="${r.t0}" data-t1="${r.t1}"><td>${esc(fmtT(r.t0))}</td><td>${esc(fmtDur(r.t1-r.t0))}</td><td>${esc(fmt(r.c,3))}</td><td>${r.d>0?esc(fmt(r.d,3)):'≈ 0'}</td><td class="k">${r.k>0?esc(fmt(r.k)):'–'}</td>${zcol?`<td>${esc(r.z.toFixed(1))} σ</td>`:''}</tr>`).join('')}</tbody></table></div>`;
}
let HB=null;
function drawHist(){
  const q=$('hQ').value,ly=+$('hY').value,src=q==='c'?D.cps:D.dr,unit=q==='c'?'cps':'µSv/h';
  const ix=[];let zero=0;
  // dose readings a hair above zero are clipped noise; keeping them would stretch the log axis over six decades
  const floor=q==='d'?1e-3:0;
  for(let i=lb(WIN[0]);i<D.n&&D.t[i]<WIN[1];i++){if(src[i]>floor)ix.push(i);else zero+=D.w[i]}
  $('hList').innerHTML='';
  if(!ix.length){if(charts.hc){charts.hc.destroy();delete charts.hc}$('hc').innerHTML='<div class="empty">No readings in the window.</div>';$('hNote').textContent='';return}
  let mn=Infinity,mx=-Infinity;for(const i of ix){const v=Math.log10(src[i]);if(v<mn)mn=v;if(v>mx)mx=v}
  if(mx-mn<0.3){mn-=0.15;mx+=0.15}
  const nb=50,bw=(mx-mn)/nb,h=new Array(nb).fill(0),mem=Array.from({length:nb},()=>[]);
  for(const i of ix){let b=Math.floor((Math.log10(src[i])-mn)/bw);if(b>=nb)b=nb-1;h[b]+=D.w[i]/3600;mem[b].push(i)}
  const x=h.map((_,b)=>mn+(b+0.5)*bw),y=ly===3?h.map(v=>v>0?v:null):h;
  const lab=v=>fmt(10**v,2);
  const u=mount('hc',{height:300,scales:{x:{time:false},y:{distr:ly,log:10}},
    series:[{value:(u,v)=>v==null?'–':lab(v)+' '+unit},{label:'Time',stroke:C.cps,fill:C.cps,paths:uPlot.paths.bars({size:[0.9,100]}),points:{show:false},value:(u,v)=>v==null?'–':fmtDur(v*3600)}],
    axes:[{...ax(),label:(q==='c'?'count rate, cps':'dose rate, µSv/h')+' (log scale)',values:(u,v)=>v.map(a=>a==null?'':lab(a))},{...ax(),size:58,label:'hours',values:(u,v)=>v.map(a=>a==null?'':fmt(a,2))}],
    cursor:{drag:{x:false,y:false}}},[x,y]);
  HB={mem,x,bw,lab,unit};
  u.over.addEventListener('click',()=>{const b=u.cursor.idx;if(b==null||!HB.mem[b].length)return;listRuns('hList',runsFromRecords(HB.mem[b]),`${HB.lab(HB.x[b]-HB.bw/2)} – ${HB.lab(HB.x[b]+HB.bw/2)} ${HB.unit}`)});
  // highest readings are the usual suspects: name the top bin
  const top=mem.map((m,b)=>[b,m.length]).filter(e=>e[1]).pop();
  $('hNote').textContent=`Range ${lab(mn)} – ${lab(mx)} ${unit}.`+(q==='d'&&zero>0?` ${fmtDur(zero)} of readings at or near zero (below 0.001 µSv/h) are left out.`:'')+(top?` The highest bar on the right holds ${fmtDur(mem[top[0]].reduce((a,i)=>a+D.w[i],0))}; select it to list when.`:'');

}
