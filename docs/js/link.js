/* ======================= link to the device ======================= */
const LV={state:'idle',link:null,client:null,info:null,poll:null,fails:0,devs:new Map(),scanning:false,bat:null,temp:null,last:null};
const LOGL=[];
function lvLog(m){const t=new Date();LOGL.push(`${String(t.getHours()).padStart(2,'0')}:${String(t.getMinutes()).padStart(2,'0')}:${String(t.getSeconds()).padStart(2,'0')} ${m}`);if(LOGL.length>500)LOGL.splice(0,LOGL.length-500);const el=$('lvLog');if(el){el.textContent=LOGL.join('\n');el.scrollTop=el.scrollHeight}}
function lvStatus(s,msg){LV.state=s;const el=$('lvStat');el.dataset.s=s;el.textContent=msg;
  const on=s==='ready'||s==='connecting';$('lvDisc').hidden=!on;$('lvScan').disabled=on;$('lvUsb').disabled=on;$('lvDemo').disabled=on;$('lvDemoCtl').hidden=!(on&&LV.link&&LV.link.kind==='demo');renderRec()}
function useLink(link){if(LV.link&&LV.link!==link)try{LV.link.close()}catch(e){}LV.link=link;LV.client=new RCClient(q=>link.send(q),lvLog)}
const BROWSERS='Chrome, Edge or another Chromium browser on a computer or Android phone';
async function webBle(){
  if(!navigator.bluetooth){$('lvHint').textContent=`This browser has no Bluetooth access for web pages. Use ${BROWSERS}, or try the demo device.`;return}
  $('lvHint').textContent='Pick your Radiacode in the browser window; it usually shows its model and serial number as the name. Close the official Radiacode app first, because the device talks to one app at a time.';
  let dev;try{dev=await navigator.bluetooth.requestDevice({acceptAllDevices:true,optionalServices:[RCU.SVC]})}catch(e){$('lvHint').textContent=/permission|policy|allowed|disabled/i.test(e.message)?'Bluetooth is blocked for this page. Allow it in the browser settings, or try the demo device.':/adapter|not available|turned off/i.test(e.message)?'Bluetooth is off or missing on this computer. Turn it on and try again.':'No device chosen.';lvLog('Bluetooth: '+e.message);return}
  lvStatus('connecting','Connecting to '+(dev.name||'device')+'…');let g=null;
  try{g=await dev.gatt.connect();const s=await g.getPrimaryService(RCU.SVC),w=await s.getCharacteristic(RCU.WR),n=await s.getCharacteristic(RCU.NT);
    let q=Promise.resolve();
    const link={kind:'web',send:b=>{for(let i=0;i<b.length;i+=18){const c=b.slice(i,i+18);q=q.then(()=>w.writeValueWithoutResponse?w.writeValueWithoutResponse(c):w.writeValue(c))}q=q.catch(e=>lvLog('Write failed: '+e.message))},close:()=>{try{g.disconnect()}catch(e){}}};
    useLink(link);
    n.addEventListener('characteristicvaluechanged',e=>{const v=e.target.value;if(LV.link===link&&LV.client)LV.client.feed(new Uint8Array(v.buffer,v.byteOffset,v.byteLength))});
    dev.addEventListener('gattserverdisconnected',()=>{if(LV.link===link)onLinkClosed('Bluetooth link lost.')},{once:true});
    await n.startNotifications();onLinkReady()}
  catch(e){if(g)try{g.disconnect()}catch(_){}onLinkClosed('Could not connect: '+e.message+(/service/i.test(e.message)?' The device does not offer the RadiaCode-10x data service.':''))}}
