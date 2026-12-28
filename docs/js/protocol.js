/* ======================= Radiacode protocol ======================= */
// From the open-source cdump/radiacode (Python) and bsharper/radiacode.js libraries, both MIT, written
// for the RadiaCode-10x. Request: u32 length | u16 command | u8 0 | u8 0x80+seq | arguments.
// The reply starts with the same 4 header bytes. Over Bluetooth requests go out in 18-byte pieces.
const RCU={SVC:'e63215e5-7003-49d8-96b0-b024798fb901',WR:'e63215e6-7003-49d8-96b0-b024798fb901',NT:'e63215e7-7003-49d8-96b0-b024798fb901'};
const CMD={SET_EXCHANGE:0x0007,GET_VERSION:0x000A,WR_VIRT_SFR:0x0825,RD_VIRT_STRING:0x0826,SET_TIME:0x0A04};
const VSID={SERIAL:8,TEXT:0x0F,DATA_BUF:0x100};
const alpha=(c,a)=>/^rgb\(/.test(c)?c.replace('rgb(','rgba(').replace(')',`,${a})`):c;
const hex=u=>Array.from(u,b=>b.toString(16).padStart(2,'0')).join(' ');
const dvw=u=>new DataView(u.buffer,u.byteOffset,u.byteLength);
const u32=v=>{const a=new Uint8Array(4);new DataView(a.buffer).setUint32(0,v,true);return a};
const b64e=u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
const b64d=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const pstr=(u,o)=>{const n=u[o];return [String.fromCharCode(...u.subarray(o+1,o+1+n)),o+1+n]};
class RCClient{
  constructor(send,log){this.send=send;this.log=log;this.acc=new Uint8Array(0);this.seq=0;this.pend=null;this.chain=Promise.resolve();this.nResp=0}
  feed(u8){const a=new Uint8Array(this.acc.length+u8.length);a.set(this.acc);a.set(u8,this.acc.length);this.acc=a;
    while(this.acc.length>=4){const n=dvw(this.acc).getUint32(0,true);
      if(n>(1<<20)){this.log('Garbled data ('+hex(this.acc.subarray(0,8))+'), buffer cleared');this.acc=new Uint8Array(0);return}
      if(this.acc.length<4+n)return;const r=this.acc.slice(4,4+n);this.acc=this.acc.slice(4+n);this.reply(r)}}
  reply(r){const p=this.pend;if(++this.nResp<=4)this.log('← '+hex(r.subarray(0,24))+(r.length>24?` … (${r.length} bytes)`:''));
    if(p&&r.length>=4&&r[0]===p.h[0]&&r[1]===p.h[1]&&r[2]===p.h[2]&&r[3]===p.h[3]){this.pend=null;clearTimeout(p.to);p.res(r.subarray(4))}
    else this.log('Unexpected reply '+hex(r.subarray(0,8))+` (${r.length} bytes; waiting for ${p?hex(p.h):'nothing'})`)}
  exec(cmd,args,timeout=8000){
    const job=()=>new Promise((res,rej)=>{const s=0x80+this.seq;this.seq=(this.seq+1)%32;const h=new Uint8Array([cmd&255,cmd>>8&255,0,s]);
      const a=args||new Uint8Array(0),q=new Uint8Array(8+a.length);new DataView(q.buffer).setUint32(0,4+a.length,true);q.set(h,4);q.set(a,8);
      const to=setTimeout(()=>{if(this.pend&&this.pend.h===h){this.pend=null;this.acc=new Uint8Array(0);rej(new Error(`no reply to command 0x${cmd.toString(16)}`))}},timeout);
      this.pend={h,res,rej,to};if(this.nResp<4)this.log('→ '+hex(q));
      try{this.send(q)}catch(e){clearTimeout(to);this.pend=null;rej(e)}});
    const p=this.chain.then(job,job);this.chain=p.catch(()=>{});return p}
  abort(msg){const p=this.pend;this.pend=null;if(p){clearTimeout(p.to);p.rej(new Error(msg))}}
  async readVS(id){const r=await this.exec(CMD.RD_VIRT_STRING,u32(id));const v=dvw(r),rc=v.getUint32(0,true),n=v.getUint32(4,true);
    if(rc!==1)throw new Error(`reading 0x${id.toString(16)} returned code ${rc}`);let d=r.subarray(8);if(d.length===n+1&&d[n]===0)d=d.subarray(0,n);
    if(d.length!==n)this.log(`Reading 0x${id.toString(16)}: ${d.length} bytes, header says ${n}`);return d}
  async init(){
    await this.exec(CMD.SET_EXCHANGE,new Uint8Array([1,0xff,0x12,0xff]));
    const d=new Date();await this.exec(CMD.SET_TIME,new Uint8Array([d.getDate(),d.getMonth()+1,d.getFullYear()-2000,0,d.getSeconds(),d.getMinutes(),d.getHours(),0]));
    try{const a=new Uint8Array(8);const v=new DataView(a.buffer);v.setUint32(0,0x0504,true);v.setUint32(4,0,true);const r=await this.exec(CMD.WR_VIRT_SFR,a);if(dvw(r).getUint32(0,true)!==1)this.log('Device clock reset was refused')}catch(e){this.log('Device clock reset failed: '+e.message)}
    this.base=Date.now()+128000;   // the Python library's offset for buffered timestamps
    const info={};
    try{const r=await this.exec(CMD.GET_VERSION),v=dvw(r);let o=4;const bd=pstr(r,o);o=bd[1];const tmin=v.getUint16(o,true),tmaj=v.getUint16(o+2,true);const td=pstr(r,o+4)[0];
      info.fw=`${tmaj}.${tmin}${td?' ('+td.replace(/\0/g,'').trim()+')':''}`}catch(e){this.log('Firmware version: '+e.message)}
    try{info.serial=new TextDecoder('latin1').decode(await this.readVS(VSID.SERIAL)).replace(/\0/g,'').trim()}catch(e){this.log('Serial number: '+e.message)}
    return info}
  async dataBuf(){return decodeBuf(await this.readVS(VSID.DATA_BUF),this.base)}
}
const RECN={};
// Payload lengths of the record types the RadiaCode-10x libraries know. Another model (the Zero reports
// itself as RC-410) may use other types or lengths: those are measured from the buffer itself, by finding
// where the next record header starts (next sequence number, plausible type, nearby timestamp).
const RLEN={'0/0':15,'0/1':8,'0/2':16,'0/3':14,'0/4':16,'0/5':16,'0/6':6,'0/7':4,'0/8':6,'0/9':6};
let LEARN={},DIAG={bufs:0,ex:{},rt:0};
function rcDiagReset(){for(const k in RECN)delete RECN[k];LEARN={};DIAG={bufs:0,ex:{},rt:0}}
function hexDump(u,label){const L=[label];for(let i=0;i<u.length;i+=24)L.push('  '+String(i).padStart(4)+'  '+hex(u.subarray(i,i+24)));lvLog(L.join('\n'))}
function decodeBuf(u,base){const v=dvw(u),out=[];let o=0;const now=Date.now();
  const time=off=>{const t=base+off*10;return Math.abs(t-now)<120000?t:now};
  if(DIAG.bufs++<3&&u.length)hexDump(u.subarray(0,480),`Data buffer #${DIAG.bufs}, ${u.length} bytes${u.length>480?' (first 480)':''}:`);
  // where does the record with sequence number seq start, searching from p0?
  const find=(p0,seq,ts)=>{for(let p=p0;p<=Math.min(u.length-7,p0+160);p++)if(u[p]===seq&&u[p+1]<=1&&Math.abs(v.getInt32(p+3,true)-ts)<60000)return p;return -1};
  const learn=(key,n,body)=>{if(n<0||n>150)return;const was=LEARN[key]??RLEN[key];
    if(LEARN[key]!==n){LEARN[key]=n;lvLog(`Record type ${key}: ${n}-byte payload on this device${was!=null&&was!==n?` (the 10x libraries expect ${was})`:''}`)}
    const ex=DIAG.ex[key]=(DIAG.ex[key]||0)+1;if(ex<=4)lvLog(`  ${key} payload: ${hex(u.subarray(body,body+n))}`)};
  let next=null,prev=null;
  while(u.length-o>=7){const seq=u[o],eid=u[o+1],gid=u[o+2],off=v.getInt32(o+3,true);
    if(next!==null&&seq!==next){   // the previous record was longer or shorter than assumed
      const p=prev?find(prev.body,next,prev.off):-1;
      if(p<0){lvLog(`Lost track of the records at byte ${o} of ${u.length}; rest of this buffer skipped`);if((DIAG.ex.lost=(DIAG.ex.lost||0)+1)<=3)hexDump(u.subarray(Math.max(0,(prev?prev.body-7:o)),Math.min(u.length,o+64)),'  around there:');break}
      learn(prev.key,p-prev.body,prev.body);o=p;continue}
    const key=eid+'/'+gid,body=o+7,t=time(off);RECN[key]=(RECN[key]||0)+1;
    let n=LEARN[key]??RLEN[key];
    if(eid===1&&gid>=1&&gid<=3&&n==null){if(u.length-body<6)break;n=6+v.getUint16(body,true)*[0,8,16,14][gid]}
    if(n==null){const p=find(body,(seq+1)&255,off);
      if(p>=0)n=p-body;else if(u.length-body<=150)n=u.length-body;else{lvLog(`Record type ${key} not understood and no next record found; rest of this buffer skipped`);break}
      learn(key,n,body)}
    if(u.length-body<n)break;
    const has=m=>n>=m;
    if(key==='0/0'&&has(12)){out.push({k:'rt',t,c:v.getFloat32(body,true),d:v.getFloat32(body+4,true)*1e4,ce:v.getUint16(body+8,true)/10,de:v.getUint16(body+10,true)/10});
      if(DIAG.rt++<3)lvLog(`  real-time reading: ${fmt(out[out.length-1].c,3)} cps, ${fmt(out[out.length-1].d,3)} µSv/h, errors ${out[out.length-1].ce} % / ${out[out.length-1].de} %`)}
    else if(key==='0/1'&&has(8))out.push({k:'raw',t,c:v.getFloat32(body,true),d:v.getFloat32(body+4,true)*1e4});
    else if(key==='0/2'&&has(12))out.push({k:'db',t,n:v.getUint32(body,true),c:v.getFloat32(body+4,true),d:v.getFloat32(body+8,true)*1e4});
    else if(key==='0/3'&&has(12))out.push({k:'rare',t,dur:v.getUint32(body,true),dose:v.getFloat32(body+4,true)*1e4,temp:(v.getUint16(body+8,true)-2000)/100,bat:v.getUint16(body+10,true)/100});
    else if(key==='0/7'&&has(2))out.push({k:'ev',t,e:u[body],p:u[body+1]});
    else if(RLEN[key]==null&&(DIAG.ex[key]||0)<4&&LEARN[key]!=null){DIAG.ex[key]=(DIAG.ex[key]||0)+1;lvLog(`  ${key} payload: ${hex(u.subarray(body,body+n))}`)}
    prev={key,body,off};next=(seq+1)&255;o=body+n}
  return out}
const EVN=['power off','power on','low battery shutdown','settings changed','dose reset','user event','battery empty alarm','charging started','charging stopped','dose rate alarm 1','dose rate alarm 2','dose rate out of scale','dose alarm 1','dose alarm 2','dose out of scale','temperature too low','temperature too high'];

/* ======================= demo device: speaks the same protocol ======================= */
const DEMO_P={T:14,g:0.05,m:1.06};   // the demo's "true" detector, so a calibration has something to find
const DEMO_SRC=[{n:'Background only'},{n:'Cs-137 check source',L:()=>eqLines('Cs-137'),c:14},{n:'KCl, 1 kg bag',L:()=>LINES.K,c:0.9},
  {n:'Thorium gas mantle',L:()=>LINES.Th,c:7},{n:'Am-241 smoke detector',L:()=>eqLines('Am-241'),c:4},{n:'Uranium glass',L:()=>CALSRC[3].L(),c:5},{n:'Co-60 check source',L:()=>eqLines('Co-60'),c:9}];
const pois=m=>{if(m>40)return Math.max(0,Math.round(m+Math.sqrt(m)*gau()));let L=Math.exp(-m),k=0,p=1;do{k++;p*=Math.random()}while(p>L);return k-1};
const gau=()=>{let u=0;while(!u)u=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*Math.random())};
class DemoRC{
  constructor(push){this.push=push;this.acc=new Uint8Array(0);this.recs=[];this.seq=0;this.t0=Date.now();this.src=0;this.sc=null;this.sd=null;this.n=0;
    this.timer=setInterval(()=>this.tick(),1000)}
  close(){clearInterval(this.timer)}
  tick(){const comps=[{c:1.18,k:14.2}];const s=DEMO_SRC[this.src];if(s.L){const L=s.L();comps.push({c:s.c,k:predK(L,DEMO_P)})}
    let n=0,d=0;for(const f of comps){const x=pois(f.c);n+=x;d+=x>0?x/f.k*Math.max(0.2,1+0.45*gau()/Math.sqrt(x)):0}
    const a=0.12;this.sc=this.sc==null?n:this.sc+a*(n-this.sc);this.sd=this.sd==null?d:this.sd+a*(d-this.sd);
    const off=Math.round((Date.now()-this.t0-128000)/10);
    const raw=new Uint8Array(15);let v=new DataView(raw.buffer);raw.set([this.seq++&255,0,1]);v.setInt32(3,off,true);v.setFloat32(7,n,true);v.setFloat32(11,d/1e4,true);this.recs.push(raw);
    const rt=new Uint8Array(22);v=new DataView(rt.buffer);rt.set([this.seq++&255,0,0]);v.setInt32(3,off,true);v.setFloat32(7,this.sc,true);v.setFloat32(11,this.sd/1e4,true);
    const ce=Math.min(999,100/Math.sqrt(Math.max(this.sc,0.05)*12));v.setUint16(15,Math.round(ce*10),true);v.setUint16(17,Math.round(ce*13),true);this.recs.push(rt);
    if(++this.n%30===1){const r=new Uint8Array(21);v=new DataView(r.buffer);r.set([this.seq++&255,0,3]);v.setInt32(3,off,true);v.setUint32(7,this.n,true);v.setFloat32(11,0.01,true);v.setUint16(15,2000+2150,true);v.setUint16(17,8300,true);this.recs.push(r)}
    if(this.recs.length>600)this.recs.splice(0,this.recs.length-600)}
  write(q){const a=new Uint8Array(this.acc.length+q.length);a.set(this.acc);a.set(q,this.acc.length);this.acc=a;
    while(this.acc.length>=4){const n=dvw(this.acc).getUint32(0,true);if(this.acc.length<4+n)return;const r=this.acc.slice(4,4+n);this.acc=this.acc.slice(4+n);this.handle(r)}}
  handle(r){const v=dvw(r),cmd=v.getUint16(0,true),h=r.subarray(0,4),args=r.subarray(4);let p=new Uint8Array(0);
    const cat=(...a)=>{const n=a.reduce((s,x)=>s+x.length,0),o=new Uint8Array(n);let i=0;for(const x of a){o.set(x,i);i+=x.length}return o};
    const s=t=>cat(new Uint8Array([t.length]),new TextEncoder().encode(t));
    if(cmd===CMD.SET_EXCHANGE)p=new Uint8Array([0x12,0xff,0,0]);
    else if(cmd===CMD.WR_VIRT_SFR)p=u32(1);
    else if(cmd===CMD.GET_VERSION)p=cat(new Uint8Array([1,0,4,0]),s('Dec 01 2026'),new Uint8Array([12,0,4,0]),s('Dec 01 2026'));
    else if(cmd===CMD.RD_VIRT_STRING){const id=dvw(args).getUint32(0,true);let d=null;
      if(id===VSID.SERIAL)d=new TextEncoder().encode('DEMO-0000-0001');
      else if(id===VSID.DATA_BUF){d=cat(...this.recs);this.recs=[]}
      p=d?cat(u32(1),u32(d.length),d):cat(u32(0),u32(0))}
    const out=cat(u32(4+p.length),h,p);
    for(let i=0;i<out.length;i+=20){const c=out.slice(i,i+20);setTimeout(()=>this.push(c),3+i/20)}}
}
