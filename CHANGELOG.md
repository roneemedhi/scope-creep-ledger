# Changelog

## 1.1.0, 2026-12-31 (prepared, not deployed)

- Dark theme added alongside the original paper-ledger design, same layout, pre-paint external theme.js, saved choice over prefers-color-scheme, WCAG AA text, 48px controls, no overlap or horizontal overflow from 320px to 2560px.
- Agreed fee and hourly rate limited to 0 to 1,000,000, revisions to 100 and hours to 200, each with a plain-English note when limited. Stored state repaired on load, never NaN or Infinity.
- New CSP, edge-case and theme-contrast tests.

## 1.0.0

- Initial local build: project settings, request ledger, unpaid and approved totals, creep verdict, change-note generator with copy and download, CSV export, fictional sample, and local persistence.
