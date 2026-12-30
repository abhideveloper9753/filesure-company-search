import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { loadCompanies } from "../src/lib/data-loader";
import { parseCompanies } from "../src/lib/parse";
import { normalizeName, normalizeNumber, searchKeys } from "../src/lib/normalize";

const [header, first] = readFileSync("public/data/companies.csv", "utf8").split(/\r?\n/);
const parse = (row: string) => parseCompanies(header + "\n\n" + row);

it("loads one snapshot and keeps every registration", async () => {
  const data = await loadCompanies();
  expect(await loadCompanies()).toBe(data);
  expect(data).toHaveLength(600);
  expect(new Set(data.map(c => c.company_number)).size).toBe(600);
  expect(new Set(data.map(c => c.name)).size).toBe(424);
  expect(data.filter(c => c.old_name === null)).toHaveLength(510);
  expect(data[0]).toMatchObject({ incorporated: "2023-07-22", paid_up_capital_inr: 14200000 });
});

it("retains all five Manthan companies and their own aliases", async () => {
  const matches = (await loadCompanies()).filter(c => c.name === "Manthan Logistics Private Limited");
  expect(matches).toHaveLength(5);
  const record = matches.find(c => c.company_number === "U98736TG2000PTC157129")!;
  expect(searchKeys(record).old_name).toBe("harbourly trading private limited");
  expect(record.old_name).toBe("Harbourly Trading Pvt Ltd");
});

it("parses quoted punctuation and skips empty lines", () => {
  expect(parse(first.replace("Chandika", '"Chandika, ""A""').replace("Limited,", 'Limited",'))[0].name)
    .toBe('Chandika, "A" Textiles Private Limited');
});

it("reports duplicate numbers with both record positions", () => {
  expect(() => parse(first + "\n" + first)).toThrow(/record 3: Duplicate .*record 2/);
});

it.each([
  ["Chandika Textiles Private Limited", "", "Missing name"],
  ["2023-07-22", "2023-02-29", "Invalid incorporated"],
  ["14200000", "-1", "Invalid paid_up"],
  ["Strike Off", "Unknown", "Unknown status"],
  ["Uttar Pradesh", "Delhi", "Inconsistent state"],
])("rejects an invalid replacement for %s", (before, after, message) => {
  expect(() => parse(first.replace(before, after))).toThrow(message);
});

it("rejects missing columns and unterminated quotes", () => {
  expect(() => parseCompanies(header.replace("name,", ""))).toThrow(/headers/);
  expect(() => parse('"' + first)).toThrow(/CSV record/);
});

it("normalizes punctuation, whitespace and suffixes without erasing distinctions", () => {
  expect(normalizeName("  CHANDIKA,  Textiles Pvt. Ltd. ")).toBe("chandika textiles private limited");
  expect(normalizeName("Bluepeak Infra India Limited")).not.toBe(normalizeName("Bluepeak Infra Limited"));
  expect(normalizeName("Infra Pvt Ltd")).not.toBe(normalizeName("Infra Ltd"));
  expect(normalizeNumber(" u63241-up 2023ptc100000 ")).toBe("U63241UP2023PTC100000");
});
