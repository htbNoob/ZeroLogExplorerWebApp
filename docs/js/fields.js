/* ---------- Simulations tab ---------- */
const HST=[[10,0.061],[15,0.83],[20,1.05],[30,0.81],[40,0.64],[50,0.55],[60,0.51],[80,0.53],[100,0.61],[150,0.89],[200,1.2],[300,1.8],[400,2.38],[500,2.93],[600,3.44],[800,4.38],[1000,5.2],[1500,6.9],[2000,8.6],[3000,11.1],[4000,13.4]];
const hsAt=E=>Math.exp(lin(HST.map(r=>Math.log(r[0])),HST.map(r=>Math.log(r[1])),Math.log(E)));
const kSimAt=E=>{const xs=SIM.resp.E.map(Math.log),ys=SIM.resp.kFront.map(v=>Math.log(Math.max(v,1e-3)));return Math.exp(lin(xs,ys,Math.log(Math.max(E,30))))};
const pmTd=s=>[[s.d,s.sd],[s.c,s.sc],[s.k,s.sk]].map(([v,e],i)=>`<td${i===2?' class="k"':''}>${esc(fmt(v,3))} <span class="mute">± ${esc(fmt(e,1))}</span></td>`).join('');
function renderSimTable(){
  const rows=SIM.scenarios.map((r,i)=>{const q=SIMERR.tot[i],pm=(v,e)=>esc(fmt(v,3))+(e>0?` <span class="mute">± ${esc(fmt(v*e,1))}</span>`:''),sh=Object.entries(r.share).map(([n,v])=>`${n} ${Math.round(v*100)}%`).join(' · ');
    return `<tr><td><b>${esc(r.name)}</b><br><span class="small mute">${esc(r.note)}</span></td><td>${pm(r.dose,q[0])}</td><td>${pm(r.cps,q[1])}</td><td class="k">${pm(r.k,q[2])}</td><td class="k">${r.kCos?esc(fmt(r.kCos,3)):'–'}</td><td>${Math.round(r.scat*100)}%</td><td class="small">${esc(sh)}</td></tr>`});
  if(D&&AUTOBG)rows.push(`<tr><td><b>Your log: background outside episodes</b><br><span class="small mute">includes cosmic radiation</span></td>${pmTd(AUTOBG)}<td>–</td><td>–</td><td>–</td></tr>`);
  if(D){const s=stats(WIN[0],WIN[1]);if(s&&s.k)rows.push(`<tr><td><b>Your log: analysis window</b><br><span class="small mute">${esc(fmtT(WIN[0]))} – ${esc(fmtT(WIN[1]))}</span></td>${pmTd(s)}<td>–</td><td>–</td><td>–</td></tr>`)}
  $('simBody').innerHTML=rows.join('');
  $('simSer').innerHTML=[['K-40','K'],['Uranium series','U'],['Thorium series','Th']].map(([n,k])=>{const r=SIM.series[k];return `<tr><td>${n}</td>${['room_unc','room','soil'].map(q=>`<td class="k">${fmt(r[q],3)}${SIMERR.ser[k][q]>0?` <span class="mute">± ${fmt(SIMERR.ser[k][q],1)}</span>`:''}</td>`).join('')}</tr>`}).join('');
}
// two histograms over energy as steps, each bin with its error bar
function drawSpectrum(id,edges,d,sd,c,sc,label){const ce=d.map((_,i)=>Math.sqrt(edges[i]*edges[i+1])),X=Array.from(edges),val=s=>(u,v,_,i)=>v==null?'–':`${fmt(v,2)} ± ${fmt(s[i],1)}`,top=Math.max(...d.map((v,i)=>v+sd[i]),...c.map((v,i)=>v+sc[i]));
  const st=uPlot.paths.stepped({align:1}),eb=(u,y,s,col)=>errBars(u,{x:ce,y:y.map((v,i)=>s[i]>0?v:null),y0:y.map((v,i)=>v-s[i]),y1:y.map((v,i)=>v+s[i]),col,cap:1.5,width:1.2});
  mount(id,{height:260,scales:{x:{time:false,distr:3,log:10,range:[edges[0],edges[edges.length-1]*1.05]},y:{range:[0,top*1.04]}},
    series:[{label:'Energy',value:(u,v,s,i)=>v==null||i>=ce.length?'–':`${fmt(edges[i],3)} to ${fmt(edges[i+1],3)} keV`},{label:'Dose',stroke:C.dose,width:1.6,paths:st,points:{show:false},value:val(sd)},{label:'Counts',stroke:C.cps,width:1.6,paths:st,points:{show:false},value:val(sc)}],
    axes:[{...ax(),label:'photon energy at the detector, keV',values:(u,v)=>v.map(a=>a==null?'':fmt(a,2))},{...ax(),size:44,label,values:(u,v)=>v.map(a=>a==null?'':fmt(a,2))}],
    hooks:{draw:[u=>{eb(u,d,sd,C.dose);eb(u,c,sc,C.cps)}]},cursor:{drag:{x:false,y:false}}},[X,[...d,null],[...c,null]])}
