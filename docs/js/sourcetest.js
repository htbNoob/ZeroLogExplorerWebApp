/* ---------- hypothesis test: single line vs natural mix ---------- */
// ambient dose equivalent per photon fluence, H*(10)/Φ in pSv·cm² (ICRP 74)
const HSTAR=[[10,0.061],[15,0.83],[20,1.05],[30,0.81],[40,0.64],[50,0.55],[60,0.51],[80,0.53],[100,0.61],[150,0.89],[200,1.2],[300,1.8],[400,2.38],[500,2.93],[600,3.44],[800,4.38],[1000,5.2],[1500,6.9],[2000,8.6],[3000,11.1],[4000,13.4],[5000,15.5],[6000,17.6],[8000,21.6],[10000,25.6]];
function hstar(E){const T=HSTAR;if(E<=T[0][0])return T[0][1];for(let i=1;i<T.length;i++)if(E<=T[i][0]){const [e0,h0]=T[i-1],[e1,h1]=T[i];const f=Math.log(E/e0)/Math.log(e1/e0);return Math.exp(Math.log(h0)+f*Math.log(h1/h0))}return T[T.length-1][1]}
const U_L=[[186.2,3.6],[242.0,7.3],[295.2,18.4],[351.9,35.6],[609.3,45.5],[768.4,4.9],[934.1,3.1],[1001,0.84],[1120.3,14.9],[1238.1,5.8],[1377.7,4.0],[1729.6,2.9],[1764.5,15.3],[2204.2,4.9]];
const TH_L=[[209.3,3.9],[238.6,43.6],[241.0,4.1],[300.1,3.3],[338.3,11.3],[510.8,8.1],[583.2,30.4],[727.3,6.7],[794.9,4.3],[860.6,4.5],[911.2,25.8],[969.0,15.8],[2614.5,35.8]];
const K_L=[[1460.8,10.7]];
const scaleL=(L,a)=>L.map(([E,y])=>[E,y*a]);
const CAND=[
 {n:'Potassium (K-40), bare line',c:'n',L:K_L},
 {n:'Uranium / radium series, bare lines',c:'n',L:U_L},
 {n:'Thorium series, bare lines',c:'n',L:TH_L},
 {n:'Typical soil or concrete, bare lines',c:'n',L:[...scaleL(K_L,400),...scaleL(U_L,35),...scaleL(TH_L,30)]},
 {n:'Refined uranium (glass, glazes)',c:'n',L:[[1001,0.84],[766.4,0.29],[92.6,5.6],[63.3,3.7]]}];

