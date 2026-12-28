'use strict';
// Zero log explorer, web app. Plain scripts that share one scope and are loaded in order by index.html.
const $=id=>document.getElementById(id);
const FONT='"Fira Sans Condensed","Fira Sans",system-ui,sans-serif';
const LS='zle.v1';
let store={};try{store=JSON.parse(localStorage.getItem(LS)||'{}')||{}}catch(e){}
const save=()=>{try{localStorage.setItem(LS,JSON.stringify(store))}catch(e){}};
const DEFCAL=[{n:'Cs-137 (device spec)',E:662,k:16},{n:'Co-60 (device spec)',E:1250,k:8}];
let cal=Array.isArray(store.cal)&&store.cal.length?store.cal:DEFCAL.map(o=>({...o}));

/* ---------- data ---------- */
let D=null; // {t,cps,dr,w,temp, n}
let EV=[], EPS=[], BG=null, WIN=[0,0];
let files=[]; // raw parsed parts to allow merging

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function fmt(x,s=3){if(x==null||!isFinite(x))return '–';const a=Math.abs(x);if(a>=1e4)return Math.round(x).toLocaleString('en');if(a===0)return '0';const d=Math.max(0,s-1-Math.floor(Math.log10(a)));return x.toFixed(Math.min(d,6))}
const pad=n=>String(n).padStart(2,'0');
const toLocalInput=t=>{const d=new Date(t*1000);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`};
const fromLocalInput=s=>{const m=/(\d+)-(\d+)-(\d+)T(\d+):(\d+)/.exec(s);return m?new Date(+m[1],m[2]-1,+m[3],+m[4],+m[5]).getTime()/1000:NaN};
const fmtT=t=>{const d=new Date(t*1000);return d.toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})};
const fmtDur=s=>s<10?(+s.toFixed(1))+' s':s<90?Math.round(s)+' s':s<5400?Math.round(s/60)+' min':s<172800?(s/3600).toFixed(1)+' h':(s/86400).toFixed(1)+' d';

function parseCSV(text,name){
  text=text.replace(/^﻿/,'');
  const lines=text.split(/\r?\n/);
  const head=lines[0]||'';
  const del=head.includes(';')?';':(head.includes('\t')?'\t':',');
  const cols=head.split(del).map(s=>s.trim().toLowerCase());
  const f=fn=>cols.findIndex(fn);
  const iTime=f(c=>c==='time'||c==='datetime'||c==='date time'||c==='date');
  const iTs=f(c=>c==='timestamp');
  const iEv=f(c=>c.startsWith('event'));
  const iC=f(c=>c.startsWith('count rate'));
  const iD=f(c=>c.startsWith('dose rate')&&!c.includes('error')&&!c.includes('alarm'));
  const iDur=f(c=>c.startsWith('duration'));
  const iDose=f(c=>c.startsWith('dose,')||c==='dose');
  const iT=f(c=>c.startsWith('temperature'));
  const iErr=f(c=>c.startsWith('dose rate error')),iAl=f(c=>c.startsWith('dose rate alarm'));
  if(iC<0||iD<0||(iTime<0&&iTs<0))throw new Error(`${name}: no count-rate / dose-rate / time columns found`);
  const dh=cols[iD];const dF=/[µu]sv/.test(dh)?1:/msv/.test(dh)?1e3:/nsv/.test(dh)?1e-3:1e6;
  const comma=del===';';
  const num=s=>{if(s==null||s==='')return NaN;return +(comma?s.replace(',','.'):s)};
  const re=/(\d{4})-(\d\d)-(\d\d)[ T](\d\d):(\d\d):(\d\d)(?:\.(\d+))?/;
  const out={rt:[],rc:[],rd:[],re:[],tt:[],tv:[],ev:[],dc:[],one:[]};
  // The Time column is local clock time, which repeats an hour when summer time ends. The Timestamp column is
  // a continuous clock with a constant offset. Order and intervals come from Timestamp; the offset is the one
  // most rows agree on, so the times shown still match the Time column.
  const TL=new Float64Array(lines.length).fill(NaN),TS=new Float64Array(lines.length).fill(NaN),ofs=new Map();let nb=0;
  const RR=new Array(lines.length);
  for(let i=1;i<lines.length;i++){
    const L=lines[i];if(!L)continue;
    const r=RR[i]=L.split(del);
    let tl=NaN;const ts=r[iTime]||'';const m=re.exec(ts);
    if(m)tl=new Date(+m[1],m[2]-1,+m[3],+m[4],+m[5],+m[6],m[7]?+(m[7]+'00').slice(0,3):0).getTime();
    else if(ts)tl=Date.parse(ts);
    TL[i]=tl;if(iTs>=0&&/^\d{15,}$/.test(r[iTs]||''))TS[i]=Number(r[iTs])/1e4-11644473600000;
    if(isFinite(TL[i])&&isFinite(TS[i])){nb++;const o=Math.round((TL[i]-TS[i])/60000);ofs.set(o,(ofs.get(o)||0)+1)}
  }
  let off=null,nm=0;for(const [o,m] of ofs)if(m>nm){nm=m;off=o*60000}
  if(nm<0.5*nb)off=null;
  const single=[],alarm=[];
  for(let i=1;i<lines.length;i++){
    const r=RR[i];if(!r)continue;RR[i]=null;
    let t=off!=null&&isFinite(TS[i])?TS[i]+off:isFinite(TL[i])?TL[i]:TS[i];
    if(!isFinite(t))continue;
    t/=1000;
    const c=num(r[iC]),d=num(r[iD]),er=iErr>=0?num(r[iErr]):NaN,al=iAl>=0?+r[iAl]||0:0;
    if(isFinite(c)&&isFinite(d)){out.rt.push(t);out.rc.push(c);out.rd.push(d*dF);out.re.push(er)}
    else if(isFinite(c)||isFinite(d))single.push({t,c,d:d*dF,er});
    if(al>0&&(isFinite(c)||isFinite(d)))alarm.push({t,al,d:d*dF,c});
    if(iDur>=0&&iDose>=0&&r[iDur]&&r[iDose]){const u=num(r[iDur]),q=num(r[iDose]);if(isFinite(u)&&isFinite(q))out.dc.push([t,u,q*dF])}
    if(iT>=0&&iDur>=0&&r[iDur]){const T=num(r[iT]);if(isFinite(T)){out.tt.push(t);out.tv.push(T)}}
    if(iEv>=0&&r[iEv])out.ev.push({t,n:r[iEv].trim()});
  }
  // alarm records sometimes come split into a count-only and a dose-only row: join the ones with the same time stamp
  for(let i=0;i<single.length;i++){const a=single[i],b=single[i+1];
    if(b&&Math.abs(b.t-a.t)<0.002&&isFinite(a.c)!==isFinite(b.c)){const c=isFinite(a.c)?a:b,d=c===a?b:a;out.rt.push(c.t);out.rc.push(c.c);out.rd.push(d.d);out.re.push(d.er);i++}else out.one.push(a.t)}
  // level-2 alarms, grouped, go on the timeline with their peak (including rows that hold only one of the two rates);
  // level 1 is left out: at 0.4 µSv/h single noisy records cross it at normal background
  let g=null;const G=[];for(const a of alarm){if(!g||a.t-g.t1>1800){g={t:a.t,t1:a.t,al:0,d:0,c:0};G.push(g)}g.t1=a.t;g.al=Math.max(g.al,a.al);if(a.d>g.d)g.d=a.d;if(a.c>g.c)g.c=a.c}
  for(const a of G)if(a.al>1)out.ev.push({t:a.t,n:`Alarm level ${a.al}, peak ${a.d>0?a.d.toPrecision(3)+' µSv/h':a.c.toPrecision(3)+' cps'}`});
  if(!out.rt.length)throw new Error(`${name}: no rate records found`);
  out.name=name;return out;
}

function build(parts){
  const R=[];const T=[];const E=[];let Q=[];const o1=new Set();for(const p of parts){for(const x of p.one||[])o1.add(x);for(const q of p.dc||[])Q.push(q)}const one=o1.size;
  for(const p of parts){for(let i=0;i<p.rt.length;i++)R.push([p.rt[i],p.rc[i],p.rd[i],p.re?p.re[i]:NaN]);for(let i=0;i<p.tt.length;i++)T.push([p.tt[i],p.tv[i]]);E.push(...p.ev)}
  R.sort((a,b)=>a[0]-b[0]);T.sort((a,b)=>a[0]-b[0]);E.sort((a,b)=>a.t-b.t);
  // drop exact repeats only (overlapping files); different readings with the same time stamp both stay
  const U=[];for(const r of R){let dup=false;for(let k=U.length-1;k>=0&&r[0]-U[k][0]<0.002;k--)if(U[k][1]===r[1]&&U[k][2]===r[2]){dup=true;break}if(!dup)U.push(r)}
  const n=U.length,t=new Float64Array(n),c=new Float64Array(n),d=new Float64Array(n),w=new Float64Array(n),er=new Float64Array(n);
  for(let i=0;i<n;i++){t[i]=U[i][0];c[i]=U[i][1];d[i]=U[i][2];er[i]=U[i][3]==null?NaN:U[i][3]}
  // the device's own dose counter [t, seconds, µSv]: keep each chain that only grows and never runs faster than the clock
  Q.sort((a,b)=>a[0]-b[0]);const ctr=[];let ch=0,bad=0;
  for(const q of Q){const l=ctr[ctr.length-1];
    if(!l||q[2]>=l[2]-1e-6&&q[1]>=l[1]&&q[1]-l[1]<=q[0]-l[0]+600){ctr.push([...q,ch]);bad=0}
    else if(++bad>50){ch++;ctr.push([...q,ch]);bad=0}}
  const dts=[];for(let i=1;i<n;i++)dts.push(t[i]-t[i-1]);dts.sort((a,b)=>a-b);
  const med=dts.length?dts[dts.length>>1]:60;
  for(let i=0;i<n;i++){const dt=i?t[i]-t[i-1]:med;w[i]=dt>3*med?med:Math.max(dt,0.05)}  // after a gap the record stands for one typical interval
  const temp=new Array(n).fill(null);let j=-1;
  for(let i=0;i<n;i++){while(j+1<T.length&&T[j+1][0]<=t[i])j++;if(j>=0&&t[i]-T[j][0]<4*3600)temp[i]=T[j][1]}
  const Eu=[];const seenE=new Set();for(const e of E){const k=e.t+'|'+e.n;if(seenE.has(k))continue;seenE.add(k);Eu.push(e)}
  // typical noise of one dose reading in this log, from the step between neighbours
  const st=[];for(let i=1;i<n;i++)st.push(Math.abs(d[i]-d[i-1]));st.sort((x,y)=>x-y);const sg=st.length?1.4826*st[st.length>>1]/Math.SQRT2:0;
  D={t,cps:c,dr:d,er,w,temp,n,med,ctr,one,sg};EV=Eu;
}

/* ---------- statistics ---------- */
let CORR=false;
const phi=x=>Math.exp(-x*x/2)/Math.sqrt(2*Math.PI);
function Phi(x){const t=1/(1+0.3275911*Math.abs(x)/Math.SQRT2),y=1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-0.284496736)*t+0.254829592)*t*Math.exp(-x*x/2);return x>=0?0.5*(1+y):0.5*(1-y)}
function pinv(p){const a=[-39.69683028665376,220.9460984245205,-275.9285104469687,138.357751867269,-30.66479806614716,2.506628277459239],b=[-54.47609879822406,161.5858368580409,-155.6989798598866,66.80131188771972,-13.28068155288572],c=[-0.007784894002430293,-0.3223964580411365,-2.400758277161838,-2.549732539343734,4.374664141464968,2.938163982698783],d=[0.007784695709041462,0.3224671290700398,2.445134137142996,3.754408661907416];
  const lo=0.02425;let q,r;
  if(p<lo){q=Math.sqrt(-2*Math.log(p));return (((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1)}
  if(p>1-lo){q=Math.sqrt(-2*Math.log(1-p));return -(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1)}
  q=p-0.5;r=q*q;return (((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q/(((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1)}
const lb=(x)=>{let a=0,b=D.n;while(a<b){const m=(a+b)>>1;if(D.t[m]<x)a=m+1;else b=m}return a};
const acc=()=>({W:0,W2:0,C:0,C2:0,Dd:0,D2:0,Z:0,n:0,t0:Infinity,t1:-Infinity,mx:0,Wp:0,SC:0,SD:0,V0:0,np:0,nd:0,last:-9,pc:0,pd:0});
function add(a,i){const w=D.w[i],c=D.cps[i],d=D.dr[i];if(a.last===i-1){const dc=c-a.pc,dd=d-a.pd;a.SC+=w*dc*dc;a.SD+=w*dd*dd;a.Wp+=w;a.np++}
  // reported error of this record (100 % if the file has none); a repeated identical reading is no new information
  const e=D.er[i]>0?Math.min(D.er[i],100)/100:1;a.V0+=w*Math.max(e*d,D.sg||0)**2;if(!(d>0&&d===a.pd))a.nd++;
  a.last=i;a.pc=c;a.pd=d;if(!(d>0))a.Z+=w;a.W+=w;a.W2+=w*w;a.C+=w*c;a.C2+=w*c*c;a.Dd+=w*d;a.D2+=w*d*d;a.n++;if(D.t[i]<a.t0)a.t0=D.t[i];if(D.t[i]>a.t1)a.t1=D.t[i];if(c>a.mx)a.mx=c}
function fin(a){
  if(!a||a.W<=0||a.n<1)return null;
  const c=a.C/a.W,draw=a.Dd/a.W,neff=a.W*a.W/a.W2,p0=a.Z/a.W;
  // record-to-record noise from successive differences, so slow real changes don't count as noise
  const vc=a.Wp>0?a.SC/(2*a.Wp):Math.max(a.C2/a.W-c*c,0);
  const sc=Math.max(Math.sqrt(vc/neff),Math.sqrt(Math.max(c,0)/a.W));
  // A few records say little about their own noise (two equal readings would give zero), so the device's reported
  // error (at least the log's typical record noise) enters with the weight of three record pairs. In long windows the measured scatter decides.
  const vd=((a.Wp>0?a.SD/(2*a.Wp):0)*a.np+3*a.V0/a.W)/(a.np+3),nd=Math.max(1,Math.min(neff,a.nd,1+(a.t1-a.t0)/10));  // the device averages over seconds: readings within 10 s are not independent
  let d=draw,v=vd/nd;
  // Optional: treat zeros as a normal distribution cut off at zero. The zero fraction fixes mu/sigma, the clipped mean
  // fixes sigma; the error follows both (delta method, including that zeros pull the mean down).
  if(CORR&&p0>0.002&&p0<0.98){const z=-pinv(p0),g=z*Phi(z)+phi(z),A=z/g,B=draw/(g*g);d=A*draw;
    v=A*A*v+B*B*p0*(1-p0)/neff+2*A*B*p0*draw/neff}
  const sd=Math.sqrt(v);
  const k=d>0?c/d:null;const sk=k!=null?k*Math.hypot(sc/c,sd/d):null;
  return {c,d,draw,p0,sc,sd,k,sk,T:a.W,n:a.n,dose:d*a.W/3600,t0:a.t0,t1:a.t1,mx:a.mx};
}
function stats(t0,t1,skip){const a=acc();for(let i=lb(t0);i<D.n&&D.t[i]<t1;i++){if(skip&&skip[i])continue;add(a,i)}return fin(a)}
// Mean dose rate from the device's own dose counter between its first and last reading in the window, and the mean
// count rate over the same time. The counter moves in steps of about 0.1 µSv, so short windows give nothing useful.
function counter(t0,t1){const Q=D.ctr;if(!Q||Q.length<2)return null;let a=null,b=null;for(const q of Q){if(q[0]<t0)continue;if(q[0]>=t1)break;if(!a)a=q;if(q[3]===a[3])b=q}
  if(!a||!b||a===b)return null;const T=b[1]-a[1],dose=b[2]-a[2];if(!(T>0)||dose<1||b[0]-a[0]<0.7*(t1-t0))return null;
  const s=stats(a[0]+1e-3,b[0]+1e-3);if(!s||Math.abs(s.T/T-1)>0.05)return null;
  const d=dose/(T/3600),sd=0.058/(T/3600);return {d,sd,dose,T,c:s.c,k:s.c/d,sk:s.c/d*Math.hypot(sd/d,s.sc/s.c),raw:s.draw}}
function net(s,b){
  if(!s)return null;if(!b)return {k:s.k,sk:s.sk,sig:s.k!=null&&s.d>2*s.sd,nc:s.c,nd:s.d,raw:true};
  const nc=s.c-b.c,nd=s.d-b.d,snc=Math.hypot(s.sc,b.sc),snd=Math.hypot(s.sd,b.sd);
  if(!(nd>2*snd)||!(nc>0))return {k:null,sk:null,sig:false,nc,nd,snc,snd};
  const k=nc/nd;return {k,sk:k*Math.hypot(snc/nc,snd/nd),sig:true,nc,nd,snc,snd};
}
