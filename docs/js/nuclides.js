/* ---------- isotopes ---------- */
const ISO=[
 ['g','Uranium-238 series'],
 ['U-238','4.47·10⁹ a','α','49.6 (0.06%)','α 4.20 MeV',0,'Uranium minerals, uranium glass and glazes'],
 ['Th-234','24.1 d','β⁻','63.3 (3.7%), 92.4/92.8 (5.6%)','β max 0.20 MeV',63,'Grows back into refined uranium within months'],
 ['Pa-234m','1.17 min','β⁻','1001 (0.84%), 766 (0.29%)','β max 2.27 MeV',1001,'The strong betas of uranium glass and glazes'],
 ['U-234','2.45·10⁵ a','α','53.2 (0.12%)','α 4.77 MeV',0,'Same as U-238'],
 ['Th-230','7.54·10⁴ a','α','67.7 (0.4%)','α 4.69 MeV',0,'Uranium minerals'],
 ['Ra-226','1600 a','α','186.2 (3.6%)','α 4.78 MeV',186,'Radium dials, uranium minerals; same energy as U-235'],
 ['Rn-222','3.82 d','α','–','α 5.49 MeV',0,'Gas from soil and building materials'],
 ['Pb-214','26.8 min','β⁻','351.9 (35.6%), 295.2 (18.4%), 242.0 (7.3%)','β max 1.02 MeV',352,'Radon daughter; on dust, filters, rain'],
 ['Bi-214','19.9 min','β⁻','609.3 (45.5%), 1764.5 (15.3%), 1120.3 (14.9%)','β max 3.27 MeV',609,'Radon daughter; the main gamma of the uranium series'],
 ['Pb-210','22.2 a','β⁻','46.5 (4.3%)','β max 0.06 MeV',46.5,'Long-lived radon daughter, builds up on surfaces'],
 ['Po-210','138 d','α','–','α 5.30 MeV',0,'End of the chain before stable Pb-206'],
 ['g','Thorium-232 series'],
 ['Th-232','1.40·10¹⁰ a','α','63.8 (0.26%)','α 4.01 MeV',0,'Monazite, old gas mantles, WT20 welding rods'],
 ['Ra-228','5.75 a','β⁻','– (very weak)','β max 0.04 MeV',0,'Controls how fast purified thorium regains activity'],
 ['Ac-228','6.15 h','β⁻','911.2 (25.8%), 969.0 (15.8%), 338.3 (11.3%)','β max 2.1 MeV',911,'Thorium series, medium-hard lines'],
 ['Th-228','1.91 a','α','84.4 (1.2%)','α 5.42 MeV',0,'Thorium series'],
 ['Ra-224','3.63 d','α','241.0 (4.1%)','α 5.69 MeV',241,'Thorium series'],
 ['Rn-220 (thoron)','55.6 s','α','–','α 6.29 MeV',0,'Short-lived gas; daughters plate out nearby'],
 ['Pb-212','10.6 h','β⁻','238.6 (43.6%)','β max 0.57 MeV',239,'Thoron daughter; 10.6 h decay curve'],
 ['Bi-212','60.6 min','β⁻ 64%, α 36%','727.3 (6.7%)','β max 2.25 MeV, α 6.05 MeV',727,'Thorium series'],
 ['Tl-208','3.05 min','β⁻','2614.5 (36%*), 583.2 (30%*)','β max 1.8 MeV',2614,'Hardest natural line; *per Bi-212 decay'],
 ['g','Other natural nuclides'],
 ['U-235','7.04·10⁸ a','α','185.7 (57%), 143.8 (11%)','α 4.40 MeV',186,'0.72% of natural uranium'],
 ['K-40','1.25·10⁹ a','β⁻ 89%, EC 11%','1460.8 (10.7%)','β max 1.31 MeV',1461,'Potassium salts, fertiliser, food, your body'],
 ['C-14','5730 a','β⁻','–','β max 0.156 MeV',0,'Everything living; invisible to the Zero'],
 ['H-3 (tritium)','12.3 a','β⁻','–','β max 0.019 MeV',0,'Glowing watches and signs; invisible to the Zero'],
 ['g','Artificial nuclides'],
 ['Cs-137','30.1 a','β⁻','661.7 (85.1%, via Ba-137m)','β max 0.51 MeV (94%)',662,'Chernobyl fallout in soil, mushrooms, game; check sources'],
 ['Cs-134','2.06 a','β⁻','604.7 (97.6%), 795.9 (85.5%)','β max 0.66 MeV',605,'Fresh fallout; gone from 1986 deposits'],
 ['Co-60','5.27 a','β⁻','1173.2 (99.9%), 1332.5 (100%)','β max 0.32 MeV',1250,'Check sources, contaminated scrap'],
 ['Am-241','432 a','α','59.5 (35.9%)','α 5.49 MeV',59.5,'Ionisation smoke detectors'],
 ['Sr-90 / Y-90','28.8 a / 64 h','β⁻','–','β max 0.55 / 2.28 MeV',0,'Fallout; seen only as bremsstrahlung'],
 ['Ba-133','10.5 a','EC','356.0 (62%), 81.0 (33%), 302.9 (18%)','–',356,'Check sources'],
 ['Na-22','2.60 a','β⁺','511 (180%, annihilation), 1274.5 (99.9%)','β⁺ max 0.55 MeV',1275,'Check sources'],
 ['g','Nuclear medicine (patients after treatment or scans)'],
 ['Tc-99m','6.01 h','IT','140.5 (89%)','–',140,'Most common diagnostic scan'],
 ['F-18','110 min','β⁺','511 (194%, annihilation)','β⁺ max 0.63 MeV',511,'PET scans'],
 ['I-131','8.02 d','β⁻','364.5 (81.5%), 637.0 (7.2%)','β max 0.61 MeV',364,'Thyroid therapy; patients are measurable for days'],
 ['Lu-177','6.65 d','β⁻','208.4 (10.4%), 112.9 (6.2%)','β max 0.50 MeV',208,'Tumour therapy']];
