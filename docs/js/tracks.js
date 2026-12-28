/* ======================= Geo tab: anomalies along a track ======================= */
// Radiacode track files (.zrctrk = zip holding a tab-separated .rctrk). Columns: Timestamp (Windows FILETIME,
// 100 ns since 1601, UTC), Time (UTC), Latitude, Longitude, Altitude, Accuracy (m), Temperature, DoseRate, CountRate,
// Speed, Comment. The Radiacode app stores DoseRate in µR/h (1 µR/h = 0.01 µSv/h).
let GEO=null,GEOSEL=null,GEOHL=null;
const GEOU={uR:0.01,nSv:0.001,uSv:1};
const ftToMs=x=>x/1e4-11644473600000;
const RAD=Math.PI/180;
function hav(a,b){const dl=(b.lat-a.lat)*RAD,dn=(b.lon-a.lon)*RAD,s=Math.sin(dl/2)**2+Math.cos(a.lat*RAD)*Math.cos(b.lat*RAD)*Math.sin(dn/2)**2;return 12742000*Math.asin(Math.min(1,Math.sqrt(s)))}
function median(a){if(!a.length)return NaN;const b=Float64Array.from(a).sort(),m=b.length>>1;return b.length%2?b[m]:(b[m-1]+b[m])/2}
async function unzip(buf){const u=new Uint8Array(buf),v=dvw(u);let e=-1;
  for(let i=u.length-22;i>=Math.max(0,u.length-70000);i--)if(v.getUint32(i,true)===0x06054b50){e=i;break}
  if(e<0)throw new Error('not a zip archive');const n=v.getUint16(e+10,true);let o=v.getUint32(e+16,true);const F=[];
  for(let k=0;k<n&&v.getUint32(o,true)===0x02014b50;k++){const nl=v.getUint16(o+28,true);F.push({name:new TextDecoder().decode(u.subarray(o+46,o+46+nl)),m:v.getUint16(o+10,true),cs:v.getUint32(o+20,true),lo:v.getUint32(o+42,true)});o+=46+nl+v.getUint16(o+30,true)+v.getUint16(o+32,true)}
  const read=async f=>{const s=f.lo+30+v.getUint16(f.lo+26,true)+v.getUint16(f.lo+28,true),d=u.subarray(s,s+f.cs);if(f.m===0)return d;if(f.m!==8)throw new Error('unsupported zip compression '+f.m);
    if(typeof DecompressionStream==='undefined')throw new Error('this browser cannot unzip; open the .rctrk file from inside the .zrctrk instead');
    return new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())};
  return {F,read}}
function decodeText(u){if(u[0]===0xFF&&u[1]===0xFE)return new TextDecoder('utf-16le').decode(u);if(u[0]===0xFE&&u[1]===0xFF)return new TextDecoder('utf-16be').decode(u);return new TextDecoder().decode(u)}
async function trackTexts(bytes,name){const u=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);
  if(u[0]===0x50&&u[1]===0x4B){const z=await unzip(u),fs=z.F.filter(f=>/\.rctrk$/i.test(f.name));if(!fs.length)throw new Error('no .rctrk track inside '+name);
    return Promise.all(fs.map(async f=>({name:f.name,text:decodeText(await z.read(f))})))}
  return [{name,text:decodeText(u)}]}
function parseTrack(txt,name){const L=txt.replace(/^\uFEFF/,'').split(/\r?\n/);let h=0,model='',title=name;
  if(/^Track:/i.test(L[0])){const f=L[0].split('\t');title=f[0].replace(/^Track:\s*/i,'').trim()||name;model=(f[1]||'').trim();h=1}
  const H=(L[h]||'').split('\t').map(s=>s.trim().toLowerCase()),ix=k=>H.findIndex(x=>x===k);
  const I={ts:ix('timestamp'),time:ix('time'),lat:ix('latitude'),lon:ix('longitude'),alt:ix('altitude'),acc:ix('accuracy'),temp:ix('temperature'),d:ix('doserate'),c:ix('countrate'),spd:ix('speed'),cm:ix('comment')};
  if(I.lat<0||I.lon<0||I.c<0)throw new Error(`${name}: no Latitude, Longitude and CountRate columns`);
  const num=(f,i)=>i<0||f[i]==null||f[i].trim()===''?NaN:+f[i].replace(',','.');const pts=[];
  for(let r=h+1;r<L.length;r++){if(!L[r].trim())continue;const f=L[r].split('\t');let t=NaN;
    if(I.ts>=0){const x=+f[I.ts];if(x>1e17)t=ftToMs(x)}
    if(!(t>0)&&I.time>=0&&f[I.time])t=Date.parse(f[I.time].trim().replace(' ','T')+'Z');
    const p={t,lat:num(f,I.lat),lon:num(f,I.lon),alt:num(f,I.alt),acc:num(f,I.acc),temp:num(f,I.temp),d:num(f,I.d),c:num(f,I.c),spd:num(f,I.spd),cm:I.cm>=0?(f[I.cm]||'').trim():''};
    if(!(p.t>0)||!isFinite(p.lat)||!isFinite(p.lon)||!isFinite(p.c)||(p.lat===0&&p.lon===0))continue;pts.push(p)}
  return {title,model,pts}}
