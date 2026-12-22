import assert from 'node:assert/strict';
import {test} from 'node:test';
import {asicKwGross,asicKwNet,gpuKwGross,gpuKwNet,SNAPSHOTS} from '../energyIndex.mjs';

test('asicKwGross and asicKwNet compute per-kW Bitcoin mining revenue after 2% pool fee and power', () => {
  const gross=asicKwGross(13.5,21.53);
  assert.ok(Math.abs(gross-(21.53/13.5)*0.98)<1e-9);
  const net=asicKwNet(13.5,21.53,0.05);
  assert.ok(Math.abs(net-(gross-1.2))<1e-9);
});

test('gpuKwGross and gpuKwNet compute per-kW GPU revenue with utilization, wattage and host divisor', () => {
  assert.ok(Math.abs(gpuKwGross(2.63,1000)-44.184)<1e-9);
  assert.ok(Math.abs(gpuKwNet(2.63,1000)-42.984)<1e-9);
  const want=(0.598/1.25)*24*0.7*(1000/725);
  assert.ok(Math.abs(gpuKwGross(0.598,725,{hostDiv:1.25})-want)<1e-9);
});

test('SNAPSHOTS has 8 weekly Monday reads from Nov 2 to Dec 21, 2026', () => {
  assert.equal(SNAPSHOTS.length,8);
  assert.equal(SNAPSHOTS[0].date,'2026-11-02');
  assert.equal(SNAPSHOTS[SNAPSHOTS.length-1].date,'2026-12-21');
});
