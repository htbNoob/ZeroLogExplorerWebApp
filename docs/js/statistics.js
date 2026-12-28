/* ---------- statistics: fits to distributions and to the course over time, noise against interval length ---------- */
// Everything works on groups of consecutive records, so that every interval holds the same measuring time.

/* special functions */
function lnGamma(x){if(x<0.5)return Math.log(Math.PI/Math.abs(Math.sin(Math.PI*x)))-lnGamma(1-x);x-=1;const g=[0.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];
  let a=g[0];const t=x+7.5;for(let i=1;i<9;i++)a+=g[i]/(x+i);return 0.5*Math.log(2*Math.PI)+(x+0.5)*Math.log(t)-t+Math.log(a)}
// upper regularised incomplete gamma function
function gammaQ(a,x){if(x<=0)return 1;const f=Math.exp(-x+a*Math.log(x)-lnGamma(a));
  if(x<a+1){let s=1/a,d=s;for(let n=1;n<2000;n++){d*=x/(a+n);s+=d;if(d<s*1e-14)break}return Math.max(0,1-s*f)}
  let b=x+1-a,c=1e300,d=1/b,h=d;for(let i=1;i<2000;i++){const an=-i*(i-a);b+=2;d=1/(Math.abs(an*d+b)<1e-300?1e-300:an*d+b);c=b+an/c;if(Math.abs(c)<1e-300)c=1e-300;const q=d*c;h*=q;if(Math.abs(q-1)<1e-14)break}return f*h}
const chiP=(x,n)=>n>0?gammaQ(n/2,x/2):null;
// normal distribution function, exact far into the tails
const Ncdf=z=>{const q=0.5*gammaQ(0.5,z*z/2);return z<0?q:1-q};
const Ndiff=(a,b)=>a>0?Ncdf(-a)-Ncdf(-b):Ncdf(b)-Ncdf(a);

/* minimiser (Nelder-Mead) and error matrix */
function minimise(f,x0,st,it){const n=x0.length;let S=[x0.slice()];for(let i=0;i<n;i++){const y=x0.slice();y[i]+=st[i];S.push(y)}let V=S.map(f);it=it||400*n;
  for(let k=0;k<it;k++){const o=V.map((v,i)=>i).sort((a,b)=>V[a]-V[b]);S=o.map(i=>S[i]);V=o.map(i=>V[i]);if(Math.abs(V[n]-V[0])<1e-9*(1+Math.abs(V[0]))&&S[n].every((v,i)=>Math.abs(v-S[0][i])<1e-7*(Math.abs(v)+1e-9)))break;
    const c=x0.map((_,i)=>{let s=0;for(let j=0;j<n;j++)s+=S[j][i];return s/n}),at=t=>c.map((v,i)=>v+t*(S[n][i]-v));
    const r=at(-1),fr=f(r);if(fr<V[0]){const e=at(-2),fe=f(e);if(fe<fr){S[n]=e;V[n]=fe}else{S[n]=r;V[n]=fr}}
    else if(fr<V[n-1]){S[n]=r;V[n]=fr}else{const q=fr<V[n]?at(-0.5):at(0.5),fq=f(q);if(fq<Math.min(fr,V[n])){S[n]=q;V[n]=fq}else for(let j=1;j<=n;j++){S[j]=S[j].map((v,i)=>S[0][i]+0.5*(v-S[0][i]));V[j]=f(S[j])}}}
  let b=0;V.forEach((v,i)=>{if(v<V[b])b=i});return {x:S[b],f:V[b]}}