async function geoOpen(files){const st=$('geoSt');st.textContent='Reading…';
  try{const tr=[];for(const f of files){const b=f.raw||new Uint8Array(await f.arrayBuffer());for(const x of await trackTexts(b,f.name))tr.push(parseTrack(x.text,x.name))}
    const pts=[],seen=new Set();for(const t of tr)for(const p of t.pts){const k=p.t+':'+p.lat;if(!seen.has(k)){seen.add(k);pts.push(p)}}
    pts.sort((a,b)=>a.t-b.t);if(pts.length<20)throw new Error('fewer than 20 readings with a position');
    GEO={titles:tr.map(t=>t.title),model:[...new Set(tr.map(t=>t.model).filter(Boolean))].join(', '),pts};GEOSEL=null;GEOHL=null;
    // dose unit: the one that puts the median k nearest the usual 8-30
    const ratio=median(pts.filter(p=>p.d>0).map(p=>p.c/p.d));let best='uR';
    if(ratio>0){let bd=1e9;for(const u in GEOU){const k=ratio/GEOU[u],dd=Math.abs(Math.log(k/14));if(dd<bd){bd=dd;best=u}}}
    $('geoU').value=store.geoU&&store.geoUauto===false?store.geoU:best;geoRun()}
  catch(e){st.textContent='Could not read the track: '+e.message}}
