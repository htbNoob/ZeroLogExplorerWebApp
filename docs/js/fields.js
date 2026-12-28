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
  const XE=[...new Set([...SIM.resp.E.filter(e=>e>=60),...pts.map(p=>p.E)])].sort((a,b)=>a-b);
  const at=(arr,e)=>{const i=SIM.resp.E.indexOf(e);return i<0?null:arr[i]};
  const tilt=e=>Math.pow(Math.max(e,100)/661.7,SIM.tiltGamma);
  mount('simResp',{height:280,scales:{x:{time:false,distr:3,log:10},y:{distr:3,log:10}},
    series:[{value:(u,v)=>v==null?'–':fmt(v,3)+' keV'},
      {label:'Simulated',stroke:C.cps,width:2.5,points:{show:false},spanGaps:true,value:(u,v)=>v==null?'–':fmt(v,3)},
      {label:'Threshold 10 keV',stroke:C.cps,width:1,dash:[4,4],points:{show:false},spanGaps:true,value:(u,v)=>v==null?'–':fmt(v,3)},
      {label:'Threshold 30 keV',stroke:C.cps,width:1,dash:[4,4],points:{show:false},spanGaps:true,value:(u,v)=>v==null?'–':fmt(v,3)},
      {label:'Power law',stroke:C.mute,width:1.5,dash:[8,5],points:{show:false},value:(u,v)=>v==null?'–':fmt(v,3)},
      {label:'Calibration points',stroke:C.acc,paths:()=>null,points:{show:true,size:9,fill:C.acc,stroke:C.acc},value:(u,v)=>v==null?'–':fmt(v,3)}],
    axes:[{...ax(),label:'photon energy, keV',values:(u,v)=>v.map(a=>a==null?'':fmt(a,2))},{...ax(),size:50,label:'k, cps per µSv/h',values:(u,v)=>v.map(a=>a==null?'':fmt(a,2))}],
    cursor:{drag:{x:false,y:false}}},
    [XE,XE.map(e=>{const v=at(SIM.resp.kFront,e);return v>0.5?v*tilt(e):null}),XE.map(e=>{const v=at(SIM.resp.lo,e);return v>0.5?v*tilt(e):null}),XE.map(e=>{const v=at(SIM.resp.hi,e);return v>0.5?v*tilt(e):null}),
     XE.map(e=>16*Math.pow(e/662,-1.09)),XE.map(e=>{const p=pts.find(p=>p.E===e);return p?p.k:null})]);
}
$('simSel').innerHTML=SIM.scenarios.map(r=>`<option>${esc(r.name)}</option>`).join('');
$('simSel').addEventListener('change',drawSimCharts);
$('simCopy').addEventListener('click',async()=>{const t='energy_keV,k\n'+SIM.resp.E.map((e,i)=>`${e},${(SIM.resp.kFront[i]*Math.pow(Math.max(e,100)/661.7,SIM.tiltGamma)).toPrecision(4)}`).join('\n');
  try{await navigator.clipboard.writeText(t);$('simMsg').textContent='Copied.'}catch(e){$('simMsg').textContent='The browser did not allow copying.'}});
