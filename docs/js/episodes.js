/* ---------- episodes & background ---------- */
let inEp=null;
// Rises too small for the threshold: slide windows of 3 records up to 4 h over the log and compare each with the
// stretch before it and the stretch after it (as long as the window, 30 min to 2 h). A rise must stand out from both
// sides, so a move to another place (a lasting step) doesn't count. sigma = counting noise times the excess scatter.
let RISELIM=5;
function findRises(lim){const n=D.n,med=D.med,out=[];if(n<12)return out;
  const N=new Float64Array(n+1),T=new Float64Array(n+1);for(let i=0;i<n;i++){N[i+1]=N[i]+Math.max(D.cps[i],0)*D.w[i];T[i+1]=T[i]+D.w[i]}
  const cut=new Int32Array(n+1);for(let i=1;i<n;i++)cut[i]=D.t[i]-D.t[i-1]>3600?i:cut[i-1];cut[n]=cut[n-1];   // start of the unbroken run
  const end=new Int32Array(n);end[n-1]=n;for(let i=n-2;i>=0;i--)end[i]=D.t[i+1]-D.t[i]>3600?i+1:end[i+1];
  const q=[];for(let i=1;i<n;i++){const m=(D.cps[i]+D.cps[i-1])/2;if(m>0)q.push((D.cps[i]-D.cps[i-1])**2/(m*(1/D.w[i]+1/D.w[i-1])))}q.sort((a,b)=>a-b);
  const phi=Math.min(3,Math.max(1,q.length?q[q.length>>1]/0.455:1));   // 1 = pure counting noise (median of chi-square with 1 dof)
  const rate=(a,b)=>(N[b]-N[a])/(T[b]-T[a]);
  // significance of n counts in time t against m counts in time u (Li and Ma 1983), signed
  const lima=(n,t,m,u)=>{if(!(t>0&&u>0)||n+m<=0)return 0;const al=t/u,e=al*(n+m)/(1+al),f=(n+m)/(1+al);
    const L=(n>0?n*Math.log(n/e):0)+(m>0?m*Math.log(m/f):0);return Math.sign(n/t-m/u)*Math.sqrt(2*Math.max(0,L)/phi)};
  const score=(a,b)=>{const L=b-a,F=Math.min(Math.max(L,Math.round(1800/med)),Math.round(7200/med)),lo=cut[a],hi=end[a];if(b>hi)return -9;
    const p=Math.max(lo,a-F),r=Math.min(hi,b+F),nb=a-p,na=r-b,m=Math.min(4,F);
    const hb=nb>=m,ha=na>=m;if(!hb&&!ha)return -9;
    const c=N[b]-N[a],t=T[b]-T[a],zb=hb?lima(c,t,N[a]-N[p],T[a]-T[p]):null,za=ha?lima(c,t,N[r]-N[b],T[r]-T[b]):null;
    if(hb&&ha){const w=Math.min(zb,za);return w<=0?w:Math.min(lima(c,t,N[a]-N[p]+N[r]-N[b],T[a]-T[p]+T[r]-T[b]),1.5*w)}   // both sides must agree
    return (hb?zb:za)-1};                                                                                                   // only one side known: stricter
  const Ls=[];for(let L=3;L*med<=4*3600;L=Math.max(L+1,Math.round(L*1.3)))Ls.push(L);
  const cand=[];for(const L of Ls)for(let a=0;a+L<=n;a+=Math.max(1,L>>3)){const v=score(a,a+L);if(v>=lim-1)cand.push([v,a,a+L])}
  cand.sort((x,y)=>y[0]-x[0]);const used=new Uint8Array(n);
  for(let [v,a,b] of cand){let hit=false;for(let i=a;i<b;i++)if(used[i]){hit=true;break}if(hit)continue;
    // edges: the pair of change points that fits the counts best, with one level inside and one around it
    {const L=b-a,F=Math.min(Math.max(L,Math.round(1800/med)),Math.round(7200/med)),p=Math.max(cut[a],a-F),r=Math.min(end[a],b+F),g=Math.max(2,Math.min(40,Math.ceil(L/2)));
      const cl=(n,t)=>n>0&&t>0?n*Math.log(n/t):0;let bl=-Infinity,x0=a,y0=b;
      for(let x=Math.max(p,a-g);x<=Math.min(a+g,b-3);x++)for(let y=Math.max(x+3,b-g);y<=Math.min(r,b+g);y++){const n1=N[y]-N[x],t1=T[y]-T[x],l=cl(n1,t1)+cl(N[r]-N[p]-n1,T[r]-T[p]-t1);if(l>bl){bl=l;x0=x;y0=y}}
      let u=false;for(let i=x0;i<y0;i++)if(used[i]){u=true;break}if(!u){const w=score(x0,y0);if(w>=lim-0.5){a=x0;b=y0;v=Math.max(v,w)}}}
    if(v<lim)continue;for(let i=a;i<b;i++)used[i]=1;out.push({i0:a,i1:b-1,z:v})}
  return out}
