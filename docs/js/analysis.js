/* ---------- orchestration ---------- */
const HIST=[];
function setWin(a,b){WIN=[Math.max(a,D.t[0]),Math.min(b,D.t[D.n-1]+1)];$('w0').value=toLocalInput(WIN[0]);$('w1').value=toLocalInput(WIN[1])}
function refreshAnalysis(){if(!D)return;AUTOBG=autoBg();renderResult();renderSimTable();drawHyp();renderEpisodes();renderSegments();const b=computeBins(BG);drawK(b);drawScatter(b);drawDaily();drawHist();drawKHist();drawStats();drawMix();charts.tl&&charts.tl.redraw(false,false)}
function refreshAll(){if(!D){colors();drawSimCharts();return}colors();drawSimCharts();findEpisodes();findSegments();renderPlaces();drawTimeline();refreshAnalysis()}
function loadParts(parts,label){
  build(parts);tlRange=null;showLog(true);STRANGE={h:null,t:null};store.stPl='';HIST.length=0;$('back').hidden=true;
  setWin(D.t[0],D.t[D.n-1]+1);
  if(!$('b0').value){$('b0').value=toLocalInput(D.t[0]);$('b1').value=toLocalInput(D.t[D.n-1]+1)}
  $('src').textContent=`${label}: ${D.n.toLocaleString('en')} rate records, ${fmtT(D.t[0])} – ${fmtT(D.t[D.n-1])} ${new Date(D.t[D.n-1]*1000).getFullYear()}, ${EV.length} events.${D.one?` ${D.one} records hold only a count rate or only a dose rate; they are left out of the averages, their peaks are in the alarm events.`:''}`;$('src').title=$('src').textContent;
  refreshAll();
}
async function readFiles(list,merge){
  const out=merge?files.slice():[];const errs=[];
  for(const f of list){try{out.push(parseCSV(await f.text(),f.name))}catch(e){errs.push(e.message)}}
  if(!out.length){$('src').textContent=errs.join(' ')||'Could not read the file.';return}
  files=out;loadParts(files,files.length>1?`${files.length} files`:files[0].name);
  if(errs.length)$('src').textContent+=' Skipped: '+errs.join(' ');
}
$('fileIn').addEventListener('change',e=>{if(e.target.files.length)openFiles([...e.target.files],false);e.target.value=''});
$('fileAdd').addEventListener('change',e=>{if(e.target.files.length)openFiles([...e.target.files],true);e.target.value=''});

$('smooth').addEventListener('change',()=>D&&drawTimeline());
$('tlLog').addEventListener('change',()=>D&&drawTimeline());
$('showT').addEventListener('change',()=>D&&drawTimeline());
$('useWin').addEventListener('click',()=>{if(!charts.tl)return;const s=charts.tl.scales.x;setWin(s.min,s.max);refreshAnalysis()});
$('useBg').addEventListener('click',()=>{if(!charts.tl)return;const s=charts.tl.scales.x;$('b0').value=toLocalInput(s.min);$('b1').value=toLocalInput(s.max);$('bgMode').value='custom';$('bgCustom').hidden=false;refreshAnalysis()});
$('zoomAll').addEventListener('click',()=>{if(!charts.tl)return;tlRange=null;charts.tl.setScale('x',{min:D.t[0],max:D.t[D.n-1]})});
document.querySelectorAll('[data-p]').forEach(b=>b.addEventListener('click',()=>{if(!D)return;const p=b.dataset.p,end=D.t[D.n-1]+1;setWin(p==='all'?D.t[0]:end-86400*+p,end);refreshAnalysis()}));
['w0','w1'].forEach(id=>$(id).addEventListener('change',()=>{const a=fromLocalInput($('w0').value),b=fromLocalInput($('w1').value);if(isFinite(a)&&isFinite(b)&&b>a){WIN=[a,b];refreshAnalysis()}}));
['b0','b1'].forEach(id=>$(id).addEventListener('change',refreshAnalysis));
$('bgMode').addEventListener('change',()=>{$('bgCustom').hidden=$('bgMode').value!=='custom';refreshAnalysis()});
['thr','mrg','riseZ'].forEach(id=>$(id).addEventListener('change',()=>{if(!D)return;findEpisodes();findSegments();renderPlaces();drawTimeline();refreshAnalysis()}));
['bin','kMode','kNet'].forEach(id=>$(id).addEventListener('change',()=>{store[id]=$(id).value;save();if(D){const b=computeBins(BG);drawK(b);drawScatter(b)}}));
['bin','kMode','kNet'].forEach(id=>{if(store[id])$(id).value=store[id]});
function focusRange(t0,t1,near){
  HIST.push({w:WIN.slice(),tl:tlRange&&tlRange.slice(),bg:$('bgMode').value});$('back').hidden=false;
  if(near){$('bgMode').value='near';$('bgCustom').hidden=true}
  const span=Math.max(t1-t0,1800);setWin(t0,t1);refreshAnalysis();tlRange=[t0-span,t1+span];
  if(charts.tl)charts.tl.setScale('x',{min:tlRange[0],max:tlRange[1]});toTop();
}
$('back').addEventListener('click',()=>{const h=HIST.pop();if(!h)return;$('bgMode').value=h.bg;$('bgCustom').hidden=h.bg!=='custom';WIN=h.w;$('w0').value=toLocalInput(WIN[0]);$('w1').value=toLocalInput(WIN[1]);
  refreshAnalysis();tlRange=h.tl;if(charts.tl)charts.tl.setScale('x',tlRange?{min:tlRange[0],max:tlRange[1]}:{min:D.t[0],max:D.t[D.n-1]});$('back').hidden=!HIST.length});