function drawSimCharts(){
  const i=Math.max(0,SIM.scenarios.findIndex(r=>r.name===$('simSel').value)),sc=SIM.scenarios[i];
  const X=SIM.E,dose=X.map((E,j)=>sc.spec[j]*hsAt(E)),cnt=X.map((E,j)=>sc.spec[j]*kSimAt(E)*hsAt(E));
  const md=Math.max(...dose),mc=Math.max(...cnt);
  const ed=Array.from({length:61},(_,j)=>20*150**(j/60)),rel=SIMERR.spec[i];
  drawSpectrum('simSpec',ed,dose.map(v=>v/md),dose.map((v,j)=>v/md*rel[j]),cnt.map(v=>v/mc),cnt.map((v,j)=>v/mc*rel[j]),'share per log energy (max = 1)');
  const pts=cal.filter(p=>p.E>0&&p.k>0);
  const XE=[...new Set([...G4.E,...SIM.resp.E,...pts.map(p=>p.E)])].sort((a,b)=>a-b),tilt=e=>Math.pow(Math.max(e,100)/661.7,SIM.tiltGamma);
  const g=arr=>XE.map(e=>{const i=G4.E.indexOf(e);return i<0?null:arr[i]}),cv=(u,v)=>v==null?'–':fmt(v,3),fill=(v,xs)=>XE.map(e=>e<xs[0]||e>xs[xs.length-1]?null:Math.exp(lin(xs.map(Math.log),v.map(Math.log),Math.log(e))));
  const lo=fill(G4.lo,G4.E),hi=fill(G4.hi,G4.E);
  mount('simResp',{height:300,scales:{x:{time:false,distr:3,log:10,range:[25,360000]},y:{distr:3,log:10,range:[0.5,130]}},
    series:[{value:(u,v)=>v==null?'–':eStr(v)},
      {label:'Geant4',stroke:C.cps,width:2.5,points:{show:false},spanGaps:true,value:(u,v,s,i)=>v==null?'–':`${fmt(v,3)} (${fmt(lo[i],2)} to ${fmt(hi[i],2)})`},
      {label:'Older simulation',stroke:C.mute,width:1.5,dash:[8,5],points:{show:false},spanGaps:true,value:cv},
      {label:'Calibration points',stroke:C.acc,paths:()=>null,points:{show:true,size:9,fill:C.acc,stroke:C.acc},value:cv}],
    axes:[{...ax(),label:'photon energy',values:(u,v)=>v.map(a=>a==null||!/^[13]0*$/.test(String(a))?'':eStr(a))},{...ax(),size:50,label:'k, cps per µSv/h',values:(u,v)=>v.map(a=>a==null?'':fmt(a,2))}],
    cursor:{drag:{x:false,y:false}},hooks:{drawAxes:[u=>errBand(u,XE,lo,hi,'y',C.cps)]}},
    [XE,g(G4.k),XE.map(e=>{const i=SIM.resp.E.indexOf(e);return i<0||SIM.resp.kFront[i]<0.5||e<60?null:SIM.resp.kFront[i]*tilt(e)}),XE.map(e=>{const p=pts.find(p=>p.E===e);return p?p.k:null})]);
}
$('simSel').innerHTML=SIM.scenarios.map(r=>`<option>${esc(r.name)}</option>`).join('');
$('simSel').addEventListener('change',drawSimCharts);
$('simCopy').addEventListener('click',async()=>{const t='energy_keV,k,k_low,k_high,effective_area_cm2\n'+G4.E.map((e,i)=>[e,G4.k[i],G4.lo[i],G4.hi[i],G4.R[i]].join(',')).join('\n');
  try{await navigator.clipboard.writeText(t);$('simMsg').textContent='Copied.'}catch(e){$('simMsg').textContent='The browser did not allow copying.'}});
