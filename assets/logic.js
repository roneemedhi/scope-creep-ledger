export const CURRENCIES = { INR: '₹', USD: '$', GBP: '£', EUR: '€' };
export const TYPES = ['extra deliverable', 'revision', 'rush work', 'meeting', 'other'];
export const STATUSES = ['unpaid', 'approved', 'declined', 'included'];

export function clampNumber(value, min = 0, max = 1000000, fallback = 0) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function formatMoney(amount, currency = 'INR') {
  const symbol = CURRENCIES[currency] || '₹';
  const n = clampNumber(amount, -1000000000000, 1000000000000, 0);
  return `${symbol}${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export function validateRequest(input = {}) {
  const errors = {};
  const title = String(input.title ?? '').trim().slice(0, 300);
  const hours = Number(input.hours);
  if (!title) errors.title = 'Give the request a short title.';
  if (!Number.isFinite(hours) || hours <= 0) errors.hours = 'Hours must be more than 0.';
  else if (hours > 1000000) errors.hours = 'Hours are limited to 1,000,000. Enter 200 or less for one entry, and split larger work into separate entries.';
  else if (hours > 200) errors.hours = 'Hours must be 200 or less. Split larger work into separate entries.';
  if (input.type && !TYPES.includes(input.type)) errors.type = 'Choose a valid type.';
  if (input.status && !STATUSES.includes(input.status)) errors.status = 'Choose a valid status.';
  return { valid: Object.keys(errors).length === 0, errors, title, hours };
}

export function entryValue(entry, hourlyRate) {
  const h = clampNumber(entry?.hours, 0, 1000000, 0);
  const r = clampNumber(hourlyRate, 0, 1000000, 0);
  return Math.round(clampNumber(h * r, 0, 1000000000000, 0) * 100) / 100;
}

export function computeTotals(entries = [], settings = {}) {
  const rate = clampNumber(settings.hourlyRate, 0, 1000000, 0);
  const fee = clampNumber(settings.agreedFee, 0, 1000000, 0);
  let unpaidHours = 0, unpaidValue = 0, approvedValue = 0, approvedHours = 0;
  let includedHours = 0, declinedHours = 0;
  for (const e of entries) {
    const h = clampNumber(e.hours, 0, 1000000, 0);
    const v = entryValue(e, rate);
    if (e.status === 'unpaid') { unpaidHours += h; unpaidValue += v; }
    else if (e.status === 'approved') { approvedHours += h; approvedValue += v; }
    else if (e.status === 'included') includedHours += h;
    else if (e.status === 'declined') declinedHours += h;
  }
  unpaidValue = Math.round(unpaidValue * 100) / 100;
  approvedValue = Math.round(approvedValue * 100) / 100;
  const creepPercent = fee > 0 ? clampNumber(Math.round((unpaidValue / fee) * 1000) / 10, 0, 1000000, 0) : 0;
  return { unpaidHours: round1(unpaidHours), unpaidValue, approvedHours: round1(approvedHours), approvedValue, includedHours: round1(includedHours), declinedHours: round1(declinedHours), creepPercent, count: entries.length };
}
function round1(n) { return Math.round(n * 10) / 10; }

export function verdictFor(creepPercent, unpaidHours = 0) {
  const p = clampNumber(creepPercent, 0, 1000000, 0);
  if (p >= 15 || unpaidHours >= 20) return { level: 'serious', label: 'Serious scope creep', message: 'Unpaid extras are now a material share of the agreed fee. Pause new extras and agree a change, a scope swap, or a new deadline before continuing.' };
  if (p >= 5 || unpaidHours >= 5) return { level: 'watch', label: 'Watch it', message: 'Small extras are adding up. Send a friendly change note now while the list is still short.' };
  return { level: 'healthy', label: 'Healthy', message: 'Extras are within a manageable range. Keep logging requests as they arrive so nothing slips through.' };
}

export function buildChangeNote({ settings = {}, entries = [], tone = 'polite' } = {}) {
  const currency = settings.currency || 'INR';
  const totals = computeTotals(entries, settings);
  const unpaid = entries.filter(e => e.status === 'unpaid');
  const project = String(settings.projectLabel || 'this project').trim() || 'this project';
  const greetings = {
    polite: 'Hello,',
    firm: 'Hello,',
    friendly: 'Hi there,'
  };
  const intros = {
    polite: `Thank you for the recent requests on ${project}. I have logged them below so we can agree how to handle them fairly.`,
    firm: `I am writing about additional requests on ${project} that sit outside our agreed scope. I have logged them below and need your decision before I start them.`,
    friendly: `Quick note on ${project}. A few extra requests have come in, so I have popped them in one list to keep things simple for both of us.`
  };
  const lines = [greetings[tone] || greetings.polite, '', intros[tone] || intros.polite, ''];
  if (unpaid.length === 0) {
    lines.push('There are currently no unpaid extra requests logged.');
  } else {
    lines.push('Extra requests not yet approved:');
    for (const e of unpaid) {
      lines.push(`- ${e.title} (${e.type}, ${e.hours}h, ${formatMoney(entryValue(e, settings.hourlyRate), currency)})`);
    }
    lines.push('', `Total: ${totals.unpaidHours} hours, ${formatMoney(totals.unpaidValue, currency)} at the agreed rate.`);
    if (Number(settings.agreedFee) > 0) lines.push(`That is about ${totals.creepPercent}% on top of the agreed fee of ${formatMoney(settings.agreedFee, currency)}.`);
  }
  lines.push('', 'Could you please choose one option?', '1. Approve these as a paid change.', '2. Swap out some agreed scope of similar value.', '3. Move the deadline so the extras fit without rush work.', '');
  if (tone === 'firm') lines.push('I will keep the original scope on track in the meantime and will not start the extras until we agree one of the options above.', '');
  else if (tone === 'friendly') lines.push('Happy to go with whichever option suits you best. A quick reply is plenty.', '');
  else lines.push('Please let me know which option you prefer and I will update the plan straight away.', '');
  lines.push('Thanks,', 'Ronee Medhi');
  return lines.join('\n');
}

function csvCell(v) {
  const s = String(v ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCSV(entries = [], settings = {}) {
  const header = ['title', 'type', 'hours', 'value', 'currency', 'status'];
  const rows = entries.map(e => [e.title, e.type, e.hours, entryValue(e, settings.hourlyRate), settings.currency || 'INR', e.status].map(csvCell).join(','));
  return [header.join(','), ...rows].join('\n') + '\n';
}

export function sanitiseState(raw) {
  const fallback = defaultState();
  if (!raw || typeof raw !== 'object') return fallback;
  const s = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
  const settings = {
    projectLabel: String(s.projectLabel ?? fallback.settings.projectLabel).slice(0, 120),
    agreedFee: clampNumber(s.agreedFee, 0, 1000000, fallback.settings.agreedFee),
    currency: CURRENCIES[s.currency] ? s.currency : 'INR',
    hourlyRate: clampNumber(s.hourlyRate, 0, 1000000, fallback.settings.hourlyRate),
    includedRevisions: Math.round(clampNumber(s.includedRevisions, 0, 100, fallback.settings.includedRevisions))
  };
  const entries = Array.isArray(raw.entries) ? raw.entries.slice(0, 500).map((e, i) => {
    if (!e || typeof e !== 'object') return null;
    const title = String(e.title ?? '').trim().slice(0, 300);
    const hours = Number(e.hours);
    if (!title || !Number.isFinite(hours) || hours <= 0 || hours > 200) return null;
    return {
      id: String(e.id || `entry-${i}`).slice(0, 64),
      title,
      type: TYPES.includes(e.type) ? e.type : 'other',
      hours,
      status: STATUSES.includes(e.status) ? e.status : 'unpaid'
    };
  }).filter(Boolean) : [];
  return { settings, entries };
}

export function defaultState() {
  return {
    settings: { projectLabel: 'Sample project for a fictional client', agreedFee: 80000, currency: 'INR', hourlyRate: 2500, includedRevisions: 2 },
    entries: []
  };
}

export function sampleState() {
  return {
    settings: { projectLabel: 'Sample brand site for a fictional bakery', agreedFee: 80000, currency: 'INR', hourlyRate: 2500, includedRevisions: 2 },
    entries: [
      { id: 'sample-1', title: 'Extra landing page for a seasonal offer', type: 'extra deliverable', hours: 6, status: 'unpaid' },
      { id: 'sample-2', title: 'Third full homepage revision', type: 'revision', hours: 3, status: 'unpaid' },
      { id: 'sample-3', title: 'Same-day turnaround on menu updates', type: 'rush work', hours: 2, status: 'approved' },
      { id: 'sample-4', title: 'Copy tweak within agreed revisions', type: 'revision', hours: 1, status: 'included' }
    ]
  };
}