document.addEventListener('click',e=>{const tr=e.target.closest('.binlist tr[data-t0]');if(!tr)return;focusRange(+tr.dataset.t0+0.01,+tr.dataset.t1+0.01,true)});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches&&e.target.matches('.binlist tr[data-t0]'))e.target.click()});
$('epBody').addEventListener('click',e=>{const tr=e.target.closest('tr[data-i]');if(!tr)return;const ep=EPS[+tr.dataset.i];focusRange(ep.t0+0.01,ep.t1+1,!!ep.z)});
$('segBody').addEventListener('click',e=>{const tr=e.target.closest('tr[data-s]');if(!tr)return;const g=SEGS[+tr.dataset.s];focusRange(g.t0+0.01,g.t1+1,true)});
['hQ','hY'].forEach(id=>$(id).addEventListener('change',()=>D&&drawHist()));
['hyInt','hyBg','hyIaea'].forEach(id=>$(id).addEventListener('change',()=>D&&drawHyp()));
['hyQ','hyCat'].forEach(id=>$(id).addEventListener('input',()=>{if(HYLIB.length)renderHypLib()}));
$('hyAll').addEventListener('click',()=>{HYALL=!HYALL;renderHypLib()});
if(store.own)$('hyOwn').value=store.own;
$('hyOwn').addEventListener('change',()=>{store.own=$('hyOwn').value;save();if(D)drawHyp()});
$('segBody').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.click()});
$('segSens').addEventListener('change',()=>{if(!D)return;findSegments();renderPlaces();drawTimeline();renderSegments()});
$('segMin').addEventListener('change',()=>D&&renderSegments());
$('cmpSel').addEventListener('change',e=>{store.cmp=e.target.value;save();if(D){drawKHist();drawScatter(computeBins(BG))}});
['khInt','khAx','khNet','khY'].forEach(id=>$(id).addEventListener('change',()=>D&&drawKHist()));
$('corr').addEventListener('change',e=>{CORR=e.target.checked;refreshAll()});
$('epBody').addEventListener('keydown',e=>{if(e.key==='Enter'){e.target.click()}});

