/* ======================= export ======================= */
function pad2(n){return String(n).padStart(2,'0')}
function tsLocal(t){const d=new Date(t);return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}.${String(d.getMilliseconds()).padStart(3,'0')}`}
function recCSV(){const rows=recRows(REC.rows),cm=v=>v==null||!isFinite(v)?'':String(+v.toPrecision(6)).replace('.',',');
  // same layout as the Radiacode app's export, so it loads in the Analysis tab
  return 'Time;Timestamp;Count rate, cps;Dose rate, µSv/h;Count rate error, %;Dose rate error, %;Phase;Reading\n'+rows.map(r=>[tsLocal(r.t),Math.round(r.t/1000),cm(r.c),cm(r.d),cm(r.ce),cm(r.de),r.ph==='bg'?'background':r.ph==='src'?'source':'',r.s==='raw'?'raw 1 s':'real-time'].join(';')).join('\n')+'\n'}
const fileStamp=()=>{const d=new Date(REC.rows.length?REC.rows[0].t:Date.now());return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}_${pad2(d.getHours())}-${pad2(d.getMinutes())}`};
function download(name,mime,data){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:mime}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}
function exportPNG(){drawLive(true);requestAnimationFrame(()=>requestAnimationFrame(composePNG))}
function composePNG(){const W=1200,pad=28,cvs=[$('mtC'),$('mtD')];const tC=charts.lvT&&charts.lvT.ctx.canvas,kC=charts.lvKH&&charts.lvKH.ctx.canvas;
  const mh=Math.round((W-3*pad)/2*0.74),th=tC?Math.round((W-2*pad)*tC.height/tC.width):0,kh=kC?Math.round((W-2*pad)*kC.height/kC.width):0;
  const H=pad+70+mh+pad+(th?th+pad:0)+(kh?kh+pad:0)+150;const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  g.fillStyle=C.panel;g.fillRect(0,0,W,H);g.fillStyle='#15302a';g.fillRect(0,0,W,62);g.fillStyle='#f2c200';g.fillRect(0,62,W,6);
  g.fillStyle='#fff';g.font='600 30px '+FONT;g.textBaseline='middle';g.fillText('Zero log explorer · live recording',pad,32);
  g.font='500 17px '+FONT;g.textAlign='right';const rows=REC.rows;g.fillText(rows.length?`${tsLocal(rows[0].t).slice(0,16)} – ${tsLocal(rows[rows.length-1].t).slice(11,16)}`:'',W-pad,32);g.textAlign='left';
  let y=62+pad;cvs.forEach((m,i)=>{if(m.width)g.drawImage(m,pad+i*((W-3*pad)/2+pad),y,(W-3*pad)/2,mh)});y+=mh+pad;
  if(kC){g.drawImage(kC,pad,y,W-2*pad,kh);y+=kh+pad}if(tC){g.drawImage(tC,pad,y,W-2*pad,th);y+=th+pad}
  g.fillStyle=C.ink;g.font='500 18px '+FONT;const K1=$('lvK1');const lines=[`k ${K1.querySelector('b').textContent}${K1.querySelector('small')?K1.querySelector('small').textContent:''} (${(K1.querySelector('span')||{}).textContent||''})`,$('lvBgInfo').textContent,`${modelName()[0].toUpperCase()+modelName().slice(1)} for k → energy. Device: ${LV.info&&LV.info.serial||'–'}.`];
  lines.forEach((t,i)=>g.fillText(t,pad,y+12+i*26));
  c.toBlob(b=>b.arrayBuffer().then(a=>download(`zero-live_${fileStamp()}.png`,'image/png',new Uint8Array(a))),'image/png')}
