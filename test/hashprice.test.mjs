import assert from 'node:assert/strict';
import {test} from 'node:test';
import {dailySeries} from '../hashprice.mjs';

test('daily hashprice uses the difficulty in effect at midday, the day average reward and the day average price', () => {
  const day=86400, now=Date.UTC(2026,11,15,10)/1000, d0=Math.floor(now/day)*day-day; // yesterday 00:00 UTC
  const adjs=[[d0+50000,1,200e12,1.1],[d0-10*day,0,100e12,1]]; // change after midday, so yesterday still uses 100 T
  const rewards=[{timestamp:d0+100,avgRewards:3.1e8},{timestamp:d0+200,avgRewards:3.2e8}];
  const prices=[{time:d0,USD:40000},{time:d0+3600,USD:60000}];
  const s=dailySeries(adjs,rewards,prices,{days:1,now:now*1000});
  assert.equal(s.length,1);
  const want=86400e15/(100e12*2**32)*3.15*50000;
  assert.ok(Math.abs(s[0].hp-want)<1e-9);
  assert.equal(s[0].diff,100e12);
});
