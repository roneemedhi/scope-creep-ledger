import test from 'node:test';
import assert from 'node:assert/strict';
import { clampNumber, sanitiseState, validateRequest, computeTotals, formatMoney, entryValue } from '../assets/logic.js';
test('numeric inputs clamp to 0..1,000,000 and never NaN', () => {
  assert.equal(clampNumber(2000000), 1000000);
  assert.equal(clampNumber(-50), 0);
  assert.equal(clampNumber('nope'), 0);
  const s = sanitiseState({ settings: { agreedFee: 2000000, hourlyRate: -50, includedRevisions: 2000000 }, entries: 'junk' });
  assert.equal(s.settings.agreedFee, 1000000);
  assert.equal(s.settings.hourlyRate, 0);
  assert.equal(s.settings.includedRevisions, 100);
  assert.deepEqual(s.entries, []);
});
test('hours validation explains limits, totals stay finite', () => {
  assert.match(validateRequest({ title: 'x', hours: 2000000 }).errors.hours, /1,000,000/);
  assert.match(validateRequest({ title: 'x', hours: -50 }).errors.hours, /more than 0/);
  const t = computeTotals([{ hours: 2000000, status: 'unpaid' }], { hourlyRate: 2000000, agreedFee: 1 });
  assert.ok(Number.isFinite(t.unpaidValue) && Number.isFinite(t.creepPercent));
  assert.ok(Number.isFinite(entryValue({ hours: Infinity }, Infinity)));
  assert.doesNotMatch(formatMoney(Infinity), /NaN|Infinity/);
});
