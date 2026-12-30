# Company Search architecture

Accountants, lawyers and business owners need to identify a particular company even when several registrations share a name. The identifier is always company_number. No map, deduplication or React key should use the name alone.

## Supplied snapshot

Python CSV inspection found 600 rows. No required blanks, padded fields, invalid calendar dates or mismatched state codes or incorporation years were found. This is an internal consistency check, with no external registry verification.

| CSV column | Application value | Observations |
| --- | --- | --- |
| company_number | string | 600 unique 21-character IDs. U, five digits, two state letters, four year digits, PTC (506) or PLC (94), six digits |
| name | string | 424 distinct. 132 repeat across 308 records, up to five per name |
| old_name | string or null | 90 populated, 86 distinct, 510 empty. Aliases can repeat too |
| state | string | Uttar Pradesh 70, Delhi 70, Gujarat 67, Rajasthan 65, Karnataka 62, Maharashtra 60, West Bengal 57, Tamil Nadu 52, Kerala 52, Telangana 45 |
| incorporated | ISO date string | YYYY-MM-DD from 1985-01-05 through 2024-12-17. Keep date-only to avoid timezone shifts |
| status | string union | Active 339, Amalgamated 91, Strike Off 85, Under Liquidation 85 |
| paid_up_capital_inr | safe integer | Plain decimal digits, INR 200,000 through 49,900,000 |

Of the 424 names, 292 occur once, 100 twice, 24 three times, four occur four times and four occur five times.

There are 93 unordered pairs of distinct registered names equal after removing the standalone interior word India. This is one reproducible near-duplicate measure, not a general similarity threshold. Preserve India during search.

## Representative searches

- Exact lookup of Chandika Textiles Private Limited returns three companies including U63241UP2023PTC100000. Try the deliberately mistyped query “Chandka Textiles” against it.
- Everline Foods Pvt Ltd is the former name of Quillon Agro India Private Limited, U91543WB1991PTC100411.
- Distinguish Aarohan Logistics India Private Limited from Aarohan Logistics Private Limited.
- Manthan Logistics Private Limited has five registrations. Telangana and Active together leave U16488TG1997PTC100685 and U98736TG2000PTC157129. Even both filters cannot resolve this ambiguity. Show the number and date.

## Data path and boundaries

1. Next.js App Router prerenders src/app/page.tsx. The Node-only src/lib/data-loader.ts reads public/data/companies.csv once per module instance and shares the promise. Failed reads can retry. Restart development or rebuild after replacing the file.
2. src/lib/parse.ts uses Papa Parse for CSV quoting and empty lines. It checks the exact set of headers before mapping by name. Syntax errors stop parsing. Schema errors across rows are collected and reject the whole snapshot so a partial directory cannot look complete. Positions count logical records including the header and excluding skipped empty lines.
3. src/types/company.ts models raw and validated values. src/lib/normalize.ts creates separate derived keys without changing display text. The static page passes all validated rows to the client once.
4. src/lib/search-engine.ts builds normalized fields and a Fuse.js vocabulary index once per dataset in the client directory. A query produces one best hit per registration, with its reason and any literal highlight terms. Separate registrations survive ties.
5. src/lib/directory.ts applies state and status to ranked hits. The first five filtered hits feed autocomplete. A separate copy can be sorted by name or incorporation date in either direction before slicing ten rows per page. Empty searches keep CSV order by default.

## Matching and ranking

Name keys use NFKC, lowercase, normalized punctuation and spaces, and expand terminal Pvt Ltd and Ltd. The original fields remain visible. One- and two-character names match only the start of a current or previous name, case-insensitively. Legal suffixes alone are insufficient. All meaningful tokens must match within one field. Reordered partial words can match separate tokens. Complete legal names preserve the private/public distinction and the India qualifier for multi-token names.

Fuse searches distinct meaningful words, so repeated corporate suffixes cannot inflate a score. The threshold of 0.4 admits a two-position swap in a five-letter query. Location and field length penalties are disabled. Only words of 5 to 32 characters enter Fuse lookup. For a single three- or four-letter query without literal hits, a separate check permits one edit against the leading word prefix of a current or former name. This requires the same first letter and at least three characters of the candidate. A short literal match anywhere in the dataset suppresses this fallback before filters apply. A second check permits one insertion, deletion, substitution or adjacent swap per word. This trades recall for fewer unrelated companies. There are no numeric field weights. Explicit priority bands give current names precedence over aliases within each match strength.

1. Exact registration, exact current name, exact former name.
2. Literal registration fragment, current prefix, former prefix.
3. Current partial, former partial, current fuzzy, former fuzzy.
4. A unique approximate registration, clearly labeled.

Within a band prefer literal spelling over punctuation-normalized equivalence, earlier number fragments, contiguous phrases over scattered tokens, or lower summed Fuse cost as applicable. Break ties by registration number. For example, Indrayani Packaging (India) and Indrayani Packaging India previously tied on normalization. The exact display spelling now wins while both remain discoverable.

Queries containing digits after NFKC normalization take the identifier path because none of the supplied names contain digits. Ignore case, whitespace and hyphens. A fragment with at least one digit matches a contiguous sequence anywhere in the identifier, even for one digit. Earlier positions rank first, then registration number. Letters alone stay on the name path. A near match requires 20–22 characters and exactly one candidate at one edit. Literal fragments take precedence. The schema supports the supplied 21-character PTC and PLC registrations only. No LLP examples are present.

## Interaction and limitations

Query changes preserve state and status. Each change to the search criteria starts on page one. Browser history groups typing edits, with separate entries for filters, sort and pagination. A refreshed shared link briefly starts with static defaults until the client restores and clamps it. Valid queries are visible in the URL. Nonblank inputs over 120 UTF-16 code units show a message and are omitted from the URL. The interface never truncates the input. Punctuation alone is invalid. Fuzzy hits show a reason without speculative highlighting. Only literal text is marked with React elements.

Up to four submitted terms are stored locally in the browser, with an in-memory fallback. Clear history with the clear recent searches button beside an empty input. Use only fictional data here. The CSV is public, and a bad snapshot fails the build.

See [evaluation](evaluation.md) for ranked IDs and timings. The cases exercise this particular vocabulary and are not an estimate of precision on other datasets. See the [QA report](testing-report.md) for dataset-wide tests, accessibility checks and remaining limitations.
