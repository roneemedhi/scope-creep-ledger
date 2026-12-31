# Scope Creep Ledger

Log friendly extra client requests, see the unpaid value against your agreed fee, and copy a calm change note in under a minute.

**Live Interactive Demo: [Launch App](https://scopeledger.productbyronee.me)**

**Full Executive Portfolio: [productbyronee.me](https://productbyronee.me)**

![Scope Creep Ledger desktop preview](docs/preview-desktop.png)

![Scope Creep Ledger phone preview](docs/preview-phone.png)

## Overview

Extra requests often arrive as small friendly messages, then quietly eat unpaid hours. Scope Creep Ledger gives freelancers, consultants, and boutique agencies one paper-ledger style page to record each extra, price it at their hourly rate, and see how far it has crept beyond the agreed fee.

Everything runs in the browser. Data is stored only in the visitor's own local storage, sample data is fictional, and there are no payments in the app. A custom client-workflow setup is enquiry only.

## Key Capabilities

- Project settings for label, agreed fee, currency (INR, USD, GBP, EUR), hourly rate, and included revisions.
- Request ledger with type, estimated hours, and unpaid, approved, declined, or included status.
- Totals for unpaid hours and value, approved extra value, and creep as a percentage of the agreed fee.
- Plain-English verdict: healthy, watch it, or serious scope creep.
- Change-note generator in polite, firm, or friendly tone, naming unpaid items and offering approve, swap scope, or move deadline options.
- Copy to clipboard with fallback, download the note as text, and export the ledger as CSV.
- Fictional sample data, clear-all with confirmation, and local persistence with sanitised restore.
- Light and dark themes with a saved choice, system preference on first visit, WCAG AA text and 48px controls in both themes. Money and rate inputs are limited to 0 to 1,000,000 with a plain-English note when a value is changed.

## Tech Stack

Plain HTML, CSS, and JavaScript ES modules. No dependencies, no build step, no external fonts. Pure logic lives in `assets/logic.js` and is covered by Node's built-in test runner.

## Quickstart

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/` in a browser.

Run the tests with:

```bash
npm test
```

## Examples

Load the fictional sample to see a bakery brand-site project where two unpaid extras total 9 hours. Change an entry's status to approved and watch the unpaid value fall, then copy the generated change note.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Keep sample data fictional and never commit secrets or personal data.

## Licence

MIT. See [LICENSE](LICENSE).
