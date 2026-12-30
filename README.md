# FileSure Company Search

A take-home project for searching 600 fictional Indian company registrations. Search by current name, former name or registration number, then narrow the results by state and status. This demonstration uses a fixed CSV snapshot and has no live registry connection.

## Run locally

Tested with Node.js 22.17.1 and npm 11.21.3. From a fresh checkout, run these commands in the directory containing `package.json`.

```sh
npm ci
npm run dev
```

Open [localhost on port 3000](http://localhost:3000). No environment variables, API keys or database setup are required. The lockfile was generated with npm 11. If npm 10 reports an internal `edgesOut` error, run `npx --yes npm@11.21.3 ci` instead.

## Try these searches

| Search | What to look for |
| --- | --- |
| `Manthan Logistics Private Limited` | Five registrations share this name. Telangana and Active narrow them to two. Compare the numbers and incorporation dates. |
| `Everlne Foods` | A typo in a former name leads to Quillon Agro India Private Limited. |
| `2301` | A sequence inside the registration number for Manthan Software India Private Limited. |
| `C` | Current and former names are checked from the first letter. Clear any active filters to see all 20 matches. |

Use the arrow keys and Enter to select a suggestion, or Escape to dismiss it. Filters persist when you change or clear the query. Share the current URL to reproduce a search. Up to four submitted searches are stored in the browser and can be cleared beside the empty input.

## How it works

Next.js App Router reads and validates [the CSV](public/data/companies.csv) with Papa Parse during the production build. React reuses a client-side search index with deterministic matching and Fuse.js spelling suggestions. Registration numbers identify records, so duplicate names stay separate. Matching and filters run before display sorting and pagination.

The CSV is publicly accessible and queries appear in URLs. Use fictional data only. The supplied records cover PTC and PLC registrations. The number parser assumes names contain no digits. Nonblank input over 120 UTF-16 code units receives a validation message.

## Verify the project

Stop the development server before building. Run the production server with the final command below.

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm start
```

For browser tests, build first. Playwright starts or reuses a production server on port 3110. Stop any older server on that port before testing a new build.

```sh
npx playwright install chromium
npm run test:e2e
```

Alternatively, to use an installed copy of Google Chrome in PowerShell, run these commands after building.

```powershell
$env:BROWSER_CHANNEL = 'chrome'
npm.cmd run test:e2e
```

## Project guide

| Path | Contents |
| --- | --- |
| [src/app](src/app) | Routes, layout, styles, loading and error states |
| [src/components](src/components) | Search, result cards, filters and details |
| [src/lib](src/lib) and [src/types](src/types) | Typed data, normalization, ranking, filtering and pagination |
| [tests](tests) | Vitest checks and Playwright browser journeys |
| [Architecture](docs/architecture.md) | Dataset findings, ranking rules and trade-offs |
| [Search evaluation](docs/evaluation.md) | Expected and actual registration rankings for 34 cases |
| [QA report](docs/testing-report.md) | Local verification, performance, accessibility and remaining limits |

To regenerate the search evaluation with fresh timings, run the following in PowerShell. This updates the tracked report at `docs/evaluation.md`.

```powershell
$env:EVALUATE = '1'
npm.cmd test
Remove-Item Env:EVALUATE
```
# filesure-company-search
