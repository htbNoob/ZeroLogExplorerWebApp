/* ---------- views: tabs in the bar, panes inside each tab, both in the address (#analysis/test) ---------- */
const VIEWS={analysis:['events','test','mix','trends','distributions','fits','energy','guide'],live:['measure','calibrate','log'],geo:[],isotopes:['field','lines','series'],safety:['limits','formulas','calculators'],sim:['fields','lab','method']};
const PANE={};
function route(){
  const [h,p]=location.hash.slice(1).split('/'),v=VIEWS[h]?h:'analysis',panes=VIEWS[v];
  if(panes.length)PANE[v]=panes.includes(p)?p:PANE[v]||panes[0];
  for(const x in VIEWS)$('v-'+x).hidden=x!==v;
  document.querySelectorAll(`#v-${v} [data-pane]`).forEach(el=>{el.hidden=el.dataset.pane!==PANE[v]});
  document.querySelectorAll(`#v-${v} .subs a`).forEach(a=>{if(a.hash===`#${v}/${PANE[v]}`)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  document.querySelectorAll('nav.tabs a').forEach(a=>{if(a.dataset.v===v)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  document.body.dataset.view=v;document.body.dataset.pane=PANE[v]||'';
  for(const id in charts){const el=$(id);if(el&&el.clientWidth)charts[id].setSize({width:el.clientWidth,height:el._h})}
  if(v==='geo'&&GEO)requestAnimationFrame(drawGeoSel);
  meters(v==='live'&&PANE.live==='measure');if(v==='live')requestAnimationFrame(()=>drawLive(true));
  if(D&&STDIRTY&&statsVisible())runStats();
  if(v==='analysis'&&PANE.analysis==='mix')requestAnimationFrame(drawMix);
  drawScales()}
addEventListener('hashchange',()=>{const v=document.body.dataset.view;route();if(document.body.dataset.view!==v)scrollTo(0,0)});
function toTop(){scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
