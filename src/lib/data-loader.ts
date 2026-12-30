import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Company } from "../types/company";
import { parseCompanies } from "./parse";

let snapshot: Promise<readonly Company[]> | undefined;

export function loadCompanies() {
  snapshot ??= readFile(join(process.cwd(), "public/data/companies.csv"), "utf8")
    .then(parseCompanies)
    .catch((error: unknown) => {
      snapshot = undefined;
      throw error;
    });
  return snapshot;
}
