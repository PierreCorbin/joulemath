import {gitDate,stamp} from './dates.mjs';
import {fetchJSON} from './fetchRetry.mjs';
// Country power price pages: dist/power-prices/<slug>/index.html + dist/power-prices/index.html.
// Prices are industrial electricity prices from public sources, each with source and date. Never fill a gap with a guess:
// if a place has no citable industrial price, leave it out.
// Mining vs GPU per kW reuses the home calculator's formulas (src/js/compare.js run(), Same power, Buy mode) with the
// home calculator's default inputs, read from src/index.html so the two never drift apart.
import fs from 'fs';
const SITE='https://joulemath.com';
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const EIA={name:'EIA Electric Power Monthly, Table 5.6.A',url:'https://www.eia.gov/electricity/monthly/epm_table_grapher.php?t=epmt_5_6_a'};
export const PLACES=[
 {slug:'united-states-texas',name:'Texas (ERCOT), United States',short:'Texas (ERCOT)',
  prices:[{label:'Average industrial price, July 2026',usd:0.0707}],
  src:[{...EIA,note:'Texas, industrial sector, July 2026: 7.07 cents/kWh (July 2025: 6.61). Accessed October 21, 2026.'}],
  intro:'Texas is the biggest Bitcoin mining state in the US. The EIA publishes the average price industrial customers actually paid, state by state, every month.',
  caveat:'This is a statewide average across all industrial users. Large miners often sign their own contracts and sell flexibility back to ERCOT, so their all-in cost can be lower (see the Riot example in the <a href="/methodology/#scenarios">methodology</a>).'},
 {slug:'paraguay',name:'Paraguay',short:'Paraguay',
  prices:[{label:'All-in industrial, low end',usd:0.040},{label:'All-in industrial, high end',usd:0.050}],
  src:[{name:'Hashrate Index, The State of Bitcoin Mining in Latin America 2026',url:'https://hashrateindex.com/blog/the-state-of-bitcoin-mining-in-latin-america-2026/',note:'ANDE\'s intensive industrial tariff (GCIE, 220 kV) is $5.27/kW-month demand plus $0.03725/kWh energy, which Hashrate Index puts at roughly $0.040 to $0.050/kWh all-in at high utilization. Published October 2026, accessed October 21, 2026.'}],
  tariff:{demand:5.27,energy:0.03725,hours:730},
  intro:'Paraguay sells surplus hydro from the Itaipu dam to heavy industrial users, Bitcoin miners included, through the state utility ANDE.',
  caveat:'The range depends on how fully you use the contracted demand. Running flat out puts you near the low end.'},
 {slug:'ethiopia',name:'Ethiopia',short:'Ethiopia',
  prices:[{label:'Data mining tariff, daily average (July 2026 to July 2027)',usd:0.050}],
  src:[{name:'Addis Standard',url:'https://addisstandard.com/industry-insiders-say-ethiopias-new-power-tariff-a-crucial-test-for-its-crypto-mining-boom/',note:'Reports Ethiopian Electric Power\'s letter of October 27, 2025: a time-of-use tariff for data mining starting December 1, 2025, with a daily average of 4 US cents/kWh until July 2026, 5 cents the following year and 6.5 cents from July 2027 to July 2028, including 15% VAT and a 0.5% regulatory fee. Accessed October 21, 2026.'},
   {name:'FSX Business',url:'https://www.fsxbusiness.com/ethiopia-sets-3-year-tariff-for-miners',note:'Same tariff, period by period: from July 8, 2026 to July 7, 2027 peak 6.3, shoulder 5.55 and off-peak 4.65 US cents/kWh. Accessed October 21, 2026.'}],
  sched:[{id:'tariff-steps',h2:'Will Ethiopia\'s data mining power price go up?',col:'Period',
    rows:[['December 2025 to July 2026, daily average',0.04],['July 2026 to July 2027, daily average (today)',0.05],['July 2027 to July 2028, daily average',0.065]],
    src:'Addis Standard (average rates, including 15% VAT and a 0.5% regulatory fee)',
    lead:'Yes, on a published schedule. Ethiopian Electric Power\'s data mining tariff averages 4 US cents/kWh until July 2026, 5 cents the following year and 6.5 cents from July 2027 to July 2028, including 15% VAT and a 0.5% regulatory fee (Addis Standard).'},
   {id:'tariff-tou',h2:'What are Ethiopia\'s peak and off-peak mining rates?',col:'Time of use, July 8, 2026 to July 7, 2027',
    rows:[['Peak',0.063],['Shoulder',0.0555],['Off-peak',0.0465]],
    src:'FSX Business (US cents/kWh per period)',
    lead:'For the current tariff year, July 8, 2026 to July 7, 2027, FSX Business lists 6.3 cents/kWh at peak, 5.55 shoulder and 4.65 off-peak. Running only off-peak or shoulder hours would cost less than the 5 cent daily average, running only at peak would cost more.'}],
  intro:'Ethiopia has a special electricity tariff just for data mining, set by the state power company. It went from a flat rate to time-of-use pricing in December 2025.',
  caveat:'This figure includes VAT. Rates are a bit lower off-peak and higher from 6 PM to 10 PM, and an availability-based adjustment changes the bill when the utility curtails. The average steps up again to 6.5 cents in July 2027.'},
 {slug:'uae',name:'United Arab Emirates (Dubai)',short:'UAE',
  prices:[{label:'DEWA industrial tariff above 10,000 kWh a month, plus fuel surcharge (November 2026, excl. VAT)',cur:'AED',amt:0.44}],
  src:[{name:'Dubai Electricity and Water Authority (DEWA), slab tariff',url:'https://www.dewa.gov.ae/en/consumer/billing/slab-tariff',note:'Industrial slab tariff AED 0.230/kWh for the first 10,000 kWh a month and AED 0.380/kWh above that, plus a fuel surcharge of AED 0.060/kWh for November 2026 (same as October); 5% VAT on top. We use 0.380 + 0.060 = AED 0.44/kWh, since any mining-size load is almost all above 10,000 kWh. First accessed October 21, 2026, rechecked November 18, 2026.'},
   {name:'Central Bank of the UAE',url:'https://www.centralbank.ae/en/',note:'The dirham is pegged at AED 3.6725 per US dollar, which we use to convert.'}],
  intro:'The UAE is one of the bigger mining countries by hashrate, much of it in Abu Dhabi. Dubai\'s utility DEWA is the one that publishes a full industrial tariff, so that is the price used here.',
  caveat:'This is Dubai\'s published tariff for regular industrial accounts. Large mining sites in the UAE, especially in Abu Dhabi, usually run on privately negotiated power deals that are not public, so treat this as the walk-in grid price, not what big miners pay.'},
 {slug:'canada-quebec',name:'Canada (Quebec)',short:'Canada (Quebec)',
  prices:[{label:'Hydro-Quebec Rate CB (crypto mining), large power, all-in at full load',cur:'CAD',amt:0.06594}],
  src:[{name:'Hydro-Quebec, Electricity Rates effective April 1, 2026, Chapter 7 (Rate CB)',url:'https://www.hydroquebec.com/data/documents-donnees/pdf/electricity-rates.pdf?v=20260224',note:'Rate CB applies to cryptographic use applied to blockchains. Large power (5,000 kW or more): $16.571 CAD per kW of billing demand per month plus 4.324 cents/kWh for authorized consumption. At full load over an average 730-hour month, the demand charge adds 2.270 cents/kWh, so about 6.594 cents CAD/kWh all-in (our arithmetic). Accessed October 21, 2026.'},
   {name:'Bank of Canada, USD/CAD daily exchange rate',url:'https://www.bankofcanada.ca/rates/exchange/daily-exchange-rates/',note:'Latest daily rate fetched at build time, used to convert CAD to USD.'}],
  seoTitle:'Hydro-Quebec Rate CB: crypto mining electricity price in Quebec',
  lead:'Hydro-Quebec\'s crypto mining rate, Rate CB, works out to about 6.594 cents CAD/kWh all-in at full load for large sites',
  desc:'Hydro-Quebec Rate CB for crypto mining: about 6.594 cents CAD/kWh all-in at full load. Which ASICs pay at that price, and mining vs H100 rent per kW.',h1:'Hydro-Quebec Rate CB: what crypto mining power costs in Quebec',
  faq:[['faq-rate-cb','What is Hydro-Quebec Rate CB?','Rate CB is the Hydro-Quebec rate for "cryptographic use applied to blockchains", in Chapter 7 of its rates effective April 1, 2026. For large power (5,000 kW or more) it is $16.571 CAD per kW of billing demand per month plus 4.324 cents/kWh for authorized consumption. At full load over a 730-hour month that is about 6.594 cents CAD/kWh all-in (our arithmetic). Power above the authorized amount is billed at 18.767 cents CAD/kWh.'],
   ['faq-new-miners','Can a new crypto miner get Rate CB in Quebec?','Rate CB only applies to power Hydro-Quebec has authorized for crypto mining, and new capacity for mining is limited, so it is mostly the price for existing allocations. Anything above the authorized amount is billed at 18.767 cents CAD/kWh, which is far too expensive to mine with.']],
  intro:'Quebec has cheap hydro and a cold climate, and Hydro-Quebec has a rate written specifically for crypto mining, called Rate CB.',
  caveat:'Rate CB only covers power Hydro-Quebec has authorized for mining; anything above that is billed at 18.767 cents CAD/kWh. New capacity for mining is limited, so this is the price for existing allocations. Smaller sites under 5,000 kW pay the medium-power version, which is higher.'},
];
const DEF=(()=>{const h=fs.readFileSync('src/index.html','utf8');const o={};for(const id of ['kw','pue','host','jth','poolfee','thprice','mup','alife','gpuw','rate','gprice','glife','util','ovh']){const m=h.match(new RegExp(`id="${id}"[^>]*value="([^"]+)"`));if(!m)throw new Error('power: no default for '+id);o[id]=parseFloat(m[1]);}return o;})();
// Same formulas as compare.js run(), Same power, Buy mode, USD. Returned per 1 kW of facility power per day.
function perKw(p,hp,d=DEF){
  const it=d.kw/d.pue,th=it*1000/d.jth,n=Math.floor(it*1000/d.gpuw+1e-9),up=Math.min(100,Math.max(0,d.mup))/100;
  const mKW=th*d.jth/1000*d.pue,gKW=n*d.gpuw*d.pue/1000;
  const m={rev:th*hp*(1-d.poolfee/100)*up,pow:mKW*24*p*up,hw:th*d.thprice/(d.alife*365),host:mKW*d.host*12/365};
  const g={rev:n*d.rate*24*(d.util/100)*(1-d.ovh/100),pow:gKW*24*p,hw:n*d.gprice/(d.glife*365),host:gKW*d.host*12/365};
  for(const x of [m,g]){x.net=x.rev-x.pow-x.hw-x.host;for(const k in x)x[k]/=d.kw;}
  return {m,g};}
