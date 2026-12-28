/* ---------- comparisons with measurements ---------- */
function cmpList(){const L=[];SIM.scenarios.forEach((r,i)=>{L.push({id:'s'+i,name:r.name,k:r.k,dose:r.dose,cps:r.cps});if(r.kCos)L.push({id:'c'+i,name:r.name+' + cosmic',k:r.kCos,dose:r.dose+0.03,cps:r.cps+0.027})});
  LABKEEP.forEach((l,i)=>L.push({id:'l'+i,name:'Lab: '+l.name,k:l.k,dose:l.dose,cps:l.cps}));return L}
function fillCmp(){const v=$('cmpSel').value||store.cmp||'';$('cmpSel').innerHTML='<option value="">None</option>'+cmpList().map(c=>`<option value="${c.id}">${esc(c.name)} (k ${esc(fmt(c.k,3))})</option>`).join('');$('cmpSel').value=cmpList().some(c=>c.id===v)?v:''}
const getCmp=()=>cmpList().find(c=>c.id===$('cmpSel').value)||null;
/* ---------- calculators ---------- */
function calcs(){
  const v=id=>parseFloat($(id).value);
  const A=v('cA'),E=v('cE'),r=v('cR');$('oD').textContent=A>=0&&E>=0&&r>0?`≈ ${fmt(A*E/(6*r*r),3)} µSv/h`:'–';
  const x=v('cX'),h=v('cH');if(x>=0&&h>0){const t=2**(-x/h);$('oT').textContent=`${fmt(t*100,3)}% gets through`;$('oT2').textContent=`${fmt(x/h,3)} half-value layers; dose rate × ${fmt(t,3)}`}else{$('oT').textContent='–';$('oT2').textContent=''}
  const T=v('cT'),tt=v('cTt');$('oF').textContent=T>0&&tt>=0?`${fmt(100*2**(-tt/T),3)}% left`:'–';
  const g=v('cG'),b=v('cB'),p=v('cP')/100;
  if(g>b&&b>=0&&p>0){const t=(g+b)/((p*(g-b))**2);$('oM').textContent=`≈ ${fmtDur(t)} each`}else $('oM').textContent=g<=b?'Source must be above background':'–';
}
['cA','cE','cR','cX','cH','cT','cTt','cG','cB','cP'].forEach(id=>$(id).addEventListener('input',calcs));
