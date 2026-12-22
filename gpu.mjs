import {gitDate} from './dates.mjs';
import { build4090 } from './gpu4090.mjs';
import { build5090 } from './gpu5090.mjs';
import { buildA100 } from './gpuA100.mjs';
import { buildH200 } from './gpuH200.mjs';
import { buildRentBuy } from './gpuRentBuy.mjs';
import { buildHosts } from './gpuHosts.mjs';
// GPU pages: dist/gpu/<slug>/index.html + dist/gpu/index.html. Uses the page shell and hashprice from buildAsic.
// Every figure below is copied from a linked source on the date given; per-kW math is ours and labeled as such.
import fs from 'fs';
const SITE='https://joulemath.com';
const $=(n,d=2)=>(n<0?'-$':'$')+Math.abs(n).toFixed(d);
const NV='https://www.nvidia.com/en-us/data-center/h100/', NVPB='https://www.nvidia.com/content/dam/en-zz/Solutions/gtcs22/data-center/h100/PB-11133-001_v01.pdf';
const ORNN='https://data.ornn.com/', RP='https://www.runpod.io/pricing', LAM='https://lambda.ai/pricing', VAST='https://console.vast.ai/api/v0/bundles/';
const MC='https://massedcompute.com/pricing/', TOG='https://www.together.ai/pricing', NEB='https://nebius.com/prices', CW='https://www.coreweave.com/pricing';
// Rental prices, USD per GPU-hour, what renters pay.
const RENT=[
 ['Ornn Compute Price Index (OCPI-H100)',ORNN,'H100 SXM, page "Updated October 25, 2026 at 20:00 UTC", read Oct 26, 2026','$3.03','Index of executed trades'],
 ['RunPod Community Cloud',RP,'Page "Updated October 8, 2026", read Oct 26, 2026','$2.69','$1.99'],
 ['RunPod Secure Cloud',RP,'Same page','$3.99','$2.89'],
 ['Lambda on-demand, 1x GPU',LAM,'Read Oct 26, 2026, plus tax','$4.29','$3.29'],
 ['Lambda on-demand, 8x GPU',LAM,'Read Oct 26, 2026, plus tax','$3.99','Not listed'],
 ['Massed Compute, 1x H100 SXM5',MC,'Read Oct 26, 2026','$3.14','Not checked'],
 ['Together AI GPU clusters, on-demand',TOG,'Read Oct 26, 2026','$3.99','Not listed'],
 ['Nebius HGX H100, on-demand',NEB,'Read Oct 26, 2026','$4.50','Not listed'],
 ['CoreWeave HGX H100, 8 GPUs ($49.24/hr)',CW,'Read Oct 26, 2026; per GPU is our division','$6.16','Not checked'],
 ['Vast.ai marketplace, 1 GPU (low / median / high)',VAST,'API query Oct 26, 2026, 09:06 CET','$1.93 / $3.20 / $9.10 (4 offers)','No offers'],
];
// Fresh read, Dec 2, 2026 ~11:00 CET (raw in /workspace/h100-improve-1202). Nov 30 column from data/snapshots/2026-11-30.md.
// Vast: public offers API, rentable, not rented, on-demand, exactly 1 GPU. Ornn: data.ornn.com public daily index (settled 05:00 UTC).
const ORNNH='https://data.ornn.com/markets/h100-sxm', LAMC='https://lambda.com/pricing';
// [source, link, read, H100 SXM now, H100 SXM Nov 30, H100 PCIe now, also]
const NOW=[
 ['Ornn Compute Price Index (OCPI-H100), executed trades',ORNNH,'Settled Dec 1, 2026, read Dec 2','$2.87','$3.20 (settled Nov 29)','Not indexed','1 week -9.2% ($3.16 Nov 24), 1 month -5.0% ($3.02 Nov 1)'],
 ['Vast.ai marketplace, 1 GPU (low / median / high)',VAST,'API query Dec 2, 2026, 11:00 CET','$1.74 / $2.32 / $4.94 (4 offers)','$1.74 / $2.03 / $4.69 (6 offers)','$2.30 / $2.57 / $2.85 (4 offers)','H100 NVL $3.81 / $3.91 / $4.02 (2 offers)'],
 ['RunPod Community Cloud',RP,'Page "Updated December 1, 2026", read Dec 2','$2.69','$2.69','$1.99','H100 NVL $2.59'],
 ['RunPod Secure Cloud',RP,'Same page','$4.39','$4.39','$2.89','H100 NVL $3.19'],
 ['Lambda on-demand, 1x GPU',LAMC,'Read Dec 2, 2026, plus tax','$4.89','$4.89','$3.79','8x $4.59, 4x $4.69, 2x $4.79 per GPU'],
 ['Lambda 1-Click Clusters, 2 weeks to 1 year',LAMC,'Same page','$6.16 (16 GPUs), $5.54 (256)','$6.16 / $5.54','Not listed','64 GPUs $5.85'],
];
// Ornn vs Vast gap: [date, ornn settled (date), vast median (offers), source]
const GAP=[
 ['Nov 23, 2026',2.91,'Nov 22',2.33,5,'data/snapshots/2026-11-23.md'],
 ['Nov 30, 2026',3.20,'Nov 29',2.03,6,'data/snapshots/2026-11-30.md'],
 ['Dec 2, 2026',2.87,'Dec 1',2.32,4,'live read today'],
];
// GPU hub table, Dec 21, 2026 (data/snapshots/2026-12-21.md): [gpu, vast median (offers), runpod community, runpod secure, lambda, ornn settled Dec 20, clore median open 1-GPU offer]
const CLM='https://api.clore.ai/v1/marketplace';
const HUB=[
 ['B300','Not checked','Removed (Dec 15)','$9.29','$9.50 (SXM6)','$10.36','Not checked'],
 ['B200','$7.50 (3 offers)','Removed (Dec 15)','$8.99','1x $7.99, 8x $7.69','$7.87','Not checked'],
 ['<a href="/gpu/h200/">H200</a>','$4.08 (5 offers)','Removed (Dec 15)','$5.29','Not listed','$5.21','Not checked'],
 ['<a href="/gpu/h200/#nvl">H200 NVL</a>','$4.00 (22 offers)','Not listed','Not listed','Not listed','Not indexed','Not checked'],
 ['GH200','Not checked','Not listed','Not listed','$2.59','Not checked','Not checked'],
 ['<a href="/gpu/h100/">H100 SXM</a>','$2.36 (6 offers)','Removed (Dec 15)','$4.39','1x $4.89, 8x $4.59','$2.63','Not checked'],
 ['H100 NVL','$3.38 (5 offers)','Removed (Dec 15)','$3.19','Not checked','Not indexed','Not checked'],
 ['H100 PCIe','$2.60 (5 offers)','Removed (Dec 15)','$2.89','$3.79','Not indexed','Not checked'],
 ['<a href="/gpu/a100/">A100 SXM</a>','$0.74 (33 offers)','Removed (Dec 15)','$2.19','8x 80 GB $3.19','$0.87','Not checked'],
 ['<a href="/gpu/a100/">A100 PCIe</a>','$0.87 (27 offers)','Removed (Dec 15)','$2.09','40 GB $1.99','Not indexed','Not checked'],
 ['RTX PRO 6000','Not checked','Removed (Dec 15)','$2.69','Not checked','$1.47 (WS)','Not checked'],
 ['L40S','$0.67 (10 offers)','Removed (Dec 15)','$1.09','Not checked','Not indexed','Not checked'],
 ['<a href="/gpu/rtx-5090/">RTX 5090</a>','$0.60 (64 offers)','Removed (Dec 15)','$1.39','Not listed','$0.66','$0.63 ($15.00/day)'],
 ['<a href="/gpu/rtx-4090/">RTX 4090</a>','$0.40 (64 offers)','Removed (Dec 15)','$0.89','Not listed','Not indexed','$0.46 ($10.96/day)'],
 ['RTX 3090','$0.22 (63 offers)','Removed (Dec 15)','$0.50','Not listed','Not indexed','$0.21 ($5.00/day)'],
];
// Weekly index (our snapshots): [gpu, vast Dec 7, Dec 14, Dec 21, ornn settled Dec 6, Dec 13, Dec 20, what moved]
const WEEK=[
 ['H100 SXM','$3.47 (6)','$2.81 (8)','$2.36 (6)','$2.85','$2.85','$2.63','Ornn down 7.7% to $2.63. Vast median down 16% to $2.36 on 6 offers (10% under Ornn). RunPod dropped Community Cloud from its pricing page on Dec 15; Secure stays $4.39.'],
 ['H200','$4.58 (4)','$4.92 (6)','$4.08 (5)','$5.92','$5.73','$5.21','Ornn down 9.1% to $5.21; Vast median down 17% to $4.08 on 5 offers.'],
 ['H200 NVL','$4.00 (19)','$4.00 (23)','$4.00 (22)','Not indexed','Not indexed','Not indexed','Flat at $4.00 across 22 open Vast offers.'],
 ['B200','$9.69 (3)','$7.76 (5)','$7.50 (3)','$8.60','$8.53','$7.87','Ornn down 7.7% to $7.87; Vast down 3.4% on 3 offers. Lambda added B300 SXM6 at $9.50; B200 unchanged at $7.69 to $7.99.'],
 ['A100 SXM','$0.80 (29)','$0.82 (24)','$0.74 (33)','$0.94','$0.92','$0.87','Ornn down 5.4% to $0.87; Vast down 10.7% on 33 offers.'],
 ['L40S','$0.77 (12)','$0.78 (11)','$0.67 (10)','Not indexed','Not indexed','Not indexed','Vast down 13.8% to $0.67 on 10 offers.'],
 ['RTX 5090','$0.602','$0.577','$0.598','$0.66','$0.67','$0.66','Vast up 3.6%, Ornn down 1.5%. Clore open-offer median jumped to $15.00/day (56% rented); Salad host average fell 3.5% to $0.2635/hr (Dec 13 to 19, 5th straight week down).'],
 ['RTX 4090','$0.430','$0.403','$0.404','Not indexed','Not indexed','Not indexed','Vast flat. Salad host average fell 17.4% to $0.1635/hr (Dec 13 to 19, 5th straight week down, ~$40/mo net at US power).'],
 ['RTX 3090','$0.219','$0.216','$0.216','Not indexed','Not indexed','Not indexed','Vast flat at $0.22. Clore median up to $5.00/day with 63% of 3090 servers rented; Salad rose 11.9% to $0.0881/hr.'],
];
const UTIL=0.7, W=1000; // our assumptions: 70% of hours rented, 1,000 W per H100 SXM incl. its server share
const RATES=[['Ornn index',2.87],['RunPod Community',2.69],['Vast median',2.32]];
const PRICES=[0.04,0.06,0.08,0.10];
const BUY=36125, LIFE=4;
export function buildGpu(a){
  const gross=r=>r*24*UTIL*(1000/W), pw=p=>24*p;
  const btcKw=1000/13.5*a.hp; // 1 kW of S21 XP at Bitmain's 13.5 J/TH
  const tbl=`<table><thead><tr><th>Power price</th>${RATES.map(([n,r])=>`<th>${n} $${r.toFixed(2)}/hr</th>`).join('')}</tr></thead><tbody>
<tr><td>Gross / kW / day</td>${RATES.map(([n,r])=>`<td>${$(gross(r))}</td>`).join('')}</tr>
${PRICES.map(p=>`<tr${p===0.06?' class="hl"':''}><td>Net at $${p.toFixed(2)}/kWh</td>${RATES.map(([n,r])=>`<td><b>${$(gross(r)-pw(p))}</b></td>`).join('')}</tr>`).join('\n')}</tbody></table>`;
  const OR=2.87, ornnNet=gross(OR)-pw(0.06);
  const deprHr=BUY/(LIFE*365*24);
  const gapPct=(o,v)=>Math.round((1-v/o)*100);
  const [gN,gO]=[GAP[2],GAP[1]];
  const calc=`/?gpuw=1000&amp;rate=${OR}&amp;gprice=36125&amp;util=70`;
  const url='/gpu/h100/';
  const title='What does an H100 cost to rent per hour? (Dec 2026)';
  const desc='H100 rent per hour on Dec 2, 2026: RunPod $2.69 to $4.39, Lambda $4.89, Vast.ai median $2.32 (4 offers), Ornn trade index $2.87. Dated, sourced, with math.';
  const body=`<article class="prose post"><p class="eyebrow"><a href="/gpu/">GPUs</a></p><h1>What does an H100 cost to rent per hour?</h1>
<p class="eyebrow">Last updated <time datetime="2026-12-02">December 2, 2026</time></p>
<p class="lead"><b>Short answer:</b> on December 2, 2026 one H100 SXM rents for <b>$2.69 an hour on RunPod Community</b>, <b>$4.39 on RunPod Secure</b> (<a href="${RP}">RunPod</a>, page dated Dec 1) and <b>$4.89 on Lambda</b> (1x, <a href="${LAMC}">lambda.com</a>). The cheapest single H100 SXM offers on <a href="${VAST}">Vast.ai</a> had a median of <b>$2.32</b> across only 4 offers. The <a href="${ORNNH}">Ornn index</a> of executed trades settled at <b>$2.87</b> on December 1.</p>
<h2 id="price-now">How much does an H100 cost per hour right now?</h2>
<p>About $2.30 to $4.90 per GPU-hour on December 2, 2026: $2.32 Vast.ai median (4 offers), $2.69 RunPod Community, $2.87 Ornn trade index (settled Dec 1), $4.39 RunPod Secure and $4.89 Lambda 1x. Sources and read times are in the table.</p>
<table><thead><tr><th>Source</th><th>Read</th><th>H100 SXM, Dec 2</th><th>H100 SXM, Nov 30</th><th>H100 PCIe, Dec 2</th><th>Also</th></tr></thead><tbody>
${NOW.map(([n,u,d,s,o,p,x])=>`<tr><td><a href="${u}">${n}</a></td><td>${d}</td><td>${s}</td><td>${o}</td><td>${p}</td><td>${x}</td></tr>`).join('\n')}
</tbody></table>
<p class="note">Renter prices per GPU-hour, plus tax where the provider says so. Our Vast query: rentable, not rented, on-demand, exactly one GPU; all 4 SXM offers today were verified hosts. Thin sample, so the Vast median moves a lot day to day. Nov 30 column: our <a href="https://github.com/PierreCorbin/joulemath/blob/main/data/snapshots/2026-11-30.md">Nov 30 snapshot</a> (same sources, read 09:06 CET). RunPod and Lambda did not change between the two reads. Other GPUs side by side: <a href="/gpu/">GPU rental prices</a>. Cheaper, older card: <a href="/gpu/a100/">A100</a>.</p>
<p class="hint"><a href="/go/vast?c=gpu-h100&amp;p=rent" rel="sponsored nofollow">See live H100 offers on Vast.ai</a> (affiliate link, we may earn a referral fee).</p>
<h2 id="trade-vs-ask">How far are real H100 trades above the cheapest asks?</h2>
<p>On December 2, 2026 the Vast.ai median single H100 SXM ask ($${gN[3].toFixed(2)}, ${gN[4]} offers) was about ${gapPct(gN[1],gN[3])}% under the Ornn trade index ($${gN[1].toFixed(2)}, settled Dec 1). On November 30 the gap was about ${gapPct(gO[1],gO[3])}% ($${gO[3].toFixed(2)} vs $${gO[1].toFixed(2)}).</p>
<table><thead><tr><th>Read</th><th>Ornn settled</th><th>Vast median (offers)</th><th>Gap: 1 - Vast / Ornn</th><th>Source</th></tr></thead><tbody>
${GAP.map(([d,o,od,v,n,src])=>`<tr><td>${d}</td><td>$${o.toFixed(2)} (${od})</td><td>$${v.toFixed(2)} (${n})</td><td>1 - ${v.toFixed(2)} / ${o.toFixed(2)} = <b>${((1-v/o)*100).toFixed(1)}%</b></td><td>${src.startsWith('data/')?`<a href="https://github.com/PierreCorbin/joulemath/blob/main/${src}">${d.slice(0,6)} snapshot</a>`:src}</td></tr>`).join('\n')}
</tbody></table>
<p>Why the gap: Ornn indexes trades that actually went through. Vast shows open asks from a handful of single machines, so one cheap listing can drag the median down and one rental can pull it back up. The gap went from ~20% to ~37% and back to ~19% in ten days, mostly from Vast moving.</p>
<p>What it means: if you rent, a cheap Vast ask can undercut the trade price, but there are only a few. If you host, plan on the trade price and real utilization, not the cheapest ask. Host side numbers: <a href="/gpu/host-earnings/">what GPU hosts earn per GPU</a>.</p>
<h2 id="specs">What are the H100 SXM and PCIe specs?</h2>
<p>NVIDIA lists the H100 SXM at up to 700 W and 3.35 TB/s of memory bandwidth, and the H100 PCIe at 350 W and 2,000 GB/s, both with 80 GB of memory. A full server draws more per GPU; we assume about 1,000 W per SXM GPU all-in.</p>
<table><thead><tr><th></th><th>H100 SXM</th><th>H100 PCIe</th></tr></thead><tbody>
<tr><td>Max TDP</td><td>Up to 700 W (configurable)</td><td>350 W</td></tr>
<tr><td>Memory</td><td>80 GB</td><td>80 GB HBM2e</td></tr>
<tr><td>Memory bandwidth</td><td>3.35 TB/s</td><td>2,000 GB/s</td></tr>
<tr><td>FP8 Tensor Core</td><td>3,958 teraFLOPS*</td><td>Not covered here</td></tr>
</tbody></table>
<p class="note">SXM: <a href="${NV}">NVIDIA H100 product page</a>, read Oct 22, 2026 (*with sparsity, per NVIDIA's footnote). PCIe: <a href="${NVPB}">NVIDIA H100 PCIe product brief PB-11133-001</a> (maximum TDP 350 W). The current NVIDIA page lists the H100 NVL (350 to 400 W) as its PCIe option. PCIe rents for less: $1.99 vs $2.69 on RunPod Community (page dated Dec 1, 2026).</p>
<h2 id="per-kw">What does one kW of H100 earn per day?</h2>
<p>About ${$(gross(OR))} gross per kW per day at the $${OR.toFixed(2)} Ornn rate (settled December 1, 2026) and 70% of hours rented, or about ${$(ornnNet)} after $0.06/kWh power (our math). That is renter price, before platform cut and hardware.</p>
<p>Our assumptions, not sourced: about 1,000 W per H100 SXM including its share of the server (so 1 kW is one GPU), rented 70% of hours, power paid for all 24 hours.</p>
${tbl}
<p class="note">Gross = rate × 24 × 70%. Net = gross minus 24 kWh of power. No platform cut, hosting, cooling markup or hardware cost. Our arithmetic on the Dec 2 prices above.</p>
<h2 id="vs-btc">Does H100 rental beat Bitcoin mining per kW?</h2>
<p>On gross revenue per kW, yes by a wide margin: about ${$(gross(OR))} a day for a kW of H100 at the Ornn rate vs about ${$(btcKw)} for a kW of Antminer S21 XP at the current hashprice (13.5 J/TH, <a href="https://support.bitmain.com/hc/en-us/articles/35383015643673-S21-XP-Specifications">Bitmain</a>; our math). But a GPU kW needs far more hardware money and only earns when rented, while an ASIC earns every hour it is on.</p>
<p class="note">${a.dataLine}</p>
<h2 id="rent-vs-buy">Should you rent or buy an H100?</h2>
<p>Rent, unless you keep the GPU busy most hours for years. An 8x H100 SXM server was listed at $289,000 on Oct 13, 2026 (<a href="https://gygo.com/buy/">GYGO</a>), about $36,125 per GPU, or about ${$(deprHr)} per GPU-hour over 4 years (our assumption) before power, hosting or financing, vs $2.69 to $2.87 an hour to rent today.</p>
<p>Mercatus puts typical 8x servers at $250,000 to $320,000 (<a href="https://www.mercatus-ai.com/blog/h100-server-price">Mercatus</a>), so about $31,250 to $40,000 per GPU. If you are a host with cheap power, the gap between that ~${$(deprHr)} hardware cost and a ~$3 rental rate is the business, and utilization decides whether you see it. Full math: <a href="/gpu/rent-vs-buy-h100/">rent vs buy an H100</a>.</p>
<div class="callout"><b>Run your own numbers or check a live Vast.ai machine.</b> The calculator is preloaded with 1,000 W, the Ornn $${OR.toFixed(2)} rate, $36,125 per GPU and 70% utilization. Or enter your Vast.ai <code>machine_id</code> in <a href="/fleet/">Fleet Check</a> to pull live GPU occupancy and 36-month net returns.<br><a class="btn" href="${calc}">Open the per-kW calculator <span aria-hidden="true">→</span></a> <a class="btn ghost" href="/fleet/" style="margin-left:.4rem">Benchmark Vast.ai machine ID <span aria-hidden="true">→</span></a></div>
<h2 id="price-oct">What did an H100 cost on October 26, 2026?</h2>
<p>On October 26, 2026 fixed on-demand H100 SXM prices ran from $2.69 (RunPod Community) to $6.16 per GPU (CoreWeave 8x box), and the Ornn index stood at $3.03. Our earlier read, kept so you can see the move.</p>
<table><thead><tr><th>Source</th><th>Date</th><th>H100 SXM</th><th>H100 PCIe</th></tr></thead><tbody>
${RENT.map(([n,u,d,s,p])=>`<tr><td><a href="${u}">${n}</a></td><td>${d}</td><td>${s}</td><td>${p}</td></tr>`).join('\n')}
</tbody></table>
<p class="note">Earlier reads are kept as dated archives: <a href="/blog/gpu-rental-prices-h100-h200-a100-rtx-4090-october-2026/">October 21 and November 3, 2026</a> (Vast.ai single H100 SXM median $2.20, then $2.40) and <a href="/blog/h100-price-per-hour-across-clouds-october-26-2026/">October 26, 2026 across 7 clouds</a>. Week-by-week medians for every GPU are on the <a href="/gpu/">weekly GPU rent index</a>.</p>
<p>Related: <a href="/gpu/rent-vs-buy-h100/">rent vs buy an H100</a> · <a href="/gpu/host-earnings/">what GPU hosts earn per GPU</a> · <a href="/gpu/h200/">H200 rent price and H200 vs H100</a> · <a href="/">mine vs AI calculator</a> · <a href="/guides/rent-out-your-gpu/">rent out your own GPU</a> · <a href="/methodology/#sources-gpu">GPU defaults and sources</a> · <a href="/asic/">ASIC profitability by model</a>.</p>
<p class="note">Prices change constantly; this page is updated by hand, last on December 2, 2026. Nothing here is financial advice.</p>
<!--signup--></article>
<section class="cta"><div><h2>Renting out H100s?</h2><p>Connect Vast.ai to Flash to track earnings, fees and payouts by machine. Get help with payments and sync to QuickBooks in one click.</p></div><a class="btn" rel="nofollow" href="/go/flash?c=gpu-h100&amp;p=cta&amp;op=ai_gpu">See Flash for compute providers <span aria-hidden="true">→</span></a></section>`;
  // FAQPage JSON-LD from the page's own question H2s and the first paragraph under each (same as ASIC pages, f6ec0fd).
  const unesc=t=>t.replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim().replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
  const qa=[...body.matchAll(/<h2 id="[^"]+">([^<]*\?)<\/h2>\s*<p>([\s\S]*?)<\/p>/g)].map(x=>[unesc(x[1]),unesc(x[2])]).filter(([q,a])=>a.length>40);
  const ld={"@context":"https://schema.org","@graph":[{"@type":"WebPage","name":title,"description":desc,"url":SITE+url,"dateModified":'2026-12-02',"breadcrumb":{"@type":"BreadcrumbList","name":"Home / GPU rental prices / NVIDIA H100","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":SITE+'/'},{"@type":"ListItem","position":2,"name":"GPU rental prices","item":SITE+'/gpu/'},{"@type":"ListItem","position":3,"name":"NVIDIA H100","item":SITE+url}]}},
   {"@type":"FAQPage","mainEntity":qa.map(([q,a])=>({"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}}))}]};
  fs.mkdirSync('dist'+url,{recursive:true});fs.writeFileSync('dist'+url+'index.html',a.page({title:`${title} | joulemath`,desc,url,ld,body}));
  const hubFaq=[['faq-h100','How much does it cost to rent an H100 per hour?','On December 21, 2026 one H100 SXM rented for a median $2.36 an hour on Vast.ai (6 offers, a thin sample), $4.39 on RunPod Secure (RunPod removed Community Cloud from its pricing page on December 15) and $4.89 on Lambda (1x GPU, published list; 8x is $4.59 per GPU). The Ornn index of executed trades settled at $2.63 on December 20, down 7.7% in a week.'],
   ['faq-week','Are GPU rental prices going up or down this week?','Down across every indexed data-center GPU. From December 13 to 20, 2026 the Ornn index fell 7.7% for the H100 (to $2.63), 9.1% for the H200 (to $5.21), 7.7% for the B200 (to $7.87), 3.3% for the B300 (to $10.36) and 5.4% for the A100 (to $0.87). RunPod dropped Community Cloud from its pricing page on December 15 while keeping Secure prices unchanged, and Lambda added B300 SXM6 at $9.50. On gaming cards, Salad host averages fell for a fifth straight week (4090 down 17.4% to $0.1635/hr), while Clore utilization jumped to 56.3%.'],
   ['faq-cheapest','What is the cheapest GPU to rent?','Of the cards in the table, the RTX 3090: a median $0.22 an hour on Vast.ai and $0.21 on Clore ($0.50 on RunPod Secure) on December 21, 2026. For data-center GPUs, an A100 SXM had a Vast.ai median of $0.74 (33 offers) and an Ornn trade index of $0.87.'],
   ['faq-b200','How much does a B200 cost to rent?','On December 21, 2026 RunPod listed the B200 at $8.99 an hour on Secure Cloud. Lambda listed $7.99 for 1x and $7.69 per GPU for 8x (and added B300 SXM6 at $9.50). Vast.ai had 3 single-GPU on-demand offers, $7.50 to $9.07, median $7.50. The Ornn B200 index settled at $7.87 on December 20, down 7.7% in a week.'],
   ['faq-why-differ','Why do GPU rental prices differ so much between providers?','Vast.ai and Clore are marketplaces where hosts set their own prices, so rates move with supply and how many cards are already rented. RunPod Secure Cloud and Lambda post fixed on-demand data-center prices. Ornn is an index of executed trades, not a list price.'],
   ['faq-rent-out','Can I rent out my own GPU?','Yes, if it is a gaming card on Salad, or a dedicated Linux box on Vast.ai or Clore. RunPod removed Community Cloud from its pricing page in December 2026. What a 4090, 5090 or 3090 keeps after power is in our guide to renting out your GPU.']];
  const hubBody=`<div class="prose post"><p class="eyebrow">GPU rental prices · Updated December 21, 2026</p><h1>GPU rental prices per hour: H100, H200, B200, A100, RTX 5090, 4090</h1>
<p class="lead"><b>Short answer (Dec 21, 2026):</b> one <b>H100 SXM</b> rents for <b>$2.36 to $4.89 an hour</b> (Vast.ai median $2.36 on 6 offers, RunPod Secure $4.39, Lambda 1x $4.89), an <b>H200</b> for $4.08 to $5.29, a <b>B200</b> for $7.50 to $8.99 and an <b>RTX 4090</b> for $0.40 to $0.89. The <a href="${ORNN}">Ornn index</a> of real trades fell across every data-center GPU this week, settling December 20 at <b>$2.63</b> for the H100 (-7.7%) and $5.21 for the H200 (-9.1%). Every price below is per GPU-hour, dated and linked.</p>
<p class="note">Last updated December 21, 2026. We re-read every source each week and keep the old reads, so this page doubles as a weekly GPU rent index.</p>
<h2 id="prices">How much does it cost to rent a GPU per hour?</h2>
<table><thead><tr><th>GPU</th><th><a href="${VAST}">Vast.ai</a> median, 1 GPU</th><th><a href="${RP}">RunPod</a> Community</th><th>RunPod Secure</th><th><a href="${LAM}">Lambda</a></th><th><a href="${ORNN}">Ornn index</a></th><th><a href="${CLM}">Clore</a> median, 1 GPU</th></tr></thead><tbody>
${HUB.map(r=>`<tr>${r.map((c,k)=>k?`<td>${c}</td>`:`<td><b>${c}</b></td>`).join('')}</tr>`).join('\n')}
</tbody></table>
<p class="note">What renters pay, USD per GPU-hour, read December 21, 2026. Vast.ai: our query of its public offers API at 09:03 CET, rentable, on-demand, exactly one GPU; offer counts stop at 64, and anything under about 10 offers is a thin, noisy sample. RunPod: pricing page dated December 15, 2026, read 09:02 CET (Community Cloud is no longer listed in RunPod's pricing schema). Lambda: on-demand, plus tax, read 09:02 CET (added B300 SXM6 at $9.50); no H200 instance listed. Ornn: OCPI settlement prices for December 20, 2026 (free-tier index). Clore: median listed price of open single-GPU servers from its public marketplace API at 09:02 CET, per day divided by 24 (our math). "Not checked" means we did not read that price, not that it does not exist.</p>
<h2 id="weekly">How did GPU rental prices move this week?</h2>
<p>Broad repricing down across data-center GPUs. From December 13 to December 20, the Ornn H100 index dropped 7.7% ($2.85 to $2.63), H200 fell 9.1% ($5.73 to $5.21), B200 fell 7.7% ($8.53 to $7.87) and A100 fell 5.4% ($0.92 to $0.87). RunPod removed Community Cloud from its pricing page on December 15 while keeping Secure Cloud unchanged, and Lambda added B300 SXM6 at $9.50. Our three weekly reads side by side:</p>
<table><thead><tr><th>GPU</th><th>Vast Dec 7</th><th>Vast Dec 14</th><th>Vast Dec 21</th><th>Ornn Dec 6</th><th>Ornn Dec 13</th><th>Ornn Dec 20</th><th>What moved</th></tr></thead><tbody>
${WEEK.map(r=>`<tr>${r.map((c,k)=>k?`<td>${c}</td>`:`<td><b>${c}</b></td>`).join('')}</tr>`).join('\n')}
</tbody></table>
<p class="note">Vast medians (offer count in brackets) from our snapshots of December 7, December 14 and December 21, 2026, same filter each time; Ornn settles from its <a href="https://data.ornn.com/api/public-index/gpu/H100%20SXM/index-history">index history</a>. Percent changes are our math. On Clore, 56.3% of 3,112 listed servers were rented at the December 21 read (43.2% on December 14, 35.4% on December 7). Salad host averages are from its <a href="https://cdn.salad.com/site-data/earning-rates.json">earning rates</a> for December 13 to 19. Raw reads: <a href="https://github.com/PierreCorbin/joulemath/tree/main/data/snapshots">data/snapshots on GitHub</a>.</p>
<h2 id="pages">Which GPUs have full pages?</h2>
<ul><li><a href="${url}">NVIDIA H100 rental price per hour</a>: SXM vs PCIe specs, Ornn, RunPod, Lambda and Vast.ai prices, and profit per kW.</li><li><a href="/gpu/rent-vs-buy-h100/">Rent vs buy an H100</a>: what owning costs per GPU-hour, the utilization where buying wins, and host payback.</li><li><a href="/gpu/host-earnings/">What GPU hosts earn per GPU</a>: host rates per hour on Vast, Clore and Salad, platform fees, how often cards get rented and monthly net after power.</li><li><a href="/gpu/h200/">NVIDIA H200 rental price per hour</a>: RunPod, Vast.ai, Nebius and Ornn prices, why the trade index runs higher, H200 vs H100, and profit per kW.</li><li><a href="/gpu/a100/">NVIDIA A100 rental price per hour</a>: SXM vs PCIe specs, Ornn, RunPod, Lambda and Vast.ai prices, and profit per kW.</li><li><a href="/gpu/rtx-4090/">NVIDIA RTX 4090</a>: Vast.ai, RunPod, Clore and SaladCloud prices, used card prices, power cost and owner payback.</li><li><a href="/gpu/rtx-5090/">NVIDIA RTX 5090 rent price per hour</a>: Vast.ai, RunPod, Ornn, Clore and SaladCloud prices, what a 5090 host earns, used card prices and payback.</li></ul>
<p>Own a gaming card? <a href="/guides/rent-out-your-gpu/">What renting out an RTX 4090, 5090 or 3090 earns after power</a>, and <a href="/gpu/host-earnings/">what hosts keep per GPU on Vast, Clore and Salad</a>. Or compare against mining in the <a href="/">per-kW calculator</a>, see the weekly <a href="/energy-to-compute-index/">Energy-to-Compute Index</a>, and check what the same kilowatts earn on the <a href="/asic/">ASIC pages</a>.</p>
<h2 id="notes">GPU price notes and archives</h2><ul><li>Current H100 price: <a href="/gpu/h100/">NVIDIA H100 rental price per hour</a></li><li>Archive: <a href="/blog/h100-price-per-hour-across-clouds-october-26-2026/">H100 price per hour across 7 clouds (October 26, 2026)</a></li><li>Archive: <a href="/blog/gpu-rental-prices-h100-h200-a100-rtx-4090-october-2026/">GPU rental prices on October 21 and November 3, 2026</a></li><li><a href="/blog/hashprice-vs-gpu-rent-what-1-kw-earns-this-week/">Hashprice vs GPU rent: what 1 kW earns</a></li><li><a href="/blog/bitcoin-miners-pivot-to-ai-hosting-deals-and-why/">Bitcoin miners pivot to AI hosting: the deals and why</a></li></ul>
<h2 id="faq">FAQ</h2>
${hubFaq.map(([id,q,a])=>`<h3 id="${id}">${q}</h3>\n<p>${a}</p>`).join('\n')}
<p>Already hosting GPUs? Benchmark a Vast.ai machine in <a href="/fleet/">Fleet Check</a>.</p></div>
`;
  const hubLd={"@context":"https://schema.org","@graph":[{"@type":"CollectionPage","name":"GPU rental prices per hour","url":SITE+'/gpu/',"dateModified":'2026-12-21',"breadcrumb":{"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":SITE+'/'},{"@type":"ListItem","position":2,"name":"GPU rental prices","item":SITE+'/gpu/'}]}},
   {"@type":"FAQPage","mainEntity":hubFaq.map(([,q,a])=>({"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}}))}]};
  fs.writeFileSync('dist/gpu/index.html',a.page({title:'GPU rental prices per hour, Dec 2026: H100, H200, B200, RTX 5090',desc:'GPU rent per hour, Dec 21, 2026: H100 $2.36 to $4.89, H200 $4.08 to $5.29, B200 $7.50 to $8.99, plus A100, RTX 5090 and 4090. Weekly moves, every price dated.',url:'/gpu/',ld:hubLd,body:hubBody}));
  // /calculators/ (static src page): dated short answer, question H2s and FAQPage, filled at build from live hashprice and the Dec 14 GPU read above.
  {const cf='dist/calculators/index.html';let ch=fs.readFileSync(cf,'utf8');const xp=a.models.find(o=>o.m.slug==='antminer-s21-xp');
   const esc=t=>t.replace(/&/g,'&amp;').replace(/"/g,'&quot;');
   const cdesc=`${a.dshort}: hashprice ${$(a.hp,4)}/TH/s/day, an S21 XP breaks even near $${xp.be.toFixed(3)}/kWh, an H100 rents for $2.36/hr median on Vast.ai. Free ASIC, GPU and per-kW calculators.`;
   const cfaq=[['faq-asic','Is there a free ASIC mining profitability calculator?',`Yes. The joulemath ASIC calculator uses live hashprice from the mempool.space API (${$(a.hp,4)} per TH/s per day on ${a.dshort}) and gives daily profit, break-even power price and payback for 10 Antminer and WhatsMiner models. At that hashprice one Antminer S21 XP grosses about ${$(xp.rev)} a day and breaks even near $${xp.be.toFixed(3)}/kWh.`],
    ['faq-mine-vs-gpu','How do I compare Bitcoin mining vs renting GPUs?',`Use the per-kW calculator on the home page. It puts one kW of ASICs next to one kW of rented GPUs at your power price. For scale, one kW of S21 XP grosses about ${$(1000/13.5*a.hp)} a day at today's hashprice, while one H100 SXM rents for $2.69 an hour on RunPod Community (read November 20, 2026).`],
    ['faq-data','Do the calculators store my data?','No. The calculators run in your browser. Fleet Check keeps your Bitcoin addresses and Vast.ai machine IDs only in your browser (localStorage), not on any server, and the code is open source on GitHub.']];
   const cans=`<p class="lead"><b>Short answer (${a.dshort}):</b> at a hashprice of <b>${$(a.hp,4)} per TH/s per day</b> (<a href="https://mempool.space/docs/api">mempool.space</a>), one Antminer S21 XP grosses about <b>${$(xp.rev)} a day</b> and breaks even near <b>$${xp.be.toFixed(3)}/kWh</b>. One H100 SXM rents for <b>$2.69 an hour</b> on <a href="${RP}">RunPod Community</a> (read November 20, 2026). Pick a calculator below to run your own numbers.</p><p class="note">${a.updated}. Hashprice refreshes on every rebuild; GPU prices are read by hand and dated.</p>`;
   const cbody=`<h2 id="which">Which calculator should I use?</h2><ul><li>Running ASICs: the <a href="/mining-calculator/">ASIC profitability calculator</a>, or a model page like the <a href="/asic/#antminer-s21-xp">S21 XP</a> or <a href="/asic/antminer-s19j-pro/">S19j Pro</a>.</li><li>Deciding between mining and AI: the <a href="/">mine vs AI per-kW calculator</a>, then the <a href="/gpu/">weekly GPU rent index</a> and <a href="/gpu/h200/">H200</a> or <a href="/gpu/a100/">A100</a> prices.</li><li>Already running machines: <a href="/fleet/">Fleet Check</a> for BTC payout addresses and Vast.ai machine IDs.</li><li>Checking a site: <a href="/power-prices/">industrial power prices by country</a>.</li></ul>
<h2 id="faq">Calculator FAQ</h2>
${cfaq.map(([id,q,t])=>`<h3 id="${id}">${q}</h3><p>${t}</p>`).join('\n')}`;
   const cld={"@context":"https://schema.org","@graph":[{"@type":"CollectionPage","name":"Free Bitcoin mining and GPU rental calculators","url":SITE+'/calculators/',"dateModified":gitDate(['gpu.mjs','src/calculators'])},{"@type":"FAQPage","mainEntity":cfaq.map(([,q,t])=>({"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":t}}))}]};
   for(const m of ['<!--calc-desc-->','<!--calc-ld-->','<!--calc-answer-->','<!--calc-faq-->'])if(!ch.includes(m))throw new Error('calculators marker missing '+m);
   ch=ch.replaceAll('<!--calc-desc-->',esc(cdesc)).replace('<!--calc-ld-->',`<script type="application/ld+json">${JSON.stringify(cld).replace(/</g,'\\u003c')}</script>`).replace('<!--calc-answer-->',cans).replace('<!--calc-faq-->',cbody);
   fs.writeFileSync(cf,ch);}
  build4090(a);build5090(a);buildA100(a);buildH200(a);buildRentBuy(a);buildHosts(a);console.log('gpu: pages 8');
}