function geoRun(){if(!GEO)return;const P=GEO.pts,n=P.length,W=+$('geoW').value*3600e3,G=5*60e3,f=GEOU[$('geoU').value],Z=+$('geoZ').value;
  for(const p of P)p.du=isFinite(p.d)?p.d*f:NaN;
  const S=[];let s0=0;for(let i=1;i<=n;i++)if(i===n||P[i].t-P[i-1].t>10*60e3){S.push({i0:s0,i1:i});s0=i}
  const sesOf=new Int32Array(n);S.forEach((s,k)=>{for(let i=s.i0;i<s.i1;i++)sesOf[i]=k});
  const T=Float64Array.from(P,p=>p.t),lb=x=>{let a=0,b=n;while(a<b){const m=(a+b)>>1;if(T[m]<x)a=m+1;else b=m}return a};
  // vehicle or on foot: speed over about a minute of GPS positions (faster than 6 m/s = 22 km/h is a vehicle)
  const veh=new Uint8Array(n);for(const s of S){let a=s.i0,b=s.i0;for(let i=s.i0;i<s.i1;i++){while(T[i]-T[a]>30e3)a++;while(b+1<s.i1&&T[b+1]-T[i]<=30e3)b++;
      const dt=(T[b]-T[a])/1000;veh[i]=dt>=10&&(P[a].acc||0)<60&&(P[b].acc||0)<60&&hav(P[a],P[b])/dt>6?1:0}}
  // reference for each minute: median of the readings in the hours before (W, ending 5 min earlier) taken the same way
  // (in a vehicle or not: a car body shields part of the ground radiation); if there are too few, the median of the
  // rest of the same session, again the same way and more than 5 min away
  const bc=new Float64Array(n).fill(NaN),bd=new Float64Array(n).fill(NaN),bs=new Uint8Array(n);let key=null;
  for(let i=0;i<n;i++){const k=Math.floor(T[i]/60e3)*2+veh[i];if(k!==key){key=k;const m=veh[i],lo=lb(T[i]-W),hi=lb(T[i]-G),cs=[],ds=[];
      for(let j=lo;j<hi;j++)if(veh[j]===m){cs.push(P[j].c);if(isFinite(P[j].du))ds.push(P[j].du)}
      if(cs.length>=75)var cur={c:median(cs),d:median(ds),s:1};
      else{const s=S[sesOf[i]],c2=[],d2=[];for(let j=s.i0;j<s.i1;j++)if(veh[j]===m&&Math.abs(T[j]-T[i])>=G){c2.push(P[j].c);if(isFinite(P[j].du))d2.push(P[j].du)}cur=c2.length>=75?{c:median(c2),d:median(d2),s:2}:{c:NaN,d:NaN,s:0}}}
    bc[i]=cur.c;bd[i]=cur.d;bs[i]=cur.s}
  // noise: robust spread of (c - ref)/sqrt(ref) over the whole track (absorbs the device's smoothing)
  const r=[],rd=[];for(let i=0;i<n;i++)if(bc[i]>0){r.push((P[i].c-bc[i])/Math.sqrt(bc[i]));if(isFinite(P[i].du)&&isFinite(bd[i]))rd.push(P[i].du-bd[i])}
  const mr=median(r),sc=Math.max(0.05,1.4826*median(r.map(x=>Math.abs(x-mr)))),sd=Math.max(1e-4,1.4826*median(rd.map(x=>Math.abs(x-median(rd)))));
  const z=new Float64Array(n).fill(NaN);for(let i=0;i<n;i++)if(bc[i]>0)z[i]=(P[i].c-bc[i])/(sc*Math.sqrt(bc[i]));
  // runs above the threshold (one dip below allowed), per session
  const A=[];
  for(const s of S){let i=s.i0;while(i<s.i1){if(!(z[i]>=Z)){i++;continue}let j=i,last=i;while(j+1<s.i1&&(z[j+1]>=Z||(j+2<s.i1&&z[j+2]>=Z&&j+1-last<=1))){j++;if(z[j]>=Z)last=j}
      const prev=A.length&&A[A.length-1];if(prev&&prev.s===s&&T[i]-T[prev.i1]<60e3)prev.i1=last;else A.push({s,i0:i,i1:last});i=last+1}}
  const an=[];for(const a of A){let ip=a.i0;for(let j=a.i0;j<=a.i1;j++)if(z[j]>z[ip])ip=j;const len=a.i1-a.i0+1;if(len<2&&z[ip]<Z+2)continue;
    // where: the smoothed reading climbs fastest when the detector is closest to the source
    let j0=a.i0;while(j0>a.s.i0&&T[a.i0]-T[j0-1]<=120e3)j0--;let il=ip,best=-1e9;for(let j=Math.max(j0+1,a.s.i0+1);j<=ip;j++){const sl=(P[j].c-P[j-1].c)/Math.max(1,(T[j]-T[j-1])/1000);if(sl>best){best=sl;il=j}}
    const run=P.slice(a.i0,a.i1+1);let moved=0;for(const p of run)moved=Math.max(moved,hav(p,P[il]));
    const acc=median(run.map(p=>p.acc).filter(isFinite))||NaN,still=moved<Math.max(15,2*(acc||5));
    const loc=still?{lat:run.reduce((s,p)=>s+p.lat,0)/run.length,lon:run.reduce((s,p)=>s+p.lon,0)/run.length}:{lat:P[il].lat,lon:P[il].lon};
    let eC=0,eD=0,tt=0;for(let j=a.i0;j<=a.i1;j++){const dt=Math.min(30,j+1<n?(T[j+1]-T[j])/1000:4);eC+=(P[j].c-bc[j])*dt;if(isFinite(P[j].du)&&isFinite(bd[j]))eD+=(P[j].du-bd[j])*dt;tt+=dt}
    const dsig=tt>0&&eD/tt>3*sd/Math.sqrt(Math.max(1,len/8)),k=dsig&&eC>0?eC/eD:null;
    // the same place at other times
    const R=Math.max(25,2*(acc||10)),oth=[],ses=new Set();for(let j=0;j<n;j++)if(Math.abs(T[j]-T[il])>30*60e3&&hav(P[j],loc)<=R){oth.push(P[j].c);ses.add(sesOf[j])}
    const dur=(T[a.i1]-T[a.i0])/1000;
    an.push({i0:a.i0,i1:a.i1,ip,il,t0:T[a.i0],t1:T[a.i1],dur,z:z[ip],c:P[ip].c,b:bc[ip],bs:bs[ip],d:P[ip].du,bD:bd[ip],lat:loc.lat,lon:loc.lon,acc,moved,still,k,R,
      oth:oth.length>=5?{c:median(oth),n:oth.length,v:ses.size}:null,veh:veh[ip],kind:veh[ip]?'veh':dur>20*60?'level':still?'still':dur>180&&moved>100?'stretch':'pass',ses:sesOf[ip]})}
  an.sort((x,y)=>y.z-x.z);an.forEach((a,i)=>a.no=i+1);
  Object.assign(GEO,{S,sesOf,bc,bd,bs,z,sc,sd,an,f,Z,veh});
  S.forEach((s,k)=>{const p=P.slice(s.i0,s.i1);let dist=0,dv=0;for(let i=1;i<p.length;i++){const d=hav(p[i-1],p[i]);if(d>Math.max(3,(p[i].acc||0))){dist+=d;if(veh[s.i0+i])dv+=d}}s.dv=dv;
    Object.assign(s,{k,n:p.length,t0:p[0].t,t1:p[p.length-1].t,lat:median(p.map(x=>x.lat)),lon:median(p.map(x=>x.lon)),dist,c:median(p.map(x=>x.c)),du:median(p.map(x=>x.du).filter(isFinite)),na:an.filter(a=>a.ses===k).length})});
  if(GEOSEL==null||GEOSEL>=S.length)GEOSEL=an.length?an[0].ses:S.reduce((b,s,k)=>s.n>S[b].n?k:b,0);
  renderGeo()}
