/* ---------- colours & charts ---------- */
let C={};
function colors(){const p=document.createElement('span');document.body.appendChild(p);const g=v=>{p.style.color=`var(${v})`;return getComputedStyle(p).color};
  C={ink:g('--ink'),mute:g('--mute'),grid:g('--grid'),cps:g('--cps'),dose:g('--dose'),temp:g('--temp'),acc:g('--acc'),line:g('--line'),nat:g('--nat'),panel:g('--panel'),warn:g('--warn')};p.remove()}
// on log axes only the round values get a line
const round=(u,sp,i)=>{const s=u.scales[u.axes[i].scale];if(s.distr!==3)return sp;const few=s.max/s.min<80;return sp.map(v=>v==null?null:few?([1,2,5].includes(mant(v))?v:null):mant(v)===1?v:null)};
// ticks for a log axis that covers less than two decades
function logTicks(lo,hi){const M=[[1],[1,2,5],[1,1.5,2,3,5,7],[1,1.2,1.5,2,2.5,3,4,5,6,8],[1,1.1,1.2,1.3,1.4,1.5,1.6,1.8,2,2.2,2.5,2.8,3,3.5,4,4.5,5,5.5,6,7,8,9]];let out=[];
  for(const m of M){out=[];for(let e=Math.floor(Math.log10(lo));e<=Math.log10(hi);e++)for(const x of m){const v=+(x*10**e).toPrecision(3);if(v>=lo&&v<=hi)out.push(v)}if(out.length>=5)break}return out}
