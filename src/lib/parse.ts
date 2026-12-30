import Papa from "papaparse";
import { columns, statuses, type Company, type RawCompany } from "../types/company";

const codes = new Map(Object.entries({
  UP: "Uttar Pradesh", DL: "Delhi", GJ: "Gujarat", RJ: "Rajasthan",
  KA: "Karnataka", MH: "Maharashtra", WB: "West Bengal", TN: "Tamil Nadu",
  KL: "Kerala", TG: "Telangana",
}));

export function parseCompanies(csv: string): Company[] {
  const { data, errors } = Papa.parse<string[]>(csv, {
    delimiter: ",", skipEmptyLines: true,
  });
  if (errors.length) {
    throw new Error(errors.map(e => `CSV record ${(e.row ?? 0) + 1}: ${e.message}`).join("\n"));
  }
  const [header, ...rows] = data;
  if (header?.length !== columns.length || columns.some(k => !header.includes(k))) {
    throw new Error("Expected CSV headers: " + columns.join(", "));
  }

  const seen = new Map<string, number>();
  const companies: Company[] = [];
  const issues: string[] = [];
  rows.forEach((cells, i) => {
    const record = i + 2;
    const report = (message: string) => issues.push(`CSV record ${record}: ${message}`);
    if (cells.length === 1 && !cells[0].trim()) return;
    if (cells.length !== columns.length) {
      report(`Expected seven fields, received ${cells.length}`);
      return;
    }
    const row = Object.fromEntries(header.map((key, j) => [key, cells[j]])) as RawCompany;
    const { company_number: id, incorporated: date, paid_up_capital_inr: amount } = row;
    for (const key of columns) {
      if (key !== "old_name" && !row[key].trim()) report(`Missing ${key}`);
    }
    if (!/^U\d{5}[A-Z]{2}\d{4}(PTC|PLC)\d{6}$/.test(id)) {
      report("Invalid company_number");
    } else {
      if (codes.get(id.slice(6, 8)) !== row.state) report("Inconsistent state");
      if (id.slice(8, 12) !== date.slice(0, 4)) report("Inconsistent incorporation year");
      if (seen.has(id)) report(`Duplicate ${id} from record ${seen.get(id)}`);
      else seen.set(id, record);
    }

    const timestamp = Date.parse(date);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(timestamp)
        || new Date(timestamp).toISOString().slice(0, 10) !== date) {
      report("Invalid incorporated date");
    }
    if (!/^\d+$/.test(amount) || !Number.isSafeInteger(Number(amount))) {
      report("Invalid paid_up_capital_inr");
    }
    const status = statuses.find(value => value === row.status);
    if (!status) {
      report("Unknown status");
      return;
    }
    companies.push({ ...row, status, old_name: row.old_name.trim() ? row.old_name : null,
      paid_up_capital_inr: Number(amount) });
  });
  if (issues.length) throw new Error(issues.join("\n"));
  if (!companies.length) throw new Error("No company records");
  return companies;
}
