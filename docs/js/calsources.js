/* ======================= IAEA nuclide data ======================= */
// Gamma and X-ray lines of every nuclide in the IAEA IsotopeBrowser database (MIT licence, IAEA Nuclear
// Data Section), lines >= 20 keV, merged where closer than 1 %. d = short-lived daughters in equilibrium.
let IAEA=null,IAEADB=null;
const normName=s=>String(s).toLowerCase().replace(/[\s\-–()+]/g,'').replace(/daughters$/,'');
function iaea(){if(IAEA)return IAEA;const j=IAEA_DATA;
  j.lines=j.L.map(s=>s?s.split(',').map(p=>{const q=p.split(':');return [+q[0],+q[1]]}):[]);j.key=j.n.map(normName);IAEA=j;return j}
function iaeaIdx(name){const J=iaea(),k=normName(name);let i=J.key.indexOf(k);if(i<0&&/m$/.test(k))i=J.key.indexOf(k+'1');return i}
function iaeaLines(i,eq=true){const J=iaea(),L=J.lines[i].map(l=>[l[0],l[1]]);if(eq)for(const [d,f] of J.d[i])for(const [E,y] of J.lines[d])L.push([E,y*f]);return L}
const SUP={'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','-':'⁻','+':''};
function hlText(h){const m=/^([\d.]+)(?:E([+-]?\d+))?\s*(\w*)$/i.exec(h||'');if(!m)return h||'';const u={y:'a',d:'d',h:'h',m:'min',s:'s',ms:'ms',us:'µs',ns:'ns'}[m[3].toLowerCase()]||m[3];
  return (m[2]?`${+(+m[1]).toPrecision(3)}·10${String(+m[2]).split('').map(c=>SUP[c]).join('')}`:m[1])+' '+u}
function iaeaDB(){if(IAEADB)return IAEADB;const J=iaea();IAEADB=[];
  for(let i=0;i<J.n.length;i++){if(!J.v[i])continue;const L=iaeaLines(i,true);if(!L.length)continue;
    const dn=J.d[i].filter(([d])=>J.lines[d].length).map(([d])=>J.n[d]);
    IAEADB.push({n:J.n[i]+(dn.length?' + daughters':''),base:J.n[i],h:hlText(J.h[i]),c:'iaea',L,s:J.s[i],dn})}
  return IAEADB}
let IAEALIST=false;
function fillIaeaList(){if(IAEALIST)return;IAEALIST=true;const o=[...CALSRC.map(s=>s.n),...iaeaDB().map(e=>e.base)];$('iaeaList').innerHTML=o.map(n=>`<option value="${esc(n)}">`).join('')}

/* ======================= detector response with a free threshold ======================= */
// Raw simulated k (counts per unit H*(10), unscaled) of the 14 mm plastic detector, frontal photons,
// for pulse thresholds 0..60 keV. The default model is threshold 20 keV, scaled to k(Cs-137) = 16 and
// tilted by (E/661.7)^gamma so that Co-60 lands on 8.
const THR_LE=THR.E.map(Math.log);
function kRawT(j,T){const n=THR.T.length,t=Math.min(n-1,Math.max(0,T/5)),i=Math.min(n-2,Math.floor(t)),w=t-i;return THR.k[j][i]*(1-w)+THR.k[j][i+1]*w}
function kRaw(E,T){if(!(E>T))return 0;const n=THR.E.length,le=Math.log(Math.min(Math.max(E,THR.E[0]),THR.E[n-1]));
  let j=0;while(j<n-2&&THR_LE[j+1]<le)j++;const a=kRawT(j,T),b=kRawT(j+1,T),w=(le-THR_LE[j])/(THR_LE[j+1]-THR_LE[j]);
  return a>0&&b>0?Math.exp(Math.log(a)*(1-w)+Math.log(b)*w):Math.max(0,a*(1-w)+b*w)}
