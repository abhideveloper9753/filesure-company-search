# FileSure Company Search — Local QA report

The final local run passed all mandatory checks listed below. The results cover the supplied fictional dataset and a local production build in Chrome. Hosted environments and other browsers were outside this test run.

## Requirements and evidence

| Requirement | Final result | Evidence |
| --- | --- | --- |
| Current and former names | Pass | Every record retrieved in its exact tier. Case, spaces, punctuation, abbreviations, prefixes, reordered tokens and former names tested. |
| Registration lookup | Pass | All 600 exact IDs retrieved individually. Numeric and mixed fragments checked at all three positions. |
| Typo tolerance | Pass on sample | Missing, extra, wrong and swapped letters in curated cases. Additional systematic sample below. |
| Similar and identical companies | Pass | All 424 literal names checked for top positions, unique IDs and stable order. 132 repeated names cover 308 records. No merging. |
| State and status | Pass | All 40 combinations compared to independent row predicates. Delhi and Active retained 42 after clearing a query. West Bengal and Active returned U91543WB1991PTC100411 for current name, alias, misspelled alias and number. |
| Empty, invalid, long or excluded queries | Pass | Clear action, whitespace, emoji, Unicode, HTML-like text, punctuation, unknown IDs, 10,000 characters in Chrome and 100,000 in Vitest. Separate messages for filtered-out and absent matches. |
| Desktop and mobile | Pass in Chrome | 320, 375, 390, 768, 1024 and 1440 CSS pixels. List positioning, longest name, empty state, dialog width and horizontal overflow checked. Visible button, select and input boxes met a 24 × 24 CSS pixel minimum in the sampled result state. |
| Maintainability | Pass on inspection | Cached CSV loader, pure index, ranking, filtering, sorting and pagination. UI reuses ranked matches. No unused locals or parameters reported. No obsolete preview matcher or redundant direct dependency identified. |

## Data and search accuracy

Both the downloaded CSV and public/data/companies.csv had SHA-256 `FAD7D590EC092E0FD3C67A2CD499B39F7E7A84906CFC5357FDE6277B1A572E09` before and after QA. No older recorded digest was available. Chrome compared all seven displayed fields on 600 cards over 60 pages with the CSV, including 510 missing aliases, date order and independently grouped INR amounts.

| Dataset-wide criterion | Passed | Failed |
| --- | ---: | ---: |
| Unique ID returns only itself | 600 | 0 |
| Current name returns that ID as exact, repeated query has same order | 600 | 0 |
| Former name retrieves its ID before weaker matches | 90 | 0 |
| Prefix (5), middle (6) and suffix (5) ID fragments have exactly the expected set | 1,800 | 0 |
| Remove third name character from every tenth record starting with the first, target still retrieved | 60 | 0 |
| Increment last ID digit modulo ten on the same sample, only intended company returned | 60 | 0 |
| **Total row-based checks** | **3,210** | **0** |

100% on these criteria. Queries may repeat across rows. This measures retrieval and specified ordering, not general precision or future data quality. [Curated evaluation](evaluation.md) gives ranked IDs for 34 additional cases covered by the standard tests. No threshold changes. The first alias test wrongly required a former name to rank first even when a current name matched. 53 former-name records overlap a normalized current name. The corrected test requires exact current hits first and all exact aliases ahead of partial or fuzzy hits.

## Test runs and regressions

Baseline before new tests: 73 Vitest and 12 Playwright passed. Final standard runs: **78 Vitest and 15 Playwright passed, zero failed or skipped**. Six dedicated browser regressions within the 15 cover state and status resets, hover plus button or Enter, explicit suggestion clicks, and short-query consistency. Other journeys cover keyboard selection, clipboard, sorting-independent suggestions, Back/Forward, malformed parameters, page clamping and mobile filters.

- C, CH, CHA, CHAN and can retrieve the 20 Chandika registrations. Delhi plus Active leaves one for CH.
- 1, 10, 100, 1000, 10000, 100000, 2301 and U63 are compared against literal CSV matches. Counts are 600, 110, 10, 2, 1, 1, 1 and 9 respectively.
- Query, filter and sort changes reset pagination. Next, Previous, refresh and history restore the expected criteria. Individual removal and reset preserve the query.

## Issues and corrections

