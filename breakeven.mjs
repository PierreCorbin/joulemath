// Bitcoin miner break-even power price: dist/bitcoin-miner-break-even-power-price/index.html.
// Network numbers come from the same build-time mempool.space fetch as the ASIC pages (asic.mjs), so they refresh on every rebuild.
// 30-day-ago break-even uses the daily hashprice series computed in hashprice.mjs from mempool.space historical difficulty, rewards and price.
// Specs: models already on the site come from MODELS (each with its manufacturer link). The newer machines below are copied from
// manufacturer pages on the dates given; anything we could not read on a manufacturer page is left out (the air-cooled S23 for now).
// Our arithmetic is labeled as such. Electricity only, 2% pool fee, same costBtc() math as /cost-to-mine-1-btc/.
import fs from 'fs';
import {gitDate,stamp} from './dates.mjs';
const SITE='https://joulemath.com';
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const k0=n=>(n<0?'-$':'$')+Math.abs(Math.round(n)).toLocaleString('en-US');
const d2=n=>(n<0?'-$':'$')+Math.abs(n).toFixed(2);
const dayTxt=t=>new Date(t*1000).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
const FEE=0.02, PRICES=[0.04,0.05,0.06];
const OLD=['antminer-s21-xp','whatsminer-m70s','antminer-s21-pro','antminer-s21','whatsminer-m63s','whatsminer-m60s','whatsminer-m66s','antminer-s19-xp','antminer-s19k-pro','antminer-s19j-pro'];
// Read on the manufacturer pages linked below. Bitmain gives the S23 XP Hyd. as 600T at 8.9 J/T (WDMS Global 2026) and the S23 Hyd.
// as "up to 580T" at "as low as 9.5 J/T" (WDMS 2025); watts = TH/s x J/TH (our math), as with the MicroBT shop listings.
// Bitdeer lists TH/s, W and J/TH on each shop page.
const READ='December 8, 2026';
export const NEW=[
 {slug:'antminer-s23-xp-hyd',name:'Antminer S23 XP Hyd.',th:600,jth:8.9,w:5340,cool:'hydro',derivedW:true,read:'December 18, 2026',
  src:'Bitmain, WDMS Global 2026 launch news',url:'https://www.bitmain.com/news-detail/wdms-global-2026-successfully-held-in-hong-kong-463',srcDate:'September 5, 2026'},
 {slug:'antminer-s23-hyd',name:'Antminer S23 Hyd.',th:580,jth:9.5,w:5510,cool:'hydro',derivedW:true,
  src:'Bitmain, WDMS 2025 launch news',url:'https://www.bitmain.com/news-detail/wdms-2025-successfully-held-in-las-vegas-396',srcDate:'May 29, 2025'},
 {slug:'sealminer-a3-pro-hydro',name:'SealMiner A3 Pro Hydro',th:660,jth:12.5,w:8250,cool:'hydro',
  src:'Bitdeer shop',url:'https://www.bitdeer.com/shop/product/P260225000004'},
 {slug:'sealminer-a3-pro-air',name:'SealMiner A3 Pro Air',th:290,jth:12.5,w:3625,cool:'air',
  src:'Bitdeer shop',url:'https://www.bitdeer.com/shop/product/P250619000003'}];
