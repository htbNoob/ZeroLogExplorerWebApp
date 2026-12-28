/* ---------- example data: invented, so that everything can be tried without a device ---------- */
// The counts are drawn at random from known fields, like a real log, but always with the same seed.
function seeded(a){const u=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const g=()=>Math.sqrt(-2*Math.log(1-u()))*Math.cos(2*Math.PI*u());
  return {u,g,pois:m=>{if(m>40)return Math.max(0,Math.round(m+Math.sqrt(m)*g()));let L=Math.exp(-m),k=0,p=1;do{k++;p*=u()}while(p>L);return k-1}}}
// counts n from a field of a given k, as a dose: each count carries a random share of energy
const doseOf=(r,n,k,T)=>n>0?n/T/k*Math.max(0,1+0.9*r.g()/Math.sqrt(n)):0;
const FT=t=>String(Math.round((t+11644473600000)/1000))+'0000000';   // Windows file time with whole seconds
const cm=(v,n)=>String(+v.toPrecision(n)).replace('.',',');
// nine days, one record a minute: home, office, walks, a bag of potash, a check source, a flight, uranium glass
function exampleLog(){const r=seeded(20261228),d0=new Date();d0.setHours(0,0,0,0);d0.setDate(d0.getDate()-9);const kOfSrc=id=>G4.src.find(x=>x.id===id).k,kU=kOfSrc('pU'),kK=kOfSrc('pK');
  const at=(d,h)=>{const t=new Date(d0);t.setDate(t.getDate()+d);t.setMinutes(Math.round(h*60));return t.getTime()};
  const extra=[[at(2,20.2),at(2,21.8),1.75,kK],[at(4,19.0),at(4,19.25),13.5,16],[at(6,10.4),at(6,13.3),4.4,0.95],[at(8,15.1),at(8,15.6),3.2,kU]];
  const out=['Time;Timestamp;Count rate, cps;Dose rate, µSv/h;Count rate error, %;Dose rate error, %;Duration, s;Dose, µSv;Temperature, °C;Events'];
  let dose=0,sec=0;const end=at(9,0);
  for(let t=at(0,0)+17000,i=0;t<end;t+=60000,i++){const D=new Date(t),h=D.getHours()+D.getMinutes()/60,wd=D.getDay(),day=Math.floor(i/1440);
    let c=1.16,k=14.4;const work=wd>=1&&wd<=5&&day!==6;
    if(work&&h>=8.7&&h<17.4){c=1.52;k=15.4}else if((work&&(h>=8&&h<8.7||h>=17.4&&h<18.1))||(!work&&h>=14&&h<16.2)){c=0.78;k=13.1}else if(h>=18.1&&h<23)c=1.19;
    if(c===1.16||c===1.19)c+=0.07*Math.max(0,Math.cos((h-5)/24*2*Math.PI))**2;   // radon in the early morning
    let n=r.pois(c*60),d=doseOf(r,n,k,60);for(const [a,b,cx,kx] of extra)if(t>=a&&t<b){const x=r.pois(cx*60);n+=x;d+=doseOf(r,x,kx,60)}
    dose+=d/60;sec+=60;const ev=i===0?'Power on':'',rel=100/Math.sqrt(Math.max(1,n));
    const T=new Date(t),p=v=>String(v).padStart(2,'0'),ts=`${T.getFullYear()}-${p(T.getMonth()+1)}-${p(T.getDate())} ${p(T.getHours())}:${p(T.getMinutes())}:${p(T.getSeconds())}`;
    out.push([ts,FT(t),cm(n/60,4),cm(d,4),cm(rel,3),cm(1.35*rel,3),'','','',ev].join(';'));
    if(i%30===0)out.push([ts,FT(t),'','','','',sec,cm(dose,6),cm(21+(c<1?-9:0)+1.2*Math.sin((h-9)/24*2*Math.PI)+0.2*r.g(),4),''].join(';'))}
  return out.join('\n')+'\n'}
// the same walk through the Tiergarten in Berlin on two days: granite at the turning point both times, and something on the way that was there only once
function exampleTrack(){const r=seeded(4711),day=n=>{const d=new Date();d.setDate(d.getDate()-n);d.setHours(13+n,5,0,0);return d.getTime()};
  const W=[[52.5145,13.3501],[52.5133,13.3560],[52.5120,13.3622],[52.5128,13.3690],[52.5163,13.3728],[52.5180,13.3745],[52.5163,13.3728],[52.5150,13.3650],[52.5145,13.3501]],G=[[52.5163,13.3728,2.1],[52.5126,13.3594,1.4,1]];
  const seg=W.slice(1).map((b,i)=>hav({lat:W[i][0],lon:W[i][1]},{lat:b[0],lon:b[1]})),L=seg.reduce((a,b)=>a+b,0);
  const out=['Track: Example walk (simulated)\tDemo','Timestamp\tTime\tLatitude\tLongitude\tAltitude\tAccuracy\tTemperature\tDoseRate\tCountRate\tSpeed\tComment'];let sc=null,sd=null;
  for(let q=0;q<3000;q++){const i=q%1500,first=q<1500,t=day(first?2:1)+i*4000;if(!i)sc=sd=null;let s=i/1500*L,j=0;while(j<seg.length-1&&s>seg[j]){s-=seg[j];j++}const f=Math.min(1,s/seg[j]);
    const lat=W[j][0]+(W[j+1][0]-W[j][0])*f,lon=W[j][1]+(W[j+1][1]-W[j][1])*f;
    let c=0.82,g=0;for(const [a,b,x,once] of G)if(!once||first)g+=x/(1+(hav({lat,lon},{lat:a,lon:b})/24)**2);
    const n=r.pois(c*4),m=r.pois(g*4),cc=(n+m)/4,dd=doseOf(r,n,13.4,4)+doseOf(r,m,17.4,4),a=0.22;sc=sc==null?cc:sc+a*(cc-sc);sd=sd==null?dd:sd+a*(dd-sd);
    out.push([FT(t),new Date(t).toISOString().slice(0,19).replace('T',' '),(lat+2.2e-5*r.g()).toFixed(7),(lon+3.6e-5*r.g()).toFixed(7),'36',(4+3*r.u()).toFixed(1),'8',(sd*100).toFixed(3),sc.toFixed(3),(L/6000).toFixed(2),''].join('\t'))}
  return out.join('\n')+'\n'}
