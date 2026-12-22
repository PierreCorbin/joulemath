// Bitcoin hashprice today: dist/hashprice/index.html.
// Live numbers come from the same build-time mempool.space fetch as the ASIC pages (asic.mjs: BTC price, difficulty, 144-block
// average reward, retarget). The 30/90 day series is our math from three mempool.space history APIs (difficulty adjustments,
// block rewards, historical price), one value per UTC day. Break-even hashprice per machine uses the specs on the break-even page
// (breakeven.mjs beModels). The record-low lines are copied from the two news pages linked, read December 15, 2026.
// No CTA and no /go/ links on this page.
import fs from 'fs';
import {gitDate,fmtDay} from './dates.mjs';
import {beModels} from './breakeven.mjs';
import {fetchJSON} from './fetchRetry.mjs';
const SITE='https://joulemath.com';
const MP='https://mempool.space/docs/api/rest';
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const SUBSIDY=3.125, HALVING_HEIGHT=1050000, FEE=0.02, PRICES=[0.04,0.05,0.06];
const WIKI='https://en.bitcoin.it/wiki/Controlled_supply';
// Read December 15, 2026.
const TB={url:'https://www.theblock.co/news/ecosystems/2026-12-11-bitcoin-miners-face-revenue-squeeze-hashprice-falls-63-below-2022-bear-market-lows-454729',name:'The Block',date:'Dec 11, 2026'};
const BC={url:'https://news.bitcoin.com/mining/bitcoin-mining-revenue-hits-historic-low-raising-fears-fresh-btc-sell-off/',name:'Bitcoin.com News',date:'Dec 11, 2026'};
const k=n=>'$'+n.toFixed(2);
const sg=(x,d=1)=>(x>0?'+':x<0?'-':'')+Math.abs(x).toFixed(d)+'%';
const dayTxt=t=>new Date(t*1000).toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric'});
// One hashprice per UTC day ($ per PH/s per day): difficulty in effect at midday x average block reward that day x average hourly BTC price that day.
export function dailySeries(adjs,rewards,prices,{days=90,now=Date.now()}={}){
  const A=[...adjs].map(([time,height,diff])=>({time,diff})).sort((x,y)=>x.time-y.time);
  const today0=Math.floor(now/86400000)*86400;
  const out=[];
  for(let i=days;i>=1;i--){const t0=today0-i*86400,t1=t0+86400,mid=t0+43200;
    const ad=A.filter(x=>x.time<=mid).pop();if(!ad)continue;
    const rw=rewards.filter(x=>x.timestamp>=t0&&x.timestamp<t1);const pr=prices.filter(x=>x.time>=t0&&x.time<t1&&x.USD>0);
    if(!rw.length||!pr.length)continue;
    const reward=rw.reduce((s,x)=>s+x.avgRewards,0)/rw.length/1e8, usd=pr.reduce((s,x)=>s+x.USD,0)/pr.length;
    out.push({t:t0,diff:ad.diff,reward,usd,hp:86400e15/(ad.diff*2**32)*reward*usd});}
  return out;
}
const stats=s=>{const lo=s.reduce((a,b)=>b.hp<a.hp?b:a),hi=s.reduce((a,b)=>b.hp>a.hp?b:a);return {avg:s.reduce((a,b)=>a+b.hp,0)/s.length,lo,hi};};
function chart(s,now){
  const W=640,H=180,P=34,vals=s.map(x=>x.hp),mn=Math.floor(Math.min(...vals,now)),mx=Math.ceil(Math.max(...vals,now));
  const X=i=>P+(W-P-8)*i/(s.length-1),Y=v=>H-22-(H-34)*(v-mn)/((mx-mn)||1);
  const pts=s.map((x,i)=>`${X(i).toFixed(1)},${Y(x.hp).toFixed(1)}`).join(' ');
  return `<figure><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Daily Bitcoin hashprice, $ per PH/s per day, ${dayTxt(s[0].t)} to ${dayTxt(s[s.length-1].t)}: low ${k(Math.min(...vals))}, high ${k(Math.max(...vals))}" style="max-width:${W}px">
<line x1="${P}" y1="${Y(mx)}" x2="${W-8}" y2="${Y(mx)}" stroke="currentColor" stroke-opacity=".15"/><line x1="${P}" y1="${Y(mn)}" x2="${W-8}" y2="${Y(mn)}" stroke="currentColor" stroke-opacity=".15"/>
<text x="2" y="${Y(mx)+4}" font-size="11" fill="currentColor">$${mx}</text><text x="2" y="${Y(mn)+4}" font-size="11" fill="currentColor">$${mn}</text>
<polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2"/>
<text x="${P}" y="${H-4}" font-size="11" fill="currentColor">${dayTxt(s[0].t)}</text><text x="${W-8}" y="${H-4}" font-size="11" fill="currentColor" text-anchor="end">${dayTxt(s[s.length-1].t)}</text>
</svg><figcaption class="note">Daily hashprice, $ per PH/s per day, UTC days (our math from mempool data, see below).</figcaption></figure>`;
}
export async function buildHashprice(a){
  const url='/hashprice/';
  const btc=a.btc,btcTxt='$'+btc.toLocaleString('en-US'),hpPH=a.hp*1000,hpTH=a.hp;
  const btcTh=86400e12/(a.D*2**32)*a.reward,sats=btcTh*1e8;
  const ed=gitDate(['hashprice.mjs','breakeven.mjs']); // same files as the sitemap lastmod (build.mjs srcFor)
  const adj=a.adj,prev=a.prev;
  // History (optional: if mempool.space history fails after retries, the series section is left out and the build says so).
  let adjs=null,series=null;
  try{const [ad,rw,hp]=await Promise.all([fetchJSON('https://mempool.space/api/v1/mining/difficulty-adjustments/1y'),fetchJSON('https://mempool.space/api/v1/mining/blocks/rewards/3m'),fetchJSON('https://mempool.space/api/v1/historical-price?currency=USD')]);
   adjs=ad;series=dailySeries(ad,rw,hp.prices);if(series.length<60)throw new Error('only '+series.length+' days');}
  catch(e){console.warn('hashprice: history left out:',e.message);series=null;}
  const s30=series?series.slice(-30):null,s90=series;
  const st30=s30&&stats(s30),st90=s90&&stats(s90);
  const ago=n=>series&&series.length>=n?series[series.length-n]:null;
  const d30=ago(30),d7=ago(7);
  const ch30=d30?(hpPH/d30.hp-1)*100:null;
  // Last retarget: previous difficulty from the difficulty-adjustments list (each row is [time, height, new difficulty, ratio]).
  let lastAdj=null;
  if(prev&&adjs){const i=adjs.findIndex(r=>r[0]===prev.time);if(i>=0&&adjs[i+1])lastAdj={height:adjs[i][1],from:adjs[i+1][2],to:adjs[i][2],ratio:adjs[i][3]};}
  const before=prev&&series?[...series].reverse().find(x=>x.t+86400<=prev.time):null,after=prev&&series?series.find(x=>x.t>=prev.time):null;
  // Halving: block 1,050,000 (every 210,000 blocks, Bitcoin Wiki). Tip = next retarget height - blocks left.
  const tip=adj?adj.height-adj.blocks:null;
  const toHalv=tip?HALVING_HEIGHT-tip:null,halvEta=toHalv?new Date(Date.now()+toHalv*600000):null;
  const fees=a.reward-SUBSIDY,hpHalv=hpPH*(SUBSIDY/2+fees)/a.reward;
  const ms=beModels(a);
  const need=(m,p)=>m.w/1000*24*p/(m.th/1000*(1-FEE)); // $ per PH/s per day that covers power after a 2% pool fee
  const xp=ms.find(m=>m.name==='Antminer S21 XP'),s19=ms.find(m=>m.name==='Antminer S19 XP');
  const cover5=ms.filter(m=>need(m,0.05)<=hpPH);
  const mpLink=`<a href="${MP}#get-difficulty-adjustment">mempool data</a>`;
  // Short answer (HTML, every number from this build, source inline).
  const lead=`On ${esc(a.day)}, 1 PH/s of Bitcoin mining earns about <b>${k(hpPH)} a day</b>. That's <b>$${hpTH.toFixed(4)} per TH/s</b> or <b>${sats.toFixed(1)} sats per TH/s</b> a day, with BTC at ${btcTxt} and difficulty at ${(a.D/1e12).toFixed(2)} T (<a href="${MP}#get-price">mempool.space</a>, computed ${esc(a.when)}, our math).${ch30!=null?` That's ${sg(ch30)} vs 30 days ago (${k(d30.hp)} on ${dayTxt(d30.t)}).`:''}`;
  const kRows=[
   ['Hashprice',`${k(hpPH)} per PH/s per day`,'Our math from the three mempool.space lines below'],
   ['Hashprice per TH/s',`$${hpTH.toFixed(4)} per TH/s per day`,'Same, ÷ 1,000'],
   ['Hashprice in sats',`${sats.toFixed(1)} sats per TH/s per day (${(btcTh*1000).toFixed(6)} BTC per PH/s)`,'Same, before the BTC price'],
   ['BTC price',btcTxt,`<a href="${MP}#get-price">mempool.space prices API</a>, ${esc(a.when)}`],
   ['Difficulty',`${(a.D/1e12).toFixed(2)} T`,`<a href="${MP}#get-hashrate">mempool.space hashrate API</a>, ${esc(a.when)}`],
   ['Average block reward',`${a.reward.toFixed(4)} BTC (${SUBSIDY} subsidy + ${fees.toFixed(4)} fees, last 144 blocks)`,`<a href="${MP}#get-reward-stats">mempool.space reward stats API</a>, ${esc(a.when)}`],
   ...(prev?[['Last difficulty adjustment',`${sg(prev.pct,2)} on ${esc(prev.date)}`,`<a href="${MP}#get-difficulty-adjustment">mempool.space difficulty adjustment API</a>, ${esc(a.when)}`]]:[]),
   ...(adj?[['Next difficulty adjustment (estimate)',`${sg(adj.pct,2)} around ${esc(adj.dateTxt)}`,`<a href="${MP}#get-difficulty-adjustment">mempool.space difficulty adjustment API</a>, ${esc(a.when)}`]]:[]),
   ...(st30?[['30 day average',`${k(st30.avg)} (low ${k(st30.lo.hp)} on ${dayTxt(st30.lo.t)})`,'Our math, daily series below']]:[]),
   ...(st90?[['90 day average',`${k(st90.avg)} (high ${k(st90.hi.hp)} on ${dayTxt(st90.hi.t)})`,'Our math, daily series below']]:[])];
  const tKey=`<table><caption class="note">Key numbers, ${esc(a.day)}. Recomputed on every rebuild.</caption><thead><tr><th>What</th><th>Number</th><th>Source</th></tr></thead><tbody>${kRows.map(([x,y,z])=>`<tr><td>${x}</td><td><b>${y}</b></td><td>${z}</td></tr>`).join('')}</tbody></table>`;
  const ansToday=`About ${k(hpPH)} per PH/s per day on ${a.day}, or $${hpTH.toFixed(4)} per TH/s and ${sats.toFixed(1)} sats per TH/s. Spot, fees included, from mempool.space inputs (our math).`;
  // What is hashprice + worked formula.
  const ansWhat=`Hashprice is what one unit of hashrate earns in a day, before pool fees and power. It's revenue, not profit. It moves with three things: BTC price (up = more), difficulty (up = less) and the block reward, subsidy plus fees.`;
  const tF=`<table><thead><tr><th>Step</th><th>Math</th><th>Result</th></tr></thead><tbody>
<tr><td>BTC per TH/s per day</td><td>86,400 × 10<sup>12</sup> ÷ (${(a.D/1e12).toFixed(2)} T × 2<sup>32</sup>) × ${a.reward.toFixed(4)} BTC</td><td>${(btcTh*1e8).toFixed(1)} sats</td></tr>
<tr><td>× BTC price</td><td>${(btcTh*1e8).toFixed(1)} sats × ${btcTxt} ÷ 10<sup>8</sup></td><td>$${hpTH.toFixed(4)} per TH/s</td></tr>
<tr class="hl"><td><b>Per PH/s</b></td><td>× 1,000</td><td><b>${k(hpPH)} per PH/s per day</b></td></tr>
<tr><td>Your miner, e.g. ${esc(xp.name)}</td><td>${xp.th} TH/s × $${hpTH.toFixed(4)}</td><td>${k(xp.rev)} a day before pool fee and power</td></tr></tbody></table>
<p class="note">Formula from the <a href="https://en.bitcoin.it/wiki/Difficulty">Bitcoin Wiki</a>, same as our <a href="/methodology/#formulas">methodology</a>. Run your own machine in the <a href="/mining-calculator/">mining calculator</a>.</p>`;
  // Record low (sourced, static, dated).
  const ansLow=`Glassnode data put hashprice at a record low of about $21 per PH/s per day on Dec 11, 2026, roughly 63% under the 2022 bear-market low of about $57 (${TB.name}, ${TB.date}). Its 7-day average was $21.2 (${BC.name}, ${BC.date}). BTC fell, difficulty stayed high and the subsidy is 3.125 BTC, half of 2022's 6.25.`;
  const lowExtra=`<p>Sources: <a href="${TB.url}">${TB.name}</a> (${TB.date}, Glassnode data), <a href="${BC.url}">${BC.name}</a> (${BC.date}, Glassnode 7-day average), subsidy schedule from the <a href="${WIKI}">Bitcoin Wiki</a>.${st90?` Our own daily series bottomed at ${k(st90.lo.hp)} on ${dayTxt(st90.lo.t)} in the last 90 days (our math, daily average, so it won't match a 7-day average exactly).`:''}</p>`;
  // Last retarget.
  const ansLast=prev?`Difficulty moved ${sg(prev.pct,2)} on ${prev.date}${lastAdj?`, from ${(lastAdj.from/1e12).toFixed(2)} T to ${(lastAdj.to/1e12).toFixed(2)} T at block ${lastAdj.height.toLocaleString('en-US')}`:''}. At the same BTC price and fees that changes hashprice by about ${sg((1/(1+prev.pct/100)-1)*100)} (our math).${before&&after?` Our daily series went from ${k(before.hp)} on ${dayTxt(before.t)} to ${k(after.hp)} on ${dayTxt(after.t)}, with BTC moving too.`:''}`:'';
  // Next retarget.
  const ansNext=adj?`mempool.space estimates ${sg(adj.pct,2)} around ${adj.dateTxt} (block ${adj.height.toLocaleString('en-US')}, ${adj.blocks.toLocaleString('en-US')} blocks away, read ${a.day}). If BTC and fees hold, hashprice would go from ${k(hpPH)} to about ${k(adj.hpAfter*1000)} per PH/s per day (our math). The estimate moves until the block is mined.`:'';
  // Break-even hashprice per machine.
  const ansBE=`It depends on your power price and machine. At $0.05/kWh an ${xp.name} needs about ${k(need(xp,0.05))} per PH/s per day and an ${s19.name} about ${k(need(s19,0.05))}, after a 2% pool fee. Today's ${k(hpPH)} covers ${cover5.length} of the ${ms.length} machines below at $0.05.`;
  const cell=v=>`<td${v>hpPH?' class="neg"':''}>${k(v)}</td>`;
  const tBE=`<table><thead><tr><th>Machine</th><th>J/TH</th><th>Earns / day today (gross)</th>${PRICES.map(p=>`<th>Hashprice needed at $${p.toFixed(2)}/kWh</th>`).join('')}<th>Break-even $/kWh today</th></tr></thead><tbody>${ms.map(m=>`<tr><td>${m.link?`<a href="${m.link}">${esc(m.name)}</a>`:esc(m.name)}</td><td>${m.jth}</td><td>${k(m.rev)}</td>${PRICES.map(p=>cell(need(m,p))).join('')}<td><b>$${m.be.toFixed(3)}</b></td></tr>`).join('')}</tbody></table>
<p class="note">Our math: hashprice needed ($/PH/s/day) = J/TH × 24 × $/kWh ÷ 0.98 (2% pool fee), electricity only. Red = above today's ${k(hpPH)}, so that machine loses money on power at that price. Specs and sources per machine are on the <a href="/bitcoin-miner-break-even-power-price/">break-even power price</a> page; cost per coin is on <a href="/cost-to-mine-1-btc/">cost to mine 1 BTC</a>; every model on <a href="/asic/">ASIC profitability</a>.</p>`;
  // Series.
  const ansSeries=st30&&st90?`Over the last 30 days hashprice averaged ${k(st30.avg)} per PH/s per day (low ${k(st30.lo.hp)}, high ${k(st30.hi.hp)}). Over 90 days it averaged ${k(st90.avg)}, from a high of ${k(st90.hi.hp)} on ${dayTxt(st90.hi.t)} to a low of ${k(st90.lo.hp)} on ${dayTxt(st90.lo.t)} (our math).`:'';
  const rowsS=[['Today (spot)',null,hpPH],...[[1,'Yesterday'],[7,'7 days ago'],[30,'30 days ago'],[90,'90 days ago']].map(([n,l])=>{const x=ago(n);return x?[l,x,x.hp]:null;}).filter(Boolean)];
  const tS=series?`${chart(series,hpPH)}<table><thead><tr><th>Day</th><th>Hashprice $/PH/s/day</th><th>BTC (day avg)</th><th>Difficulty</th><th>Reward / block</th></tr></thead><tbody>${rowsS.map(([l,x,v])=>`<tr><td>${l}${x?` (${dayTxt(x.t)})`:''}</td><td><b>${k(v)}</b></td><td>$${Math.round(x?x.usd:btc).toLocaleString('en-US')}</td><td>${((x?x.diff:a.D)/1e12).toFixed(2)} T</td><td>${(x?x.reward:a.reward).toFixed(4)} BTC</td></tr>`).join('')}</tbody></table>
<p class="note">Our math, one value per UTC day: difficulty in effect at midday (<a href="${MP}#get-difficulty-adjustments">mempool.space difficulty adjustments API</a>) × that day's average block reward (<a href="${MP}#get-blocks-rewards">mempool.space block rewards API</a>) × that day's average hourly BTC price (<a href="${MP}#get-historical-price">mempool.space historical price API</a>), read ${esc(a.when)}.</p>`:'';
  // Halving.
  const ansHalv=tip?`At block 1,050,000 the subsidy halves from 3.125 to 1.5625 BTC (<a href="${WIKI}">Bitcoin Wiki</a>). That's ${toHalv.toLocaleString('en-US')} blocks away, around ${halvEta.toLocaleDateString('en-US',{timeZone:'UTC',month:'long',year:'numeric'})} at 10 minutes a block. At today's BTC price, difficulty and fees, hashprice would drop from ${k(hpPH)} to about ${k(hpHalv)} per PH/s per day (our math). BTC price and difficulty will have moved by then.`:'';
  // Why sites differ.
  const ansDiff=`Method. Some sites use a spot number, some a daily or 7-day average; some count the subsidy only, some add fees; inputs differ too. Ours is spot, fees included, from mempool.space. That's why the Glassnode 7-day average ($21.2 on Dec 11) and Luxor's index ($19.04 on Dec 6, both per ${BC.name}) don't match a single day here.`;
  const qa=[
   ['today','What is the Bitcoin hashprice today?',ansToday,tKey],
   ['what-is-hashprice','What is hashprice, and how is it calculated?',ansWhat,tF],
   ['record-low','Why did hashprice hit a record low in December 2026?',ansLow,lowExtra],
   ...(ansLast?[['last-retarget',`What did the ${prev.date} difficulty adjustment do to hashprice?`,ansLast,'']]:[]),
   ...(ansNext?[['next-retarget','What will the next difficulty adjustment do to hashprice?',ansNext,'']]:[]),
   ['break-even','What hashprice does each ASIC need to break even?',ansBE,tBE],
   ...(ansSeries?[['history','How has hashprice moved over 30 and 90 days?',ansSeries,tS]]:[]),
   ...(ansHalv?[['halving-2028','What happens to hashprice after the 2028 halving?',ansHalv,'']]:[]),
   ['sites-differ','Why do hashprice sites show different numbers?',ansDiff,'']];
  const title=`Bitcoin hashprice today (${a.mon}): what 1 PH/s earns`;
  const desc=`${a.dshort}: Bitcoin hashprice is ${k(hpPH)} per PH/s per day ($${hpTH.toFixed(4)}/TH/s, ${sats.toFixed(1)} sats/TH/s). Formula, 90 day trend, retargets and the hashprice each ASIC needs.`;
  const adjNote=prev||adj?`<p class="note">Difficulty (${mpLink}): ${prev?`last change ${sg(prev.pct,2)} on ${esc(prev.date)}`:''}${prev&&adj?'; ':''}${adj?`next estimated at ${sg(adj.pct,2)} around ${esc(adj.dateTxt)}`:''}.</p>`:'';
  const body=`<article class="prose post"><p class="eyebrow"><a href="/asic/">Bitcoin mining</a> · Last updated <time datetime="${ed}">${fmtDay(ed)}</time> · numbers recomputed ${esc(a.when)}</p><h1>Bitcoin hashprice today (${esc(a.mon)})</h1>
<p class="lead"><b>Short answer (${esc(a.dshort)}):</b> ${lead}</p>
${adjNote}
${qa.map(([id,q,ans,extra])=>`<h2 id="${id}">${esc(q)}</h2>\n<p><b>${/<a /.test(ans)?ans:esc(ans)}</b></p>\n${extra}`).join('\n')}
<p>More: <a href="/bitcoin-miner-break-even-power-price/">break-even power price by miner</a>, <a href="/cost-to-mine-1-btc/">cost to mine 1 BTC</a>, <a href="/asic/">ASIC profitability</a>, the <a href="/mining-calculator/">ASIC mining calculator</a> mining vs AI GPU per kW in the <a href="/energy-to-compute-index/">Energy-to-Compute Index</a>, and the <a href="/methodology/">methodology</a>.</p>
<p class="note">Network numbers are recomputed every time the site rebuilds (last: ${esc(a.when)}). Page text and hand-read sources last changed on the date at the top. Nothing here is financial advice.</p>
</article>`;
  const plain=t=>t.replace(/<[^>]+>/g,'');
  const ld={"@context":"https://schema.org","@graph":[
   {"@type":"TechArticle","headline":`Bitcoin hashprice today (${a.mon})`,"description":desc,"url":SITE+url,"datePublished":'2026-12-15',"dateModified":ed,"author":{"@type":"Organization","name":"joulemath","url":SITE+'/'},"publisher":{"@type":"Organization","name":"joulemath","url":SITE+'/'},"about":["Bitcoin hashprice","Bitcoin mining difficulty","Bitcoin mining profitability"]},
   {"@type":"BreadcrumbList","name":"Home / ASIC profitability / Bitcoin hashprice today","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":SITE+'/'},{"@type":"ListItem","position":2,"name":"ASIC profitability","item":SITE+'/asic/'},{"@type":"ListItem","position":3,"name":"Bitcoin hashprice today","item":SITE+url}]},
   {"@type":"FAQPage","mainEntity":qa.map(([,q,ans])=>({"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":plain(ans)}}))}]};
  fs.mkdirSync('dist'+url,{recursive:true});
  fs.writeFileSync('dist'+url+'index.html',a.page({title:`${title} | joulemath`,desc,url,ld,body}).replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script><\/head>/,(m,j)=>`<script type="application/ld+json">${j.replace(/</g,'\\u003c')}</script></head>`));
  console.log('hashprice: page',url,'title',title.length,'desc',desc.length,`$${hpPH.toFixed(2)}/PH/day`,`$${hpTH.toFixed(4)}/TH`,`${sats.toFixed(1)} sats/TH`,series?`series ${series.length} days, 30d ${ch30!=null?sg(ch30):'n/a'}`:'no series');
  return {url,d30};
}
