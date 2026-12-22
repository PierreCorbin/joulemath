// Energy-to-Compute Index: dist/energy-to-compute-index/index.html.
// Compares what 1 kW of wall power earns per day in Bitcoin mining (S23 Hyd., S21 XP, S21)
// versus AI GPU rental (H200 SXM, H100 SXM, A100 SXM4, RTX 5090, RTX 4090) after electricity.
// Live Bitcoin mining numbers come from the build-time mempool.space fetch in asic.mjs and specs in breakeven.mjs.
// Weekly 8-snapshot series (Nov 2 to Dec 21, 2026) comes from data/snapshots/2026-11-02.md through 2026-12-21.md.
// Every external figure cites its source and date; all per-kW math and utilization/wattage assumptions are ours and labeled.
// No Flash CTA and no /go/ links on this page.
import fs from 'fs';
import {gitDate,fmtDay} from './dates.mjs';
import {beModels} from './breakeven.mjs';

const SITE='https://joulemath.com';
const MP='https://mempool.space/docs/api/rest';
const ORNN='https://data.ornn.com/';
const VAST='https://console.vast.ai/api/v0/bundles/';
const VAST_FEE='https://vast.ai/article/how-much-money-can-you-earn-renting-out-your-gpu-on-vast-ai';
const SNAPS_URL='https://github.com/PierreCorbin/joulemath/tree/main/data/snapshots';
const EIA_URL='https://www.eia.gov/electricity/monthly/epm_table_grapher.php?t=epmt_5_6_a';
const GYGO_URL='https://getyourgpuonline.com/';

const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const d2=n=>(n<0?'-$':'$')+Math.abs(n).toFixed(2);
const sg=(x,d=1)=>(x>0?'+':x<0?'-':'')+Math.abs(x).toFixed(d)+'%';

export const POOL_FEE=0.02;
export const UTIL=0.70;
export const BASE_POWER=0.05; // $/kWh industrial baseline (24 kWh = $1.20/kW/day)
export const US_HOME_POWER=0.1817; // EIA average US residential electricity, Sep 2026

// GPU wattage assumptions (our assumptions, matching /gpu/h100/, /gpu/h200/, /gpu/a100/, /gpu/rtx-5090/, /gpu/rtx-4090/).
export const GPU_SPECS=[
  {id:'h200',name:'NVIDIA H200 SXM',link:'/gpu/h200/',w:1000,src:'Ornn OCPI',hostDiv:1,note:'1,000 W all-in (up to 700 W TDP + ~300 W server share)'},
  {id:'h100',name:'NVIDIA H100 SXM',link:'/gpu/h100/',w:1000,src:'Ornn OCPI',hostDiv:1,note:'1,000 W all-in (up to 700 W TDP + ~300 W server share)'},
  {id:'a100',name:'NVIDIA A100 SXM4',link:'/gpu/a100/',w:550,src:'Ornn OCPI',hostDiv:1,note:'550 W all-in (400 W TDP + ~150 W server share)'},
  {id:'rtx5090',name:'RTX 5090 (Vast.ai)',link:'/gpu/rtx-5090/',w:725,src:'Vast.ai host take',hostDiv:1.25,note:'725 W PC loaded (575 W card TDP + ~150 W PC share), renter median / 1.25'},
  {id:'rtx4090',name:'RTX 4090 (Vast.ai)',link:'/gpu/rtx-4090/',w:600,src:'Vast.ai host take',hostDiv:1.25,note:'600 W PC loaded (450 W card TDP + ~150 W PC share), renter median / 1.25'},
];