/* ---------- nuclide library: main gamma lines [keV, yield % per decay], rounded from standard decay data ---------- */
const DB=[
 // natural
 {n:'K-40',h:'1.25·10⁹ a',c:'nat',L:[[1460.8,10.7]]},
 {n:'Th-234',h:'24.1 d',c:'nat',L:[[63.3,3.7],[92.6,5.6]]},
 {n:'Pa-234m',h:'1.17 min',c:'nat',L:[[1001.0,0.84],[766.4,0.29]]},
 {n:'Ra-226',h:'1600 a',c:'nat',L:[[186.2,3.6]]},
 {n:'Pb-214',h:'26.8 min',c:'nat',L:[[351.9,35.6],[295.2,18.4],[242.0,7.3]]},
 {n:'Bi-214',h:'19.9 min',c:'nat',L:[[609.3,45.5],[1764.5,15.3],[1120.3,14.9],[1238.1,5.8],[2204.2,4.9],[768.4,4.9],[1377.7,4.0]]},
 {n:'Radon daughters (Pb-214 + Bi-214)',h:'≈ 30–40 min apparent',c:'nat',L:[[351.9,35.6],[295.2,18.4],[242.0,7.3],[609.3,45.5],[1764.5,15.3],[1120.3,14.9],[1238.1,5.8],[2204.2,4.9],[768.4,4.9]]},
 {n:'Ra-226 with daughters (dials, old sources)',h:'1600 a',c:'nat',L:[[186.2,3.6],[242.0,7.3],[295.2,18.4],[351.9,35.6],[609.3,45.5],[768.4,4.9],[1120.3,14.9],[1238.1,5.8],[1764.5,15.3],[2204.2,4.9]]},
 {n:'Pb-210',h:'22.2 a',c:'nat',L:[[46.5,4.3]]},
 {n:'U-235',h:'7.04·10⁸ a',c:'nat',L:[[185.7,57.2],[143.8,11.0],[163.4,5.1],[205.3,5.0]]},
 {n:'Ac-228',h:'6.15 h',c:'nat',L:[[911.2,25.8],[969.0,15.8],[338.3,11.3],[794.9,4.3],[209.3,3.9]]},
 {n:'Ra-224',h:'3.63 d',c:'nat',L:[[241.0,4.1]]},
 {n:'Pb-212',h:'10.6 h',c:'nat',L:[[238.6,43.6],[300.1,3.3]]},
 {n:'Thoron daughters (Pb-212, Bi-212, Tl-208)',h:'10.6 h',c:'nat',L:[[238.6,43.6],[300.1,3.3],[727.3,6.7],[2614.5,35.8],[583.2,30.4],[510.8,8.1],[860.6,4.5]]},
 {n:'Bi-212',h:'60.6 min',c:'nat',L:[[727.3,6.7]]},
 {n:'Tl-208',h:'3.05 min',c:'nat',L:[[2614.5,99.8],[583.2,85.0],[510.8,22.6],[860.6,12.5]]},
 {n:'Be-7 (cosmogenic, rain)',h:'53.2 d',c:'nat',L:[[477.6,10.4]]},
 {n:'La-138 (in lanthanum)',h:'1.0·10¹¹ a',c:'nat',L:[[1435.8,67.4],[788.7,32.6]]},
 {n:'Lu-176 (in lutetium, LYSO)',h:'3.8·10¹⁰ a',c:'nat',L:[[306.8,93.6],[201.8,78.0],[88.3,14.5]]},
 // medical
 {n:'Tc-99m',h:'6.01 h',c:'med',L:[[140.5,89.0]]},
 {n:'Mo-99 / Tc-99m generator',h:'66.0 h',c:'med',L:[[140.5,87.9],[739.5,12.1],[181.1,6.0],[778.0,4.3]]},
 {n:'F-18 (PET)',h:'110 min',c:'med',L:[[511,193.5]]},
 {n:'Ga-68 (PET)',h:'67.7 min',c:'med',L:[[511,178],[1077.3,3.2]]},
 {n:'C-11 (PET)',h:'20.4 min',c:'med',L:[[511,199.5]]},
 {n:'N-13 (PET)',h:'9.97 min',c:'med',L:[[511,199.6]]},
 {n:'Rb-82 (PET)',h:'1.26 min',c:'med',L:[[511,190],[776.5,15.1]]},
 {n:'Cu-64',h:'12.7 h',c:'med',L:[[511,35.2],[1345.8,0.5]]},
 {n:'Zr-89',h:'78.4 h',c:'med',L:[[909.2,99.0],[511,45.5]]},
 {n:'Ga-67',h:'3.26 d',c:'med',L:[[93.3,38.8],[184.6,21.4],[300.2,16.6],[393.5,4.6]]},
 {n:'In-111',h:'2.80 d',c:'med',L:[[171.3,90.7],[245.4,94.1]]},
 {n:'I-123',h:'13.2 h',c:'med',L:[[159.0,83.6]]},
 {n:'I-124',h:'4.18 d',c:'med',L:[[602.7,62.9],[511,45],[1691.0,11.2],[722.8,10.4]]},
 {n:'I-125 (X-rays 27–35 keV)',h:'59.4 d',c:'med',L:[[35.5,6.7],[27.5,114]]},
 {n:'I-131',h:'8.02 d',c:'med',L:[[364.5,81.5],[637.0,7.2],[284.3,6.1],[80.2,2.6],[722.9,1.8]]},
 {n:'Tl-201 (plus Hg X-rays 69–80 keV)',h:'3.04 d',c:'med',L:[[167.4,10.0],[135.3,2.6]]},
 {n:'Xe-133',h:'5.25 d',c:'med',L:[[81.0,37.0]]},
 {n:'Kr-81m',h:'13.1 s',c:'med',L:[[190.5,67.7]]},
 {n:'Sm-153',h:'46.3 h',c:'med',L:[[103.2,29.8]]},
 {n:'Lu-177',h:'6.65 d',c:'med',L:[[208.4,10.4],[112.9,6.2]]},
 {n:'Ra-223 with daughters',h:'11.4 d',c:'med',L:[[269.5,13.9],[271.2,10.8],[351.1,13.0],[154.2,5.7],[401.8,6.6],[323.9,4.0]]},
 // check sources and industry
 {n:'Cs-137',h:'30.1 a',c:'cal',L:[[661.7,85.1]]},
 {n:'Co-60',h:'5.27 a',c:'cal',L:[[1173.2,99.85],[1332.5,99.98]]},
 {n:'Co-57',h:'272 d',c:'cal',L:[[122.1,85.6],[136.5,10.7]]},
 {n:'Ba-133',h:'10.5 a',c:'cal',L:[[356.0,62.1],[81.0,33.3],[302.9,18.3],[383.8,8.9],[276.4,7.2]]},
 {n:'Na-22',h:'2.60 a',c:'cal',L:[[511,180.7],[1274.5,99.9]]},
 {n:'Mn-54',h:'312 d',c:'cal',L:[[834.8,99.98]]},
 {n:'Zn-65',h:'244 d',c:'cal',L:[[1115.5,50.0],[511,2.8]]},
 {n:'Y-88',h:'107 d',c:'cal',L:[[1836.1,99.2],[898.0,93.7]]},
 {n:'Cd-109',h:'461 d',c:'cal',L:[[88.0,3.6]]},
 {n:'Am-241',h:'432 a',c:'cal',L:[[59.5,35.9]]},
 {n:'Eu-152',h:'13.5 a',c:'cal',L:[[121.8,28.5],[344.3,26.6],[1408.0,21.0],[964.1,14.5],[1112.1,13.7],[778.9,12.9],[1085.8,10.1],[244.7,7.6],[867.4,4.2]]},
 {n:'Eu-154',h:'8.6 a',c:'cal',L:[[123.1,40.4],[1274.4,34.8],[723.3,20.1],[1004.8,18.0],[873.2,12.1],[996.3,10.5]]},
 {n:'Eu-155',h:'4.76 a',c:'cal',L:[[86.5,30.7],[105.3,21.1]]},
 {n:'Bi-207',h:'31.6 a',c:'cal',L:[[569.7,97.8],[1063.7,74.5],[1770.2,6.9]]},
 {n:'Ho-166m',h:'1200 a',c:'cal',L:[[184.4,72.5],[810.3,57.1],[711.7,54.9],[280.5,29.5],[830.6,9.7]]},
 {n:'Ir-192 (radiography)',h:'73.8 d',c:'cal',L:[[316.5,82.7],[468.1,47.8],[308.5,29.7],[296.0,28.7],[604.4,8.2],[612.5,5.3],[588.6,4.5]]},
 {n:'Se-75 (radiography)',h:'120 d',c:'cal',L:[[264.7,58.9],[136.0,58.5],[279.5,25.0],[121.1,17.2],[400.7,11.4]]},
 {n:'Yb-169',h:'32.0 d',c:'cal',L:[[63.1,44.2],[198.0,35.9],[177.2,22.2],[109.8,17.5],[130.5,11.3],[307.7,10.1]]},
 {n:'Sr-85',h:'64.8 d',c:'cal',L:[[514.0,96.0]]},
 {n:'Hg-203',h:'46.6 d',c:'cal',L:[[279.2,81.5]]},
 {n:'Au-198',h:'2.70 d',c:'cal',L:[[411.8,95.6]]},
 {n:'Sc-46',h:'83.8 d',c:'cal',L:[[1120.5,99.99],[889.3,99.98]]},
 {n:'Cr-51',h:'27.7 d',c:'cal',L:[[320.1,9.9]]},
 {n:'Fe-59',h:'44.5 d',c:'cal',L:[[1099.2,56.5],[1291.6,43.2]]},
 {n:'Co-58',h:'70.9 d',c:'cal',L:[[810.8,99.4],[511,30.0]]},
 // fission and activation products
 {n:'Cs-134',h:'2.06 a',c:'fis',L:[[604.7,97.6],[795.9,85.5],[569.3,15.4],[801.9,8.7],[563.2,8.4],[1365.2,3.0]]},
 {n:'Cs-136',h:'13.2 d',c:'fis',L:[[818.5,99.7],[1048.1,79.8],[340.5,42.2],[1235.4,19.8]]},
 {n:'I-132',h:'2.30 h',c:'fis',L:[[667.7,98.7],[772.6,75.6],[954.6,17.6],[522.7,16.0]]},
 {n:'Te-132',h:'3.20 d',c:'fis',L:[[228.2,88.0],[49.7,15.0]]},
 {n:'Xe-135',h:'9.14 h',c:'fis',L:[[249.8,90.2]]},
 {n:'Ba-140',h:'12.8 d',c:'fis',L:[[537.3,24.4],[162.7,6.2]]},
 {n:'La-140',h:'1.68 d',c:'fis',L:[[1596.2,95.4],[487.0,45.5],[815.8,23.3],[328.8,20.3],[925.2,6.9]]},
 {n:'Zr-95',h:'64.0 d',c:'fis',L:[[756.7,54.4],[724.2,44.2]]},
 {n:'Nb-95',h:'35.0 d',c:'fis',L:[[765.8,99.8]]},
 {n:'Ru-103',h:'39.3 d',c:'fis',L:[[497.1,91.0]]},
 {n:'Ru-106 / Rh-106',h:'1.02 a',c:'fis',L:[[511.9,20.4],[621.9,9.9],[1050.4,1.5]]},
 {n:'Ag-110m',h:'250 d',c:'fis',L:[[657.8,95.6],[884.7,75.0],[937.5,35.0],[1384.3,25.0],[763.9,22.3],[706.7,16.7],[1505.0,13.2]]},
 {n:'Sb-124',h:'60.2 d',c:'fis',L:[[602.7,97.8],[1691.0,47.6],[722.8,10.7]]},
 {n:'Sb-125',h:'2.76 a',c:'fis',L:[[427.9,29.6],[600.6,17.8],[635.9,11.3],[463.4,10.5]]},
 {n:'Ce-141',h:'32.5 d',c:'fis',L:[[145.4,48.4]]},
 {n:'Ce-144 / Pr-144',h:'285 d',c:'fis',L:[[133.5,11.1],[696.5,1.3]]},
 {n:'Na-24',h:'15.0 h',c:'fis',L:[[1368.6,100],[2754.0,99.9]]},
 {n:'Ar-41',h:'109 min',c:'fis',L:[[1293.6,99.2]]},
 {n:'Kr-85',h:'10.7 a',c:'fis',L:[[514.0,0.43]]},
 {n:'Pu-239 (gamma barely detectable)',h:'2.41·10⁴ a',c:'fis',L:[[129.3,0.0063],[413.7,0.0015]]}];
