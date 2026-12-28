/* ======================= link to the device ======================= */
const LV={state:'idle',link:null,client:null,info:null,poll:null,fails:0,devs:new Map(),scanning:false,bat:null,temp:null,last:null};
const LOGL=[];
function lvLog(m){const t=new Date();LOGL.push(`${String(t.getHours()).padStart(2,'0')}:${String(t.getMinutes()).padStart(2,'0')}:${String(t.getSeconds()).padStart(2,'0')} ${m}`);if(LOGL.length>500)LOGL.splice(0,LOGL.length-500);const el=$('lvLog');if(el){el.textContent=LOGL.join('\n');el.scrollTop=el.scrollHeight}}
function lvStatus(s,msg){LV.state=s;const el=$('lvStat');el.dataset.s=s;el.textContent=msg;
  const on=s==='ready'||s==='connecting';$('lvDisc').hidden=!on;$('lvScan').disabled=on||!navigator.bluetooth;$('lvUsb').disabled=on||!navigator.usb;if(on)$('lvHelp').hidden=true;$('lvDemo').disabled=on;$('lvDemoCtl').hidden=!(on&&LV.link&&LV.link.kind==='demo');renderRec()}
function useLink(link){if(LV.link&&LV.link!==link)try{LV.link.close()}catch(e){}LV.link=link;LV.client=new RCClient(q=>link.send(q),lvLog)}
const BROWSERS='Chrome, Edge or another Chromium browser on a computer or Android phone';
const OS=(()=>{const u=navigator.userAgent;return /Android/.test(u)?'android':/Windows/.test(u)?'win':/Mac/.test(u)?'mac':/CrOS/.test(u)?'cros':/Linux/.test(u)?'linux':''})();
// what to do when the device does not show up or cannot be opened, for the system the page runs on
function linkHelp(what,found){const H=[],ble=`<li><b>Bluetooth ${OS==='win'?'is the easy way and needs no driver':'may work instead'}.</b> On the Zero: Settings, Bluetooth, On. Close the Radiacode app on your phone, or turn the phone's Bluetooth off, because the Zero talks to one partner at a time. Then press “Connect by Bluetooth” here. Do not pair it in the system settings.</li>`;
  if(what==='ble')H.push('<li>On the Zero: Settings, Bluetooth, On.</li><li>Close the Radiacode app on your phone, or turn the phone\'s Bluetooth off. While the phone is connected, the Zero stays invisible to the computer.</li><li>Do not pair it in the system settings. If it is paired there, remove it.</li><li>If it still does not show up, unplug the USB cable and try again within a few metres.</li>'+(OS==='android'?'<li>Android also needs location switched on to search for Bluetooth devices.</li>':''));
  else{if(OS==='win')H.push(ble,`<li><b>USB on Windows needs the WinUSB driver.</b> Browsers can only use USB devices that have it, and a device without any driver is not even listed. To install it: plug in the Zero, open <a href="https://zadig.akeo.ie" target="_blank" rel="noopener">Zadig</a>, tick Options, List All Devices, choose the Radiacode (USB ID 0483 F123 on the other models), choose WinUSB, and press Install or Replace Driver. Make sure the Radiacode is selected, because Zadig changes whatever is selected. Then unplug the Zero and plug it in again. The official Windows program may no longer see it by cable afterwards; Device Manager, Driver, Roll Back Driver undoes the change.</li>`);
    else{if(OS==='linux')H.push('<li><b>Linux needs a udev rule</b> that lets your user open the device, for example in /etc/udev/rules.d/99-radiacode.rules: <code>SUBSYSTEM=="usb", ATTRS{idVendor}=="0483", ATTRS{idProduct}=="f123", TAG+="uaccess"</code>. Then plug it in again.</li>');if(OS==='android')H.push('<li>On a phone the cable needs a USB-OTG adapter.</li>');H.push(ble)}
    H.push('<li><b>Some USB-C cables only charge.</b> The Zero shows a USB symbol when a data connection exists.</li><li>Close the official Radiacode program.</li><li><button type="button" id="lvUsbAll">Show all USB devices</button> lists everything the browser can see, in case the Zero reports another ID than the other models. Choose only the Radiacode.</li>')}
  $('lvHelp').innerHTML=`<b>${what==='ble'?'If the Zero is not in the Bluetooth list':found?'What to check':'If the Zero is not in the USB list'}</b><ul class="tight">${H.join('')}</ul>`;$('lvHelp').hidden=false;const b=$('lvUsbAll');if(b)b.onclick=()=>webUsb(true)}
