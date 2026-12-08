// Cost to mine 1 BTC: dist/cost-to-mine-1-btc/index.html.
// Every network number comes from the same build-time mempool.space fetch as the ASIC pages (asic.mjs), specs from MODELS,
// place power prices from power.mjs (sourced and dated there). Public-miner costs are copied from the linked reports on the dates given.
// Our arithmetic is labeled as such. Electricity only, 2% pool fee, same costBtc() as the ASIC model pages.
import fs from 'fs';
import {gitDate,stamp} from './dates.mjs';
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
  const ms=SLUGS.map(s=>{const o=a.models.find(x=>x.m.slug===s);if(!o)throw new Error('cost: no model '+s);return o;});
  const xp=ms[0],s19=ms[ms.length-1],btc=a.btc,btcTxt='$'+btc.toLocaleString('en-US');
  const c=(o,p)=>a.costBtc(o,p);
  const btcTh=86400e12/(a.D*2**32)*a.reward, fees=a.reward-SUBSIDY;
  const ed=gitDate(['costBtc.mjs']);
  const an=n=>/^[AEIOU]/.test(n)?'an':'a';
  // 1. By power price.
  const all=ms.flatMap(o=>PRICES.map(p=>({o,p,u:c(o,p).usd})));
  const over=all.filter(x=>x.u>btc);
  const lo=all.reduce((x,y)=>y.u<x.u?y:x),hi=all.reduce((x,y)=>y.u>x.u?y:x);
  const lead=`Electricity alone costs about ${k0(c(xp,0.05).usd)} to mine 1 BTC with ${an(xp.m.name)} ${xp.m.name} and about ${k0(c(s19,0.05).usd)} with ${an(s19.m.name)} ${s19.m.name} at $0.05/kWh, against a BTC price of ${btcTxt} (mempool.space data, our math, 2% pool fee). Listed miners spent a production-weighted $62,225 per BTC in cash operating costs in Q3 2026 (HASHFLOPS, released November 30, 2026).`;
  const ansPrice=`Between about ${k0(lo.u)} (${lo.o.m.name} at $${lo.p.toFixed(2)}/kWh) and about ${k0(hi.u)} (${hi.o.m.name} at $${hi.p.toFixed(2)}/kWh) in electricity per coin, at the network numbers on ${a.day}. ${over.length?`${over.length} of the ${all.length} machine and price pairs below cost more than the ${btcTxt} BTC price, so that machine burns more power than the coin is worth.`:`All ${all.length} machine and price pairs below cost less than the ${btcTxt} BTC price.`}`;
  const cell=u=>`<td${u>btc?' class="neg"':''}>${k0(u)}</td>`;
  const tPrice=`<table><thead><tr><th>Machine</th><th>J/TH</th><th>kWh per BTC</th>${PRICES.map(p=>`<th>$${p.toFixed(2)}</th>`).join('')}</tr></thead><tbody>${ms.map(o=>`<tr><td><a href="${o.url}">${esc(o.m.name)}</a></td><td>${o.m.jth}</td><td>${n0(c(o,0.05).kwh)}</td>${PRICES.map(p=>cell(c(o,p).usd)).join('')}</tr>`).join('')}</tbody></table>
<p class="note">Electricity cost to mine 1 BTC, per kWh price in the column head. Red = more than the ${btcTxt} BTC price. Our math from the network numbers below and each manufacturer's spec: ${ms.map(o=>`<a href="${o.m.url}">${esc(o.m.name)}</a> ${o.m.th} TH/s, ${o.m.w.toLocaleString('en-US')} W`).join('; ')} (${esc(ms[1].m.src)} for the M70S, Bitmain spec pages for the rest).</p>`;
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
  // 5. Retarget.
  const adj=a.adj;
  const ansAdj=adj?`It moves the cost per coin by about the same percent. mempool.space estimates the next difficulty adjustment at ${adj.pct>0?'+':''}${adj.pct.toFixed(2)}% around ${adj.dateTxt} (block ${adj.height.toLocaleString('en-US')}, read ${a.day}). With fees unchanged, that would take the ${xp.m.name} at $0.05/kWh from about ${k0(c(xp,0.05).usd)} to about ${k0(c(xp,0.05).usd*(1+adj.pct/100))} per BTC, and the ${s19.m.name} from about ${k0(c(s19,0.05).usd)} to about ${k0(c(s19,0.05).usd*(1+adj.pct/100))} (our math). The estimate shifts until the block is mined.`:'';
  // 6. Public miners.
  const ansPub=`More than the power line alone. HASHFLOPS puts the production-weighted cash operating cost of five listed miners (Bitdeer, HIVE, Riot, CleanSpark, MARA) at $62,225 per BTC in Q3 2026, against a realized price of $71,480 (released November 30, 2026). CoinShares put listed miners' weighted average ex-tax cash cost at about $75,500 per BTC in Q2 2026, a quarter that ended with BTC at $58,400 (published September 15, 2026).`;
  const tPub=`<table><thead><tr><th>Source</th><th>Period</th><th>What it counts</th><th>Cost per BTC</th></tr></thead><tbody>
<tr><td><a href="${HF.url}">HASHFLOPS</a></td><td>Q3 2026</td><td>Cash operating cost (L1), production-weighted, 5 miners, 10,483 BTC</td><td>$62,225 (median $57,461, range $49,604 to $83,763)</td></tr>
<tr><td><a href="${HF.url}">HASHFLOPS</a></td><td>Q3 2026</td><td>Energy only (L0-E), same 5 miners</td><td>$36,083 (Bitdeer) to $46,559 (CleanSpark)</td></tr>
<tr><td><a href="${HF.url}">HASHFLOPS</a></td><td>Q3 2026</td><td>Realized price, production-weighted</td><td>$71,480</td></tr>
<tr><td><a href="${CS.url}">CoinShares</a></td><td>Q2 2026</td><td>Weighted average ex-tax cash cost, listed miners</td><td>about $75,500</td></tr></tbody></table>
<p class="note">${esc(HF.name)}, data to September 30, 2026, released ${HF.released}; cash operating cost includes direct mining costs and allocated cash SG&amp;A, not interest or depreciation. ${esc(CS.name)}, published ${CS.published}. Both read December 1, 2026. These are quarter averages at that quarter's difficulty and BTC price, so they do not line up one for one with the live tables above.</p>`;
  // 7. Left out.
  const ansOut=`The machine, hosting markup, cooling overhead, downtime, staff, interest and tax. The tables here are electricity only, at spec watts, 24 hours a day, with a 2% pool fee. That's why the public-miner numbers above run higher. One machine also takes years to mine a whole coin: about ${Math.round(c(xp,0.05).days/365)} years for ${an(xp.m.name)} ${xp.m.name} at today's difficulty, so "cost per BTC" means the power bill for one coin's worth of hashing.`;
  const qa=[['by-power-price','How much does it cost to mine 1 BTC at $0.03 to $0.08/kWh?',ansPrice,tPrice],
   ['by-place','What does it cost to mine 1 BTC at real industrial power prices?',ansPlace,tPlace],
   ['formula','How do you work out the cost to mine 1 Bitcoin?',ansFormula,tFormula],
   ['btc-price','Does the BTC price change the cost to mine 1 BTC?',ansBtc,''],
   ...(adj?[['retarget','What will the next difficulty adjustment do to the cost per BTC?',ansAdj,'']]:[]),
   ['public-miners','What does it cost public miners to mine 1 BTC?',ansPub,tPub],
   ['left-out','What is left out of the cost to mine 1 BTC here?',ansOut,'']];
  const title=`Cost to mine 1 Bitcoin (${a.mon}): power cost per BTC by miner`;
  const desc=`${a.dshort}: 1 BTC costs about ${k0(c(xp,0.05).usd)} in power on an S21 XP and ${k0(c(s19,0.05).usd)} on an S19 XP at $0.05/kWh vs BTC ${btcTxt}. By model, $0.03 to $0.08, by country.`;
  const body=`<article class="prose post"><p class="eyebrow"><a href="/asic/">Bitcoin mining</a> · ${stamp(ed)}</p><h1>What does it cost to mine 1 BTC? (${esc(a.mon)})</h1>
<p class="lead"><b>Short answer (${esc(a.dshort)}):</b> ${esc(lead)}</p>
${qa.map(([id,q,ans,extra])=>`<h2 id="${id}">${esc(q)}</h2>\n<p><b>${esc(ans)}</b></p>\n${extra}`).join('\n')}
<p>Run your own power price and pool fee in the <a href="/mining-calculator/">ASIC miner profitability calculator</a>, see the break-even $/kWh and shutdown BTC price per machine on the <a href="/bitcoin-miner-break-even-power-price/">Bitcoin miner break-even power price</a> page, compare every model on the <a href="/asic/">ASIC profitability page</a> (or the <a href="/asic/antminer-s21/">S21</a>, <a href="/asic/whatsminer-m70s/">M70S</a> and <a href="/asic/antminer-s19k-pro/">S19k Pro</a> pages), see what power costs on the <a href="/power-prices/">industrial power prices</a> page, read the verdict in <a href="/guides/is-bitcoin-mining-profitable-2026/">is Bitcoin mining profitable in 2026?</a> and the formulas on the <a href="/methodology/#cost-per-btc">methodology</a> page.</p>
<p class="note">Network numbers are recomputed every time the site rebuilds (last: ${esc(a.when)}). Page text and hand-read sources last changed on the date at the top. Nothing here is financial advice.</p>
</article>`;
  const plain=t=>t.replace(/<[^>]+>/g,'');
  const ld={"@context":"https://schema.org","@graph":[
   {"@type":"Article","headline":`What does it cost to mine 1 BTC? (${a.mon})`,"description":desc,"url":SITE+url,"datePublished":'2026-12-01',"dateModified":ed,"author":{"@type":"Organization","name":"joulemath","url":SITE+'/'},"publisher":{"@type":"Organization","name":"joulemath","url":SITE+'/'},"about":["Bitcoin mining cost","Cost to mine 1 BTC","Hashprice"]},
   {"@type":"BreadcrumbList","name":"Home / ASIC profitability / Cost to mine 1 BTC","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":SITE+'/'},{"@type":"ListItem","position":2,"name":"ASIC profitability","item":SITE+'/asic/'},{"@type":"ListItem","position":3,"name":"Cost to mine 1 BTC","item":SITE+url}]},
   {"@type":"FAQPage","mainEntity":qa.map(([,q,ans])=>({"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":plain(ans)}}))}]};
  fs.mkdirSync('dist'+url,{recursive:true});
  fs.writeFileSync('dist'+url+'index.html',a.page({title:`${title} | joulemath`,desc,url,ld,body}).replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script><\/head>/,(m,j)=>`<script type="application/ld+json">${j.replace(/</g,'\\u003c')}</script></head>`));
  console.log('cost: page',url,'S21 XP $0.05',k0(c(xp,0.05).usd),'S19 XP',k0(c(s19,0.05).usd));
  return url;
}