const CATN={nat:'Natural',med:'Medical',cal:'Check sources, industry',fis:'Fission, activation',own:'Your lines',iaea:'IAEA database'};
function ownCand(){const t=$('hyOwn').value,L=[];for(const tok of t.split(/[;,]+/)){const m=/^\s*(\d+(?:\.\d+)?)\s*(?::\s*(\d+(?:\.\d+)?))?\s*%?\s*$/.exec(tok);if(m&&+m[1]>0)L.push([+m[1],m[2]?+m[2]:100])}return L.length?{n:'Your lines: '+L.map(l=>l[0]).join(', ')+' keV',h:'',c:'own',L}:null}
const lowShare=L=>{let a=0,b=0;for(const [E,y] of L){const h=y*hstar(E);b+=h;if(E<100)a+=h}return b>0?a/b:0};
let HYLIB=[],HYALL=false;
function renderHypLib(){
  const q=$('hyQ').value.trim().toLowerCase(),cat=$('hyCat').value;
  let r=HYLIB.filter(c=>((cat==='all'&&c.c!=='iaea')||c.c===cat||c.c==='own')&&(!q||c.n.toLowerCase().includes(q)||c.c==='own'));
  const own=r.filter(c=>c.c==='own');r=r.filter(c=>c.c!=='own');
  const shown=[...own,...(HYALL?r:r.slice(0,10))];
  $('hyS').innerHTML=shown.length?shown.map(c=>{const col=c.c==='own'?C.cps:c.c==='nat'?C.nat:C.acc;return `<tr><td>${esc(c.n)}${lowShare(c.L)>0.3?' <span class="mute">(mostly below 100 keV)</span>':''}</td><td class="small">${esc(CATN[c.c])}</td><td class="k" style="color:${col}">${esc(fmt(c.k))}</td><td>${esc(c.D.toFixed(1))}</td><td><div class="bar"><i style="width:${(100*c.rel).toFixed(1)}%;background:${col}"></i></div></td></tr>`}).join(''):'<tr><td colspan="5" class="mute">Nothing matches.</td></tr>';
  $('hyAll').hidden=r.length<=10;$('hyAll').textContent=HYALL?'Show the best 10':`Show all ${r.length}`;
}
function kMix(L){let num=0,den=0;for(const [E,y] of L){const k=kLine(E);if(!(k>0))continue;const h=y*hstar(E);num+=h*k;den+=h}return den>0?num/den:null}

