/* ======================= live view ======================= */
function liveTick(){const r=LV.last;
  $('lcdC').textContent=r?`${fmt(r.c,3)} cps${r.ce?` ±${Math.round(r.ce)}%`:''}`:'–';
  $('lcdD').textContent=r?`${fmt(r.d,3)} µSv/h${r.de?` ±${Math.round(r.de)}%`:''}`:'–';
  $('lvMeta').textContent=[LV.bat!=null?`battery ${Math.round(LV.bat)}%`:'',LV.temp!=null?`${LV.temp.toFixed(1)} °C`:''].filter(Boolean).join(' · ');
  renderRec();if(!$('v-live').hidden)drawLive()}
let drawT=0;
function drawLive(force){const now=Date.now();if(!force&&now-drawT<900)return;drawT=now;drawLiveT();drawLiveK();renderCalLive()}
function curRows(){return REC.rows.length?recRows(REC.rows):recRows([...MON.rt,...MON.raw].sort((a,b)=>a.t-b.t))}
function renderRec(){const n=REC.rows.length,dur=REC.rows.length?(REC.rows[n-1].t-REC.rows[0].t)/1000:0;
  $('lvRec').textContent=REC.on?'Stop':'Start';$('lvRec').classList.toggle('rec',REC.on);
  $('lvRecInfo').textContent=REC.on?`Recording · ${fmtDur(dur)} · ${n} readings`:n?`Stopped · ${fmtDur(dur)} recorded`:LV.state==='ready'?'Live, not recording':'';
  for(const b of document.querySelectorAll('#lvPh button'))b.setAttribute('aria-pressed',b.dataset.ph===PH);
  const has=n>0;['lvCsv','lvPng','lvToAn'].forEach(id=>$(id).disabled=!has)}
function setPhase(p){if(PH==='bg'&&p!=='bg')saveBg();if(p!==PH)SEG++;PH=p;if(p&&!REC.on&&LV.state==='ready')startRec();renderRec();drawLive(true)}
function saveBg(){const r=recRows(REC.rows.filter(x=>x.ph==='bg'));const s=r.length>=10?blockStats(r,+$('lvBlk').value):null;if(s){const {bl,...o}=s;store.liveBg={...o,at:Date.now()};save()}}
function startRec(){if(REC.rows.length&&!confirm('Start a new recording? The current one is discarded unless you exported it.'))return;
  REC={on:true,t0:Date.now(),rows:[]};keepScreenOn(true);renderRec()}
function stopRec(){REC.on=false;if(PH==='bg')saveBg();keepScreenOn(false);persistRec();renderRec();drawLive(true)}
function persistRec(){try{const r=recRows(REC.rows);localStorage.setItem('zle.live',JSON.stringify({at:Date.now(),rows:REC.rows.slice(-20000).map(x=>[x.t,x.s==='raw'?1:0,+x.c.toPrecision(5),+x.d.toPrecision(5),x.ph||'',x.seg||0])}))}catch(e){}}
function restoreRec(){try{const j=JSON.parse(localStorage.getItem('zle.live')||'null');if(!j)return;REC={on:false,t0:j.rows[0][0],rows:j.rows.map(a=>({t:a[0],s:a[1]?'raw':'rt',c:a[2],d:a[3],ph:a[4],seg:a[5]||0}))};SEG=Math.max(SEG,...REC.rows.map(r=>r.seg))+1;$('lvRestore').hidden=true;renderRec();drawLive(true)}catch(e){}}
function lvT(rows){const t=[],c=[],d=[];for(const r of rows){t.push(r.t/1000);c.push(r.c);d.push(r.d)}return [t,c,d]}
// block averages with their errors for the time chart; blocks get longer when there would be too many to see
function liveBlocks(u){const rows=withDt(curRows()),out={x:[],c:[],c0:[],c1:[],d:[],d0:[],d1:[],B:+$('lvBlk').value};if(!rows.length)return out;
  const w=u.bbox.width/devicePixelRatio,T=(rows[rows.length-1].t-rows[0].t)/1000;for(const s of [10,20,30,60,120,300,600,1200,1800,3600,7200])if(T/out.B*11>w&&s>out.B)out.B=s;
  let b=null;const end=()=>{if(!b||b.T<0.6*out.B)return;const c=b.C/b.T,d=b.D/b.T,e=d*Math.SQRT2/Math.sqrt(Math.max(1,b.C));out.x.push((b.t0+b.t1)/2000);out.c.push(c);out.c0.push(poisLo(b.C)/b.T);out.c1.push(poisHi(b.C)/b.T);out.d.push(d);out.d0.push(Math.max(0,d-e));out.d1.push(d+e)};
  for(const r of rows){if(!b||r.t-b.t0>=out.B*1000||r.ph!==b.ph){end();b={t0:r.t,ph:r.ph,T:0,C:0,D:0}}b.t1=r.t;b.T+=r.dt;b.C+=r.c*r.dt;b.D+=r.d*r.dt}end();return out}