| Finding | Root cause and fix | Verification |
| --- | --- | --- |
| Full-width １０００ returned zero | src/lib/search-engine.ts classified digits before Unicode normalization. Apply NFKC before routing. | Same two IDs as 1000, tested in unit and browser suites. |
| Long whitespace showed All companies 0 | Length validation ran before recognizing blank input. Only nonblank over-limit input is invalid. | 500 spaces restore the full list. |
| Keyboard focus invisible after Enter | src/app/globals.css suppressed the results heading outline. Remove the override. | Initial browser assertion failed. Final computed outline was 3px solid. |
| Console 404 | Chrome requested a missing favicon. src/app/icon.svg reuses the existing brand paths. | Static icon route built. Final browser audit observed no failed responses. |
| Shared URLs repeated search | src/components/directory.tsx performed a second search during restoration. Reuse the existing clamped page when correcting the URL. | Invalid parameters, out-of-range page, reload and navigation passed. |

## Accessibility and reliability

Chrome with axe-core 4.14.1 found zero automated violations on initial results, active suggestions, details, mobile filters and invalid input using WCAG 2 A/AA, 2.1 A/AA and 2.2 AA tags. Contrast was incomplete on three views due to the gradient. Calculated against its darker endpoint, heading text was 14.73:1, supporting text 6.37:1 and error text 6.51:1. These are CSS colour checks, not exhaustive pixel measurements. Keyboard tests cover accessible labels, active descendant, Escape, focus return, live counts and pagination. No required animation or custom motion was found.

No unhandled page errors, browser console warnings/errors or off-origin requests appeared in the final sampled sessions. The CLI emitted a colour-environment warning unrelated to page execution. Blocked storage fell back to memory. The source review found no embedded secrets or unsafe HTML injection. Highlighting uses React text and restricted patterns. npm audit returned zero known advisories across the dependency tree (512 total reported). No upgrades. Search URLs, four recent searches in local storage and the public fictional dataset remain visible by design.

## Performance

Windows x64, Node 22.17.1, Next 16.5.3 webpack production build, Chrome 159.0.8154.113 headless, localhost. Warm Node means after five warmups, 30 iterations for read, parse and index, 200 for each other operation. Timings vary with machine load.

| Operation | Mean ms |
| --- | ---: |
| Local UTF-8 file read | 0.6674 |
| Parse and validate | 9.7684 |
| Build index | 4.0277 |
| Exact registration / exact name | 0.0021 / 1.0115 |
| Chandka Textiles / C | 0.9407 / 0.2763 |
| Delhi + Active filtering | 0.0289 |

Three new Chrome contexts at 1440 × 900 gave navigation start to load end of 582, 522 and 650 ms. First contentful paint was reported in two runs (360 and 260 ms). Eight initial JS responses totalled 154,915 encoded bytes and 507,157 decoded bytes. CSS was 4,441 encoded bytes and HTML 25,245. These are initial-route resources, not all build files. Ten input events through two animation frames took 15–38 ms (median 29 ms), a responsiveness proxy, not a user-perceived latency guarantee. No debounce or ranking change justified.

## Reproduction

Run from the project directory in PowerShell. The standard tests include the search cases. The optional timing run repeats the coverage file with one extra benchmark.

```powershell
npm.cmd audit --json
npm.cmd test
npm.cmd run lint
npm.cmd run typecheck
node node_modules/typescript/bin/tsc --noEmit --noUnusedLocals --noUnusedParameters
npm.cmd run build
node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3110
# Separate terminal in the project
$env:BROWSER_CHANNEL='chrome'
node node_modules/@playwright/test/cli.js test --workers=1 --reporter=list
$env:MEASURE='1'
node node_modules/vitest/vitest.mjs run tests/coverage.test.ts --reporter=verbose --silent=false
Remove-Item Env:MEASURE
```

The build prerendered four static pages and the production root returned HTTP 200. Additional ad hoc checks used Playwright with the installed axe-core script and browser Performance API.

**Unverified:** Physical devices, real screen readers, other browser engines, hosted performance, deployment settings and full WCAG compliance. A shared URL may briefly show the static default list before client restoration. Approximate IDs deliberately require one unique near-complete match. The dataset has no LLP identifiers. Recheck these boundaries if the data changes.
