import { computeTotals, verdictFor, buildChangeNote, toCSV, validateRequest, formatMoney, entryValue, sanitiseState, sampleState, defaultState, STATUSES, clampNumber } from './logic.js';

const KEY = 'scope-creep-ledger-v1';
let state = load();
const $ = id => document.getElementById(id);
const els = {
  projectLabel: $('projectLabel'), agreedFee: $('agreedFee'), currency: $('currency'),
  hourlyRate: $('hourlyRate'), includedRevisions: $('includedRevisions'),
  addForm: $('addForm'), reqTitle: $('reqTitle'), reqType: $('reqType'), reqHours: $('reqHours'), reqStatus: $('reqStatus'),
  titleError: $('titleError'), hoursError: $('hoursError'),
  ledgerBody: $('ledgerBody'), ledgerTable: $('ledgerTable'), emptyState: $('emptyState'),
  unpaidHours: $('unpaidHours'), unpaidValue: $('unpaidValue'), approvedValue: $('approvedValue'), creepPercent: $('creepPercent'),
  verdict: $('verdict'), verdictLabel: $('verdictLabel'), verdictMessage: $('verdictMessage'),
  tone: $('tone'), noteText: $('noteText'), copyStatus: $('copyStatus'), actionStatus: $('actionStatus')
};

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? sanitiseState(JSON.parse(raw)) : sampleState();
  } catch { return sampleState(); }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage unavailable */ }
}
function syncSettingsInputs() {
  els.projectLabel.value = state.settings.projectLabel;
  els.agreedFee.value = state.settings.agreedFee;
  els.currency.value = state.settings.currency;
  els.hourlyRate.value = state.settings.hourlyRate;
  els.includedRevisions.value = state.settings.includedRevisions;
}
function clampField(el, max, label) {
  if (el.value === '') return;
  const raw = Number(el.value);
  if (!Number.isFinite(raw)) return;
  const first = clampNumber(raw, 0, 1000000, 0);
  const limited = clampNumber(first, 0, max, 0);
  if (limited !== raw) {
    el.value = String(limited);
    const note = $('clampNote');
    if (note) note.textContent = `${label} is limited to ${max.toLocaleString('en-GB')}, so ${raw.toLocaleString('en-GB')} was changed to ${limited.toLocaleString('en-GB')}. Values are first limited to 0 to 1,000,000.`;
  }
}
function readSettings() {
  state.settings = sanitiseState({ settings: {
    projectLabel: els.projectLabel.value,
    agreedFee: els.agreedFee.value,
    currency: els.currency.value,
    hourlyRate: els.hourlyRate.value,
    includedRevisions: els.includedRevisions.value
  }, entries: state.entries }).settings;
  save(); render(false);
}

function render(syncInputs = true) {
  if (syncInputs) syncSettingsInputs();
  const totals = computeTotals(state.entries, state.settings);
  const verdict = verdictFor(totals.creepPercent, totals.unpaidHours);
  els.unpaidHours.textContent = String(totals.unpaidHours);
  els.unpaidValue.textContent = formatMoney(totals.unpaidValue, state.settings.currency);
  els.approvedValue.textContent = formatMoney(totals.approvedValue, state.settings.currency);
  els.creepPercent.textContent = `${totals.creepPercent}%`;
  els.verdict.className = `verdict ${verdict.level}`;
  els.verdictLabel.textContent = verdict.label;
  els.verdictMessage.textContent = verdict.message;

  els.ledgerBody.replaceChildren();
  els.emptyState.hidden = state.entries.length > 0;
  els.ledgerTable.hidden = state.entries.length === 0;

  for (const entry of state.entries) {
    const tr = document.createElement('tr');
    const tdTitle = document.createElement('td'); tdTitle.className = 'title'; tdTitle.textContent = entry.title;
    const tdType = document.createElement('td'); tdType.textContent = entry.type;
    const tdHours = document.createElement('td'); tdHours.textContent = String(entry.hours);
    const tdValue = document.createElement('td'); tdValue.textContent = formatMoney(entryValue(entry, state.settings.hourlyRate), state.settings.currency);
    const tdStatus = document.createElement('td');
    const select = document.createElement('select');
    select.setAttribute('aria-label', `Status for ${entry.title}`);
    for (const s of STATUSES) {
      const opt = document.createElement('option'); opt.value = s; opt.textContent = s[0].toUpperCase() + s.slice(1);
      if (s === entry.status) opt.selected = true;
      select.append(opt);
    }
    select.addEventListener('change', () => { entry.status = select.value; save(); render(false); });
    tdStatus.append(select);
    const tdRemove = document.createElement('td');
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'remove-btn'; btn.textContent = 'Remove';
    btn.setAttribute('aria-label', `Remove ${entry.title}`);
    btn.addEventListener('click', () => {
      if (window.confirm(`Remove "${entry.title}" from the ledger?`)) {
        state.entries = state.entries.filter(e => e.id !== entry.id);
        save(); render(false); els.actionStatus.textContent = 'Entry removed.';
      }
    });
    tdRemove.append(btn);
    tr.append(tdTitle, tdType, tdHours, tdValue, tdStatus, tdRemove);
    els.ledgerBody.append(tr);
  }
  els.noteText.value = buildChangeNote({ settings: state.settings, entries: state.entries, tone: els.tone.value });
}

