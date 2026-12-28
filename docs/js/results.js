/* ---------- results ---------- */
function renderResult(){
  const s=stats(WIN[0],WIN[1]);BG=getBg();
  const kv=$('kv');
  if(!s){$('kBig').textContent='–';kv.innerHTML='<dt>Window</dt><dd>too few records</dd>';$('hint').hidden=true;$('kE').textContent='';drawKScale('kScale',null);return}
  let mostlyBg=false;
  if(BG&&$('bgMode').value!=='near'){if($('bgMode').value==='auto'){let m=0,t=0;for(let i=lb(WIN[0]);i<D.n&&D.t[i]<WIN[1];i++){t+=D.w[i];if(!inEp[i])m+=D.w[i]}mostlyBg=t>0&&m/t>0.5}
    else{const ov=Math.min(WIN[1],BG.t1)-Math.max(WIN[0],BG.t0);mostlyBg=ov>0.5*(WIN[1]-WIN[0])}}
  const n=mostlyBg?{k:s.k,sk:s.sk,sig:false}:net(s,BG);
  const rows=[];
  const big=(k,sk)=>{$('kBig').innerHTML=esc(fmt(k))+(sk!=null?` <small>± ${esc(fmt(sk,2))}</small>`:'')};
  if(BG&&!mostlyBg){
    if(n.sig){big(n.k,n.sk);$('kSub').textContent='net of background, cps per µSv/h'}
    else{big(s.k,s.sk);$('kSub').textContent='raw k: the window is not clearly above background'}
  }else{big(s.k,s.sk);$('kSub').textContent=mostlyBg?'raw k, cps per µSv/h (the window is mostly background)':'raw k, cps per µSv/h'}
  const kUse=n.sig?n.k:s.k;
  const xp=fit&&kToE(kUse)&&(kToE(kUse)<fit.lo/1.5||kToE(kUse)>fit.hi*1.5);
  if(n.sig)rows.push(['Raw k',`${fmt(s.k)} ± ${fmt(s.sk,2)}`]);
  rows.push(['Mean count rate',`${fmt(s.c,4)} ± ${fmt(s.sc,2)} cps`]);
  rows.push(['Mean dose rate',`${fmt(s.d,3)} ± ${fmt(s.sd,2)} µSv/h`]);
  if(s.p0>0.002)rows.push(['Readings at zero',`${(s.p0*100).toFixed(1)}%`+(CORR?` (raw mean ${fmt(s.draw,3)})`:s.p0>0.2?' (many zeros: the mean dose rate reads too high)':'')]);
  const ct=counter(WIN[0],WIN[1]);if(ct)rows.push(['Dose counter check',`${fmt(ct.dose,3)} µSv in ${fmtDur(ct.T)} = ${fmt(ct.d,3)} µSv/h, raw k ${fmt(ct.k,3)} ± ${fmt(ct.sk,2)}`]);
  {const e=[];for(let i=lb(WIN[0]);i<D.n&&D.t[i]<WIN[1];i++)if(D.er[i]>0)e.push(D.er[i]);if(e.length){const ok=e.filter(x=>x<=30).length;e.sort((a,b)=>a-b);rows.push(['Error per record',`typically ${Math.round(e[e.length>>1])}%; 30% or better in ${ok.toLocaleString('en')} of ${e.length.toLocaleString('en')}`])}}
  if(BG&&!mostlyBg){rows.push(['Background',`${fmt(BG.c,4)} cps, ${fmt(BG.d,3)} µSv/h`]);rows.push(['Net',`${fmt(n.nc,3)} ± ${fmt(n.snc,2)} cps, ${fmt(n.nd,3)} ± ${fmt(n.snd,2)} µSv/h`])}
  rows.push(['Dose in window',`${fmt(s.dose,3)} ± ${fmt(s.sd*s.T/3600,2)} µSv`]);
  rows.push(['Measured time',`${fmtDur(s.T)}, ${s.n.toLocaleString('en')} records`]);
  kv.innerHTML=rows.map(r=>`<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join('');
  const h=hintFor(kUse);$('hint').hidden=!h||mostlyBg||(BG&&!n.sig);$('hint').textContent=h;
  $('kE').textContent=kUse?`${/^[<>]/.test(eText(kUse))?'':'≈ '}${eText(kUse)}${xp?' (extrapolated)':''}`:'';
  {const e=n.sig?n.sk:s.sk,t=kUse&&e&&kUse>e?[eText(kUse+e),eText(kUse-e)]:null;if(t&&t[0]!==t[1])$('kE').insertAdjacentHTML('beforeend',` <small>${esc(t[0].split(' ')[1]===t[1].split(' ')[1]?t[0].split(' ')[0]:t[0])} to ${esc(t[1])}</small>`)}drawKScale('kScale',kUse,n.sig?n.sk:s.sk);
}
const epBg=()=>{const m=$('bgMode').value;return m==='none'?null:m==='custom'?BG:AUTOBG};
function renderEpisodes(){
  const tb=$('epBody');
  if(!EPS.length){tb.innerHTML='<tr><td colspan="7" class="mute">Nothing stands out.</td></tr>';return}
  tb.innerHTML=EPS.map((e,i)=>{const n=net(e.s,e.b||epBg());const k=n&&n.sig?n.k:null;
    return `<tr tabindex="0" data-i="${i}"><td>${esc(fmtT(e.t0))}</td><td>${esc(fmtDur(Math.max(e.s.T,e.t1-e.t0)))}</td><td>${e.z?`${esc(fmt(e.s.c))} cps<div class="mute small">+${esc(fmt(e.s.c-(e.b?e.b.c:0),2))} over ${esc(fmt(e.b?e.b.c:0))} · ${esc(e.z.toFixed(1))} σ</div>`:`peak ${esc(fmt(e.s.mx))} cps`}</td><td>${esc(fmt(e.s.d))}</td><td class="k">${k==null?'–':esc(fmt(k)+' ± '+fmt(n.sk,2))}</td><td>${k==null?'–':esc(eText(k))}</td><td class="small wide" title="${k==null?'':esc(hintFor(k))}">${k==null?'<span class="mute">No clear net dose: too short or too noisy for k</span>':esc(hintFor(k).split(/\.\s(?=[A-Z])/)[0].replace(/\.$/,''))}</td></tr>`}).join('');
}
function renderCal(){
  doFit();
  $('calBody').innerHTML=cal.map((p,i)=>`<tr><td><input type="text" id="cn${i}" data-i="${i}" data-f="n" value="${esc(p.n)}" aria-label="Source name"></td><td><input type="number" id="ce${i}" data-i="${i}" data-f="E" value="${esc(p.E)}" min="1" step="any" aria-label="Energy in keV"></td><td><input type="number" id="ck${i}" data-i="${i}" data-f="k" value="${esc(p.k)}" min="0" step="any" aria-label="k value"></td><td><button data-del="${i}" aria-label="Remove row">✕</button></td></tr>`).join('');
  $('calFit').textContent=CURVE?`Using the ${modelName()}, ${Math.round(fit.lo)} keV – ${(fit.hi/1000).toFixed(1)} MeV; outside that range it is extrapolated. Your points stay in the table and are shown on the response chart in the Simulations tab. Between 300 keV and 1.5 MeV the curve behaves like k ∝ E^${fit.b.toFixed(2)}.`:fit?`Fit: k ∝ E^${fit.b.toFixed(2)} (energies ${Math.round(fit.lo)}–${Math.round(fit.hi)} keV; values far outside are extrapolated).`:'Add at least one point with energy and k to get energies.';
  renderGuide();renderIsotopes();renderDB();
}


/* ---------- k guide ---------- */
const kOf=E=>{if(!(E>0))return null;if(CURVE)return Math.exp(lin(CURVE.lE,CURVE.lk,Math.log(E)));return fit?Math.exp(fit.a+fit.b*Math.log(E)):null};
const eStr=E=>E>=1000?+(E/1000).toFixed(2)+' MeV':Math.round(E)+' keV';
const eRange=(lo,hi)=>lo>=1000?`${+(lo/1000).toFixed(2)}–${+(hi/1000).toFixed(2)} MeV`:hi<=1000&&hi<1000?`${lo}–${hi} keV`:`${eStr(lo)} – ${eStr(hi)}`;
const RANGES=[[3000,Infinity,'Beyond any gamma line','Charged particles: cosmic muons at flight altitude (about 0.8 net, measured on two flights), betas reaching the detector'],
 [1500,3000,'Very hard gamma','Tl-208 (2.61 MeV, thorium series), Bi-214 (1.76 MeV)'],
 [1000,1500,'Hard gamma','K-40 (1.46 MeV, potassium salts, fertiliser), Co-60'],
 [500,1000,'Medium gamma','Cs-137, Bi-214 (609 keV), Ac-228 (911 keV); indoor background usually lands here (about 10–17 with this device)'],
 [250,500,'Soft gamma','Pb-214 (295/352 keV), Pb-212 (239 keV), heavily scattered or shielded radiation'],
 [100,250,'Very soft gamma','Ra-226 (186 keV), Tc-99m (140 keV, from nuclear-medicine patients), strongly scattered fields'],
 [0,100,'X-rays, outside the calibrated range','Am-241 (60 keV), Th-234 (63/93 keV), baggage scanners; the dose reading, and so k, is unreliable here']];
const SRC=[['Cs-137 check source','662 keV',[662],'k ≈ 16 by definition: the device is calibrated on it.'],
 ['Co-60','1173 + 1333 keV',[1173,1333],'k ≈ 8, the second spec point.'],
 ['Potassium chloride (diet salt, Kali fertiliser)','1461 keV',[1461],'A clean single line: the best hard reference. Weak, so use about 1 kg and long windows.'],
 ['Thorium: gas mantles, monazite, WT20 rods','2614, 911, 583, 239 keV',[2614,239],'A wide mix. Fresh thorium (little daughter build-up) is softer than old stock.'],
 ['Uranium minerals, radium dials (in equilibrium)','1764, 1120, 609, 352, 295 keV',[1764,295],'Radon daughters dominate; expect something medium, near background-like values.'],
 ['Uranium glass and glazes (refined uranium)','1001 keV (weak), 93, 63 keV',[1001,63],'Mostly soft lines plus betas: expect a high k, partly outside the calibrated range.'],
 ['Am-241 (ionisation smoke detector)','60 keV',[60],'Below the calibrated range: only "very soft" can be read from k.'],
 ['Cosmic radiation at cruising altitude','charged particles',[],'Far below any gamma value: about 0.8 net, measured on two flights.']];
function kRangeText(lo,hi){const a=hi===Infinity?null:kOf(hi),b=lo>0?kOf(lo):null;if(a==null)return '< '+fmt(b,2);if(b==null)return '> '+fmt(a,2);return fmt(a,2)+' – '+fmt(b,2)}
function renderGuide(){
  if(!fit){$('gRanges').innerHTML='';$('gSrc').innerHTML='';$('cvF').textContent='';return}
  $('gRanges').innerHTML=RANGES.map(r=>`<tr><td class="k">${esc(kRangeText(r[0],r[1]))}</td><td>${esc(r[1]===Infinity?'> '+eStr(r[0]):r[0]===0?'< '+eStr(r[1]):eRange(r[0],r[1]))}</td><td>${esc(r[2])}</td><td>${esc(r[3])}</td></tr>`).join('');
  $('gSrc').innerHTML=SRC.map(r=>{const ks=r[2].map(E=>E<100?null:kOf(E));let t='–';
    if(r[2].length===1)t=ks[0]==null?fmt(kOf(100),2)+'+':fmt(ks[0],2);
    else if(r[2].length>1){const Es=r[2],hard=kOf(Math.max(...Es)),lo=Math.min(...Es),soft=kOf(Math.max(lo,100));t=fmt(hard,2)+' – '+fmt(soft,2)+(lo<100?'+':'')}
    else t='≈ 1';
    return `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td class="k">${esc(t)}</td><td>${esc(r[3])}</td></tr>`}).join('');
  const k0=kOf(662);$('cvF').textContent=CURVE?`Conversion uses the ${modelName()} (choose the model under Energy calibration). Between 300 keV and 1.5 MeV it behaves like k ∝ E^${fit.b.toFixed(2)}; at 662 keV k = ${fmt(k0,3)}.`:`Conversion with the current calibration: E ≈ 662 keV × (${fmt(k0,3)} ÷ k)^${(-1/fit.b).toFixed(2)}, or the other way round k ≈ ${fmt(k0,3)} × (662 keV ÷ E)^${(-fit.b).toFixed(2)}.`;
  convert();
}
function convert(){
  if(!fit)return;
  const k=+$('cvK').value,E=kToE(k);
  if(!(k>0)||E==null){$('cvE').textContent='–';$('cvEn').textContent='Enter a positive k.'}
  else{$('cvE').textContent=E>3000?'> 3 MeV':E<100?'< 100 keV':'≈ '+eStr(E);
    $('cvEn').textContent=E>3000?'Beyond any gamma line: charged particles such as cosmic muons.':E<100?'Below 100 keV the dose reading is not calibrated, so read this only as "very soft".':(E<fit.lo/1.5||E>fit.hi*1.5)?'Extrapolated beyond your calibration points.':'Within or near your calibration range.'}
  const Ei=+$('cvEi').value,kk=kOf(Ei);
  if(!(Ei>0)||kk==null){$('cvKo').textContent='–';$('cvKn').textContent='Enter an energy in keV.'}
  else{$('cvKo').textContent='k ≈ '+fmt(kk,3);$('cvKn').textContent=Ei<100?'Below the calibrated range; the device will read this unreliably.':Ei>3000?'Above the device\'s 3 MeV range.':'Expected k for a single line at this energy, after background subtraction.'}
}
['cvK','cvEi'].forEach(id=>$(id).addEventListener('input',convert));
