// Keeps a copy of the page so that it works without a network, and takes files shared to the installed app.
// Online, files always come from the server first and are checked for changes, so a new version shows up complete.
const CACHE='zle-page';
const FILES=["./","manifest.webmanifest","css/app.css","fonts/FiraSans-400.woff2","fonts/FiraSans-500.woff2","fonts/FiraSans-600.woff2","fonts/FiraSansCondensed-400.woff2","fonts/FiraSansCondensed-500.woff2","fonts/FiraSansCondensed-600.woff2","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable.png","icons/icon.svg","js/analysis.js","js/calibration.js","js/calsources.js","js/charts.js","js/cocktail.js","js/compare.js","js/core.js","js/data-crosssections.js","js/data-iaea.js","js/data-simulation.js","js/data-simulation-errors.js","js/data-threshold.js","js/data-geant4.js","js/episodes.js","js/example.js","js/export.js","js/fields.js","js/lab.js","js/link.js","js/live.js","js/meters.js","js/montecarlo-worker.js","js/nuclides.js","js/protocol.js","js/recording.js","js/response.js","js/results.js","js/route.js","js/sourcetest.js","js/start.js","js/statistics.js","js/stations.js","js/stretches.js","js/tracks.js","js/wiring.js","vendor/uPlot.iife.min.js","vendor/uPlot.min.css"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'no-cache'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(self.clients.claim())});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(u.origin!==location.origin)return;
  if(e.request.method==='POST'&&u.pathname.endsWith('/share')){
    e.respondWith((async()=>{const f=(await e.request.formData()).getAll('files').filter(x=>x&&x.size),c=await caches.open('zle-shared');
      for(let i=0;i<f.length;i++)await c.put('shared-'+i,new Response(f[i],{headers:{'x-name':encodeURIComponent(f[i].name||'shared.csv')}}));
      return Response.redirect('./#shared',303)})());return}
  if(e.request.method!=='GET')return;
  e.respondWith((async()=>{const c=await caches.open(CACHE);
    try{const r=await fetch(e.request.mode==='navigate'?e.request.url:e.request,{cache:'no-cache'});if(r.ok)c.put(e.request,r.clone());return r}
    catch(err){const r=await c.match(e.request,{ignoreSearch:true})||(e.request.mode==='navigate'?await c.match('./'):null);if(r)return r;throw err}})())});