const gLink=(lat,lon)=>({g:`https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lon.toFixed(6)}`,o:`https://www.openstreetmap.org/?mlat=${lat.toFixed(6)}&mlon=${lon.toFixed(6)}#map=18/${lat.toFixed(6)}/${lon.toFixed(6)}`,s:`https://map.safecast.org/?y=${lat.toFixed(5)}&x=${lon.toFixed(5)}&z=15`});
const linksHtml=(lat,lon)=>{const l=gLink(lat,lon);return `<a href="${l.g}" target="_blank" rel="noopener">Google Maps</a> · <a href="${l.o}" target="_blank" rel="noopener">OpenStreetMap</a> · <a href="${l.s}" target="_blank" rel="noopener">Safecast</a>`};
const fmtWhen=t=>new Date(t).toLocaleString(undefined,{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'});
const KIND={level:['Level change','Stayed high for more than 20 minutes: a different building or ground, rain washing radon daughters down, or something kept nearby.'],
  still:['While standing','Rose while you were not moving: something brought close, or a stop next to a wall, stone or object.'],
  veh:['In a vehicle','Seen while driving: the reading depends on the vehicle and the road, bridges and tunnels; a stop or a different stretch of road can explain it. Worth a second look on foot only if it repeats.'],
  stretch:['Stretch of the route','Higher along a whole stretch rather than at one point: different ground, paving or walls along the way. The map point is where it rose fastest.'],
  pass:['Passing a spot','Rose and fell while you moved: a local spot such as stone, ceramics, fertiliser, slag or an item; the map point is where the reading climbed fastest.']};
function renderGeo(){const G=GEO,P=G.pts,st=$('geoSt');
  const span=`${fmtWhen(P[0].t)} – ${fmtWhen(P[P.length-1].t)}`;
  st.innerHTML=`<b>${esc(G.titles.join(', '))}</b>${G.model?` · ${esc(G.model)}`:''} · ${P.length.toLocaleString()} readings with position in ${G.S.length} session${G.S.length>1?'s':''}, ${esc(span)}. Typical scatter of a reading around its reference: ±${esc(Math.round(100*G.sc))} % at 1 cps. Times in this device's time zone; dose column read as ${esc($('geoU').selectedOptions[0].textContent)}.`;
  $('geoBody').innerHTML=G.an.length?G.an.map(a=>{const ref=a.bs===1?`${esc($('geoW').value)} h before`:'rest of the session';
    const o=a.oth?`${esc(fmt(a.oth.c,3))} cps on ${a.oth.v} other visit${a.oth.v>1?'s':''} (${a.oth.n} readings within ${Math.round(a.R)} m)${a.oth.c>=a.b+0.5*(a.c-a.b)?' · <b>seen again</b>: this place reads high every time':' · not seen again'}`:'no other visit here';
    return `<tr data-an="${a.no}"><td><b>${a.no}</b></td><td><b>${esc(fmtWhen(a.t0))}</b><div class="mute small">${esc(fmtDur(Math.max(4,a.dur)))} · ${esc(KIND[a.kind][0])}</div></td>
      <td class="k">${esc(fmt(a.c,3))} cps<div class="mute small">reference ${esc(fmt(a.b,3))} (${ref}) · ×${esc((a.c/a.b).toFixed(2))} · ${esc(a.z.toFixed(1))} σ</div></td>
      <td>${a.k?`k ${esc(fmt(a.k,3))}<div class="mute small">≈ ${esc(eText(a.k))}</div>`:'<span class="mute small">dose rise too small for k</span>'}</td>
      <td>${esc(a.lat.toFixed(6))}, ${esc(a.lon.toFixed(6))}<div class="mute small">± ${isFinite(a.acc)?Math.round(a.acc):'?'} m GPS${a.still?'':` · moved ${Math.round(a.moved)} m`}</div><div class="small">${linksHtml(a.lat,a.lon)}</div></td>
      <td class="small">${o}</td><td><button data-gshow="${a.no}">Show</button> <button data-gsave="${a.no}">Save spot</button> <button data-gref="${a.no}">Official station</button></td></tr>`}).join(''):`<tr><td colspan="7" class="mute">No reading rose ${esc(G.Z)} σ above its reference. Lower the threshold to see weaker candidates.</td></tr>`;
  $('geoAnInfo').textContent=G.an.length?`${G.an.length} candidate${G.an.length>1?'s':''}, strongest first. Each was at least ${G.Z} σ above the median of the ${$('geoW').value} h before.`:'';
  $('geoSes').innerHTML=G.S.map((s,k)=>`<tr data-ses="${k}" class="${k===GEOSEL?'sel':''}"><td><b>${esc(fmtWhen(s.t0))}</b><div class="mute small">${esc(fmtDur((s.t1-s.t0)/1000))} · ${s.n} readings${s.dist>50?` · ${s.dist>=1000?(s.dist/1000).toFixed(1)+' km':Math.round(s.dist)+' m'} travelled${s.dv>0.5*s.dist?', mostly by vehicle':''}`:''}</div></td><td>${esc(fmt(s.c,3))} cps</td><td>${isFinite(s.du)?esc(fmt(s.du,3))+' µSv/h':'–'}</td><td>${s.du>0?esc(fmt(s.c/s.du,3)):'–'}</td><td>${s.na||''}</td><td class="small"><a href="${gLink(s.lat,s.lon).g}" target="_blank" rel="noopener">${esc(s.lat.toFixed(4))}, ${esc(s.lon.toFixed(4))}</a></td></tr>`).join('');
  $('geoOut').hidden=false;drawGeoSel();renderSpots()}
function geoView(){const G=GEO,s=G.S[GEOSEL];return {i0:s.i0,i1:s.i1}}
function drawGeoSel(){if(!GEO)return;const s=GEO.S[GEOSEL];$('geoSelT').textContent=`Session ${fmtWhen(s.t0)}, ${fmtDur((s.t1-s.t0)/1000)}`;
  for(const tr of document.querySelectorAll('#geoSes tr'))tr.classList.toggle('sel',+tr.dataset.ses===GEOSEL);drawGeoMap();drawGeoT()}
function drawGeoT(){const G=GEO,{i0,i1}=geoView(),P=G.pts,x=[],c=[],b=[],th=[],d=[];
  for(let i=i0;i<i1;i++){x.push(P[i].t/1000);c.push(P[i].c);b.push(G.bc[i]>0?G.bc[i]:null);th.push(G.bc[i]>0?G.bc[i]+G.Z*G.sc*Math.sqrt(G.bc[i]):null);d.push(isFinite(P[i].du)?P[i].du:null)}
  const an=G.an.filter(a=>a.ses===GEOSEL);
  mount('geoT',{height:260,scales:{x:{time:true},cps:laneScale(0,2,false),dr:laneScale(1,2,false)},
    series:[{},{label:'Count rate',scale:'cps',stroke:C.cps,width:1.4,value:(u,v)=>v==null?'–':fmt(v,3)+' cps'},{label:'Reference',scale:'cps',stroke:C.ink,width:1.2,dash:[6,4],value:(u,v)=>v==null?'–':fmt(v,3)},{label:`${G.Z} σ threshold`,scale:'cps',stroke:C.acc,width:1,dash:[2,3],value:(u,v)=>v==null?'–':fmt(v,3)},{label:'Dose rate',scale:'dr',stroke:C.dose,width:1,value:(u,v)=>v==null?'–':fmt(v,3)+' µSv/h'}],
    axes:[ax(),laneAxis('cps',false,{size:0}),laneAxis('dr',false,{size:52})],
    hooks:{drawAxes:[u=>clip(u,ctx=>{for(const a of an){const x0=u.valToPos(a.t0/1000-2,'x',true),x1=u.valToPos(a.t1/1000+2,'x',true);ctx.fillStyle=alpha(C.acc,a.no===GEOHL?0.3:0.14);ctx.fillRect(x0,u.bbox.top,Math.max(2,x1-x0),u.bbox.height);
      ctx.fillStyle=C.acc;ctx.font=`600 ${12*devicePixelRatio}px ${FONT}`;ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillText('#'+a.no,x0+2,u.bbox.top+u.bbox.height-6*devicePixelRatio)}}),u=>errBand(u,x,b.map(v=>v==null?null:v-G.sc*Math.sqrt(v)),b.map(v=>v==null?null:v+G.sc*Math.sqrt(v)),'cps',C.mute)],
      draw:[laneNames([['cps','Count rate, cps',C.cps],['dr','Dose rate, µSv/h',C.dose]])]}},[x,c,b,th,d])}
// one hue; the highest readings contrast most with the page
const mapRamp=()=>isDark()?[[40,60,94],[46,90,160],[80,136,222],[146,190,250],[228,240,255]]:[[186,211,242],[126,171,230],[72,127,211],[32,84,175],[12,40,104]];
// map without tiles: positions in metres around the session, coloured by count rate
function drawGeoMap(){const G=GEO,{i0,i1}=geoView(),P=G.pts,cv=$('geoMap'),W=cv.clientWidth,H=Math.round(Math.min(440,Math.max(260,W*0.62)));if(!W)return;
  const dpr=Math.min(2,devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr;cv.style.height=H+'px';const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
  g.clearRect(0,0,W,H);
  const lat0=median(P.slice(i0,i1).map(p=>p.lat)),lon0=median(P.slice(i0,i1).map(p=>p.lon)),kx=111320*Math.cos(lat0*RAD),ky=110540;
  const X=p=>(p.lon-lon0)*kx,Y=p=>(p.lat-lat0)*ky;let xs=[],ys=[];for(let i=i0;i<i1;i++){if((P[i].acc||0)>200)continue;xs.push(X(P[i]));ys.push(Y(P[i]))}
  if(!xs.length){g.fillStyle=C.mute;g.fillText('No precise positions in this session',12,20);return}
  const q=(a,f)=>{const b=Float64Array.from(a).sort();return b[Math.floor(f*(b.length-1))]};
  let x0=q(xs,0.005),x1=q(xs,0.995),y0=q(ys,0.005),y1=q(ys,0.995);const pad=28;
  const cx=(x0+x1)/2,cy=(y0+y1)/2,sc=Math.min((W-2*pad)/Math.max(40,x1-x0),(H-2*pad)/Math.max(40,y1-y0));
  const px=p=>W/2+(X(p)-cx)*sc,py=p=>H/2-(Y(p)-cy)*sc;
  const ramp=mapRamp(),cvals=P.slice(i0,i1).map(p=>p.c),lo=q(cvals,0.02),hi=Math.max(lo*1.01,q(cvals,0.995));
  const col=v=>{const f=Math.max(0,Math.min(1,(v-lo)/(hi-lo)));const st=ramp;const s=f*(st.length-1),i=Math.min(st.length-2,Math.floor(s)),w=s-i;return `rgb(${st[i].map((c,k)=>Math.round(c*(1-w)+st[i+1][k]*w)).join(',')})`};
  g.strokeStyle=alpha(C.mute,0.5);g.lineWidth=1;g.beginPath();let on=false;for(let i=i0;i<i1;i++){if((P[i].acc||0)>200){on=false;continue}const x=px(P[i]),y=py(P[i]);if(on)g.lineTo(x,y);else g.moveTo(x,y);on=true}g.stroke();
  const order=[];for(let i=i0;i<i1;i++)if((P[i].acc||0)<=200)order.push(i);order.sort((a,b)=>P[a].c-P[b].c);
  for(const i of order){g.fillStyle=col(P[i].c);g.beginPath();g.arc(px(P[i]),py(P[i]),3.2,0,7);g.fill()}
  for(const a of G.an.filter(a=>a.ses===GEOSEL)){const x=px(a),y=py(a);g.strokeStyle=a.no===GEOHL?C.warn:C.ink;g.lineWidth=a.no===GEOHL?3:2;
    const rr=Math.max(9,Math.min(60,(a.acc||10)*sc));g.beginPath();g.arc(x,y,rr,0,7);g.stroke();g.fillStyle=g.strokeStyle;g.font='600 13px '+FONT;g.fillText('#'+a.no,x+rr+3,y+4)}
  // scale bar and legend
  const m=[1,2,5,10,20,50,100,200,500,1000,2000,5000,10000,20000,50000,1e5].find(v=>v*sc>=W*0.15)||1e5;g.fillStyle=C.ink;g.fillRect(12,H-16,m*sc,3);g.font='12px '+FONT;g.fillText(m>=1000?m/1000+' km':m+' m',12,H-22);
  const lw=Math.min(180,W*0.4);for(let i=0;i<lw;i++){g.fillStyle=col(lo+(hi-lo)*i/lw);g.fillRect(W-lw-12+i,H-18,1,8)}g.fillStyle=C.ink;g.textAlign='left';g.fillText(fmt(lo,2),W-lw-12,H-24);g.textAlign='right';g.fillText(fmt(hi,2)+' cps',W-12,H-24);g.textAlign='left';
  g.fillText('N ↑',W-36,18);cv._map={px,py,i0,i1}}
function geoTap(e){if(!GEO||!$('geoMap')._map)return;const m=$('geoMap')._map,r=$('geoMap').getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,P=GEO.pts;let bi=-1,bd=1e9;
  for(let i=m.i0;i<m.i1;i++){const d=(m.px(P[i])-x)**2+(m.py(P[i])-y)**2;if(d<bd){bd=d;bi=i}}if(bi<0||bd>400)return;const p=P[bi];
  $('geoTip').innerHTML=`${esc(fmtWhen(p.t))}: <b>${esc(fmt(p.c,3))} cps</b>, ${isFinite(p.du)?esc(fmt(p.du,3))+' µSv/h':'–'}${GEO.bc[bi]>0?`, reference ${esc(fmt(GEO.bc[bi],3))} (${esc(GEO.z[bi].toFixed(1))} σ)`:''} · ± ${isFinite(p.acc)?Math.round(p.acc):'?'} m · ${linksHtml(p.lat,p.lon)}`}
/* saved spots: kept in this browser to go back to */
let SPOTS=Array.isArray(store.geoSpots)?store.geoSpots:[];
function saveSpot(a){SPOTS.push({lat:+a.lat.toFixed(6),lon:+a.lon.toFixed(6),t:a.t0,c:a.c,b:a.b,z:+a.z.toFixed(1),k:a.k,acc:a.acc,note:'',at:Date.now()});store.geoSpots=SPOTS;save();renderSpots()}
function renderSpots(){$('geoSpots').innerHTML=SPOTS.length?SPOTS.map((s,i)=>`<li><div><b>${esc(s.lat.toFixed(6))}, ${esc(s.lon.toFixed(6))}</b> <span class="mute small">${esc(fmtWhen(s.t))} · ${esc(fmt(s.c,3))} cps vs ${esc(fmt(s.b,3))} (${esc(s.z)} σ)${s.k?` · k ${esc(fmt(s.k,3))}`:''}</span></div><div class="small">${linksHtml(s.lat,s.lon)}</div><label class="small">Note<input data-snote="${i}" type="text" value="${esc(s.note||'')}" placeholder="what you found there"></label><button data-sdel="${i}" aria-label="Remove spot">✕</button></li>`).join(''):'<li class="mute small">No saved spots yet. "Save spot" in the list above keeps one here, also after you close the page.</li>';
  $('geoSpX').disabled=$('geoSpG').disabled=!SPOTS.length}
function spotsCSV(){return 'Latitude;Longitude;Found;Count rate cps;Reference cps;Sigma;k;GPS accuracy m;Note;Google Maps\n'+SPOTS.map(s=>[s.lat,s.lon,new Date(s.t).toISOString(),s.c,s.b,s.z,s.k?+s.k.toFixed(2):'',isFinite(s.acc)?Math.round(s.acc):'','"'+(s.note||'').replace(/"/g,'""')+'"',gLink(s.lat,s.lon).g].join(';')).join('\n')+'\n'}
function spotsGPX(){const x=s=>String(s).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Zero log explorer" xmlns="http://www.topografix.com/GPX/1/1">\n`+SPOTS.map((s,i)=>`<wpt lat="${s.lat}" lon="${s.lon}"><time>${new Date(s.t).toISOString()}</time><name>${x('Spot '+(i+1)+(s.note?': '+s.note:''))}</name><desc>${x(`${fmt(s.c,3)} cps vs ${fmt(s.b,3)} reference (${s.z} sigma)`)}</desc></wpt>`).join('\n')+'\n</gpx>\n'}
function initGeo(){$('geoFile').addEventListener('change',e=>{const f=[...e.target.files];e.target.value='';if(f.length)geoOpen(f)});
  ['geoW','geoZ','geoU'].forEach(id=>{if(store[id]&&id!=='geoU')$(id).value=store[id];$(id).addEventListener('change',()=>{store[id]=$(id).value;if(id==='geoU')store.geoUauto=false;save();if(id!=='geoU'){$(id+'V').textContent=$(id).value}geoRun()})});
  ['geoW','geoZ'].forEach(id=>{$(id).addEventListener('input',()=>$(id+'V').textContent=$(id).value);$(id+'V').textContent=$(id).value});
  $('geoBody').addEventListener('click',e=>{const sh=e.target.dataset.gshow,sv=e.target.dataset.gsave,gr=e.target.dataset.gref;const a=GEO&&GEO.an.find(x=>x.no===+(sh||sv||gr));if(!a)return;
    if(sh){GEOSEL=a.ses;GEOHL=a.no;drawGeoSel();const u=charts.geoT;if(u){const pad=Math.max(300,(a.t1-a.t0)/1000);u.setScale('x',{min:a.t0/1000-pad,max:a.t1/1000+pad})}$('geoSelT').scrollIntoView({behavior:'smooth',block:'start'})}
    if(sv){saveSpot(a);e.target.textContent='Saved';e.target.disabled=true}
    if(e.target.dataset.gref)refCheck({lat:a.lat,lon:a.lon,t:GEO.pts[a.ip].t,zeroDose:a.bD,label:`Spot #${a.no}, ${fmtWhen(GEO.pts[a.ip].t)}`})});
  $('geoSesRef').addEventListener('click',()=>{if(!GEO)return;const s=GEO.S[GEOSEL];refCheck({lat:s.lat,lon:s.lon,t:(s.t0+s.t1)/2,zeroDose:s.du,session:true,label:`Session ${fmtWhen(s.t0)}`})});
  $('geoSes').addEventListener('click',e=>{const tr=e.target.closest('tr[data-ses]');if(tr&&!e.target.closest('a')){GEOSEL=+tr.dataset.ses;GEOHL=null;drawGeoSel()}});
  $('geoMap').addEventListener('click',geoTap);
  $('geoSpots').addEventListener('click',e=>{const d=e.target.dataset.sdel;if(d!=null){SPOTS.splice(+d,1);store.geoSpots=SPOTS;save();renderSpots()}});
  $('geoSpots').addEventListener('change',e=>{const n=e.target.dataset.snote;if(n!=null){SPOTS[+n].note=e.target.value;store.geoSpots=SPOTS;save()}});
  $('geoSpX').addEventListener('click',()=>download('radiation-spots.csv','text/csv',spotsCSV()));
  $('geoSpG').addEventListener('click',()=>{download('radiation-spots.gpx','application/gpx+xml',spotsGPX())});
  addEventListener('resize',()=>{if(GEO&&!$('v-geo').hidden)drawGeoMap()});renderSpots()}