const $=(n,d=2)=>(n<0?'-$':'$')+Math.abs(n).toFixed(d);
const cls=n=>n>=0?'pos':'neg';
async function boc(){const o=(await fetchJSON('https://www.bankofcanada.ca/valet/observations/FXUSDCAD/json?recent=1')).observations[0];return {rate:+o.FXUSDCAD.v,date:o.d};} // shared retry helper (fetchRetry.mjs), fails loudly after 3 tries
// CTR titles (Nov 18, 2026 pass): lead with the price people search; numbers come from the sourced prices at build time.
const rng=res=>res.map(r=>'$'+r.p.toFixed(3)).join(' to ');
const CTR={
 'paraguay':{t:(res,mon)=>`Paraguay industrial power: ${rng(res)}/kWh, ${mon}`,src:'ANDE tariff via Hashrate Index'},
 'uae':{t:(res,mon)=>`UAE (Dubai) industrial power: AED ${res[0].amt.toFixed(2)}/kWh ($${res[0].p.toFixed(3)}), ${mon}`,src:'DEWA'},
 'canada-quebec':{t:(res,mon)=>`Hydro-Quebec crypto mining rate: ${(res[0].amt*100).toFixed(2)} cents CAD/kWh, ${mon}`,src:'Hydro-Quebec Rate CB',what:'crypto mining power'},
 'ethiopia':{t:(res,mon,c)=>{const r=c.sched[0].rows;return `Ethiopia mining power: $${r[1][1].toFixed(3)}/kWh now, $${r[2][1].toFixed(3)} from July 2027`;},src:'EEP via Addis Standard',what:'data mining power'}};
