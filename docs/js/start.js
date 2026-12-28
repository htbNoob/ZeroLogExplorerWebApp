/* ---------- the k scale: where a k value lies between cosmic radiation and X-rays ---------- */
// Everything on it comes from the energy model in use, so it moves when the calibration changes.
const KS={},KLO=0.55,KHI=75;
const KREGIONS=[[Infinity,3000,'Particles','Charged particles, such as cosmic radiation on a flight'],[3000,1000,'Hard gamma','Hard gamma: K-40, Co-60, Tl-208'],[1000,500,'Medium','Medium gamma: Cs-137, Bi-214; indoor background is usually here'],[500,100,'Soft gamma','Soft or strongly scattered gamma'],[100,0,'X-rays','X-rays: the dose reading is not calibrated below 100 keV']];
const KMARKS=[['Cs-137',661.7,3],['Co-60',1250,2],['Tl-208',2614,2],['Pb-214',352,1],['K-40',1461,1],['Ra-226',186,1],['Bi-214',609,0]];
let KSC=null;
function drawKScale(id,k,sk){KS[id]=[k,sk];const el=$(id),W=el&&el.clientWidth;if(!W||!fit)return;
  const L0=Math.log(KLO),L1=Math.log(KHI),pad=2,x=v=>pad+(W-2*pad)*(Math.log(Math.min(KHI,Math.max(KLO,v)))-L0)/(L1-L0),f=n=>n.toFixed(1);
  if(!KSC){KSC=document.createElement('canvas').getContext('2d')}KSC.font='500 12px '+FONT;const tw=s=>KSC.measureText(s).width;
  const y0=20,bh=18,y1=y0+bh;let s='';
  KREGIONS.forEach(([hi,lo,name,tip],i)=>{const a=hi===Infinity?KLO:kOf(hi),b=lo?kOf(lo):KHI,xa=x(a),xb=x(b);if(xb-xa<1)return;
    s+=`<g class="r${i}"><title>${esc(tip)}</title><rect x="${f(xa)}" y="${y0}" width="${f(xb-xa-1)}" height="${bh}"/>${xb-xa>tw(name)+10?`<text x="${f((xa+xb)/2)}" y="${y0+13}" text-anchor="middle">${esc(name)}</text>`:''}</g>`});
  // names of known lines, most useful first, as many as fit
  const used=[];if(k>0){const c=x(k),w=tw(fmt(k))/2+9;used.push([c-w,c+w])}
  for(const [n,E] of KMARKS.slice().sort((a,b)=>b[2]-a[2])){const v=kOf(E);if(!(v>KLO&&v<KHI))continue;const c=x(v),w=tw(n)/2+5;if(used.some(([a,b])=>c+w>a&&c-w<b)||c-w<0||c+w>W)continue;used.push([c-w,c+w]);
    s+=`<g class="src"><text x="${f(c)}" y="11" text-anchor="middle">${n}</text><path d="M${f(c)} 14V${y0}"/></g>`}
  for(const v of [1,2,5,10,20,50])s+=`<g class="tick"><path d="M${f(x(v))} ${y1}v4"/><text x="${f(x(v))}" y="${y1+16}" text-anchor="middle">${v}</text></g>`;
  const eu=[];for(const E of [100,1000,300,2000,500,200]){const v=kOf(E);if(!(v>KLO&&v<KHI))continue;const t=E>=1000?E/1000+' MeV':E+' keV',c=x(v),w=tw(t)/2+6;if(eu.some(([a,b])=>c+w>a&&c-w<b)||c+w>W-2)continue;eu.push([c-w,c+w]);s+=`<text class="en" x="${f(c)}" y="${y1+31}" text-anchor="middle">${t}</text>`}
  s+=`<text class="ax" x="${pad}" y="${y1+16}">k</text><text class="ax" x="${pad}" y="${y1+31}">energy</text>`;
  if(k>0){const c=x(k),a=sk>0?x(Math.max(KLO,k-sk)):c,b=sk>0?x(k+sk):c,lab=fmt(k),w=tw(lab)+12,lx=Math.min(W-w,Math.max(0,c-w/2));
    s+=`<g class="now"><rect class="sd" x="${f(a)}" y="${y0-3}" width="${f(Math.max(2,b-a))}" height="${bh+6}"/><path d="M${f(c)} ${y0-5}V${y1+5}"/><path class="hd" d="M${f(c-5)} ${y0-6}h10l-5 6z"/><rect class="tag" x="${f(lx)}" y="-1" width="${f(w)}" height="16" rx="2"/><text x="${f(lx+w/2)}" y="11.5" text-anchor="middle">${esc(lab)}</text></g>`}
  el.innerHTML=`<svg width="${W}" height="${y1+36}" role="img" aria-label="${k>0?`k ${esc(fmt(k))}, about ${esc(eText(k))}`:'Scale of k and energy'}">${s}</svg>`}
