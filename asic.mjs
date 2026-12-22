// ASIC long-tail pages: dist/asic/<slug>/index.html + dist/asic/index.html.
// Hashprice is computed at build time from mempool.space; the build fails if the fetch fails (no stale or invented numbers).
import fs from 'fs';
import {fetchJSON} from './fetchRetry.mjs';
import {PLACES} from './power.mjs';
import {gitDate,stamp,fmtDay} from './dates.mjs';
import {STORY} from './asicStory.mjs';
const SITE='https://joulemath.com';
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const BM='Bitmain spec sheet', WM='MicroBT WhatsMiner shop listing';
const WMURL='https://shop.whatsminer.com/products';
// MicroBT product manuals (PDF), linked from the shop product pages or the whatsminer.com Product Manual page, read November 27, 2026.
const MAN={m66s:'https://aws-microbt-com-bucket.s3.us-west-2.amazonaws.com/WhatsMinerM66S_1760947624158.pdf',m63s:'https://aws-microbt-com-bucket.s3.us-west-2.amazonaws.com/%E7%A5%9E%E9%A9%ACM63S_1766127894979.pdf',m70s:'https://aws-microbt-com-bucket.s3.us-west-2.amazonaws.com/WhatsMinerM70S_1775811411924.pdf'};
// Used prices: ING Mining used ASIC sold price index (eBay sales, CSV ing-used-asic-price-index-latest.csv), 90-day medians and middle half to November 11, 2026 (as_of in the CSV), read November 13, 2026. Medians rounded to the dollar.
const ING={src:'ING Mining used ASIC miner sold prices',url:'https://ingmining.com/used-asic-miner-sold-prices',window:'90 days of eBay sales to November 11, 2026',read:'November 13, 2026'};
const UP={'antminer-s19j-pro':{price:170,n:12,mid:'$140 to $189'},'antminer-s19-xp':{price:289,n:52,mid:'$250 to $350'},'antminer-s19k-pro':{price:330,n:10,mid:'$257 to $351'},
 'antminer-s21':{price:988,n:12,mid:'$938 to $1,012'},'antminer-s21-pro':{price:1600,n:13,mid:'$1,500 to $1,600'},'antminer-s21-xp':{price:2349,n:18,mid:'$2,178 to $2,574'}};
const used=(...sl)=>({...ING,rows:sl.map(slug=>({slug,...UP[slug]}))});
// New list prices on the MicroBT shop (shop.whatsminer.com/products and product pages), read November 3, 2026, rechecked November 13, November 25 and November 27, 2026 (same prices; the M63S 408T bin shows SOLD on every recheck).
const WMP={'whatsminer-m60s':{price:1674,url:'https://shop.whatsminer.com/products/details/66?skuId=187'},'whatsminer-m66s':{price:2610,url:'https://shop.whatsminer.com/products/details/69?skuId=136'},
 'whatsminer-m63s':{price:3672,sold:'November 27, 2026',url:'https://shop.whatsminer.com/products/details/67?skuId=132'},'whatsminer-m70s':{price:3472,url:'https://shop.whatsminer.com/products/details/79?skuId=190'}};
