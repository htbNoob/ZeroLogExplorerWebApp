/* ======================= wiring ======================= */
function initLive(){initMeters();$('mtRange').value=RANGE;syncModelSel();
  $('lvScan').addEventListener('click',webBle);
  $('lvUsb').addEventListener('click',()=>webUsb());
  $('lvDemo').addEventListener('click',startDemo);
  $('lvDisc').addEventListener('click',()=>disconnect('Disconnected'));
  $('lvDemoSrc').innerHTML=DEMO_SRC.map((s,i)=>`<option value="${i}">${esc(s.n)}</option>`).join('');
  $('lvDemoSrc').addEventListener('change',e=>{if(LV.link&&LV.link.dev)LV.link.dev.src=+e.target.value});
  $('lvLogCopy').addEventListener('click',()=>{const t=LOGL.join('\n')+'\nRecord types seen: '+JSON.stringify(RECN)+'\nLengths measured: '+JSON.stringify(LEARN);navigator.clipboard&&navigator.clipboard.writeText(t).catch(()=>{});$('lvLogCopy').textContent='Copied';setTimeout(()=>$('lvLogCopy').textContent='Copy log',1500)});
  $('mtRange').addEventListener('change',e=>{RANGE=e.target.value;store.lvRange=RANGE;save()});
  $('lvClick').addEventListener('click',toggleClicks);
  $('lvRec').addEventListener('click',()=>{if(REC.on)stopRec();else if(LV.state==='ready')startRec();else $('lvHint').textContent='Connect a device (or the demo) first.'});
  $('lvPh').addEventListener('click',e=>{const b=e.target.closest('button[data-ph]');if(b)setPhase(b.dataset.ph)});
  ['lvBlk','lvBg'].forEach(id=>$(id).addEventListener('change',()=>{store[id]=$(id).value;save();drawLive(true)}));
  ['lvBlk','lvBg'].forEach(id=>{if(store[id])$(id).value=store[id]});
  $('lvCsv').addEventListener('click',()=>download(`zero-live_${fileStamp()}.csv`,'text/csv',recCSV()));
  $('lvPng').addEventListener('click',exportPNG);
  $('lvToAn').addEventListener('click',()=>{loadText(recCSV(),`live ${fileStamp()}.csv`);location.hash='#analysis'});
  $('lvRestore').addEventListener('click',restoreRec);
  try{const j=JSON.parse(localStorage.getItem('zle.live')||'null');if(j&&j.rows&&j.rows.length){$('lvRestore').hidden=false;$('lvRestore').textContent=`Restore the recording from ${new Date(j.rows[0][0]).toLocaleString()}`}}catch(e){}
  $('clSrc').addEventListener('focus',fillIaeaList,{once:true});
  $('lbNuc').addEventListener('change',()=>{$('lbIaeaL').hidden=$('lbNuc').value!=='I';if($('lbNuc').value==='I')fillIaeaList()});
  $('clSrc').addEventListener('change',pickCalSrc);$('clSrc').addEventListener('input',()=>{if(calSource($('clSrc').value))pickCalSrc()});
  $('clPre').innerHTML=CALSRC.slice(0,6).map((s,i)=>`<button data-pre="${i}">${esc(s.n.replace(/ \(.*$/,'').replace(/,.*$/,''))}</button>`).join('');
  $('clPre').addEventListener('click',e=>{const b=e.target.closest('button[data-pre]');if(!b)return;$('clSrc').value=CALSRC[+b.dataset.pre].n;pickCalSrc()});
  $('clSave').addEventListener('click',calSave);$('clHand').addEventListener('click',calAddHand);
  $('clBody').addEventListener('click',e=>{const d=e.target.dataset.cdel;if(d!=null){CALPTS.splice(+d,1);store.calPts=CALPTS;save();renderCalPts();drawCalChart()}});
  $('clFit').addEventListener('click',runFit);$('clReset').addEventListener('click',resetModel);$('clUse').addEventListener('click',useSaved);$('calReset').addEventListener('click',resetModel);
  if(!navigator.bluetooth&&!navigator.usb){const n=/Firefox/.test(navigator.userAgent)?'Firefox':/Safari/.test(navigator.userAgent)&&!/Chrom/.test(navigator.userAgent)?'Safari':'This browser';
    $('lvHint').innerHTML=`<b>${n} cannot connect to a Radiacode.</b> It gives web pages no access to Bluetooth or USB devices, and no setting changes that. To connect, open this page in ${BROWSERS}. The other tabs and the demo device work here. <button type="button" id="lvUrl">Copy the address of this page</button>`;
    $('lvUrl').onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(location.href.split('#')[0]+'#live').then(()=>$('lvUrl').textContent='Copied',()=>{})}}
  else if(!navigator.bluetooth)$('lvHint').textContent='This browser offers no Bluetooth to web pages, only USB.';
  setInterval(()=>{if(REC.on)persistRec()},60000);
  renderCalPts();renderRec();lvStatus('idle','Not connected')}