function drawScales(){for(const id of ['kScale','kScale0','lvScale'])drawKScale(id,...(KS[id]||[null]))}
new ResizeObserver(drawScales).observe(document.body);

/* ---------- light or dark ---------- */
const isDark=()=>{const t=document.documentElement.dataset.theme;return t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches};
const lookLabel=()=>{$('look').textContent=isDark()?'Light':'Dark';$('look').title=`Switch to the ${isDark()?'light':'dark'} look`;document.querySelector('meta[name=theme-color]').content=isDark()?'#0f1f1a':'#15302a'};
$('look').addEventListener('click',()=>{const t=isDark()?'light':'dark',sys=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
  if(t===sys){delete document.documentElement.dataset.theme;delete store.look}else{document.documentElement.dataset.theme=t;store.look=t}save();lookLabel()});

/* ---------- files: by button, dropped on the page, opened with the installed app or shared to it ---------- */
const isTrack=async f=>{if(/\.(zrctrk|rctrk|zip)$/i.test(f.name))return true;const u=new Uint8Array(await f.slice(0,16).arrayBuffer());return u[0]===0x50&&u[1]===0x4B||/^\uFEFF?Track:/.test(decodeText(u))};
async function openFiles(list,merge){const T=[],C=[];for(const f of list)(await isTrack(f)?T:C).push(f);
  if(C.length){if(document.body.dataset.view!=='analysis')location.hash='#analysis';await readFiles(C,merge&&!!D)}
  if(T.length){location.hash='#geo';await geoOpen(T)}}
function loadText(text,name){try{files=[parseCSV(text,name)];loadParts(files,name)}catch(e){$('src').textContent=e.message}}
function showLog(on){document.body.classList.toggle('haslog',on)}
let dragN=0;
addEventListener('dragenter',e=>{if([...(e.dataTransfer?.types||[])].includes('Files')){dragN++;document.body.classList.add('drag')}});
addEventListener('dragleave',()=>{if(dragN&&!--dragN)document.body.classList.remove('drag')});
addEventListener('dragover',e=>e.preventDefault());
addEventListener('drop',e=>{e.preventDefault();dragN=0;document.body.classList.remove('drag');const f=[...(e.dataTransfer?.files||[])];if(f.length)openFiles(f,false)});
if('launchQueue' in window)launchQueue.setConsumer(async p=>{if(p.files&&p.files.length)openFiles(await Promise.all(p.files.map(h=>h.getFile())),false)});
async function takeShared(){try{const c=await caches.open('zle-shared'),out=[];for(const k of await c.keys()){const r=await c.match(k);out.push(new File([await r.blob()],decodeURIComponent(r.headers.get('x-name')||'shared.csv')));await c.delete(k)}if(out.length)openFiles(out,false)}catch(e){}}
$('exLog').addEventListener('click',()=>loadText(exampleLog(),'Example log (simulated)'));
$('exLog2').addEventListener('click',()=>loadText(exampleLog(),'Example log (simulated)'));
$('exTrack').addEventListener('click',()=>geoOpen([{name:'example.rctrk',raw:new TextEncoder().encode(exampleTrack())}]));

/* ---------- screen stays on while recording ---------- */
let WAKE=null;
async function keepScreenOn(on){try{if(on){if(navigator.wakeLock&&!WAKE){WAKE=await navigator.wakeLock.request('screen');WAKE.addEventListener('release',()=>{WAKE=null})}}else if(WAKE){await WAKE.release();WAKE=null}}catch(e){WAKE=null}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&REC.on)keepScreenOn(true);else if(REC.on)persistRec()});
addEventListener('beforeunload',e=>{if(REC.on){persistRec();e.preventDefault();e.returnValue=''}});

/* ---------- start ---------- */
if(narrow())$('kvd').open=false;
initLab();fillCmp();initLive();initGeo();initStats();initMix();initBins();renderCal();calcs();colors();renderSimTable();drawSimCharts();drawCalChart();lookLabel();route();
// canvases draw with whatever font is there, so draw again once the page's own fonts have arrived
Promise.all(['400 12px "Fira Sans Condensed"','500 12px "Fira Sans Condensed"','600 12px "Fira Sans Condensed"'].map(f=>document.fonts.load(f))).then(()=>reTheme()).catch(()=>{});
if(location.hash==='#shared'){history.replaceState(null,'','#analysis');route();takeShared()}
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'))navigator.serviceWorker.register('sw.js').catch(()=>{});
