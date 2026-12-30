# FileSure — Company Search

A responsive company discovery application built for the FileSure take-home assignment. Search across 600 fictional company records using registered names, previous names, and registration numbers — even when the query contains a typo.

> This is an independent assessment project using the supplied demonstration dataset, not an official FileSure production service.

![Next.js](https://img.shields.io/badge/Next.js-App_Router-black) ![TypeScript](https://img.shields.io/badge/TypeScript-Strict-blue) ![React](https://img.shields.io/badge/React-UI-61DAFB) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-Styling-06B6D4)

## Live Demo

Deployment link: **[Add the Vercel URL after deployment]**

## Overview

Finding the right company can be difficult when names are similar, registration numbers are incomplete, or a business has changed its registered name. This application provides a focused search experience for Chartered Accountants, lawyers, and business owners.

## Features

- Exact, prefix, partial, and typo-tolerant company name search.
- Search by previous company name and registration number.
- Single-character name prefixes and short numeric registration-number fragments.
- Deterministic relevance ranking with exact-match precedence.
- Separate results for companies with identical names.
- Persistent state and status filters, including combined filtering.
- Relevance-ranked autocomplete and keyboard navigation.
- Match reason indicators and search highlighting.
- Sorting, pagination, company details, and registration-number copying.
- Shareable search URLs and responsive desktop/mobile layouts.
- Helpful empty, error, and no-results states.

## Technology Stack

| Technology | Purpose |
| --- | --- |
| Next.js / React | Application and interface |
| TypeScript | Type-safe data and search logic |
| Tailwind CSS | Responsive styling |
| Papa Parse | CSV parsing |
| Fuse.js | Fuzzy search |
| Vitest | Unit and regression testing |
| Playwright | Browser and integration testing |
| Vercel | Intended deployment platform |

## Architecture

```mermaid
flowchart TD
    A[Original CSV dataset] --> B[Parsing and validation]
    B --> C[Normalized company records]
    C --> D[Search index and matching]
    E[User query] --> D
    D --> F[Relevance ranking]
    F --> G[State and status filters]
    G --> H[Autocomplete suggestions]
    G --> I[Display sorting]
    I --> J[Pagination]
    J --> K[Company result cards]
```

The search logic is separated from the presentation layer. A lightweight client-side approach is appropriate for the supplied static dataset and avoids unnecessary backend infrastructure, database setup, and external search services.

## Search Behaviour

| Query type | Strategy |
| --- | --- |
| Exact registration number | Highest-priority exact match |
| Company name | Normalized exact, prefix and partial matching |
| Previous company name | Search previous names and display the current company |
| Short name prefix | Deterministic prefix matching |
| Partial registration number | Exact substring matching |
| Misspelled name | Controlled fuzzy matching |
| Misspelled registration number | Conservative approximate matching |

Companies are identified by their registration numbers rather than their names. Active filters remain selected when the query changes. Filtering precedes pagination, and changing search criteria resets the page.

## Example Searches

| Query | Expected behaviour |
| --- | --- |
| `Chandika` | Find matching company names |
| `Chandka Textiles` | Find the intended company despite a typo |
| `C` or `CH` | Return matching short name prefixes |
| `U63241UP2023PTC100000` | Find Chandika Textiles Private Limited by registration number |
| `1000` or `2301` | Find registration numbers containing the sequence |
| `CH` with Delhi and Active filters | Restrict results to matching records satisfying both filters |
| `zzzxxyyy` | Display helpful no-results guidance |

## Project Structure

```text
filesure-company-search/
├── public/          # Static assets and supplied CSV dataset
├── src/             # Application, components, search and data logic
├── tests/           # Automated and browser tests
├── docs/            # Architecture and testing documentation
├── ai-chats/        # Original AI conversation exports (add before submission)
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

## Getting Started

Prerequisites: Git, Node.js (a version compatible with the project's Next.js release), and npm.

```bash
git clone https://github.com/<your-github-username>/filesure-company-search.git
cd filesure-company-search
npm ci
npm run dev
```

Open the local URL printed in the terminal (typically `http://localhost:3000`). No external API keys or database configuration are required for the intended static-data architecture.

### Production build

```bash
npm run build
npm start
```

## Testing

Use `npm run` to inspect the scripts defined in `package.json`. The project uses Vitest and Playwright; the following commands run the respective tools directly:

```bash
npx tsc --noEmit
npx eslint .
npx vitest run
npx playwright install chromium
npx playwright test
npm run build
```

Testing covers exact and fuzzy matching, previous names, duplicate names, partial registration numbers, persistent filters, pagination, autocomplete interactions, invalid input, and responsive behaviour. Refer to the documentation in `docs/` for recorded test outcomes and known limitations.

## Debugging and Engineering Decisions

During development, the following issues were identified and addressed:

- **Pagination reset:** Filter updates could retain a stale page number. Search-criteria updates and explicit pagination actions were separated.
- **Autocomplete selection:** Hovering over a suggestion could unintentionally change the submitted query. Hover and deliberate selection were treated separately.
- **Short-query matching:** Short name prefixes and registration-number fragments could incorrectly return no results. Deterministic matching was separated from fuzzy-search length restrictions.

These scenarios motivated regression testing and manual verification.

## AI-Assisted Development

The project was developed collaboratively with ChatGPT and Codex through five phases: foundation, UI/UX, search integration, quality assurance, and publishing. AI assistance was used for planning, implementation, debugging, and testing. Manual review and feedback guided corrections, including short-query search behaviour and filter persistence.

Original, unedited AI conversation Markdown exports must be included in `ai-chats/` before submission.

- Planning conversation: **[Add original share link]**
- Codex development conversation: **[Add original share link]**

## Limitations

- The application searches the supplied fictional dataset, not live corporate registry records.
- Approximate matches are suggestions, not proof of company identity; users should verify the registration number.
- Very short queries can return many records; deterministic matching and pagination help manage these results.

## Author

**Abhi Gautam** — MCA student, Jaypee Institute of Information Technology (JIIT).

Built for the FileSure take-home assignment.