const ax=()=>({stroke:C.mute,grid:{stroke:C.grid,width:1,filter:round},ticks:{stroke:C.grid,width:1,size:4,filter:round},filter:round,gap:4,labelSize:20,labelGap:2,font:'12px '+FONT,labelFont:'12px '+FONT});
const charts={};
const ro=new ResizeObserver(es=>{for(const e of es){const u=e.target._u;if(u&&e.target.clientWidth)u.setSize({width:e.target.clientWidth,height:e.target._h})}});
// chart heights: [wide screen, phone]
const HEIGHT={mxT:[230,220],mxP:[220,210],stM:[300,260],stR:[104,96],tl:[262,250],kc:[250,230],sc:[290,270],dc:[250,240],hc:[260,240],kh:[290,260],hyc:[230,220],simSpec:[260,230],simResp:[290,250],lbSpec:[250,230],lbScan:[250,230],lvT:[240,230],lvKH:[220,210],clChart:[250,230],geoT:[250,250],geoRefT:[170,170]};
const TIMEAXIS=[[31536000,'{YYYY}',null,null,null,null,null,null,1],[2419200,'{MMM}','\n{YYYY}',null,null,null,null,null,1],[86400,'{D} {MMM}','\n{YYYY}',null,null,null,null,null,1],[3600,'{HH}:{mm}','\n{D} {MMM} {YYYY}',null,'\n{D} {MMM}',null,null,null,1],[60,'{HH}:{mm}','\n{D} {MMM} {YYYY}',null,'\n{D} {MMM}',null,null,null,1],[1,':{ss}','\n{D} {MMM} {HH}:{mm}',null,'\n{D} {MMM} {HH}:{mm}',null,'\n{HH}:{mm}',null,1],[0.001,':{ss}.{fff}','\n{D} {MMM} {HH}:{mm}',null,'\n{D} {MMM} {HH}:{mm}',null,'\n{HH}:{mm}',null,1]];
const narrow=()=>matchMedia('(max-width:700px)').matches;
// own tick positions for log axes: uPlot's can run into an endless loop when the axis starts between two decades
function logSplits(lo,hi){const out=[];if(!(lo>0&&hi>lo&&isFinite(hi)))return out;for(let e=Math.floor(Math.log10(lo));e<=Math.log10(hi)&&out.length<2000;e++)for(const m of [1,1.5,2,3,4,5,6,7,8,9]){const v=+(m*10**e).toPrecision(6);if(v>=lo&&v<=hi)out.push(v)}return out}
function mount(id,opts,data){const el=$(id);for(const a of opts.axes)if(!a.splits&&(opts.scales[a.scale||(a===opts.axes[0]?'x':'y')]||{}).distr===3)a.splits=(u,i,lo,hi)=>logSplits(lo,hi);if(charts[id]){charts[id].destroy();}el.innerHTML='';if(HEIGHT[id])opts.height=HEIGHT[id][narrow()?1:0];if(opts.scales.x.time){opts.axes[0].values=TIMEAXIS;opts.series[0]={label:'Time',value:'{D} {MMM} {HH}:{mm}'}}else{if(opts.axes[0].size==null)opts.axes[0].size=24;const s0=opts.series[0];if(!s0.label)opts.series[0]={...s0,label:opts.axes[0].label?opts.axes[0].label.replace(/^≈ /,'').split(/[,(]/)[0].trim():'Hour'}}el._h=opts.height;const u=new uPlot({...opts,width:el.clientWidth||600},data,el);el._u=u;charts[id]=u;ro.observe(el);return u}
const clip=(u,f)=>{const c=u.ctx;c.save();c.beginPath();c.rect(u.bbox.left,u.bbox.top,u.bbox.width,u.bbox.height);c.clip();f(c);c.restore()};

// Count rate and dose rate have different units, so they never share one plot area: each gets its own lane in the
// same chart, one above the other, with a common time axis. A lane is made by stretching the scale beyond the data.
const LANEGAP=0.16;
function laneScale(i,n,log,ext){const f=(u,a,b,key)=>{const N=typeof n==='function'?n():n;if(ext&&a!=null){a=Math.min(a,ext[0]);b=Math.max(b,ext[1])}
    if(a==null||b==null||!isFinite(a)||!isFinite(b)){a=log?1:0;b=log?10:1}
    if(log){a=Math.log10(a);b=Math.log10(b);if(b-a<0.4){const m=(a+b)/2;a=m-0.2;b=m+0.2}}else if(!(b-a>1e-9*Math.abs(b))){const m=Math.abs(b)||1;a-=0.1*m;b+=0.1*m}
    const p=0.05*(b-a);a-=p;b+=p;const s=(b-a)*(1+LANEGAP),lo=a-(N-1-i)*s,hi=b+i*s;
    (u._lane=u._lane||{})[key]=log?[10**a,10**b]:[a,b];return log?[10**lo,10**hi]:[lo,hi]};
  return log?{distr:3,log:10,range:f}:{range:f}}
const mant=v=>{const e=Math.floor(Math.log10(v)+1e-9);const m=v/10**e,r=Math.round(m*10)/10;return Math.abs(m-r)<1e-6?r:NaN};
function laneAxis(scale,log,o){const keep=(u,sp)=>{const L=u._lane&&u._lane[scale];if(!L)return sp;const s=u.scales[scale],px=log?u.bbox.height/devicePixelRatio/Math.log10(s.max/s.min):0,ok=px>125?[1,1.5,2,3,4,5,7]:px>48?[1,2,5]:[1];
    return sp.map(v=>v!=null&&v>=L[0]&&v<=L[1]&&(!log||ok.includes(mant(v)))?v:null)};
  const a=ax();return {...a,scale,size:46,filter:keep,grid:{...a.grid,filter:keep},ticks:{...a.ticks,filter:keep},values:(u,sp)=>sp.map(v=>v==null?'':String(+v.toPrecision(3))),...o}}
// name of each lane inside the plot, with a colour mark
function laneNames(L){return u=>{const g=u.ctx,r=devicePixelRatio;g.save();g.font=`500 ${12*r}px ${FONT}`;g.textBaseline='middle';g.textAlign='left';
  for(const [scale,name,col] of L){const q=u._lane&&u._lane[scale];if(!q)continue;const y=u.valToPos(q[1],scale,true),x=u.bbox.left+6*r;const w=g.measureText(name).width;
    g.fillStyle=C.panel;g.globalAlpha=0.82;g.fillRect(x-3*r,y-1*r,w+24*r,16*r);g.globalAlpha=1;g.fillStyle=col;g.fillRect(x,y+5.5*r,12*r,3*r);g.fillStyle=C.ink;g.fillText(name,x+16*r,y+7*r)}
  g.restore()}}

/* ---------- uncertainties ---------- */
// 68 % interval for a count of n (Gehrels 1986): the same as n ± √n for larger n, still right for a handful
const poisLo=n=>n>0?n*(1-1/(9*n)-1/(3*Math.sqrt(n)))**3:0,poisHi=n=>n+Math.sqrt(n+0.75)+1;
// the same for a bar that adds up weights (times): sw = sum of weights, sw2 = sum of their squares
function weightErr(sw,sw2){if(!(sw>0&&sw2>0))return [null,null];const n=sw*sw/sw2;return [sw*poisLo(n)/n,sw*poisHi(n)/n]}
// points with error bars; y0, y1 (and x0, x1) are the ends, null where there is none
function errBars(u,o){const {x,y,y0,y1,x0,x1,scale='y',xscale='x',col}=o,g=u.ctx,r=devicePixelRatio,B=u.bbox,bot=B.top+B.height;
  const L=u._lane&&u._lane[scale],floor=L?u.valToPos(L[0],scale,true):bot,log=u.scales[scale].distr===3,xlog=u.scales[xscale].distr===3;
  clip(u,()=>{g.strokeStyle=g.fillStyle=col;g.lineWidth=(o.width||1.4)*r;const cap=(o.cap==null?3:o.cap)*r;
    for(let i=0;i<x.length;i++){if(y[i]==null)continue;const px=u.valToPos(x[i],xscale,true);if(!(px>=B.left-5&&px<=B.left+B.width+5))continue;
      const py=log&&!(y[i]>0)?floor:u.valToPos(y[i],scale,true),end=v=>log&&!(v>0)?floor:Math.min(floor+(L?3*r:0),u.valToPos(v,scale,true));
      g.beginPath();if(y0&&y1&&y0[i]!=null&&y1[i]!=null){const a=end(y0[i]),b=end(y1[i]);g.moveTo(px,a);g.lineTo(px,b);if(cap&&(a-b)>2*((o.dot||0)+1.2)*r){if(a<floor){g.moveTo(px-cap,a);g.lineTo(px+cap,a)}g.moveTo(px-cap,b);g.lineTo(px+cap,b)}}
      if(x0&&x1&&x0[i]!=null&&x1[i]!=null){const a=xlog&&!(x0[i]>0)?B.left:u.valToPos(x0[i],xscale,true),b=u.valToPos(x1[i],xscale,true);g.moveTo(a,py);g.lineTo(b,py);if(cap&&(b-a)>2*((o.dot||0)+1.2)*r){g.moveTo(a,py-cap);g.lineTo(a,py+cap);g.moveTo(b,py-cap);g.lineTo(b,py+cap)}}
      g.stroke();if(o.dot){g.beginPath();g.arc(px,py,o.dot*r,0,7);g.fill()}}})}
// shaded band between two curves
function errBand(u,x,lo,hi,scale,col){const g=u.ctx,L=u._lane&&u._lane[scale],s=u.scales.x,Y=v=>u.valToPos(L?Math.max(v,L[0]):v,scale,true);
  let a=0,b=x.length-1;while(a<b&&x[a+1]<s.min)a++;while(b>a&&x[b-1]>s.max)b--;
  clip(u,()=>{g.fillStyle=col;g.globalAlpha=0.28;let i=a;while(i<=b){while(i<=b&&lo[i]==null)i++;const j=i;while(i<=b&&lo[i]!=null)i++;if(i-j<2)continue;
    g.beginPath();for(let k=j;k<i;k++)g.lineTo(u.valToPos(x[k],'x',true),Y(hi[k]));for(let k=i-1;k>=j;k--)g.lineTo(u.valToPos(x[k],'x',true),Y(lo[k]));g.closePath();g.fill()}g.globalAlpha=1})}
// axis range that leaves room for the error bars
function errRange(y0,y1,y,log){const v=[...y,...y1].filter(a=>a!=null&&isFinite(a)&&(!log||a>0)),w=[...y0].filter(a=>a!=null&&a>0);if(!v.length)return log?[0.1,10]:[0,1];
  const m=Math.max(...v);if(!log)return [0,m*1.06];const lo=Math.min(...v,...w);return [10**(Math.log10(lo)-0.08),10**(Math.log10(m)+0.06)]}
const barStyle=()=>({stroke:alpha(C.cps,0.55),fill:alpha(C.cps,0.26),width:1});
const spanDur=(a,b)=>a==null?'':` (${fmtDur(a*3600)} to ${fmtDur(b*3600)})`;

let tlRange=null,suppress=false;
// centred running mean (N records around each point): a trailing one would draw every change late
function smoothArr(src,N){if(N<=1)return src;const n=D.n,h=N>>1,o=new Array(n);let sw=0,sx=0,a=0,b=-1;
  for(let i=0;i<n;i++){while(b<Math.min(n-1,i+h)){b++;sw+=D.w[b];sx+=D.w[b]*src[b]}while(a<i-h){sw-=D.w[a];sx-=D.w[a]*src[a];a++}o[i]=sw>0?sx/sw:null}return o}
// one standard error of the smoothed curves: counting statistics for the rate, the reported errors for the dose rate
function smoothErr(N){const n=D.n,h=N>>1,c=new Array(n),d=new Array(n);let sw=0,sx=0,sv=0,a=0,b=-1;
  const V=i=>{const e=D.er[i]>0?Math.min(D.er[i],100)/100*D.dr[i]:0;return (D.w[i]*Math.max(e,D.sg||0))**2};
  for(let i=0;i<n;i++){while(b<Math.min(n-1,i+h)){b++;sw+=D.w[b];sx+=D.w[b]*D.cps[b];sv+=V(b)}while(a<i-h){sw-=D.w[a];sx-=D.w[a]*D.cps[a];sv-=V(a);a++}
    c[i]=sw>0?Math.sqrt(Math.max(sx,0))/sw:0;d[i]=sw>0?Math.sqrt(Math.max(sv,0))/sw:0}
  return [c,d]}
function drawTimeline(){
  const N=+$('smooth').value,lg=+$('tlLog').value;
  const pos=v=>lg===3&&!(v>0)?null:v;
  const c=smoothArr(D.cps,N).map(pos),d=smoothArr(D.dr,N).map(pos);
  const [ec,ed]=smoothErr(N),tt=Array.from(D.t),lim=(y,e,s)=>y.map((v,i)=>v==null?null:v+s*e[i]),cl=lim(c,ec,-1),ch=lim(c,ec,1),dl=lim(d,ed,-1),dh=lim(d,ed,1);
  const wT=$('showT').checked,nl=wT?3:2,log=lg===3;
  const u=mount('tl',{
    height:300,
    scales:{x:{time:true},cps:laneScale(0,nl,log),dr:laneScale(1,nl,log),T:laneScale(2,3,false)},
    series:[{},
      {label:'Count rate',scale:'cps',stroke:C.cps,width:1.4,value:(u,v,s,i)=>v==null?'–':`${fmt(v)} ± ${fmt(ec[i],2)} cps`},
      {label:'Dose rate',scale:'dr',stroke:C.dose,width:1.4,value:(u,v,s,i)=>v==null?'–':`${fmt(v)} ± ${fmt(ed[i],2)} µSv/h`},
      {label:'Temp',scale:'T',stroke:C.temp,width:1,show:$('showT').checked,value:(u,v)=>v==null?'–':v.toFixed(1)+' °C'}],
    axes:[ax(),laneAxis('cps',log,{size:0}),laneAxis('dr',log),laneAxis('T',false,{size:0,show:wT})],
    cursor:{drag:{x:true,y:false}},
    hooks:{
      drawAxes:[u=>clip(u,ctx=>{ctx.fillStyle=C.acc;ctx.globalAlpha=0.13;for(const e of EPS){const x0=u.valToPos(e.t0,'x',true),x1=u.valToPos(e.t1,'x',true);ctx.fillRect(Math.min(x0,x1-3),u.bbox.top,Math.max(x1-x0,3),u.bbox.height)}
        ctx.globalAlpha=0.1;ctx.fillStyle=C.ink;const x0=u.valToPos(WIN[0],'x',true),x1=u.valToPos(WIN[1],'x',true);if(WIN[1]>WIN[0]&&(WIN[0]>D.t[0]||WIN[1]<D.t[D.n-1])){ctx.fillRect(u.bbox.left,u.bbox.top,x0-u.bbox.left,u.bbox.height);ctx.fillRect(x1,u.bbox.top,u.bbox.left+u.bbox.width-x1,u.bbox.height)}}),u=>{errBand(u,tt,cl,ch,'cps',C.cps);errBand(u,tt,dl,dh,'dr',C.dose)}],
      draw:[u=>clip(u,ctx=>{const hh=6*devicePixelRatio,yb=u.bbox.top+u.bbox.height-hh;for(const g of SEGS){if(g.place==null)continue;const x0=u.valToPos(g.t0,'x',true),x1=u.valToPos(g.t1,'x',true);if(x1<u.bbox.left||x0>u.bbox.left+u.bbox.width)continue;ctx.fillStyle=PCOL[g.place%PCOL.length];ctx.fillRect(x0,yb,Math.max(x1-x0,1),hh)}ctx.strokeStyle=C.acc;ctx.lineWidth=devicePixelRatio;ctx.globalAlpha=0.7;for(const e of EV){if(!/alarm/i.test(e.n))continue;const x=Math.round(u.valToPos(e.t,'x',true))+0.5;ctx.beginPath();ctx.moveTo(x,u.bbox.top);ctx.lineTo(x,u.bbox.top+u.bbox.height*0.12);ctx.stroke()}}),laneNames([['cps','Count rate, cps',C.cps],['dr','Dose rate, µSv/h',C.dose],...(wT?[['T','Temperature, °C',C.temp]]:[])])],
      setScale:[(u,k)=>{const s=u.scales.x;if(k==='x'&&!suppress&&s.min!=null&&isFinite(s.min)&&isFinite(s.max))tlRange=[s.min,s.max]}]
    }
  },[tt,c,d,D.temp]);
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
  mount('kc',{height:300,scales:{x:{time:true,range:(u,a,b)=>x.length<2?[(x[0]||WIN[0])-0.75*bs,(x[0]||WIN[0])+0.75*bs]:[a<=x[0]?a-0.5*bs:a,b>=x[x.length-1]?b+0.5*bs:b]},y:{distr:3,log:10,range:(u,a,b)=>{const v=[...y,...lo,...hi].filter(q=>q>0),c0=cal.filter(p=>p.k>0&&p.E>0).map(p=>mode==='E'?p.E:p.k);if(!v.length)return [1,100];const s=y.filter(q=>q>0),p=Math.min(...s),q=Math.max(...s);return [Math.max(Math.min(...v,...c0),p/10)/1.12,Math.min(Math.max(...v,...c0),q*10)*1.4]}}},
    series:[{},{label:mode==='E'?'≈ energy':'k',stroke:C.cps,paths:()=>null,points:{show:false},value:(u,v,s,i)=>v==null?'–':mode==='E'?`${Math.round(v)} keV (${lo[i]==null?'–':Math.round(lo[i])} to ${hi[i]==null?'–':Math.round(hi[i])})`:`${fmt(v)} ± ${fmt((hi[i]-y[i]),2)}`}],
    axes:[ax(),{...ax(),size:58,label:mode==='E'?'keV':'cps per µSv/h'}],
    cursor:{drag:{x:true,y:false}},
    hooks:{draw:[u=>clip(u,ctx=>{
      ctx.setLineDash([6*devicePixelRatio,5*devicePixelRatio]);ctx.lineWidth=devicePixelRatio;ctx.strokeStyle=C.mute;ctx.fillStyle=C.mute;ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.font=`${12*devicePixelRatio}px ${FONT}`;
      for(const p of cal){if(!(p.k>0&&p.E>0))continue;const v=mode==='E'?p.E:p.k;const py=u.valToPos(v,'y',true);if(py<u.bbox.top||py>u.bbox.top+u.bbox.height)continue;ctx.beginPath();ctx.moveTo(u.bbox.left,py);ctx.lineTo(u.bbox.left+u.bbox.width,py);ctx.stroke();ctx.fillText(p.n,u.bbox.left+6*devicePixelRatio,py-4*devicePixelRatio)}
      ctx.setLineDash([])}),u=>errBars(u,{x,y,y0:mode==='E'?lo.map((v,i)=>v==null?null:Math.min(v,hi[i]==null?v:hi[i])):lo.map((v,i)=>y[i]==null?null:v||0),y1:hi.map((v,i)=>v==null&&y[i]!=null?1e6:v),col:C.cps,dot:x.length>60?2:3.5,cap:x.length>60?2:4})]}
  },[x,y]);
}
function drawScatter(bins){
  const pts=bins.filter(b=>b.d>0&&b.c>0).sort((a,b)=>a.d-b.d),cm=getCmp(),cp=cal.filter(p=>p.k>0&&p.E>0);
  const ds=pts.map(b=>b.d);if(cm&&cm.dose>0)ds.push(cm.dose);
  const X=[...new Set(ds)].sort((a,b)=>a-b);if(X.length){X.unshift(X[0]/10);X.push(X[X.length-1]*10)}
  const byD=new Map(pts.map(b=>[b.d,b.c]));
  const series=[{},{label:'Bins',stroke:C.cps,paths:()=>null,points:{show:false},value:(u,v)=>v==null?'–':fmt(v)+' cps'}];
  const data=[X,X.map(v=>byD.has(v)?byD.get(v):null)];
  cp.forEach((p,i)=>{series.push({label:p.n,stroke:i%2?C.mute:C.ink,width:1,dash:[6,5],points:{show:false},value:(u,v)=>v==null?'–':fmt(v)+' cps'});data.push(X.map(v=>v*p.k))});
  if(cm){series.push({label:cm.name,stroke:C.nat,width:2,points:{show:false},value:(u,v)=>v==null?'–':fmt(v)+' cps'});data.push(X.map(v=>v*cm.k));
    series.push({label:'Simulated level',stroke:C.nat,paths:()=>null,points:{show:true,size:12,fill:C.nat,stroke:C.nat},value:(u,v)=>v==null?'–':fmt(v)+' cps'});data.push(X.map(v=>v===cm.dose?cm.cps:null))}
  mount('sc',{height:300,scales:{x:{time:false,distr:3,log:10},y:{distr:3,log:10}},series,
    axes:[{...ax(),label:'dose rate, µSv/h',values:(u,v)=>v.map(a=>a==null?'':fmt(a,2))},{...ax(),size:58,label:'cps',values:(u,v)=>v.map(a=>a==null?'':fmt(a,2))}],
    hooks:{draw:[u=>errBars(u,{x:pts.map(b=>b.d),y:pts.map(b=>b.c),x0:pts.map(b=>b.d-b.sd),x1:pts.map(b=>b.d+b.sd),y0:pts.map(b=>b.c-b.sc),y1:pts.map(b=>b.c+b.sc),col:C.cps,dot:2.8,width:1.2,cap:2})]},
    legend:{show:true},cursor:{drag:{x:false,y:false}}},data);
}
// number of bins from a slider; its value is shown beside it and remembered
// a slider and a number box for the same value. The box is the value: it takes any number in [min, max], also between the
// slider's steps and beyond its ends. fn(value, quick) runs while sliding or typing (quick) and once at the end
function pairNum(id,o,fn){const r=$(id),n=document.createElement('input');n.type='number';n.id=id+'N';n.min=o.min;n.max=o.max;n.step=o.step||1;n.className='num';n.setAttribute('aria-label',o.label);n.title=`${o.label}: ${o.min} to ${o.max}`;r.after(n);let tm=0,last=null;
  const go=(v,q)=>{if(v===last)return;last=v;fn(v,q)},ok=v=>n.value!==''&&isFinite(v)&&v>=o.min&&v<=o.max&&(o.step==='any'||Math.abs(v/(o.step||1)-Math.round(v/(o.step||1)))<1e-9);
  r.addEventListener('input',()=>{clearTimeout(tm);n.value=r.value;go(+r.value,true)});
  n.addEventListener('input',()=>{clearTimeout(tm);const v=+n.value;if(!ok(v))return;tm=setTimeout(()=>{r.value=v;go(v,false)},450)});
  n.addEventListener('change',()=>{clearTimeout(tm);let v=n.value===''?NaN:+n.value;if(!isFinite(v)){n.value=last!=null?last:r.value;return}v=Math.min(o.max,Math.max(o.min,v));if(o.step!=='any'){const s=o.step||1;v=+(Math.round(v/s)*s).toFixed(6)}n.value=v;r.value=v;go(v,false)});
  const set=v=>{n.value=v;r.value=v;last=v};set(o.value!=null?+o.value:+r.value);return set}
const numOf=id=>{const n=$(id+'N'),v=n&&n.value!==''?+n.value:NaN;return isFinite(v)&&v>=+n.min&&v<=+n.max?v:+$(id).value};
const binsOf=(id,def)=>Math.round(numOf(id))||def;
function initBins(){for(const [id,redraw,max] of [['hB',()=>D&&drawHist(),1000],['khB',()=>D&&drawKHist(),1000],['lvB',()=>drawLive(true),500]])
    pairNum(id,{min:id==='lvB'?5:2,max,label:id==='lvB'?'Bins per decade':'Number of bins',value:store[id]},v=>{store[id]=v;save();redraw()});
  if(store.dcB)$('dcB').value=store.dcB;$('dcB').addEventListener('change',()=>{store.dcB=$('dcB').value;save();if(D)drawDaily()})}
function drawDaily(){
  const per=60/(+$('dcB').value||60),S=Array.from({length:24*per},()=>acc());
  for(let i=lb(WIN[0]);i<D.n&&D.t[i]<WIN[1];i++){if(inEp[i])continue;const h=new Date(D.t[i]*1000);add(S[h.getHours()*per+Math.floor(h.getMinutes()*per/60)],i)}
  const F=S.map(fin);const x=F.map((_,h)=>h/per);
  if(!F.some(Boolean)){if(charts.dc){charts.dc.destroy();delete charts.dc}$('dc').innerHTML='<div class="empty">The whole window lies inside episodes. Choose a longer window to see the daily cycle.</div>';return}
  const G=F.filter(Boolean),pk=(v,e)=>[F.map(s=>s?s[v]:null),F.map(s=>s?s[v]-s[e]:null),F.map(s=>s?s[v]+s[e]:null)],[yc,c0,c1]=pk('c','sc'),[yd,d0,d1]=pk('d','sd'),ex=(v,e)=>[Math.min(...G.map(s=>s[v]-s[e])),Math.max(...G.map(s=>s[v]+s[e]))];
  mount('dc',{height:300,scales:{x:{time:false,range:[-0.5,23.5]},c:laneScale(0,2,false,ex('c','sc')),d:laneScale(1,2,false,ex('d','sd'))},
    series:[{value:(u,v)=>v==null?'–':`${Math.floor(v)}:${pad(Math.round(v%1*60))}`},{label:'Count rate',scale:'c',stroke:alpha(C.cps,0.45),width:1.4,points:{show:false},value:(u,v,s,i)=>v==null?'–':`${fmt(v,4)} ± ${fmt(F[i].sc,2)} cps`},{label:'Dose rate',scale:'d',stroke:alpha(C.dose,0.45),width:1.4,points:{show:false},value:(u,v,s,i)=>v==null?'–':`${fmt(v,3)} ± ${fmt(F[i].sd,2)} µSv/h`}],
    axes:[{...ax(),values:(u,v)=>v.map(a=>a+'h'),incrs:[1,2,3,6]},laneAxis('c',false,{size:0}),laneAxis('d',false,{size:52})],
    hooks:{draw:[u=>{errBars(u,{x,y:yc,y0:c0,y1:c1,scale:'c',col:C.cps,dot:2.2});errBars(u,{x,y:yd,y0:d0,y1:d1,scale:'d',col:C.dose,dot:2.2})},laneNames([['c','Count rate, cps',C.cps],['d','Dose rate, µSv/h',C.dose]])]},
    cursor:{drag:{x:false,y:false}}},[x,yc,yd]);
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
  const nb=binsOf('hB',50),bw=(mx-mn)/nb,h=new Array(nb).fill(0),h2=new Array(nb).fill(0),mem=Array.from({length:nb},()=>[]);
  for(const i of ix){let b=Math.floor((Math.log10(src[i])-mn)/bw);if(b>=nb)b=nb-1;h[b]+=D.w[i]/3600;h2[b]+=(D.w[i]/3600)**2;mem[b].push(i)}
  const x=h.map((_,b)=>mn+(b+0.5)*bw),y=ly===3?h.map(v=>v>0?v:null):h,er=h.map((v,b)=>weightErr(v,h2[b])),y0=er.map(e=>e[0]),y1=er.map(e=>e[1]);
  const lab=v=>fmt(10**v,2);
  const u=mount('hc',{height:300,scales:{x:{time:false,range:[mn-0.4*bw,mx+0.4*bw]},y:{distr:ly,log:10,range:errRange(y0,y1,y,ly===3)}},
    series:[{value:(u,v)=>v==null?'–':lab(v)+' '+unit},{label:'Time',...barStyle(),paths:uPlot.paths.bars({size:[0.9,100]}),points:{show:false},value:(u,v,s,i)=>!v?'–':fmtDur(v*3600)+spanDur(y0[i],y1[i])}],
    hooks:{draw:[u=>errBars(u,{x,y:y.map(v=>v||null),y0,y1,col:C.cps,dot:2.4,width:1.3})]},
    axes:[{...ax(),label:(q==='c'?'count rate, cps':'dose rate, µSv/h')+' (log scale)',values:(u,v)=>v.map(a=>a==null?'':lab(a))},{...ax(),size:58,label:'hours',values:(u,v)=>v.map(a=>a==null?'':fmt(a,2))}],
    cursor:{drag:{x:false,y:false}}},[x,y]);
  HB={mem,x,bw,lab,unit};
  u.over.addEventListener('click',()=>{const b=u.cursor.idx;if(b==null||!HB.mem[b].length)return;listRuns('hList',runsFromRecords(HB.mem[b]),`${HB.lab(HB.x[b]-HB.bw/2)} – ${HB.lab(HB.x[b]+HB.bw/2)} ${HB.unit}`)});
  // highest readings are the usual suspects: name the top bin
  const top=mem.map((m,b)=>[b,m.length]).filter(e=>e[1]).pop();
  $('hNote').textContent=`Range ${lab(mn)} – ${lab(mx)} ${unit}.`+(q==='d'&&zero>0?` ${fmtDur(zero)} of readings at or near zero (below 0.001 µSv/h) are left out.`:'')+(top?` The highest bar on the right holds ${fmtDur(mem[top[0]].reduce((a,i)=>a+D.w[i],0))}; select it to list when.`:'');

}