async function webBle(){
  if(!navigator.bluetooth){$('lvHint').textContent=`This browser has no Bluetooth access for web pages. Use ${BROWSERS}, or try the demo device.`;return}
  $('lvHint').textContent='Pick your Radiacode in the browser window; it usually shows its model and serial number as the name. Close the official Radiacode app first, because the device talks to one app at a time.';
  let dev;try{dev=await navigator.bluetooth.requestDevice({acceptAllDevices:true,optionalServices:[RCU.SVC]})}catch(e){$('lvHint').textContent=/permission|policy|allowed|disabled/i.test(e.message)?'Bluetooth is blocked for this page. Allow it in the browser settings, or try the demo device.':/adapter|not available|turned off/i.test(e.message)?'Bluetooth is off or missing on this computer. Turn it on and try again.':'No Bluetooth device was chosen.';lvLog('Bluetooth: '+e.message);linkHelp('ble');return}
  lvStatus('connecting','Connecting to '+(dev.name||'device')+'…');let g=null;
  try{g=await dev.gatt.connect();const s=await g.getPrimaryService(RCU.SVC),w=await s.getCharacteristic(RCU.WR),n=await s.getCharacteristic(RCU.NT);
    let q=Promise.resolve();
    const link={kind:'web',send:b=>{for(let i=0;i<b.length;i+=18){const c=b.slice(i,i+18);q=q.then(()=>w.writeValueWithoutResponse?w.writeValueWithoutResponse(c):w.writeValue(c))}q=q.catch(e=>lvLog('Write failed: '+e.message))},close:()=>{try{g.disconnect()}catch(e){}}};
    useLink(link);
    n.addEventListener('characteristicvaluechanged',e=>{const v=e.target.value;if(LV.link===link&&LV.client)LV.client.feed(new Uint8Array(v.buffer,v.byteOffset,v.byteLength))});
    dev.addEventListener('gattserverdisconnected',()=>{if(LV.link===link)onLinkClosed('Bluetooth link lost.')},{once:true});
    await n.startNotifications();onLinkReady()}
  catch(e){if(g)try{g.disconnect()}catch(_){}onLinkClosed('Could not connect: '+e.message+(/service/i.test(e.message)?' The device does not offer the RadiaCode-10x data service.':''))}}
// USB: the first interface with a bulk endpoint in each direction. The RadiaCode-10x is 0483:f123; the Zero's product id
// is not published, so every device of that vendor is offered, and on request every device at all
const USBID={vendorId:0x0483},hex4=n=>n.toString(16).padStart(4,'0');
async function webUsb(all){all=all===true;
  if(!navigator.usb){$('lvHint').textContent=`This browser has no USB access for web pages. Use ${BROWSERS}, or try the demo device.`;return}
  let d;try{d=await navigator.usb.requestDevice({filters:all?[]:[USBID]})}catch(e){$('lvHint').textContent=/permission|policy|allowed/i.test(e.message)?'USB is blocked for this page. Allow it in the browser settings, or try the demo device.':'No USB device was chosen.';lvLog(`USB${all?', all devices':''}: ${e.message} (${OS||'unknown system'})`);linkHelp('usb');return}
  lvLog(`USB device ${hex4(d.vendorId||0)}:${hex4(d.productId||0)} ${d.manufacturerName||''} ${d.productName||''}`);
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
  catch(e){try{await d.close()}catch(_){}lvLog('USB: '+e.message);const no=/access|denied|claim|unable/i.test(e.message);onLinkClosed('Could not open USB');$('lvHint').textContent=no?(OS==='win'?'The browser sees the device but may not open it. Either another program is using it, or it does not have the WinUSB driver.':'The browser sees the device but may not open it. Either another program is using it, or the system does not allow it.'):'Could not open USB: '+e.message;linkHelp('usb',true)}}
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
