/* ======================= official reference: BfS ODL stations (Germany) ======================= */
// The Federal Office for Radiation Protection (BfS) publishes its ~1,700 gamma dose rate stations through an open WFS.
// Privacy: the page downloads the whole station list and picks the nearest station itself; only that
// station's id and a time window go to the server, never the position.
const BFS='https://www.imis.bfs.de/ogc/opendata/ows?service=WFS&version=1.1.0&request=GetFeature&outputFormat=application/json&typeName=opendata:';
function httpGet(url){return fetch(url,{signal:AbortSignal.timeout?AbortSignal.timeout(60000):undefined}).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.text()},e=>{throw new Error(e.name==='TimeoutError'?'no answer within a minute':navigator.onLine===false?'this device is offline':'the browser could not get through to the BfS server')})}
async function bfsStations(force){const c=store.bfsSt;if(!force&&c&&Date.now()-c.at<30*864e5&&c.s.length)return c.s;
  const j=JSON.parse(await httpGet(BFS+'odlinfo_odl_1h_latest'));
  const s=(j.features||[]).map(f=>{let [a,b]=f.geometry&&f.geometry.coordinates||[];if(a>40&&b<20)[a,b]=[b,a];const p=f.properties||{};return [String(p.kenn),p.name||'',+b,+a,p.height_above_sea,p.site_status]}).filter(x=>isFinite(x[2])&&isFinite(x[3]));
  if(!s.length)throw new Error('the station list came back empty');store.bfsSt={at:Date.now(),s};save();return s}
const ogcBetween=(t0,t1)=>`<Filter xmlns="http://www.opengis.net/ogc"><PropertyIsBetween><PropertyName>end_measure</PropertyName><LowerBoundary><Literal>${new Date(t0).toISOString()}</Literal></LowerBoundary><UpperBoundary><Literal>${new Date(t1).toISOString()}</Literal></UpperBoundary></PropertyIsBetween></Filter>`;
async function bfsSeries(kenn,t0,t1,layer){const u=`${BFS}odlinfo_timeseries_odl_${layer}&viewparams=${encodeURIComponent('kenn:'+kenn)}&sortBy=end_measure&filter=${encodeURIComponent(ogcBetween(t0,t1))}`;
  const j=JSON.parse(await httpGet(u));return (j.features||[]).map(f=>{const p=f.properties;return {a:Date.parse(p.start_measure),b:Date.parse(p.end_measure),v:+p.value}}).filter(x=>isFinite(x.v)&&x.v>0).sort((x,y)=>x.b-y.b)}
