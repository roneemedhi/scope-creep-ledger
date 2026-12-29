import test from 'node:test';
import assert from 'node:assert/strict';
import { computeTotals, verdictFor, buildChangeNote, toCSV, validateRequest, sanitiseState, sampleState } from '../assets/logic.js';

const settings = { projectLabel: 'Sample', agreedFee: 80000, currency: 'INR', hourlyRate: 2500, includedRevisions: 2 };
const entries = [
  { id: '1', title: 'Extra page', type: 'extra deliverable', hours: 6, status: 'unpaid' },
  { id: '2', title: 'Revision', type: 'revision', hours: 3, status: 'unpaid' },
  { id: '3', title: 'Rush', type: 'rush work', hours: 2, status: 'approved' },
  { id: '4', title: 'Tweak', type: 'revision', hours: 1, status: 'included' },
  { id: '5', title: 'No', type: 'other', hours: 4, status: 'declined' }
];

test('totals separate unpaid and approved', () => {
  const t = computeTotals(entries, settings);
  assert.equal(t.unpaidHours, 9);
  assert.equal(t.unpaidValue, 22500);
  assert.equal(t.approvedValue, 5000);
  assert.equal(t.creepPercent, 28.1);
  assert.equal(t.includedHours, 1);
  assert.equal(t.declinedHours, 4);
});

test('totals handle zero fee without dividing by zero', () => {
  assert.equal(computeTotals(entries, { ...settings, agreedFee: 0 }).creepPercent, 0);
  assert.equal(computeTotals([], settings).unpaidValue, 0);
});

test('verdict thresholds', () => {
  assert.equal(verdictFor(0, 0).level, 'healthy');
  assert.equal(verdictFor(4.9, 4).level, 'healthy');
  assert.equal(verdictFor(5, 1).level, 'watch');
  assert.equal(verdictFor(1, 5).level, 'watch');
  assert.equal(verdictFor(14.9, 10).level, 'watch');
  assert.equal(verdictFor(15, 1).level, 'serious');
  assert.equal(verdictFor(1, 20).level, 'serious');
});

test('change note names unpaid items, total and options in each tone', () => {
  for (const tone of ['polite', 'firm', 'friendly']) {
    const note = buildChangeNote({ settings, entries, tone });
    assert.match(note, /Extra page/);
    assert.match(note, /9 hours/);
    assert.match(note, /Approve these as a paid change/);
    assert.match(note, /Swap out some agreed scope/);
    assert.match(note, /Move the deadline/);
    assert.doesNotMatch(note, /- Rush/);
  }
  assert.match(buildChangeNote({ settings, entries: [], tone: 'polite' }), /no unpaid/);
});

test('CSV escapes commas, quotes and newlines', () => {
  const csv = toCSV([{ title: 'Page, "special"\nversion', type: 'other', hours: 1, status: 'unpaid' }], settings);
  assert.match(csv, /"Page, ""special""\nversion"/);
  assert.ok(csv.startsWith('title,type,hours,value,currency,status\n'));
});

test('validation rejects empty title and bad hours', () => {
  assert.equal(validateRequest({ title: ' ', hours: 2 }).valid, false);
  assert.ok(validateRequest({ title: 'x', hours: 0 }).errors.hours);
  assert.ok(validateRequest({ title: 'x', hours: -1 }).errors.hours);
  assert.ok(validateRequest({ title: 'x', hours: 201 }).errors.hours);
  assert.ok(validateRequest({ title: 'x', hours: 'abc' }).errors.hours);
  assert.equal(validateRequest({ title: 'x', hours: 200 }).valid, true);
});

test('sanitise drops malformed stored entries and clamps settings', () => {
  const s = sanitiseState({ settings: { currency: 'XXX', agreedFee: -5 }, entries: [{ title: '', hours: 1 }, { title: 'Ok', hours: 2, type: 'bogus', status: 'bogus' }, null] });
  assert.equal(s.settings.currency, 'INR');
  assert.equal(s.settings.agreedFee, 0);
  assert.equal(s.entries.length, 1);
  assert.equal(s.entries[0].type, 'other');
  assert.equal(sanitiseState(null).entries.length, 0);
  assert.equal(sampleState().entries.length, 4);
});