const BD_PR='https://www.bitdeer.com/news-room/bitdeer-launches-sealminer-a3-series-delivering-breakthrough-efficiency-and-performance-in-bitcoin-mining';
const MP='https://mempool.space/docs/api/rest';
// Break-even $/kWh for a machine at a given hashprice in $/TH/s/day (electricity only, 2% pool fee).
export const breakEvenAt=(th,w,hpTH)=>th*hpTH*(1-FEE)/(w/1000*24);
// The machines on this page with their specs and today's break-even, best first. Also used by /hashprice/ (hashprice.mjs).
export function beModels(a,hp30TH=null){
  const btc=a.btc;
  const old=OLD.map(s=>{const o=a.models.find(x=>x.m.slug===s);if(!o)throw new Error('breakeven: no model '+s);
   return {name:o.m.name,th:o.m.th,w:o.m.w,jth:o.m.jth,link:o.url,src:o.m.src,url:o.m.url,read:o.m.specsAccessed||o.m.accessed||'October 21, 2026',cool:o.m.cool||'air'};});
  const fresh=NEW.map(m=>({read:READ,...m,link:''}));
  return [...fresh,...old].map(m=>{const rev=m.th*a.hp,net=rev*(1-FEE),kwh=m.w/1000*24,be=net/kwh,be30=hp30TH!=null?breakEvenAt(m.th,m.w,hp30TH):null;
   return {...m,rev,net,kwh,be,be30,profit:p=>net-kwh*p,shut:p=>btc*p/be};}).sort((x,y)=>y.be-x.be||y.th-x.th);
}
export function buildBreakeven(a,hpHist={}){
  const url='/bitcoin-miner-break-even-power-price/';
  const btc=a.btc,btcTxt='$'+btc.toLocaleString('en-US'),hpPH=a.hp*1000;
  const d30=hpHist&&hpHist.d30?hpHist.d30:null;
  const hp30TH=d30?d30.hp/1000:null;
  const ch30=d30?(hpPH/d30.hp-1)*100:null;
  const ms=beModels(a,hp30TH);
  const ed=gitDate(['breakeven.mjs']);
  const an=n=>/^[AEIOU]/.test(n)?'an':'a';
  const nm=m=>m.link?`<a href="${m.link}">${esc(m.name)}</a>`:esc(m.name);
  const g=s=>ms.find(m=>m.name===s);
  const top=ms[0],s23=g('Antminer S23 Hyd.'),xp=g('Antminer S21 XP'),m60=g('WhatsMiner M60S'),s19=g('Antminer S19 XP'),s19k=g('Antminer S19k Pro'),bot=ms[ms.length-1];
  const at5=ms.filter(m=>m.be>0.05),lose5=ms.filter(m=>m.be<=0.05),at4=ms.filter(m=>m.be>0.04);
  const list=arr=>arr.length<2?arr.map(m=>m.name).join(''):arr.slice(0,-1).map(m=>m.name).join(', ')+' and '+arr[arr.length-1].name;
  const btcK='$'+(Math.round(btc/1000)).toLocaleString('en-US')+',000';
  const net='mempool.space data, our math, 2% pool fee';
  const dir30=ch30>=0?'up':'down';
  const agoNote=d30?` Every machine's break-even is ${dir30} ${Math.abs(ch30).toFixed(1)}% vs 30 days ago (${dayTxt(d30.t)}, when the ${xp.name} broke even at $${xp.be30.toFixed(3)}/kWh).`:'';
  const lead=`On ${a.day}, the ${top.name} breaks even at about $${top.be.toFixed(3)}/kWh, the ${xp.name} at $${xp.be.toFixed(3)} and the ${bot.name} at $${bot.be.toFixed(3)}, with BTC at ${btcTxt} and hashprice at $${hpPH.toFixed(2)} per PH/s per day (${net}). At $0.05/kWh, ${at5.length} of the ${ms.length} machines below still cover their power bill.${agoNote}`;
  // 1. Main table.
  const ansTable=`Anywhere from about $${bot.be.toFixed(3)}/kWh (${bot.name}) to about $${top.be.toFixed(3)}/kWh (${top.name}) today${d30?`, ${dir30} ${Math.abs(ch30).toFixed(1)}% vs ${dayTxt(d30.t)}`:''}. Pay less than that and the machine makes money on power; pay more and it loses money every day it runs.`;
  const cell=v=>`<td${v<btc?'':' class="neg"'}>${k0(v)}</td>`;
  const tMain=`<table><thead><tr><th>Machine</th><th>TH/s</th><th>W</th><th>J/TH</th><th>Break-even $/kWh</th>${d30?`<th>30 days ago (${esc(dayTxt(d30.t))})</th>`:''}<th>Profit / day at $0.05</th>${PRICES.map(p=>`<th>Shutdown BTC at $${p.toFixed(2)}</th>`).join('')}</tr></thead><tbody>${ms.map(m=>`<tr><td>${nm(m)}</td><td>${m.th}</td><td>${m.w.toLocaleString('en-US')}</td><td>${m.jth}</td><td><b>$${m.be.toFixed(3)}</b></td>${d30?`<td>$${m.be30.toFixed(3)}</td>`:''}<td${m.profit(0.05)<0?' class="neg"':''}>${d2(m.profit(0.05))}</td>${PRICES.map(p=>cell(m.shut(p))).join('')}</tr>`).join('')}</tbody></table>
<p>Break-even power price moves 1-for-1 with <a href="/hashprice/">Bitcoin hashprice today</a>: see the live 30 and 90 day hashprice trend and the hashprice each miner needs at $0.04, $0.05 and $0.06/kWh.</p>
<p class="note">Our math at the network numbers below, 2% pool fee, electricity only, 24 hours a day at spec.${d30?` 30-days-ago column: ${dayTxt(d30.t)} daily hashprice $${d30.hp.toFixed(2)}/PH/s/day (BTC ${k0(d30.usd)}, difficulty ${(d30.diff/1e12).toFixed(2)} T, avg reward ${d30.reward.toFixed(3)} BTC), computed from <a href="${MP}#get-difficulty-adjustment">mempool.space historical difficulty, rewards and price APIs</a> (our math).`:''} Shutdown BTC = the BTC price where that machine's power bill eats all its revenue. Red = above today's ${btcTxt}, so the machine is losing money at that power price. The <a href="/asic/">ASIC page</a> shows break-even before pool fee, so it reads about 2% higher.</p>
<p class="note">Specs: ${ms.map(m=>`<a href="${m.url}">${esc(m.name)}</a> (${esc(m.src)}${m.srcDate?`, ${m.srcDate}`:''}, read ${m.read})`).join('; ')}. S23 XP Hyd. watts = 600 TH/s × 8.9 J/TH and S23 Hyd. watts = 580 TH/s × 9.5 J/TH (our math; Bitmain publishes hashrate and J/T in each launch release). The A3 Pro Air page says "Stay tuned" (not on sale yet). SealMiner specs match Bitdeer's <a href="${BD_PR}">A3 launch release</a> (September 16, 2025). The air-cooled Antminer S23 is left out: we could not read its spec on a Bitmain page, and resellers list two different versions.</p>`;
  // 2. Shutdown price.
  const ansShut=`It's the BTC price where a machine's power bill equals what it mines, so below it you lose money just by keeping it on. Today it's about ${k0(xp.shut(0.05))} for ${an(xp.name)} ${xp.name} at $0.05/kWh and about ${k0(s19.shut(0.05))} for ${an(s19.name)} ${s19.name}, against BTC at ${btcTxt}.`;
  // 3. 5 cents.
  const ans5=at5.length?`${at5.length} of ${ms.length}: the ${list(at5)}. ${lose5.length?`The ${list(lose5)} ${lose5.length>1?'lose':'loses'} money on power at $0.05/kWh today.`:''}`:`None of the ${ms.length} machines here covers its power bill at $0.05/kWh today.`;
  // 4. Turn off at ~BTC now.
  const ansOff=`At ${btcTxt}, any machine whose break-even is below what you pay for power. ${lose5.length?`At $0.05/kWh that's the ${list(lose5)}.`:'At $0.05/kWh none of these machines.'} At $0.04/kWh ${ms.length-at4.length?`it's the ${list(ms.filter(m=>m.be<=0.04))}`:'every machine here still pays its power bill'}. Old machines with no debt can still be worth idling instead of selling, since a BTC rally or a difficulty drop can bring them back.`;
  // 5. Formula, worked on the S21 XP.
  const btcTh=86400e12/(a.D*2**32)*a.reward;
  const ansF=`Break-even $/kWh = revenue per day after pool fee ÷ kWh per day. Revenue = TH/s × hashprice. kWh per day = watts × 24 ÷ 1,000. Shutdown BTC price = today's BTC price × your power price ÷ break-even power price.`;
  const tF=`<table><thead><tr><th>Step (${esc(xp.name)})</th><th>Math</th><th>Result</th></tr></thead><tbody>
<tr><td>Hashprice</td><td>86,400 × 10<sup>12</sup> ÷ (${(a.D/1e12).toFixed(2)} T × 2<sup>32</sup>) × ${a.reward.toFixed(4)} BTC × ${btcTxt}</td><td>$${a.hp.toFixed(4)} per TH/s per day</td></tr>
<tr><td>Revenue after 2% fee</td><td>${xp.th} TH/s × $${a.hp.toFixed(4)} × 0.98</td><td>${d2(xp.net)} a day</td></tr>
<tr><td>Power used</td><td>${xp.w.toLocaleString('en-US')} W × 24 ÷ 1,000</td><td>${xp.kwh.toFixed(2)} kWh a day</td></tr>
<tr class="hl"><td><b>Break-even power price</b></td><td>${d2(xp.net)} ÷ ${xp.kwh.toFixed(2)}</td><td><b>$${xp.be.toFixed(3)}/kWh</b></td></tr>
<tr><td>Shutdown BTC at $0.05</td><td>${btcTxt} × 0.05 ÷ ${xp.be.toFixed(4)}</td><td>${k0(xp.shut(0.05))}</td></tr></tbody></table>
<p class="note">${a.dataLine} Sats per TH/s per day: ${(btcTh*1e8).toFixed(1)}.</p>`;
  // 6. Retarget.
  const adj=a.adj;
  const ansAdj=adj?`It moves every break-even by about the same percent the other way. mempool.space estimates the next adjustment at ${adj.pct>0?'+':''}${adj.pct.toFixed(2)}% around ${adj.dateTxt} (block ${adj.height.toLocaleString('en-US')}, read ${a.day}). If BTC and fees hold, the ${top.name} would go from $${top.be.toFixed(3)} to about $${(top.be/(1+adj.pct/100)).toFixed(3)}/kWh, the ${xp.name} from $${xp.be.toFixed(3)} to about $${(xp.be/(1+adj.pct/100)).toFixed(3)}/kWh and the ${s19.name} from $${s19.be.toFixed(3)} to about $${(s19.be/(1+adj.pct/100)).toFixed(3)}/kWh (our math). The estimate shifts until the block is mined.`:'';
  // FAQ (short typed questions, answers from the same numbers).
  const faqs=[
   ['faq-s21xp',`What is the break-even electricity price for an S21 XP today?`,`About $${xp.be.toFixed(3)}/kWh on ${a.day}, after a 2% pool fee${d30?` (${dir30} from $${xp.be30.toFixed(3)}/kWh 30 days ago on ${dayTxt(d30.t)})`:''}. At $0.05/kWh it makes about ${d2(xp.profit(0.05))} a day on power before hardware cost.`],
   ['faq-s19xp',`Is the S19 XP still profitable?`,`Only on cheap power. It breaks even at about $${s19.be.toFixed(3)}/kWh today, so at $0.05/kWh it ${s19.profit(0.05)<0?`loses about ${d2(-s19.profit(0.05))}`:`makes about ${d2(s19.profit(0.05))}`} a day. Its shutdown BTC price at $0.05 is about ${k0(s19.shut(0.05))}.`],
   ['faq-s23',`Are S23 Hydro miners profitable right now?`,`On paper, yes. At Bitmain's 8.9 J/TH spec the S23 XP Hyd. breaks even at about $${top.be.toFixed(3)}/kWh (${d2(top.profit(0.05))}/day at $0.05), and the 9.5 J/TH S23 Hyd. breaks even at about $${s23.be.toFixed(3)}/kWh (${d2(s23.profit(0.05))}/day at $0.05). Both need a water loop and three-phase power, which aren't in those numbers.`],
   ['faq-m60s',`What is the break-even power price for a WhatsMiner M60S?`,`About $${m60.be.toFixed(3)}/kWh on ${a.day} at 18.5 J/TH (after a 2% pool fee). At $0.05/kWh it ${m60.profit(0.05)<0?`loses about ${d2(-m60.profit(0.05))}`:`makes about ${d2(m60.profit(0.05))}`} a day on power, with a shutdown BTC price of about ${k0(m60.shut(0.05))}.`],
   ['faq-need',`What power price do I need to mine Bitcoin at a profit?`,`Below your machine's break-even. Today that's under about $${top.be.toFixed(3)}/kWh for the most efficient machine here (${top.name}) and under about $${s19k.be.toFixed(3)}/kWh for an S19k Pro.`]];
  const qa=[['break-even-table','What power price does each Bitcoin miner need to break even?',ansTable,tMain],
   ['shutdown-price','What is a miner shutdown price?',ansShut,''],
   ['five-cents','Which ASICs still break even at 5 cents per kWh?',ans5,''],
   ['turn-off',`If BTC stays near ${btcK}, which miners should I turn off?`,ansOff,''],
   ['formula','How do you work out the break-even power price?',ansF,tF],
   ...(adj?[['retarget','What will the next difficulty adjustment do to break-even?',ansAdj,'']]:[])];
  const title=`Bitcoin miner break-even power price (${a.dshort}), by ASIC`;
  const desc=`${a.dshort}: break-even $/kWh today vs 30 days ago and shutdown BTC at $0.04 to $0.06 for ${ms.length} ASICs (S23 XP Hyd., S23 Hyd., S21 XP, M60S, S19 XP). BTC ${btcTxt}.`;
  const body=`<article class="prose post"><p class="eyebrow"><a href="/asic/">Bitcoin mining</a> · ${stamp(ed)} · numbers recomputed ${esc(a.when)}</p><h1>Bitcoin miner break-even power price (${esc(a.mon)})</h1>
<p class="lead"><b>Short answer (${esc(a.dshort)}):</b> ${esc(lead)}</p>
${qa.map(([id,q,ans,extra])=>`<h2 id="${id}">${esc(q)}</h2>\n<p><b>${esc(ans)}</b></p>\n${extra}`).join('\n')}
<h2 id="faq">FAQ</h2>
${faqs.map(([id,q,ans])=>`<h3 id="${id}">${esc(q)}</h3>\n<p>${esc(ans)}</p>`).join('\n')}
<p>Your own power price and pool fee: <a href="/mining-calculator/">ASIC miner profitability calculator</a>. Every model's profit, payback and used price: <a href="/asic/">ASIC profitability</a>, plus the <a href="/asic/antminer-s21/">S21</a>, <a href="/asic/antminer-s19k-pro/">S19k Pro</a>, <a href="/asic/antminer-s19j-pro/">S19j Pro</a>, <a href="/asic/whatsminer-m70s/">M70S</a>, <a href="/asic/whatsminer-m60s/">M60S</a>, <a href="/asic/whatsminer-m63s/">M63S</a> and <a href="/asic/whatsminer-m66s/">M66S</a> pages. Power cost per coin: <a href="/cost-to-mine-1-btc/">cost to mine 1 BTC</a>. Live hashprice and 30/90 day trend: <a href="/hashprice/">Bitcoin hashprice today</a>. Formulas: <a href="/methodology/">methodology</a>.</p>
<p class="note">Network numbers are recomputed every time the site rebuilds (last: ${esc(a.when)}). Page text and hand-read specs last changed on the date at the top. Nothing here is financial advice.</p>
</article>`;
  const plain=t=>t.replace(/<[^>]+>/g,'');
  const all=[...qa.map(([,q,ans])=>[q,ans]),...faqs.map(([,q,ans])=>[q,ans])];
  const ld={"@context":"https://schema.org","@graph":[
   {"@type":"TechArticle","headline":`Bitcoin miner break-even power price (${a.dshort})`,"description":desc,"url":SITE+url,"datePublished":'2026-12-08',"dateModified":ed,"author":{"@type":"Organization","name":"joulemath","url":SITE+'/'},"publisher":{"@type":"Organization","name":"joulemath","url":SITE+'/'},"about":["Bitcoin mining break-even electricity price","ASIC shutdown price","Hashprice"]},
   {"@type":"Dataset","name":"Bitcoin miner break-even electricity price by ASIC","description":`Daily break-even power price ($/kWh), 30-day comparison and shutdown BTC price at $0.04, $0.05 and $0.06/kWh for ${ms.length} Bitcoin ASIC miners (2% pool fee, electricity only).`,"url":SITE+url,"datePublished":'2026-12-08',"dateModified":ed,"creator":{"@type":"Organization","name":"joulemath","url":SITE+'/'},"variableMeasured":["Break-even electricity price ($/kWh)","Shutdown BTC price (USD)","Daily power profit at $0.05/kWh (USD)"]},
   {"@type":"BreadcrumbList","name":"Home / ASIC profitability / Break-even power price","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":SITE+'/'},{"@type":"ListItem","position":2,"name":"ASIC profitability","item":SITE+'/asic/'},{"@type":"ListItem","position":3,"name":"Break-even power price","item":SITE+url}]},
   {"@type":"FAQPage","mainEntity":all.map(([q,ans])=>({"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":plain(ans)}}))}]};
  fs.mkdirSync('dist'+url,{recursive:true});
  fs.writeFileSync('dist'+url+'index.html',a.page({title:`${title} | joulemath`,desc,url,ld,body}).replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script><\/head>/,(m,j)=>`<script type="application/ld+json">${j.replace(/</g,'\\u003c')}</script></head>`));
  console.log('breakeven: page',url,'title',title.length,'desc',desc.length,'models',ms.length,d30?`d30 ${dayTxt(d30.t)} $${d30.hp.toFixed(2)}`:'no d30',ms.slice(0,3).map(m=>`${m.name} $${m.be.toFixed(3)}`).join(', '));
  return url;
}
