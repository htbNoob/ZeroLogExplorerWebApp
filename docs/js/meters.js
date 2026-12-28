/* ======================= analogue meters ======================= */
class Meter{
  constructor(cv,o){this.cv=cv;Object.assign(this,o);this.v=null;this.f=0;this.fv=0;this.tgt=0;this.mult=o.mults[1];}
  set(v){this.v=v}
  frac(){const v=this.v;if(v==null)return 0;const mode=RANGE;
    if(mode==='log'){const lo=this.lo,hi=this.hi;return (Math.log10(Math.max(v,10**lo))-lo)/(hi-lo)}
    if(mode==='auto'){const ms=this.mults;let i=ms.indexOf(this.mult);if(v>4.8*ms[i]&&i<ms.length-1)i++;while(i>0&&v<0.45*ms[i])i--;this.mult=ms[i]}
    else this.mult=this.mults[+mode];return v/(5*this.mult)}
  step(dt){const t=Math.min(1.06,this.frac()),w=2*Math.PI*1.1,z=0.5;const a=w*w*(t-this.f)-2*z*w*this.fv;this.fv+=a*dt;this.f+=this.fv*dt;
    if(this.f<-0.01){this.f=-0.01;this.fv=-0.3*this.fv}if(this.f>1.06){this.f=1.06;this.fv=-0.35*this.fv}}
  draw(){const cv=this.cv,dpr=Math.min(2,devicePixelRatio||1),W=cv.clientWidth,H=Math.round(W*0.74);if(!W)return;
    if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cv.style.height=H+'px'}
    const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
    const rr=(x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()};
    // bezel
    let gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#3b413c');gr.addColorStop(1,'#141715');g.fillStyle=gr;rr(0,0,W,H,W*0.045);g.fill();
    g.fillStyle='#0b0d0c';rr(W*0.035,W*0.035,W-W*0.07,H-W*0.07,W*0.03);g.fill();
    for(const [x,y] of [[0.02,0.02],[0.98,0.02],[0.02,0.98],[0.98,0.98]]){const sx=W*(x<0.5?0.02:0.98),sy=H*(y<0.5?0.03:0.97),r=W*0.012;gr=g.createRadialGradient(sx-r/3,sy-r/3,0,sx,sy,r);gr.addColorStop(0,'#c9cdc6');gr.addColorStop(1,'#4b514c');g.fillStyle=gr;g.beginPath();g.arc(sx,sy,r,0,7);g.fill();g.strokeStyle='#2a2e2b';g.lineWidth=1;g.beginPath();g.moveTo(sx-r*0.7,sy);g.lineTo(sx+r*0.7,sy);g.stroke()}
    // face
    const fx=W*0.05,fy=W*0.05,fw=W-2*fx,fh=H-2*fy;gr=g.createRadialGradient(W/2,H*0.35,W*0.1,W/2,H*0.5,W*0.75);gr.addColorStop(0,'#f4ecd6');gr.addColorStop(1,'#d9cba5');g.fillStyle=gr;rr(fx,fy,fw,fh,W*0.02);g.fill();
    const cx=W/2,cy=fy+fh*0.93,R=fw*0.46,a0=-Math.PI/2-0.9,a1=-Math.PI/2+0.9,ang=f=>a0+(a1-a0)*f;
    // mirror band
    g.lineWidth=R*0.035;gr=g.createLinearGradient(cx-R,0,cx+R,0);gr.addColorStop(0,'#9aa0a0');gr.addColorStop(0.5,'#eef2f2');gr.addColorStop(1,'#8d9393');g.strokeStyle=gr;g.beginPath();g.arc(cx,cy,R*0.83,a0,a1);g.stroke();
    // red zone
    g.strokeStyle='#b3261e';g.lineWidth=R*0.05;g.beginPath();g.arc(cx,cy,R*0.95,ang(0.8),a1);g.stroke();
    // scale
    g.strokeStyle='#1d1d1b';g.fillStyle='#1d1d1b';g.lineWidth=1.3;g.beginPath();g.arc(cx,cy,R,a0,a1);g.stroke();
    const tick=(f,len,w)=>{const a=ang(f);g.lineWidth=w;g.beginPath();g.moveTo(cx+Math.cos(a)*R,cy+Math.sin(a)*R);g.lineTo(cx+Math.cos(a)*(R+len),cy+Math.sin(a)*(R+len));g.stroke()};
    const lab=(f,t)=>{const a=ang(f);g.save();g.translate(cx+Math.cos(a)*(R+R*0.17),cy+Math.sin(a)*(R+R*0.17));g.rotate(a+Math.PI/2);g.fillText(t,0,0);g.restore()};
    g.font=`600 ${Math.round(R*0.11)}px ${FONT}`;g.textAlign='center';g.textBaseline='middle';
    if(RANGE==='log'){const n=this.hi-this.lo;for(let e=this.lo;e<=this.hi;e++){const f=(e-this.lo)/n;tick(f,R*0.09,2);lab(f,e<0?String(10**e).replace(/^0/,''):e>=3?(10**e/1000)+'k':String(10**e));
        if(e<this.hi)for(const m of [2,3,4,5,6,7,8,9]){const f2=(e+Math.log10(m)-this.lo)/n;tick(f2,m===5?R*0.06:R*0.04,1)}}}
    else{for(let i=0;i<=50;i++){const f=i/50;tick(f,i%10===0?R*0.09:i%5===0?R*0.06:R*0.035,i%10===0?2:1);if(i%10===0)lab(f,String(i/10))}}
    // labels
    g.font=`700 ${Math.round(R*0.1)}px ${FONT}`;g.fillText(this.title,cx,cy-R*0.42);
    g.font=`500 ${Math.round(R*0.075)}px ${FONT}`;g.fillStyle='#4a4638';g.fillText(this.sub,cx,cy-R*0.29);
    const rl=RANGE==='log'?'LOG':'×'+(this.mult<1?String(this.mult).replace(/^0/,''):this.mult);
    g.font=`700 ${Math.round(R*0.09)}px ${FONT}`;const tw=g.measureText(rl).width+R*0.08;g.fillStyle='#b3261e';rr(cx-tw/2,cy-R*0.2,tw,R*0.13,3);g.fill();g.fillStyle='#f4ecd6';g.fillText(rl,cx,cy-R*0.133);
    // trefoil
    g.save();g.translate(fx+fw*0.09,fy+fh*0.15);const tr=R*0.07;g.fillStyle='#e0b400';g.beginPath();g.arc(0,0,tr*1.25,0,7);g.fill();g.fillStyle='#1d1d1b';g.beginPath();g.arc(0,0,tr*0.2,0,7);g.fill();
    for(let i=0;i<3;i++){const b=-Math.PI/2+i*2*Math.PI/3;g.beginPath();g.arc(0,0,tr,b-0.52,b+0.52);g.arc(0,0,tr*0.33,b+0.52,b-0.52,true);g.closePath();g.fill()}g.restore();
    g.font=`600 ${Math.round(R*0.06)}px ${FONT}`;g.fillStyle='#5b5646';g.textAlign='right';g.fillText('MODEL ZL-1',fx+fw*0.95,fy+fh*0.12);g.fillText(this.serial||'',fx+fw*0.95,fy+fh*0.2);g.textAlign='center';
    // needle
    const a=ang(Math.max(-0.01,Math.min(1.06,this.f))),L=R*1.04;
    g.save();g.translate(2,3);g.strokeStyle='rgba(0,0,0,.22)';g.lineWidth=2.4;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(a)*L,cy+Math.sin(a)*L);g.stroke();g.restore();
    g.strokeStyle='#111';g.lineCap='round';g.lineWidth=2.6;g.beginPath();g.moveTo(cx-Math.cos(a)*R*0.12,cy-Math.sin(a)*R*0.12);g.lineTo(cx+Math.cos(a)*L*0.7,cy+Math.sin(a)*L*0.7);g.stroke();
    g.lineWidth=1.3;g.beginPath();g.moveTo(cx+Math.cos(a)*L*0.7,cy+Math.sin(a)*L*0.7);g.lineTo(cx+Math.cos(a)*L,cy+Math.sin(a)*L);g.stroke();g.lineCap='butt';
    gr=g.createRadialGradient(cx-3,cy-3,1,cx,cy,R*0.1);gr.addColorStop(0,'#6c716d');gr.addColorStop(1,'#151816');g.fillStyle=gr;g.beginPath();g.arc(cx,cy,R*0.085,0,7);g.fill();
    // glass
    g.save();rr(fx,fy,fw,fh,W*0.02);g.clip();gr=g.createLinearGradient(fx,fy,fx+fw*0.6,fy+fh);gr.addColorStop(0,'rgba(255,255,255,.42)');gr.addColorStop(0.45,'rgba(255,255,255,.06)');gr.addColorStop(0.46,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(fx,fy,fw,fh);
    gr=g.createLinearGradient(0,fy,0,fy+fh*0.12);gr.addColorStop(0,'rgba(0,0,0,.25)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(fx,fy,fw,fh*0.12);g.restore()}
}
let RANGE=store.lvRange||'auto';
const METERS=[];
function initMeters(){METERS.push(new Meter($('mtC'),{key:'c',title:'COUNTS PER SECOND',sub:'cps',lo:-1,hi:4,mults:[0.1,1,10,100,1000,10000]}),new Meter($('mtD'),{key:'d',title:'DOSE RATE',sub:'µSv/h',lo:-2,hi:3,mults:[0.01,0.1,1,10,100,1000]}))}
let rafT=0,rafOn=false;
function meterLoop(ts){if(!rafOn)return;const dt=Math.min(0.05,rafT?(ts-rafT)/1000:0.016);rafT=ts;
  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;for(const m of METERS){if(reduce){m.f=Math.min(1.06,m.frac());m.fv=0}else{m.step(dt/2);m.step(dt/2)}m.draw()}
  clicks(dt);requestAnimationFrame(meterLoop)}
function meters(on){if(on&&!rafOn){rafOn=true;rafT=0;requestAnimationFrame(meterLoop)}else if(!on)rafOn=false}
// Geiger clicks at the measured count rate
let AC=null,CLICK=null,clickOn=false;
function clicks(dt){if(!clickOn||!AC||!LV.last)return;const n=Math.min(40,pois(Math.min(LV.last.c,400)*dt));
  for(let i=0;i<n;i++){const s=AC.createBufferSource();s.buffer=CLICK;s.connect(AC.destination);s.start(AC.currentTime+0.02+Math.random()*dt)}}
function toggleClicks(){clickOn=!clickOn;$('lvClick').setAttribute('aria-pressed',clickOn);
  if(clickOn&&!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();const n=Math.round(AC.sampleRate*0.004);CLICK=AC.createBuffer(1,n,AC.sampleRate);const d=CLICK.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(n/6))*0.6}catch(e){clickOn=false}}
  if(AC&&AC.state==='suspended')AC.resume()}