function drawLiveT(){const rows=curRows();const el=$('lvT');if(!rows.length){if(charts.lvT){charts.lvT.destroy();delete charts.lvT}el.innerHTML='<p class="mute small">Readings appear here once a device is connected.</p>';return}
  const data=lvT(rows);
  const key=REC.rows.length?'r'+REC.t0:'mon';if(charts.lvT&&charts.lvT._n===key){charts.lvT.setData(data);return}
  const u=mount('lvT',{height:260,scales:{x:{time:true},cps:laneScale(0,2,false),dr:laneScale(1,2,false)},
    series:[{},{label:'Count rate',scale:'cps',stroke:alpha(C.cps,0.42),width:1,points:{show:false},value:(u,v)=>v==null?'–':fmt(v)+' cps'},{label:'Dose rate',scale:'dr',stroke:alpha(C.dose,0.42),width:1,points:{show:false},value:(u,v)=>v==null?'–':fmt(v)+' µSv/h'}],
    axes:[ax(),laneAxis('cps',false,{size:0}),laneAxis('dr',false,{size:52})],
    hooks:{drawAxes:[u=>clip(u,ctx=>{const r=curRows();let s=null;const fl=(a,b,ph)=>{const x0=u.valToPos(a/1000,'x',true),x1=u.valToPos(b/1000,'x',true);ctx.fillStyle=ph==='bg'?C.nat:C.acc;ctx.globalAlpha=0.12;ctx.fillRect(x0,u.bbox.top,Math.max(1,x1-x0),u.bbox.height);ctx.globalAlpha=1};
      for(let i=0;i<=r.length;i++){const p=i<r.length?r[i].ph:null;if(s&&(i===r.length||p!==s.ph)){if(s.ph)fl(s.t,r[i-1].t,s.ph);s=null}if(i<r.length&&!s)s={ph:p,t:r[i].t}}})],draw:[u=>{const b=liveBlocks(u);errBars(u,{x:b.x,y:b.c,y0:b.c0,y1:b.c1,scale:'cps',col:C.cps,dot:2.6});errBars(u,{x:b.x,y:b.d,y0:b.d0,y1:b.d1,scale:'dr',col:C.dose,dot:2.6})},laneNames([['cps','Count rate, cps',C.cps],['dr','Dose rate, µSv/h',C.dose]])]}},data);u._n=key}
