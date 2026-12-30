import { expect, it } from "vitest";
import { loadCompanies } from "../src/lib/data-loader";
import {
  indexCompanies,
  search,
  queryError,
  type Hit,
} from "../src/lib/search-engine";
import { displayOrder, filterHits, paginate } from "../src/lib/directory";
import { writeFileSync } from "node:fs";

const companies = await loadCompanies();
const index = indexCompanies(companies);
const find = (q: string, state = "", status = "") =>
  filterHits(search(index, q), state, status);
const ids = (hits: Hit[]) => hits.map((h) => h.company.company_number);
const cin = "U63241UP2023PTC100000";
const old = "U91543WB1991PTC100411";
const exact = ["U48131KA2018PTC181652", cin, "U64234WB1998PTC181515"];
const textiles = [
  "U39395MH1999PTC101781",
  exact[0],
  cin,
  exact[2],
  "U70567UP2022PTC176720",
];
const manthan = [
  "U10578RJ2006PTC147813",
  "U16488TG1997PTC100685",
  "U36240MH2012PTC125756",
  "U41667KA1994PTC104110",
  "U98736TG2000PTC157129",
];
const aarohan = ["U19826UP2022PTC129318", "U96968TN1999PTC156581"];
type Case = [string, string[], string, string?, string?];
const cases: Case[] = [
  [
    "Indrayani Packaging (India) Private Limited",
    ["U89691DL2001PTC106302", "U80723TN2002PTC165623"],
    "Literal wins punctuation tie",
  ],
  ["Chandika Textiles Private Limited", exact, "Exact duplicates"],
  ["  cHANDika,   Textiles Pvt. Ltd. ", exact, "Abbreviations"],
  ["Chandika Text", textiles, "Prefix includes India variants"],
  ["andika tex", textiles, "Substring"],
  ["tex chand", textiles, "Reordered words"],
  ["Chandka Textiles", textiles, "Missing letter"],
  ["Chandikka Textiles", textiles, "Extra letter"],
  ["Chandxka Textiles", textiles, "Substitution"],
  ["Chadnika Textiles", textiles, "Adjacent swap"],
  ["Everline Foods Private Limited", [old], "Previous name"],
  ["Everline Fo", [old], "Previous prefix"],
  ["Everlne Foods", [old], "Previous typo"],
  [cin, [cin], "Exact registration"],
  ["u63241-up 2023ptc100000", [cin], "Formatted registration"],
  ["U63241", [cin], "Prefix only"],
  ["U63241UP2023PTC100009", [cin], "Unique single edit"],
  ["U63241UP2023PTC100099", [], "Two edits rejected"],
  ["Manthan Logistics Private Limited", manthan, "Five registrations"],
  [
    "Manthan Logistics Private Limited",
    [manthan[1], manthan[4]],
    "Combined filters",
    "Telangana",
    "Active",
  ],
  ["Aarohan Logistics", aarohan, "Similar names"],
  ["Aarohan Logistics India Pvt Ltd", [aarohan[1]], "India qualifier"],
  [
    "Girnar Infra India Ltd",
    ["U75355DL2019PLC103562"],
    "Parentheses",
    "Delhi",
    "Active",
  ],
  [cin, [], "Excluded by state", "Delhi"],
  ["Private Limited", [], "Legal words alone"],
  ["PTC", [], "Non-specific identifier"],
  ["Limit", [], "Partial suffix alone"],
  ["999", fragmentIds("999"), "Literal interior digits"],
  ["1000", fragmentIds("1000"), "Four-digit sequence"],
  ["10000", [cin], "Five-digit sequence"],
  ["2301", ["U51297DL1992PTC123016"], "Interior digits"],
  ["!!!", [], "Invalid punctuation"],
  ["不存在", [], "Unknown Unicode"],
  ["Unknownxyz Private Limited", [], "No plausible match"],
];
it.each(cases)(
  "returns the expected ordered registrations for %s",
  (q, expected, _note, state, status) => {
    expect(ids(find(q, state, status))).toEqual(expected);
  },
);
it("preserves each registration and stable tie order across all exact names", () => {
  for (const name of new Set(companies.map((c) => c.name))) {
    const hits = find(name);
    const expected = companies
      .filter((c) => c.name === name)
      .map((c) => c.company_number)
      .sort();
    expect(ids(hits.slice(0, expected.length))).toEqual(expected);
    expect(hits[0].kind).toBe("current");
    expect(new Set(ids(hits)).size).toBe(hits.length);
  }
});
it("separates fuzzy reasons and literal evidence", () => {
  expect(find("Chandka Textiles")[0].kind).toBe("similar");
  expect(find("Everlne Foods")[0].kind).toBe("aliasSimilar");
  expect(find(cin)[0].kind).toBe("registration");
  expect(find(cin.slice(0, -1) + "9")[0].kind).toBe("approximate");
  expect(find("Everline Foods Pvt Ltd")[0].kind).toBe("previous");
  expect(find("Chandika")).toEqual(find("Chandika"));
});
it("keeps criteria when changing and clearing queries", () => {
  const active = (q: string) => find(q, "Delhi", "Active");
  expect(ids(active("Girnar Infra"))).toContain("U75355DL2019PLC103562");
  expect(ids(active("Udayan Healthcare"))).toContain("U42279DL2015PLC104384");
  expect(active("")).toHaveLength(42);
  expect(find(" ", "Delhi")).toHaveLength(70);
  expect(find("", "", "Active")).toHaveLength(339);
});
it("sorts copies, clamps pages and returns every record once", () => {
  const hits = find("  ");
  expect(hits).toHaveLength(600);
  for (const sort of ["name", "descending", "oldest", "newest"]) {
    const sorted = displayOrder(hits, sort);
    const keys = sorted.map(({ company: c }) =>
      sort === "name" || sort === "descending" ? c.name : c.incorporated,
    );
    const expected = [...keys].sort((a, b) => a.localeCompare(b));
    expect(keys).toEqual(
      ["newest", "descending"].includes(sort) ? expected.reverse() : expected,
    );
    expect(
      Array.from(
        { length: 60 },
        (_, i) => paginate(sorted, i + 1).items,
      ).flat(),
    ).toEqual(sorted);
  }
  expect(ids(hits)[0]).toBe(cin);
  expect(paginate(hits, 999).page).toBe(60);
  expect(paginate([], 0).items).toEqual([]);
});
it("handles long and unusual input", () => {
  for (const q of ["a".repeat(100000), "***", "🌐"]) {
    expect(queryError(q)).toBeTruthy();
    expect(find(q)).toEqual([]);
  }
  expect(ids(find("C"))).toContain(cin);
  expect(find("<script>alert()</script>")).toEqual([]);
});
if (process.env.EVALUATE)
  it("writes a reproducible evaluation report", () => {
    const describe = (id: string) =>
      companies.find((c) => c.company_number === id)?.name + " (" + id + ")";
    const rows = cases.map(([q, expected, note, state, status]) => {
      const actual = ids(find(q, state, status));
      return [
        "`" + q + "`",
        [state, status].filter(Boolean).join(", ") || "—",
        expected.map(describe).join("<br>") || "None",
        actual
          .slice(0, 5)
          .map((id, i) => i + 1 + ". " + id)
          .join("<br>") || "None",
        JSON.stringify(actual) === JSON.stringify(expected) ? "Pass" : "Fail",
        note,
      ].join(" | ");
    });
    const start = performance.now();
    for (let i = 0; i < 10; i++)
      for (const [q, , , region, status] of cases) {
        find(q, region, status);
      }
    const ms = (performance.now() - start) / (10 * cases.length);
    writeFileSync(
      "docs/evaluation.md",
      [
        "# Search evaluation",
        "",
        "Each case compares the entire ordered ID list. Actual results show up to five positions. Typos are deliberate edits of supplied records. Timings cover search and filtering on a warm index in Node, excluding rendering.",
        "",
        "Mean over " +
          10 * cases.length +
          " searches was " +
          ms.toFixed(3) +
          " ms.",
        "",
        "Query | Filters | Expected name and registration | Actual ranks | Outcome | Scope",
        "---|---|---|---|---|---",
        ...rows,
        "",
      ].join("\n"),
    );
  });