function renderIsotopes(){
  $('isoBody').innerHTML=ISO.map(r=>{if(r[0]==='g')return `<tr class="grp"><td colspan="7">${esc(r[1])}</td></tr>`;
    const E=r[5];let k='–';if(E>0&&fit)k=E<100?fmt(kOf(100),2)+'+ (below range)':E>3000?'–':fmt(kOf(E),2);
    return `<tr><td><b>${esc(r[0])}</b></td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td>${esc(r[3])}</td><td>${esc(r[4])}</td><td class="k">${esc(k)}</td><td>${esc(r[6])}</td></tr>`}).join('');
}

function renderDB(){
  const q=$('dbQ').value.trim(),cat=$('dbCat').value,num=/^\d+(\.\d+)?$/.test(q)?+q:null,tol=num?Math.max(3,0.015*num):0;
  const base=cat==='iaea'?iaeaDB():DB.filter(e=>cat==='all'||e.c===cat);
  let r=base.map(e=>({e,dist:num?Math.min(...e.L.map(l=>Math.abs(l[0]-num)+(cat==='iaea'&&l[1]<0.5?tol:0))):0}));
  const yAt=e=>Math.max(0,...e.L.filter(l=>Math.abs(l[0]-num)<=tol).map(l=>l[1]));
  if(num)r=r.filter(x=>x.dist<=tol).sort((a,b)=>Math.round(a.dist*2)-Math.round(b.dist*2)||yAt(b.e)-yAt(a.e));else if(q){const nq=normName(q);r=r.filter(x=>x.e.n.toLowerCase().includes(q.toLowerCase())||(x.e.base&&normName(x.e.base).startsWith(nq)))}
  const tot=r.length;if(cat==='iaea')r=r.slice(0,80);
  $('dbInfo').textContent=cat==='iaea'?`${tot} match${tot===1?'':'es'} among ${iaeaDB().length} nuclides with a half-life over a minute${tot>80?'; showing 80, narrow the search':''}. Energy searches skip lines under 0.5 % and list the strongest matches first. Lines from the IAEA IsotopeBrowser database (MIT licence), including short-lived daughters in equilibrium; X-ray groups merged.`:'Main lines only, rounded. "Every gamma emitter (IAEA)" searches the full IAEA database.';
  $('dbBody').innerHTML=r.length?r.map(({e})=>{const k=fit?kMix(e.L):null;const lines=e.L.slice().sort((a,b)=>b[1]-a[1]).slice(0,7).map(([E,y])=>{const t=`${E} (${y<0.1?y.toPrecision(2):+y.toFixed(1)}%)`;return num&&Math.abs(E-num)<=tol?`<b>${esc(t)}</b>`:esc(t)}).join(', ');
    return `<tr><td><b>${esc(e.n)}</b></td><td>${esc(e.h)}</td><td>${esc(CATN[e.c])}</td><td>${lines}</td><td class="k">${k?esc(fmt(k,3)):'–'}${lowShare(e.L)>0.3?' <span class="mute" style="font-weight:400">(below range)</span>':''}</td></tr>`}).join(''):'<tr><td colspan="5" class="mute">Nothing matches.</td></tr>';
}
['dbQ','dbCat'].forEach(id=>$(id).addEventListener('input',renderDB));
