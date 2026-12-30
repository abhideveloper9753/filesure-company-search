import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { parseCompanies } from "../src/lib/parse";
import { indexCompanies, search } from "../src/lib/search-engine";
import { filterHits } from "../src/lib/directory";

const path = "public/data/companies.csv";
const csv = readFileSync(path, "utf8");
const data = parseCompanies(csv);
const index = indexCompanies(data);
const ids = (q: string) =>
  search(index, q).map((h) => h.company.company_number);

it("retrieves every ID, current name and nonempty alias in the exact tier", () => {
  for (const c of data) {
    const id = c.company_number;
    expect(ids(id)).toEqual([id]);
    const current = search(index, c.name);
    expect(
      current
        .filter((h) => h.kind === "current")
        .map((h) => h.company.company_number),
    ).toContain(id);
    expect(ids(c.name)).toEqual(current.map((h) => h.company.company_number));
    if (c.old_name) {
      const previous = search(index, c.old_name);
      expect(previous.find((h) => h.company.company_number === id)?.kind).toBe(
        "previous",
      );
      const pos = previous.findIndex((h) => h.company.company_number === id);
      expect(
        previous
          .slice(0, pos)
          .every((h) => h.kind === "current" || h.kind === "previous"),
      ).toBe(true);
      expect(previous.slice(pos + 1).some((h) => h.kind === "current")).toBe(
        false,
      );
    }
  }
}, 30000);

it("compares prefix, interior and suffix searches against every CSV row", () => {
  for (const { company_number: id } of data) {
    for (const term of [id.slice(0, 5), id.slice(6, 12), id.slice(-5)]) {
      expect(ids(term).sort()).toEqual(
        data
          .map((c) => c.company_number)
          .filter((n) => n.includes(term))
          .sort(),
      );
    }
  }
}, 30000);

it("checks all state and status combinations with independent predicates", () => {
  const hits = search(index, "");
  for (const state of new Set(data.map((c) => c.state))) {
    for (const status of new Set(data.map((c) => c.status))) {
      expect(filterHits(hits, state, status).map((h) => h.company)).toEqual(
        data.filter((c) => c.state === state && c.status === status),
      );
    }
  }
});

it("keeps matching IDs for sampled single deletions and number substitutions", () => {
  for (const c of data.filter((_, i) => i % 10 === 0)) {
    const typo = c.name.slice(0, 2) + c.name.slice(3);
    const id = c.company_number;
    const changed = id.slice(0, -1) + ((Number(id.at(-1)) + 1) % 10);
    expect(ids(typo), typo).toContain(id);
    expect(ids(changed)).toEqual([id]);
  }
});

it("normalizes full-width registrations and treats whitespace alone as browsing", () => {
  expect(ids("１０００")).toEqual(ids("1000"));
  expect(ids(" ".repeat(500))).toEqual(ids(""));
});

if (process.env.MEASURE)
  it("reports warm mean milliseconds per operation", () => {
    const hits = search(index, "");
    const bench = (name: string, run: () => unknown, n = 200) => {
      for (let i = 0; i < 5; i++) run();
      const start = performance.now();
      for (let i = 0; i < n; i++) run();
      console.log(name, ((performance.now() - start) / n).toFixed(4));
    };
    bench("read", () => readFileSync(path, "utf8"), 30);
    bench("parse", () => parseCompanies(csv), 30);
    bench("index", () => indexCompanies(data), 30);
    bench("id", () => search(index, data[0].company_number));
    bench("name", () => search(index, data[0].name));
    bench("typo", () => search(index, "Chandka Textiles"));
    bench("short", () => search(index, "C"));
    bench("filter", () => filterHits(hits, "Delhi", "Active"));
  }, 30000);