for (const el of [els.projectLabel, els.agreedFee, els.currency, els.hourlyRate, els.includedRevisions]) {
  el.addEventListener('input', readSettings);
  el.addEventListener('change', () => {
    clampField(els.agreedFee, 1000000, 'Agreed fee');
    clampField(els.hourlyRate, 1000000, 'Hourly rate');
    clampField(els.includedRevisions, 100, 'Included revisions');
    readSettings();
  });
}
els.reqHours.addEventListener('change', () => clampField(els.reqHours, 200, 'Estimated hours'));
els.tone.addEventListener('change', () => render(false));

els.addForm.addEventListener('submit', ev => {
  ev.preventDefault();
  const result = validateRequest({ title: els.reqTitle.value, hours: els.reqHours.value, type: els.reqType.value, status: els.reqStatus.value });
  els.titleError.hidden = !result.errors.title; els.titleError.textContent = result.errors.title || '';
  els.hoursError.hidden = !result.errors.hours; els.hoursError.textContent = result.errors.hours || '';
  if (!result.valid) { (result.errors.title ? els.reqTitle : els.reqHours).focus(); return; }
  state.entries.push({ id: `e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, title: result.title, type: els.reqType.value, hours: result.hours, status: els.reqStatus.value });
  save(); render(false);
  els.reqTitle.value = ''; els.reqHours.value = '';
  els.actionStatus.textContent = 'Request added to the ledger.';
  els.reqTitle.focus();
});

$('loadSample').addEventListener('click', () => { state = sampleState(); save(); render(true); els.actionStatus.textContent = 'Fictional sample loaded.'; });
$('clearAll').addEventListener('click', () => {
  if (window.confirm('Clear all ledger entries and reset project settings?')) {
    state = defaultState(); save(); render(true); els.actionStatus.textContent = 'Ledger cleared.';
  }
});

function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a'); a.href = url; a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$('exportCsv').addEventListener('click', () => { download('scope-creep-ledger.csv', toCSV(state.entries, state.settings), 'text/csv;charset=utf-8'); els.actionStatus.textContent = 'CSV exported.'; });
$('downloadNote').addEventListener('click', () => { download('change-note.txt', els.noteText.value, 'text/plain;charset=utf-8'); els.copyStatus.textContent = 'Change note downloaded as change-note.txt.'; });

$('copyNote').addEventListener('click', async () => {
  const text = els.noteText.value;
  try {
    await navigator.clipboard.writeText(text);
    els.copyStatus.textContent = 'Copied. Paste it into your email or message.';
  } catch {
    els.noteText.removeAttribute('readonly');
    els.noteText.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    els.noteText.setAttribute('readonly', '');
    els.copyStatus.textContent = ok ? 'Copied. Paste it into your email or message.' : 'Copy failed. The note is selected, press Ctrl+C or Cmd+C to copy it.';
  }
});

function unlockAdmin() {
  $('adminBadge').hidden = false;
  $('adminNote').hidden = false;
  const cta = $('enquiryCta'); if (cta) cta.hidden = true;
  for (const opt of els.tone.options) opt.disabled = false;
}
window.addEventListener('admin-unlocked', unlockAdmin);
if (document.documentElement.classList.contains('admin-unlocked')) unlockAdmin();

render(true);