function findEpisodes(){
  const thr=Math.max(1.05,+$('thr').value||2),mg=Math.max(0,+$('mrg').value||0)*60;RISELIM=+$('riseZ').value;
  const s=Array.from(D.cps).sort((a,b)=>a-b);const med=s[s.length>>1];const lim=med*thr;
  const eps=[];let cur=null;
  for(let i=0;i<D.n;i++){if(D.cps[i]>lim){if(cur&&D.t[i]-D.t[cur.i1]<=mg)cur.i1=i;else{cur={i0:i,i1:i};eps.push(cur)}}}
  const big=eps.length;
  if(RISELIM>0)for(const r of findRises(RISELIM))if(!eps.slice(0,big).some(e=>e.i0<=r.i1&&e.i1>=r.i0))eps.push(r);
  eps.sort((a,b)=>a.i0-b.i0);
  inEp=new Uint8Array(D.n);const pad=600;
  // a record covers the time since the previous one, so an episode starts there and not at its first time stamp
  for(const e of eps){const a=acc();for(let i=e.i0;i<=e.i1;i++)add(a,i);e.s=fin(a)||{c:D.cps[e.i0],d:D.dr[e.i0],sc:0,sd:Infinity,k:null,T:D.w[e.i0],mx:D.cps[e.i0]};e.t0=D.t[e.i0]-D.w[e.i0];e.t1=D.t[e.i1];
    for(let i=lb(e.t0-pad);i<D.n&&D.t[i]<=e.t1+pad;i++)inEp[i]=1}
  // small rises are compared with their own surroundings, not with the average of the whole log
  for(const e of eps)if(e.z){const L=Math.min(Math.max(e.t1-e.t0,3600),3*3600),a=acc();for(let i=lb(e.t0-L);i<D.n&&D.t[i]<=e.t1+L;i++)if((D.t[i]<e.t0-1||D.t[i]>e.t1+1)&&!eps.some(x=>i>=x.i0&&i<=x.i1))add(a,i);e.b=fin(a)}
  EPS=eps;$('epInfo').textContent=`Median count rate ${fmt(med)} cps. ${big} episode${big===1?'':'s'} above ${fmt(lim)} cps${RISELIM>0?`, ${eps.length-big} smaller rise${eps.length-big===1?'':'s'} at ${RISELIM} σ or more above the time before and after`:''}.`;
}
let AUTOBG=null;
function autoBg(){const a=acc();for(let i=0;i<D.n;i++)if(!inEp[i])add(a,i);return fin(a)}
function getBg(){
  const m=$('bgMode').value;
  if(m==='none')return null;
  if(m==='near'){const L=Math.min(Math.max(WIN[1]-WIN[0],1800),3*3600);const a=acc();for(let i=lb(WIN[0]-L);i<D.n&&D.t[i]<WIN[0];i++)add(a,i);for(let i=lb(WIN[1]);i<D.n&&D.t[i]<WIN[1]+L;i++)add(a,i);return fin(a)}
  if(m==='custom'){const b0=fromLocalInput($('b0').value),b1=fromLocalInput($('b1').value);return isFinite(b0)&&isFinite(b1)&&b1>b0?stats(b0,b1):null}
  const a=acc();for(let i=0;i<D.n;i++)if(!inEp[i])add(a,i);return fin(a);
}