// USB, the same way as the Android app: vendor 0483, product f123, the first interface with a bulk endpoint in each direction
const USBID={vendorId:0x0483,productId:0xF123};
async function webUsb(){
  if(!navigator.usb){$('lvHint').textContent=`This browser has no USB access for web pages. Use ${BROWSERS}, or try the demo device.`;return}
  let d;try{d=await navigator.usb.requestDevice({filters:[USBID]})}catch(e){$('lvHint').textContent=/permission|policy|allowed/i.test(e.message)?'USB is blocked for this page. Allow it in the browser settings, or try the demo device.':'No USB device chosen. The Radiacode has to be plugged in and switched on; on a phone it needs a USB-OTG adapter.';lvLog('USB: '+e.message);return}
  lvStatus('connecting','Opening USB…');
  try{await d.open();if(!d.configuration)await d.selectConfiguration(1);
    let ei=null,eo=null,itf=null;for(const i of d.configuration.interfaces){const E=i.alternate.endpoints.filter(e=>e.type==='bulk'),a=E.find(e=>e.direction==='in'),b=E.find(e=>e.direction==='out');if(a&&b){ei=a;eo=b;itf=i.interfaceNumber;break}}
    if(!ei)throw new Error('no bulk endpoints on the USB device');
    await d.claimInterface(itf);lvLog(`USB interface ${itf}, endpoints in ${ei.endpointNumber}, out ${eo.endpointNumber}, ${ei.packetSize} bytes`);
    let open=true,live=false,last=Date.now(),q=Promise.resolve();
    const link={kind:'usb',send:b=>{const c=b.slice();q=q.then(()=>d.transferOut(eo.endpointNumber,c)).catch(e=>lvLog('Write failed: '+e.message))},
      close:()=>{if(!open)return;open=false;navigator.usb.removeEventListener('disconnect',gone);d.releaseInterface(itf).catch(()=>{}).then(()=>d.close()).catch(()=>{})}};
    const gone=e=>{if(e.device===d&&LV.link===link){open=false;onLinkClosed('USB device unplugged.')}};navigator.usb.addEventListener('disconnect',gone);
    useLink(link);
    // one packet at a time, so a reply that fills its last packet exactly cannot leave a read hanging
    (async()=>{while(open){try{const r=await d.transferIn(ei.endpointNumber,ei.packetSize);last=Date.now();if(r.status==='stall')await d.clearHalt('in',ei.endpointNumber);
        else if(live&&LV.link===link&&LV.client&&r.data&&r.data.byteLength)LV.client.feed(new Uint8Array(r.data.buffer,r.data.byteOffset,r.data.byteLength))}
      catch(e){if(open&&LV.link===link){open=false;onLinkClosed('USB link lost: '+e.message)}return}}})();
    // leftovers from an earlier connection are read and dropped until the line has been quiet for a moment
    const t0=Date.now();do{await new Promise(r=>setTimeout(r,100))}while(Date.now()-last<250&&Date.now()-t0<2000);
    if(LV.link!==link)return;live=true;onLinkReady()}
  catch(e){try{await d.close()}catch(_){}onLinkClosed('Could not open USB: '+e.message+(/access|denied/i.test(e.message)?' Another program may be using the device, or the system does not let the browser reach it (on Linux a udev rule for 0483:f123 is needed).':''))}}
function startDemo(){const d=new DemoRC(c=>LV.client&&LV.client.feed(c));d.src=+$('lvDemoSrc').value||0;useLink({kind:'demo',dev:d,send:q=>d.write(q),close:()=>d.close()});lvLog('Demo device started');onLinkReady()}
async function onLinkReady(){lvStatus('connecting','Link open, initialising…');rcDiagReset();
  try{LV.info=await LV.client.init();lvLog(`Device ready: firmware ${LV.info.fw||'?'}, serial ${LV.info.serial||'?'}`);
    METERS.forEach(m=>m.serial=LV.link.kind==='demo'?'DEMO':(LV.info.serial||'').slice(0,18));
    lvStatus('ready',`${LV.link.kind==='demo'?'Demo device':LV.info.serial||'Radiacode'}${LV.info.fw?' · firmware '+LV.info.fw:''}`);$('lvHint').textContent='';LV.fails=0;pollLoop()}
  catch(e){lvLog('Initialisation failed: '+e.message);$('lvHint').textContent='The device answered the connection but not the RadiaCode-10x commands. The connection log shows what came back; it is what is needed to adapt the protocol (open an issue on GitHub with it).';disconnect('Not a supported protocol')}}
function onLinkClosed(msg){clearTimeout(LV.poll);LV.poll=null;if(LV.client)LV.client.abort('link closed');LV.client=null;if(LV.link&&LV.link.kind==='demo')LV.link.close();LV.link=null;
  lvStatus('idle',msg||'Not connected');if(REC.on)lvLog('Recording continues to wait for data; reconnect to resume.')}
function disconnect(msg){const l=LV.link;if(l){if(l.kind==='ble'||l.kind==='usb'){try{l.close()}catch(e){}}else{try{l.close()}catch(e){}}}onLinkClosed(msg||'Disconnected')}
async function pollLoop(){clearTimeout(LV.poll);if(!LV.client||LV.state!=='ready')return;const t0=Date.now();
  try{const recs=await LV.client.dataBuf();LV.fails=0;ingest(recs)}
  catch(e){LV.fails++;lvLog('Reading data: '+e.message);if(LV.fails>=4){disconnect('Device stopped answering');return}}
  LV.poll=setTimeout(pollLoop,Math.max(150,1000-(Date.now()-t0)))}