function fragmentIds(term: string) {
  return companies
    .map((c) => c.company_number)
    .filter((id) => id.includes(term))
    .sort((a, b) => a.indexOf(term) - b.indexOf(term) || a.localeCompare(b));
}

it.each([
  "1",
  "10",
  "100",
  "1000",
  "10000",
  "100000",
  "2301",
  "U6",
  "u63",
  "c1",
  "up2",
  "3pt",
  "TC123",
])(
  "matches every literal number fragment %s without fuzzy additions",
  (term) => {
    const hits = find(term);
    expect(ids(hits)).toEqual(fragmentIds(term.toUpperCase()));
    expect(hits.every((h) => h.kind === "fragment")).toBe(true);
  },
);

function prefixIds(q: string) {
  return companies
    .filter((c) =>
      [c.name, c.old_name].some((name) => name?.toLowerCase().startsWith(q)),
    )
    .map((c) => c.company_number)
    .sort();
}

it("checks every one- and two-letter current and previous prefix against the CSV", () => {
  const prefixes = new Set(
    companies.flatMap((c) =>
      [c.name, c.old_name].flatMap((name) =>
        name ? [name.slice(0, 1), name.slice(0, 2)] : [],
      ),
    ),
  );
  for (const prefix of prefixes) {
    expect(ids(find(prefix.toUpperCase())).sort(), prefix).toEqual(
      prefixIds(prefix.toLowerCase()),
    );
  }
  expect(find("eV").find((h) => h.company.company_number === old)?.kind).toBe(
    "aliasPrefix",
  );
});

it.each(["C", "ch", "CHA", "ChAn"])("keeps %s deterministic", (term) => {
  expect(ids(find(term)).sort()).toEqual(prefixIds("chandika"));
});

it("allows a missing letter in a short prefix, including previous names", () => {
  expect(ids(find("can")).sort()).toEqual(prefixIds("chandika"));
  expect(find("can").every((h) => h.kind === "similar")).toBe(true);
  expect(find("evr").find((h) => h.company.company_number === old)?.kind).toBe(
    "aliasSimilar",
  );
  expect(ids(find("cHan"))).toContain(cin);
});

it("does not broaden invalid or weak fragments", () => {
  for (const q of ["zz", "qzx", "!!!", "1?2", "000000", "Z9Z", "ptc"])
    expect(find(q), q).toEqual([]);
  expect(find(cin).map((h) => [h.kind, h.company.company_number])).toEqual([
    ["registration", cin],
  ]);
});

it("applies both filters to short matches before pagination", () => {
  expect(ids(find("2301", "Delhi", "Active"))).toEqual([
    "U51297DL1992PTC123016",
  ]);
  expect(find("2301", "Delhi", "Strike Off")).toEqual([]);
  expect(find("C", "Delhi", "Active")).toHaveLength(1);
  const hits = find("1", "Delhi", "Active");
  expect(hits).toHaveLength(42);
  expect(paginate(hits, 5).items).toHaveLength(2);
});
