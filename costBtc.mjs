// Cost to mine 1 BTC: dist/cost-to-mine-1-btc/index.html.
// Every network number comes from the same build-time mempool.space fetch as the ASIC pages (asic.mjs), specs from MODELS,
// place power prices from power.mjs (sourced and dated there). Public-miner costs are copied from the linked reports on the dates given.
// Our arithmetic is labeled as such. Electricity only, 2% pool fee, same costBtc() as the ASIC model pages.
import fs from 'fs';
import {gitDate,fmtDay} from './dates.mjs';
import {NEW} from './breakeven.mjs';
const SITE='https://joulemath.com';
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const k0=n=>(n<0?'-$':'$')+Math.abs(Math.round(n)).toLocaleString('en-US');
const n0=n=>Math.round(n).toLocaleString('en-US');
const SLUGS=['antminer-s21-xp','whatsminer-m70s','antminer-s21','antminer-s19k-pro','antminer-s19-xp'];
const PRICES=[0.03,0.04,0.05,0.06,0.07,0.08];
const SUBSIDY=3.125;
// Public-miner costs, read December 1, 2026 from the pages linked below.
const HF={url:'https://hashflops.io/standards/mining-cost/',name:'HASHFLOPS, Cost to mine one bitcoin (Standard v1.0, 2026Q3)',released:'November 30, 2026'};
const CS={url:'https://coinshares.com/us/insights/research-data/bitcoin-mining-report-q2-2026/',name:'CoinShares, Bitcoin mining report Q2 2026',published:'September 15, 2026'};
export function buildCost(a,pw){
  const url='/cost-to-mine-1-btc/';
  // S23 Hyd.: same spec, source and our-math watts as /bitcoin-miner-break-even-power-price/ (breakeven.mjs NEW). Air-cooled S23 stays out there, so here too.
  const s23s=NEW.find(m=>m.slug==='antminer-s23-hyd');
  const o23=s23s?{m:{slug:s23s.slug,name:s23s.name,th:s23s.th,w:s23s.w,jth:s23s.jth,url:s23s.url,src:s23s.src},url:'/bitcoin-miner-break-even-power-price/',rev:s23s.th*a.hp,kwh:s23s.w/1000*24}:null;
  const ms=[...(o23?[o23]:[]),...SLUGS.map(s=>{const o=a.models.find(x=>x.m.slug===s);if(!o)throw new Error('cost: no model '+s);return o;})];
  const g=s=>ms.find(o=>o.m.slug===s);
  const xp=g('antminer-s21-xp'),s19=g('antminer-s19-xp'),m70=g('whatsminer-m70s'),btc=a.btc,btcTxt='$'+btc.toLocaleString('en-US');
  const c=(o,p)=>a.costBtc(o,p);
  const btcTh=86400e12/(a.D*2**32)*a.reward, fees=a.reward-SUBSIDY;
  const ed=gitDate(['costBtc.mjs','breakeven.mjs']); // same files as the sitemap lastmod (build.mjs srcFor)
  const an=n=>/^[AEIOU]/.test(n)?'an':'a';
  // 1. By power price.
  const all=ms.flatMap(o=>PRICES.map(p=>({o,p,u:c(o,p).usd})));
  const over=all.filter(x=>x.u>btc);
  const lo=all.reduce((x,y)=>y.u<x.u?y:x),hi=all.reduce((x,y)=>y.u>x.u?y:x);
  const MP='https://mempool.space/docs/api/rest';
  const xpC=c(xp,0.05).usd,s19C=c(s19,0.05).usd;
  const sg=x=>(x>0?'+':x<0?'-':'')+Math.abs(x).toFixed(2)+'%';
  const gp=u=>{const d=(btc/u-1)*100;return `${Math.abs(d).toFixed(0)}% ${d>=0?'above':'below'}`;};
  const list=arr=>arr.length<2?arr.join(''):arr.slice(0,-1).join(', ')+' and '+arr[arr.length-1];
  const short=n=>n.replace(/^Antminer /,'');
  const yrs=o=>{const y=c(o,0.05).days/365;return y>=10?y.toFixed(0):y.toFixed(1);};
  const adj=a.adj,prev=a.prev;
  // Dated short answer (HTML, source linked inline). Every number is from this build.
  const lead=`With BTC at ${btcTxt} (<a href="${MP}#get-price">mempool.space</a>), electricity alone costs about <b>${k0(xpC)}</b> to mine 1 BTC on an Antminer S21 XP and <b>${k0(s19C)}</b> on an S19 XP at $0.05/kWh, after a 2% pool fee (our math). That's power only. Listed miners' cash cost was $62,225 per BTC in Q3 2026 (<a href="${HF.url}">HASHFLOPS</a>), and all-in cost (plus machines and interest) is higher still.`;
  const vsLine=`<p><b>BTC vs power-only cost:</b> BTC ${btcTxt} is ${gp(xpC)} the S21 XP's ${k0(xpC)} and ${gp(s19C)} the S19 XP's ${k0(s19C)} (at $0.05/kWh).</p>`;
  const adjNote=adj||prev?`<p class="note">Difficulty (<a href="${MP}#get-difficulty-adjustment">mempool.space</a>, read ${esc(a.when)}): ${prev?`last change ${prev.pct>0?'+':'-'}${Math.abs(prev.pct).toFixed(2)}% on ${esc(prev.date)}`:''}${prev&&adj?'; ':''}${adj?`next estimated at ${sg(adj.pct)} around ${esc(adj.dateTxt)}`:''}.</p>`:'';
  // 0. Today, plus the key numbers table with dated, linked sources.
  const ansToday=`About ${k0(xpC)} in electricity on an Antminer S21 XP and ${k0(s19C)} on an S19 XP at $0.05/kWh, on ${a.day} (2% pool fee, our math).${o23?` The most efficient machine here, the ${o23.m.name}, spends about ${k0(c(o23,0.05).usd)}.`:''}`;
  const kRows=[
   ['BTC price',btcTxt,`<a href="${MP}#get-price">mempool.space prices API</a>, ${esc(a.when)}`],
   ['Difficulty',`${(a.D/1e12).toFixed(2)} T`,`<a href="${MP}#get-hashrate">mempool.space hashrate API</a>, ${esc(a.when)}`],
   ['Average block reward',`${a.reward.toFixed(4)} BTC (last 144 blocks)`,`<a href="${MP}#get-reward-stats">mempool.space reward stats API</a>, ${esc(a.when)}`],
   ['Hashprice',`$${(a.hp*1000).toFixed(2)} per PH/s per day`,'Our math from the three lines above'],
   ...ms.map(o=>[`Power cost per BTC, ${esc(short(o.m.name))} at $0.05`,k0(c(o,0.05).usd),`Our math, 2% pool fee, ${o.m.th} TH/s and ${o.m.w.toLocaleString('en-US')} W from <a href="${o.m.url}">${esc(o.m.src)}</a>`]),
   ...(prev?[['Last difficulty adjustment',`${prev.pct>0?'+':'-'}${Math.abs(prev.pct).toFixed(2)}% on ${esc(prev.date)}`,`<a href="${MP}#get-difficulty-adjustment">mempool.space difficulty adjustment API</a>, ${esc(a.when)}`]]:[]),
   ...(adj?[['Next difficulty adjustment (estimate)',`${sg(adj.pct)} around ${esc(adj.dateTxt)}, ${esc(adj.timeTxt)}`,`<a href="${MP}#get-difficulty-adjustment">mempool.space difficulty adjustment API</a>, ${esc(a.when)}`]]:[]),
   ['Listed miners, cash cost per BTC, Q3 2026','$62,225',`<a href="${HF.url}">HASHFLOPS</a>, released ${HF.released}`],
   ['Listed miners, cash cost per BTC, Q2 2026','about $75,500',`<a href="${CS.url}">CoinShares</a>, published ${CS.published}`]];
  const tToday=`<table><caption class="note">Key numbers, ${esc(a.day)}. Network numbers are recomputed on every rebuild.</caption><thead><tr><th>What</th><th>Number</th><th>Source</th></tr></thead><tbody>${kRows.map(([x,y,z])=>`<tr><td>${x}</td><td><b>${y}</b></td><td>${z}</td></tr>`).join('')}</tbody></table>`;
  // 0b. Which machines lose money: profit after a 2% pool fee at $0.05, and shutdown BTC price.
  // Shutdown BTC = BTC price x power price / break-even power price (same formula as /bitcoin-miner-break-even-power-price/), which equals the power cost per BTC.
  const lm=ms.map(o=>{const net=o.rev*0.98,be=net/o.kwh;return {o,pf:net-o.kwh*0.05,shut:btc*0.05/be};}).sort((x,y)=>x.shut-y.shut);
  const win=lm.filter(x=>x.pf>0),lose=lm.filter(x=>x.pf<=0);
  const ansLose=lose.length?`At $0.05/kWh after a 2% pool fee, the ${list(lose.map(x=>x.o.m.name))} ${lose.length>1?'lose':'loses'} money with BTC at ${btcTxt}.${win.length?` The ${list(win.map(x=>x.o.m.name))} still ${win.length>1?'cover':'covers'} power.`:''} Each machine's shutdown BTC price is in the table: below it, the power bill is bigger than what it mines.`:`None of them at $0.05/kWh after a 2% pool fee: all ${ms.length} still cover their power with BTC at ${btcTxt}. Each machine's shutdown BTC price is in the table.`;
  const d2=n=>(n<0?'-$':'$')+Math.abs(n).toFixed(2);
  const tLose=`<table><thead><tr><th>Machine</th><th>J/TH</th><th>Profit / day at $0.05</th><th>Shutdown BTC at $0.05</th><th>At ${btcTxt}</th></tr></thead><tbody>${lm.map(x=>`<tr><td><a href="${x.o.url}">${esc(x.o.m.name)}</a></td><td>${x.o.m.jth}</td><td${x.pf<0?' class="neg"':''}>${d2(x.pf)}</td><td>${k0(x.shut)}</td><td${x.pf<=0?' class="neg"':''}>${x.pf>0?'Profitable':'Loses money'}</td></tr>`).join('')}</tbody></table>
<p class="note">Our math, electricity only, 2% pool fee, spec watts 24 hours a day. Shutdown BTC = BTC price × $0.05 ÷ break-even $/kWh, the same formula as the <a href="/bitcoin-miner-break-even-power-price/">break-even power price</a> page (other power prices there).</p>`;
  const ansPrice=`Between about ${k0(lo.u)} (${lo.o.m.name} at $${lo.p.toFixed(2)}/kWh) and about ${k0(hi.u)} (${hi.o.m.name} at $${hi.p.toFixed(2)}/kWh) in electricity per coin, at the network numbers on ${a.day}. ${over.length?`${over.length} of the ${all.length} machine and price pairs below cost more than the ${btcTxt} BTC price, so that machine burns more power than the coin is worth.`:`All ${all.length} machine and price pairs below cost less than the ${btcTxt} BTC price.`}`;
  const cell=u=>`<td${u>btc?' class="neg"':''}>${k0(u)}</td>`;
  const tPrice=`<table><thead><tr><th>Machine</th><th>J/TH</th><th>kWh per BTC</th>${PRICES.map(p=>`<th>$${p.toFixed(2)}</th>`).join('')}</tr></thead><tbody>${ms.map(o=>`<tr><td><a href="${o.url}">${esc(o.m.name)}</a></td><td>${o.m.jth}</td><td>${n0(c(o,0.05).kwh)}</td>${PRICES.map(p=>cell(c(o,p).usd)).join('')}</tr>`).join('')}</tbody></table>
<p class="note">Electricity cost to mine 1 BTC, per kWh price in the column head. Red = more than the ${btcTxt} BTC price. Our math from the network numbers below and each manufacturer's spec: ${ms.map(o=>`<a href="${o.m.url}">${esc(o.m.name)}</a> ${o.m.th} TH/s, ${o.m.w.toLocaleString('en-US')} W`).join('; ')} (${esc(m70.m.src)} for the M70S${o23?`, ${esc(o23.m.src)} (${esc(s23s.srcDate)}) for the S23 Hyd., watts = ${o23.m.th} TH/s × ${o23.m.jth} J/TH (our math)`:''}, Bitmain spec pages for the rest).</p>`;
  // 2. By place (prices from /power-prices/, each with its own source and date).
  const dateOf=s=>{const m=[...(s.note||'').matchAll(/(?:accessed|rechecked) ([A-Z][a-z]+ \d{1,2}, \d{4})/gi)];return m.length?m[m.length-1][1]:'';};
  const prows=pw.places.flatMap(({c:pl,url:pu,res})=>res.map(r=>({pl,pu,r})));
  const sorted=[...prows].sort((x,y)=>x.r.p-y.r.p),cheap=sorted[0],dear=sorted[sorted.length-1];
  const ansPlace=`At the sourced industrial prices on our power price pages, ${cheap.pl.short} is cheapest at $${cheap.r.p.toFixed(3)}/kWh, where ${an(xp.m.name)} ${xp.m.name} spends about ${k0(c(xp,cheap.r.p).usd)} and ${an(s19.m.name)} ${s19.m.name} about ${k0(c(s19,cheap.r.p).usd)} of power per BTC. ${dear.pl.short} is dearest at $${dear.r.p.toFixed(3)}/kWh, where even the ${xp.m.name} spends about ${k0(c(xp,dear.r.p).usd)}, ${c(xp,dear.r.p).usd>btc?'more':'less'} than the ${btcTxt} coin.`;
  const priceTxt=r=>r.cur?`${r.cur} ${r.amt}/kWh = $${r.p.toFixed(4)}`:`$${r.p.toFixed(4)}`;
  const tPlace=`<table><thead><tr><th>Place and rate</th><th>$/kWh</th>${ms.map(o=>`<th>${esc(o.m.name.replace(/^(Antminer|WhatsMiner) /,''))}</th>`).join('')}</tr></thead><tbody>${sorted.map(({pl,pu,r})=>`<tr><td><a href="${pu}">${esc(pl.short)}</a>: ${esc(r.label)}</td><td>${priceTxt(r)}</td>${ms.map(o=>cell(c(o,r.p).usd)).join('')}</tr>`).join('')}</tbody></table>
<p class="note">Electricity cost per BTC, our math. Power prices as sourced on each place page: ${pw.places.map(({c:pl})=>{const s=pl.src[0],d=dateOf(s);return `${esc(pl.short)}: <a href="${s.url}">${esc(s.name)}</a>${d?`, read ${d}`:''}`;}).join('; ')}. CAD converted at ${pw.usdcad.rate} per USD (<a href="https://www.bankofcanada.ca/rates/exchange/daily-exchange-rates/">Bank of Canada</a>, ${pw.usdcad.date}); AED at the 3.6725 peg. Red = more than the ${btcTxt} BTC price.</p>`;
  // 3. Formula, worked on the S21 XP.
  const sats=btcTh*1e8, net=btcTh*0.98, kwhTh=xp.kwh/xp.m.th, kwhBtc=kwhTh/net;
  const ansFormula=`Cost per BTC = kWh per BTC × your power price. kWh per BTC = energy per TH/s per day (J/TH × 0.024) ÷ BTC mined per TH/s per day, and BTC per TH/s per day = 86,400 × 10^12 ÷ (difficulty × 2^32) × average block reward. On ${a.day} that works out to about ${n0(kwhBtc)} kWh per BTC for ${an(xp.m.name)} ${xp.m.name}, so about ${k0(kwhBtc*0.05)} at $0.05/kWh.`;
  const tFormula=`<table><thead><tr><th>Step</th><th>Math</th><th>Result</th></tr></thead><tbody>
<tr><td>Average block reward</td><td>${SUBSIDY} BTC subsidy + ${fees.toFixed(4)} BTC fees (last 144 blocks)</td><td>${a.reward.toFixed(4)} BTC</td></tr>
<tr><td>BTC per TH/s per day</td><td>86,400 × 10<sup>12</sup> ÷ (${(a.D/1e12).toFixed(2)} T × 2<sup>32</sup>) × ${a.reward.toFixed(4)}</td><td>${sats.toFixed(1)} sats</td></tr>
<tr><td>After 2% pool fee</td><td>${sats.toFixed(1)} × 0.98</td><td>${(net*1e8).toFixed(1)} sats</td></tr>
<tr><td>kWh per TH/s per day</td><td>${xp.m.w.toLocaleString('en-US')} W ÷ ${xp.m.th} TH/s = ${xp.m.jth} J/TH × 0.024</td><td>${kwhTh.toFixed(3)} kWh</td></tr>
<tr><td>kWh per BTC</td><td>${kwhTh.toFixed(3)} ÷ ${net.toFixed(10)}</td><td>${n0(kwhBtc)} kWh</td></tr>
<tr class="hl"><td><b>Cost per BTC at $0.05/kWh</b></td><td>${n0(kwhBtc)} × $0.05</td><td><b>${k0(kwhBtc*0.05)}</b></td></tr></tbody></table>
<p class="note">${a.dataLine} Subsidy: 3.125 BTC per block since the April 2024 halving (Bitcoin Core GetBlockSubsidy). 0.024 = 86,400 seconds ÷ 3,600,000 joules per kWh.</p>`;
  // 4. BTC price.
  const m5=s19,left=btc-c(m5,0.05).usd;
  const ansBtc=`No. The power cost per coin depends on difficulty, the block reward and how efficient the machine is, not on the BTC price. The price only decides whether that cost is a profit or a loss: at ${btcTxt}, ${an(m5.m.name)} ${m5.m.name} on $0.05/kWh ${left>=0?`keeps about ${k0(left)}`:`loses about ${k0(-left)}`} per coin it mines. So each machine's break-even BTC price is just its cost per BTC at your power rate, about ${k0(c(xp,0.05).usd)} for the ${xp.m.name} and ${k0(c(s19,0.05).usd)} for the ${s19.m.name} at $0.05/kWh.`;
  // 5. Retarget (mempool.space difficulty-adjustment API: next estimate and the last change, so it stays right after one lands).
  const ansAdj=adj||prev?`${adj?`Around ${adj.dateTxt}, ${adj.timeTxt}, at an estimated ${sg(adj.pct)} (mempool.space, block ${adj.height.toLocaleString('en-US')}, read ${a.when}).`:''}${prev?` The last one was ${prev.pct>0?'+':'-'}${Math.abs(prev.pct).toFixed(2)}% on ${prev.date}.`:''} Cost per BTC moves about the same percent as difficulty${adj?`, so the next one would take the ${xp.m.name} at $0.05/kWh from about ${k0(xpC)} to ${k0(xpC*(1+adj.pct/100))} per BTC and the ${s19.m.name} from about ${k0(s19C)} to ${k0(s19C*(1+adj.pct/100))} (our math). The estimate shifts until the block is mined.`:'.'}`.trim():'';
  // 6. Public miners.
  const ansPub=`More than the power line alone. HASHFLOPS puts the production-weighted cash operating cost of five listed miners (Bitdeer, HIVE, Riot, CleanSpark, MARA) at $62,225 per BTC in Q3 2026, against a realized price of $71,480 (released November 30, 2026). CoinShares put listed miners' weighted average ex-tax cash cost at about $75,500 per BTC in Q2 2026, a quarter that ended with BTC at $58,400 (published September 15, 2026).`;
  const tPub=`<table><thead><tr><th>Source</th><th>Period</th><th>What it counts</th><th>Cost per BTC</th></tr></thead><tbody>
<tr><td><a href="${HF.url}">HASHFLOPS</a></td><td>Q3 2026</td><td>Cash operating cost (L1), production-weighted, 5 miners, 10,483 BTC</td><td>$62,225 (median $57,461, range $49,604 to $83,763)</td></tr>
<tr><td><a href="${HF.url}">HASHFLOPS</a></td><td>Q3 2026</td><td>Energy only (L0-E), same 5 miners</td><td>$36,083 (Bitdeer) to $46,559 (CleanSpark)</td></tr>
<tr><td><a href="${HF.url}">HASHFLOPS</a></td><td>Q3 2026</td><td>Realized price, production-weighted</td><td>$71,480</td></tr>
<tr><td><a href="${CS.url}">CoinShares</a></td><td>Q2 2026</td><td>Weighted average ex-tax cash cost, listed miners</td><td>about $75,500</td></tr></tbody></table>
<p class="note">${esc(HF.name)}, data to September 30, 2026, released ${HF.released}; cash operating cost includes direct mining costs and allocated cash SG&amp;A, not interest or depreciation. ${esc(CS.name)}, published ${CS.published}. Both read December 1, 2026. These are quarter averages at that quarter's difficulty and BTC price, so they do not line up one for one with the live tables above.</p>`;
  // 7. Left out.
  const ansOut=`The machine, hosting markup, cooling overhead, downtime, staff, interest and tax. The tables here are electricity only, at spec watts, 24 hours a day, with a 2% pool fee. That's why the public-miner numbers run higher.`;
  // Power-only vs cash vs all-in (only the public-miner costs verified above, with their sources).
  const ansTypes=`Power-only is just electricity: about ${k0(xpC)} per BTC on an S21 XP at $0.05/kWh today (our math). Cash cost adds hosting, staff and overhead: listed miners averaged $62,225 per BTC in Q3 2026 (HASHFLOPS) and about $75,500 in Q2 2026 (CoinShares). All-in adds machine depreciation and interest, so it is higher than both.`;
  const ansLong=`About ${yrs(xp)} years on one ${xp.m.name} at today's difficulty, and about ${yrs(s19)} on an ${s19.m.name} (our math, 2% pool fee). A pool pays your share daily, so you collect sats as you go, not a whole coin at the end.`;
  const ansBuy=xpC<btc?`On power alone, mining is cheaper only with an efficient machine on cheap power: an S21 XP at $0.05/kWh spends about ${k0(xpC)} per BTC vs ${btcTxt} to buy, while an S19 XP spends ${k0(s19C)}${s19C>btc?', more than buying':''}. Add the machine, hosting and ${yrs(xp)} years per coin on one S21 XP, and the gap shrinks or flips.`:`Buying is cheaper today: even an S21 XP at $0.05/kWh spends about ${k0(xpC)} per BTC on power, more than the ${btcTxt} price.`;
  // Question H2s, each opening with a direct answer. The FAQPage JSON-LD is read back from these (one FAQPage on the page).
  const qa=[['today','How much does it cost to mine 1 bitcoin today?',ansToday,tToday],
   ['lose-money',"Which miners lose money at today's BTC price?",ansLose,tLose],
   ['by-power-price','How much does it cost to mine 1 BTC at $0.03 to $0.08/kWh?',ansPrice,tPrice],
   ['cost-types','What is the difference between power-only, cash and all-in cost?',ansTypes,''],
   ['public-miners','What does it cost public miners to mine 1 BTC?',ansPub,tPub],
   ['how-long','How long does it take to mine 1 bitcoin?',ansLong,''],
   ['buy-or-mine','Is it cheaper to buy bitcoin or mine it?',ansBuy,''],
   ['by-place','What does it cost to mine 1 BTC at real industrial power prices?',ansPlace,tPlace],
   ['btc-price','Does the BTC price change the cost to mine 1 BTC?',ansBtc,''],
   ...(ansAdj?[['retarget','When is the next difficulty adjustment, and what does it do to the cost?',ansAdj,'']]:[]),
   ['formula','How do you work out the cost to mine 1 Bitcoin?',ansFormula,tFormula],
   ['left-out','What is left out of the cost to mine 1 BTC here?',ansOut,'']];
  const title=`Cost to mine 1 Bitcoin today (${a.mon}): power cost by miner`;
  const desc=`${a.dshort}: mining 1 BTC costs about ${k0(xpC)} in power on an S21 XP and ${k0(s19C)} on an S19 XP at $0.05/kWh, vs BTC ${btcTxt}. Which miners lose money.`;
  const body=`<article class="prose post"><p class="eyebrow"><a href="/asic/">Bitcoin mining</a> · Last updated <time datetime="${ed}">${fmtDay(ed)}</time> · numbers recomputed ${esc(a.when)}</p><h1>What does it cost to mine 1 BTC? (${esc(a.mon)})</h1>
<p class="lead"><b>Short answer (${esc(a.dshort)}):</b> ${lead}</p>
${vsLine}
${adjNote}
${qa.map(([id,q,ans,extra])=>`<h2 id="${id}">${esc(q)}</h2>\n<p><b>${esc(ans)}</b></p>\n${extra}`).join('\n')}
<p>Run your own power price and pool fee in the <a href="/mining-calculator/">ASIC miner profitability calculator</a>, see the break-even $/kWh and shutdown BTC price per machine on the <a href="/bitcoin-miner-break-even-power-price/">Bitcoin miner break-even power price</a> page, compare every model on the <a href="/asic/">ASIC profitability page</a> (or the <a href="/asic/antminer-s21/">S21</a>, <a href="/asic/whatsminer-m70s/">M70S</a> and <a href="/asic/antminer-s19k-pro/">S19k Pro</a> pages), track what 1 PH/s earns on the <a href="/hashprice/">Bitcoin hashprice today</a> page, see what power costs on the <a href="/power-prices/">industrial power prices</a> page, read the verdict in <a href="/guides/is-bitcoin-mining-profitable-2026/">is Bitcoin mining profitable in 2026?</a> and the formulas on the <a href="/methodology/#cost-per-btc">methodology</a> page.</p>
<p class="note">Network numbers are recomputed every time the site rebuilds (last: ${esc(a.when)}). Page text and hand-read sources last changed on the date at the top. Nothing here is financial advice.</p>
</article>`;
  const plain=t=>t.replace(/<[^>]+>/g,'');
  const ld={"@context":"https://schema.org","@graph":[
   {"@type":"Article","headline":`What does it cost to mine 1 BTC? (${a.mon})`,"description":desc,"url":SITE+url,"datePublished":'2026-12-01',"dateModified":ed,"author":{"@type":"Organization","name":"joulemath","url":SITE+'/'},"publisher":{"@type":"Organization","name":"joulemath","url":SITE+'/'},"about":["Bitcoin mining cost","Cost to mine 1 BTC","Hashprice"]},
   {"@type":"BreadcrumbList","name":"Home / ASIC profitability / Cost to mine 1 BTC","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":SITE+'/'},{"@type":"ListItem","position":2,"name":"ASIC profitability","item":SITE+'/asic/'},{"@type":"ListItem","position":3,"name":"Cost to mine 1 BTC","item":SITE+url}]},
   {"@type":"FAQPage","mainEntity":qa.map(([,q,ans])=>({"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":plain(ans)}}))}]};
  fs.mkdirSync('dist'+url,{recursive:true});
  fs.writeFileSync('dist'+url+'index.html',a.page({title:`${title} | joulemath`,desc,url,ld,body}).replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script><\/head>/,(m,j)=>`<script type="application/ld+json">${j.replace(/</g,'\\u003c')}</script></head>`));
  console.log('cost: page',url,'title',title.length,'desc',desc.length,'S21 XP $0.05',k0(xpC),'S19 XP',k0(s19C),o23?'S23 Hyd. '+k0(c(o23,0.05).usd):'','lose:',lose.map(x=>x.o.m.name).join(', '));
  return url;
}
