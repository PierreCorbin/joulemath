import assert from 'node:assert/strict';
import {test} from 'node:test';
import {breakEvenAt, NEW} from '../breakeven.mjs';

test('breakEvenAt matches net daily revenue divided by daily kWh after 2% pool fee', () => {
  const be = breakEvenAt(270, 3645, 0.022);
  const want = (270 * 0.022 * 0.98) / (3.645 * 24);
  assert.ok(Math.abs(be - want) < 1e-12);
});

test('NEW includes Antminer S23 XP Hyd. and S23 Hyd. with consistent derived watts', () => {
  const xp = NEW.find(m => m.slug === 'antminer-s23-xp-hyd');
  const h = NEW.find(m => m.slug === 'antminer-s23-hyd');
  assert.ok(xp && h);
  assert.equal(xp.w, Math.round(xp.th * xp.jth));
  assert.equal(h.w, Math.round(h.th * h.jth));
});