// 8 weekly Monday snapshots copied from data/snapshots/2026-11-02.md through 2026-12-21.md (all read ~09:00 CET).
// Ornn OCPI settled the prior day 12:00 AM ET; Vast.ai = median of open 1-GPU on-demand offers; hp = $/PH/s/day (mempool.space).
export const SNAPSHOTS=[
  {date:'2026-11-02',label:'Nov 2',btc:78095,hp:33.26,ornn:{h100:3.02,h200:6.21,a100:1.06},vast:{h100:2.40,h200:3.29,a100:0.80,rtx5090:0.64,rtx4090:0.45}},
  {date:'2026-11-09',label:'Nov 9',btc:73782,hp:31.54,ornn:{h100:3.37,h200:6.82,a100:1.03},vast:{h100:2.50,h200:4.14,a100:0.80,rtx5090:0.695,rtx4090:0.456}},
  {date:'2026-11-16',label:'Nov 16',btc:64940,hp:30.40,ornn:{h100:3.06,h200:6.28,a100:1.02},vast:{h100:2.10,h200:4.34,a100:0.67,rtx5090:0.678,rtx4090:0.47}},
  {date:'2026-11-23',label:'Nov 23',btc:61453,hp:28.80,ornn:{h100:2.91,h200:5.79,a100:0.99},vast:{h100:2.335,h200:4.443,a100:0.845,rtx5090:0.593,rtx4090:0.469}},
  {date:'2026-11-30',label:'Nov 30',btc:59635,hp:26.03,ornn:{h100:3.20,h200:7.15,a100:1.06},vast:{h100:2.029,h200:4.706,a100:0.845,rtx5090:0.602,rtx4090:0.444}},
  {date:'2026-12-07',label:'Dec 7',btc:47879,hp:20.89,ornn:{h100:2.85,h200:5.92,a100:0.94},vast:{h100:3.472,h200:4.576,a100:0.804,rtx5090:0.602,rtx4090:0.430}},
  {date:'2026-12-14',label:'Dec 14',btc:47335,hp:22.19,ornn:{h100:2.85,h200:5.73,a100:0.92},vast:{h100:2.805,h200:4.917,a100:0.824,rtx5090:0.577,rtx4090:0.403}},
  {date:'2026-12-21',label:'Dec 21',btc:45933,hp:21.53,ornn:{h100:2.63,h200:5.21,a100:0.87},vast:{h100:2.356,h200:4.081,a100:0.736,rtx5090:0.598,rtx4090:0.404}},
];

export function asicKwGross(jth,hpPH,fee=POOL_FEE){
  return (hpPH/jth)*(1-fee);
}
export function asicKwNet(jth,hpPH,power=BASE_POWER,fee=POOL_FEE){
  return asicKwGross(jth,hpPH,fee)-24*power;
}
export function gpuKwGross(ratePerHr,w,{util=UTIL,hostDiv=1}={}){
  return (ratePerHr/hostDiv)*24*util*(1000/w);
}
export function gpuKwNet(ratePerHr,w,{util=UTIL,hostDiv=1,power=BASE_POWER}={}){
  return gpuKwGross(ratePerHr,w,{util,hostDiv})-24*power;
}