const minimise2=(f,x,s)=>{let r=minimise(f,x,s);for(let i=0;i<2;i++)r=minimise(f,r.x,r.x.map((v,j)=>s[j]*0.2));return r};
function invert(M){const n=M.length,A=M.map((r,i)=>[...r,...r.map((_,j)=>i===j?1:0)]);for(let i=0;i<n;i++){let p=i;for(let r=i+1;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;if(!(Math.abs(A[p][i])>1e-300))return null;[A[i],A[p]]=[A[p],A[i]];const d=A[i][i];for(let j=0;j<2*n;j++)A[i][j]/=d;
    for(let r=0;r<n;r++)if(r!==i){const q=A[r][i];if(q)for(let j=0;j<2*n;j++)A[r][j]-=q*A[i][j]}}return A.map(r=>r.slice(n))}
// covariance from the curvature of f = χ² (or -2 ln L): a step of one standard error raises it by 1
function covariance(f,x,st){const n=x.length,h=st.map(Math.abs);const f0=f(x),at=(i,a,j,b)=>{const y=x.slice();y[i]+=a;if(j!=null)y[j]+=b;return f(y)};
  for(let i=0;i<n;i++)for(let k=0;k<40;k++){const d=Math.max(at(i,h[i])-f0,at(i,-h[i])-f0);if(!isFinite(d)||d>0.3)h[i]/=1.8;else if(d<0.02)h[i]*=1.7;else break}
  const H=x.map(()=>new Array(n));for(let i=0;i<n;i++)for(let j=i;j<n;j++)H[i][j]=H[j][i]=0.5*(i===j?(at(i,h[i])-2*f0+at(i,-h[i]))/(h[i]*h[i]):(at(i,h[i],j,h[j])-at(i,h[i],j,-h[j])-at(i,-h[i],j,h[j])+at(i,-h[i],j,-h[j]))/(4*h[i]*h[j]));
  const C=invert(H);return C&&C.every((r,i)=>r[i]>0&&isFinite(r[i]))?C:null}

/* own formula: a small parser, nothing is ever executed as code */
const FNS={exp:Math.exp,log:Math.log,ln:Math.log,log10:Math.log10,sqrt:Math.sqrt,sin:Math.sin,cos:Math.cos,tan:Math.tan,abs:Math.abs,min:Math.min,max:Math.max,gauss:(x,m,s)=>Math.exp(-0.5*((x-m)/s)**2)};
function parseFormula(t){const T=t.replace(/\*\*/g,'^').replace(/²/g,'^2').replace(/·|×/g,'*').match(/\d+\.?\d*(?:e[+-]?\d+)?|\.\d+|[a-z_]\w*|[-+*/^(),]/gi)||[];if(T.join('')!==t.replace(/\*\*/g,'^').replace(/²/g,'^2').replace(/·|×/g,'*').replace(/\s+/g,''))throw new Error('there is a character the formula cannot use');
  let i=0;const P=[];const eat=c=>{if(T[i]!==c)throw new Error(`expected “${c}”${T[i]?` before “${T[i]}”`:' at the end'}`);i++};
  const sum=()=>{let a=mul();while(T[i]==='+'||T[i]==='-'){const o=T[i++],l=a,r=mul();a=o==='+'?e=>l(e)+r(e):e=>l(e)-r(e)}return a};
  const mul=()=>{let a=neg();while(T[i]==='*'||T[i]==='/'){const o=T[i++],l=a,r=neg();a=o==='*'?e=>l(e)*r(e):e=>l(e)/r(e)}return a};
  const neg=()=>{if(T[i]==='-'){i++;const a=neg();return e=>-a(e)}if(T[i]==='+'){i++;return neg()}return pow()};
  const pow=()=>{const a=atom();if(T[i]==='^'){i++;const b=neg();return e=>Math.pow(a(e),b(e))}return a};
  const atom=()=>{const t=T[i++];if(t==null)throw new Error('the formula ends too early');if(t==='('){const a=sum();eat(')');return a}if(/^[\d.]/.test(t)){const v=+t;return()=>v}
    if(/^[a-z_]/i.test(t)){const n=t.toLowerCase();if(T[i]==='('){const f=Object.prototype.hasOwnProperty.call(FNS,n)?FNS[n]:null;if(!f)throw new Error(`unknown function “${t}”`);i++;const A=[sum()];while(T[i]===','){i++;A.push(sum())}eat(')');return e=>f(...A.map(a=>a(e)))}
      if(n==='x')return e=>e.x;if(n==='pi')return()=>Math.PI;let k=P.indexOf(t);if(k<0){k=P.length;P.push(t)}return e=>e.p[k]}
    throw new Error(`unexpected “${t}”`)};
  if(!T.length)throw new Error('type a formula, for example a + b*exp(-x/c)');const f=sum();if(i<T.length)throw new Error(`unexpected “${T[i]}”`);if(P.length>6)throw new Error('at most six parameters');return {f:(x,p)=>f({x,p}),pars:P}}
function startValues(t,pars){const m={};for(const q of (t||'').matchAll(/([a-z_]\w*)\s*=\s*(-?[\d.]+(?:e[+-]?\d+)?)/gi))m[q[1]]=+q[2];return pars.map(p=>p in m?m[p]:null)}

/* ---------- data: groups of consecutive records ---------- */
const STQ={c:{name:'Counts per interval',unit:'counts',axis:'counts per interval'},d:{name:'Dose rate',unit:'µSv/h',axis:'dose rate, µSv/h'},k:{name:'k',unit:'',axis:'k, cps per µSv/h'},E:{name:'≈ Energy',unit:'keV',axis:'≈ energy, keV'}};
const stK=q=>q==='k'||q==='E';
function placeMap(){const id=stGet('stPl');if(id===''||id==null||!PLACES[+id])return null;const a=new Uint8Array(D.n);for(const g of PLACES[+id].members)a.fill(1,g.i0,g.i1+1);return a}
// neighbouring records joined until the time is as close as possible to the chosen length: records may be unevenly spaced.
// tight: only intervals of nearly equal length, which counting whole counts needs
function groups(sec,leave,tight){const PM=placeMap(),nt=stGet('stNet')==='1'&&stK(stGet('stQ')),out=[],i1=lb(WIN[1]);let i=lb(WIN[0]);
  while(i<i1){let j=i,T=D.w[i];while(j+1<i1&&D.t[j+1]-D.t[j]<=3*D.med&&Math.abs(T+D.w[j+1]-sec)<Math.abs(T-sec))T+=D.w[++j];
    if(sec>D.med&&T<0.6*sec||sec>=60&&T>1.7*Math.max(sec,D.med)){i=j+1;continue}
    const a=acc();let ep=0,op=0;for(let q=i;q<=j;q++){add(a,q);if(inEp[q])ep++;if(PM&&!PM[q])op++}const s=fin(a);if(s){if(nt){const n=net(s,BG);s.k=n&&n.sig&&n.k>0?n.k:null;s.sk=n?n.sk:null}
      // energy of an interval from its k; its error is half the distance between the energies of k ± error
      const E=s.k>0?kToE(s.k):null,sE=E!=null&&s.sk>0?Math.abs(kToE(Math.max(s.k-s.sk,s.k/3))-kToE(s.k+s.sk))/2:null;out.push({E,sE,i0:i,i1:j,t0:D.t[i]-D.w[i],t1:D.t[j],T:s.T,c:s.c,d:s.d,sd:s.sd,k:s.k,sk:s.sk,ep:ep>0,op:op>0,ex:leave&&ep>0||op>0})}i=j+1}
  const mid=v=>{v.sort((a,b)=>a-b);return v[v.length>>1]},T0=out.length?mid(out.map(g=>g.T)):sec;
  // measuring times differ a little; counts are quoted for the common length
  const keep=tight?out.filter(g=>Math.abs(g.T/T0-1)<0.1):out;for(const g of keep)g.n=Math.round(g.c*T0);keep.T=T0;keep.m=out.length?mid(out.map(g=>g.i1-g.i0+1)):1;keep.uneven=out.filter(g=>!g.ex).length-keep.filter(g=>!g.ex).length;return keep}
const stVal=(q,g)=>q==='c'?g.n:q==='d'?g.d:q==='E'?g.E:g.k,stErr=(q,g)=>q==='d'?g.sd:q==='E'?g.sE:g.sk;

/* ---------- functions for distributions ---------- */
const robust=v=>{const s=v.slice().sort((a,b)=>a-b),q=f=>s[Math.min(s.length-1,Math.floor(f*s.length))];const m=v.reduce((a,b)=>a+b,0)/v.length;return {s,m,med:q(0.5),sd:Math.max(1e-12,(q(0.84)-q(0.16))/2)||1e-12,rms:Math.sqrt(v.reduce((a,b)=>a+(b-m)**2,0)/Math.max(1,v.length-1))||1e-12}};
const simpson=(f,a,b)=>{const n=8,h=(b-a)/n;let s=f(a)+f(b);for(let i=1;i<n;i++)s+=(i%2?4:2)*f(a+i*h);return s*h/3};
// a peak has to lie in or near the plotted range and must not be much wider than it
const near=(m,s,H)=>{const w=H.hi-H.lo;return m>H.lo-.3*w&&m<H.hi+.3*w&&s>.03*H.w&&s<1.5*w};
const DM=[
 {id:'pois',n:'Poisson',only:'c',pars:['mean'],init:r=>[[r.m]],ok:p=>p[0]>0,pmf:(k,p)=>Math.exp(k*Math.log(p[0])-p[0]-lnGamma(k+1)),about:'pure counting noise of one steady rate'},
 {id:'nb',n:'Negative binomial',only:'c',pars:['mean','rate variation, %'],init:r=>[[r.m,Math.max(2,100*Math.sqrt(Math.max(1e-4,(r.sd**2-r.m)/r.m**2)))],[r.m,10]],ok:p=>p[0]>0&&p[1]>0.05&&p[1]<400,
   pmf:(k,p)=>{const r=1e4/(p[1]*p[1]),m=p[0];return Math.exp(lnGamma(k+r)-lnGamma(r)-lnGamma(k+1)+r*Math.log(r/(r+m))+k*Math.log(m/(r+m)))},about:'counting noise of a rate that itself varies'},
 {id:'gauss',n:'Gaussian',pars:['mean','σ'],init:r=>[[r.med,r.sd]],ok:(p,H)=>near(p[0],p[1],H),cdf:(a,b,p)=>Ndiff((a-p[0])/p[1],(b-p[0])/p[1]),about:'a bell curve'},
 {id:'gauss2',n:'Two Gaussians',pars:['mean 1','σ 1','mean 2','σ 2','share of 2, %'],init:r=>{const q=f=>r.s[Math.floor(f*(r.s.length-1))];return [[q(.25),r.sd/2,q(.75),r.sd/2,50],[r.med,r.sd,q(.97),r.sd,8],[r.med,r.sd,q(.03),r.sd,8],[r.med,r.sd*.8,r.med,r.sd*3,15]]},ok:(p,H)=>{const w=H.hi-H.lo;return p[4]>0.05&&p[4]<99.95&&[0,2].every(i=>p[i]>H.lo-.2*w&&p[i]<H.hi+.2*w&&p[i+1]>.05*H.w&&p[i+1]<1.5*w)},
   cdf:(a,b,p)=>(1-p[4]/100)*Ndiff((a-p[0])/p[1],(b-p[0])/p[1])+p[4]/100*Ndiff((a-p[2])/p[3],(b-p[2])/p[3]),about:'two fields or places in one window'},
 {id:'gauss3',n:'Three Gaussians',pars:['mean 1','σ 1','mean 2','σ 2','share of 2, %','mean 3','σ 3','share of 3, %'],init:r=>{const q=f=>r.s[Math.floor(f*(r.s.length-1))],a=r.s[0],b=r.s[r.s.length-1],s=r.sd;return [[q(.5),s,q(.03),s,10,q(.97),s,10],[q(.2),s/2,q(.5),s/2,33,q(.8),s/2,33],[q(.5),s,a+.12*(b-a),s,8,a+.88*(b-a),s,15],[q(.5),s*.7,a+.3*(b-a),s,20,a+.75*(b-a),s,20]]},
   ok:(p,H)=>{const w=H.hi-H.lo;return p[4]>0.05&&p[7]>0.05&&p[4]+p[7]<99.95&&[0,2,5].every(i=>p[i]>H.lo-.2*w&&p[i]<H.hi+.2*w&&p[i+1]>.05*H.w&&p[i+1]<1.5*w)},cdf:(a,b,p)=>{const g=i=>Ndiff((a-p[i])/p[i+1],(b-p[i])/p[i+1]);return (1-(p[4]+p[7])/100)*g(0)+p[4]/100*g(2)+p[7]/100*g(5)},about:'three fields or places in one window'},
 {id:'gflat',n:'Gaussian on a flat baseline',pars:['mean','σ','share of the baseline, %'],init:r=>[[r.med,r.sd,3],[r.med,r.sd,20]],ok:(p,H)=>near(p[0],p[1],H)&&p[2]>=0&&p[2]<100,cdf:(a,b,p,h)=>(1-p[2]/100)*Ndiff((a-p[0])/p[1],(b-p[0])/p[1])+p[2]/100*(b-a)/(h.hi-h.lo),about:'a bell curve plus scattered outliers'},
 {id:'stud',n:'Heavy tails (Student t)',pars:['centre','width','ν'],init:r=>[[r.med,r.sd,5]],ok:(p,H)=>near(p[0],p[1],H)&&p[2]>0.6&&p[2]<300,pdf:(x,p)=>{const [m,s,v]=p;return Math.exp(lnGamma((v+1)/2)-lnGamma(v/2))/(Math.sqrt(v*Math.PI)*s)*(1+((x-m)/s)**2/v)**(-(v+1)/2)},about:'a bell curve with more outliers; ν above 30 is a Gaussian again'},
 {id:'logn',n:'Log-normal',pars:['median','relative width, %'],init:r=>[[Math.max(r.med,1e-9),100*Math.min(1,r.sd/Math.max(r.med,1e-9))]],ok:(p,H)=>p[0]>0&&p[1]>0&&near(p[0],p[0]*p[1]/100,H),cdf:(a,b,p)=>{const s=Math.log(1+p[1]/100),z=x=>x>0?Math.log(x/p[0])/s:-40;return Ndiff(z(a),z(b))},about:'skewed: many small factors multiplied'},
 {id:'gam',n:'Gamma',pars:['mean','relative width, %'],init:r=>[[Math.max(r.m,1e-9),100*Math.min(1,r.sd/Math.max(r.m,1e-9))]],ok:(p,H)=>p[0]>0&&p[1]>0&&near(p[0],p[0]*p[1]/100,H),cdf:(a,b,p)=>{const k=1e4/(p[1]*p[1]),t=p[0]/k,Q=x=>x>0?gammaQ(k,x/t):1;return Q(a)-Q(b)},about:'skewed: sums of random energy portions'}];
function histogram(v,q,o){const disc=q==='c',s=v.slice().sort((a,b)=>a-b),n=s.length;let lo=o.from!=null?o.from:s[0],hi=o.to!=null?o.to:s[n-1];
  if(o.from==null&&o.to==null&&n>20){// a few wild values must not squeeze the rest into one bin; and the range must not end
    // exactly at the outermost value, because that would make every fitted width a little too large
    const a=s[Math.floor(.01*n)],b=s[Math.floor(.99*(n-1))],w=(b-a)||Math.abs(a)*.1||1;lo=Math.min(a-.3*w,Math.max(s[0]-.04*w,a-1.5*w));hi=Math.max(b+.3*w,Math.min(s[n-1]+.04*w,b+1.5*w));if(s[0]>=0)lo=Math.max(0,lo)}
  if(disc){lo=Math.floor(lo);hi=Math.ceil(hi)}else if(!(hi>lo)){lo-=0.5*Math.abs(lo||1);hi+=0.5*Math.abs(hi||1)}
  const iqr=s[Math.floor(.75*(n-1))]-s[Math.floor(.25*(n-1))],fd=Math.min(80,Math.max(8,Math.round((hi-lo)/(2*(iqr||(hi-lo)/5)/Math.cbrt(n)))));let nb=o.bins||fd,w;
  if(o.bw>0){// a chosen width: edges at whole multiples of it, unless the range was chosen too
    w=disc?Math.max(1,Math.round(o.bw)):o.bw;const span=disc?hi-lo+1:hi-lo;w=Math.max(w,disc?Math.ceil(span/400):span/398);if(o.from==null)lo=Math.floor(lo/w+1e-9)*w;nb=Math.max(1,(o.to!=null?Math.round:Math.ceil)(((disc?hi-lo+1:hi-lo)/w)-1e-9))}else
  if(disc){w=Math.max(1,Math.round((hi-lo+1)/nb));nb=Math.max(1,Math.ceil((hi-lo+1)/w))}else w=(hi-lo)/nb;
  const h=new Array(nb).fill(0),e=Array.from({length:nb+1},(_,i)=>lo+i*w),mem=Array.from({length:nb},()=>[]);let out=0;v.forEach((x,i)=>{let b=Math.floor((x-lo)/w+(disc?1e-9:0));if(!disc&&b===nb&&x<=hi+1e-12)b=nb-1;if(b<0||b>=nb){out++;return}h[b]++;mem[b].push(i)});
  return {h,e,w,nb,disc,lo,hi:e[nb],out,open:o.from==null&&o.to==null&&!out,mem,n:h.reduce((a,b)=>a+b,0),v:v.filter(x=>x>=lo&&x<=e[nb])}}
function binProbs(M,p,H){const P=new Array(H.nb);for(let i=0;i<H.nb;i++){const a=H.e[i],b=H.e[i+1];let s=0;
    if(M.pmf)for(let k=Math.max(0,Math.round(a));k<b-1e-9;k++)s+=M.pmf(k,p);
    else{const x0=H.disc?a-0.5:a,x1=H.disc?b-0.5:b;s=M.cdf?M.cdf(x0,x1,p,H):simpson(x=>M.pdf(x,p),x0,x1)}
    P[i]=s>0&&isFinite(s)?s:0}return P}
function fitHist(M,H){const r=robust(H.v),np=M.pars.length;if(H.h.filter(x=>x>0).length<=np)return null;
  // Poisson likelihood ratio of all bins (Baker and Cousins); the total is free. If the axis shows every value, a function
  // that puts part of itself outside is wrong there too (full); with a chosen fit range only the shape inside counts
  const full=H.open&&!M.own;let miss=0;
  const expd=p=>{const P=binProbs(M,p,H),S=P.reduce((a,b)=>a+b,0);if(!(S>0))return null;miss=full?H.n*Math.max(0,1-S):0;return P.map(x=>x*H.n/(full?Math.max(1,S):S))};
  const f=p=>{if(!M.ok(p,H))return 1e12;const E=expd(p);if(!E)return 1e12;let s=2*miss;for(let i=0;i<H.nb;i++){const m=Math.max(E[i],1e-60),n=H.h[i];s+=2*(n>0?m-n+n*Math.log(n/m):m)}return isFinite(s)?s:1e12};
  let best=null;for(const x0 of M.init(r)){const st=x0.map((v,i)=>Math.max(Math.abs(v)*0.15,/mean|centre|median/.test(M.pars[i])&&!/relative/.test(M.pars[i])?r.sd*0.4:1e-6));const q=minimise2(f,x0,st);if(!best||q.f<best.f)best=q}
  if(!best||best.f>=1e11)return null;const p=best.x;if(M.id==='gauss2'&&p[0]>p[2]){[p[0],p[2]]=[p[2],p[0]];[p[1],p[3]]=[p[3],p[1]];p[4]=100-p[4]}
  const C=covariance(f,p,p.map(v=>Math.abs(v)*0.02+1e-6)),E=expd(p);
  // a parameter that stopped at its limit is not a measurement
  const edge=p.some((v,i)=>[-1,1].some(d=>{const q=p.slice();q[i]+=d*(Math.abs(v)*.002+1e-9);return !M.ok(q,H)}));
  // goodness of fit with neighbouring bins joined until at least five are expected in each
  let chi=0,nb=0,a=0,b=0;const G=[];for(let i=0;i<H.nb;i++){a+=H.h[i];b+=E[i];if(b>=5){G.push([a,b]);a=b=0}}if(G.length&&(a||b)){G[G.length-1][0]+=a;G[G.length-1][1]+=b}for(const [n,m] of G){chi+=(n-m)**2/m;nb++}
  const ndf=nb-np-1;return {M,p,edge,scale:H.n/(full?1:binProbs(M,p,H).reduce((a,b)=>a+b,0)),e:C&&!edge?C.map((c,i)=>Math.sqrt(c[i])):p.map(()=>null),E,chi,ndf,P:chiP(chi,ndf),bic:best.f+np*Math.log(H.n),dev:best.f,np}}

/* ---------- baselines over time ---------- */
const TH=t=>{const d=new Date(t*1000);return d.getHours()+d.getMinutes()/60+d.getSeconds()/3600};
const TM=[
 {id:'c',n:'Constant',b:()=>[1],rep:(b,s)=>[['level',b[0],s(0),1]],about:'nothing changes'},
 {id:'l',n:'Straight line',b:x=>[1,x],rep:(b,s)=>[['level at the middle',b[0],s(0),1],['slope per day',b[1],s(1),1]],about:'a steady drift'},
 {id:'p2',n:'Parabola',b:x=>[1,x,x*x],rep:(b,s)=>[['level at the middle',b[0],s(0),1],['slope per day',b[1],s(1),1],['curvature per day²',b[2],s(2),1]],about:'a drift that bends'},
 {id:'p3',n:'Cubic',b:x=>[1,x,x*x,x**3],rep:(b,s)=>[['level at the middle',b[0],s(0),1],['slope per day',b[1],s(1),1],['x² term',b[2],s(2),1],['x³ term',b[3],s(3),1]],about:'a flexible smooth baseline'},
 {id:'s',n:'Daily wave',b:(x,h)=>[1,Math.cos(h*Math.PI/12),Math.sin(h*Math.PI/12)],rep:(b,s,C)=>[['mean level',b[0],s(0),1],...wave(b,C,1)],about:'a 24 hour rhythm, such as radon'},
 {id:'ls',n:'Line and daily wave',b:(x,h)=>[1,x,Math.cos(h*Math.PI/12),Math.sin(h*Math.PI/12)],rep:(b,s,C)=>[['level at the middle',b[0],s(0),1],['slope per day',b[1],s(1),1],...wave(b,C,2)],about:'a drift with a 24 hour rhythm'},
 {id:'e',n:'Decay to a level',nl:'half-life',b:(x,h,q,X)=>[1,Math.exp(-(x-X.x0)*Math.LN2/q)],rep:(b,s,C,q,sq)=>[['final level',b[0],s(0),1],['extra at the start',b[1],s(1),1],['half-life, h',q*24,sq==null?null:sq*24,0]],about:'something decaying or building up; radon daughters 0.5 to 0.7 h, thoron 10.6 h, radon 92 h'},
 {id:'j',n:'Step',nl:'time of the step',b:(x,h,q)=>[x<q?1:0,x<q?0:1],rep:(b,s,C,q,sq,X)=>[['level before',b[0],s(0),1],['level after',b[1],s(1),1],['step at',X.tm+q*86400,sq==null?null:sq*86400,2]],about:'one sudden change, such as moving the device'}];
function wave(b,C,i){const A=Math.hypot(b[i],b[i+1]),u=[b[i]/A,b[i+1]/A],v=[-b[i+1]/A**2,b[i]/A**2],q=w=>Math.sqrt(Math.max(0,w[0]*w[0]*C[i][i]+2*w[0]*w[1]*C[i][i+1]+w[1]*w[1]*C[i+1][i+1]));return [['amplitude',A,q(u),1],['highest at, h',((Math.atan2(b[i+1],b[i])*12/Math.PI)%24+24)%24,q(v)*12/Math.PI,0]]}
function linfit(B,y,s){const k=B[0].length,A=Array.from({length:k},()=>new Array(k).fill(0)),v=new Array(k).fill(0);for(let i=0;i<y.length;i++){const w=1/(s[i]*s[i]);for(let a=0;a<k;a++){v[a]+=w*B[i][a]*y[i];for(let c=0;c<k;c++)A[a][c]+=w*B[i][a]*B[i][c]}}
  const C=invert(A);if(!C||!C.every((r,i)=>r[i]>0))return null;const b=C.map(r=>r.reduce((a,x,j)=>a+x*v[j],0));let chi=0;for(let i=0;i<y.length;i++){let f=0;for(let a=0;a<k;a++)f+=B[i][a]*b[a];chi+=((y[i]-f)/s[i])**2}return isFinite(chi)?{b,C,chi}:null}
// pts: {x (days from the middle), h (local hour), y, s, T}; cnt: errors follow the fitted rate, as counts do
function fitTime(M,pts,X,cnt){const F=pts.filter(p=>!p.ex&&p.s>0),n=F.length,y=F.map(p=>p.y);let s=F.map(p=>p.s);const np=(M.pars?M.pars.length:M.b(0,0,1,X).length+(M.nl?1:0));if(n<=np)return null;
  let val,rep;
  for(let it=0;it<(cnt?4:1);it++){
    if(M.f){const g=p=>{let c=0;for(let i=0;i<n;i++){const v=M.f(F[i].xh,p);if(!isFinite(v))return 1e12;c+=((y[i]-v)/s[i])**2}return c};
      let best=val?{x:val.p,f:g(val.p)}:null;const ym=y.reduce((a,b)=>a+b,0)/n,span=F[n-1].xh-F[0].xh||1,rnd=seeded(7);
      if(!val)for(let k=0;k<60;k++){const x0=M.start.map(v=>v!=null?v*(k?1+0.3*rnd.g():1):[ym,ym*0.2,span/3,1,ym*0.05,span/10][Math.floor(rnd.u()*6)]*(rnd.u()<.2?-1:1)*Math.exp(rnd.g()));const q=minimise(g,x0,x0.map(v=>Math.abs(v)*0.3+1e-6),250*np);if(!best||q.f<best.f)best=q}
      best=minimise2(g,best.x,best.x.map(v=>Math.abs(v)*0.05+1e-9));if(best.f>=1e11)return null;const C=covariance(g,best.x,best.x.map(v=>Math.abs(v)*0.01+1e-9));val={p:best.x,f:p=>M.f(p.xh,best.x),chi:best.f};rep=()=>M.pars.map((q,i)=>[q,best.x[i],C?Math.sqrt(C[i][i]):null,0])}
    else if(!M.nl){const B=F.map(p=>M.b(p.x,p.h)),L=linfit(B,y,s);if(!L)return null;val={f:p=>M.b(p.x,p.h).reduce((a,v,j)=>a+v*L.b[j],0),chi:L.chi};rep=()=>M.rep(L.b,i=>Math.sqrt(L.C[i][i]),L.C)}
    else{const at=q=>linfit(F.map(p=>M.b(p.x,p.h,q,X)),y,s);let G=[];
      if(M.id==='j')for(let i=1;i<n;i++)G.push((F[i-1].x+F[i].x)/2);else{const a=Math.log(Math.max(1e-5,(F[n-1].x-F[0].x)/n*1.5)),b=Math.log((F[n-1].x-F[0].x)*4+1e-4);for(let i=0;i<=70;i++)G.push(Math.exp(a+(b-a)*i/70))}
      if(G.length>1500)G=G.filter((_,i)=>i%Math.ceil(G.length/1500)===0);const V=G.map(q=>{const r=at(q);return r?r.chi:Infinity});let i0=0;V.forEach((v,i)=>{if(v<V[i0])i0=i});if(!isFinite(V[i0]))return null;let q=G[i0],sq=null;
      if(M.id!=='j'){let a=Math.log(G[Math.max(0,i0-1)]),b=Math.log(G[Math.min(G.length-1,i0+1)]);const g=.6180339887,ch=z=>{const r=at(Math.exp(z));return r?r.chi:Infinity};let c=b-g*(b-a),d=a+g*(b-a),fc=ch(c),fd=ch(d);for(let k=0;k<50;k++){if(fc<fd){b=d;d=c;fd=fc;c=b-g*(b-a);fc=ch(c)}else{a=c;c=d;fc=fd;d=a+g*(b-a);fd=ch(d)}}q=Math.exp((a+b)/2)}
      const L=at(q);if(!L)return null;let sF=i=>Math.sqrt(L.C[i][i]);
      if(M.id==='j'){let a=q,b=q;for(let i=0;i<G.length;i++)if(V[i]<=V[i0]+1){a=Math.min(a,G[i]);b=Math.max(b,G[i])}sq=Math.max((b-a)/2,(F[n-1].x-F[0].x)/n/2)}
      else{const e=q*1e-3,J=F.map(p=>{const B=M.b(p.x,p.h,q,X),B2=M.b(p.x,p.h,q+e,X),B1=M.b(p.x,p.h,q-e,X);return [...B,B2.reduce((a,v,j)=>a+(v-B1[j])/(2*e)*L.b[j],0)]}),R=linfit(J,y.map(()=>0),s);if(R){sq=Math.sqrt(R.C[J[0].length-1][J[0].length-1]);sF=i=>Math.sqrt(R.C[i][i])}}
      val={f:p=>M.b(p.x,p.h,q,X).reduce((a,v,j)=>a+v*L.b[j],0),chi:L.chi};rep=()=>M.rep(L.b,sF,L.C,q,sq,X)}
    if(cnt)s=F.map(p=>Math.sqrt(Math.max(val.f(p),0.3/p.T)/p.T))}
  let chi=0,dev=0;F.forEach((p,i)=>{const f=val.f(p);chi+=((p.y-f)/s[i])**2;if(cnt){const m=Math.max(f*p.T,1e-9),c=p.y*p.T;dev+=2*(c>0?m-c+c*Math.log(c/m):m)}});if(!cnt)dev=chi;
  const ndf=n-np;return {M,f:val.f,rep:rep(),chi,ndf,P:chiP(chi,ndf),bic:dev+np*Math.log(n),np,err:p=>cnt?Math.sqrt(Math.max(val.f(p),0.3/p.T)/p.T):p.s}}

/* ---------- the pane ---------- */
let STR=null,STRANGE={h:null,t:null},STDIRTY=true;
const stDef={stView:'hist',stQ:'c',stInt:'900',stLeave:true,stDm:'pois',stTm:'c',stLog:'1',stB:0,stBw:0,stF:'a + b*exp(-x/c)',stS:'',stPl:'',stNet:'0'};
const stGet=id=>store[id]===undefined?stDef[id]:store[id];
function statsVisible(){return document.body.dataset.view==='analysis'&&document.body.dataset.pane==='fits'&&D}
function drawStats(){STDIRTY=true;if(statsVisible())runStats()}
const pText=p=>p==null?'–':p<1e-4?'< 0.0001':p<0.01?p.toFixed(4):p.toFixed(2);
const killChart=id=>{if(charts[id]){charts[id].destroy();delete charts[id]}$(id).innerHTML=''};
let STQUICK=false,STTIM=0;
// the places of the log with their time inside the window and the share of it that belongs to episodes
function placesIn(){const L=PLACES.map(p=>({id:p.id,T:0,E:0})),i1=lb(WIN[1]),sel=stGet('stPl');for(let i=lb(WIN[0]),s=0;i<i1;i++){while(s<SEGS.length-1&&SEGS[s].i1<i)s++;const p=SEGS[s]&&SEGS[s].place;if(p!=null&&L[p]){L[p].T+=D.w[i];if(inEp[i])L[p].E+=D.w[i]}}
  for(const p of L)p.ep=p.T>0?p.E/p.T:0;return L.filter(p=>p.T>0||String(p.id)===sel).sort((a,b)=>b.T-a.T)}
function runStats(){STDIRTY=false;const V=stGet('stView'),q=stGet('stQ'),sec=+stGet('stInt'),leave=!!stGet('stLeave');
  document.querySelectorAll('#stats [data-sv]').forEach(e=>{e.hidden=!e.dataset.sv.split(' ').includes(V)});document.querySelectorAll('#stView button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===V));
  $('stList').innerHTML='';$('stMsg').textContent='';STR=null;$('stClr').hidden=!(V==='hist'&&STRANGE.h||V==='time'&&STRANGE.t);if(V!=='time')$('stRT').textContent='';
  {const s=$('stPl'),h='<option value="">All in the window</option>'+placesIn().map(p=>`<option value="${p.id}">${pLabel(p.id)} (${esc(fmt(PLACES[p.id].s.c,3))} cps, ${p.T>0?esc(fmtDur(p.T))+(p.ep>.9?', in episodes':''):'not in this window'})</option>`).join('');if(s.innerHTML!==h)s.innerHTML=h;if(!PLACES[+stGet('stPl')])store.stPl='';s.value=stGet('stPl')}
  const none=(t,fix=[])=>{killChart('stM');killChart('stR');$('stBV').textContent='';$('stM').innerHTML=`<div class="empty"><div>${esc(t)}</div>${fix.length?`<div class="bar" style="justify-content:center;margin-top:12px">${fix.map(f=>`<button type="button" data-fix="${f[0]}">${esc(f[1])}</button>`).join('')}</div>`:''}</div>`;$('stPar').innerHTML='';$('stCmp').innerHTML='';$('stTxt').textContent='';$('stInfo').textContent=''};
  if(V==='noise')return noiseView(q,leave,none);
  const G0=groups(sec,leave,V==='hist'&&q==='c'),has=g=>stVal(q,g)!=null&&isFinite(stVal(q,g)),G=G0.filter(has);G.T=G0.T;G.m=G0.m;const used=G.filter(g=>!g.ex),weak=G0.filter(g=>!g.ex).length-used.length;
  const pl=stGet('stPl'),PN=pl===''?'':`Place ${pLabel(+pl)}`,net1=stGet('stNet')==='1'&&stK(q);
  if(used.length<8){// say which setting removed the intervals, and offer to change it
    const inP=G0.filter(g=>!g.op),out=inP.filter(g=>!(leave&&g.ep)),nI=n=>n?`only ${n} interval${n>1?'s':''} of ${fmtDur(G0.T)}`:`no interval of ${fmtDur(G0.T)}`,all=['pl','Show all places'],ep=['ep','Keep the episodes in'];
    if(inP.length<8&&PN)return none(`${PN} has ${nI(inP.length)} in this window. Choose a shorter interval, a longer window or another place.`,[all]);
    if(out.length<8&&leave)return none(`${PN||'This window'} ${PN?'lies':'consists'} almost entirely ${PN?'in':'of'} episodes, and “Leave out episodes” is on: of ${inP.length} intervals ${out.length?`only ${out.length} remain${out.length>1?'':'s'}`:'none remains'}.`,PN?[ep,all]:[ep]);
    if(net1)return none(`Only ${used.length} of ${out.length} intervals stand out clearly from the background, so there is hardly any net k. Choose longer intervals, another background, or raw values.`,[['raw','Show raw values']]);
    if(stK(q)&&out.length>=8)return none(`Only ${used.length} of ${out.length} intervals have a usable k, because the dose rate reads zero in the others. Choose longer intervals.`);
    return none(`There ${out.length===1?'is':'are'} ${nI(out.length)} here. Choose a shorter interval or a longer window.`)}
  if(V==='hist')histView(G,used,q,none);else timeView(G,used,q,none);
  $('stInfo').textContent=`Window ${fmtT(WIN[0])} to ${fmtT(WIN[1])}${PN?`, only ${PN.toLowerCase().replace(/ (.*)/,(m,a)=>' '+a.toUpperCase())}`:''}${leave?', without episodes':''}. `+$('stInfo').textContent;
  if(weak&&stK(q))$('stInfo').textContent+=` ${weak} interval${weak>1?'s are':' is'} left out because ${stGet('stNet')==='1'?'nothing stands out clearly from the background there':'the dose rate reads zero there, so there is no k. This favours low k and high energies; longer intervals lose fewer'}.`;
  if(G0.uneven>0&&V==='hist')$('stInfo').textContent+=` ${G0.uneven} interval${G0.uneven>1?'s are':' is'} left out because the records are unevenly spaced and counts can only be compared over equal times.`;
  if(q==='E'&&V==='hist'){const x=used.filter(g=>g.E>3000).length;if(x)$('stInfo').textContent+=` ${x} interval${x>1?'s lie':' lies'} above 3 MeV, where the energy is only extrapolated: that is typical of cosmic radiation on a flight, not of a gamma line.`}
  if(q==='E')$('stInfo').textContent+=` Energy comes from k with the ${modelName()}: the energy a single gamma line would need to give that k, not a spectrum.`}
function ownModel(kind){const t=$('stF').value,F=parseFormula(t);if(kind==='t')return {id:'own',n:'Own formula',f:F.f,pars:F.pars,start:startValues($('stS').value,F.pars),about:t};
  const st=startValues($('stS').value,F.pars);return {id:'own',n:'Own formula',pars:F.pars,own:true,init:r=>{const g=seeded(5),c=[r.med,r.sd,1,0.1,r.med*2,r.sd*3],L=[];for(let k=0;k<14;k++)L.push(st.map((v,i)=>v!=null?v*(k?1+.2*g.g():1):(k<2?c[(i+k)%6]:c[Math.floor(g.u()*6)]*Math.exp(.5*g.g()))));return L},ok:p=>p.every(isFinite),pdf:(x,p)=>{const v=F.f(x,p);return v>0?v:0},about:t}}
function cmpTable(R,cur){const best=Math.min(...R.filter(Boolean).map(r=>r.bic));
  $('stCmp').innerHTML=R.slice().sort((a,b)=>a.bic-b.bic).map(r=>`<tr tabindex="0" data-m="${r.M.id}" class="${r===cur?'on':''}" title="${esc(r.M.about)}"><td>${r===cur?'<b>'+esc(r.M.n)+'</b>':esc(r.M.n)}</td><td>${r.np}</td><td>${esc(fmt(r.chi,3))} / ${r.ndf}</td><td>${pText(r.P)}</td><td>${r.bic-best<0.05?'best':'+'+(r.bic-best).toFixed(r.bic-best<10?1:0)}</td></tr>`).join('');return best}
function verdict(r,best,R,extra){const t=[];
  if(r.ndf<1)t.push('Too few points to judge this fit.');
  else if(r.P>0.05)t.push(`“${r.M.n}” describes the data: deviations this large or larger happen by chance in ${(100*r.P).toFixed(r.P<0.1?1:0)} % of cases.`);
  else if(r.P>0.001)t.push(`“${r.M.n}” is strained: chance alone gives such deviations in only ${(100*r.P).toFixed(1)} % of cases.`);
  else t.push(`“${r.M.n}” does not describe the data${r.chi/r.ndf>1?`; the points scatter ${fmt(Math.sqrt(r.chi/r.ndf),2)} times as much as their errors allow, so the parameter errors are too small by about that factor`:''}.`);
  const b=R.find(x=>x.bic===best);if(b&&b!==r&&r.bic-best>2)t.push(`“${b.M.n}” does ${r.bic-best>10?'much ':''}better, counting its ${b.np} parameter${b.np>1?'s':''} (BIC lower by ${(r.bic-best).toFixed(r.bic-best<10?1:0)}).`);
  $('stTxt').textContent=[...t,...extra].join(' ')}
const parRow=(n,v,e)=>`<tr><td>${esc(n)}</td><td class="k">${esc(v)}${e?` <span class="mute">± ${esc(e)}</span>`:''}</td></tr>`;
const digits=(v,e)=>{if(!(e>0)||!isFinite(e))return [fmt(v,4),null];const d=Math.max(0,Math.min(12,1-Math.floor(Math.log10(e))));return [v.toFixed(d),e.toFixed(d)]};
function pullChart(x,pull,o){mount('stR',{height:110,scales:{x:{time:!!o.time,range:()=>o.xr},y:{range:(()=>{const m=Math.max(3.5,...pull.filter(v=>v!=null).map(v=>Math.min(12,Math.abs(v))))*1.1;return [-m,m]})()}},
    series:[{label:o.lab||'x'},{label:'Off by',stroke:C.ink,paths:()=>null,points:{show:false},value:(u,v)=>v==null?'–':v.toFixed(1)+' σ'}],axes:[ax(),{...ax(),size:58,label:'off by, σ'}],cursor:{drag:{x:false,y:false}},legend:{show:false},
    hooks:{drawAxes:[u=>clip(u,g=>{const Y=v=>u.valToPos(v,'y',true);g.fillStyle=C.grid;g.fillRect(u.bbox.left,Y(1),u.bbox.width,Y(-1)-Y(1));g.strokeStyle=C.mute;g.lineWidth=devicePixelRatio;g.beginPath();g.moveTo(u.bbox.left,Y(0));g.lineTo(u.bbox.left+u.bbox.width,Y(0));g.stroke()})],
      draw:[u=>clip(u,g=>{const r=devicePixelRatio,y0=u.valToPos(0,'y',true);pull.forEach((v,i)=>{if(v==null)return;const px=u.valToPos(x[i],'x',true),py=u.valToPos(Math.max(-12,Math.min(12,v)),'y',true),ex=o.ex&&o.ex[i];g.strokeStyle=g.fillStyle=ex?C.acc:Math.abs(v)>3?C.warn:C.cps;g.globalAlpha=ex?.55:1;g.lineWidth=1.2*r;if(x.length<200){g.beginPath();g.moveTo(px,y0);g.lineTo(px,py);g.stroke()}g.beginPath();g.arc(px,py,(x.length>200?1.5:2.3)*r,0,7);g.fill();g.globalAlpha=1})})]}},[x,pull])}
const dragRange=(set)=>({cursor:{drag:{x:true,y:false,setScale:false}},sel:u=>{if(u.select.width>5){const a=u.posToVal(u.select.left,'x'),b=u.posToVal(u.select.left+u.select.width,'x');setTimeout(()=>set(a,b))}}});
function histView(G,used,q,none){const Q=STQ[q],v=used.map(g=>stVal(q,g)),R0=STRANGE.h&&STRANGE.h.q===q?STRANGE.h:null,H=histogram(v,q,{bins:+stGet('stB')||0,bw:+stGet('stBw')||0,from:R0?R0.a:null,to:R0?R0.b:null});if(H.n<8)return none('Fewer than eight intervals in the chosen range.');
  if(document.activeElement!==$('stFrom'))$('stFrom').value=R0?+R0.a.toPrecision(5):'';if(document.activeElement!==$('stTo'))$('stTo').value=R0?+R0.b.toPrecision(5):'';
  STBINS(H.nb);LASTH=H.disc?H.w:+H.w.toPrecision(3);if(!STTYPE)$('stBw').value=H.disc?H.w:+H.w.toPrecision(3);$('stBw').step=H.disc?1:'any';$('stBU').textContent=H.disc?(H.w>1?'counts':'count'):Q.unit;
  $('stBV').textContent=+stGet('stBw')||+stGet('stB')?'':'automatic';
  const L=DM.filter(m=>!m.only||m.only===q);let own=null;if(stGet('stDm')==='own')try{own=ownModel('h');L.push(own)}catch(e){$('stMsg').textContent='Formula: '+e.message+'.'}
  const R=(STQUICK?L.filter(m=>m.id===stGet('stDm')):L).map(m=>fitHist(m,H)).filter(Boolean);if(!R.length)return none('Too few filled bins for a fit. Use more bins or a longer window.');
  const cur=R.find(r=>r.M.id===stGet('stDm'))||(q==='c'?R[0]:R.find(r=>r.M.id==='gauss')||R[0]);
  const x=H.h.map((_,i)=>H.disc?(H.e[i]+H.e[i+1]-1)/2:(H.e[i]+H.e[i+1])/2),y0=H.h.map(poisLo),y1=H.h.map(poisHi),lg=stGet('stLog')==='3',xr=[H.e[0]-(H.disc?.5:0)-.02*(H.hi-H.lo),H.hi-(H.disc?.5:0)+.02*(H.hi-H.lo)];
  // smooth curve: expected number per bin width, so that it runs through the expected bar heights
  const cx=[],cy=[];if(cur.M.pmf){x.forEach((a,i)=>{cx.push(a);cy.push(cur.E[i])})}else for(let i=0;i<=300;i++){const a=H.e[0]+(H.hi-H.e[0])*i/300-(H.disc?.5:0),w=H.w;cx.push(a);cy.push((cur.M.cdf?cur.M.cdf(a-w/2,a+w/2,cur.p,H):simpson(z=>cur.M.pdf(z,cur.p),a-w/2,a+w/2))*cur.scale)}
  const dr=dragRange((a,b)=>{STRANGE.h={q,a,b};runStats()});
  const u=mount('stM',{height:300,scales:{x:{time:false,range:()=>xr},y:lg?{distr:3,log:10,range:[0.4,Math.max(...y1)*1.3]}:{range:[0,Math.max(...y1,...cy)*1.05]}},
    series:[{label:Q.axis.split(',')[0],value:(u,v,s,i)=>v==null?'–':H.disc?(H.w>1?`${H.e[i]} to ${H.e[i+1]-1}`:`${H.e[i]}`):`${fmt(H.e[i],3)} to ${fmt(H.e[i+1],3)}`},{label:'Intervals',...barStyle(),paths:uPlot.paths.bars({size:[0.94,120]}),points:{show:false},value:(u,v,s,i)=>v==null?'–':`${H.h[i]} (${poisLo(H.h[i]).toFixed(1)} to ${poisHi(H.h[i]).toFixed(1)})`},{label:cur.M.n,stroke:C.acc,width:2,paths:()=>null,points:{show:false},value:(u,v)=>v==null?'–':fmt(v,3)}],
    axes:[{...ax(),label:Q.axis,values:(u,v)=>v.map(a=>a==null?'':String(+a.toPrecision(4)))},{...ax(),size:58,label:'intervals',values:(u,v)=>v.map(a=>a==null?'':String(+a.toPrecision(3)))},...(stK(q)?[{...ax(),side:0,scale:'x',size:20,space:74,grid:{show:false},ticks:{show:false},values:(u,v)=>v.map(a=>{if(a==null||!(a>0))return '';if(q==='E')return 'k '+fmt(kOf(a),3);const E=kToE(a);return E==null?'':E>3000?'> 3 MeV':E<100?'< 100 keV':eStr(E)})}]:[])],cursor:dr.cursor,
    hooks:{setSelect:[dr.sel],draw:[u=>errBars(u,{x,y:H.h.map(n=>n||null),y0,y1,col:C.cps,dot:2.6}),u=>clip(u,g=>{g.strokeStyle=C.acc;g.lineWidth=2.2*devicePixelRatio;g.beginPath();let on=false;cx.forEach((a,i)=>{if(lg&&!(cy[i]>0.05)){on=false;return}const X=u.valToPos(a,'x',true),Y=u.valToPos(cy[i],'y',true);on?g.lineTo(X,Y):g.moveTo(X,Y);on=true});g.stroke()})]}},[x,lg?H.h.map(n=>n||null):H.h,cur.E]);
  u.over.addEventListener('click',()=>{const b=u.cursor.idx;if(b==null||!H.mem[b]||!H.mem[b].length)return;listRuns('stList',H.mem[b].map(i=>used[i]).map(g=>({t0:g.t0,t1:g.t1,c:g.c,d:g.d,k:g.k})),`${Q.name} ${H.disc?`${H.e[b]}${H.w>1?` to ${H.e[b+1]-1}`:''}`:`${fmt(H.e[b],3)} to ${fmt(H.e[b+1],3)}`}`)});
  pullChart(x,H.h.map((n,i)=>cur.E[i]>=0.5||n?(n-cur.E[i])/Math.sqrt(Math.max(cur.E[i],0.5)):null),{xr,lab:Q.axis});
  const best=STQUICK?cur.bic:cmpTable(R,cur),m=v.reduce((a,b)=>a+b,0)/v.length;
  $('stPar').innerHTML=cur.M.pars.map((n,i)=>{const [a,b]=digits(cur.p[i],cur.e[i]);const loc=/^(mean|centre|median)/.test(n)&&!/variation/.test(n),c=q==='c'&&/^mean/.test(n)?`, that is ${fmt(cur.p[i]/G.T,4)} cps`:q==='k'&&loc?`, ≈ ${eText(cur.p[i])}`:Q.unit&&q!=='c'&&cur.M.id!=='own'&&!/%|ν/.test(n)?`, ${Q.unit}`:'';return parRow(n+c,a,b)}).join('')+parRow('intervals used',`${H.n} of ${G.length}`);
  const ex=[];if(q==='c'){const s2=v.reduce((a,b)=>a+(b-m)**2,0)/(v.length-1),F=s2/m,eF=F*Math.sqrt(2/(v.length-1));ex.push(`The counts vary ${fmt(F,3)} ± ${fmt(eF,1)} times as much as counting noise (variance divided by mean; 1 means pure chance${F<1-3*eF?', and below 1 means that the device smooths its readings':''}).`)}
  if(H.out)ex.push(`${H.out} interval${H.out>1?'s lie':' lies'} outside the plotted range and ${H.out>1?'are':'is'} not fitted.`);if(cur.edge)ex.push('A parameter stopped at its limit, so these data do not fix this function; the values are given without errors.');else if(cur.e.some(e=>e==null))ex.push('Some parameters are not determined by these data.');
  verdict(cur,best,R,ex);$('stInfo').textContent=`${H.n} intervals of ${fmtDur(G.T)} (mostly ${G.m} record${G.m>1?'s':''} each). Error bars: 68 % Poisson interval. χ² with neighbouring bins joined until five or more are expected.`;
  STR={csv:()=>['bin_from;bin_to;intervals;low68;high68;expected_'+cur.M.id,...H.h.map((n,i)=>[H.e[i],H.disc?H.e[i+1]-1:H.e[i+1],n,poisLo(n),poisHi(n),cur.E[i]].map(z=>+(+z).toPrecision(6)).join(';'))].join('\n')+'\n',name:'distribution'}}
function timeView(G,used,q,none){const Q=STQ[q],cnt=q==='c',tm=(G[0].t0+G[G.length-1].t1)/2,R0=STRANGE.t;
  const P=G.map(g=>{const t=(g.t0+g.t1)/2;return {g,t,x:(t-tm)/86400,xh:(t-G[0].t0)/3600,h:TH(t),T:g.T,y:cnt?g.c:stVal(q,g),s:cnt?Math.sqrt(Math.max(1,g.c*g.T))/g.T:stErr(q,g),ex:g.ex||(R0?t<R0.a||t>R0.b:false)}});
  const X={x0:P[0].x,tm},fitN=P.filter(p=>!p.ex).length;if(fitN<5)return none('Fewer than five points in the chosen range.');{const f=P.find(p=>!p.ex);X.x0=f.x}
  const L=TM.slice();if(stGet('stTm')==='own')try{L.push(ownModel('t'))}catch(e){$('stMsg').textContent='Formula: '+e.message+'.'}
  const R=L.map(m=>fitTime(m,P,X,cnt)).filter(Boolean);if(!R.length)return none('No fit possible with these points.');const cur=R.find(r=>r.M.id===stGet('stTm'))||R[0];
  const x=P.map(p=>p.t),Y=P.map(p=>p.y),y0=P.map(p=>cnt?poisLo(p.y*p.T)/p.T:p.y-p.s),y1=P.map(p=>cnt?poisHi(p.y*p.T)/p.T:p.y+p.s),un=cnt?'cps':Q.unit,lg=stGet('stLog')==='3',pick=(a,e)=>a.map((v,i)=>P[i].ex===e?v:null);
  const cxs=[];for(let i=0;i<=600;i++){const t=G[0].t0+(G[G.length-1].t1-G[0].t0)*i/600;cxs.push({t,x:(t-tm)/86400,xh:(t-G[0].t0)/3600,h:TH(t),T:G.T})}const cv=cxs.map(p=>cur.f(p));
  const inn=[...y0,...y1].filter((v,i)=>isFinite(v)&&!P[i%P.length].ex),lo=Math.min(...inn),hi=Math.max(...inn),pd=(hi-lo)*.12,all=$('stAll').checked;const yr=lg?[Math.max(Math.min(...Y.filter(v=>v>0))/1.3,1e-6),Math.max(...y1.filter(isFinite))*1.2]:all?[Math.min(0,...y0),Math.max(...y1.filter(isFinite))*1.05]:[lo-pd,hi+pd];
  const xr=[G[0].t0-.01*(G[G.length-1].t1-G[0].t0),G[G.length-1].t1+.01*(G[G.length-1].t1-G[0].t0)],dr=dragRange((a,b)=>{STRANGE.t={a,b};runStats()}),dot=P.length>250?1.5:2.6,cap=P.length>150?0:2.5;
  mount('stM',{height:300,scales:{x:{time:true,range:()=>xr},y:lg?{distr:3,log:10,range:yr}:{range:yr}},series:[{},{label:cnt?'Count rate':Q.name,stroke:C.cps,paths:()=>null,points:{show:false},value:(u,v,s,i)=>v==null?'–':`${fmt(v,3)} ± ${fmt(P[i].s,2)} ${un}`},{label:cur.M.n,stroke:C.acc,width:2,paths:()=>null,points:{show:false},value:(u,v)=>v==null?'–':fmt(v,4)+' '+un}],
    axes:[ax(),{...ax(),size:58,label:cnt?'count rate, cps':Q.axis,values:(u,v)=>v.map(a=>a==null?'':String(+a.toPrecision(3)))}],cursor:dr.cursor,
    hooks:{setSelect:[dr.sel],draw:[u=>{u.ctx.save();u.ctx.globalAlpha=.4;errBars(u,{x,y:pick(Y,true),y0,y1,col:C.mute,dot,cap,width:1});u.ctx.restore();errBars(u,{x,y:pick(Y,false),y0,y1,col:C.cps,dot,cap,width:1.1})},u=>clip(u,g=>{g.strokeStyle=C.acc;g.lineWidth=2.2*devicePixelRatio;g.beginPath();let on=false;cxs.forEach((p,i)=>{if(!isFinite(cv[i])||lg&&!(cv[i]>0)){on=false;return}const a=u.valToPos(p.t,'x',true),b=u.valToPos(cv[i],'y',true);on?g.lineTo(a,b):g.moveTo(a,b);on=true});g.stroke()})]}},[x,Y,P.map(p=>cur.f(p))]);
  const pull=P.map(p=>p.s>0?(p.y-cur.f(p))/cur.err(p):null);pullChart(x,pull,{xr,time:true,ex:P.map(p=>p.ex)});
  const best=cmpTable(R,cur);$('stPar').innerHTML=cur.rep.map(([n,v,e,k])=>{if(k===2)return parRow(n,fmtT(v),e?fmtDur(e):null);const [a,b]=digits(v,e);return parRow(n+(k===1&&un?`, ${un}`:''),a,b)}).join('')+parRow('points used',`${fitN} of ${P.length}`);
  verdict(cur,best,R,[]);
  const off=P.map((p,i)=>({t0:p.g.t0,t1:p.g.t1,c:p.g.c,d:p.g.d,k:p.g.k,z:pull[i]==null?0:Math.abs(pull[i])})).filter(r=>r.z>3.5);if(off.length)listRuns('stList',off,`Intervals more than 3.5 σ away from the ${cur.M.n.toLowerCase()}`,true);
  $('stInfo').textContent=`${P.length} points of ${fmtDur(G.T)}.${P.some(p=>p.ex)?' Grey points are not used in the fit; their distance from the curve is still shown below.':''}${cur.M.id==='own'?' In the formula x is the time in hours since the first point.':''} ${cnt?'Errors follow from the fitted count rate.':''}`;
  $('stRT').textContent=R0?`Fitting ${fmtT(R0.a)} to ${fmtT(R0.b)}`:'';
  STR={csv:()=>['start;value;error;fit;off_by_sigma;used',...P.map((p,i)=>[toLocalInput(p.g.t0).replace('T',' '),+p.y.toPrecision(6),+(p.s||0).toPrecision(4),+cur.f(p).toPrecision(6),pull[i]==null?'':+pull[i].toFixed(2),p.ex?0:1].join(';'))].join('\n')+'\n',name:'baseline'}}
let STBINS=()=>{},LASTH=null,STTYPE=false;   // sets the number of bins shown; width in use
const mr0=P=>P.slice(0,3).reduce((a,p)=>a+p.a/p.st,0)/Math.min(3,P.length);
// scatter of neighbouring intervals (Allan variance) against interval length: slow changes cancel, noise stays
function noiseView(q,leave,none){const Q=STQ[q],pts=[],tot=WIN[1]-WIN[0];let last=0;
  for(let m=1;m*D.med<=tot/8;m=Math.max(m+1,Math.round(m*1.6))){const G0=groups(m*D.med,leave),G=G0.filter(g=>!g.ex);G.T=G0.T;if(G.length<8||G.T===last)continue;last=G.T;let s=0,n=0,M=0,E=0,W=0;
    for(let i=0;i<G.length;i++){const v=q==='c'?G[i].c:stVal(q,G[i]);if(v==null)continue;M+=v;W++;E+=q==='c'?G[i].c/G[i].T:stErr(q,G[i])**2;if(i&&G[i].i0===G[i-1].i1+1){const a=q==='c'?G[i-1].c:stVal(q,G[i-1]);if(a!=null){s+=(v-a)**2;n++}}}
    if(n<6)continue;M/=W;const a=Math.sqrt(s/n/2)/M,mm=G.map(g=>q==='c'?g.c:stVal(q,g)).filter(v=>v!=null),sd=Math.sqrt(mm.reduce((p,v)=>p+(v-M)**2,0)/(mm.length-1))/M;pts.push({T:G.T,a:100*a,ea:100*a*Math.sqrt(0.75/n),sd:100*sd,es:100*sd/Math.sqrt(2*(mm.length-1)),st:100*Math.sqrt(E/W)/M,n:G.length})}
  if(pts.length<3)return none('The window is too short to compare interval lengths.');killChart('stR');
  const x=pts.map(p=>p.T),all=pts.flatMap(p=>[p.a,p.sd,p.st]).filter(v=>v>0),yr=[Math.min(...all)/1.4,Math.max(...all)*1.4],xr=[x[0]/1.3,x[x.length-1]*1.3],val=(e)=>(u,v,s,i)=>v==null?'–':`${fmt(v,3)}${e?' ± '+fmt(pts[i][e],2):''} %`;
  mount('stM',{height:340,scales:{x:{time:false,distr:3,log:10,range:xr},y:{distr:3,log:10,range:yr}},series:[{label:'Interval',value:(u,v)=>v==null?'–':fmtDur(v)},{label:'Between neighbours',stroke:C.cps,width:1.2,points:{show:false},value:val('ea')},{label:'Over the whole window',stroke:C.nat,width:1.2,points:{show:false},value:val('es')},{label:q==='c'?'Pure counting noise':'Error the tool states',stroke:C.ink,width:1.6,dash:[7,5],points:{show:false},value:val()}],
    axes:[{...ax(),splits:u=>{const w=u.bbox.width/devicePixelRatio,X=u.scales.x;let last=-99;return [1,2,5,10,30,60,120,300,600,1800,3600,7200,21600,43200,86400,172800,604800].filter(v=>{if(v<X.min||v>X.max)return false;const p=w*Math.log(v/X.min)/Math.log(X.max/X.min);if(p-last<48)return false;last=p;return true})},filter:(u,s)=>s,grid:{stroke:C.grid,width:1},ticks:{show:false},label:'interval length',values:(u,v)=>v.map(a=>a==null?'':fmtDur(a))},{...ax(),size:58,label:`scatter of ${q==='c'?'the count rate':q==='d'?'the dose rate':q==='E'?'the energy':'k'}, %`,values:(u,v)=>v.map(a=>a==null?'':String(+a.toPrecision(2)))}],cursor:{drag:{x:false,y:false}},
    hooks:{draw:[u=>{const E=(k,e,c)=>errBars(u,{x,y:pts.map(p=>p[k]),y0:pts.map(p=>p[k]-p[e]),y1:pts.map(p=>p[k]+p[e]),col:c,dot:3});E('sd','es',C.nat);E('a','ea',C.cps)}]}},[x,pts.map(p=>p.a),pts.map(p=>p.sd),pts.map(p=>p.st)]);
  const mr=pts.slice(0,3).reduce((a,p)=>a+p.a/p.st,0)/Math.min(3,pts.length),dev=pts.find(p=>p.a>1.25*mr0(pts)*p.st&&p.a-mr0(pts)*p.st>3*p.ea);
  $('stPar').innerHTML=pts.map(p=>`<tr><td>${esc(fmtDur(p.T))} <span class="mute">(${p.n} intervals)</span></td><td class="k">${esc(fmt(p.a,3))} <span class="mute">± ${esc(fmt(p.ea,1))} %, expected ${esc(fmt(p.st,3))} %</span></td></tr>`).join('');$('stCmp').innerHTML='';
  $('stTxt').textContent=`Short neighbouring intervals scatter ${fmt(mr,3)} times as much as ${q==='c'?'pure counting noise':'the stated error'}${mr<0.9?q==='c'?': less than chance allows, so the device smooths its readings':': the stated error is larger than the real one here, because counts and dose of a record rise and fall together':mr>1.15?': more than expected':', as expected'}. ${dev?`From about ${fmtDur(dev.T)} on, neighbours differ more than that: the level itself changes, and averaging longer than this gains little.`:'This holds for all interval lengths here: the level is steady, and averaging longer keeps paying off.'}`;
  $('stInfo').textContent='Blue: scatter from one interval to the next (Allan deviation), where slow changes cancel. Green: ordinary scatter over the window. Dashed: what is expected; it falls with the square root of the time.';
  STR={csv:()=>['interval_s;neighbours_percent;error;window_percent;error;expected_percent;intervals',...pts.map(p=>[p.T,p.a,p.ea,p.sd,p.es,p.st,p.n].map(z=>+(+z).toPrecision(5)).join(';'))].join('\n')+'\n',name:'noise'}}
function initStats(){const set=(id,v)=>{store[id]=v;save();if(D)runStats()};
  $('stDm').innerHTML=[...DM,{id:'own',n:'Own formula'}].map(m=>`<option value="${m.id}">${esc(m.n)}</option>`).join('');$('stTm').innerHTML=[...TM,{id:'own',n:'Own formula'}].map(m=>`<option value="${m.id}">${esc(m.n)}</option>`).join('');
  for(const id of ['stQ','stInt','stDm','stTm','stLog','stF','stS','stNet'])$(id).value=stGet(id);$('stLeave').checked=!!stGet('stLeave');
  const own=()=>{const V=stGet('stView');$('stOwn').hidden=!(V==='hist'&&stGet('stDm')==='own'||V==='time'&&stGet('stTm')==='own')};own();
  const Qs=()=>{$('stNetL').hidden=!stK(stGet('stQ'));for(const o of $('stDm').options){const m=DM.find(x=>x.id===o.value);o.hidden=o.disabled=!!(m&&m.only&&m.only!==stGet('stQ'))}if($('stDm').selectedOptions[0]?.disabled){store.stDm='gauss';$('stDm').value='gauss'}};Qs();
  $('stView').addEventListener('click',e=>{const b=e.target.closest('button');if(b){store.stView=b.dataset.v;own();set('stView',b.dataset.v)}});
  for(const id of ['stQ','stInt','stDm','stTm','stLog','stF','stS','stPl','stNet'])$(id).addEventListener('change',()=>{store[id]=$(id).value;if(id==='stQ'){Qs();STRANGE.h=null;store.stBw=0}if(id==='stPl'||id==='stNet')STRANGE.h=null;own();set(id,$(id).value)});
  STBINS=pairNum('stB',{min:2,max:400,label:'Number of bins',value:+stGet('stB')||30},(v,q)=>{store.stBw=0;STQUICK=q;set('stB',v);STQUICK=false;clearTimeout(STTIM);if(q)STTIM=setTimeout(()=>{if(statsVisible())runStats()},350)});
  {let tm=0;const w=done=>{const v=+$('stBw').value;if(!(v>0)){if(done===true&&LASTH)$('stBw').value=LASTH;return}STTYPE=done!==true;store.stB=0;if(v!==+stGet('stBw'))set('stBw',v);STTYPE=false;if(done===true&&LASTH)$('stBw').value=LASTH};$('stBw').addEventListener('input',()=>{clearTimeout(tm);tm=setTimeout(w,450)});$('stBw').addEventListener('change',()=>{clearTimeout(tm);w(true)});}
  $('stBA').addEventListener('click',()=>{store.stBw=0;set('stB',0)});
  $('stLeave').addEventListener('change',()=>set('stLeave',$('stLeave').checked));
  $('stM').addEventListener('click',e=>{const b=e.target.closest('button[data-fix]');if(!b)return;const f=b.dataset.fix;STRANGE.h=null;if(f==='ep'){$('stLeave').checked=false;set('stLeave',false)}else if(f==='pl')set('stPl','');else{$('stNet').value='0';set('stNet','0')}});$('stAll').addEventListener('change',()=>D&&runStats());
  const lim=()=>{const a=$('stFrom').value,b=$('stTo').value;STRANGE.h=a===''&&b===''?null:{q:stGet('stQ'),a:a===''?-Infinity:+a,b:b===''?Infinity:+b};if(STRANGE.h&&D){const v=groups(+stGet('stInt'),!!stGet('stLeave')).filter(g=>!g.ex).map(g=>stVal(stGet('stQ'),g)).filter(isFinite);if(a==='')STRANGE.h.a=Math.min(...v);if(b==='')STRANGE.h.b=Math.max(...v);if(!(STRANGE.h.b>STRANGE.h.a)){STRANGE.h=null;$('stMsg').textContent='“From” must be below “to”.';return}}if(D)runStats()};
  $('stFrom').addEventListener('change',lim);$('stTo').addEventListener('change',lim);$('stClr').addEventListener('click',()=>{STRANGE={h:null,t:null};$('stFrom').value=$('stTo').value='';if(D)runStats()});
  const row=e=>{const r=e.target.closest('tr[data-m]');if(!r)return;const V=stGet('stView'),id=V==='hist'?'stDm':'stTm';store[id]=r.dataset.m;$(id).value=r.dataset.m;own();set(id,r.dataset.m)};$('stCmp').addEventListener('click',row);$('stCmp').addEventListener('keydown',e=>{if(e.key==='Enter')row(e)});
  $('stSave').addEventListener('click',()=>{if(STR)download(`${STR.name}_${toLocalInput(WIN[0]).slice(0,10)}.csv`,'text/csv',STR.csv())})}