function drawHyp(){
  const L=+$('hyInt').value,pts=[];
  for(let t=WIN[0];t<WIN[1];t+=L){const s=stats(t,Math.min(t+L,WIN[1]));if(!s||s.T<0.5*Math.min(L,WIN[1]-t)||!(s.sd>0))continue;pts.push(s)}
  const useBg=$('hyBg').checked&&BG&&BG.sd>0;if(useBg)pts.push(BG);
  const clear=msg=>{$('hyV').textContent='–';$('hyHead').textContent=msg;$('hyNote').textContent='';$('hyS').innerHTML='';$('hyAll').hidden=true;$('hyN').innerHTML='';if(charts.hyc){charts.hyc.destroy();delete charts.hyc}$('hyc').innerHTML=''};
  if(!fit)return clear('Add calibration points first.');
  if(pts.length<2)return clear('Needs at least two points: use a longer window, shorter intervals, or include the background.');
  const chi=k=>{let W=0,A=0;for(const p of pts){const w=1/(p.sc*p.sc+k*k*p.sd*p.sd);W+=w;A+=w*(p.c-k*p.d)}const a=A/W;let x=0;for(const p of pts){const w=1/(p.sc*p.sc+k*k*p.sd*p.sd);x+=w*(p.c-a-k*p.d)**2}return x};
  const G=[];for(let i=0;i<400;i++)G.push(0.2*10**(i*Math.log10(2500)/399));
  const C2=G.map(chi);let im=0;for(let i=1;i<G.length;i++)if(C2[i]<C2[im])im=i;
  const cmin=C2[im],dof=pts.length-2,s2=dof>0?Math.max(1,cmin/dof):1;
  let ilo=im,ihi=im;while(ilo>0&&(C2[ilo-1]-cmin)/s2<=1)ilo--;while(ihi<G.length-1&&(C2[ihi+1]-cmin)/s2<=1)ihi++;
  const kh=G[im],edge=im<3||im>G.length-4;
  const sc=n=>SIM.scenarios.find(x=>x.name===n);
  const N=[...CAND.map(c=>({...c,k:kMix(c.L)})),
    {n:'Walls and floors, scattered field (simulated)',c:'n',k:sc('Concrete room, centre').k},
    {n:'Walls and floors + cosmic (simulated)',c:'n',k:sc('Concrete room, centre').kCos},
    {n:'Soil outdoors, scattered field (simulated)',c:'n',k:sc('Outdoors on typical soil, 1 m').k},
    {n:'Soil outdoors + cosmic (simulated)',c:'n',k:sc('Outdoors on typical soil, 1 m').kCos},
    {n:'K-40 in walls, scattered (simulated)',c:'n',k:SIM.series.K.room},
    {n:'Uranium series in walls, scattered (simulated)',c:'n',k:SIM.series.U.room},
    {n:'Thorium series in walls, scattered (simulated)',c:'n',k:SIM.series.Th.room},
    ...LABKEEP.filter(l=>l.nat).map(l=>({n:'Lab: '+l.name,c:'n',k:l.k}))].filter(c=>c.k>0);
  if(BG&&BG.k>0)N.push({n:'Same mix as your background',c:'n',k:BG.k,emp:1});
  const own=ownCand();
  HYLIB=[...(own?[own]:[]),...DB,...($('hyIaea').checked?iaeaDB().filter(e=>e.s>=3600):[])].map(c=>({...c,k:kMix(c.L)})).filter(c=>c.k>0);
  HYLIB.push({n:'Cs-137 fallout in soil, scattered field (simulated)',c:'fis',L:[[661.7,85.1]],k:sc('Chernobyl Cs-137 in soil, 1 m').k});
  LABKEEP.filter(l=>!l.nat).forEach(l=>HYLIB.push({n:'Lab: '+l.name,c:'own',L:[[662,1]],k:l.k}));
  for(const c of [...N,...HYLIB]){c.D=(chi(c.k)-cmin)/s2;c.rel=Math.exp(-c.D/2)}
  N.sort((a,b)=>a.D-b.D);HYLIB.sort((a,b)=>a.D-b.D);
  // a "single source" is anything that is not part of the natural background
  const S=HYLIB.filter(c=>c.c!=='nat'),cands=[...N,...S.slice(0,12)];
  const bs=S[0],bn=N[0],dd=bs.D-bn.D,LR=Math.exp(Math.abs(dd)/2);
  let v;
  if(Math.min(bs.D,bn.D)>9)v='Neither fits';
  else if(Math.abs(dd)<2)v='Can\'t tell them apart';
  else v=dd>0?'Favours a natural mix':'Favours a single source';
  $('hyV').textContent=v;
  $('hyHead').textContent=`Slope k = ${fmt(kh)} (1σ range ${fmt(G[ilo],2)}–${fmt(G[ihi],2)}), ${/^[<>]/.test(eText(kh))?'':'≈ '}${eText(kh)}. Best single source: ${bs.n} (k ${fmt(bs.k)}). Best natural: ${bn.n} (k ${fmt(bn.k)}).`+
    (Math.min(bs.D,bn.D)>9?` No candidate comes close; a slope this ${kh<3?'low points to charged particles such as cosmic radiation':'far off points to something not in the list'}.`:Math.abs(dd)<2?` Their likelihoods differ by only ${fmt(LR,2)}×.`:` The ${dd>0?'natural mix':'single source'} fits ${fmt(LR,2)}× better.`);
  const notes=[`${pts.length-(useBg?1:0)} intervals${useBg?' plus the background':''}.`];
  if(edge)notes.push('The best slope sits at the edge of the search range, so the data barely constrain it.');
  else if(G[ihi]/G[ilo]>2.5)notes.push('The slope is only loosely pinned down: the dose rate barely varies compared with its noise, so most candidates stay possible.');
  if(s2>1.5)notes.push(`The points scatter ${fmt(Math.sqrt(s2),2)}× more than their error bars; uncertainties were widened to match.`);
  if(!useBg&&$('hyBg').checked)notes.push('No background is set, so only the variation inside the window is used.');
  $('hyNote').textContent=notes.join(' ');
  const row=(c,col)=>`<tr><td>${esc(c.n)}</td><td class="k" style="color:${col}">${esc(fmt(c.k))}</td><td>${esc(c.D.toFixed(1))}</td><td><div class="bar"><i style="width:${(100*c.rel).toFixed(1)}%;background:${col}"></i></div></td></tr>`;
  renderHypLib();
  $('hyN').innerHTML=N.map(c=>row(c,C.nat)).join('');
  // profile chart: Δχ² against k, candidates as dots
  const X=[...new Set([...G,...cands.map(c=>c.k).filter(k=>k>=G[0]&&k<=G[G.length-1])])].sort((a,b)=>a-b);
  const Y=X.map(k=>Math.min((chi(k)-cmin)/s2,30)),YS=X.map(k=>{const c=S.slice(0,12).find(c=>c.k===k);return c?Math.min(c.D,30):null}),YN=X.map(k=>{const c=N.find(c=>c.k===k);return c?Math.min(c.D,30):null});
  mount('hyc',{height:260,scales:{x:{time:false,distr:3,log:10},y:{range:[0,20]}},
    series:[{value:(u,v)=>v==null?'–':'k '+fmt(v)},{label:'Δχ²',stroke:C.ink,width:2,points:{show:false},value:(u,v)=>v==null?'–':v.toFixed(1)},
      {label:'Single sources',stroke:C.acc,paths:()=>null,points:{show:true,size:9,fill:C.acc,stroke:C.acc},value:(u,v)=>v==null?'–':v.toFixed(1)},
      {label:'Natural',stroke:C.nat,paths:()=>null,points:{show:true,size:9,fill:C.nat,stroke:C.nat},value:(u,v)=>v==null?'–':v.toFixed(1)}],
    axes:[{...ax(),label:'k, cps per µSv/h (log scale)',values:(u,v)=>v.map(a=>a==null?'':fmt(a,2))},{...ax(),size:44,label:'Δχ² (lower fits better)'}],
    hooks:{drawAxes:[u=>clip(u,ctx=>{ctx.fillStyle=C.grid;const y1=u.valToPos(1,'y',true),y0=u.valToPos(0,'y',true);ctx.fillRect(u.bbox.left,y1,u.bbox.width,y0-y1)})]},
    cursor:{drag:{x:false,y:false}}},[X,Y,YS,YN]);
}