// k of each block, histogram on a log axis
function drawLiveK(){const rows=curRows(),B=+$('lvBlk').value;
  // during a phase, look at that phase only; the background phase itself is shown gross
  const ph=REC.rows.length&&PH?PH:'',src=ph==='src'?rows.filter(r=>r.seg===SEG):ph?rows.filter(r=>r.ph===ph):rows,bg=ph==='bg'?null:bgStat();
  const all=blockStats(src,B),k1=kStat(all,bg);
  const last=blockStats(src.filter(r=>r.t>=(src.length?src[src.length-1].t:0)-60000),Math.min(B,10)),k2=kStat(last,bg);
  const show=(id,k,lab)=>{$(id).innerHTML=k&&k.k?`<b>${esc(fmt(k.k,3))}</b><small> ± ${esc(fmt(k.sk,2))}</small><span>${esc(lab)} · ${/^[<>]/.test(eText(k.k))?'':'≈ '}${esc(eText(k.k))}${k.sig?'':' · not yet significant'}</span>`:`<b>–</b><span>${esc(lab)}</span>`};
  show('lvK1',k1,ph==='bg'?'background phase':ph==='src'?'source phase':REC.rows.length?'whole recording':'last 15 min');show('lvK2',k2,'last 60 s');drawKScale('lvScale',k1&&k1.k,k1&&k1.sk);
  $('lvBgInfo').textContent=ph==='bg'?'Background phase: gross k, nothing subtracted.':bg?`Net of the ${bg.label}: ${fmt(bg.c,3)} cps, ${fmt(bg.d,3)} µSv/h.`:$('lvBg').value==='none'?'Gross k, nothing subtracted.':$('lvBg').value==='log'?'Load a log in the Analysis tab to use its background.':'No background phase recorded yet: press Background while the source is away.';
  const ks=[];if(all)for(const b of all.bl){if(b.T<0.6*B)continue;const c=b.C/b.T-(bg?bg.c:0),d=b.D/b.T-(bg?bg.d:0);if(c>0&&d>0)ks.push(c/d)}
  const el=$('lvKH');if(ks.length<3){if(charts.lvKH){charts.lvKH.destroy();delete charts.lvKH}el.innerHTML=`<p class="mute small">${ks.length} block${ks.length===1?'':'s'} of ${B} s so far; the distribution starts at 3.</p>`;$('lvKHn').textContent='';return}
  const PER=binsOf('lvB',30),lo=Math.floor(Math.log10(Math.min(...ks))*PER)/PER,hi=Math.ceil(Math.log10(Math.max(...ks))*PER+1e-9)/PER,nb=Math.max(1,Math.round((hi-lo)*PER));
  const x=[],y=new Array(nb).fill(0);for(let i=0;i<nb;i++)x.push(10**(lo+(i+0.5)/PER));for(const k of ks)y[Math.min(nb-1,Math.floor((Math.log10(k)-lo)*PER))]++;
  const mk=[[k1&&k1.k,C.ink,'all']];const cs=CALCUR&&CALCUR.src;if(cs)mk.push([predK(cs.L,curP()),C.nat,'expected']);
  mount('lvKH',{height:230,scales:{x:{time:false,distr:3,log:10,range:[10**(lo-1/PER),10**(hi+1/PER)]},y:{range:(u,a,b)=>[0,poisHi(Math.max(1,b))*1.05]}},legend:{show:false},
    series:[{},{label:'Blocks',...barStyle(),points:{show:false},paths:uPlot.paths.bars({size:[0.92,100],align:0})}],
    axes:[{...ax(),splits:u=>logTicks(u.scales.x.min,u.scales.x.max),filter:(u,s)=>s,grid:{stroke:C.grid,width:1},ticks:{show:false},label:'k per block (cps per µSv/h)',values:(u,v)=>v.map(k=>k==null?'':fmt(k,2))},{...ax(),label:'blocks',size:44},{...ax(),size:20,side:0,scale:'x',splits:u=>{const t=logTicks(u.scales.x.min,u.scales.x.max),w=u.bbox.width/devicePixelRatio,pos=v=>w*Math.log(v/u.scales.x.min)/Math.log(u.scales.x.max/u.scales.x.min);let last=-99;return t.filter(v=>{const p=pos(v);if(p-last<52)return false;last=p;return true})},filter:(u,s)=>s,ticks:{show:false},grid:{show:false},values:(u,v)=>v.map(k=>{const E=k==null?null:kToE(k);return E==null?'':E>=1000?(E/1000).toFixed(1)+' MeV':Math.round(E)+' keV'})}],
    hooks:{draw:[u=>errBars(u,{x,y:y.map(v=>v||null),y0:y.map(poisLo),y1:y.map(poisHi),col:C.cps,dot:3}),u=>clip(u,ctx=>{for(const [k,c] of mk){if(!(k>0))continue;const xp=u.valToPos(k,'x',true);ctx.strokeStyle=c;ctx.lineWidth=2*devicePixelRatio;ctx.setLineDash(c===C.nat?[6,4]:[]);ctx.beginPath();ctx.moveTo(xp,u.bbox.top);ctx.lineTo(xp,u.bbox.top+u.bbox.height);ctx.stroke()}ctx.setLineDash([])})]}},[x,y]);
  $('lvKHn').textContent=`${ks.length} blocks of ${B} s.${cs?` Dashed: what ${cs.n} should give with the current model.`:''} The width comes mostly from counting noise: at ${fmt(all.c,2)} cps a ${B} s block holds about ${Math.round(all.c*B)} counts, so expect a spread of roughly ±${Math.round(100/Math.sqrt(Math.max(1,all.c*B)))} %.`}