const P0={T:20,g:SIM.tiltGamma,m:1};
function kDet(E,p){const c=kRaw(661.7,p.T),r=kRaw(E,p.T);return r>0&&c>0?p.m*16*r/c*Math.pow(E/661.7,p.g):0}
let CALFIT=store.calFit&&store.calFit.p?store.calFit:null;
const curP=()=>CALMODEL==='fit'&&CALFIT?CALFIT.p:P0;
// k of one line: below 150 keV the full simulated response (it depends on the threshold), above it the energy model
function kLine(E){if(CALMODEL==='g4'&&E<175)return Math.exp(lin(G4.E.map(Math.log),G4.k.map(Math.log),Math.log(Math.max(30,E))));if((CALMODEL==='sim'||CALMODEL==='fit')&&E<150)return kDet(E,curP());return kOf(E)}
function predK(L,p){let num=0,den=0;for(const [E,y] of L){const h=y*hstar(E);num+=h*kDet(E,p);den+=h}return den>0?num/den:null}
function eMean(L){let a=0,b=0;for(const [E,y] of L){const h=y*hstar(E);a+=h*E;b+=h}return b>0?a/b:null}

/* ======================= calibration sources ======================= */
function eqLines(name,f=1){const i=iaeaIdx(name);return i<0?[]:scaleL(iaeaLines(i,true),f)}
const CALSRC=[
 {n:'Potassium chloride, KCl (K-40)',L:()=>LINES.K,tip:'Diet salt or potash fertiliser, about 1 kg in its bag. A single clean 1461 keV line: the best hard reference. Weak, so plan on 30 min each for background and source.'},
 {n:'Am-241 smoke detector (keep it closed)',L:()=>eqLines('Am-241'),tip:'Ionisation-type detectors hold about 30 kBq. Lay the closed detector on the Zero. The 59.5 keV line sits right at the edge of what the Zero sees, which makes it the most sensitive check of the pulse threshold.'},
 {n:'Thorium gas mantle (Th-232 series)',L:()=>LINES.Th,tip:'Older mantles (pre-2000) hold the full thorium series. Put 4 mm of plastic or aluminium between mantle and detector so its betas do not reach the Zero.'},
 {n:'Uranium glass or glaze (refined uranium)',L:()=>[...eqLines('U-238'),...eqLines('U-234'),...eqLines('U-235',0.046)],tip:'Refined uranium without radium: U-238 with Th-234 and Pa-234m, plus U-235. It is a strong beta emitter: use 4 mm of plastic or aluminium as a beta shield.'},
 {n:'Uranium ore, radium dial (U-238 series in equilibrium)',L:()=>LINES.U,tip:'Radium and its daughters dominate. Keep radium items sealed; radon escapes from broken dials.'},
 {n:'Cs-137 check source',L:()=>eqLines('Cs-137'),tip:'The device is calibrated on Cs-137 (k = 16 by definition), so this checks the scale.'},
 {n:'Co-60 check source',L:()=>eqLines('Co-60'),tip:'The second spec point, k = 8.'},
 {n:'Ba-133 check source',L:()=>eqLines('Ba-133'),tip:'Soft lines (81 to 384 keV): sensitive to the threshold and the tilt.'},
 {n:'Na-22 check source',L:()=>eqLines('Na-22'),tip:'511 keV annihilation photons plus 1275 keV.'},
 {n:'Eu-152 check source',L:()=>eqLines('Eu-152'),tip:'Many lines from 40 keV to 1.4 MeV.'}];
function calSource(name){const t=normName(name);if(!t)return null;
  const p=CALSRC.find(s=>normName(s.n)===t);if(p)return {n:p.n,L:p.L(),tip:p.tip};
  const i=iaeaIdx(name);if(i<0)return null;const J=iaea(),L=iaeaLines(i,true);if(!L.length)return null;
  const dn=J.d[i].filter(([d])=>J.lines[d].length).map(([d])=>J.n[d]);
  return {n:J.n[i],L,tip:`${J.n[i]}, half-life ${hlText(J.h[i])}${dn.length?`, with ${dn.slice(0,4).join(', ')}${dn.length>4?' and more':''} in equilibrium`:''}. Lines from the IAEA database.`}}