export async function buildPower({hp,eurPerUsd,when,dataLine,page,day,models,mon,dshort,prev,prevPct,prevTxt}){
  // Page date from git (dates.mjs): changes when the hand-read power prices or this page's words change, not on every rebuild.
  const ed=gitDate(['power.mjs']),updated=stamp(ed),iso=ed;
  const usdcad=await boc();
  const calcUrl=p=>`/?price=${p.toFixed(4).replace(/0+$/,'').replace(/\.$/,'')}&amp;kw=${DEF.kw}`;
  const FX={EUR:1/eurPerUsd,AED:1/3.6725,CAD:1/usdcad.rate};const usdOf=x=>x.usd??x.amt*FX[x.cur];
  const fxNote=`Currency conversion: AED at the official peg of 3.6725 per USD; CAD at ${usdcad.rate} per USD, the <a href="https://www.bankofcanada.ca/rates/exchange/daily-exchange-rates/">Bank of Canada</a> daily rate for ${usdcad.date}.`;
  const assume=`Per 1 kW of facility power, using the <a href="/">mine vs AI calculator</a>'s default inputs: Antminer S21 XP efficiency (${DEF.jth} J/TH) at $${DEF.thprice}/TH, ${DEF.poolfee}% pool fee, ${DEF.alife}-year ASIC life; H100 GPUs at ${DEF.gpuw} W, $${DEF.rate}/GPU-hour, ${DEF.util}% utilization, $${DEF.gprice.toLocaleString('en-US')} per GPU over ${DEF.glife} years; PUE ${DEF.pue}. Hardware and rental figures are sourced in the <a href="/methodology/#sources-mining">methodology</a>. Worked out at ${DEF.kw} kW and divided by ${DEF.kw}, because GPUs come in whole units. No taxes or hosting fees.`;
  fs.mkdirSync('dist/power-prices',{recursive:true});
  const rows=PLACES.map(c=>({c,url:`/power-prices/${c.slug}/`,res:c.prices.map(x=>{const p=usdOf(x);return {...x,p,...perKw(p,hp)};})}));
  const plain=h=>h.replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
  for(const {c,url,res} of rows){
    const priceTxt=x=>x.cur?`${x.cur} ${x.amt.toFixed(4)}/kWh (about $${x.p.toFixed(4)})`:`$${x.p.toFixed(4)}/kWh`;
    const blocks=res.map(r=>`<h3>At ${priceTxt(r)}${res.length>1?': '+esc(r.label.split(', ').pop()):''}</h3>
<table><thead><tr><th>Per kW per day</th><th>Mining (S21 XP)</th><th>GPU rent (H100)</th></tr></thead><tbody>
<tr><td>Revenue</td><td>${$(r.m.rev)}</td><td>${$(r.g.rev)}</td></tr>
<tr><td>Power</td><td>${$(-r.m.pow)}</td><td>${$(-r.g.pow)}</td></tr>
<tr><td>Hardware (amortized)</td><td>${$(-r.m.hw)}</td><td>${$(-r.g.hw)}</td></tr>
<tr class="hl"><td><b>Net</b></td><td><b class="${cls(r.m.net)}">${$(r.m.net)}</b></td><td><b class="${cls(r.g.net)}">${$(r.g.net)}</b></td></tr></tbody></table>
<p><a class="btn" href="${calcUrl(r.p)}">Open the calculator at $${r.p.toFixed(4)}/kWh <span aria-hidden="true">→</span></a></p>`).join('\n');
    const r0=res[0],w=r0.g.net>=r0.m.net?'GPU rental':'mining';
    const title=`${c.name} industrial electricity price and what 1 kW earns`;
    const ctr=CTR[c.slug];
    const seoTitle=ctr?ctr.t(res,mon,c):(c.seoTitle||`${c.short} industrial electricity price for Bitcoin mining (2026)`);
    const okN=models.filter(o=>o.be>r0.p).length;
    let desc=ctr?`${dshort}: ${c.slug==='uae'?'UAE':c.short} ${ctr.what||'industrial power'} about ${rng(res)}/kWh (${ctr.src}). ${okN} of ${models.length} tracked ASICs cover $${r0.p.toFixed(3)} at today's hashprice.`:c.desc||`${c.name}: industrial power at ${res.map(r=>'$'+r.p.toFixed(3)).join(' to ')}/kWh (${c.src[0].name.split(',')[0]}). What 1 kW nets mining with an S21 XP at live hashprice vs renting out H100 GPUs.`;
    if(ctr&&desc.length<125)desc+=' Mining vs H100 rent per kW.';
    const inName=c.slug==='uae'?'the UAE':c.short, atLead=res.length>1?'At the low end':'At that price';
    const verdict=r=>r.m.net>=0?`mining keeps about ${$(r.m.net)} a day per kW after power and hardware`:`mining loses about ${$(-r.m.net)} a day per kW after power and hardware`;
    const cmpRows=rows.map(o=>{const r=o.res[0];return `<tr${o.c===c?' class="hl"':''}><td>${o.c===c?`<b>${o.c.short}</b>`:`<a href="${o.url}">${o.c.short}</a>`}</td><td>$${r.p.toFixed(4)}</td><td class="${cls(r.m.net)}">${$(r.m.net)}</td><td class="${cls(r.g.net)}">${$(r.g.net)}</td></tr>`;}).join('');
    const srcName=c.src[0].name.split(',')[0];
    const ok=models.filter(o=>o.be>r0.p).sort((a,b)=>b.be-a.be),bad=models.filter(o=>o.be<=r0.p);
    const asicRows=[...models].sort((a,b)=>b.be-a.be).map(o=>{const pr=o.rev-o.kwh*r0.p;return `<tr><td><a href="${o.url}">${esc(o.m.name)}</a></td><td>${o.m.jth}</td><td>$${o.be.toFixed(3)}</td><td class="${cls(pr)}">${$(pr)}</td><td>${pr>0?'Yes':'No'}</td></tr>`;}).join('');
    const asicAns=`At $${r0.p.toFixed(3)}/kWh, ${ok.length} of the ${models.length} ASIC models we track cover their power bill at today's hashprice${ok.length?`: ${ok.map(o=>o.m.name).join(', ')}`:''}.${bad.length?` ${bad.length===1?'This one does':'These do'} not: ${bad.map(o=>o.m.name).join(', ')}.`:''} Gross of pool fees and hardware cost.`;
    // Optional extra sections from sourced tariff data: a demand + energy tariff spread over load factor (Paraguay), or a dated price schedule (Ethiopia).
    const xpm=models.find(o=>o.m.slug==='antminer-s21-xp'),s19m=models.find(o=>o.m.slug==='antminer-s19-xp');
    const ptab=(col,list)=>`<table><thead><tr><th>${esc(col)}</th><th>$/kWh</th><th>${esc(xpm.m.name)} profit / day</th><th>${esc(s19m.m.name)} profit / day</th></tr></thead><tbody>${list.map(([l,u])=>`<tr><td>${esc(l)}</td><td>$${u.toFixed(4)}</td>${[xpm,s19m].map(o=>{const pr=o.rev-o.kwh*u;return `<td class="${cls(pr)}">${$(pr)}</td>`;}).join('')}</tr>`).join('')}</tbody></table>`;
    const xtra=[],xfaq=[];
    if(c.tariff){const T=c.tariff,allin=lf=>T.energy+T.demand/(T.hours*lf),lf5=T.demand/(T.hours*(0.05-T.energy));
     const lead=`ANDE's intensive industrial tariff (GCIE, 220 kV) is $${T.demand}/kW of demand per month plus $${T.energy}/kWh of energy. Spread over ${T.hours} hours, the demand charge adds ${(T.demand/T.hours*100).toFixed(3)} cents/kWh at full load and more as your load factor drops, so the all-in price is about $${allin(1).toFixed(4)}/kWh at 100% load and about $${allin(0.5).toFixed(4)}/kWh at 50% (our arithmetic). A 5 cent all-in price matches a load factor of roughly ${Math.round(lf5*100)}%.`;
     xtra.push(`<h2 id="tariff">How does ANDE's tariff turn into an all-in price per kWh?</h2>\n<p><b>${esc(lead)}</b></p>\n${ptab('Load factor',[1,0.9,0.8,0.7,0.6,0.5].map(lf=>[Math.round(lf*100)+'% of contracted demand used',allin(lf)]))}\n<p class="note">Tariff figures from ${esc(c.src[0].name)}. Load factor = kWh used ÷ (contracted kW × ${T.hours} hours); the ${T.hours}-hour month is our assumption. All-in = energy charge + demand charge ÷ (${T.hours} × load factor). Profit is one machine gross of pool fee and hardware cost, at the hashprice in the note above. A miner that runs flat out is near the top row; one that curtails hours pays the demand charge on fewer kWh.</p>`);
     xfaq.push(['faq-tariff',`How does Paraguay's industrial tariff become a price per kWh?`,lead]);}
    for(const t of c.sched||[]){
     const cov=o=>{const bad=t.rows.find(([,u])=>o.rev-o.kwh*u<=0);return bad?`stops covering its power bill at the ${bad[0].split(',')[0]} rate ($${bad[1].toFixed(4)}/kWh)`:`covers its power bill at every rate in this table`;};
     const ans=`${t.lead} At today's hashprice an ${xpm.m.name} breaks even at about $${xpm.be.toFixed(3)}/kWh and an ${s19m.m.name} at about $${s19m.be.toFixed(3)}/kWh before pool fee, so the ${xpm.m.name} ${cov(xpm)} and the ${s19m.m.name} ${cov(s19m)}.`;
     xtra.push(`<h2 id="${t.id}">${esc(t.h2)}</h2>\n<p><b>${esc(ans)}</b></p>\n${ptab(t.col,t.rows)}\n<p class="note">Rates from ${esc(t.src)}; full notes in the sources below. Profit is one machine at spec, 24 hours a day, gross of pool fee and hardware cost, at the hashprice in the note above.</p>`);
     xfaq.push([`faq-${t.id}`,t.h2,ans]);}
    // FAQ answers: plain text from the sourced price above and the calculator math on this page. Same text in the page and in FAQPage JSON-LD.
    const faq=[
     ['faq-price',`What is the industrial electricity price in ${inName}?`,`${res.map(r=>`${r.label}: ${plain(priceTxt(r))}`).join('. ')}. Source: ${srcName}. ${plain(c.caveat)}`],
     ['faq-mining',`Is ${c.slug==='uae'?'UAE':c.short} power cheap enough for Bitcoin mining?`,`At ${plain(priceTxt(r0))}, ${verdict(r0)}, using an Antminer S21 XP at today's hashprice of ${$(hp,4)} per TH/s per day and the calculator's default hardware cost and pool fee.`],
     ['faq-asics',`Which ASIC miners are profitable in ${inName}?`,asicAns],
     ...(c.faq||[]),...xfaq,
     ['faq-gpu',`Does renting out GPUs beat Bitcoin mining in ${inName}?`,`At ${plain(priceTxt(r0))}, renting out H100 GPUs nets about ${$(r0.g.net)} a day per kW vs ${$(r0.m.net)} for mining, so ${w} comes out ahead on these assumptions. GPU rental needs data-center grade power, cooling and customers, so it is not open to every site.`]];
    const body=`<article class="prose post"><p class="eyebrow"><a href="/power-prices/">Power prices</a> · ${updated}</p><h1>${esc(c.h1||`${c.name}: industrial power price and what 1 kW earns`)}</h1>
<p class="lead"><b>Short answer (${dshort}):</b> ${c.lead?esc(c.lead)+', or':`industrial power in ${esc(inName)} runs`} about <b>${res.map(r=>'$'+r.p.toFixed(3)).join(' to ')}/kWh</b> (<a href="${c.src[0].url}">${esc(srcName)}</a>). ${atLead} ${verdict(r0)}, vs <b>${$(r0.g.net)}</b> a day renting out H100 GPUs, so ${w} comes out ahead. At today's hashprice of ${$(hp,4)} per TH/s per day${prev?`, after ${prevTxt},`:','} an ${esc(xpm.m.name)} breaks even at about <b>$${xpm.be.toFixed(3)}/kWh</b> and an ${esc(s19m.m.name)} at about <b>$${s19m.be.toFixed(3)}/kWh</b>, before pool fee.</p>
<p>${esc(c.intro)}</p>
<h2 id="price">What is the industrial electricity price in ${esc(inName)}?</h2><ul>${res.map(r=>`<li><b>${esc(r.label)}:</b> ${priceTxt(r)}</li>`).join('')}</ul>
<p>${c.caveat}</p>
${xtra.join('\n')}
<h2 id="per-kw">What does 1 kW earn in ${esc(inName)}, mining vs renting GPUs?</h2>
<p>At the first price above, ${w} nets more per kW: <b>${$(r0.m.net)}</b> a day mining vs <b>${$(r0.g.net)}</b> renting GPUs, after power and hardware.</p>
${blocks}
<p class="note">${assume} ${dataLine}${res.some(r=>r.cur)?' '+fxNote:''}</p>
<h2 id="asic-models">Which ASIC miners make money in ${esc(inName)}?</h2>
<p><b>${esc(asicAns)}</b></p>
<table><thead><tr><th>Model</th><th>J/TH</th><th>Break-even $/kWh</th><th>Profit / day at $${r0.p.toFixed(3)}</th><th>Covers power?</th></tr></thead><tbody>${asicRows}</tbody></table>
<p class="note">One machine, 24 hours a day at spec, at the hashprice in the note above. Specs from each manufacturer, linked on each <a href="/asic/">model page</a>. Plug in your own pool fee in the <a href="/mining-calculator/">ASIC miner profitability calculator</a>.</p>
<h2 id="compare">How does ${esc(inName)} compare with other mining places?</h2>
<table><thead><tr><th>Place</th><th>Industrial $/kWh</th><th>Mining net / kW / day</th><th>GPU net / kW / day</th></tr></thead><tbody>${cmpRows}</tbody></table>
<p class="note">Same assumptions for every place. Where a source gives a range, the low end is shown here.</p>
<h2 id="faq">FAQ</h2>
${faq.map(([id,q,a])=>`<h3 id="${id}">${esc(q)}</h3>\n<p>${esc(a)}</p>`).join('\n')}
<h2 id="sources">Sources</h2><ul>${c.src.map(s=>`<li><a href="${s.url}">${esc(s.name)}</a>: ${esc(s.note)}</li>`).join('')}</ul>
<p>Other places: ${PLACES.filter(o=>o!==c).map(o=>`<a href="/power-prices/${o.slug}/">${o.short}</a>`).join(' · ')}, or see <a href="/power-prices/">all power prices</a>. Per-model numbers are on the <a href="/asic/">ASIC pages</a>, and GPU rent per kW is on the <a href="/gpu/h100/">H100</a> and <a href="/gpu/rtx-4090/">RTX 4090</a> pages. What big miners get for leasing their sites to AI instead: <a href="/blog/bitcoin-miners-pivot-to-ai-hosting-deals-and-why/">the AI hosting deals, per kW</a>.</p>
<!--signup--></article>`;
    const ld={"@context":"https://schema.org","@graph":[{"@type":"WebPage","name":title,"description":desc,"url":SITE+url,"dateModified":iso,"breadcrumb":{"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Power prices","item":SITE+'/power-prices/'},{"@type":"ListItem","position":2,"name":c.name,"item":SITE+url}]}},
     {"@type":"FAQPage","mainEntity":faq.map(([,q,a])=>({"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}}))}]};
    fs.mkdirSync('dist'+url,{recursive:true});fs.writeFileSync('dist'+url+'index.html',page({title:ctr?seoTitle:`${seoTitle} | joulemath`,desc,url,ld,body}));
  }
  const flat=rows.flatMap(({c,url,res})=>res.map(r=>({c,url,r}))).sort((a,b)=>a.r.p-b.r.p),cheap=flat[0],dear=flat[flat.length-1];
  const xp=models.find(o=>o.m.slug==='antminer-s21-xp'),s19=models.find(o=>o.m.slug==='antminer-s19-xp');
  const placeList=rows.map(({c,res})=>`${c.short} $${res[0].p.toFixed(3)}`).join(', ');
  const hubFaq=[['faq-cheapest','Which country has the cheapest electricity for Bitcoin mining?',`Of the places we track with a public industrial price, ${cheap.c.short} is cheapest at about $${cheap.r.p.toFixed(3)}/kWh (${cheap.r.label}, ${cheap.c.src[0].name.split(',')[0]}). ${dear.c.slug==='uae'?'The UAE':dear.c.short} is the most expensive at about $${dear.r.p.toFixed(3)}/kWh. All of them: ${placeList}.`],
   ['faq-what-price','What electricity price do you need to mine Bitcoin profitably?',`At the hashprice on ${day} (${$(hp,4)} per TH/s per day), an ${xp.m.name} covers its power bill below about $${xp.be.toFixed(3)}/kWh and an older ${s19.m.name} below about $${s19.be.toFixed(3)}/kWh. That is before pool fees and the price of the machine.`],
   ['faq-avg','What do big miners actually pay for power?','Usually less than the published industrial average. Large sites sign their own contracts, sell flexibility back to the grid or own their power. The prices here are public tariffs and averages, so treat them as the walk-in price, not the best deal in each place.'],
   ['faq-gpu-power','Does cheap power matter for renting out GPUs too?','Less. Power is a small share of what an H100 earns per kW, so GPU rent per kW changes far less with the power price than mining does. What GPUs need more is data-center grade cooling, uptime and customers.']];
  const body=`<div class="prose post"><p class="eyebrow">Power prices · ${updated}</p><h1>Industrial electricity prices for Bitcoin mining, by country</h1>
<p class="lead"><b>Short answer (${dshort}):</b> of the mining places we track, ${esc(cheap.c.slug==='uae'?'the UAE':cheap.c.short)} has the cheapest public industrial power at about <b>$${cheap.r.p.toFixed(3)}/kWh</b> and ${esc(dear.c.slug==='uae'?'the UAE':dear.c.short)} the most expensive at about <b>$${dear.r.p.toFixed(3)}/kWh</b>. At today's hashprice of ${$(hp,4)} per TH/s per day${prev?`, after ${prevTxt},`:','} an ${esc(xp.m.name)} needs power under about <b>$${xp.be.toFixed(3)}/kWh</b> to cover its bill, and an ${esc(s19.m.name)} under about <b>$${s19.be.toFixed(3)}/kWh</b>. Every price below links its source.</p>
<h2 id="prices">What does industrial power cost in each mining country?</h2>
<p>Industrial electricity prices from public sources, and what 1 kW nets mining vs renting GPUs at each one.</p>
<table><thead><tr><th>Place</th><th>Industrial $/kWh</th><th>Mining net / kW / day</th><th>GPU net / kW / day</th><th>Source</th></tr></thead><tbody>${rows.flatMap(({c,url,res})=>res.map((r,i)=>`<tr><td>${i?'':`<a href="${url}">${c.name}</a>`}</td><td>$${r.p.toFixed(4)}${res.length>1?` (${i?'high':'low'})`:''}</td><td class="${cls(r.m.net)}">${$(r.m.net)}</td><td class="${cls(r.g.net)}">${$(r.g.net)}</td><td>${i?'':`<a href="${c.src[0].url}">${esc(c.src[0].name.split(',')[0])}</a>`}</td></tr>`)).join('')}</tbody></table>
<p class="note">${assume} ${dataLine} ${fxNote} Price dates and full sources are on each page.</p>
<h2 id="break-even">Which places are cheap enough to mine Bitcoin?</h2>
<table><thead><tr><th>Place</th><th>$/kWh</th>${[xp,s19].map(o=>`<th>${esc(o.m.name)} profit / day</th>`).join('')}</tr></thead><tbody>${flat.map(({c,url,r})=>`<tr><td><a href="${url}">${esc(c.short)}</a></td><td>$${r.p.toFixed(3)}</td>${[xp,s19].map(o=>{const pr=o.rev-o.kwh*r.p;return `<td class="${cls(pr)}">${$(pr)}</td>`;}).join('')}</tr>`).join('')}</tbody></table>
<p class="note">One machine, gross of pool fee and hardware cost, at the hashprice above. Specs on the <a href="${xp.url}">${esc(xp.m.name)}</a> and <a href="${s19.url}">${esc(s19.m.name)}</a> pages.</p>
<p>Got your own power price? Put it in the <a href="/">mine vs AI calculator</a> or the <a href="/mining-calculator/">ASIC miner profitability calculator</a>. GPU rent per kW is on the <a href="/gpu/">GPU rental prices</a> page, and the formulas are in the <a href="/methodology/">methodology</a>. Does your price pay? <a href="/guides/is-bitcoin-mining-profitable-2026/">Is Bitcoin mining profitable in 2026?</a> has the break-even power price for every machine.</p>
<h2 id="faq">FAQ</h2>
${hubFaq.map(([id,q,a])=>`<h3 id="${id}">${esc(q)}</h3>\n<p>${esc(a)}</p>`).join('\n')}<!--signup--></div>`;
  const hubLd={"@context":"https://schema.org","@graph":[{"@type":"CollectionPage","name":"Industrial electricity prices for Bitcoin mining by country","url":SITE+'/power-prices/',"dateModified":iso,"breadcrumb":{"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":SITE+'/'},{"@type":"ListItem","position":2,"name":"Power prices","item":SITE+'/power-prices/'}]}},
   {"@type":"FAQPage","mainEntity":hubFaq.map(([,q,a])=>({"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}}))}]};
  fs.writeFileSync('dist/power-prices/index.html',page({title:`Bitcoin mining electricity cost by country ($/kWh), ${mon}`,desc:`${dshort}: sourced industrial power for mining runs from $${cheap.r.p.toFixed(3)}/kWh (${cheap.c.short}) to $${dear.r.p.toFixed(3)} (${dear.c.short}). S21 XP breaks even near $${xp.be.toFixed(3)}/kWh.`,url:'/power-prices/',ld:hubLd,body}));
  console.log('power: pages',PLACES.length);
  // Resolved USD prices per place, reused by /cost-to-mine-1-btc/ (costBtc.mjs).
  return {places:rows.map(({c,url,res})=>({c,url,res:res.map(r=>({label:r.label,p:r.p,cur:r.cur,amt:r.amt}))})),usdcad};
}