// compare one moment and place with the nearest station
async function refCheck(q){const el=$('geoRef');el.hidden=false;el.scrollIntoView({behavior:'smooth',block:'nearest'});
  const head=`<h3 style="font-size:20px;margin:0 0 6px">${esc(q.label)}</h3>`;el.innerHTML=head+'<p class="small">Fetching the BfS station list…</p>';
  try{const S=await bfsStations();const near=S.map(s=>({s,d:hav({lat:s[2],lon:s[3]},q)})).sort((a,b)=>a.d-b.d).slice(0,3);
    if(near[0].d>40000){el.innerHTML=head+`<p class="small">The nearest BfS station is ${esc((near[0].d/1000).toFixed(0))} km away: the BfS network covers Germany only. Outside Germany there is no open interface to query; the EURDEP map (<a href="https://remap.jrc.ec.europa.eu/Advanced.aspx" target="_blank" rel="noopener">remap.jrc.ec.europa.eu</a>) shows official stations across Europe for the last 35 days only.</p>`;return}
    const st=near[0].s;el.innerHTML=head+`<p class="small">Nearest station: <b>${esc(st[1])}</b> (${esc(st[0])}), ${esc((near[0].d/1000).toFixed(1))} km away. Fetching its readings…</p>`;
    let layer='1h',ser=await bfsSeries(st[0],q.t-4*864e5,q.t+2*864e5,'1h');
    if(ser.length<12){layer='24h';ser=await bfsSeries(st[0],q.t-15*864e5,q.t+15*864e5,'24h')}
    if(!ser.length){el.innerHTML=head+`<p class="small">${esc(st[1])} has no readings for that time in the BfS interface.</p>`;return}
    const at=ser.find(x=>x.a<=q.t&&q.t<x.b)||ser.reduce((b,x)=>Math.abs((x.a+x.b)/2-q.t)<Math.abs((b.a+b.b)/2-q.t)?x:b);
    const far=ser.filter(x=>Math.abs((x.a+x.b)/2-q.t)>(layer==='1h'?3*3600e3:1.5*864e5)).map(x=>x.v),base=median(far),spread=1.4826*median(far.map(v=>Math.abs(v-base)));
    const rise=(at.v-base)/base,rose=layer==='1h'&&at.v-base>Math.max(0.1*base,3*spread);
    const z0=q.zeroDose;
    let verdict;if(layer!=='1h')verdict=`The BfS keeps hourly values for 7 days and daily values for a year, so for this date only the day's average is left: it shows the regional level, but a short rain shower can't be ruled in or out. For the hourly rain check, look at a fresh track within a week.`;
      else if(rose)verdict=`<b>The station rose too</b> (+${esc(Math.round(100*rise))} % at that hour): most likely rain or snow washing radon daughters out of the air. That affects everyone in the area and fades within a few hours${q.session?', so part of this session\'s level was regional':', so it is not a local spot'}.`;
      else verdict=`The station stayed at its usual level at that hour (${rise>=0?'+':''}${esc(Math.round(100*rise))} %), so there was no regional weather effect${q.session?'':': the rise you saw was local'}.`;
    el.innerHTML=head+`<p class="small">Nearest official station: <b>${esc(st[1])}</b> (BfS ${esc(st[0])}, ${isFinite(st[4])?esc(Math.round(st[4]))+' m above sea level, ':''}${esc((near[0].d/1000).toFixed(1))} km away). ${layer==='1h'?'Hourly':'Daily'} value then: <b>${esc(fmt(at.v,3))} µSv/h</b>; its usual level in the days around: ${esc(fmt(base,3))} µSv/h.${z0>0?` Your Zero's reference at the time: ${esc(fmt(z0,3))} µSv/h.`:''}</p><p class="small">${verdict}</p><div id="geoRefT" class="ch"></div>
      <p class="small mute">The station stands outdoors on open ground, 1 m high, and its value includes cosmic radiation, so it compares with your readings outdoors. Indoors, in a vehicle or near buildings your level can differ by a factor of two without anything unusual. Data: Bundesamt für Strahlenschutz (BfS), ODL-Info.${near.length>1?` Other stations nearby: ${near.slice(1).map(n=>`${esc(n.s[1])} (${esc((n.d/1000).toFixed(1))} km)`).join(', ')}.`:''}</p>`;
    const x=ser.map(s=>(s.a+s.b)/2000),y=ser.map(s=>s.v);
    mount('geoRefT',{height:200,scales:{x:{time:true}},series:[{},{label:`${st[1]} (${layer})`,stroke:C.nat,width:1.6,value:(u,v)=>v==null?'–':fmt(v,3)+' µSv/h'}],axes:[ax(),{...ax(),label:'µSv/h',size:58}],
      hooks:{draw:[u=>clip(u,ctx=>{const xp=u.valToPos(q.t/1000,'x',true);ctx.strokeStyle=C.acc;ctx.lineWidth=2*devicePixelRatio;ctx.setLineDash([5,4]);ctx.beginPath();ctx.moveTo(xp,u.bbox.top);ctx.lineTo(xp,u.bbox.top+u.bbox.height);ctx.stroke();ctx.setLineDash([])})]}},[x,y])}
  catch(e){el.innerHTML=head+`<p class="small">Could not reach the BfS data: ${esc(e.message)}.</p>`}}