const calChanged=()=>{store.cal=cal;save();renderCal();refreshAnalysis();drawSimCharts();syncModelSel();renderCalPts();drawCalChart();if(CALCUR)pickCalSrc()};
$('calBody').addEventListener('change',e=>{const i=+e.target.dataset.i,f=e.target.dataset.f;if(!f)return;cal[i][f]=f==='n'?e.target.value:+e.target.value;calChanged()});
$('calBody').addEventListener('click',e=>{const d=e.target.dataset.del;if(d!=null){cal.splice(+d,1);calChanged()}});
if(CALMODEL==='imp'&&!IMPORTED)CALMODEL='g4';if(CALMODEL==='fit'&&!(store.calFit&&store.calFit.p))CALMODEL='g4';$('calModel').value=CALMODEL;
const impInfo=()=>{$('impInfo').textContent=IMPORTED?`Imported: ${IMPORTED.name||'curve'}, ${IMPORTED.E.length} points, ${Math.round(IMPORTED.E[0])}–${Math.round(IMPORTED.E[IMPORTED.E.length-1])} keV.`:'Import a CSV with two columns: energy in keV and k, for example zero_response_openmc.csv.'};impInfo();
$('calModel').addEventListener('change',e=>{CALMODEL=e.target.value;if(CALMODEL==='fit'&&!CALFIT){CALMODEL='g4';e.target.value='g4'}if(CALMODEL==='imp'&&!IMPORTED){$('impInfo').textContent='Import a curve first; using the simulation meanwhile.';CALMODEL='g4';e.target.value='g4'}store.calModel=CALMODEL;save();calChanged()});
$('calImp').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const rows=[];
  for(const line of (await f.text()).split(/\r?\n/)){const n=line.split(/[,;\t ]+/).map(Number).filter(v=>isFinite(v));if(n.length>=2&&n[0]>0&&n[1]>0)rows.push([n[0],n[1]])}
  rows.sort((a,b)=>a[0]-b[0]);if(rows.length<2){$('impInfo').textContent='No energy,k pairs found in that file.';return}
  IMPORTED={E:rows.map(r=>r[0]),k:rows.map(r=>r[1]),name:f.name};store.imported=IMPORTED;CALMODEL='imp';store.calModel='imp';save();$('calModel').value='imp';impInfo();calChanged()});
$('calAdd').addEventListener('click',()=>{cal.push({n:'My source',E:0,k:0});calChanged()});
$('calPtsReset').addEventListener('click',()=>{cal=DEFCAL.map(o=>({...o}));calChanged()});
$('calWin').addEventListener('click',()=>{if(!D)return;const s=stats(WIN[0],WIN[1]);const n=net(s,getBg());const k=n&&n.sig?n.k:s&&s.k;if(!k)return;cal.push({n:'Window '+fmtT(WIN[0]),E:0,k:+k.toPrecision(4)});calChanged();$('copyMsg').textContent='Added. Type the source energy in keV into the new row.'});

function binsCSV(){
  const head='bin_start;mean_cps;sd_cps;mean_dose_uSv_h;sd_dose;k_raw;sk_raw;k_net;sk_net;E_equiv_keV;records;seconds';
  const r=binsCache.map(b=>{const n=b.net&&b.net.sig?b.net:null;const k=n?n.k:b.k;const E=kToE(k);return [toLocalInput(b.start).replace('T',' '),b.c,b.sc,b.d,b.sd,b.k,b.sk,n?n.k:'',n?n.sk:'',E?Math.round(E):'',b.n,Math.round(b.T)].map(v=>typeof v==='number'?+v.toPrecision(5):v).join(';')});
  return [head,...r].join('\n');
}
$('copyBins').addEventListener('click',async()=>{if(!D)return;try{await navigator.clipboard.writeText(binsCSV());$('copyMsg').textContent=`Copied ${binsCache.length} bins.`}catch(e){$('copyMsg').textContent='The browser did not allow copying.'}});
$('saveBins').addEventListener('click',()=>{if(!D)return;const name=`k_bins_${toLocalInput(WIN[0]).slice(0,10)}.csv`;const txt=binsCSV();
  download(name,'text/csv',txt)});

/* theme changes */
const reTheme=()=>{refreshAll();drawCalChart();if(GEO&&!$('v-geo').hidden)drawGeoSel();if(!$('v-live').hidden){if(charts.lvT){charts.lvT.destroy();delete charts.lvT}drawLive(true)}drawScales()};
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',reTheme);
new MutationObserver(reTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