// Specs as published by the manufacturer, accessed Oct 21, 2026. For WhatsMiner the shop lists hashrate and J/TH; watts = TH x J/TH (our arithmetic).
export const MODELS=[
 {slug:'antminer-s21-xp',merged:true,name:'Antminer S21 XP',maker:'Bitmain',th:270,w:3645,ctr:'Antminer S21 XP profit per day and breakeven, {mon}',src:BM,url:'https://support.bitmain.com/hc/en-us/articles/35383015643673-S21-XP-Specifications',
  intro:'The S21 XP is the most efficient air-cooled Antminer on this list at 13.5 J/TH, pushing 270 TH/s from 3,645 W. That efficiency is why it keeps a margin at power prices where older machines are underwater. It is the benchmark the other machines on this site are measured against.',
  accessed:'November 9, 2026',specsAccessed:'November 9, 2026',
  used:used('antminer-s21-xp','antminer-s21-pro','antminer-s21','antminer-s19-xp'),
  newBM:{date:'November 13, 2026',n:7,window:'365 days of eBay sales to November 11, 2026',rows:[{who:'lowest new eBay sale',price:3050,url:'https://ingmining.com/used-asic-miner-sold-prices'},{who:'median new eBay sale',price:4000,url:'https://ingmining.com/used-asic-miner-sold-prices'}]},
  mw:{peers:['antminer-s21-xp','antminer-s21-pro','antminer-s21','antminer-s19-xp'],basis:'used',label:'Antminer'},
  specs:[['Hashrate','270 TH/s typical (±3%)'],['Power on wall at 25 °C','3,645 W (±5%)'],['Efficiency','13.5 J/TH (±5%)'],['Input power','220 to 277 V AC, 50 to 60 Hz, 20 A single-phase'],['Adapted AC output power requirement','4,000 W'],['Network','RJ45 Ethernet 10/100M'],['Size without box','449 × 219 × 293 mm'],['Net weight','18.7 kg'],['Noise','76 dBA with fans at maximum speed'],['Operating temperature','-20 to 45 °C'],['Operating humidity','10 to 90% RH, non-condensing'],['Altitude','Up to 2,000 m (max temperature drops 1 °C per 300 m above 900 m)']],
  site:'Bitmain lists 220 to 277 V AC input on a single 20 A feed, a narrower range than the 200 to 240 V on the S19 XP spec sheet, so check your supply voltage before you buy. Bitmain quotes 76 dBA with fans at maximum speed, so it needs a hosting hall or a separated building, not a spare room. It is also 4.5 kg heavier than the S19 XP.'},
 {slug:'antminer-s21-pro',merged:true,name:'Antminer S21 Pro',maker:'Bitmain',th:234,w:3510,src:BM,url:'https://support.bitmain.com/hc/en-us/articles/31321354157593-S21-Pro-Specification',
  intro:'The S21 Pro sits between the S21 and the S21 XP: 234 TH/s at 3,510 W, or 15 J/TH. It draws almost the same power as a plain S21 but hashes 17% more.',
  used:used('antminer-s21-pro','antminer-s21','antminer-s21-xp'),up:'antminer-s21-xp'},
 {slug:'antminer-s21',name:'Antminer S21',maker:'Bitmain',th:200,w:3500,ctr:'Antminer S21 profitability: daily profit, breakeven, {mon}',src:BM,url:'https://support.bitmain.com/hc/en-us/articles/23794895251609-S21-Specification',
  intro:'The original S21 does 200 TH/s at 3,500 W, which is 17.5 J/TH. It is the baseline for the S21 family, and a useful yardstick for how much the Pro and XP versions improved. It draws almost exactly what the S21 Pro does (3,500 W vs 3,510 W) while hashing about 15% less, and 15% more than an S19 XP (3,031.5 W) for 42% more hashrate. Whether a used one beats a newer machine is what the payback, upgrade and megawatt sections below work out.',
  accessed:'November 9, 2026',specsAccessed:'November 9, 2026',
  used:used('antminer-s21','antminer-s21-pro','antminer-s21-xp'),up:'antminer-s21-xp',
  mw:{peers:['antminer-s21','antminer-s21-pro','antminer-s21-xp','antminer-s19-xp'],basis:'used',label:'Antminer'},
  specs:[['Hashrate','200 TH/s'],['Power on wall at 25 °C','3,500 W'],['Efficiency','17.5 J/TH'],['Input power','220 to 277 V AC, 47 to 63 Hz, 20 A on one AC input wire'],['Network','RJ45 Ethernet 10/100M'],['Size without box, including PSU','400 × 195 × 290 mm'],['Net weight, including PSU','15.4 kg'],['Operating temperature','0 to 45 °C'],['Operating humidity','10 to 90% RH, non-condensing'],['Altitude','Up to 2,000 m (max temperature drops 1 °C per 300 m above 900 m)']],
  specNote:'Bitmain\'s spec sheet also says Secure Boot is switched on and root access is disabled, to stop firmware viruses. If you plan to run third-party firmware for underclocking or autotuning, check that it supports your unit before you buy.',
  site:'Like the S21 XP it is air-cooled and wants 220 to 277 V AC on a 20 A feed. At 15.4 kg including its power supply it is 3.3 kg lighter than the S21 XP,, and its 400 × 195 × 290 mm footprint matches the S19k Pro.'},
 {slug:'antminer-s19-xp',merged:true,name:'Antminer S19 XP',maker:'Bitmain',th:141,w:3031.5,src:BM,url:'https://support.bitmain.com/hc/en-us/articles/8906244096409-S19-XP-Specifications',
  title:'Antminer S19 XP profitability today: profit, break-even, payback',h1:'Antminer S19 XP profitability: is it still worth running?',accessed:'November 3, 2026',
  intro:'The S19 XP was the top S19 when it launched: 141 TH/s at 3,031.5 W, or 21.5 J/TH. Today it uses about 60% more energy per terahash than an S21 XP, so power price decides almost everything. It is also one of the most traded used miners: 52 eBay sales in the 90 days to November 11, 2026, more than any other model in the ING Mining index.',
  used:used('antminer-s19-xp','antminer-s19j-pro','antminer-s19k-pro','antminer-s21','antminer-s21-pro','antminer-s21-xp'),up:'antminer-s21-xp',
  specs:[['Model','240-Ca'],['Hashrate','141 TH/s ±3%'],['Power on wall at 25 °C','3,031.5 W ±5%'],['Efficiency','21.5 J/TH ±5%'],['Input power','200 to 240 V AC, 20 A max over two 10 A cords'],['Size without box','400 × 195.5 × 290 mm'],['Net weight','14.2 kg'],['Operating temperature','0 to 40 °C'],['Altitude','Up to 2,000 m (max temperature drops 1 °C per 300 m above 900 m)']],
  site:'It is a standard air-cooled box on single-phase 200 to 240 V, so it fits most hosting sites. The catch is heat and noise, plus the 20 A draw.'},
 {slug:'antminer-s19j-pro',name:'Antminer S19j Pro',maker:'Bitmain',th:104,w:3068,src:BM,url:'https://support.bitmain.com/hc/en-us/articles/900006762746-S19j-Pro-Specifications',
  title:'Is the Antminer S19j Pro still profitable in 2026?',h1:'Is the Antminer S19j Pro still profitable in 2026?',accessed:'November 3, 2026',up:'antminer-s21-xp',
  intro:'The S19j Pro shipped in 2021 and is still one of the most common used miners out there. The top version does 104 TH/s at 3,068 W, or 29.5 J/TH, which is more than twice the energy per terahash of an S21 XP. So whether it still pays comes down to one thing: your power price.',
  // Bitmain lists six bins of the same 240-Cb machine, all at 29.5 J/TH (same spec page, accessed November 3, 2026).
  variants:[[104,3068],[100,2950],[96,2832],[92,2714],[88,2596],[84,2478]],
  // Used prices: ING Mining used ASIC sold price index (eBay sales), 90-day medians to November 11, 2026, read November 13, 2026.
  used:used('antminer-s19j-pro','antminer-s19-xp','antminer-s21-xp')},
 {slug:'antminer-s19k-pro',name:'Antminer S19k Pro',maker:'Bitmain',th:120,w:2760,src:BM,url:'https://support.bitmain.com/hc/en-us/articles/23833956049049-S19K-Pro-Specifications',
  title:'Antminer S19k Pro profitability: is it still worth it in 2026?',ctr:'Antminer S19k Pro profit per day and breakeven, {mon}',h1:'Antminer S19k Pro profitability in 2026',accessed:'November 3, 2026',
  intro:'The S19k Pro came out in late 2023 (Bitmain posted its spec sheet on October 9, 2023) as a cheaper, lighter S19: 120 TH/s at 2,760 W, or 23 J/TH. It draws less power per box than an S19 XP, but it burns more energy per terahash, so it needs slightly cheaper power to break even. Used ones sold for a bit more than S19 XPs on eBay over the last 90 days.',
  used:used('antminer-s19k-pro','antminer-s19-xp','antminer-s19j-pro','antminer-s21-xp'),up:'antminer-s21-xp',
  specs:[['Hashrate','120 TH/s'],['Power on wall at 25 °C','2,760 W ±5%'],['Efficiency','23 J/TH ±5%'],['Input power','200 to 240 V AC, 20 A max over two 10 A cords'],['Size without box','400 × 195 × 290 mm'],['Net weight','12.85 kg, about 1.35 kg lighter than an S19 XP'],['Operating temperature','0 to 40 °C'],['Operating humidity','10 to 90% RH, non-condensing'],['AC frequency','47 to 63 Hz'],['Network','RJ45 Ethernet 10/100M'],['Altitude','Up to 2,000 m (max temperature drops 1 °C per 300 m above 900 m)']],
  specNote:'Bitmain\'s spec sheet also says Secure Boot is switched on and root access is disabled on S19 series firmware, to stop firmware viruses. If you plan to run third-party firmware for underclocking or autotuning, check that it supports your unit before you buy.',
  mw:{peers:['antminer-s19k-pro','antminer-s19-xp','antminer-s19j-pro','antminer-s21-xp'],basis:'used'},
  site:'Like the S19 XP it is air-cooled on single-phase 200 to 240 V. At 2,760 W it is about 270 W lighter on the circuit than an S19 XP, which matters if you are tight on breaker capacity.'},
 {slug:'whatsminer-m60s',name:'WhatsMiner M60S',maker:'MicroBT',th:186,jth:18.5,ctr:'WhatsMiner M60S profit per day and breakeven, {mon}',src:WM,url:WMURL,
  intro:'The M60S is MicroBT\'s air-cooled workhorse, sold in 184, 186 and 188 TH/s bins at 18.5 J/TH. We price the 186 TH/s bin, which works out to about 3,441 W. On paper it lands between the S21 and the S19 XP on efficiency.',new:WMP['whatsminer-m60s'],
  accessed:'November 25, 2026',specsAccessed:'November 25, 2026',warranty:true,
  // MicroBT shop product page, read November 25, 2026: 188T bin shows 3,478 W on wall; 186T and 184T watts are TH x 18.5 J/TH (our arithmetic).
  variants:[[188,3478],[186,3441],[184,3404]],varNote:'Bins, J/TH and list prices from the <a href="https://shop.whatsminer.com/products/details/66?skuId=187">MicroBT shop</a>, read November 25, 2026 ($1,692, $1,674 and $1,656, all $9 per TH/s). The shop shows 3,478 W on wall for the 188 TH/s bin; the 186 and 184 TH/s wattage is TH/s × 18.5 J/TH (our arithmetic).',
  specs:[['Hashrate bins','184, 186 and 188 TH/s, all 18.5 J/TH'],['Power on wall','3,478 W listed for the 188 TH/s bin'],['Power supply','P221B or P222B, 220 to 240 V AC'],['Power cable','IEC C19, 16 A or more'],['Working temperature','-5 to 35 °C'],['Size','430 × 155 × 226 mm'],['Weight','13.5 kg'],['Network','Ethernet'],['List price','$1,656 (184T), $1,674 (186T), $1,692 (188T), $9 per TH/s']],
  site:'It is a normal air-cooled box on single-phase 220 to 240 V. At 3,441 W it pulls about 15.6 A at 220 V (our math), which is why MicroBT asks for a C19 cord rated 16 A or more. The shop lists a working range up to 35 °C, below the 45 °C Bitmain lists for the S21 XP, so a hot site needs more airflow or a cooler intake.'},
 {slug:'whatsminer-m66s',name:'WhatsMiner M66S',maker:'MicroBT',th:290,jth:18.5,src:WM,url:WMURL,
  title:'WhatsMiner M66S profitability: immersion miner profit and payback',ctr:'WhatsMiner M66S immersion: profit per day, breakeven, {mon}',h1:'WhatsMiner M66S profitability (immersion)',accessed:'November 3, 2026',
  intro:'The M66S is an immersion-cooled MicroBT unit, listed at 290 TH/s and 18.5 J/TH, with 5,365 W power on wall on its shop page. Same efficiency as the air-cooled M60S, just 56% more hashrate per box. The price of that is the tank: it only runs submerged in dielectric fluid, on 380 to 480 V power.',
  new:WMP['whatsminer-m66s'],cool:'immersion',mw:{peers:['whatsminer-m66s','whatsminer-m60s','whatsminer-m70s','whatsminer-m63s'],basis:'new'},warranty:true,
  specs:[['Cooling','Immersion'],['Hashrate','290 TH/s (a 286 TH/s bin is also listed)'],['Power on wall','5,365 W'],['Efficiency','18.5 J/TH'],['Input power','380 to 480 V AC'],['Power cable','Custom made, 16 A or more'],['Size','267.5 × 147 × 401 mm with handle'],['Weight','16 kg net, 17 kg packed'],['List price','$2,610 for 290 TH/s ($9 per TH), $2,574 for 286 TH/s']],
  specsAccessed:'November 27, 2026',specCite:`the <a href="${WMP['whatsminer-m66s'].url}">MicroBT shop product page</a> and the <a href="${MAN.m66s}">MicroBT M66S product manual</a> (PDF, October 2024)`,
  coolant:{q:'What fluid temperature and flow does the WhatsMiner M66S need?',
   ans:'MicroBT\'s M66S manual (October 2024) asks for inlet fluid at 25 to 55 °C in normal mode, or 25 to 45 °C in high-performance mode, held within ±2 °C, at 24 L/min or more per machine. The fluid is a special insulating coolant, S5X or S3X per the manual.',
   rows:[['Inlet fluid, normal mode','25 to 55 °C'],['Inlet fluid, high-performance mode','25 to 45 °C'],['Inlet temperature control','±2 °C'],['Fluid flow per machine','24 L/min or more, ±10%'],['Fluid','Insulating coolant (S5X or S3X)'],['Hashrate range in the manual','270 to 298 TH/s ±10%, 18.5 J/TH ±5%'],['Storage','-40 to 70 °C, 5 to 95% RH non-condensing']],
   math:'So one megawatt of M66S (186 machines) needs about 4,464 L/min of fluid flow through the tanks (186 × 24 L/min, our math).',
   cite:`<a href="${MAN.m66s}">MicroBT M66S product manual</a> (PDF, October 2024, linked from the MicroBT shop), read November 27, 2026.`},
  site:'You need an immersion tank, a fluid loop with a dry cooler or heat exchanger, and 380 to 480 V supply. None of that is in the box price, so the payback above is the machine only.'},
 {slug:'whatsminer-m63s',name:'WhatsMiner M63S',maker:'MicroBT',th:408,jth:18,src:WM,url:WMURL,
  title:'WhatsMiner M63S profitability: hydro miner profit and payback',h1:'WhatsMiner M63S profitability (hydro)',accessed:'November 3, 2026',
  intro:'The M63S is a hydro-cooled MicroBT machine, listed at 408 TH/s and 18 J/TH, with 7,344 W power on wall on its shop page. Per box it is the biggest earner here, but per kilowatt it is about the same as an S21. It is a 19-inch rack unit fed by a water loop, not a fan box, so it only makes sense at a site built for hydro.',
  new:WMP['whatsminer-m63s'],cool:'hydro',mw:{peers:['whatsminer-m63s','whatsminer-m60s','whatsminer-m70s','whatsminer-m66s'],basis:'new'},warranty:true,
  specs:[['Cooling','Hydro (water loop)'],['Hashrate','408 TH/s'],['Power on wall','7,344 W'],['Efficiency','18 J/TH'],['Input power','380 to 480 V AC, three wires plus ground, 10 kW input'],['Coolant per machine','About 1 L'],['Power cable','Custom made, 16 A or more'],['Size','86 × 483 × 663 mm with handle'],['Weight','27.5 kg net, 30 kg packed'],['List price','$3,672 ($9 per TH)']],
  specsAccessed:'November 27, 2026',specCite:`the <a href="${WMP['whatsminer-m63s'].url}">MicroBT shop product page</a> and the <a href="${MAN.m63s}">MicroBT M63S product manual</a> (PDF, Chinese, October 2024)`,
  coolant:{q:'What water temperature and flow does the WhatsMiner M63S need?',
   ans:'MicroBT\'s M63S manual (October 2024) asks for inlet water at 25 to 55 °C in normal mode, or 25 to 45 °C in high-performance mode, held within ±2 °C, at 10 L/min or more per machine and no more than 400 kPa. It rates outlet water at up to 70 °C.',
   rows:[['Inlet water, normal mode','25 to 55 °C'],['Inlet water, high-performance mode','25 to 45 °C'],['Inlet temperature control','±2 °C'],['Outlet water','Up to 70 °C'],['Water flow per machine','10 L/min or more, ±10%'],['Water pressure','400 kPa or less'],['Coolant','Pure or distilled water plus corrosion inhibitor and antifreeze (mix set by freezing point)'],['Coolant pH','7 to 8.7'],['Working humidity','5 to 85% RH, non-condensing'],['Hashrate range in the manual','370 to 400 TH/s ±10%, 18.5 J/TH ±5%']],
   math:'So one megawatt of M63S (136 machines) needs about 1,360 L/min of water flow (136 × 10 L/min, our math). The manual\'s 18.5 J/TH is a bit worse than the shop\'s 18 J/TH for the 408 TH/s bin; this page uses the shop figure.',
   cite:`<a href="${MAN.m63s}">MicroBT M63S product manual</a> (PDF in Chinese, October 2024, from the whatsminer.com Product Manual page), read and translated by us November 27, 2026.`},
  site:'You need rack space, a closed water loop with a dry cooler or cooling tower, and three-phase 380 to 480 V power at about 10 kW per machine. The loop and electrical work are not in the box price, so the payback above is the machine only.'},
 {slug:'whatsminer-m70s',name:'WhatsMiner M70S',maker:'MicroBT',th:248,jth:13.5,ctr:'WhatsMiner M70S profit per day and breakeven, {mon}',src:WM,url:WMURL,
  intro:'The M70S is MicroBT\'s newer air-cooled model, listed at 248 TH/s and 13.5 J/TH, so about 3,348 W. It matches the S21 XP on efficiency with a bit less hashrate per box.',new:WMP['whatsminer-m70s'],specsAccessed:'November 27, 2026',
  specCite:`the <a href="${MAN.m70s}">MicroBT M70S product manual</a> (PDF, December 2025), the <a href="https://shop.whatsminer.com/products/details/79?skuId=190">MicroBT shop product page</a> and the <a href="https://hashrateindex.com/blog/hardware-review-microbt-whatsminer-m70s/">Hashrate Index review</a>`,
  specNote:'Weight and size, cross-checked: the shop lists 13.5 kg, the same figure as its M60S listing, but the manual and Hashrate Index both say 11.5 kg net, so we use 11.5 kg. Hashrate Index gives the depth as 135 mm; the manual and the shop both say 155 mm.',
  specs:[['Hashrate','226 to 258 TH/s ±5% (manual); the shop sells a 248 TH/s bin'],['Power on wall','3,140 to 3,500 W ±10% (manual); 3,348 W listed for the 248 TH/s bin'],['Efficiency','13.5 J/TH ±5% at 25 °C'],['Input power','220 to 240 V AC, PSU P221B or P222B'],['Power cable','IEC C19, 16 A or more'],['Airflow','350 CFM'],['Working temperature','-5 to 35 °C'],['Size','430 × 155 × 226 mm'],['Weight','11.5 kg net, 12.6 kg packed'],['Network','Ethernet'],['List price','$3,472 for 248 TH/s ($14 per TH/s)']],
  site:'It is a normal air-cooled box on single-phase 220 to 240 V. At 3,348 W it pulls about 15.2 A at 220 V (our math), so MicroBT asks for a C19 cord rated 16 A or more. The working range tops out at 35 °C, below the 45 °C Bitmain lists for the S21 XP, so a hot site needs more airflow or a cooler intake.'},
];
// Same-family groups, used for sibling links on each model page.
const FAM=[['antminer-s19-xp','antminer-s19k-pro','antminer-s19j-pro'],['antminer-s21-xp','antminer-s21-pro','antminer-s21'],['whatsminer-m63s','whatsminer-m66s','whatsminer-m60s','whatsminer-m70s']];
for(const m of MODELS){if(!m.w)m.w=Math.round(m.th*m.jth);m.jth=m.jth||+(m.w/m.th).toFixed(1);}
const PRICES=[0.03,0.04,0.05,0.06,0.07,0.08,0.09,0.10];
const $=(n,d=2)=>(n<0?'-$':'$')+Math.abs(n).toFixed(d);
const j=u=>fetchJSON(u); // retry + timeout, throws after 3 attempts (fetchRetry.mjs)
export async function buildAsic(){
  const [pr,hr,rs,tip]=await Promise.all([j('https://mempool.space/api/v1/prices'),j('https://mempool.space/api/v1/mining/hashrate/3d'),j('https://mempool.space/api/v1/mining/reward-stats/144'),j('https://mempool.space/api/blocks/tip/height')]);
  const D=hr.currentDifficulty, btc=pr.USD, reward=Number(rs.totalReward)/144/1e8;
  const hp=86400e12/(D*2**32)*reward*btc; // USD per TH/s per day
  // Next difficulty retarget estimate (mempool.space). Optional: if the call fails the pages simply leave the retarget text out.
  const adjR=await fetchJSON('https://mempool.space/api/v1/difficulty-adjustment').catch(()=>null);
  // BTC price 30 days before the build (mempool.space historical-price API). Optional: the /asic/ answer leaves the comparison out if it fails.
  const t30=Math.floor(Date.now()/1000)-30*86400;
  const h30=await fetchJSON(`https://mempool.space/api/v1/historical-price?currency=USD&timestamp=${t30}`).catch(()=>null);
  const p30=h30&&Array.isArray(h30.prices)&&h30.prices[0]&&Number(h30.prices[0].USD)>0?{usd:Number(h30.prices[0].USD),date:new Date((Number(h30.prices[0].time)||t30)*1000).toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric'})}:null;
  const adj=adjR&&Number.isFinite(adjR.difficultyChange)&&adjR.estimatedRetargetDate?(()=>{const pct=adjR.difficultyChange,d=new Date(adjR.estimatedRetargetDate);
   return {pct,blocks:adjR.remainingBlocks,height:adjR.nextRetargetHeight,hpAfter:hp/(1+pct/100),
    dateTxt:d.toLocaleDateString('en-US',{timeZone:'UTC',weekday:'long',month:'long',day:'numeric'}),timeTxt:d.toLocaleTimeString('en-US',{timeZone:'UTC',hour:'2-digit',minute:'2-digit',hour12:false})+' UTC'};})():null;
  const now=new Date(), when=now.toLocaleString('en-US',{timeZone:'UTC',year:'numeric',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})+' UTC';
  const iso=now.toISOString();
  const shell=fs.readFileSync('dist/about/index.html','utf8');
  const header=shell.match(/<header[\s\S]*?<\/header>/)[0].replace(/ aria-current="page"/g,'');
  const footer=shell.match(/<footer[\s\S]*?<\/footer>/)[0];
  const headBits=shell.match(/<meta name="theme-color"[\s\S]*?crossorigin>/)[0];
  const page=({title,desc,url,ld,body})=>`<!doctype html><html lang="en"><head><meta charset="utf-8"><link rel="icon" href="/favicon.ico" sizes="32x32"><link rel="icon" href="/favicon-32.png" type="image/png" sizes="32x32"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/site.webmanifest"><meta property="og:image" content="https://joulemath.com/og-image.png"><meta name="viewport" content="width=device-width,initial-scale=1">
${headBits}
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}${url}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}${url}"><meta property="og:type" content="website"><meta property="og:site_name" content="joulemath"><meta name="twitter:card" content="summary">
<link rel="stylesheet" href="/style.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script></head><body>
${header}<main><div class="wrap">
${body}
</div></main>${footer}
<script src="/js/theme.js" defer></script>
</body></html>
`;
  const dataLine=`Hashprice ${$(hp,4)} per TH/s per day, computed ${when} from the <a href="https://mempool.space/docs/api">mempool.space API</a>: BTC $${btc.toLocaleString("en-US")}, difficulty ${(D/1e12).toFixed(2)} T, average reward ${reward.toFixed(4)} BTC per block over the last 144 blocks.`;
  // Affiliate slots: empty on purpose, render nothing until filled (see .aff-slot:empty in style.css).
  const slots=`<!-- affiliate slots: fill with a disclosed link to activate --><div class="aff-slot" data-slot="asic-seller"></div><div class="aff-slot" data-slot="hosting"></div>`;
  fs.mkdirSync('dist/asic',{recursive:true});
  const rows=[];
  const day=now.toLocaleDateString('en-US',{timeZone:'UTC',year:'numeric',month:'long',day:'numeric'});
  // Page dates come from git (dates.mjs), not the build clock. Live numbers say when they were computed in dataLine.
  const edAsic=gitDate(['asic.mjs','power.mjs']),edCalc=gitDate(['asic.mjs','src/mining-calculator']),edMeth=gitDate(['asic.mjs','src/methodology']);
  const updated=stamp(edAsic);
  // Build-date labels for titles, metas and dated short answers (never hardcoded months).
  const mon=now.toLocaleDateString('en-US',{timeZone:'UTC',month:'short',year:'numeric'}), dshort=now.toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'});
  // Last difficulty adjustment (mempool.space difficulty-adjustment API: previousRetarget %, previousTime). Optional, left out if missing.
  const prev=adjR&&Number.isFinite(adjR.previousRetarget)&&Number.isFinite(adjR.previousTime)?{pct:adjR.previousRetarget,time:adjR.previousTime,date:new Date(adjR.previousTime*1000).toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric'})}:null;
  const prevPct=prev?(prev.pct>0?'+':'-')+Math.abs(prev.pct).toFixed(2)+'%':'';
  const prevTxt=prev?`the ${prev.date} difficulty adjustment (${prevPct}, mempool.space)`:'';
  // Every model's revenue and break-even at the same live hashprice, so each page can show where it ranks.
  // Merged models (weak pages folded into /asic/ on Nov 23, 2026, 301s in redirects.mjs) keep their data and calculator preset, and link to their section on /asic/.
  const all=MODELS.map(m=>{const rev=m.th*hp,kwh=m.w/1000*24;return {m,url:m.merged?`/asic/#${m.slug}`:`/asic/${m.slug}/`,rev,kwh,be:rev/kwh,p05:rev-kwh*0.05};});
  const byEff=[...all].sort((a,b)=>a.m.jth-b.m.jth);
  // Electricity cost to mine 1 BTC (our arithmetic): BTC per day = revenue per day x (1 - 2% pool fee) / BTC price; cost = kWh per day x $/kWh / BTC per day.
  const costBtc=(o,p)=>{const perDay=o.rev*0.98/btc;return {days:1/perDay,kwh:o.kwh/perDay,usd:o.kwh*p/perDay,share:o.kwh*p/perDay/btc,btc30:perDay*30};};
  const sgn=(x,d=2)=>(x>0?'+':x<0?'-':'')+Math.abs(x).toFixed(d)+'%', usd0=x=>(x<0?'-$':'$')+Math.abs(Math.round(x)).toLocaleString('en-US');
  const retargetTxt=adj?`The next difficulty adjustment, at block ${adj.height.toLocaleString('en-US')} (${adj.blocks.toLocaleString('en-US')} blocks away), is estimated at ${sgn(adj.pct)} around ${adj.dateTxt} (mempool.space difficulty-adjustment API, read ${day}). If the BTC price and fees hold, hashprice would move from ${$(hp,4)} to about ${$(adj.hpAfter,4)} per TH/s per day (our math: hashprice ÷ (1 ${adj.pct<0?'−':'+'} ${(Math.abs(adj.pct)/100).toFixed(4)})). The estimate shifts with network hashrate until the block is mined.`:'';
  function costSection(r0){
    const {m,be}=r0,n=m.name,P=[0.03,0.05,0.08],c5=costBtc(r0,0.05),faq=[];
    const ans=`At $0.05/kWh, electricity alone costs about ${usd0(c5.usd)} to mine 1 BTC with ${/^[AEIOU]/.test(n)?'an':'a'} ${n}, about ${(c5.share*100).toFixed(0)}% of the $${btc.toLocaleString('en-US')} BTC price on ${day}. That is about ${Math.round(c5.kwh).toLocaleString('en-US')} kWh per BTC, and one machine on its own would need about ${Math.round(c5.days/365)} years to mine 1 BTC.`;
    faq.push(['faq-cost-btc',`How much does it cost to mine 1 BTC with ${/^[AEIOU]/.test(n)?'an':'a'} ${n}?`,ans+' Hardware, pool fee beyond 2%, hosting and downtime come on top.']);
    let rt='';
    if(adj){const be2=be*adj.hpAfter/hp;rt=`<p>The next difficulty adjustment is estimated at ${sgn(adj.pct)} around ${adj.dateTxt} (mempool.space, read ${day}). If price and fees hold, that moves the ${esc(n)} break-even from about $${be.toFixed(3)} to about $${be2.toFixed(3)}/kWh.</p>`;
     faq.push(['faq-retarget',`What will the next difficulty adjustment do to the ${n}?`,`${retargetTxt} For a ${n} that would move the break-even power price from about $${be.toFixed(3)} to about $${be2.toFixed(3)}/kWh, before pool fee.`]);}
    const html=`<h2 id="cost-per-btc">How much does it cost to mine 1 Bitcoin with ${/^[AEIOU]/.test(n)?'an':'a'} ${esc(n)}?</h2>
<p><b>${esc(ans)}</b></p>
<table><thead><tr><th>Power price</th><th>Electricity per BTC</th><th>Share of BTC price</th><th>Left per BTC after power</th></tr></thead><tbody>${P.map(p=>{const c=costBtc(r0,p);return `<tr${p===0.05?' class="hl"':''}><td>$${p.toFixed(2)}/kWh</td><td>${usd0(c.usd)}</td><td>${(c.share*100).toFixed(0)}%</td><td>${usd0(btc-c.usd)}</td></tr>`;}).join('')}</tbody></table>
<p class="note">Our arithmetic, with a 2% pool fee and electricity only, at the mempool.space hashprice and BTC price on ${day}. Every model side by side, at real industrial power prices and next to public miners' costs: <a href="/cost-to-mine-1-btc/">cost to mine 1 BTC</a>. Break-even $/kWh and shutdown BTC price for every current ASIC, S23 Hyd. and SealMiner included: <a href="/bitcoin-miner-break-even-power-price/">Bitcoin miner break-even power price</a>.</p>
${rt}`;
    return {html,faq};
  }
  // Optional "is it still profitable" sections for models that carry variants/used-price data. Every number here comes from
  // the manufacturer spec, the sourced power prices in power.mjs, the dated used-price index on the model, or the live hashprice.
  const SUBSIDY=3.125, HALVING=1050000, blocksLeft=HALVING-Number(tip);
  const halvingEst=new Date(now.getTime()+blocksLeft*600e3).toLocaleDateString('en-US',{timeZone:'UTC',year:'numeric',month:'long'});
  const hpAfter=hp*Math.max(0,reward-SUBSIDY/2)/reward;
  const days=(price,profit)=>profit>0?Math.round(price/profit).toLocaleString('en-US')+' days':'never';
  function extra(r0){
    const {m,rev,kwh,be}=r0;const html=[],faq=[];
    const n=m.name;
    // 1. Today's verdict against real, sourced power prices.
    const pl=[];for(const c of PLACES)for(const x of c.prices){const usd=x.usd??(x.cur==='AED'?x.amt/3.6725:null);if(usd==null)continue;pl.push({c,x,usd,tag:`${c.short} at $${usd.toFixed(3)}`});}
    const winners=pl.filter(o=>o.usd<be).map(o=>o.tag), losers=pl.filter(o=>o.usd>=be).map(o=>o.tag);
    const verdict=`${be>=0.08?'Yes, at most industrial power prices.':be>=0.06?'Yes on cheap to average industrial power, no on expensive power.':'Only on cheap power.'} At the hashprice on ${day}, one ${n} grosses about ${$(rev)} a day and breaks even at about $${be.toFixed(3)}/kWh before pool fees. Pay less than that and it still makes money; pay more and the power bill is bigger than the revenue.`;
    html.push(`<h2 id="still-profitable">Is the ${esc(n)} still profitable today?</h2>
<p><b>${esc(verdict)}</b></p>
<p>Here is how that line compares with real industrial power prices from our <a href="/power-prices/">power price pages</a>, each with its own source and date.</p>
<table><thead><tr><th>Place</th><th>Price</th><th>$/kWh</th><th>${esc(n)} profit / day</th><th>Pays its power bill?</th></tr></thead><tbody>${pl.map(o=>{const pr=rev-kwh*o.usd;return `<tr><td><a href="/power-prices/${o.c.slug}/">${esc(o.c.short)}</a></td><td>${esc(o.x.label)}</td><td>$${o.usd.toFixed(3)}</td><td>${$(pr)}</td><td>${pr>0?'Yes':'No'}</td></tr>`;}).join('')}</tbody></table>
<p class="note">Each price links to its own source and date on our power price pages. Gross of pool fees and hardware, at spec, 24 hours a day.</p>`);
    faq.push(['faq-still',`Is the ${n} still profitable?`,verdict+(winners.length?` Of the industrial prices we track, it covers its power bill in ${winners.join(', ')}${losers.length?` but not in ${losers.join(', ')}`:''}.`:'')]);
    // 2. Used price and payback, against newer machines at the same hashprice.
    if(m.used){const U=m.used,P=[0.03,0.04,0.05];
     const rows=U.rows.map(u=>{const o=all.find(a=>a.m.slug===u.slug);return {...u,o,pr:P.map(p=>o.rev-o.kwh*p)};});
     const me=rows.find(r=>r.slug===m.slug), p04=me.pr[1];
     const ans=`A used ${n} sold for a median of $${me.price.toLocaleString("en-US")} on eBay (${me.n} sales, ${U.window}, ${U.src}). At $0.04/kWh and the hashprice on ${day}, it nets about ${$(p04)} a day, so it pays back in about ${days(me.price,p04)}${p04>0?'':' (it does not cover its power bill)'}. At $0.03/kWh that drops to ${days(me.price,me.pr[0])}.`;
     html.push(`<h2 id="used-payback">How long does a used ${esc(n)} take to pay back?</h2>
<p><b>${esc(ans)}</b> Same live hashprice for every machine below.</p>
<table><thead><tr><th>Machine</th><th>Used median (sales)</th><th>Middle half</th><th>Payback at $0.03</th><th>Payback at $0.04</th><th>Payback at $0.05</th></tr></thead><tbody>${rows.map(r=>`<tr${r.slug===m.slug?' class="hl"':''}><td>${r.slug===m.slug?`<b>${esc(r.o.m.name)}</b>`:`<a href="${r.o.url}">${esc(r.o.m.name)}</a>`}</td><td>$${r.price.toLocaleString('en-US')} (${r.n})</td><td>${r.mid}</td>${r.pr.map(x=>`<td>${days(r.price,x)}</td>`).join('')}</tr>`).join('')}</tbody></table>
<p class="note">Used prices: <a href="${U.url}">${U.src}</a>, ${U.window}, read ${U.read}. Payback = used price ÷ daily profit, hashprice held flat, no pool fee, shipping or repairs (our arithmetic; "never" = does not cover its power bill).</p>`);
     faq.push(['faq-used-price',`How much is a used ${n}?`,`About $${me.price.toLocaleString("en-US")}. That's the median of ${me.n} eBay sales over the 90 days to November 11, 2026, with the middle half from ${me.mid} (${U.src}).`]);
     faq.push(['faq-payback',`How long does a used ${n} take to pay back?`,ans]);}
    // 2b. Upgrade: sell this one used, buy the target used, payback on the extra daily profit.
    if(m.up&&UP[m.slug]&&UP[m.up]){const t=all.find(a=>a.m.slug===m.up),mine=UP[m.slug],theirs=UP[m.up],net=theirs.price-mine.price,P=[0.03,0.04,0.05,0.06];
     const g=P.map(p=>({p,a:rev-kwh*p,b:t.rev-t.kwh*p}));const g5=g[2],gain5=g5.b-g5.a;
     const ans=`Selling a used ${n} (median $${mine.price.toLocaleString('en-US')}) and buying a used ${t.m.name} (median $${theirs.price.toLocaleString('en-US')}) costs about $${net.toLocaleString('en-US')} net. At $0.05/kWh the ${t.m.name} nets about ${$(gain5)} a day more than the ${n}, so the swap pays for itself in about ${days(net,gain5)} at today's hashprice. The cheaper your power, the less the swap is worth.`;
     html.push(`<h2 id="upgrade">Should you swap your ${esc(n)} for ${/^[AEIOU]/.test(t.m.name)?'an':'a'} ${esc(t.m.name)}?</h2>
<p><b>${esc(ans)}</b> The ${esc(t.m.name)} also draws ${(t.m.w-m.w>=0?(t.m.w-m.w).toLocaleString('en-US')+' W more':(m.w-t.m.w).toLocaleString('en-US')+' W less')} per box (${t.m.w.toLocaleString('en-US')} W vs ${m.w.toLocaleString('en-US')} W), so check your circuit first.</p>
<table><thead><tr><th>Power price</th><th>${esc(n)} profit / day</th><th>${esc(t.m.name)} profit / day</th><th>Extra per day</th><th>Swap payback</th></tr></thead><tbody>${g.map(x=>`<tr${x.p===0.05?' class="hl"':''}><td>$${x.p.toFixed(2)}</td><td>${$(x.a)}</td><td>${$(x.b)}</td><td>${$(x.b-x.a)}</td><td>${days(net,x.b-x.a)}</td></tr>`).join('')}</tbody></table>
<p class="note">Used medians from <a href="${ING.url}">${ING.src}</a> (${ING.window}, read ${ING.read}). Net cost = ${esc(t.m.name)} median minus ${esc(n)} median. Payback = net cost ÷ extra daily profit (our arithmetic), holding today's hashprice flat. No pool fee, shipping, eBay fees or hosting.</p>`);
     faq.push(['faq-upgrade',`Should I upgrade my ${n} to ${/^[AEIOU]/.test(t.m.name)?'an':'a'} ${t.m.name}?`,ans]);}
    // 2c. New list price payback (MicroBT shop), compared across the MicroBT models we price.
    if(m.new){const P=[0.03,0.04,0.05,0.06],wm=all.filter(a=>a.m.new);
     const me=P.map(p=>rev-kwh*p);
     const ans=`MicroBT lists the ${n} at $${m.new.price.toLocaleString('en-US')} new on its shop${m.new.sold?` (last list price; sold out on ${m.new.sold})`:''}. At $0.04/kWh and the hashprice on ${day} it nets about ${$(me[1])} a day, so the machine alone pays back in about ${days(m.new.price,me[1])}. At $0.03/kWh it's about ${days(m.new.price,me[0])}. That leaves out shipping, import duty, hosting${m.slug==='whatsminer-m63s'||m.slug==='whatsminer-m66s'?' and the cooling setup':''}.${m.warranty?(()=>{const d3=me[0]>0?m.new.price/me[0]:Infinity,d4=me[1]>0?m.new.price/me[1]:Infinity;return d4<=365?' That is inside the one-year MicroBT warranty.':d3<=365?' Only power around $0.03/kWh earns it back inside the one-year MicroBT warranty.':' Even at $0.03/kWh that is longer than the one-year MicroBT warranty.';})():''}`;
     html.push(`<h2 id="new-payback">How long does a new ${esc(n)} take to pay back?</h2>
<p><b>${esc(ans)}</b></p>
<p class="note">${m.th} TH/s bin at $${m.new.price.toLocaleString('en-US')} on the <a href="${m.new.url}">MicroBT shop</a>, read November 3 and rechecked November 27, 2026 (same price).${m.new.sold?` It showed as sold out on November 13, November 25 and November 27, so this is its last list price.`:''}${m.warranty?' Warranty per the shop after-sales policy, read November 25, 2026: one year, not covering overclocking, unofficial firmware or non-MicroBT parts.':''} Payback = list price ÷ daily profit at today's hashprice (our arithmetic).</p>`);
     faq.push(['faq-new-price',`How much does a new ${n} cost?`,`$${m.new.price.toLocaleString('en-US')} on the MicroBT shop (read November 3, 2026, same on November 13, November 25 and November 27), which is $${(m.new.price/m.th).toFixed(2)} per TH/s.${m.new.sold?` That bin showed as sold out on the shop on ${m.new.sold}, so check stock and current price before you plan around it.`:''}`]);
     faq.push(['faq-new-payback',`How long does a new ${n} take to pay back?`,ans]);}
    // 2c-bis. New price from new-condition eBay sales (ING Mining CSV, read November 13, 2026), against the used median, for models carrying m.newBM.
    if(m.newBM&&m.used){const N=m.newBM,u=UP[m.slug],P=[0.03,0.04,0.05,0.06],pr=p=>rev-kwh*p;
     const lo=N.rows[0],hi=N.rows[N.rows.length-1],p05d=pr(0.05);
     const ans=`New ${n} units sold on eBay for a median of $${hi.price.toLocaleString('en-US')}, and as little as $${lo.price.toLocaleString('en-US')} (${N.n} sales, ${N.window}, ${ING.src}). At $0.05/kWh and the hashprice on ${day} it nets about ${$(p05d)} a day, so a new one pays back in about ${days(hi.price,p05d)} at the median and ${days(lo.price,p05d)} at the lowest sale. A used ${n} (median $${u.price.toLocaleString('en-US')}) pays back in about ${days(u.price,p05d)} at the same power price.`;
     html.push(`<h2 id="new-payback">Is a new ${esc(n)} worth it, or should you buy used?</h2>
<p><b>${esc(ans)}</b> The used one costs about ${Math.round((1-u.price/hi.price)*100)}% less than the new median. It is the same machine at the same J/TH, so the break-even power price is identical; what you give up buying used is any remaining warranty and knowledge of how it was run.</p>
<table><thead><tr><th>Option</th><th>Price</th>${P.map(p=>`<th>Payback at $${p.toFixed(2)}</th>`).join('')}</tr></thead><tbody>${[...N.rows.map(r=>[`New, ${r.who}`,r.price,r.url]),[`Used median (${u.n} eBay sales)`,u.price,ING.url]].map(([l,price,url])=>`<tr><td><a href="${url}">${esc(l)}</a></td><td>$${price.toLocaleString('en-US')}</td>${P.map(p=>`<td>${days(price,pr(p))}</td>`).join('')}</tr>`).join('')}</tbody></table>
<p class="note">New prices: new-condition eBay sales in the <a href="${ING.url}">${ING.src}</a> CSV, ${N.window} (median $3,999.99, rounded), read ${N.date}. Sold prices exclude shipping, import duty and hosting, so check current listings before you buy. Used median: <a href="${ING.url}">${ING.src}</a>, ${ING.window}. Payback = price ÷ daily profit (our arithmetic), holding today's hashprice flat, no pool fee.</p>`);
     faq.push(['faq-new-price',`How much does a new ${n} cost?`,`New ones sold on eBay for a median of $${hi.price.toLocaleString('en-US')} and as little as $${lo.price.toLocaleString('en-US')} (${N.n} sales, ${N.window}, ${ING.src}). A used one sold for a median of $${u.price.toLocaleString('en-US')} on eBay (${ING.src}).`]);
     faq.push(['faq-new-vs-used',`Should I buy a new or used ${n}?`,ans]);}
    // 2e. One megawatt of this machine vs its peers: machines per MW, hashrate, profit at $0.04 and machine cost (used medians or MicroBT list prices).
    if(m.mw){const B=m.mw.basis,P=0.04;
     const R=m.mw.peers.map(s=>{const o=all.find(a=>a.m.slug===s),price=B==='used'?UP[s].price:o.m.new.price,cnt=Math.floor(1e6/o.m.w),prof=cnt*(o.rev-o.kwh*P);return {o,price,cnt,ph:cnt*o.m.th/1000,rev:cnt*o.rev,bill:cnt*o.kwh*P,prof,capex:cnt*price};});
     const me=R[0],k=v=>Math.round(v).toLocaleString('en-US'),bestProf=[...R].sort((a,b)=>b.prof-a.prof)[0],bestPay=[...R].filter(r=>r.prof>0).sort((a,b)=>a.capex/a.prof-b.capex/b.prof)[0];
     let ans,h2,more;
     if(B==='new'){const air=R.find(r=>r.o.m.slug==='whatsminer-m60s'),pct=(me.prof/air.prof-1)*100;
      h2=`What does a megawatt of ${n} cost and earn?`;
      ans=`About ${me.cnt} ${n} units fit in 1 MW at ${m.w.toLocaleString('en-US')} W each, ${me.ph.toFixed(1)} PH/s in total. At the hashprice on ${day} that grosses about $${k(me.rev)} a day. At $0.04/kWh the power bill is about $${k(me.bill)} and profit about $${k(me.prof)} a day. The machines alone cost about $${k(me.capex)} at MicroBT list price, so they pay back in about ${days(me.capex,me.prof)}, before the ${m.cool==='hydro'?'water loop, dry coolers':'tanks, fluid, dry coolers'} and three-phase electrical work.`;
      more=`Per megawatt, revenue comes down to J/TH, not box size or cooling. So the ${esc(n)} (${m.jth} J/TH) makes ${Math.abs(pct)<0.5?'about the same profit per MW as':`about ${Math.abs(pct).toFixed(1)}% ${pct>0?'more':'less'} profit per MW than`} an air-cooled <a href="${air.o.url}">M60S</a> (${air.o.m.jth} J/TH). What changes is how much you pay for the machines and the site around them.`;}
     else{h2=`Which used ${m.mw.label||'S19'} gets the most out of a megawatt?`;
      ans=`At $0.04/kWh and the hashprice on ${day}, 1 MW holds ${me.cnt} ${n}s (${me.ph.toFixed(1)} PH/s) netting about $${k(me.prof)} a day. At used eBay medians those machines cost about $${k(me.capex)}, so they pay back in about ${days(me.capex,me.prof)}. Of the machines below, the ${bestProf.o.m.name} earns the most per megawatt and the ${bestPay.o.m.name} pays back its purchase price fastest.`;
      const lo=[...R].sort((a,b)=>a.o.m.w-b.o.m.w)[0],hi=[...R].sort((a,b)=>b.o.m.w-a.o.m.w)[0];
      more=`If power capacity is your limit, pick on J/TH: the more efficient box squeezes more hashrate out of every kilowatt. If cash is your limit, pick on payback. Draw per box runs from ${lo.o.m.w.toLocaleString('en-US')} W (${esc(lo.o.m.name)}) to ${hi.o.m.w.toLocaleString('en-US')} W (${esc(hi.o.m.name)}), which only matters when a single circuit is the limit.`;}
     html.push(`<h2 id="per-mw">${esc(h2)}</h2>
<p><b>${esc(ans)}</b></p>
${B==='used'?`<p>${more}</p>`:''}
<table><thead><tr><th>Machine (1 MW)</th><th>${B==='used'?'Used median':'List price'}</th><th>Machines</th><th>PH/s</th><th>Profit / day at $0.04</th><th>Machine cost</th><th>Payback</th></tr></thead><tbody>${R.map(r=>`<tr${r===me?' class="hl"':''}><td>${r===me?`<b>${esc(r.o.m.name)}</b>`:`<a href="${r.o.url}">${esc(r.o.m.name)}</a>`}${r.o.m.cool?` (${r.o.m.cool})`:''}</td><td>$${r.price.toLocaleString('en-US')}</td><td>${r.cnt}</td><td>${r.ph.toFixed(1)}</td><td>$${k(r.prof)}</td><td>$${k(r.capex)}</td><td>${days(r.capex,r.prof)}</td></tr>`).join('')}</tbody></table>
<p class="note">Machines = 1,000,000 W ÷ watts per box, rounded down (our arithmetic). ${B==='used'?`Prices are 90-day eBay medians from <a href="${ING.url}">${ING.src}</a> (${ING.window}, read ${ING.read}).`:`Prices are list prices on the <a href="https://shop.whatsminer.com/products">MicroBT shop</a> (read November 3, 2026, rechecked November 25, 2026).`} Machines only: no cooling, transformers, building, pool fee or downtime, and hashprice held flat.</p>`);
     faq.push(['faq-per-mw',`How many ${n} miners fit in 1 MW?`,ans]);}
    // 2f. Warranty: folded into the new-payback answer and note above (Nov 25, 2026), no separate section.
    // 2d. Spec sheet and site needs, straight from the manufacturer page.
    if(m.specs){html.push(`<h2 id="specs">What does the ${esc(n)} need to run?</h2>
<p>${esc(m.site)}</p>
<table><thead><tr><th>Spec</th><th>${esc(n)}</th></tr></thead><tbody>${m.specs.map(([k,v])=>`<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</tbody></table>${m.specNote?`\n<p>${esc(m.specNote)}</p>`:''}
<p class="note">From ${m.specCite?m.specCite:`the <a href="${m.specSrc?m.specSrc.url:m.new?m.new.url:m.url}">${esc(m.specSrc?m.specSrc.name:m.new?'MicroBT shop product page':m.src)}</a>`}, accessed ${m.specsAccessed||'November 3, 2026'}.</p>`);
     faq.push(['faq-specs',`What power and cooling does the ${n} need?`,m.site+' '+m.specs.filter(([k])=>/Cooling|Input power|Power on wall/.test(k)).map(([k,v])=>`${k}: ${v}.`).join(' ')]);}
    // 2g. Liquid-cooled site build: inlet temperature, flow and coolant straight from the MicroBT manual (unique per model).
    if(m.coolant){const c=m.coolant;html.push(`<h2 id="coolant">${esc(c.q)}</h2>
<p>${esc(c.ans)}</p>
<table><thead><tr><th>Site need</th><th>${esc(n)}</th></tr></thead><tbody>${c.rows.map(([k,v])=>`<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</tbody></table>
<p>${esc(c.math)}</p>
<p class="note">From the ${c.cite}</p>`);}
    // 4. Bins of the same machine.
    if(m.variants){html.push(`<h2 id="versions">Which ${esc(n)} version do you have, and does it matter?</h2>
<p><b>For break-even, no.</b> ${esc(m.maker)} sells the ${esc(n)} in ${m.variants.length} hashrate bins from ${m.variants[m.variants.length-1][0]} to ${m.variants[0][0]} TH/s, all rated ${m.jth} J/TH, so every bin breaks even at the same power price. Bigger bins just earn, or lose, more per box.</p>
<table><thead><tr><th>Version</th><th>W</th><th>Revenue / day</th><th>Profit / day at $0.04</th><th>Profit / day at $0.05</th></tr></thead><tbody>${m.variants.map(([t,w])=>{const rv=t*hp,k=w/1000*24;return `<tr${t===m.th?' class="hl"':''}><td>${t} TH/s</td><td>${w.toLocaleString('en-US')}</td><td>${$(rv)}</td><td>${$(rv-k*0.04)}</td><td>${$(rv-k*0.05)}</td></tr>`;}).join('')}</tbody></table>
<p class="note">${m.varNote||`Bins and wattage from the <a href="${m.url}">${m.src}</a> (accessed November 3, 2026), which allows ±3% on hashrate and ±5% on power.`} Revenue at the hashprice below.</p>`);
     faq.push(['faq-versions',`What is the difference between the ${n} versions?`,`Only the hashrate bin. ${m.maker} lists ${m.variants.map(v=>v[0]+'T').join(', ')} versions, all at ${m.jth} J/TH, from ${m.variants[m.variants.length-1][1].toLocaleString('en-US')} W to ${m.variants[0][1].toLocaleString('en-US')} W. They all break even at the same power price.`]);}
    return {html:html.join('\n'),faq};
  }
  for(const r0 of all){
    const {m,url,rev,kwh,be,p05}=r0;
    const tbl=PRICES.map(p=>{const c=kwh*p,pr=rev-c;return `<tr${p===0.05?' class="hl"':''}><td>$${p.toFixed(2)}</td><td>${$(rev)}</td><td>${$(c)}</td><td><b>${$(pr)}</b></td><td>${$(pr*30,0)}</td></tr>`;}).join('');
    rows.push({m,url,rev,be,p05});
    if(m.merged)continue;
    const rank=byEff.indexOf(r0)+1, n=MODELS.length;
    const cmp=byEff.map(o=>`<tr${o===r0?' class="hl"':''}><td>${o===r0?`<b>${o.m.name}</b>`:`<a href="${o.url}">${o.m.name}</a>`}</td><td>${o.m.th}</td><td>${o.m.w.toLocaleString('en-US')}</td><td>${o.m.jth}</td><td>${$(o.rev)}</td><td>$${o.be.toFixed(3)}</td></tr>`).join('');
    const title=m.ctr?m.ctr.replace('{mon}',mon):(m.title||`${m.name} profitability: profit per day and break-even`);
    const ex=extra(r0), cb=costSection(r0);
    // Model-specific history and buy / keep / sell guidance (asicStory.mjs), each with its own sources.
    const st=STORY[m.slug],sc={o:r0,g:s=>all.find(a=>a.m.slug===s),UP,ING,day,hp,$,days};
    const story=st?`<h2 id="history">Where the ${esc(m.name)} fits</h2>\n${st.hist(sc)}\n<h2 id="who">Who should buy, keep or sell ${/^[AEIOU]/.test(m.name)?'an':'a'} ${esc(m.name)}?</h2>\n${st.who(sc)}`:'';
    // Nearest neighbours on efficiency, instead of repeating the full model table on every page (it lives on /asic/).
    const nb=[byEff[rank-2],byEff[rank]].filter(Boolean);
    const fam=(FAM.find(f=>f.includes(m.slug))||[]).filter(s=>s!==m.slug).map(s=>all.find(a=>a.m.slug===s));
    const famLinks=fam.length?`<p><b>Same family:</b> ${fam.map(o=>`<a href="${o.url}">${esc(o.m.name)}</a> (${o.m.th} TH/s, ${o.m.jth} J/TH${o.m.cool?', '+o.m.cool:''}, break-even $${o.be.toFixed(3)}/kWh)`).join(', ')}. Every model side by side: <a href="/asic/">ASIC profitability by model</a>.</p>`:'';
    const desc=m.ctr?`${dshort}: ${m.name} grosses ${$(rev)}/day and breaks even near $${be.toFixed(3)}/kWh${prev?` after the ${prevPct} ${prev.date} retarget`:''}. Profit by power price, ${m.used?'used payback':m.new?'list price payback':'cost per BTC'}.`:m.used?`${m.name} (${m.th} TH/s, ${m.jth} J/TH) breaks even at about $${be.toFixed(3)}/kWh today. Profit per day, used price and payback${m.up?', upgrade math':''} and the 2028 halving.`:m.new?`${m.name} (${m.th} TH/s, ${m.jth} J/TH): profit per day, break-even about $${be.toFixed(3)}/kWh, new price $${m.new.price.toLocaleString('en-US')} and payback${m.specs?', plus cooling and power specs':''}.`:`${m.name} (${m.th} TH/s, ${m.w.toLocaleString('en-US')} W, ${m.jth} J/TH): daily revenue, power cost and profit at $0.03 to $0.10/kWh from live hashprice. Break-even about $${be.toFixed(3)}/kWh.`;
    // FAQ answers: plain text built only from the manufacturer spec above and the live hashprice. Same text goes on the page and into FAQPage JSON-LD.
    const faq=[...ex.faq,...cb.faq,
     ['faq-day',`How much does the ${m.name} make per day?`,`At a hashprice of ${$(hp,4)} per TH/s per day, one ${m.name} (${m.th} TH/s) grosses about ${$(rev)} a day before power. At $0.05/kWh it ${p05<0?`loses about ${$(-p05)} a day after the power bill, or about ${$(-p05*30,0)} over 30 days`:`keeps about ${$(p05)} a day after the power bill, or about ${$(p05*30,0)} over 30 days`}.`],
     ['faq-power',`How much electricity does the ${m.name} use?`,`${m.maker} lists it at ${m.w.toLocaleString('en-US')} W, so it uses about ${kwh.toFixed(1)} kWh a day running 24 hours. At $0.05/kWh that's about ${$(kwh*0.05)} a day of power.`],
     ['faq-breakeven',`What power price does the ${m.name} need to be profitable?`,`Below about $${be.toFixed(3)}/kWh at today's hashprice. That's its daily revenue (${$(rev)}) divided by its daily energy use (${kwh.toFixed(1)} kWh). Pool fees aren't included, so if your pool charges one the real line is a bit lower.`],
     ['faq-rank',`Is the ${m.name} efficient compared with other ASICs?`,`At ${m.jth} J/TH it ranks ${rank} of ${n} on efficiency among the Antminer and WhatsMiner models we track (lower J/TH is better). The most efficient here is the ${byEff[0].m.name} at ${byEff[0].m.jth} J/TH.`],
     ['faq-left-out','What do these numbers leave out?','Pool fees, downtime, hosting markups and the price of the machine itself. They also hold difficulty and the BTC price where they are today, and both move. Use the ASIC calculator for your own pool fee and power price.']];
    const body=`<article class="prose post"><p class="eyebrow"><a href="/asic/">ASIC profitability</a> · ${updated}</p><h1>${esc(m.h1||m.name+' profitability')}</h1>
<p class="lead"><b>Short answer (${dshort}):</b> one ${esc(m.name)} grosses about <b>${$(rev)}</b> a day, ${p05<0?`loses about <b>${$(-p05)}</b>`:`keeps about <b>${$(p05)}</b>`} a day after power at $0.05/kWh, and breaks even at about <b>$${be.toFixed(3)}/kWh</b> before pool fee. That uses a hashprice of ${$(hp,4)} per TH/s per day (${$(hp*1000,1)} per PH/s)${prev?`, after ${prevTxt}`:''}${adj?`; the next adjustment is estimated at ${sgn(adj.pct)} around ${adj.dateTxt}`:''}. Specs from the <a href="${m.url}">${m.src}</a>, hashprice from the <a href="https://mempool.space/docs/api">mempool.space API</a>.</p>
<p>Want your own power price and pool fee? Open the <a href="/mining-calculator/#m-${m.slug}">ASIC miner profitability calculator</a> with the ${esc(m.name)} preloaded.</p>
<p>${esc(m.intro)}</p>
<ul><li><b>Hashrate:</b> ${m.th} TH/s</li><li><b>Power:</b> ${m.w.toLocaleString('en-US')} W</li><li><b>Efficiency:</b> ${m.jth} J/TH</li><li><b>Source:</b> <a href="${m.url}">${m.src}</a>, accessed ${m.accessed||'October 21, 2026'}.${m.maker==='MicroBT'&&!m.specs?' The shop lists hashrate and J/TH; the wattage is our arithmetic (TH/s × J/TH).':''}</li></ul>
${story}
<h2 id="daily-profit">How much does the ${esc(m.name)} make a day at different power prices?</h2>
<p>At the hashprice on ${day}, one ${esc(m.name)} grosses about <b>${$(rev)}</b> a day. At $0.05/kWh it ${p05<0?`loses about <b>${$(-p05)}</b>`:`nets about <b>${$(p05)}</b>`} a day, and it breaks even at about <b>$${be.toFixed(3)}/kWh</b>.</p>
<table><thead><tr><th>Power price</th><th>Revenue / day</th><th>Power / day</th><th>Profit / day</th><th>Profit / 30 days</th></tr></thead><tbody>${tbl}</tbody></table>
<p class="note">${dataLine} Revenue is gross: no pool fee, downtime, hosting markup or hardware cost. Assumes the machine runs at spec 24 hours a day (our assumption). Figures update when the site is rebuilt.</p>
${ex.html}
${cb.html}
<h2 id="compare">How does the ${esc(m.name)} rank on efficiency?</h2>
<p>At ${m.jth} J/TH it ranks <b>${rank} of ${n}</b> among the models we track (lower J/TH is better)${nb.length?`, next to the ${nb.map(o=>`<a href="${o.url}">${esc(o.m.name)}</a> (${o.m.jth} J/TH, break-even $${o.be.toFixed(3)}/kWh)`).join(' and the ')}`:''}. Every model at the same live hashprice is on the <a href="/asic/#profitable-now">ASIC profitability table</a>.</p>
${famLinks}
${slots}
<div class="callout"><b>Use your own numbers or paste your payout address.</b> Pool fee, live price and your exact power cost are all inputs in the ASIC calculator, or paste your Bitcoin mining payout address in <a href="/fleet/">Fleet Check</a> to reconcile your actual 90-day on-chain payouts.<br><a class="btn" href="/mining-calculator/#m-${m.slug}">Open the ASIC calculator <span aria-hidden="true">→</span></a> <a class="btn ghost" href="/fleet/" style="margin-left:.4rem">Benchmark your payout address <span aria-hidden="true">→</span></a></div>
<!--signup--></article>`;
    // FAQPage JSON-LD from the page's own question H2s and the first paragraph under each (visible text, no separate FAQ block).
    const unesc=t=>t.replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim().replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
    const qa=[...body.matchAll(/<h2 id="[^"]+">([^<]*\?)<\/h2>\s*<p>([\s\S]*?)<\/p>/g)].map(x=>[unesc(x[1]),unesc(x[2])]).filter(([q,a])=>a.length>40);
    const ld={"@context":"https://schema.org","@graph":[{"@type":"WebPage","name":title,"description":desc,"url":SITE+url,"dateModified":edAsic,"breadcrumb":{"@type":"BreadcrumbList","name":`Home / ASIC profitability / ${m.name}`,"itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":SITE+'/'},{"@type":"ListItem","position":2,"name":"ASIC profitability","item":SITE+'/asic/'},{"@type":"ListItem","position":3,"name":m.name,"item":SITE+url}]}},
     ...(qa.length?[{"@type":"FAQPage","mainEntity":qa.map(([q,a])=>({"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}}))}]:[])]};
    fs.mkdirSync('dist'+url,{recursive:true});fs.writeFileSync('dist'+url+'index.html',page({title:m.ctr?title:`${title} | joulemath`,desc,url,ld,body}));
  }
  rows.sort((a,b)=>b.be-a.be);
  const top=rows[0],low=rows[rows.length-1],pos=rows.filter(r=>r.rev*0.98-r.rev/r.be*0.05>0); // after a 2% pool fee, same basis as /mining-calculator/
  // Hydro and immersion: one megawatt of M63S / M66S vs the air-cooled M60S, at MicroBT list prices.
  const g=s=>all.find(a=>a.m.slug===s),mwOf=o=>{const cnt=Math.floor(1e6/o.m.w),prof=cnt*(o.rev-o.kwh*0.04);return {cnt,prof,capex:cnt*o.m.new.price};},kk=v=>Math.round(v).toLocaleString('en-US');
  const m63=g('whatsminer-m63s'),m66=g('whatsminer-m66s'),m60=g('whatsminer-m60s'),w63=mwOf(m63),w66=mwOf(m66),w60=mwOf(m60);
  const hydroAns=`MicroBT's WhatsMiner M63S (hydro, ${m63.m.th} TH/s at ${m63.m.w.toLocaleString('en-US')} W) and M66S (immersion, ${m66.m.th} TH/s at ${m66.m.w.toLocaleString('en-US')} W) pack the most hashrate per box of the models we track. Per megawatt they earn close to what an air-cooled M60S does (the M63S a little more), because revenue per MW comes down to J/TH (${m63.m.jth} and ${m66.m.jth} vs ${m60.m.jth}). At $0.04/kWh and the hashprice on ${day}, 1 MW of M63S nets about $${kk(w63.prof)} a day and the ${w63.cnt} machines cost about $${kk(w63.capex)} at MicroBT list price; 1 MW of M66S nets about $${kk(w66.prof)} for $${kk(w66.capex)} of machines. Cooling and electrical work come on top.`;
  // Used value: ING Mining eBay medians, payback at $0.04/kWh.
  const uv=Object.keys(UP).map(s=>{const o=g(s),pr=o.rev-o.kwh*0.04;return {o,u:UP[s],pr,pb:pr>0?UP[s].price/pr:Infinity};}).sort((a,b)=>a.pb-b.pb);
  const uvHead=[...uv].sort((a,b)=>b.o.be-a.o.be)[0];
  const usedAns=`At $0.04/kWh and the hashprice on ${day}, a used ${uv[0].o.m.name} pays back fastest: about ${days(uv[0].u.price,uv[0].pr)} at its $${uv[0].u.price.toLocaleString('en-US')} eBay median. The ${uvHead.o.m.name} costs the most used ($${uvHead.u.price.toLocaleString('en-US')}) but has the most headroom if power gets dearer, breaking even at about $${uvHead.o.be.toFixed(3)}/kWh. Prices are 90-day eBay medians to November 11, 2026 (${ING.src}).`;
  // Antminer S21 XP, S21 Pro and S19 XP: their thin standalone pages were merged here on Nov 23, 2026 (301s in redirects.mjs).
  // Each keeps its own section, id = old slug, built from the same specs, used prices and live hashprice as before.
  const mg=all.filter(a=>a.m.merged).sort((a,b)=>a.m.jth-b.m.jth),mgP=o=>o.rev-o.kwh*0.04;
  const mgFast=[...mg].filter(o=>mgP(o)>0).sort((a,b)=>UP[a.m.slug].price/mgP(a)-UP[b.m.slug].price/mgP(b))[0];
  const mgAns=`At the hashprice on ${day}, the ${mg[0].m.name} has the most headroom, breaking even at about $${mg[0].be.toFixed(3)}/kWh, against $${mg[mg.length-1].be.toFixed(3)} for the ${mg[mg.length-1].m.name}.${mgFast?` Bought used at eBay medians, the ${mgFast.m.name} pays back fastest at $0.04/kWh, in about ${days(UP[mgFast.m.slug].price,mgP(mgFast))}.`:''} Cheap power favours the cheap machine; expensive or rising power favours the efficient one.`;
  const mergedHtml=`<h2 id="antminer-compare">Antminer S21 XP vs S21 Pro vs S19 XP: which one to run?</h2>
<p><b>${esc(mgAns)}</b></p>
<table><thead><tr><th>Model</th><th>TH/s</th><th>W</th><th>J/TH</th><th>Used median (sales)</th><th>$ per TH</th><th>Break-even $/kWh</th><th>Profit / day at $0.04</th><th>Payback at $0.04</th></tr></thead><tbody>${mg.map(o=>{const u=UP[o.m.slug];return `<tr><td><a href="#${o.m.slug}">${esc(o.m.name)}</a></td><td>${o.m.th}</td><td>${o.m.w.toLocaleString('en-US')}</td><td>${o.m.jth}</td><td>$${u.price.toLocaleString('en-US')} (${u.n})</td><td>$${(u.price/o.m.th).toFixed(2)}</td><td>$${o.be.toFixed(3)}</td><td>${$(mgP(o))}</td><td>${days(u.price,mgP(o))}</td></tr>`;}).join('')}</tbody></table>
<p class="note">Specs from each Bitmain spec sheet (linked below). Used prices: <a href="${ING.url}">${ING.src}</a>, ${ING.window}, read ${ING.read}. Profit and payback are our arithmetic at the hashprice in the note above, no pool fee, hashprice held flat.</p>
${mg.map(o=>{const m=o.m,u=UP[m.slug],N=m.newBM;return `<h3 id="${m.slug}">${esc(m.name)}</h3>
<p>${esc(m.intro)}</p>
<p>Today one grosses about ${$(o.rev)} a day and breaks even at about $${o.be.toFixed(3)}/kWh. A used one sold for a median of $${u.price.toLocaleString('en-US')} (${u.n} eBay sales, middle half ${u.mid}), which pays back in about ${days(u.price,o.rev-o.kwh*0.03)} at $0.03/kWh and ${days(u.price,mgP(o))} at $0.04.${N?` New ones sold for a median of $${N.rows[N.rows.length-1].price.toLocaleString('en-US')} (${N.n} new-condition eBay sales, ${N.window}).`:''}${m.site?' '+esc(m.site):''}</p>
<p class="note">Specs: <a href="${m.url}">${esc(m.src)}</a> (${m.th} TH/s, ${m.w.toLocaleString('en-US')} W, ${m.jth} J/TH), accessed ${m.specsAccessed||m.accessed||'October 21, 2026'}. Load it into the <a href="/mining-calculator/#m-${m.slug}">ASIC calculator</a> for your own power price and pool fee.</p>`;}).join('\n')}`;
  // Hub: every H2 is a question opening with a one or two sentence answer built from the live numbers above; FAQPage JSON-LD is read back from those H2s (same as the model pages).
  const xpC=costBtc(g('antminer-s21-xp'),0.05),s19C=costBtc(g('antminer-s19-xp'),0.05),btcTxt='$'+btc.toLocaleString('en-US');
  const chg30=p30?` (${btc<p30.usd?'down':'up'} ${Math.abs((btc/p30.usd-1)*100).toFixed(0)}% from $${Math.round(p30.usd).toLocaleString('en-US')} on ${p30.date})`:'';
  const verdict=pos.length===rows.length?'Yes, for every machine we track at $0.05/kWh.':pos.length===0?'No, not at $0.05/kWh: none of the machines we track cover the power bill.':pos.length*2>=rows.length?'Yes on cheap power and newer machines, no for older ones on average power.':'Only on cheap power with an efficient machine.';
  const profAns=`<b>Short answer (${dshort}): ${verdict}</b> BTC is ${btcTxt}${chg30} and hashprice is ${$(hp*1000,1)} per PH/s per day (mempool.space). At $0.05/kWh ${pos.length} of ${rows.length} popular Antminer and WhatsMiner models still make money after a 2% pool fee, and the best one, the ${esc(top.m.name)}, spends about ${usd0(xpC.usd)} on power per BTC mined.`;
  const nowAns=pos.length?`${pos.length} of the ${rows.length} models we track make money at $0.05/kWh after a 2% pool fee: ${pos.map(r=>esc(r.m.name)).join(', ')}. The ${esc(top.m.name)} has the most room, breaking even at about $${top.be.toFixed(3)}/kWh; the ${esc(low.m.name)} goes underwater first, above about $${low.be.toFixed(3)}/kWh.`:`None of the ${rows.length} models we track cover a $0.05/kWh power bill at today's hashprice. The ${esc(top.m.name)} has the most room, breaking even at about $${top.be.toFixed(3)}/kWh.`;
  const costAns=`In electricity alone at $0.05/kWh, about ${usd0(xpC.usd)} with an Antminer S21 XP and about ${usd0(s19C.usd)} with an Antminer S19 XP, against a BTC price of ${btcTxt} on ${day} (our math, 2% pool fee). That is ${(xpC.share*100).toFixed(0)}% and ${(s19C.share*100).toFixed(0)}% of the coin's price.`;
  const be2=adj?top.be*adj.hpAfter/hp:0;
  const adjAns=adj?`The next one is estimated at ${sgn(adj.pct)} around ${adj.dateTxt} (mempool.space, read ${day}). If price and fees hold, hashprice moves from ${$(hp*1000,1)} to about ${$(adj.hpAfter*1000,1)} per PH/s per day and the ${esc(top.m.name)} break-even from about $${top.be.toFixed(3)} to $${be2.toFixed(3)}/kWh.`:'';
  const body=`<div class="prose post"><p class="eyebrow">ASIC profitability · Last updated <time datetime="${edAsic}">${fmtDay(edAsic)}</time> · numbers recomputed ${when}</p><h1>ASIC miner profitability today, by model</h1>
<h2 id="is-it-profitable">Is Bitcoin mining profitable today?</h2>
<p>${profAns}</p>
<p class="note">${dataLine}${prev?` Last change: ${prevTxt}.`:''} Specs from Bitmain and MicroBT, used prices from <a href="${ING.url}">ING Mining</a>. Your own power price and pool fee: <a href="/mining-calculator/">ASIC miner profitability calculator</a>.</p>
<h2 id="profitable-now">Which Bitcoin ASIC miners are profitable right now?</h2>
<p>${nowAns}</p>
<table class="sortable"><caption class="note">Sorted by break-even power price, highest first. Power cost per BTC assumes $0.05/kWh and a 2% pool fee.<span class="sort-hint" hidden> Tap a column header to re-sort.</span></caption><thead><tr><th>Model</th><th>TH/s</th><th>W</th><th>J/TH</th><th>Revenue / day</th><th>Profit / day at $0.05</th><th aria-sort="descending">Break-even $/kWh</th><th><a href="/cost-to-mine-1-btc/">Power cost per BTC</a> at $0.05</th></tr></thead><tbody>${rows.map(r=>{const c=costBtc(g(r.m.slug),0.05).usd;return `<tr><td><a href="${r.url}">${r.m.name}</a></td><td data-v="${r.m.th}">${r.m.th}</td><td data-v="${r.m.w}">${r.m.w.toLocaleString('en-US')}</td><td data-v="${r.m.jth}">${r.m.jth}</td><td data-v="${r.rev}">${$(r.rev)}</td><td data-v="${r.p05}">${$(r.p05)}</td><td data-v="${r.be}">$${r.be.toFixed(3)}</td><td data-v="${c}"${c>btc?' class="neg"':''}>${usd0(c)}</td></tr>`;}).join('')}</tbody></table><script src="/js/sort.js" defer></script>
<p class="note">Gross revenue at the hashprice above, no hardware cost. Power cost per BTC = kWh per day × $0.05 ÷ BTC mined per day after a 2% pool fee (our math, same formula as <a href="/cost-to-mine-1-btc/">cost to mine 1 BTC</a>). Red = more than the ${btcTxt} BTC price; a machine just above break-even can still show red because of the pool fee. Specs from each manufacturer, linked on each model page.</p>
<h2 id="cost-per-btc">How much does it cost to mine 1 BTC today?</h2>
<p>${costAns}</p>
<p>Every model at $0.03 to $0.08/kWh and at real industrial prices, next to public miners' costs: <a href="/cost-to-mine-1-btc/">cost to mine 1 BTC</a>. Break-even $/kWh and shutdown BTC price, S23 Hyd. and SealMiner A3 Pro included: <a href="/bitcoin-miner-break-even-power-price/">Bitcoin miner break-even power price</a>. What 1 PH/s earns today and over 90 days: <a href="/hashprice/">Bitcoin hashprice today</a>. Your own numbers: <a href="/mining-calculator/">ASIC calculator</a>, or paste your payout address into <a href="/fleet/">Fleet Check</a>. Same kilowatts on GPUs: <a href="/energy-to-compute-index/">Energy-to-Compute Index</a> and <a href="/gpu/">GPU rental prices</a>. Power by country: <a href="/power-prices/">industrial power prices</a>. Longer read: <a href="/guides/is-bitcoin-mining-profitable-2026/">Is Bitcoin mining profitable in 2026?</a></p>
${mergedHtml}
<h2 id="hydro-immersion">Which miner suits a hydro or immersion site?</h2>
<p><b>${esc(hydroAns)}</b></p>
<p>See the megawatt math and whether each pays back inside MicroBT's one-year warranty on the <a href="${m63.url}">WhatsMiner M63S</a> (hydro) and <a href="${m66.url}">WhatsMiner M66S</a> (immersion) pages, or compare with the air-cooled <a href="${m60.url}">M60S</a> and <a href="${g('whatsminer-m70s').url}">M70S</a>.</p>
<h2 id="used-value">Which used ASIC miner is the best value right now?</h2>
<p><b>${esc(usedAns)}</b></p>
<table class="sortable"><thead><tr><th>Machine</th><th>Used median (sales)</th><th>$ per TH</th><th>Break-even $/kWh</th><th>Profit / day at $0.04</th><th aria-sort="ascending">Payback at $0.04</th></tr></thead><tbody>${uv.map(r=>`<tr><td><a href="${r.o.url}">${esc(r.o.m.name)}</a></td><td data-v="${r.u.price}">$${r.u.price.toLocaleString('en-US')} (${r.u.n})</td><td data-v="${r.u.price/r.o.m.th}">$${(r.u.price/r.o.m.th).toFixed(2)}</td><td data-v="${r.o.be}">$${r.o.be.toFixed(3)}</td><td data-v="${r.pr}">${$(r.pr)}</td><td data-v="${Number.isFinite(r.pb)?r.pb:1e9}">${days(r.u.price,r.pr)}</td></tr>`).join('')}</tbody></table>
<p class="note">Used prices: <a href="${ING.url}">${ING.src}</a>, 90-day medians of eBay sales to November 11, 2026, read November 13, 2026. Payback = used price ÷ daily profit at $0.04/kWh (our arithmetic), hashprice held flat, no pool fee, shipping or repairs. The <a href="${g('antminer-s19k-pro').url}">S19k Pro</a>, <a href="${g('antminer-s19-xp').url}">S19 XP</a> and <a href="${g('antminer-s19j-pro').url}">S19j Pro</a> pages compare what a megawatt of each earns and whether to upgrade.</p>
${adj?`<h2 id="next-adjustment">What will the next difficulty adjustment do to mining profit?</h2>
<p>${adjAns}</p>
`:''}<h2 id="how-to-calculate">How do you calculate ASIC miner profitability?</h2>
<p>Daily profit = TH/s × hashprice − (watts ÷ 1000 × 24 × power price), and break-even power price = TH/s × hashprice ÷ daily kWh. Hashprice is what one TH/s earns per day, ${$(hp,4)} on ${day} from mempool.space data.</p>
<p>Worked examples and sources: <a href="/methodology/">methodology</a>. Try it with your own inputs in the <a href="/mining-calculator/">mining calculator</a>.</p>
<!--signup--></div>
`;
  // FAQPage JSON-LD from the hub's own question H2s and the first paragraph under each (visible text, no separate FAQ block).
  const unescH=t=>t.replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim().replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
  const hubQa=[...body.matchAll(/<h2 id="[^"]+">([^<]*\?)<\/h2>\s*<p>([\s\S]*?)<\/p>/g)].map(x=>[unescH(x[1]),unescH(x[2])]).filter(([q,a])=>a.length>40);
  const hubTitle=`Is Bitcoin mining profitable today? ASIC profitability ${mon}`;
  const hubDesc=`${dshort}: BTC ${btcTxt}, hashprice ${$(hp*1000,1)}/PH/day. ${pos.length} of ${rows.length} ASIC miners profit at $0.05/kWh after fees; ${top.m.name} breaks even near $${top.be.toFixed(3)}. Cost per BTC.`;
  const hubLd={"@context":"https://schema.org","@graph":[{"@type":"CollectionPage","name":hubTitle,"description":hubDesc,"url":SITE+'/asic/',"dateModified":edAsic,"breadcrumb":{"@type":"BreadcrumbList","name":"Home / ASIC profitability","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":SITE+'/'},{"@type":"ListItem","position":2,"name":"ASIC profitability","item":SITE+'/asic/'}]}},
   {"@type":"FAQPage","mainEntity":hubQa.map(([q,a])=>({"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}}))}]};
  fs.writeFileSync('dist/asic/index.html',page({title:hubTitle,desc:hubDesc,url:'/asic/',ld:hubLd,body}));
  // /mining-calculator/: fill the build-time markers (dated short answer, model presets, key numbers, compare table, worked example, JSON-LD).
  // Answers use a 2% pool fee, the same basis as /cost-to-mine-1-btc/ and /bitcoin-miner-break-even-power-price/. FAQPage is read back from the question H2s.
  {const f='dist/mining-calculator/index.html';let h=fs.readFileSync(f,'utf8');
   const FEE=0.02,ex=g('antminer-s19-xp'),exC=ex.kwh*0.05,exP=ex.rev-exC,fee=ex.rev*FEE;
   const btcTh=86400e12/(D*2**32)*reward;
   const cm=byEff.map(o=>({...o,beF:o.be*(1-FEE),pF:p=>o.rev*(1-FEE)-o.kwh*p,cb:costBtc(o,0.05).usd}));
   const byBe=[...cm].sort((a,b)=>b.beF-a.beF),win=byBe.filter(o=>o.pF(0.05)>0),lose=byBe.filter(o=>o.pF(0.05)<=0);
   const X=cm.find(o=>o.m.slug==='antminer-s21-xp'),S=cm.find(o=>o.m.slug==='antminer-s19-xp');
   const list=a=>a.length<2?a.map(o=>esc(o.m.name)).join(''):a.slice(0,-1).map(o=>esc(o.m.name)).join(', ')+' and '+esc(a[a.length-1].m.name);
   const btcTxt='$'+btc.toLocaleString('en-US'),hpPH=$(hp*1000,2),fell=p30&&btc<p30.usd;
   const drop=p30?`${fell?'down':'up'} ${Math.abs((btc/p30.usd-1)*100).toFixed(0)}% from $${Math.round(p30.usd).toLocaleString('en-US')} on ${p30.date}`:'';
   const verdict=win.length===cm.length?'Yes, for every model we track at $0.05/kWh.':win.length===0?'No, not at $0.05/kWh.':win.length*2>=cm.length?'Yes for newer machines, no for older ones at $0.05/kWh.':'Only for the most efficient machines at $0.05/kWh.';
   const MP='https://mempool.space/docs/api/rest';
   const snap=`<b>Short answer (${dshort}): ${verdict}</b> BTC is ${btcTxt}${drop?` (${drop})`:''} and hashprice is ${hpPH} per PH/s per day (<a href="${MP}">mempool.space</a>). At $0.05/kWh, ${win.length} of ${cm.length} popular ASIC models still make money after a 2% pool fee, and the Antminer S21 XP breaks even at about $${X.beF.toFixed(3)}/kWh.`;
   const pd=(o,p)=>{const v=o.pF(p);return v<0?`loses about ${$(-v)} a day`:`makes about ${$(v)} a day`;};
   const s19v=S.pF(0.05)>0?'Yes, at $0.05/kWh.':`Not at $0.05/kWh. It only covers its power bill below about $${S.beF.toFixed(3)}/kWh after a 2% pool fee.`;
   const kRows=[['BTC price',btcTxt,`<a href="${MP}#get-price">mempool.space prices API</a>, ${when}`],
    ...(p30?[['BTC price 30 days earlier',`$${Math.round(p30.usd).toLocaleString('en-US')} (${p30.date}), so ${drop.replace(/ from.*/,'')}`,`<a href="${MP}#get-historical-price">mempool.space historical price API</a>`]]:[]),
    ['Hashprice',`${hpPH} per PH/s per day`,`Our math from <a href="${MP}#get-difficulty-adjustment">mempool.space</a> difficulty (${(D/1e12).toFixed(2)} T) and the ${reward.toFixed(4)} BTC average reward of the last 144 blocks, ${when}`],
    ['Models that make money at $0.05/kWh',`${win.length} of ${cm.length}`,'Our math, 2% pool fee, specs from Bitmain and MicroBT'],
    ['Antminer S21 XP break-even',`$${X.beF.toFixed(3)}/kWh`,`Our math, <a href="${X.m.url}">Bitmain spec</a> (${X.m.th} TH/s, ${X.m.w.toLocaleString('en-US')} W)`],
    ['Antminer S19 XP break-even',`$${S.beF.toFixed(3)}/kWh`,`Our math, <a href="${S.m.url}">Bitmain spec</a> (${S.m.th} TH/s, ${S.m.w.toLocaleString('en-US')} W)`],
    ['Power cost per BTC, S21 XP at $0.05',usd0(X.cb),'Our math, same formula as <a href="/cost-to-mine-1-btc/">cost to mine 1 BTC</a>'],
    ['Power cost per BTC, S19 XP at $0.05',usd0(S.cb),'Our math, same formula as <a href="/cost-to-mine-1-btc/">cost to mine 1 BTC</a>'],
    ...(adj?[['Next difficulty adjustment',`${sgn(adj.pct)} around ${adj.dateTxt}`,`<a href="${MP}#get-difficulty-adjustment">mempool.space difficulty adjustment API</a>, estimate, ${day}`]]:[])];
   const opts=byEff.map(o=>`<option value="${o.m.th},${o.m.w}" data-slug="${o.m.slug}">${esc(o.m.name)} (${o.m.th} TH/s, ${o.m.w.toLocaleString('en-US')} W)</option>`).join('');
   const tb=cm.map(o=>`<tr id="m-${o.m.slug}"><td><a href="${o.url}">${esc(o.m.name)}</a></td><td>${o.m.th}</td><td>${o.m.w.toLocaleString('en-US')}</td><td>${o.m.jth}</td><td>${$(o.rev)}</td><td${o.pF(0.05)<0?' class="neg"':''}>${$(o.pF(0.05))}</td><td>$${o.beF.toFixed(3)}</td><td${o.cb>btc?' class="neg"':''}>${usd0(o.cb)}</td><td><a href="#m-${o.m.slug}">Load</a></td></tr>`).join('');
   const body=`<article class="prose post" style="margin-top:2rem">
<h2 id="is-it-profitable">Is ASIC mining still profitable ${fell?'after the BTC drop':'today'}?</h2>
<p>${verdict} With BTC at ${btcTxt}${drop?`, ${drop} (mempool.space)`:''}, ${win.length} of the ${cm.length} models we track still cover a $0.05/kWh power bill after a 2% pool fee: ${list(win)||'none'}.${lose.length?` The ${list(lose)} lose money at that price.`:''}</p>
<table><caption class="note">Key numbers, ${day}. Recomputed on every rebuild.</caption><thead><tr><th>What</th><th>Number</th><th>Source</th></tr></thead><tbody>${kRows.map(([a,b,c])=>`<tr><td>${a}</td><td><b>${b}</b></td><td>${c}</td></tr>`).join('')}</tbody></table>
<h2 id="cost-per-btc">What does it cost to mine 1 BTC now?</h2>
<p>In electricity alone at $0.05/kWh, about ${usd0(X.cb)} with an Antminer S21 XP and about ${usd0(S.cb)} with an Antminer S19 XP, against a BTC price of ${btcTxt} on ${day} (our math, 2% pool fee).${S.cb>btc?' So an S19 XP on $0.05 power spends more on electricity than the coin is worth.':''}</p>
<p>Every model at $0.03 to $0.08/kWh, next to what listed miners spend: <a href="/cost-to-mine-1-btc/">cost to mine 1 BTC</a>.</p>
<h2 id="break-even">At what power price does my miner break even?</h2>
<p>Below about $${X.beF.toFixed(3)}/kWh for an Antminer S21 XP and about $${S.beF.toFixed(3)}/kWh for an S19 XP on ${day}, after a 2% pool fee. Break-even = TH/s × hashprice × 0.98 ÷ (watts × 24 ÷ 1,000).</p>
<p>Shutdown BTC price for each machine, plus the S23 Hyd. and SealMiner A3 Pro: <a href="/bitcoin-miner-break-even-power-price/">Bitcoin miner break-even power price</a>. Today's hashprice, its 90 day trend and the hashprice each machine needs: <a href="/hashprice/">Bitcoin hashprice today</a>. Your own machine: use the calculator above.</p>
<h2 id="s19-xp">Is the S19 XP still profitable?</h2>
<p>${s19v} On ${day} an Antminer S19 XP (${S.m.th} TH/s, ${S.m.w.toLocaleString('en-US')} W) ${pd(S,0.05)} at $0.05/kWh and ${pd(S,0.04)} at $0.04, and its electricity per BTC at $0.05 is about ${usd0(S.cb)} against ${btcTxt} BTC.</p>
<p>Used prices, payback and whether to swap it for an S21 XP: <a href="/asic/#antminer-s19-xp">S19 XP section</a>. <a href="#m-antminer-s19-xp">Load the S19 XP</a> into the calculator.</p>
<h2 id="by-model">Every model at today's hashprice</h2>
<p>Most efficient first, at ${$(hp,4)} per TH/s per day on ${day}. Tap Load to put a model into the calculator.</p>
<table><thead><tr><th>Model</th><th>TH/s</th><th>W</th><th>J/TH</th><th>Revenue / day</th><th>Profit / day at $0.05</th><th>Break-even $/kWh</th><th><a href="/cost-to-mine-1-btc/">Power cost per BTC</a> at $0.05</th><th></th></tr></thead><tbody>${tb}</tbody></table>
<p class="note">${dataLine} Profit, break-even and cost per BTC after a 2% pool fee (our math); revenue is gross. No hardware cost, 24 hours a day at spec. Red = losing money at $0.05, or power per BTC above the BTC price. Specs from each manufacturer, linked on each <a href="/asic/">model page</a>.</p>
<p>Buying used? The <a href="/asic/antminer-s19k-pro/">S19k Pro</a> and <a href="/asic/antminer-s19j-pro/">S19j Pro</a> pages and the <a href="/asic/#antminer-s19-xp">S19 XP section</a> compare eBay sold prices, payback and what a megawatt of each earns. Hydro or immersion? See the <a href="/asic/whatsminer-m63s/">WhatsMiner M63S</a> and <a href="/asic/whatsminer-m66s/">M66S</a>.</p>
<h2 id="how-to">How is ASIC profitability calculated?</h2>
<p>Profit per day = TH/s × hashprice × (1 − pool fee) − watts ÷ 1,000 × 24 × power price. Hashprice is what 1 TH/s earns a day (${$(hp,4)} on ${day}, from difficulty, block reward and BTC price), and efficiency in J/TH sets how much power each TH/s burns.</p>
<p>Worked example: an ${esc(ex.m.name)} (${ex.m.th} TH/s, ${ex.m.w.toLocaleString('en-US')} W) at $0.05/kWh with a 2% pool fee, at the network numbers on ${day}.</p>
<ol><li><b>Hashprice.</b> BTC earned per TH/s per day = 86,400 × 10<sup>12</sup> ÷ (difficulty × 2<sup>32</sup>) × average block reward = ${(btcTh*1e8).toFixed(1)} sats (${btcTh.toFixed(10)} BTC). Times the BTC price = <b>${$(hp,4)}</b> per TH/s per day.</li>
<li><b>Revenue.</b> ${ex.m.th} TH/s × ${$(hp,4)} = <b>${$(ex.rev)}</b> a day. Less a 2% pool fee (${$(fee)}) = ${$(ex.rev-fee)}.</li>
<li><b>Power cost.</b> ${ex.m.w.toLocaleString('en-US')} W ÷ 1000 × 24 h = ${ex.kwh.toFixed(1)} kWh a day × $0.05 = <b>${$(exC)}</b>.</li>
<li><b>Profit and break-even.</b> ${$(ex.rev-fee)} − ${$(exC)} = <b>${$(exP-fee)}</b> a day. Break-even power price = revenue ÷ kWh = ${$(ex.rev-fee)} ÷ ${ex.kwh.toFixed(1)} = <b>$${((ex.rev-fee)/ex.kwh).toFixed(3)}/kWh</b>.</li></ol>
<p>Full formulas and sources: <a href="/methodology/">methodology</a>. Verdict: <a href="/guides/is-bitcoin-mining-profitable-2026/">is Bitcoin mining profitable in 2026?</a> Power by region: <a href="/power-prices/">industrial power prices</a> (<a href="/power-prices/paraguay/">Paraguay</a>, <a href="/power-prices/ethiopia/">Ethiopia</a>, <a href="/power-prices/canada-quebec/">Quebec</a>, <a href="/power-prices/uae/">UAE</a>, <a href="/power-prices/united-states-texas/">Texas</a>). One machine in detail: <a href="/asic/#antminer-s21-xp">S21 XP</a>, <a href="/asic/antminer-s21/">S21</a>, <a href="/asic/antminer-s19k-pro/">S19k Pro</a>, <a href="/asic/whatsminer-m70s/">M70S</a>, <a href="/asic/whatsminer-m60s/">M60S</a>, <a href="/asic/whatsminer-m66s/">M66S</a>.</p>
<h2 id="faq-hashprice">What is hashprice?</h2>
<p>What one TH/s of hashrate earns in a day. It comes from network difficulty, the average block reward (subsidy plus fees) and the BTC price. On ${day} it was ${$(hp,4)} per TH/s per day (${hpPH} per PH/s): difficulty ${(D/1e12).toFixed(2)} T, ${reward.toFixed(4)} BTC per block over the last 144 blocks and BTC at ${btcTxt}.</p>
<h2 id="faq-pool-fee">Does the calculator include pool fees?</h2>
<p>Yes. The pool fee box comes off revenue before power is subtracted, and it starts at 2%. The answers and the profit, break-even and cost per BTC columns on this page use the same 2%.</p>
<h2 id="faq-payback">How do you work out ASIC payback?</h2>
<p>Divide what you paid for the machine by its daily profit. A used ${X.m.name} sold for a median of $${UP[X.m.slug].price.toLocaleString('en-US')} on eBay over the 90 days to November 11, 2026 (ING Mining). At $0.04/kWh it nets about ${$(X.pF(0.04))} a day after a 2% pool fee on ${day}, so about ${days(UP[X.m.slug].price,X.pF(0.04))} to pay back if nothing changes. Put your own price in the Hardware cost box above.</p>
<h2 id="faq-change">How often do the numbers change?</h2>
<p>Difficulty adjusts every 2,016 blocks, about every two weeks, and the BTC price and fees move all the time. The calculator reads them live every time you load it; the numbers in the text are rebuilt at least daily.</p>
<p class="note">Used prices: <a href="${ING.url}">${ING.src}</a>, ${ING.window}. Network data: <a href="https://mempool.space/docs/api">mempool.space API</a>. Specs: each manufacturer, linked on the <a href="/asic/">ASIC model pages</a>.</p>
</article>`;
   const cq=[...body.matchAll(/<h2 id="[^"]+">([^<]*\?)<\/h2>\s*<p>([\s\S]*?)<\/p>/g)].map(x=>[unescH(x[1]),unescH(x[2])]).filter(([q,a])=>a.length>40);
   const calcTitle=`ASIC Miner Profitability Calculator: Still Profitable? ${mon}`;
   const calcDesc=`${dshort}: BTC ${btcTxt}, hashprice ${$(hp*1000,1)}/PH/day. ${win.length} of ${cm.length} ASIC miners profit at $0.05/kWh; S21 XP breaks even near $${X.beF.toFixed(3)}. Free ASIC profit calculator.`;
   const ld={"@context":"https://schema.org","@graph":[{"@type":"WebApplication","name":"ASIC miner profitability calculator","url":SITE+'/mining-calculator/',"description":"Bitcoin ASIC miner profitability calculator: profit per day, break-even power price and payback from live hashprice and an editable BTC price.","applicationCategory":"FinanceApplication","operatingSystem":"Any","browserRequirements":"Requires JavaScript","isAccessibleForFree":true,"dateModified":edCalc,"offers":{"@type":"Offer","price":"0","priceCurrency":"USD"},"featureList":["Live hashprice from mempool.space","Live BTC price, editable","Pool fee","Break-even power price","Hardware payback","USD and EUR",`${MODELS.length} preset ASIC models`]},
    {"@type":"BreadcrumbList","name":"Home / ASIC miner profitability calculator","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":SITE+'/'},{"@type":"ListItem","position":2,"name":"ASIC miner profitability calculator","item":SITE+'/mining-calculator/'}]},
    {"@type":"FAQPage","mainEntity":cq.map(([q,a])=>({"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}}))}]};
   const dateTxt=`Last updated <time datetime="${edCalc}">${fmtDay(edCalc)}</time> · numbers recomputed ${when}`;
   for(const [k,v] of [['<!--calc-ld-->',`<script type="application/ld+json">${JSON.stringify(ld)}</script>`],['<!--calc-date-->',dateTxt],['<!--calc-snap-->',snap],['<!--calc-models-->',opts],['<!--calc-body-->',body]]){if(!h.includes(k))throw new Error('calc marker '+k);h=h.replace(k,v);}
   const n0=h.length;h=h.replace(/<title>[^<]*<\/title>/,`<title>${esc(calcTitle)}</title>`).replace(/(<meta name="description" content=")[^"]*/,`$1${esc(calcDesc)}`).replace(/(<meta property="og:title" content=")[^"]*/,`$1${esc(calcTitle)}`).replace(/(<meta property="og:description" content=")[^"]*/,`$1${esc(calcDesc)}`);
   if(!h.includes(`<title>${esc(calcTitle)}</title>`))throw new Error('calc title not set');
   fs.writeFileSync(f,h);
   console.log('calc:',calcTitle.length,'title chars,',calcDesc.length,'meta chars;',win.length,'of',cm.length,'profit at $0.05 after fee; S21 XP be',X.beF.toFixed(3),'S19 XP be',S.beF.toFixed(3),'BTC',btc,p30?'30d '+p30.usd+' '+p30.date:'no 30d');}
  // /methodology/: short answer, live worked example and TechArticle JSON-LD.
  {const f='dist/methodology/index.html';let h=fs.readFileSync(f,'utf8');
   const ex=all.find(a=>a.m.slug==='antminer-s21-xp'),btcTh=86400e12/(D*2**32)*reward,P=0.06,fee=ex.rev*0.02,cost=ex.kwh*P,net=ex.rev-fee-cost;
   const s19=all.find(a=>a.m.slug==='antminer-s19-xp');
   const ans=`<b>Short answer:</b> hashprice = 86,400 × 10<sup>12</sup> ÷ (difficulty × 2<sup>32</sup>) × block reward × BTC price, which gave <b>${$(hp,4)} per TH/s per day</b> on ${day} (<a href="https://mempool.space/docs/api">mempool.space</a> data, our math). A miner's daily profit is its TH/s × hashprice, less the pool fee, less watts ÷ 1000 × 24 × your power price. Break-even power price is revenue ÷ kWh a day: about <b>$${ex.be.toFixed(3)}/kWh</b> for an ${esc(ex.m.name)} and <b>$${s19.be.toFixed(3)}/kWh</b> for an ${esc(s19.m.name)} before pool fee.`;
   const cx=costBtc(ex,0.05),cs=costBtc(s19,0.05);
   const today=`<h2 id="today">What are the inputs today, ${esc(day)}?</h2>
<ul><li><b>BTC price:</b> $${btc.toLocaleString('en-US')}. <b>Difficulty:</b> ${(D/1e12).toFixed(2)} T. <b>Average reward:</b> ${reward.toFixed(4)} BTC per block over the last 144 blocks (<a href="https://mempool.space/docs/api">mempool.space API</a>).</li>
<li><b>Hashprice:</b> ${$(hp,4)} per TH/s per day (our math, formula above).</li>
<li><b>${esc(ex.m.name)}</b> (${ex.m.th} TH/s, ${ex.m.w.toLocaleString('en-US')} W, <a href="${ex.url}">Bitmain spec</a>): grosses ${$(ex.rev)} a day, breaks even at about $${ex.be.toFixed(3)}/kWh before pool fee.</li>
<li><b>${esc(s19.m.name)}</b> (${s19.m.th} TH/s, ${s19.m.w.toLocaleString('en-US')} W, <a href="${s19.url}">Bitmain spec</a>): grosses ${$(s19.rev)} a day, breaks even at about $${s19.be.toFixed(3)}/kWh before pool fee.</li></ul>
${adj?`<p>${esc(retargetTxt)}</p>`:''}
<p>Every other machine at this hashprice is on the <a href="/asic/">ASIC profitability page</a>, and the <a href="/guides/is-bitcoin-mining-profitable-2026/">Bitcoin mining profitability guide</a> turns these numbers into a verdict.</p>`;
   const costH=`<h2 id="cost-per-btc">How do you work out the cost to mine 1 BTC?</h2>
<p><b>Cost per BTC = kWh a day × power price ÷ BTC mined a day.</b> BTC mined a day = TH/s × BTC per TH/s per day × (1 − pool fee). At $0.05/kWh and the numbers above, electricity alone costs about <b>${usd0(cx.usd)}</b> to mine 1 BTC with an ${esc(ex.m.name)} and about <b>${usd0(cs.usd)}</b> with an ${esc(s19.m.name)}, against a BTC price of $${btc.toLocaleString('en-US')} (our arithmetic, 2% pool fee, no hardware or hosting). Every model at $0.03 to $0.08/kWh and at real industrial prices, plus what public miners spend per coin: <a href="/cost-to-mine-1-btc/">cost to mine 1 BTC</a>. What it means for profit is in the guide: <a href="/guides/is-bitcoin-mining-profitable-2026/#cost-per-btc">how much does it cost to mine 1 Bitcoin?</a></p>`;
   const exH=`<h2 id="worked-example">Worked example: what does an ${esc(ex.m.name)} make at $0.06/kWh?</h2>
<p>Live network numbers from ${day}: difficulty ${(D/1e12).toFixed(2)} T, ${reward.toFixed(4)} BTC average reward over the last 144 blocks, BTC at $${btc.toLocaleString('en-US')} (<a href="https://mempool.space/docs/api">mempool.space API</a>). Machine: ${esc(ex.m.name)}, ${ex.m.th} TH/s at ${ex.m.w.toLocaleString('en-US')} W (<a href="${ex.url}">specs and source</a>).</p>
<table><thead><tr><th>Step</th><th>Math</th><th>Result</th></tr></thead><tbody>
<tr><td>BTC per TH/s per day</td><td>86,400 × 10<sup>12</sup> ÷ (${(D/1e12).toFixed(2)} T × 2<sup>32</sup>) × ${reward.toFixed(4)}</td><td>${(btcTh*1e8).toFixed(1)} sats</td></tr>
<tr><td>Hashprice</td><td>${(btcTh*1e8).toFixed(1)} sats × $${btc.toLocaleString('en-US')}</td><td>${$(hp,4)} / TH/s / day</td></tr>
<tr><td>Revenue</td><td>${ex.m.th} TH/s × ${$(hp,4)}</td><td>${$(ex.rev)} / day</td></tr>
<tr><td>Pool fee (2%)</td><td>${$(ex.rev)} × 0.02</td><td>−${$(fee)}</td></tr>
<tr><td>Power</td><td>${ex.m.w.toLocaleString('en-US')} W ÷ 1000 × 24 h × $0.06</td><td>−${$(cost)}</td></tr>
<tr><td><b>Profit</b></td><td></td><td><b>${$(net)} / day</b></td></tr>
<tr><td>Break-even power price</td><td>${$(ex.rev-fee)} ÷ ${ex.kwh.toFixed(1)} kWh</td><td>$${((ex.rev-fee)/ex.kwh).toFixed(3)} / kWh</td></tr></tbody></table>
<p>That is before the cost of the machine. Try other models and prices in the <a href="/mining-calculator/">ASIC miner profitability calculator</a>, see every model side by side on the <a href="/asic/">ASIC profitability page</a>, or check what power costs in mining countries on the <a href="/power-prices/">industrial power prices</a> page. This example is rebuilt daily.</p>`;
   const methTitle='ASIC miner profitability formula and hashprice | joulemath';
   const methDesc=`ASIC miner profitability math on ${day} numbers: hashprice ${$(hp,4)} per TH/s per day, S21 XP breaks even near $${ex.be.toFixed(3)}/kWh. Formulas, worked example, sources.`;
   const ld={"@context":"https://schema.org","@graph":[{"@type":"TechArticle","headline":"How to calculate ASIC miner profitability, hashprice and GPU rent per kW","url":SITE+'/methodology/',"dateModified":edMeth,"datePublished":"2026-10-21","author":{"@type":"Organization","name":"joulemath","url":SITE+'/'},"publisher":{"@type":"Organization","name":"joulemath","url":SITE+'/'},"about":["Hashprice","Bitcoin mining profitability","GPU rental"]},
    {"@type":"BreadcrumbList","name":"Home / Methodology","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":SITE+'/'},{"@type":"ListItem","position":2,"name":"Methodology","item":SITE+'/methodology/'}]}]};
   for(const [k,v] of [['<!--meth-ld-->',`<script type="application/ld+json">${JSON.stringify(ld)}</script>`],['<!--meth-date-->',stamp(edMeth)],['<!--meth-answer-->',ans],['<!--meth-example-->',exH+'\n'+today+'\n'+costH],['<!--meth-desc-->',esc(methDesc)],['<!--meth-title-->',esc(methTitle)]]){if(!h.includes(k))throw new Error('meth marker '+k);h=h.split(k).join(v);}
   fs.writeFileSync(f,h);}
  console.log('asic: hashprice',hp.toFixed(4),'pages',MODELS.length);
  return {hp,btc,D,reward,eurPerUsd:pr.EUR/pr.USD,when,iso,day,updated,mon,dshort,prev,prevPct,prevTxt,dataLine,page,models:all,adj,retargetTxt,costBtc};
}
