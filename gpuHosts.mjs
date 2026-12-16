// GPU host earnings page: dist/gpu/host-earnings/index.html. Cross-platform rate table for people renting out GPUs.
// Every figure is copied from the Dec 16, 2026 10:55 CET read in data/snapshots/2026-12-16-hosts.md (Vast, Clore, Salad, RunPod, EIA);
// Nov 30 comparison numbers from data/snapshots/2026-11-30.md. Host estimates and monthly math are ours and labeled.
// Editorial page: no Flash pitch or CTA box here (GTM ask, Nov 16).
import fs from 'fs';
import {gitDate,stamp,fmtDay} from './dates.mjs';
const SITE='https://joulemath.com';
const $=(n,d=2)=>(n<0?'-$':'$')+Math.abs(n).toFixed(d);
const $0=n=>(n<0?'-$':'$')+Math.abs(Math.round(n)).toLocaleString('en-US');
const pct=(a,b)=>{const p=Math.round(100*(a/b-1));return (p>0?'+':'')+p+'%';};
const VAST='https://console.vast.ai/api/v0/bundles/', VASTA='https://vast.ai/article/how-much-money-can-you-earn-renting-out-your-gpu-on-vast-ai', VASTJ='https://vast.ai/article/june-2024-product-update', VASTV='https://docs.vast.ai/host/verification-stages';
const CLM='https://api.clore.ai/v1/marketplace', CLD='https://clore.ai/api-docs', CLF='https://docs.clore.ai/for-renters/fee-structure';
const SER='https://salad.com/earning-rates/', SERJ='https://cdn.salad.com/site-data/earning-rates.json';
const RPD='https://github.com/runpod/docs/blob/72e717d5/hosting/overview.mdx', RP='https://www.runpod.io/pricing';
const EIA='https://www.eia.gov/electricity/monthly/epm_table_grapher.php?t=table_5_06_a';
const D='Dec 16, 2026', DL='December 16, 2026', T='10:55 CET', P='Nov 30, 2026';
// Salad earning-rates.json updatedAt 2026-12-16T08:07:47Z, window Dec 9 to 15. Clore overall: servers listed, rented at read time.
const SW='Dec 9 to 15', SU='Dec 16, 2026, 09:07 CET', CLALL=[2995,1134], CLALL_P=[2935,1115];
const VCUT=1.25, CL_CLORE=0.95, CL_USD=0.80; // Vast "about 25% above what hosts earn"; Clore fee doc: host gets 95 (CLORE) or 80 (BTC/USDT/USDC) of 100
const US=0.1817, W=600, IDLE=100, H=720; // EIA September 2026 (released Nov 24, 2026); our assumptions: 600 W box while working, 100 W idle, 30 days
// Consumer cards. Clore: [listed servers, rented now, 1x open offers, median $/day]. Vast: [offers, renter median $/hr]. Salad: mean $/switched-on hr (Dec 9 to 15).
// Last field: Nov 30 read [Clore listed, rented, Vast renter median, Salad mean (Nov 22 to 28)] for the "what changed" table.
const CONS=[
 ['RTX 5090',[269,118,69,12.49],[64,0.5904],0.2811,[255,118,0.602,0.3083]],
 ['RTX 4090',[162,57,71,10.94],[64,0.4067],0.1846,[160,38,0.444,0.2275]],
 ['RTX 3090',[175,123,28,4.40],[64,0.2022],0.0877,[173,80,0.202,0.0918]],
 ['RTX 5080',[165,66,47,8.50],[46,0.2422],0.1373,[171,39,0.269,0.1515]],
 ['RTX 5070 Ti',[179,58,55,5.50],[43,0.1933],0.1012,[193,27,0.202,0.1157]],
];
// Data-center cards on Vast: [name, offers, low, median, high] renter $/hr.
const DC=[['H100 SXM',9,2.144,3.405,4.441],['H100 PCIe',3,1.873,2.536,2.669],['H100 NVL',5,3.116,3.402,4.539],['H200',5,3.560,4.208,5.264],['H200 NVL',21,3.016,4.002,5.073],['B200',7,5.001,7.502,9.690],['A100 SXM4 (40/80 GB mix)',22,0.407,0.736,1.371],['A100 PCIe (40/80 GB mix)',19,0.328,0.804,1.336],['L40S',8,0.589,0.655,0.762]];
const RPS={'RTX 5090':1.39,'RTX 4090':0.89,'RTX 3090':0.50}; // RunPod Secure Cloud, pricing page "Updated December 11, 2026", read Dec 16 10:57 CET
const clHr=c=>c[1][3]/24, vHr=c=>c[2][1]/VCUT;
const kwh=u=>(W*H*u+IDLE*H*(1-u))/1000;
const net=(rate,u,p=US)=>rate*H*u-kwh(u)*p;
const salNet=(s,p=US)=>s*H-W/1000*H*p;
export function buildHosts(a){
  const url='/gpu/host-earnings/';
  const ED=gitDate(['gpuHosts.mjs']), EDL=fmtDay(ED); // same file list as the sitemap lastmod (build.mjs srcFor)
  const g=n=>CONS.find(c=>c[0]===n);
  const c90=g('RTX 4090'), c50=g('RTX 5090'), c30=g('RTX 3090'), c70=g('RTX 5070 Ti');
  const title='What GPU hosts earn per GPU (Dec 2026): Vast.ai, Clore, Salad';
  const desc=`GPU host earnings on ${D}: an RTX 4090 keeps ${$(clHr(c90)*CL_USD)} to ${$(clHr(c90)*CL_CLORE)}/hr on Clore, ${$(vHr(c90))} on Vast.ai, ${$(c90[3])} on Salad. 5090, 3090, H100, fees, monthly net.`;
  const rateRows=CONS.map(c=>`<tr><td>${c[0]}</td><td>${$(c[1][3])}/day</td><td>${$(clHr(c)*CL_CLORE)} / ${$(clHr(c)*CL_USD)}</td><td>${$(c[2][1],3)} (${c[2][0]}${c[2][0]===64?', cap':''})</td><td><b>${$(vHr(c))}</b></td><td>${$(c[3],4)}</td></tr>`).join('\n');
  const dcRows=DC.map(d=>`<tr><td>${d[0]}</td><td>${d[1]}</td><td>${$(d[2])} to ${$(d[4])}</td><td>${$(d[3],3)}</td><td><b>${$(d[3]/VCUT)}</b></td></tr>`).join('\n');
  const utilRows=CONS.map(c=>`<tr><td>${c[0]}</td><td>${c[1][0]}</td><td>${c[1][1]}</td><td><b>${Math.round(100*c[1][1]/c[1][0])}%</b></td><td>${c[1][2]}</td></tr>`).join('\n');
  const pctAll=(Math.round(1000*CLALL[1]/CLALL[0])/10).toFixed(1), pctAllP=(Math.round(1000*CLALL_P[1]/CLALL_P[0])/10).toFixed(1), us=CONS.map(c=>({c,r:c[1][1]/c[1][0],p:Math.round(100*c[1][1]/c[1][0])})).sort((x,y)=>x.r-y.r), uLo=us[0], uHi=us[us.length-1];
  const chgRows=CONS.map(c=>{const p=c[4];return `<tr><td>${c[0]}</td><td>${$(p[3],4)}</td><td>${$(c[3],4)}</td><td>${pct(c[3],p[3])}</td><td>${$(p[2]/VCUT)}</td><td>${$(vHr(c))}</td><td>${pct(c[2][1],p[2])}</td><td>${Math.round(100*p[1]/p[0])}% to ${Math.round(100*c[1][1]/c[1][0])}%</td></tr>`;}).join('\n');
  const U=[0.25,0.5,0.8];
  const moRows=CONS.map(c=>{const r=clHr(c)*CL_USD;return `<tr><td>${c[0]}</td><td>${$(r,3)}</td>${U.map(u=>`<td>${$0(net(r,u))}</td>`).join('')}<td>${$0(net(vHr(c),0.5))}</td><td>${$0(salNet(c[3]))}</td></tr>`;}).join('\n');
  const v90=vHr(c90), v50=vHr(c50), n90_50=net(clHr(c90)*CL_USD,0.5), s90=salNet(c90[3]);
  const h100=DC[0], h200=DC[3];
  const all=CONS.flatMap(c=>[clHr(c)*CL_USD,clHr(c)*CL_CLORE,vHr(c)]), lo=Math.min(...all), hi=Math.max(...all);
  const sal20=CONS.map(c=>({c,n:salNet(c[3],0.20),be:c[3]/(W/1000)})), pos20=sal20.filter(x=>x.n>0).map(x=>x.c[0].replace('RTX ','')), neg20=sal20.filter(x=>x.n<=0).map(x=>x.c[0].replace('RTX ',''));
  const be50=Math.round(100*c50[3]/v50); // Vast beats Salad (gross) for a 5090 above this rented share
  const sDrop90=pct(c90[3],c90[4][3]).replace('-',''), sDrop50=pct(c50[3],c50[4][3]).replace('-',''); // sentence says "fell"
  const body=`<article class="prose post"><p class="eyebrow"><a href="/gpu/">GPUs</a></p><h1>What GPU hosts earn per GPU (Dec 2026): Vast.ai, Clore, Salad</h1>
<p class="lead"><b>Short answer:</b> on ${DL}, an <b>RTX 4090</b> host keeps about <b>${$(clHr(c90)*CL_USD)} to ${$(clHr(c90)*CL_CLORE)} an hour on Clore</b> (median list ${$(c90[1][3])}/day, <a href="${CLM}">Clore API</a>, after <a href="${CLF}">Clore fees</a>), about <b>${$(v90)} on Vast.ai</b> (renter median ${$(c90[2][1],3)} / 1.25, our estimate from <a href="${VASTA}">Vast's own 25% figure</a>) and <b>${$(c90[3],4)} per switched-on hour on Salad</b> (${SW} average, <a href="${SER}">Salad earning rates</a>). An <b>RTX 5090</b>: ${$(clHr(c50)*CL_USD)} to ${$(clHr(c50)*CL_CLORE)} on Clore, ${$(v50)} on Vast.ai, ${$(c50[3],4)} on Salad. Clore and Vast pay only while rented. An <b>H100 SXM</b> host on Vast keeps about <b>${$(h100[3]/VCUT)}</b> an hour (our estimate, ${h100[1]} offers).</p>
<p class="note">${stamp(ED)}. Prices read ${D}, ${T}. Host figures marked "our estimate" are our math on the linked numbers. Nothing here is financial advice.</p>
<table><thead><tr><th>Key number, ${D}</th><th>Value</th><th>Source</th></tr></thead><tbody>
<tr><td>RTX 4090 host, Vast.ai (our estimate)</td><td>${$(v90)}/hr while rented</td><td><a href="${VAST}">Vast API</a> ${T}, <a href="${VASTA}">Vast 25% note</a></td></tr>
<tr><td>RTX 4090 host, Clore (USD / CLORE paid)</td><td>${$(clHr(c90)*CL_USD)} / ${$(clHr(c90)*CL_CLORE)}/hr while rented</td><td><a href="${CLM}">Clore API</a> ${T}, <a href="${CLF}">fees</a></td></tr>
<tr><td>RTX 4090, Salad</td><td>${$(c90[3],4)}/switched-on hr (${SW})</td><td><a href="${SER}">Salad earning rates</a>, updated ${SU}</td></tr>
<tr><td>RTX 5090 host, Vast.ai / Salad</td><td>${$(v50)} / ${$(c50[3],4)} per hr</td><td><a href="${VAST}">Vast API</a>, <a href="${SER}">Salad</a></td></tr>
<tr><td>H100 SXM host, Vast.ai (our estimate)</td><td>${$(h100[3]/VCUT)}/hr while rented</td><td><a href="${VAST}">Vast API</a> ${T}</td></tr>
<tr><td>Clore servers rented right now</td><td>${pctAll}% of ${CLALL[0].toLocaleString('en-US')}</td><td><a href="${CLM}">Clore API</a> ${T}</td></tr>
<tr><td>US average home power</td><td>18.17 cents/kWh (Sep 2026)</td><td><a href="${EIA}">EIA Table 5.6.A</a>, released Nov 24, 2026</td></tr>
</tbody></table>
<h2 id="per-hour">How much does a GPU host earn per hour on Vast.ai, Clore and Salad?</h2>
<p>About ${$(lo)} to ${$(hi)} an hour while rented for a gaming or workstation card on ${D} (Vast API, Clore API, our estimate after fees). The table is what lands with the host, not what renters pay. Salad pays per switched-on hour instead, ${$(CONS[4][3],4)} to ${$(c50[3],4)} for these cards (${SW}).</p>
<table><thead><tr><th>GPU</th><th>Clore median list</th><th>Clore host $/hr, paid in CLORE / in USD or BTC</th><th>Vast renter median $/hr (offers)</th><th>Vast host $/hr, our estimate</th><th>Salad mean $/switched-on hr</th></tr></thead><tbody>
${rateRows}
</tbody></table>
<p class="note">Clore: median of single-GPU servers not rented at read time, <code>on_demand_usd</code> per day (<a href="${CLD}">Clore API docs</a>), divided by 24, times 95% or 80% (fees below). Vast: median of rentable, on-demand, single-GPU offers from the <a href="${VAST}">Vast public API</a>; it returns at most 64 offers, so 5090, 4090 and 3090 medians are of the cheapest 64 (biased low). Host ≈ median / 1.25 because Vast says live prices are "typically about 25% above what hosts earn" (<a href="${VASTA}">Vast</a>). Salad: <a href="${SERJ}">earning-rates.json</a> updated ${SU}, average per switched-on hour for ${SW}, idle time included. All read ${D}, ${T}.</p>
<p>Vast's own range for hosts: consumer GPUs like the RTX 5090 "typically earn $0.30-$0.60 per GPU-hour" (<a href="${VASTA}">Vast</a>, article dated May 18, 2026). Our ${$(v50)} 5090 estimate sits inside it. Renter prices, used card prices and payback for the 5090: <a href="/gpu/rtx-5090/">RTX 5090 rent price per hour</a>.</p>
<h2 id="changed">How have GPU host earnings changed since November 30?</h2>
<p>Down for the 4090 and 5090: Salad's mean fell ${sDrop90} for the 4090 and ${sDrop50} for the 5090 between the ${P} read (Nov 22 to 28 window) and the ${D} read (${SW}), per <a href="${SER}">Salad earning rates</a>. Clore's overall rented share barely moved, ${pctAllP}% to ${pctAll}% (<a href="${CLM}">Clore API</a>).</p>
<table><thead><tr><th>GPU</th><th>Salad ${P}</th><th>Salad ${D}</th><th>Change</th><th>Vast host ${P}</th><th>Vast host ${D}</th><th>Change</th><th>Clore rented share</th></tr></thead><tbody>
${chgRows}
</tbody></table>
<p class="note">Same sources and method both days; Nov 30 raw reads in data/snapshots/2026-11-30.md, Dec 16 in data/snapshots/2026-12-16-hosts.md (public repo). Vast host = renter median / 1.25 (our estimate). Clore shares are point-in-time snapshots.</p>
<h2 id="data-center">What do H100, H200, B200, A100 and L40S hosts earn on Vast.ai?</h2>
<p>On ${D}, an H100 SXM host on Vast keeps about ${$(h100[3]/VCUT)} an hour and an H200 host about ${$(h200[3]/VCUT)} while rented (renter medians ${$(h100[3],3)} and ${$(h200[3],3)} divided by 1.25, our estimate from the <a href="${VAST}">Vast API</a>). Vast itself says H100s and H200s "bring in $2.15-$4.00+ per GPU-hour" for hosts (<a href="${VASTA}">Vast</a>).</p>
<table><thead><tr><th>GPU</th><th>Single-GPU offers</th><th>Renter range $/hr</th><th>Renter median $/hr</th><th>Host $/hr, our estimate</th></tr></thead><tbody>
${dcRows}
</tbody></table>
<p class="note">Source: <a href="${VAST}">Vast public offers API</a>, read ${D}, ${T}. Same filter as above. H100 SXM, H100 PCIe, H100 NVL, H200 and B200 are 3 to 9 offers each, so treat those medians as thin (the H100 SXM median was $2.81 on 8 offers on Dec 14). Clore has almost no data-center cards (5 H100 servers, 5 A100, 1 L40S, 3 H200 on ${D}), so there is no Clore H100 market rate. Renter prices across clouds: <a href="/gpu/h100/">H100</a>, <a href="/gpu/h200/">H200</a>, <a href="/gpu/a100/">A100</a>.</p>
<h2 id="fees">What is the Vast.ai host fee, and what do Clore, Salad and RunPod take?</h2>
<p>Vast.ai charges no host fee (since June 2024), but renters pay about 25% above the host price (<a href="${VASTA}">Vast</a>). Clore takes 5% from the host, plus 15% when the renter pays in BTC, USDT or USDC (<a href="${CLF}">Clore fee structure</a>, read ${D}). Salad publishes what hosts earn. RunPod Community Cloud no longer takes new hosts.</p>
<table><thead><tr><th>Platform</th><th>How the host gets paid</th><th>Fee or cut</th><th>Source</th></tr></thead><tbody>
<tr><td>Vast.ai</td><td>Host sets an hourly price, earns while rented</td><td>No host fee since June 2024; renter prices "typically about 25% above what hosts earn"</td><td><a href="${VASTJ}">Vast June 2024 update</a>, <a href="${VASTA}">Vast host article</a> (May 18, 2026)</td></tr>
<tr><td>Clore</td><td>Host sets a daily price, earns while rented</td><td>On-demand base fee 10%, split 50/50, so the host pays 5%. Extra 15% hoster fee when the renter pays in BTC, USDT or USDC, 0% in CLORE (can be cut with MFP Lock). Host gets 95 of 100 paid in CLORE, 80 of 100 paid in BTC.</td><td><a href="${CLF}">Clore fee structure</a>, read ${D}</td></tr>
<tr><td>Salad</td><td>Pays per switched-on hour for whatever jobs land on the PC</td><td>Salad publishes host earnings directly, so no fee math needed</td><td><a href="${SER}">Salad earning rates</a>, updated ${SU}</td></tr>
<tr><td>RunPod Community Cloud</td><td>Closed to new hosts</td><td>Kept 24% when it was open</td><td><a href="${RPD}">RunPod hosting docs</a> (last version before removal, Apr 1, 2026)</td></tr>
</tbody></table>
<p class="note">RunPod's pricing page ("Updated December 11, 2026", read ${D}) lists Secure Cloud prices only: RTX 5090 ${$(RPS['RTX 5090'])}, 4090 ${$(RPS['RTX 4090'])}, 3090 ${$(RPS['RTX 3090'])} an hour (<a href="${RP}">RunPod pricing</a>). On Dec 14 it also showed Community Cloud prices. Either way you cannot list a new home machine there.</p>
<h2 id="rented">How often do GPUs actually get rented?</h2>
<p>${pctAll}% of all ${CLALL[0].toLocaleString('en-US')} Clore servers were rented at ${T} on ${D} (${CLALL[1].toLocaleString('en-US')} servers, <a href="${CLM}">Clore API</a>). By card it ranged from ${uLo.p}% (${uLo.c[0].replace('RTX ','')}) to ${uHi.p}% (${uHi.c[0].replace('RTX ','')}). Nobody publishes a full utilization average.</p>
<table><thead><tr><th>GPU</th><th>Clore servers listed</th><th>Rented now</th><th>Share rented</th><th>Open single-GPU offers</th></tr></thead><tbody>
${utilRows}
</tbody></table>
<p class="note">Source: <a href="${CLM}">Clore marketplace API</a>, servers where every GPU is that model, ${D} ${T}. The same read showed ${pctAllP}% overall on Nov 30, 43.2% on Dec 14 and 49.9% on Nov 23. This is a snapshot, not an average over time, so read it as a demand hint. Vast shows occupancy rates in the host dashboard once you register a machine (<a href="${VASTA}">Vast</a>). Salad's "work" share (94% to 96% for these cards, ${SW}) is the share of switched-on time with a job, not a rental rate.</p>
<h2 id="monthly">How much does a GPU host make per month on Vast.ai, Clore or Salad after power?</h2>
<p>An RTX 4090 nets about ${$0(net(v90,0.5))} a month on Vast.ai and ${$0(n90_50)} on Clore (paid in USD) if rented half the time, or ${$0(s90)} on Salad running 24/7, after US average power of 18.17 cents/kWh (<a href="${EIA}">EIA</a>, Sep 2026). Rates are the ${D} reads; utilization is our scenario, not measured.</p>
<table><thead><tr><th rowspan="2">GPU</th><th rowspan="2">Clore host $/hr (paid in USD)</th><th colspan="3">Clore net per month, rented</th><th rowspan="2">Vast.ai net per month, 50% rented</th><th rowspan="2">Salad net per month, on 24/7</th></tr><tr><th>25%</th><th>50%</th><th>80%</th></tr></thead><tbody>
${moRows}
</tbody></table>
<p class="note">Our math and assumptions: 30 days (720 hours). Clore host rate = median list ÷ 24 × 80% (renter pays in USD or BTC; paid in CLORE it is 95%, about 19% more). Vast host rate = renter median ÷ 1.25. Rented shares of 25%, 50% and 80% are scenarios we picked, not data. Power: the whole box draws 600 W while working and 100 W idle (our round numbers, same as our <a href="/gpu/rtx-4090/">RTX 4090 page</a>; smaller cards like the 5070 Ti and 3090 draw less, a 5090 box more), at the US average residential price of 18.17 cents/kWh for September 2026 (<a href="${EIA}">EIA Table 5.6.A</a>). Salad: mean per switched-on hour × 720, with 600 W every hour. Before card wear, internet, payout fees and tax.</p>
<p>At cheaper power the picture improves: plug your own rate, wattage and utilization into the <a href="/?gpuw=600&amp;rate=${(clHr(c90)*CL_USD).toFixed(3)}&amp;util=50">per-kW calculator</a>. Already hosting on Vast? <a href="/fleet/">Fleet Check</a> pulls live occupancy for a machine ID, stored only in your browser.</p>
<h2 id="which">Which platform should a GPU host use?</h2>
<p>Salad for a normal Windows gaming PC, Vast.ai or Clore for a dedicated box that can stay rented. On ${D}, a 5090 on Vast beats Salad's ${$(c50[3],4)} per switched-on hour only if rented more than about ${be50}% of the time (gross, our math). RunPod Community is not an option for new hosts. Setup, gaming while rented and risks for a home PC are in our <a href="/guides/rent-out-your-gpu/">guide to renting out your GPU</a>.</p>
<h2>FAQ</h2>
<h3 id="faq-earn">How much can I earn renting out my GPU?</h3><p>On ${DL}, an RTX 4090 host keeps about ${$(clHr(c90)*CL_USD)} to ${$(clHr(c90)*CL_CLORE)} per rented hour on Clore, about ${$(v90)} on Vast.ai (our estimate) and ${$(c90[3],4)} per switched-on hour on Salad. After US average power, that is roughly ${$0(net(clHr(c90)*CL_USD,0.25))} to ${$0(net(clHr(c90)*CL_USD,0.8))} a month on Clore at 25% to 80% rented, or ${$0(s90)} on Salad.</p>
<h3 id="faq-month">How much does a Vast.ai host make per month with one RTX 4090 or 5090?</h3><p>After US average power on ${D}: an RTX 4090 nets about ${$0(net(v90,0.25))}, ${$0(net(v90,0.5))} or ${$0(net(v90,0.8))} a month at 25%, 50% or 80% rented (host rate ${$(v90)}/hr, our estimate), and an RTX 5090 about ${$0(net(v50,0.25))}, ${$0(net(v50,0.5))} or ${$0(net(v50,0.8))} (${$(v50)}/hr). Our math with a 600 W box, 100 W idle.</p>
<h3 id="faq-4090">How much does an RTX 4090 host earn per hour?</h3><p>About ${$(c90[3])} to ${$(clHr(c90)*CL_CLORE)} on ${D}: ${$(c90[3],4)} per switched-on hour on Salad (${SW} average), about ${$(v90)} while rented on Vast.ai (our estimate from a ${$(c90[2][1],3)} renter median), and ${$(clHr(c90)*CL_USD)} to ${$(clHr(c90)*CL_CLORE)} while rented on Clore (${$(c90[1][3])}/day median list after fees).</p>
<h3 id="faq-5090">How much does an RTX 5090 host earn per hour?</h3><p>On ${D}: ${$(c50[3],4)} per switched-on hour on Salad, about ${$(v50)} while rented on Vast.ai (our estimate from a ${$(c50[2][1],3)} renter median) and ${$(clHr(c50)*CL_USD)} to ${$(clHr(c50)*CL_CLORE)} while rented on Clore (${$(c50[1][3])}/day median list after fees). Vast says 5090 hosts typically earn $0.30 to $0.60 per GPU-hour.</p>
<h3 id="faq-3090">How much does an RTX 3090 earn on Vast.ai, Clore and Salad?</h3><p>On ${D}: about ${$(vHr(c30))} per rented hour on Vast.ai (our estimate), ${$(clHr(c30)*CL_USD)} to ${$(clHr(c30)*CL_CLORE)} on Clore and ${$(c30[3],4)} per switched-on hour on Salad. It is the busiest card on Clore (${Math.round(100*c30[1][1]/c30[1][0])}% of servers rented), but on Salad 24/7 it nets ${$0(salNet(c30[3]))} a month at US average power with our 600 W box.</p>
<h3 id="faq-5070">What does an RTX 5070 Ti host earn, and is it profitable after power?</h3><p>About ${$(vHr(c70))} per rented hour on Vast.ai (our estimate), ${$(clHr(c70)*CL_USD)} to ${$(clHr(c70)*CL_CLORE)} on Clore and ${$(c70[3],4)} per switched-on hour on Salad on ${D}. At 50% rented on Vast that nets about ${$0(net(vHr(c70),0.5))} a month at US average power; on Salad 24/7 about ${$0(salNet(c70[3]))}. A 5070 Ti box draws less than our 600 W, so real numbers are a bit better.</p>
<h3 id="faq-020">Is GPU hosting profitable at $0.20 per kWh?</h3><p>On Salad 24/7 with a 600 W box, power costs $86 a month at $0.20/kWh. On ${D} rates that leaves ${sal20.map(x=>`${x.c[0].replace('RTX ','')} ${$0(x.n)}`).join(', ')} a month (our math). So the ${pos20.join(', ')} stay positive and the ${neg20.join(', ')} lose money; break-even is Salad rate ÷ 0.6 kW, e.g. ${$(sal20[1].be,3)}/kWh for a 4090.</p>
<h3 id="faq-vs-salad">Would Vast.ai make more than Salad for an RTX 5090?</h3><p>Only if it stays rented more than about ${be50}% of the time. On ${D} a 5090 host keeps about ${$(v50)} per rented hour on Vast.ai (our estimate) vs ${$(c50[3],4)} per switched-on hour on Salad (${SW}), gross, before the extra idle power on Vast.</p>
<h3 id="faq-new">What should a new Vast.ai host expect?</h3><p>Low reliability at first. Vast needs a reliability score over 90% for verification, and a new machine starts low and typically reaches 90% within a few days if it stays online (<a href="${VASTV}">Vast docs</a>). Vast says earnings depend on rental type and reliability score, and shows occupancy in the host dashboard once a machine is registered (<a href="${VASTA}">Vast</a>).</p>
<h3 id="faq-h100">How much does an H100 host earn on Vast?</h3><p>About ${$(h100[3]/VCUT)} per rented hour for one H100 SXM on ${D}: the renter median was ${$(h100[3],3)} across ${h100[1]} single-GPU offers, and Vast says renters pay about 25% above what hosts earn. Vast's own range for H100 and H200 hosts is $2.15 to $4.00+ per GPU-hour.</p>
<h3 id="faq-fees">What is the Vast.ai host fee?</h3><p>Zero. Vast has charged no host fee since June 2024. Instead, the price renters see is typically about 25% above what the host earns, so a host keeps roughly 80% of the renter price.</p>
<h3 id="faq-clore">How much does Clore take from hosts?</h3><p>Clore takes 5% of an on-demand rental from the host (half of a 10% base fee), plus an extra 15% hoster fee when the renter pays in BTC, USDT or USDC. So the host gets about 95% of the list price when paid in CLORE and about 80% when paid in BTC or stablecoins.</p>
<h3 id="faq-runpod">Can I still host GPUs on RunPod?</h3><p>Not as a new host. RunPod Community Cloud is closed to new hosts, and its hosting docs were removed on April 1, 2026. It used to keep 24% of Community Cloud revenue. Its pricing page read ${D} lists Secure Cloud prices only.</p>
<h3 id="faq-util">How often are rented-out GPUs actually busy?</h3><p>There is no public average. As a snapshot, ${pctAll}% of Clore's ${CLALL[0].toLocaleString('en-US')} servers were rented at ${T} on ${D}, from ${uLo.p}% of ${uLo.c[0]} servers to ${uHi.p}% of ${uHi.c[0]} servers.</p>
<p>Related: <a href="/gpu/">GPU rental prices</a> · <a href="/gpu/rtx-4090/">RTX 4090 rent price and payback</a> · <a href="/gpu/rtx-5090/">RTX 5090 rent price and host earnings</a> · <a href="/gpu/h100/">H100 rent price per kW</a> · <a href="/gpu/h200/">H200 rent price</a> · <a href="/gpu/a100/">A100 rent price</a> · <a href="/gpu/rent-vs-buy-h100/">rent vs buy an H100</a> · <a href="/guides/rent-out-your-gpu/">rent out your GPU (home PC guide)</a> · <a href="/">mine vs AI per-kW calculator</a> · <a href="/calculators/">all calculators</a> · <a href="/fleet/">Fleet Check</a> · <a href="/methodology/#sources-gpu">GPU sources</a>.</p>
<h2 id="src">Sources</h2>
<ul>
<li>Vast public offers API, read ${D} ${T}: <a href="${VAST}">console.vast.ai/api/v0/bundles</a>.</li>
<li>Vast, "How Much Money Can You Earn Renting Out Your GPU on Vast.ai?", May 18, 2026, re-read ${D}: <a href="${VASTA}">vast.ai article</a>. No host fee: <a href="${VASTJ}">Vast June 2024 product update</a>. Verification: <a href="${VASTV}">docs.vast.ai verification stages</a>.</li>
<li>Clore marketplace API, read ${D} ${T}: <a href="${CLM}">api.clore.ai/v1/marketplace</a>; field meanings: <a href="${CLD}">Clore API docs</a>; fees: <a href="${CLF}">Clore fee structure</a>, re-read ${D}.</li>
<li>Salad earning rates, window ${SW}, 2026, updated ${SU}: <a href="${SER}">salad.com/earning-rates</a>, <a href="${SERJ}">earning-rates.json</a>.</li>
<li>RunPod pricing, page "Updated December 11, 2026", read ${D}: <a href="${RP}">runpod.io/pricing</a>. Hosting docs, last version before removal: <a href="${RPD}">github.com/runpod/docs</a>.</li>
<li>US average residential electricity, September 2026 (released Nov 24, 2026): <a href="${EIA}">EIA Electric Power Monthly Table 5.6.A</a>.</li>
</ul>
<p class="note">Rates move by the hour; this page is updated by hand, last on ${EDL} (reads from ${DL}). Raw reads are in our public repo under data/snapshots/2026-12-16-hosts.md.</p>
<!--signup--></article>`;
  const ld={"@context":"https://schema.org","@type":"WebPage","name":title,"description":desc,"url":SITE+url,"datePublished":'2026-11-17',"dateModified":ED,"breadcrumb":{"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"GPUs","item":SITE+'/gpu/'},{"@type":"ListItem","position":2,"name":"GPU host earnings","item":SITE+url}]}};
  fs.mkdirSync('dist'+url,{recursive:true});fs.writeFileSync('dist'+url+'index.html',a.page({title:`${title} | joulemath`,desc,url,ld,body}));
  return url;
}
