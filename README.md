# MSP Studio

Source of the public website **msanpiostudio.com**: finance, data and AI projects by Marcos San Pío.

- Static site (HTML, CSS, JavaScript). No build step, no tracking, no cookies.
- `index.html` and `assets/`: the shared map and pages. `projects/<name>/`: one folder per project.
- **MAVI** (merger valuation assumptions): `projects/mavi/`. Its data is refreshed weekly, and only when every automatic check passes.
- The Tutorial's film shots were generated with AI (Kling, through Higgsfield). The original files, with their Content Credentials (C2PA), are in `projects/mavi/tutorial/originals/`.
- Data sources: SEC merger proxy statements (DEFM14A) via the open dataset Fairness Ledger (MIT licence): release 0.1.0
  up to 2025; later filings are read with its open-source extractor and checked against the filing text before each release;
  10-year Treasury yields: U.S. Department of the Treasury, Daily Treasury Par Yield Curve Rates (CC0 1.0,
  https://catalog.data.gov/dataset/interest-rate-statistics-daily-treasury-yield-curve-rates). Fairness Ledger licence notice: `licenses/fairness-ledger-MIT.txt`.

`projects/mavi/data/mavi.js` is generated and published automatically by a private research repository. Do not edit it by hand.