function indexChart(snaps){
  // Indexed net $/kW/day at $0.05/kWh (Nov 2, 2026 = 100) so multi-order-of-magnitude machines are readable on one chart.
  const series=[
    {name:'H100 SXM',color:'#2563eb',dash:'',vals:snaps.map(s=>gpuKwNet(s.ornn.h100,1000))},
    {name:'H200 SXM',color:'#0891b2',dash:'5,3',vals:snaps.map(s=>gpuKwNet(s.ornn.h200,1000))},
    {name:'RTX 5090',color:'#16a34a',dash:'2,2',vals:snaps.map(s=>gpuKwNet(s.vast.rtx5090,725,{hostDiv:1.25}))},
    {name:'S21 XP (BTC)',color:'#dc2626',dash:'',vals:snaps.map(s=>asicKwNet(13.5,s.hp))},
  ].map(sr=>({...sr,idx:sr.vals.map(v=>v/sr.vals[0]*100)}));
  const all=series.flatMap(sr=>sr.idx);
  const mn=Math.max(0,Math.floor(Math.min(...all)/10)*10);
  const mx=Math.ceil(Math.max(...all,100)/10)*10;
  const W=640,H=220,P=38,R=16,T=18,B=28;
  const X=i=>P+(W-P-R)*i/(snaps.length-1);
  const Y=v=>H-B-(H-T-B)*(v-mn)/((mx-mn)||1);
  const ticks=[];for(let v=mn;v<=mx;v+=20)ticks.push(v);
  if(!ticks.includes(100))ticks.push(100);
  const grid=ticks.sort((a,b)=>a-b).map(v=>`<line x1="${P}" y1="${Y(v).toFixed(1)}" x2="${W-R}" y2="${Y(v).toFixed(1)}" stroke="currentColor" stroke-opacity="${v===100?'.35':'.12'}"${v===100?' stroke-dasharray="3,3"':''}/><text x="4" y="${(Y(v)+4).toFixed(1)}" font-size="10" fill="currentColor">${v}</text>`).join('');
  const xLabels=snaps.map((s,i)=>`<text x="${X(i).toFixed(1)}" y="${H-8}" font-size="10" fill="currentColor" text-anchor="${i===0?'start':i===snaps.length-1?'end':'middle'}">${s.label}</text>`).join('');
  const lines=series.map(sr=>{
    const pts=sr.idx.map((v,i)=>`${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
    return `<polyline points="${pts}" fill="none" stroke="${sr.color}" stroke-width="2.2"${sr.dash?` stroke-dasharray="${sr.dash}"`:''}/>`;
  }).join('');
  const legend=series.map(sr=>`<span style="display:inline-flex;align-items:center;gap:5px;margin-right:14px;font-size:.82rem"><span style="display:inline-block;width:16px;height:3px;background:${sr.color}"></span>${sr.name} (${Math.round(sr.idx[sr.idx.length-1])})</span>`).join('');
  const s21End=Math.round(series[3].idx[series[3].idx.length-1]);
  const h100End=Math.round(series[0].idx[series[0].idx.length-1]);
  return `<figure><div style="margin-bottom:6px">${legend}</div><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Energy-to-Compute Index, Nov 2 to Dec 21, 2026 (Nov 2 = 100): H100 SXM net per kW at ${h100End}, Antminer S21 XP net per kW at ${s21End}" style="max-width:${W}px">
${grid}${lines}${xLabels}
</svg><figcaption class="note">Net $/kW/day after $0.05/kWh power, indexed to Nov 2, 2026 = 100 (our math from 8 weekly <a href="${SNAPS_URL}">snapshots</a>). H100 and H200 use Ornn OCPI settled rates (70% rented); RTX 5090 uses Vast.ai host take (median / 1.25, 70% rented); S21 XP uses mempool.space hashprice (2% pool fee).</figcaption></figure>`;
}

export function buildEnergyIndex(a){
  const url='/energy-to-compute-index/';
  const ed=gitDate(['energyIndex.mjs'])||'2026-12-22';
  const hpPH=a.hp*1000;
  const btcTxt='$'+Math.round(a.btc).toLocaleString('en-US');
  const ms=beModels(a);
  const pick=slug=>ms.find(m=>m.slug===slug);
  const s23=pick('antminer-s23-hyd')||{slug:'antminer-s23-hyd',name:'Antminer S23 Hyd.',jth:9.5,w:5510};
  const s21xp=pick('antminer-s21-xp')||{slug:'antminer-s21-xp',name:'Antminer S21 XP',jth:13.5,w:3645};
  const s21=pick('antminer-s21')||{slug:'antminer-s21',name:'Antminer S21',jth:17.5,w:3500};
  const asics=[
    {...s23,link:'/bitcoin-miner-break-even-power-price/'},
    {...s21xp,link:'/asic/#antminer-s21-xp'},
    {...s21,link:'/asic/antminer-s21/'},
  ];
  const latest=SNAPSHOTS[SNAPSHOTS.length-1];
  const first=SNAPSHOTS[0];

  const xpGross=asicKwGross(s21xp.jth,hpPH), xpNet=asicKwNet(s21xp.jth,hpPH,BASE_POWER);
  const s23Net=asicKwNet(s23.jth,hpPH,BASE_POWER);
  const s21Net=asicKwNet(s21.jth,hpPH,BASE_POWER);

  const gpuRows=GPU_SPECS.map(g=>{
    const rate=g.src==='Ornn OCPI'?latest.ornn[g.id]:latest.vast[g.id];
    const gross=gpuKwGross(rate,g.w,{hostDiv:g.hostDiv});
    const net=gpuKwNet(rate,g.w,{hostDiv:g.hostDiv,power:BASE_POWER});
    const netHome=gpuKwNet(rate,g.w,{hostDiv:g.hostDiv,power:US_HOME_POWER});
    return {...g,rate,gross,net,netHome};
  });
  const h100Row=gpuRows.find(g=>g.id==='h100');
  const h200Row=gpuRows.find(g=>g.id==='h200');
  const a100Row=gpuRows.find(g=>g.id==='a100');
  const r5090Row=gpuRows.find(g=>g.id==='rtx5090');
  const r4090Row=gpuRows.find(g=>g.id==='rtx4090');

  const h100VsXpNet=xpNet>0?h100Row.net/xpNet:null;
  const h100VsXpGross=h100Row.gross/xpGross;
  const h100Ch=(gpuKwNet(latest.ornn.h100,1000)/gpuKwNet(first.ornn.h100,1000)-1)*100;
  const h200Ch=(gpuKwNet(latest.ornn.h200,1000)/gpuKwNet(first.ornn.h200,1000)-1)*100;
  const a100Ch=(gpuKwNet(latest.ornn.a100,550)/gpuKwNet(first.ornn.a100,550)-1)*100;
  const r5090Ch=(gpuKwNet(latest.vast.rtx5090,725,{hostDiv:1.25})/gpuKwNet(first.vast.rtx5090,725,{hostDiv:1.25})-1)*100;
  const r4090Ch=(gpuKwNet(latest.vast.rtx4090,600,{hostDiv:1.25})/gpuKwNet(first.vast.rtx4090,600,{hostDiv:1.25})-1)*100;
  const xpSnapFirst=asicKwNet(13.5,first.hp), xpSnapLast=asicKwNet(13.5,latest.hp);
  const xpCh=(xpSnapLast/xpSnapFirst-1)*100;
  const s23SnapFirst=asicKwNet(9.5,first.hp), s23SnapLast=asicKwNet(9.5,latest.hp);
  const s23Ch=(s23SnapLast/s23SnapFirst-1)*100;

  const ratioTxt=net=>xpNet>0?(net/xpNet).toFixed(1)+'x':'n/a';
  const mainTable=`<table><thead><tr><th>Hardware</th><th>Type</th><th>Rate / input</th><th>Gross $/kW/day</th><th>Net $/kW/day ($0.05/kWh)</th><th>Net $/kW/month</th><th>vs S21 XP net</th></tr></thead><tbody>
${gpuRows.map(g=>`<tr><td><a href="${g.link}"><b>${esc(g.name)}</b></a></td><td>AI GPU</td><td>$${g.rate.toFixed(2)}/hr (${g.src}, Dec 21)</td><td>${d2(g.gross)}</td><td><b>${d2(g.net)}</b></td><td>$${Math.round(g.net*30).toLocaleString('en-US')}</td><td>${ratioTxt(g.net)}</td></tr>`).join('\n')}
${asics.map(m=>{
  const gr=asicKwGross(m.jth,hpPH), nt=asicKwNet(m.jth,hpPH,BASE_POWER);
  const cls=m.slug==='antminer-s21-xp'?' class="hl"':'';
  return `<tr${cls}><td><a href="${m.link}"><b>${esc(m.name)}</b></a></td><td>Bitcoin ASIC (${m.jth} J/TH)</td><td>$${hpPH.toFixed(2)}/PH/day (live, ${esc(a.dshort)})</td><td>${d2(gr)}</td><td${nt<0?' class="neg"':''}><b>${d2(nt)}</b></td><td${nt<0?' class="neg"':''}>${nt<0?'-$':'$'}${Math.abs(Math.round(nt*30)).toLocaleString('en-US')}</td><td>${m.slug==='antminer-s21-xp'?'1.0x':ratioTxt(nt)}</td></tr>`;
}).join('\n')}
</tbody></table>
<p class="note">Our math at $0.05/kWh industrial power ($1.20/kW/day for 24 h). GPUs: 70% of hours rented, power paid 24 h/day; H200 and H100 assume 1,000 W all-in per GPU, A100 550 W, RTX 5090 725 W PC, RTX 4090 600 W PC (our assumptions, matching each GPU page). Consumer RTX rows deduct Vast.ai's ~25% renter-to-host spread (renter median / 1.25 per <a href="${VAST_FEE}">Vast.ai</a>); at US average residential power ($0.1817/kWh, <a href="${EIA_URL}">EIA Sep 2026</a>), RTX 5090 net drops to ${d2(r5090Row.netHome)}/kW/day and RTX 4090 to ${d2(r4090Row.netHome)}/kW/day. ASICs: 100% uptime, 2% pool fee, live <a href="${MP}">mempool.space</a> data (${esc(a.when)}). Before hardware capex, colocation, cooling overhead (PUE) and taxes.</p>`;

  const histTable=`<table><thead><tr><th>Monday</th><th>BTC</th><th>Hashprice $/PH/d</th><th>H200 net/kW</th><th>H100 net/kW</th><th>A100 net/kW</th><th>RTX 5090 net/kW</th><th>RTX 4090 net/kW</th><th>S23 Hyd. net/kW</th><th>S21 XP net/kW</th><th>S21 net/kW</th></tr></thead><tbody>
${SNAPSHOTS.map(s=>{
  const h2=gpuKwNet(s.ornn.h200,1000), h1=gpuKwNet(s.ornn.h100,1000), a1=gpuKwNet(s.ornn.a100,550);
  const g5=gpuKwNet(s.vast.rtx5090,725,{hostDiv:1.25}), g4=gpuKwNet(s.vast.rtx4090,600,{hostDiv:1.25});
  const m23=asicKwNet(9.5,s.hp), mxp=asicKwNet(13.5,s.hp), m21=asicKwNet(17.5,s.hp);
  return `<tr><td><b>${s.label}</b></td><td>$${s.btc.toLocaleString('en-US')}</td><td>$${s.hp.toFixed(2)}</td><td>${d2(h2)}</td><td>${d2(h1)}</td><td>${d2(a1)}</td><td>${d2(g5)}</td><td>${d2(g4)}</td><td>${d2(m23)}</td><td>${d2(mxp)}</td><td${m21<0?' class="neg"':''}>${d2(m21)}</td></tr>`;
}).join('\n')}
<tr class="hl"><td><b>7-wk move</b></td><td>${sg((latest.btc/first.btc-1)*100)}</td><td>${sg((latest.hp/first.hp-1)*100)}</td><td>${sg(h200Ch)}</td><td>${sg(h100Ch)}</td><td>${sg(a100Ch)}</td><td>${sg(r5090Ch)}</td><td>${sg(r4090Ch)}</td><td>${sg(s23Ch)}</td><td>${sg(xpCh)}</td><td>${sg((asicKwNet(17.5,latest.hp)/asicKwNet(17.5,first.hp)-1)*100)}</td></tr>
</tbody></table>
<p class="note">All net figures in USD per kW per day after $0.05/kWh power (our math). Raw Monday reads (~09:00 CET): <a href="${SNAPS_URL}">data/snapshots on GitHub</a> (2026-11-02 through 2026-12-21). GPU prices from <a href="${ORNN}">Ornn OCPI</a> (H200, H100, A100 settled previous day) and <a href="${VAST}">Vast.ai public API</a> (RTX 5090, RTX 4090 medians). Bitcoin hashprice from <a href="${MP}">mempool.space</a>.</p>`;

  const ovTable=`<table><thead><tr><th>Data-center GPU</th><th>Ornn settled (Dec 20)</th><th>Ornn net $/kW/day</th><th>Vast.ai median (Dec 21)</th><th>Vast host net $/kW/day</th></tr></thead><tbody>
${[['NVIDIA H200 SXM','h200',1000],['NVIDIA H100 SXM','h100',1000],['NVIDIA A100 SXM4','a100',550]].map(([nm,id,w])=>{
  const or=latest.ornn[id], va=latest.vast[id];
  return `<tr><td><b>${nm}</b></td><td>$${or.toFixed(2)}/hr</td><td>${d2(gpuKwNet(or,w))}</td><td>$${va.toFixed(2)}/hr</td><td>${d2(gpuKwNet(va,w,{hostDiv:1.25}))}</td></tr>`;
}).join('\n')}
</tbody></table>
<p class="note">Ornn OCPI reflects executed cloud/cluster trades (before platform cut); Vast.ai host net divides the open-offer median by 1.25 to reflect Vast.ai's typical 25% renter-to-host spread (<a href="${VAST_FEE}">Vast.ai</a>). Both at 70% utilization and $0.05/kWh power (our math). Vast.ai had 6 H100 SXM offers, 5 H200 offers and 33 A100 SXM4 offers on Dec 21, 2026.</p>`;

  const pRates=[0.04,0.05,0.06,0.08,US_HOME_POWER];
  const pLabels=['$0.04 (cheap hydro/industrial)','$0.05 (industrial baseline)','$0.06 (US data center)','$0.08 (high industrial)','$0.1817 (US home, EIA Sep 2026)'];
  const pTable=`<table><thead><tr><th>Power price ($/kWh)</th><th>Power $/kW/day</th><th>H100 SXM net/kW</th><th>RTX 5090 net/kW</th><th>S23 Hyd. net/kW</th><th>S21 XP net/kW</th><th>S21 net/kW</th></tr></thead><tbody>
${pRates.map((p,i)=>{
  const h1=gpuKwNet(latest.ornn.h100,1000,{power:p});
  const g5=gpuKwNet(latest.vast.rtx5090,725,{hostDiv:1.25,power:p});
  const m23=asicKwNet(s23.jth,hpPH,p), mxp=asicKwNet(s21xp.jth,hpPH,p), m21=asicKwNet(s21.jth,hpPH,p);
  const c=v=>`<td${v<0?' class="neg"':''}>${d2(v)}</td>`;
  return `<tr${p===BASE_POWER?' class="hl"':''}><td><b>${pLabels[i]}</b></td><td>$${(24*p).toFixed(2)}</td>${c(h1)}${c(g5)}${c(m23)}${c(mxp)}${c(m21)}</tr>`;
}).join('\n')}
</tbody></table>
<p class="note">Our math using live Bitcoin hashprice (${a.dshort}, $${hpPH.toFixed(2)}/PH/s/day, 2% pool fee) and Dec 21 GPU rates (Ornn H100 $2.63, Vast RTX 5090 $0.598 / 1.25, 70% rented). Red = power bill exceeds revenue.</p>`;

  const lead=`on ${a.dshort} (with GPU rates from our December 21 snapshot), 1 kW of <b>NVIDIA H100 SXM</b> clears about <b>${d2(h100Row.net)}/day</b> after $0.05/kWh power (${d2(h200Row.net)}/day for an <b>H200</b>, ${d2(a100Row.net)}/day for an <b>A100</b>, ${d2(r5090Row.net)}/day for a <b>Vast.ai RTX 5090</b>), while 1 kW of Bitcoin mining on an <b>Antminer S21 XP</b> clears <b>${d2(xpNet)}/day</b> (${d2(s23Net)}/day on an <b>S23 Hyd.</b>, ${d2(s21Net)}/day on an <b>S21</b>) at $${hpPH.toFixed(2)}/PH/s/day hashprice. That puts H100 net per kW at ${h100VsXpNet?`about <b>${Math.round(h100VsXpNet)}x</b>`:'far above'} an S21 XP (${h100VsXpGross.toFixed(0)}x on gross revenue), after 7 weeks where mining net per kW fell ${Math.abs(xpCh).toFixed(0)}% and H100 net per kW fell ${Math.abs(h100Ch).toFixed(0)}%.`;

  const ansToday=`At $0.05/kWh industrial power, 1 kW earns ${d2(h200Row.net)}/day on an H200 SXM, ${d2(h100Row.net)}/day on an H100 SXM, ${d2(a100Row.net)}/day on an A100 SXM4, ${d2(r5090Row.net)}/day on a Vast.ai RTX 5090 and ${d2(r4090Row.net)}/day on an RTX 4090 (Dec 21 rates, 70% rented), versus ${d2(s23Net)}/day on an Antminer S23 Hyd., ${d2(xpNet)}/day on an S21 XP and ${d2(s21Net)}/day on an S21 (${a.dshort} live hashprice $${hpPH.toFixed(2)}/PH/s/day, 2% pool fee).`;
  const ansTrend=`From November 2 to December 21, 2026 (8 weekly reads), Bitcoin mining net profit per kW on an Antminer S21 XP fell ${Math.abs(xpCh).toFixed(1)}% (from ${d2(xpSnapFirst)} to ${d2(xpSnapLast)}/kW/day at $0.05/kWh) as BTC slid from $78,095 to $45,933. Over the same 7 weeks, GPU net per kW also cooled but held up far better: H100 SXM fell ${Math.abs(h100Ch).toFixed(1)}%, H200 fell ${Math.abs(h200Ch).toFixed(1)}%, A100 fell ${Math.abs(a100Ch).toFixed(1)}% and RTX 5090 fell ${Math.abs(r5090Ch).toFixed(1)}%.`;
  const ansOrnnVast=`Ornn OCPI settles higher than Vast.ai's marketplace host take because Ornn tracks executed cloud and cluster trades while Vast.ai is an open spot marketplace with a ~25% renter-to-host spread. On December 21, 2026, an H100 SXM cleared ${d2(gpuKwNet(latest.ornn.h100,1000))}/kW/day at Ornn's $2.63 settled rate versus ${d2(gpuKwNet(latest.vast.h100,1000,{hostDiv:1.25}))}/kW/day for a Vast.ai host at the $2.36 median.`;
  const ansWhy=`Capital cost, facility grade and demand risk. An 8x H100 server costs about $289,000 ($36,125 per GPU, or ~$36,125 per kW, per GYGO Oct 13, 2026), roughly 25x to 35x the hardware cost per kW of a Bitcoin ASIC. AI GPUs also require Tier-3 data-center uptime, high-speed fiber and liquid or dense air cooling, and they earn zero when idle, whereas a Bitcoin ASIC sells 100% of its hashes to a pool on cheap, interruptible power.`;
  const ansPower=`Electricity dominates Bitcoin mining margins and barely moves data-center GPU margins. Moving from $0.04 to $0.08/kWh cuts an Antminer S21 XP from ${d2(asicKwNet(s21xp.jth,hpPH,0.04))} to ${d2(asicKwNet(s21xp.jth,hpPH,0.08))}/kW/day (deeply negative), while an H100 SXM only moves from ${d2(gpuKwNet(latest.ornn.h100,1000,{power:0.04}))} to ${d2(gpuKwNet(latest.ornn.h100,1000,{power:0.08}))}/kW/day.`;
  const ansMethod=`Every machine is normalized to 1 kW of wall power running 24 hours a day (24 kWh/day = $1.20/day at $0.05/kWh). ASIC gross revenue per kW = (hashprice per PH/s/day / machine J/TH) x 0.98 (2% pool fee, 100% uptime). GPU gross revenue per kW = (hourly rate / platform divisor) x 24 x 0.70 utilization x (1,000 / all-in watts). Subtract $1.20/day for power to get net $/kW/day.`;

  const qa=[
    ['today','What does 1 kW earn in Bitcoin mining vs AI GPU rental today?',ansToday,mainTable],
    ['trend','How has energy-to-compute profit per kW moved over the last 8 weeks?',ansTrend,indexChart(SNAPSHOTS)+histTable],
    ['ornn-vs-vast','How do Ornn settled GPU prices compare to Vast.ai marketplace medians per kW?',ansOrnnVast,ovTable],
    ['why-gap','Why does an AI GPU earn so much more per kW than a Bitcoin ASIC?',ansWhy,`<p>Per-kW revenue is only half of the return equation. The other half is capex per kW, uptime requirements and how you treat Bitcoin upside. Hosting an H100 needs about $36,125 of hardware per kW (<a href="${GYGO_URL}">GYGO</a>, Oct 13, 2026; see <a href="/gpu/rent-vs-buy-h100/">rent vs buy an H100</a>) plus Tier-3 networking and colocation. Bitcoin mining turns cheap or curtailed power into BTC with far lower capex per kW and zero customer-acquisition risk. In practice, operators often separate the two lenses: AI GPUs for monthly fiat cash flow to cover power and hosting bills, and mined BTC held over a 3 to 4 year cycle for upside.</p>`],
    ['power-price','How does power price change the mining vs GPU spread?',ansPower,pTable],
    ['method','How is the Energy-to-Compute Index calculated?',ansMethod,`<p>Live Bitcoin inputs (BTC price ${btcTxt}, difficulty ${(a.D/1e12).toFixed(2)} T, 144-block average reward ${a.reward.toFixed(4)} BTC) are fetched from <a href="${MP}">mempool.space</a> on every site build. Weekly GPU prices come from our Monday ~09:00 CET reads of <a href="${ORNN}">Ornn OCPI</a> and the <a href="${VAST}">Vast.ai public offers API</a>, archived in <a href="${SNAPS_URL}">data/snapshots on GitHub</a>. Full formulas and assumptions are on the <a href="/methodology/">methodology</a> page, and you can test your own power price, capex and utilization in the <a href="/">Mine vs AI calculator</a>.</p>`],
  ];

  const faqs=[
    ['faq-switch','Can a Bitcoin mining site switch straight to AI GPUs?','Usually not without a major retrofit. Most Bitcoin mining sites are built for interruptible power, air cooling and minimal fiber, whereas AI GPU clusters need redundant power, low-latency networking and dense cooling. Miners that pivot to AI typically rebuild or lease shells to neoclouds over 12 to 24 months rather than swapping racks overnight.'],
    ['faq-updated','How often is the Energy-to-Compute Index updated?','The Bitcoin mining rows recompute automatically from mempool.space every time the site rebuilds (daily). The weekly GPU and cross-market snapshot table adds a new Monday read every week from Ornn OCPI, Vast.ai and mempool.space.'],
  ];

  const title=`Energy-to-Compute Index (${a.mon}): Mining vs AI GPU per kW`;
  const desc=`${a.dshort}: 1 kW nets ${d2(h100Row.net)}/day on H100 and ${d2(r5090Row.net)}/day on RTX 5090 vs ${d2(xpNet)}/day on S21 XP at $0.05/kWh. 8-week trend and math.`;

  const body=`<article class="prose post"><p class="eyebrow"><a href="/gpu/">AI GPUs</a> · <a href="/asic/">Bitcoin mining</a> · Last updated <time datetime="${ed}">${fmtDay(ed)}</time> · mining numbers recomputed ${esc(a.when)}</p><h1>Energy-to-Compute Index (${esc(a.mon)}): Bitcoin mining vs AI GPU profit per kW</h1>
<p class="lead"><b>Short answer (${esc(a.dshort)}):</b> ${lead}</p>
${qa.map(([id,q,ans,extra])=>`<h2 id="${id}">${esc(q)}</h2>\n<p><b>${esc(ans)}</b></p>\n${extra}`).join('\n')}
<h2 id="faq">FAQ</h2>
${faqs.map(([id,q,ans])=>`<h3 id="${id}">${esc(q)}</h3>\n<p>${esc(ans)}</p>`).join('\n')}
<p>More: <a href="/">Mine Bitcoin or rent GPUs calculator</a>, <a href="/gpu/">GPU rental prices</a>, <a href="/gpu/host-earnings/">what GPU hosts earn</a>, <a href="/asic/">ASIC profitability</a>, <a href="/hashprice/">Bitcoin hashprice today</a>, <a href="/bitcoin-miner-break-even-power-price/">break-even power price</a>, <a href="/cost-to-mine-1-btc/">cost to mine 1 BTC</a> and <a href="/methodology/">methodology</a>.</p>
<p class="note">Bitcoin mining figures recompute on every rebuild (last: ${esc(a.when)}). Weekly GPU snapshots were last added on December 21, 2026. Nothing here is financial advice.</p>
</article>`;

  const allFaq=[...qa.map(([,q,ans])=>[q,ans]),...faqs.map(([,q,ans])=>[q,ans])];
  const ld={"@context":"https://schema.org","@graph":[
    {"@type":"TechArticle","headline":`Energy-to-Compute Index (${a.mon}): Bitcoin mining vs AI GPU profit per kW`,"description":desc,"url":SITE+url,"datePublished":'2026-12-22',"dateModified":ed,"author":{"@type":"Organization","name":"joulemath","url":SITE+'/'},"publisher":{"@type":"Organization","name":"joulemath","url":SITE+'/'},"about":["Energy-to-Compute Index","Bitcoin mining vs AI GPU profitability","Revenue per kW","Hashprice","GPU rental prices"]},
    {"@type":"Dataset","name":"joulemath Energy-to-Compute Index (weekly profit per kW)","description":"Weekly net and gross revenue per kilowatt per day after electricity for Bitcoin ASICs (Antminer S23 Hyd., S21 XP, S21) versus AI GPUs (NVIDIA H200, H100, A100, RTX 5090, RTX 4090) from November 2 to December 21, 2026.","url":SITE+url,"datePublished":'2026-12-22',"dateModified":ed,"temporalCoverage":"2026-11-02/2026-12-21","creator":{"@type":"Organization","name":"joulemath","url":SITE+'/'},"variableMeasured":["Net profit per kW per day (USD)","Gross revenue per kW per day (USD)","Bitcoin hashprice ($/PH/s/day)","GPU rental rate ($/GPU-hr)"]},
    {"@type":"BreadcrumbList","name":"Home / Energy-to-Compute Index","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":SITE+'/'},{"@type":"ListItem","position":2,"name":"Energy-to-Compute Index","item":SITE+url}]},
    {"@type":"FAQPage","mainEntity":allFaq.map(([q,ans])=>({"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":ans}}))}]};

  fs.mkdirSync('dist'+url,{recursive:true});
  fs.writeFileSync('dist'+url+'index.html',a.page({title:`${title} | joulemath`,desc,url,ld,body}).replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script><\/head>/,(m,j)=>`<script type="application/ld+json">${j.replace(/</g,'\\u003c')}</script></head>`));
  console.log('energyIndex: page',url,'title',title.length,'desc',desc.length,`H100 ${d2(h100Row.net)}/kW/d`,`S21 XP ${d2(xpNet)}/kW/d`,`ratio ${h100VsXpNet?h100VsXpNet.toFixed(1)+'x':'n/a'}`,`snapshots ${SNAPSHOTS.length}`);
  return {url,h100Net:h100Row.net,xpNet,hpPH};
}
